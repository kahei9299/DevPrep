#!/usr/bin/env node
/**
 * Runtime verification of C++20 reference solutions against the DevPrep judge.
 *
 * ISOLATION: Uses a dedicated database via DEVPREP_DATA_DIR to avoid polluting
 * normal user data. Never run against an ordinary dev server.
 *
 * Usage:
 *   # Automated (launches isolated server, runs all 250, shuts down):
 *   node scripts/verify-cpp-runtime.mjs
 *
 *   # Against a pre-launched isolated server:
 *   JUDGE_URL=http://localhost:5174 node scripts/verify-cpp-runtime.mjs --no-server
 *
 *   # Specific problems:
 *   node scripts/verify-cpp-runtime.mjs two-sum 3sum coin-change
 *
 *   # Resume (skip problems whose source hash hasn't changed):
 *   node scripts/verify-cpp-runtime.mjs --resume
 *
 * Results: docs/cpp-runtime-results.json
 */

import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawn } from 'node:child_process'

const RESULTS_PATH = 'docs/cpp-runtime-results.json'
const POLL_INTERVAL_MS = 1500
const POLL_TIMEOUT_MS = 90_000
const ISOLATED_PORT = 5174
const ISOLATED_DATA_DIR = path.resolve('data/verify-tmp')

// ── Helpers ──────────────────────────────────────────────────────

function loadNc250Slugs() {
  const info = JSON.parse(fs.readFileSync('courses/nc250/courseinfo.json', 'utf-8'))
  const slugs = []
  for (const cat of info['category-order']) {
    for (const p of info['problems-of-category'][cat] ?? []) {
      if (!slugs.includes(p)) slugs.push(p)
    }
  }
  return slugs
}

function extractCppCode(mdPath) {
  const md = fs.readFileSync(mdPath, 'utf-8')
  const match = md.match(/```cpp\n([\s\S]*?)```/)
  return match ? match[1] : null
}

function sourceHash(code) {
  return crypto.createHash('sha256').update(code).digest('hex').slice(0, 16)
}

function loadResults() {
  try { return JSON.parse(fs.readFileSync(RESULTS_PATH, 'utf-8')) }
  catch { return {} }
}

function saveResults(results) {
  fs.mkdirSync(path.dirname(RESULTS_PATH), { recursive: true })
  fs.writeFileSync(RESULTS_PATH, JSON.stringify(results, null, 2))
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

// ── Multi-batch submit + poll ────────────────────────────────────

async function submitBatch(baseUrl, slug, code, startTcNo) {
  const res = await fetch(`${baseUrl}/api/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ problemId: slug, language: 'cpp', code, startTcNo })
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    return { ok: false, error: `HTTP ${res.status}: ${text}` }
  }
  const body = await res.json()
  return body.jobId ? { ok: true, jobId: body.jobId } : { ok: false, error: 'No jobId' }
}

async function pollJob(baseUrl, jobId) {
  const deadline = Date.now() + POLL_TIMEOUT_MS
  while (Date.now() < deadline) {
    await sleep(POLL_INTERVAL_MS)
    const res = await fetch(`${baseUrl}/api/submit?jobId=${encodeURIComponent(jobId)}`)
    if (!res.ok) {
      if (res.status === 400) {
        const body = await res.json().catch(() => ({}))
        return { done: true, status: 'error', error: body.error || `HTTP ${res.status}` }
      }
      continue
    }
    const body = await res.json()
    if (!body.ready) continue
    if (body.timeout) return { done: true, status: 'timeout' }
    if (body.error) {
      const isCompile = /[Cc]ompil/.test(body.error)
      return { done: true, status: isCompile ? 'compile_error' : 'runtime_error', error: body.error }
    }
    return {
      done: true,
      accepted: !!body.accepted,
      allAccepted: !!body.allAccepted,
      totalTc: body.totalTc ?? null,
      passedTc: body.passedTc ?? 0,
      results: body.results ?? null
    }
  }
  return { done: true, status: 'timeout', error: 'Poll deadline exceeded' }
}

async function runProblem(baseUrl, slug, code) {
  let tcNo = 0
  let totalTc = null
  const MAX_BATCHES = 50

  for (let batch = 0; batch < MAX_BATCHES; batch++) {
    const sub = await submitBatch(baseUrl, slug, code, tcNo)
    if (!sub.ok) return { status: 'error', error: sub.error, passedTc: tcNo, totalTc }

    const result = await pollJob(baseUrl, sub.jobId)
    if (result.status) return { ...result, passedTc: tcNo, totalTc }

    totalTc = result.totalTc ?? totalTc

    if (result.allAccepted) {
      return { status: 'accepted', passedTc: result.passedTc, totalTc }
    }

    if (!result.accepted) {
      return { status: 'wrong_answer', passedTc: result.passedTc, totalTc }
    }

    // Partial batch accepted — continue with next
    const nextTcNo = result.passedTc ?? 0
    if (nextTcNo <= tcNo) {
      return { status: 'error', error: `Stuck at tc ${tcNo}`, passedTc: tcNo, totalTc }
    }
    tcNo = nextTcNo
  }
  return { status: 'error', error: `Exceeded ${MAX_BATCHES} batches`, passedTc: tcNo, totalTc }
}

// ── Isolated server management ───────────────────────────────────

async function startIsolatedServer() {
  fs.mkdirSync(ISOLATED_DATA_DIR, { recursive: true })
  const env = {
    ...process.env,
    DEVPREP_DATA_DIR: ISOLATED_DATA_DIR,
    PORT: String(ISOLATED_PORT)
  }
  const child = spawn('node', ['node_modules/.bin/vite', 'dev', '--port', String(ISOLATED_PORT)], {
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: false
  })
  // Wait for server to be ready
  const url = `http://localhost:${ISOLATED_PORT}`
  for (let i = 0; i < 30; i++) {
    await sleep(2000)
    try {
      const res = await fetch(url)
      if (res.ok || res.status === 200 || res.status === 302) {
        console.log(`Isolated server ready at ${url}`)
        return { child, url }
      }
    } catch { /* not ready yet */ }
  }
  child.kill()
  throw new Error('Isolated server failed to start')
}

function stopServer(child) {
  try { child.kill('SIGTERM') } catch {}
}

// ── Main ─────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2)
  const resume = args.includes('--resume')
  const noServer = args.includes('--no-server')
  const specificSlugs = args.filter(a => !a.startsWith('--'))

  const allSlugs = loadNc250Slugs()
  const slugs = specificSlugs.length > 0 ? specificSlugs : allSlugs

  let baseUrl = process.env.JUDGE_URL || `http://localhost:${ISOLATED_PORT}`
  let serverChild = null

  if (!noServer) {
    console.log('Launching isolated verification server...')
    console.log(`  Database: ${ISOLATED_DATA_DIR}`)
    console.log(`  Port: ${ISOLATED_PORT}`)
    const server = await startIsolatedServer()
    serverChild = server.child
    baseUrl = server.url
  }

  const results = loadResults()
  let passed = 0, failed = 0, errors = 0, skipped = 0

  try {
    for (const slug of slugs) {
      const refPath = path.join('problems', slug, 'solution.cpp.md')
      if (!fs.existsSync(refPath)) {
        results[slug] = { status: 'missing', error: 'No solution.cpp.md' }
        errors++
        saveResults(results)
        continue
      }

      const code = extractCppCode(refPath)
      if (!code) {
        results[slug] = { status: 'no_code', error: 'No cpp code block' }
        errors++
        saveResults(results)
        continue
      }

      const hash = sourceHash(code)

      // Resume: skip if same source hash already accepted
      if (resume && results[slug]?.status === 'accepted' && results[slug]?.sourceHash === hash) {
        skipped++
        passed++
        continue
      }

      process.stdout.write(`[${passed + failed + errors + 1}/${slugs.length}] ${slug}... `)
      try {
        const result = await runProblem(baseUrl, slug, code)
        results[slug] = { ...result, sourceHash: hash, timestamp: new Date().toISOString() }

        if (result.status === 'accepted') {
          passed++
          console.log(`✓ (${result.passedTc}/${result.totalTc})`)
        } else {
          failed++
          console.log(`✗ ${result.status}${result.error ? ': ' + result.error.slice(0, 120) : ''}`)
        }
      } catch (e) {
        results[slug] = { status: 'error', error: String(e.message || e), sourceHash: hash, timestamp: new Date().toISOString() }
        errors++
        console.log(`✗ ${e.message}`)
      }

      saveResults(results)
    }
  } finally {
    if (serverChild) {
      console.log('\nStopping isolated server...')
      stopServer(serverChild)
    }
  }

  const total = slugs.length
  console.log(`\nC++20 Runtime Verification`)
  console.log(`=========================`)
  console.log(`Total:        ${total}`)
  console.log(`Accepted:     ${passed}${skipped ? ` (${skipped} cached)` : ''}`)
  console.log(`Failed:       ${failed}`)
  console.log(`Errors:       ${errors}`)
  console.log(`Results:      ${RESULTS_PATH}`)
  console.log(`Isolated DB:  ${ISOLATED_DATA_DIR}`)

  if (failed > 0 || errors > 0) {
    console.log(`\nFailures:`)
    for (const slug of slugs) {
      const r = results[slug]
      if (r && r.status !== 'accepted') {
        console.log(`  ${slug}: ${r.status}${r.error ? ' — ' + r.error.slice(0, 100) : ''}`)
      }
    }
    process.exit(1)
  }
}

main().catch(e => { console.error(e); process.exit(1) })
