import fs from 'fs/promises';
import path from 'path';
import { error } from '@sveltejs/kit';
import { ensureUserContentSeeded, getProblemSource, resolveProblemDir, resolveProblemFile } from '$lib/server/contentPaths';
import type { PageServerLoad } from './$types';

async function readOptionalFile(filePath: string): Promise<string | null> {
    try {
        return await fs.readFile(filePath, 'utf-8');
    } catch {
        return null;
    }
}

export const load: PageServerLoad = async ({ params }) => {
    try {
        await ensureUserContentSeeded();
        // Reads from ~/cojudge/problems/<slug> first, bundled copy as fallback.
        const baseDir = await resolveProblemDir(params.slug);
        const problemPath = path.join(baseDir, 'metadata.json');
        const content = await fs.readFile(problemPath, 'utf-8');
        const problem = JSON.parse(content);

        // Load statement.md if present and attach as problem.statement
        const statementPath = path.join(baseDir, 'statement.md');
        problem.statement = (await readOptionalFile(statementPath)) ?? '';

        // Load solution files using per-file resolution (falls back to bundled
        // even when the user has a modified problem directory)
        const [solutionPath, solutionCppPath] = await Promise.all([
            resolveProblemFile(params.slug, 'solution.md'),
            resolveProblemFile(params.slug, 'solution.cpp.md')
        ]);
        problem.solution = await readOptionalFile(solutionPath);
        problem.solutionCpp = await readOptionalFile(solutionCppPath);

        // Normalize hints to an array of strings to ensure UI always works consistently
        if (Array.isArray(problem.hints)) {
            problem.hints = problem.hints.map((h: unknown) => String(h));
        } else if (typeof problem.hints === 'string' && problem.hints.trim().length > 0) {
            problem.hints = [problem.hints.trim()];
        } else {
            problem.hints = [];
        }

        problem.examples = Array.isArray(problem.examples)
            ? problem.examples
                .filter((example: unknown) => example !== null && typeof example === 'object')
                .map((example: Record<string, unknown>) => ({
                    input: String(example.input ?? ''),
                    output: String(example.output ?? ''),
                    explanation: typeof example.explanation === 'string'
                        ? example.explanation.trim()
                        : ''
                }))
            : [];

        // Label user content so the UI can badge custom/modified problems.
        try {
            problem.source = await getProblemSource(params.slug);
        } catch {
            problem.source = 'bundled';
        }

        return { problem };
    } catch (e) {
        throw error(404, 'Problem not found');
    }
};
