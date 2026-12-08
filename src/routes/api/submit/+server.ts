import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import fs from 'fs/promises';
import vm from 'vm';
import { ensureUserContentSeeded, resolveProblemFile } from '$lib/server/contentPaths';
import { getMarkerResponses } from '../../../lib/markerRunner';
import { ProgramRunner } from '$lib/runners/ProgramRunner';
import { JavaRunner } from '$lib/runners/JavaRunner';
import { PythonRunner } from '$lib/runners/PythonRunner';
import { CppRunner } from '$lib/runners/CppRunner';
import { CSharpRunner } from '$lib/runners/CSharpRunner';
import { RustRunner } from '$lib/runners/RustRunner';
import { GoRunner } from '$lib/runners/GoRunner';
import { PhpRunner } from '$lib/runners/PhpRunner';
import { TypeScriptRunner } from '$lib/runners/TypeScriptRunner';
import { TIMEOUT_MESSAGE, annotateCrashSignal, type JobStatus } from '$lib/utils/util';
import { PerfTimer } from '$lib/server/perfTimer';
import { JobStore, genJobId } from '$lib/server/jobStore';
import { recordSubmission, setSolved } from '$lib/server/db/dao';

type SubmitResult = {
    accepted?: boolean;
    allAccepted?: boolean;
    totalTc?: number;
    passedTc?: number;
    results?: any[];
};
type SubmitJob = {
    id: string;
    status: JobStatus;
    createdAt: number;
    completedAt?: number;
    result?: SubmitResult;
    timeout?: boolean;
    timeoutTestCase?: any;
    error?: string;
    errorTestCase?: any;
    errorTestIndex?: number;
    executionTimeMs?: number;
    memoryKB?: number;
    // M3: carry through for server-side recording
    _problemId?: string;
    _language?: string;
    _code?: string;
    _submitNonce?: string;
};

const jobs = new JobStore<SubmitJob>();

function isJavaLanguage(language: string): boolean {
    return language === 'java';
}

// Tracks cumulative state for a multi-batch submission attempt
type SubmitAttempt = {
    slug: string;
    language: string;
    code: string;
    totalTc: number;
    passedTc: number;
    executionTimeMs: number;
    memoryKB: number;
    persisted: boolean;
};

const submitAttempts = new Map<string, SubmitAttempt>();

function getOrCreateAttempt(nonce: string, slug: string, language: string, code: string): SubmitAttempt {
    let attempt = submitAttempts.get(nonce);
    if (!attempt) {
        attempt = { slug, language, code, totalTc: 0, passedTc: 0, executionTimeMs: 0, memoryKB: 0, persisted: false };
        submitAttempts.set(nonce, attempt);
    }
    return attempt;
}

function deriveVerdict(job: SubmitJob): string {
    if (job.timeout) return 'timeout';
    if (job.status === 'error') {
        if (job.error && /[Cc]ompil/.test(job.error)) return 'compilation_error';
        return 'runtime_error';
    }
    if (job.result?.accepted || job.result?.allAccepted) return 'accepted';
    return 'wrong_answer';
}

function isTerminal(job: SubmitJob): boolean {
    if (job.timeout || job.status === 'error') return true;
    if (job.result?.allAccepted) return true;
    if (job.result && !job.result.accepted) return true;
    return false;
}

function persistSubmission(job: SubmitJob): void {
    if (!job._problemId || !job._language || !job._code) return;

    const nonce = job._submitNonce;
    if (nonce) {
        const attempt = getOrCreateAttempt(nonce, job._problemId, job._language, job._code);
        if (attempt.persisted) return;

        // Accumulate batch metrics
        if (job.result?.totalTc) attempt.totalTc = job.result.totalTc;
        attempt.passedTc = job.result?.passedTc ?? attempt.passedTc;
        attempt.executionTimeMs += job.executionTimeMs ?? 0;
        attempt.memoryKB = Math.max(attempt.memoryKB, job.memoryKB ?? 0);

        // Only persist at a true terminal state for the whole submission
        if (!isTerminal(job)) return;

        attempt.persisted = true;
        const verdict = deriveVerdict(job);
        try {
            recordSubmission({
                slug: attempt.slug,
                language: attempt.language,
                code: attempt.code,
                is_run: false,
                verdict,
                total_tests: attempt.totalTc || null,
                passed_tests: attempt.passedTc || null,
                execution_ms: attempt.executionTimeMs || null,
                memory_kb: attempt.memoryKB || null,
                submit_nonce: nonce,
            });
            if (verdict === 'accepted') {
                setSolved(attempt.slug, attempt.language, true);
            }
        } catch (e) {
            console.error('[M3] Failed to persist submission:', e);
        }
        // shortcut: attempts map grows unbounded, clean up after 10 min
        setTimeout(() => submitAttempts.delete(nonce), 10 * 60 * 1000);
        return;
    }

    // No nonce — legacy path, persist immediately
    try {
        const verdict = deriveVerdict(job);
        recordSubmission({
            slug: job._problemId,
            language: job._language,
            code: job._code,
            is_run: false,
            verdict,
            total_tests: job.result?.totalTc ?? null,
            passed_tests: job.result?.passedTc ?? null,
            execution_ms: job.executionTimeMs ?? null,
            memory_kb: job.memoryKB ?? null,
            submit_nonce: null,
        });
        if (verdict === 'accepted') {
            setSolved(job._problemId, job._language, true);
        }
    } catch (e) {
        console.error('[M3] Failed to persist submission:', e);
    }
}

async function executeSubmit(problemId: string, language: string, code: string, startTcNo: number, job: SubmitJob) {
    const perf = new PerfTimer('submit', problemId, language, job.id);
    let timeoutTestcase: any = null;
    let batchTestCases: any[] = [];
    try {
        perf.stage('loadMetadata');
        job.status = 'running';
        await ensureUserContentSeeded();

        const problemPath = await resolveProblemFile(problemId, 'metadata.json');
        const problemContent = await fs.readFile(problemPath, 'utf-8');
        const problemData = JSON.parse(problemContent);

        let officialTestsPath = await resolveProblemFile(problemId, 'official-tests.json');
        let testCases: any[] = [];
        let totalTc = 0;
        let passedTc = 0;
        try {
            const officialContent = await fs.readFile(officialTestsPath, 'utf-8');
            testCases = JSON.parse(officialContent);
            totalTc = testCases.length;
            if (startTcNo >= totalTc) {
                job.result = { allAccepted: true, totalTc, passedTc: totalTc, results: [] };
                job.status = 'completed';
                jobs.markCompleted(job);
                persistSubmission(job);
                return;
            }
            let tcNo = startTcNo;
            const newTestCases = [testCases[tcNo]];
            timeoutTestcase = newTestCases[0];
            while (!testCases[tcNo]._isLargeTest && tcNo + 1 < testCases.length && !testCases[tcNo + 1]._isLargeTest) {
                newTestCases.push(testCases[tcNo + 1]);
                tcNo++;
            }
            testCases = newTestCases;
            passedTc = newTestCases.length;
            batchTestCases = newTestCases;
            const JAVASCRIPT_PREFIX = '@javascript:';
            for (let i = 0; i < testCases.length; i++) {
                const tc = testCases[i];
                if (tc && typeof tc === 'object') {
                    for (const k of Object.keys(tc)) {
                        const v = tc[k];
                        if (typeof v === 'string' && v.startsWith(JAVASCRIPT_PREFIX)) {
                            const expr = v.slice(JAVASCRIPT_PREFIX.length);
                            try {
                                const evaluated = vm.runInNewContext(expr, {}, { timeout: 2000 });
                                if (typeof evaluated === 'string') {
                                    tc[k] = evaluated;
                                } else if (typeof evaluated === 'object') {
                                    tc[k] = JSON.stringify(evaluated);
                                } else {
                                    tc[k] = String(evaluated);
                                }
                            } catch (e) {
                                try { tc[k] = v.replace(JAVASCRIPT_PREFIX, ''); } catch {}
                            }
                        }
                    }
                }
            }
        } catch (err) {
            testCases = problemData.testCases || [];
            totalTc = testCases.length;
            passedTc = testCases.length;
            if (startTcNo >= totalTc) {
                job.result = { allAccepted: true, totalTc, passedTc: 0, results: [] };
                job.status = 'completed';
                jobs.markCompleted(job);
                persistSubmission(job);
                return;
            }
        }
        if (batchTestCases.length === 0) batchTestCases = testCases;

        let programRunner: ProgramRunner | null = null;
        if (language === 'java') {
            programRunner = new JavaRunner(problemId, testCases, code);
        } else if (language === 'python') {
            programRunner = new PythonRunner(problemId, testCases, code);
        } else if (language === 'cpp') {
            programRunner = new CppRunner(problemId, testCases, code);
        } else if (language === 'csharp') {
            programRunner = new CSharpRunner(problemId, testCases, code);
        } else if (language === 'rust') {
            programRunner = new RustRunner(problemId, testCases, code);
        } else if (language === 'go') {
            programRunner = new GoRunner(problemId, testCases, code);
        } else if (language === 'typescript') {
            programRunner = new TypeScriptRunner(problemId, testCases, code);
        } else if (language === 'php') {
            programRunner = new PhpRunner(problemId, testCases, code);
        }
        if (!programRunner) {
            throw new Error(`${language} is not supported yet`);
        }
        perf.stage('compile');
        await programRunner.compile();
        perf.stage('execute');
        const rawResults = await programRunner.run();
        if (programRunner.lastRunMetrics) {
            job.executionTimeMs = programRunner.lastRunMetrics.executionTimeMs;
            job.memoryKB = programRunner.lastRunMetrics.memoryKB;
        }

        perf.stage('judge');
        const hasMergedMarker = isJavaLanguage(language) &&
            rawResults.length > 0 &&
            rawResults[0].includes(':::VERDICT:::');

        let markerResponses: any[];
        const parsed: any[] = [];
        if (hasMergedMarker) {
            markerResponses = rawResults.map((chunk) => {
                const lines = (chunk || '').split('\n');
                const errorLine = lines.find((l) => l.startsWith(':::ERROR:::'));
                if (errorLine) {
                    const errMsg = errorLine.slice(':::ERROR:::'.length).trim();
                    parsed.push({ output: errMsg, error: true });
                    return {
                        actualAnswer: errMsg,
                        isCorrect: false,
                        correctAnswer: '',
                        logs: errMsg
                    };
                }
                const resultLine = lines.find((l) => l.startsWith(':::RESULT:::'));
                const verdictLine = lines.find((l) => l.startsWith(':::VERDICT:::'));
                const answerLine = lines.find((l) => l.startsWith(':::ANSWER:::'));
                parsed.push({ output: resultLine?.slice(':::RESULT:::'.length).trim() ?? '', error: false });
                return {
                    actualAnswer: resultLine ? resultLine.slice(':::RESULT:::'.length).trim() : '',
                    isCorrect: verdictLine ? verdictLine.slice(':::VERDICT:::'.length).trim() === 'true' : false,
                    correctAnswer: answerLine ? answerLine.slice(':::ANSWER:::'.length).trim() : '',
                    logs: lines
                        .filter((l) =>
                            !l.startsWith(':::RESULT:::') &&
                            !l.startsWith(':::VERDICT:::') &&
                            !l.startsWith(':::ANSWER:::') &&
                            !l.startsWith(':::ERROR:::')
                        )
                        .filter((l) => l.trim().length > 0)
                        .join('\n')
                };
            });
        } else {
            const parsedResults = rawResults.map((chunk) => {
                try {
                    const lines = (chunk || '').split('\n');
                    const errorLine = lines.find((l) => l.startsWith(':::ERROR:::'));
                    if (errorLine) {
                        const errMsg = errorLine.slice(':::ERROR:::'.length).trim();
                        return { output: errMsg, logs: errMsg, error: true };
                    }
                    const idx = lines.findIndex((l) => l.startsWith(':::RESULT:::'));
                    if (idx === -1) {
                        return { output: (chunk || '').trim(), logs: '' };
                    }
                    const rawParts = [lines[idx].slice(':::RESULT:::'.length), ...lines.slice(idx + 1)];
                    if (rawParts.length > 0 && rawParts[rawParts.length - 1] === '') rawParts.pop();
                    const output = rawParts.join('\n');
                    const logs = lines
                        .filter((_, i) => i < idx)
                        .filter((l) => l.trim().length > 0)
                        .join('\n');
                    return { output, logs };
                } catch {
                    return { output: (chunk || '').trim(), logs: '' };
                }
            });
            parsed.push(...parsedResults);
            const onlyOutputs = parsed.map((p) => p.output);
            const markerOutputs = onlyOutputs.map((o, i) => {
                if (parsed[i]?.error) {
                    const tc = testCases[i];
                    return tc.adjList || tc.input || '[]';
                }
                return o;
            });
            try {
                markerResponses = await getMarkerResponses(
                    problemId,
                    problemData.functionName,
                    problemData.params,
                    testCases,
                    markerOutputs,
                    problemData.outputType
                );
            } catch (e) {
                markerResponses = testCases.map((_, i) => ({
                    actualAnswer: parsed[i]?.output ?? '',
                    correctAnswer: parsed[i]?.output ?? '',
                    isCorrect: false,
                    logs: String(e?.message || e)
                }));
            }
            markerResponses = markerResponses.map((mr, i) => ({
                ...mr,
                isCorrect: parsed[i]?.error ? false : mr.isCorrect,
                logs: parsed[i]?.logs ?? ''
            }));
        }

        const finalResponse = testCases.map((tc, index) => ({
            ...tc,
            output: parsed[index]?.error ? parsed[index].output : ((markerResponses[index] as any)?.actualAnswer ?? markerResponses[index]?.output ?? 'No output'),
            logs: markerResponses[index]?.logs ?? '',
            isCorrect: markerResponses[index].isCorrect,
            correctAnswer: markerResponses[index].correctAnswer,
            error: null
        }));
        const accepted = markerResponses.every((m: any) => m.isCorrect);
        job.result = { accepted, totalTc, passedTc: (job.result?.passedTc ? job.result?.passedTc : 0) + testCases.length, results: finalResponse };
        job.status = 'completed';
        jobs.markCompleted(job);
        persistSubmission(job);
        perf.end();
    } catch (error: any) {
        if (error && error.toString() && error.toString().indexOf(TIMEOUT_MESSAGE) !== -1) {
            job.timeout = true;
            job.timeoutTestCase = timeoutTestcase;
            job.status = 'completed';
            jobs.markCompleted(job);
            persistSubmission(job);
            perf.end('timeout');
        } else {
            const partial = ProgramRunner.crashStdout(error);
            let crashIndex = 0;
            if (partial !== null && batchTestCases.length > 0) {
                crashIndex = Math.min(
                    Math.max(ProgramRunner.countCompletedChunks(partial), 0),
                    batchTestCases.length - 1
                );
            }
            job.error = `Submission failed: details: ${annotateCrashSignal(error.message || error)}`;
            job.errorTestCase = batchTestCases[crashIndex];
            job.errorTestIndex = startTcNo + crashIndex;
            job.status = 'error';
            jobs.markCompleted(job);
            persistSubmission(job);
            perf.end('error');
        }
    }
}

export const POST: RequestHandler = async ({ request }) => {
    const { problemId, language, code, startTcNo, submitNonce } = await request.json();
    const id = genJobId();
    const job: SubmitJob = {
        id,
        status: 'pending',
        createdAt: Date.now(),
        _problemId: problemId,
        _language: language,
        _code: code,
        _submitNonce: submitNonce || undefined,
    };
    jobs.set(id, job);
    executeSubmit(problemId, language, code, Number(startTcNo) || 0, job);
    return json({ jobId: id });
};

export const GET: RequestHandler = async ({ url }) => {
    const jobId = url.searchParams.get('jobId') || '';
    const job = jobs.get(jobId);
    if (!job) return json({ error: 'Job not found' }, { status: 404 });
    if (job.status === 'pending' || job.status === 'running') {
        return json({ ready: false, status: job.status, passedTc: job.result?.passedTc });
    }
    if (job.timeout) {
        return json({ ready: true, timeout: true, timeoutTestCase: job.timeoutTestCase });
    }
    if (job.status === 'error') {
        return json({ ready: true, error: job.error || 'Submission failed', errorTestCase: job.errorTestCase, errorTestIndex: job.errorTestIndex }, { status: 400 });
    }
    return json({
        ready: true,
        ...(job.result || {}),
        executionTimeMs: job.executionTimeMs,
        memoryKB: job.memoryKB,
    });
};
