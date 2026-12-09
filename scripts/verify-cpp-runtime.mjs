#!/usr/bin/env node
/**
 * Runtime verification of C++20 reference solutions against the DevPrep judge.
 *
 * Extracts the C++ implementation from each solution.cpp.md, submits it through
 * the actual judge pipeline (compile with GCC 13 -std=c++20, run official tests),
 * and records pass/fail per problem.
 *
 * Requirements: Docker running, judge images pulled, dev server running on port 5173.
 *
 * Usage:
 *   # Start the dev server first:
 *   npm run dev &
 *
 *   # Run all 250:
 *   node scripts/verify-cpp-runtime.mjs
 *
 *   # Run specific problems:
 *   node scripts/verify-cpp-runtime.mjs two-sum 3sum coin-change
 *
 *   # Resume (skip already-passed problems from previous run):
 *   node scripts/verify-cpp-runtime.mjs --resume
 *
 * Results are written to docs/cpp-runtime-results.json (append/update mode).
 */

import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = process.env.JUDGE_URL || 'http://localhost:5173';
const RESULTS_PATH = 'docs/cpp-runtime-results.json';
const POLL_INTERVAL = 1000;
const POLL_TIMEOUT = 60000;

function loadNc250Slugs() {
  const info = JSON.parse(fs.readFileSync('courses/nc250/courseinfo.json', 'utf-8'));
  const slugs = [];
  for (const cat of info['category-order']) {
    for (const p of info['problems-of-category'][cat] ?? []) {
      if (!slugs.includes(p)) slugs.push(p);
    }
  }
  return slugs;
}

function extractCppCode(mdPath) {
  const md = fs.readFileSync(mdPath, 'utf-8');
  const match = md.match(/```cpp\n([\s\S]*?)```/);
  return match ? match[1] : null;
}

function loadResults() {
  try {
    return JSON.parse(fs.readFileSync(RESULTS_PATH, 'utf-8'));
  } catch {
    return {};
  }
}

function saveResults(results) {
  fs.mkdirSync(path.dirname(RESULTS_PATH), { recursive: true });
  fs.writeFileSync(RESULTS_PATH, JSON.stringify(results, null, 2));
}

async function submitAndPoll(slug, code) {
  // Start submission (batch 0)
  const startRes = await fetch(`${BASE_URL}/api/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ problemId: slug, language: 'cpp', code, startTcNo: 0 })
  });
  if (!startRes.ok) {
    const body = await startRes.text();
    return { status: 'error', error: `Submit start failed: ${startRes.status} ${body}` };
  }
  const { jobId } = await startRes.json();
  if (!jobId) return { status: 'error', error: 'No jobId returned' };

  // Poll for completion
  const deadline = Date.now() + POLL_TIMEOUT;
  let lastTcNo = 0;
  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, POLL_INTERVAL));
    const pollRes = await fetch(`${BASE_URL}/api/submit?jobId=${encodeURIComponent(jobId)}`);
    if (!pollRes.ok) {
      if (pollRes.status === 400) {
        const body = await pollRes.json().catch(() => ({}));
        return { status: 'error', error: body.error || 'Submission error' };
      }
      continue;
    }
    const body = await pollRes.json();
    if (!body.ready) {
      if (body.passedTc) lastTcNo = body.passedTc;
      continue;
    }
    if (body.timeout) return { status: 'timeout' };
    if (body.error) return { status: 'error', error: body.error };
    if (body.allAccepted) return { status: 'accepted', totalTc: body.totalTc, passedTc: body.passedTc };

    // Not all accepted — need to continue with next batch
    const nextTcNo = (body.passedTc ?? 0);
    if (!body.accepted && body.results) {
      return { status: 'wrong_answer', totalTc: body.totalTc, passedTc: nextTcNo };
    }

    // Partial batch accepted — start next batch
    if (body.accepted && !body.allAccepted && nextTcNo > lastTcNo) {
      lastTcNo = nextTcNo;
      const contRes = await fetch(`${BASE_URL}/api/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ problemId: slug, language: 'cpp', code, startTcNo: nextTcNo })
      });
      if (!contRes.ok) return { status: 'error', error: `Continue failed at tc ${nextTcNo}` };
      const contBody = await contRes.json();
      if (!contBody.jobId) return { status: 'error', error: 'No jobId for continuation' };
      // Reset polling for new job
      // (simplified: in practice the judge handles multi-batch, but we poll the new job)
    }
  }
  return { status: 'timeout', error: 'Poll timeout' };
}

async function main() {
  const args = process.argv.slice(2);
  const resume = args.includes('--resume');
  const specificSlugs = args.filter(a => !a.startsWith('--'));
  const allSlugs = loadNc250Slugs();
  const slugs = specificSlugs.length > 0 ? specificSlugs : allSlugs;
  const results = resume ? loadResults() : {};

  let passed = 0, failed = 0, errors = 0, skipped = 0;

  for (const slug of slugs) {
    if (resume && results[slug]?.status === 'accepted') {
      skipped++;
      passed++;
      continue;
    }

    const refPath = path.join('problems', slug, 'solution.cpp.md');
    if (!fs.existsSync(refPath)) {
      results[slug] = { status: 'missing', error: 'No solution.cpp.md' };
      errors++;
      continue;
    }

    const code = extractCppCode(refPath);
    if (!code) {
      results[slug] = { status: 'error', error: 'No cpp code block' };
      errors++;
      continue;
    }

    process.stdout.write(`Testing ${slug}... `);
    try {
      const result = await submitAndPoll(slug, code);
      results[slug] = { ...result, timestamp: new Date().toISOString() };
      if (result.status === 'accepted') {
        passed++;
        console.log(`✓ accepted (${result.passedTc}/${result.totalTc})`);
      } else {
        failed++;
        console.log(`✗ ${result.status}: ${result.error || ''}`);
      }
    } catch (e) {
      results[slug] = { status: 'error', error: String(e.message || e), timestamp: new Date().toISOString() };
      errors++;
      console.log(`✗ error: ${e.message}`);
    }

    saveResults(results);
  }

  // Summary
  const total = slugs.length;
  console.log(`\nC++20 Runtime Verification`);
  console.log(`=========================`);
  console.log(`Total:   ${total}`);
  console.log(`Passed:  ${passed}${skipped ? ` (${skipped} from previous run)` : ''}`);
  console.log(`Failed:  ${failed}`);
  console.log(`Errors:  ${errors}`);
  console.log(`Results: ${RESULTS_PATH}`);

  if (failed > 0 || errors > 0) {
    console.log(`\nFailures:`);
    for (const [slug, r] of Object.entries(results)) {
      if (r.status !== 'accepted' && r.status !== 'missing') {
        console.log(`  ${slug}: ${r.status} — ${r.error || ''}`);
      }
    }
  }
}

main().catch(e => { console.error(e); process.exit(1); });
