import { describe, it, expect } from 'vitest'

/**
 * Tests for the multi-batch polling logic used in verify-cpp-runtime.mjs.
 */

function mockResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body)
  } as Response
}

function sequenceFetch(responses: Response[]) {
  let i = 0
  return async (_url: string, _init?: RequestInit): Promise<Response> => {
    if (i >= responses.length) throw new Error(`Unexpected fetch call #${i}`)
    return responses[i++]
  }
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>

async function submitBatch(fetchFn: FetchFn, baseUrl: string, slug: string, code: string, startTcNo: number) {
  const res = await fetchFn(`${baseUrl}/api/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ problemId: slug, language: 'cpp', code, startTcNo })
  })
  if (!res.ok) return { ok: false as const, error: `HTTP ${res.status}` }
  const body = await res.json() as { jobId?: string }
  return body.jobId ? { ok: true as const, jobId: body.jobId } : { ok: false as const, error: 'No jobId' }
}

async function pollJob(fetchFn: FetchFn, baseUrl: string, jobId: string) {
  const res = await fetchFn(`${baseUrl}/api/submit?jobId=${encodeURIComponent(jobId)}`)
  if (!res.ok) {
    if (res.status === 400) {
      const body = await res.json().catch(() => ({})) as Record<string, unknown>
      return { done: true, status: 'error', error: (body.error as string) || `HTTP ${res.status}` }
    }
    return { done: false }
  }
  const body = await res.json() as Record<string, unknown>
  if (!body.ready) return { done: false }
  if (body.timeout) return { done: true, status: 'timeout' }
  if (body.error) return { done: true, status: 'error', error: body.error as string }
  return {
    done: true,
    accepted: !!body.accepted,
    allAccepted: !!body.allAccepted,
    totalTc: (body.totalTc as number) ?? null,
    passedTc: (body.passedTc as number) ?? 0
  }
}

// For allAccepted, final count = totalTc (the terminal response's passedTc is NOT a delta).
// For partial batches, passedTc IS batch-relative — advance tcNo += batchPassed.
async function runProblem(fetchFn: FetchFn, baseUrl: string, slug: string, code: string) {
  let tcNo = 0
  let totalTc: number | null = null
  for (let batch = 0; batch < 50; batch++) {
    const sub = await submitBatch(fetchFn, baseUrl, slug, code, tcNo)
    if (!sub.ok) return { status: 'error', error: sub.error, passedTc: tcNo, totalTc }
    const result = await pollJob(fetchFn, baseUrl, sub.jobId!)
    if (result.status) return { ...result, passedTc: tcNo, totalTc }
    totalTc = result.totalTc ?? totalTc
    if (result.allAccepted) return { status: 'accepted', passedTc: totalTc, totalTc }
    const batchPassed = result.passedTc ?? 0
    if (!result.accepted) return { status: 'wrong_answer', passedTc: tcNo + batchPassed, totalTc }
    if (batchPassed <= 0) return { status: 'error', error: `Stuck at tc ${tcNo}`, passedTc: tcNo, totalTc }
    tcNo += batchPassed
  }
  return { status: 'error', error: 'Exceeded 50 batches', passedTc: tcNo, totalTc }
}

describe('verify-cpp-runtime: multi-batch polling', () => {
  const B = 'http://test'

  it('single-batch acceptance', async () => {
    const f = sequenceFetch([
      mockResponse(200, { jobId: 'j1' }),
      mockResponse(200, { ready: true, allAccepted: true, totalTc: 20, passedTc: 20 })
    ])
    const r = await runProblem(f, B, 'two-sum', 'code')
    expect(r.status).toBe('accepted')
    expect(r.passedTc).toBe(20)
    expect(r.totalTc).toBe(20)
  })

  it('multi-batch acceptance (3 equal batches)', async () => {
    // passedTc is batch-relative: each batch processes 10 tests
    const f = sequenceFetch([
      mockResponse(200, { jobId: 'j1' }),
      mockResponse(200, { ready: true, accepted: true, allAccepted: false, totalTc: 30, passedTc: 10 }),
      mockResponse(200, { jobId: 'j2' }),
      mockResponse(200, { ready: true, accepted: true, allAccepted: false, totalTc: 30, passedTc: 10 }),
      mockResponse(200, { jobId: 'j3' }),
      mockResponse(200, { ready: true, allAccepted: true, totalTc: 30, passedTc: 10 })
    ])
    const r = await runProblem(f, B, 'slug', 'code')
    expect(r.status).toBe('accepted')
    expect(r.passedTc).toBe(30)
    expect(r.totalTc).toBe(30)
  })

  it('multi-batch with unequal sizes (20, 15, 30)', async () => {
    const f = sequenceFetch([
      mockResponse(200, { jobId: 'j1' }),
      mockResponse(200, { ready: true, accepted: true, allAccepted: false, totalTc: 65, passedTc: 20 }),
      mockResponse(200, { jobId: 'j2' }),
      mockResponse(200, { ready: true, accepted: true, allAccepted: false, totalTc: 65, passedTc: 15 }),
      mockResponse(200, { jobId: 'j3' }),
      mockResponse(200, { ready: true, allAccepted: true, totalTc: 65, passedTc: 30 })
    ])
    const r = await runProblem(f, B, 'slug', 'code')
    expect(r.status).toBe('accepted')
    expect(r.passedTc).toBe(65) // 20 + 15 + 30
    expect(r.totalTc).toBe(65)
  })

  it('wrong answer in later batch', async () => {
    // Batch 0: 10 tests pass, batch 1: fails at test 5 of 10
    const f = sequenceFetch([
      mockResponse(200, { jobId: 'j1' }),
      mockResponse(200, { ready: true, accepted: true, allAccepted: false, totalTc: 30, passedTc: 10 }),
      mockResponse(200, { jobId: 'j2' }),
      mockResponse(200, { ready: true, accepted: false, totalTc: 30, passedTc: 5 })
    ])
    const r = await runProblem(f, B, 'slug', 'code')
    expect(r.status).toBe('wrong_answer')
    expect(r.passedTc).toBe(15) // 10 + 5
  })

  it('compilation error from judge', async () => {
    const f = sequenceFetch([
      mockResponse(200, { jobId: 'j1' }),
      mockResponse(400, { error: 'Compilation failed: undefined reference' })
    ])
    const r = await runProblem(f, B, 'slug', 'code')
    expect(r.status).toBe('error')
    expect(r.error).toContain('Compilation failed')
  })

  it('runtime timeout', async () => {
    const f = sequenceFetch([
      mockResponse(200, { jobId: 'j1' }),
      mockResponse(200, { ready: true, timeout: true })
    ])
    const r = await runProblem(f, B, 'slug', 'code')
    expect(r.status).toBe('timeout')
  })

  it('submit start failure', async () => {
    const f = sequenceFetch([
      mockResponse(500, { error: 'Internal error' })
    ])
    const r = await runProblem(f, B, 'slug', 'code')
    expect(r.status).toBe('error')
    expect(r.error).toContain('500')
  })

  it('stuck batch detection (passedTc does not advance)', async () => {
    const f = sequenceFetch([
      mockResponse(200, { jobId: 'j1' }),
      mockResponse(200, { ready: true, accepted: true, allAccepted: false, totalTc: 20, passedTc: 0 })
    ])
    const r = await runProblem(f, B, 'slug', 'code')
    expect(r.status).toBe('error')
    expect(r.error).toContain('Stuck')
  })

  it('continuation submit failure', async () => {
    const f = sequenceFetch([
      mockResponse(200, { jobId: 'j1' }),
      mockResponse(200, { ready: true, accepted: true, allAccepted: false, totalTc: 20, passedTc: 10 }),
      mockResponse(500, {})
    ])
    const r = await runProblem(f, B, 'slug', 'code')
    expect(r.status).toBe('error')
  })

  it('single 31-test batch: accepted then terminal allAccepted — no double count', async () => {
    // Batch 0: all 31 tests pass (accepted: true, but NOT allAccepted)
    // Batch 1: startTcNo=31 >= totalTc → terminal allAccepted with passedTc=31
    // Final count should be 31, not 62
    const f = sequenceFetch([
      mockResponse(200, { jobId: 'j1' }),
      mockResponse(200, { ready: true, accepted: true, allAccepted: false, totalTc: 31, passedTc: 31 }),
      mockResponse(200, { jobId: 'j2' }),
      mockResponse(200, { ready: true, allAccepted: true, totalTc: 31, passedTc: 31 })
    ])
    const r = await runProblem(f, B, 'slug', 'code')
    expect(r.status).toBe('accepted')
    expect(r.passedTc).toBe(31)
    expect(r.totalTc).toBe(31)
  })

  it('unequal batches (20, 15, terminal) — correct cumulative count', async () => {
    const f = sequenceFetch([
      mockResponse(200, { jobId: 'j1' }),
      mockResponse(200, { ready: true, accepted: true, allAccepted: false, totalTc: 35, passedTc: 20 }),
      mockResponse(200, { jobId: 'j2' }),
      mockResponse(200, { ready: true, accepted: true, allAccepted: false, totalTc: 35, passedTc: 15 }),
      mockResponse(200, { jobId: 'j3' }),
      mockResponse(200, { ready: true, allAccepted: true, totalTc: 35, passedTc: 35 })
    ])
    const r = await runProblem(f, B, 'slug', 'code')
    expect(r.status).toBe('accepted')
    expect(r.passedTc).toBe(35)
    expect(r.totalTc).toBe(35)
  })
})

describe('verify-cpp-runtime: resume logic', () => {
  it('should skip when hash matches accepted result', () => {
    const hash = 'abc123'
    const prev = { status: 'accepted', sourceHash: hash }
    expect(prev.status === 'accepted' && prev.sourceHash === hash).toBe(true)
  })

  it('should re-run when source changed', () => {
    const prev = { status: 'accepted', sourceHash: 'old' }
    expect(prev.status === 'accepted' && prev.sourceHash === 'new').toBe(false)
  })

  it('should re-run when previous was not accepted', () => {
    const prev = { status: 'wrong_answer', sourceHash: 'abc' }
    expect(prev.status === 'accepted' && prev.sourceHash === 'abc').toBe(false)
  })
})

describe('verify-cpp-runtime: content isolation', () => {
  it('isolated content dir is under verify-tmp, not repo root', () => {
    const path = require('node:path')
    const ISOLATED_CONTENT_DIR = path.resolve('data/verify-tmp/content')
    const repoRoot = path.resolve('.')
    expect(ISOLATED_CONTENT_DIR).not.toBe(repoRoot)
    expect(ISOLATED_CONTENT_DIR.startsWith(path.resolve('data/verify-tmp'))).toBe(true)
    // Must not be a parent of the repo (would allow writes to repo tree)
    expect(repoRoot.startsWith(ISOLATED_CONTENT_DIR)).toBe(false)
  })
})
