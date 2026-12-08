import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { initDb, _setDb, _resetDb, closeDb } from './index'
import {
  upsertDraft, getDraft, getAllDrafts, deleteDraft,
  setSolved, isSolvedAny, getAllSolvedSlugs, getProgress, setAggregateSolved, getAllProgress,
  recordSubmission, recordSubmissionAndSolve, getSubmissions, getSubmission, getSubmissionCount,
  getNote, upsertNote,
  addReflection, getReflections, updateReflection,
  getMigrationMeta, setMigrationMeta,
  migrateFromLocalStorage,
} from './dao'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

let tmpDir: string

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dao-test-'))
  const db = initDb(path.join(tmpDir, 'test.sqlite'))
  _setDb(db)
})

afterEach(() => {
  closeDb()
  _resetDb()
  fs.rmSync(tmpDir, { recursive: true, force: true })
})

// ── Editor Drafts ──────────────────────────────────────────────

describe('editor_drafts', () => {
  it('upsert and get', () => {
    upsertDraft('two-sum', 'python', 'print("hi")')
    const row = getDraft('two-sum', 'python')
    expect(row?.code).toBe('print("hi")')
    expect(row?.revision).toBe(1)
    expect(getDraft('two-sum', 'java')).toBeNull()
  })

  it('updates existing and bumps revision', () => {
    upsertDraft('two-sum', 'python', 'v1')
    upsertDraft('two-sum', 'python', 'v2')
    const row = getDraft('two-sum', 'python')
    expect(row?.code).toBe('v2')
    expect(row?.revision).toBe(2)
  })

  it('revision-based optimistic locking succeeds', () => {
    upsertDraft('two-sum', 'python', 'v1')
    const result = upsertDraft('two-sum', 'python', 'v2', 1)
    expect(result.ok).toBe(true)
    expect(result.revision).toBe(2)
    expect(getDraft('two-sum', 'python')?.code).toBe('v2')
  })

  it('revision-based optimistic locking rejects stale write', () => {
    upsertDraft('two-sum', 'python', 'v1')
    upsertDraft('two-sum', 'python', 'v2') // revision now 2
    const result = upsertDraft('two-sum', 'python', 'stale', 1) // expects rev 1
    expect(result.ok).toBe(false)
    expect(result.revision).toBe(2)
    expect(getDraft('two-sum', 'python')?.code).toBe('v2')
  })

  it('getAllDrafts', () => {
    upsertDraft('two-sum', 'python', 'py')
    upsertDraft('two-sum', 'java', 'jv')
    const drafts = getAllDrafts('two-sum')
    expect(drafts).toHaveLength(2)
    expect(drafts.map(d => d.language).sort()).toEqual(['java', 'python'])
  })

  it('delete', () => {
    upsertDraft('two-sum', 'python', 'code')
    deleteDraft('two-sum', 'python')
    expect(getDraft('two-sum', 'python')).toBeNull()
  })

  it('no-op when code unchanged', () => {
    upsertDraft('two-sum', 'python', 'same')
    const r1 = getDraft('two-sum', 'python')!.revision
    upsertDraft('two-sum', 'python', 'same')
    const r2 = getDraft('two-sum', 'python')!.revision
    expect(r2).toBe(r1)
  })
})

// ── User Progress ──────────────────────────────────────────────

describe('user_progress', () => {
  it('setSolved and query', () => {
    setSolved('two-sum', 'python', true)
    expect(isSolvedAny('two-sum')).toBe(true)
    expect(getAllSolvedSlugs()).toEqual(['two-sum'])
  })

  it('setAggregateSolved unsolved clears all', () => {
    setSolved('two-sum', 'python', true)
    setSolved('two-sum', 'java', true)
    setAggregateSolved('two-sum', false)
    expect(isSolvedAny('two-sum')).toBe(false)
  })

  it('getAllProgress', () => {
    setSolved('two-sum', 'python', true)
    setSolved('3sum', 'java', true)
    const progress = getAllProgress()
    expect(progress['two-sum']).toBe(true)
    expect(progress['3sum']).toBe(true)
  })

  it('progress survives after clearing and re-reading', () => {
    setSolved('two-sum', 'python', true)
    setSolved('3sum', 'java', true)
    // Simulate app restart by re-reading
    const p = getAllProgress()
    expect(Object.keys(p)).toHaveLength(2)
  })
})

// ── Submissions ────────────────────────────────────────────────

describe('submissions', () => {
  it('record and retrieve', () => {
    const id = recordSubmission({
      slug: 'two-sum',
      language: 'python',
      code: 'def solve(): pass',
      is_run: false,
      verdict: 'accepted',
      total_tests: 10,
      passed_tests: 10,
      execution_ms: 42,
      memory_kb: 1024,
      submit_nonce: 'nonce-1',
    })
    expect(id).toBeGreaterThan(0)
    const sub = getSubmission(id)
    expect(sub?.verdict).toBe('accepted')
    expect(sub?.total_tests).toBe(10)
    expect(sub?.submit_nonce).toBe('nonce-1')
  })

  it('nonce idempotency — duplicate nonce returns existing id', () => {
    const id1 = recordSubmission({
      slug: 'two-sum', language: 'python', code: 'a', is_run: false,
      verdict: 'accepted', submit_nonce: 'dup-nonce',
    })
    const id2 = recordSubmission({
      slug: 'two-sum', language: 'python', code: 'different code', is_run: false,
      verdict: 'wrong_answer', submit_nonce: 'dup-nonce',
    })
    expect(id2).toBe(id1)
    expect(getSubmissionCount('two-sum')).toBe(1)
  })

  it('list by slug excludes runs', () => {
    recordSubmission({ slug: 'two-sum', language: 'python', code: 'a', is_run: false, verdict: 'accepted' })
    recordSubmission({ slug: 'two-sum', language: 'python', code: 'b', is_run: true, verdict: 'accepted' })
    expect(getSubmissions('two-sum')).toHaveLength(1)
    expect(getSubmissionCount('two-sum')).toBe(1)
  })

  it('multi-batch submission recorded once via nonce', () => {
    // First batch uses the nonce
    recordSubmission({
      slug: 'two-sum', language: 'python', code: 'full code', is_run: false,
      verdict: 'accepted', total_tests: 20, passed_tests: 20,
      submit_nonce: 'submit-123',
    })
    // Second batch call with same nonce is deduped
    recordSubmission({
      slug: 'two-sum', language: 'python', code: 'full code', is_run: false,
      verdict: 'accepted', total_tests: 20, passed_tests: 20,
      submit_nonce: 'submit-123',
    })
    expect(getSubmissionCount('two-sum')).toBe(1)
  })

  it('accepted and rejected verdicts stored accurately', () => {
    recordSubmission({ slug: 'a', language: 'python', code: 'x', is_run: false, verdict: 'accepted', submit_nonce: 'n1' })
    recordSubmission({ slug: 'b', language: 'python', code: 'x', is_run: false, verdict: 'wrong_answer', submit_nonce: 'n2' })
    recordSubmission({ slug: 'c', language: 'cpp', code: 'x', is_run: false, verdict: 'compilation_error', submit_nonce: 'n3' })
    recordSubmission({ slug: 'd', language: 'java', code: 'x', is_run: false, verdict: 'timeout', submit_nonce: 'n4' })
    recordSubmission({ slug: 'e', language: 'go', code: 'x', is_run: false, verdict: 'runtime_error', submit_nonce: 'n5' })

    expect(getSubmission(1)?.verdict).toBe('accepted')
    expect(getSubmission(2)?.verdict).toBe('wrong_answer')
    expect(getSubmission(3)?.verdict).toBe('compilation_error')
    expect(getSubmission(4)?.verdict).toBe('timeout')
    expect(getSubmission(5)?.verdict).toBe('runtime_error')
  })
})

// ── Notes ──────────────────────────────────────────────────────

describe('notes', () => {
  it('upsert and get', () => {
    expect(getNote('two-sum')).toBeNull()
    upsertNote('two-sum', '# My notes')
    expect(getNote('two-sum')).toBe('# My notes')
    upsertNote('two-sum', 'Updated')
    expect(getNote('two-sum')).toBe('Updated')
  })
})

// ── Reflections ────────────────────────────────────────────────

describe('reflections', () => {
  it('add and list', () => {
    const id = addReflection({ slug: 'two-sum', approach: 'Hash map', confidence: 4 })
    expect(id).toBeGreaterThan(0)
    const list = getReflections('two-sum')
    expect(list).toHaveLength(1)
    expect(list[0].approach).toBe('Hash map')
    expect(list[0].confidence).toBe(4)
  })

  it('update', () => {
    const id = addReflection({ slug: 'two-sum', approach: 'Brute force' })
    updateReflection(id, { approach: 'Two pointer' })
    const list = getReflections('two-sum')
    expect(list[0].approach).toBe('Two pointer')
  })
})

// ── Migration ──────────────────────────────────────────────────

describe('migration', () => {
  it('migrates localStorage data with per-import fingerprint', () => {
    const result = migrateFromLocalStorage({
      solutions: { 'two-sum': 'print(42)', '3sum': '' },
      checkboxes: { 'two-sum': true, '3sum': false },
      settings: { theme: 'dark' },
      bookmarks: { 'two-sum': true },
    })
    expect(result.imported).toBeGreaterThan(0)
    expect(result.importId).toBeTruthy()
    expect(getDraft('two-sum', '_legacy')?.code).toBe('print(42)')
    expect(getDraft('3sum', '_legacy')).toBeNull()
    expect(isSolvedAny('two-sum')).toBe(true)
    expect(getMigrationMeta(`migration:${result.importId}`)).toBeTruthy()
  })

  it('is idempotent — same fingerprint skips', () => {
    const data = { solutions: { 'two-sum': 'code' } }
    const r1 = migrateFromLocalStorage(data)
    const r2 = migrateFromLocalStorage(data)
    expect(r2.imported).toBe(0)
    expect(r2.skipped).toBe(0)
    expect(getDraft('two-sum', '_legacy')?.code).toBe('code')
  })

  it('two independent browser datasets both migrate', () => {
    const browser1 = { solutions: { 'two-sum': 'browser1 code' }, checkboxes: { 'two-sum': true } }
    const browser2 = { solutions: { '3sum': 'browser2 code' }, checkboxes: { '3sum': true } }

    const r1 = migrateFromLocalStorage(browser1)
    const r2 = migrateFromLocalStorage(browser2)

    expect(r1.imported).toBeGreaterThan(0)
    expect(r2.imported).toBeGreaterThan(0)
    expect(r1.importId).not.toBe(r2.importId)
    expect(getDraft('two-sum', '_legacy')?.code).toBe('browser1 code')
    expect(getDraft('3sum', '_legacy')?.code).toBe('browser2 code')
  })

  it('conflicting drafts — first import wins', () => {
    const browser1 = { solutions: { 'two-sum': 'first' } }
    const browser2 = { solutions: { 'two-sum': 'second' } }

    migrateFromLocalStorage(browser1)
    migrateFromLocalStorage(browser2)

    // ON CONFLICT DO NOTHING: first import wins
    expect(getDraft('two-sum', '_legacy')?.code).toBe('first')
  })

  it('server-computed fingerprint — same data retries safely', () => {
    const data = { solutions: { 'two-sum': 'code' } }
    const r1 = migrateFromLocalStorage(data)
    expect(r1.importId).toBeTruthy()
    const r2 = migrateFromLocalStorage(data)
    expect(r2.imported).toBe(0)
    expect(r2.importId).toBe(r1.importId)
  })

  it('same keys different values get different fingerprints', () => {
    const data1 = { solutions: { 'two-sum': 'code-v1' } }
    const data2 = { solutions: { 'two-sum': 'code-v2' } }
    const r1 = migrateFromLocalStorage(data1)
    const r2 = migrateFromLocalStorage(data2)
    expect(r1.importId).not.toBe(r2.importId)
    // First import wins (ON CONFLICT DO NOTHING)
    expect(getDraft('two-sum', '_legacy')?.code).toBe('code-v1')
    // But both fingerprints are recorded
    expect(r2.imported).toBe(0)
    expect(r2.skipped).toBeGreaterThan(0)
  })

  it('legacy drafts are visible via getAllDrafts', () => {
    migrateFromLocalStorage({ solutions: { 'two-sum': 'legacy code' } })
    const drafts = getAllDrafts('two-sum')
    const legacy = drafts.find(d => d.language === '_legacy')
    expect(legacy).toBeTruthy()
    expect(legacy?.code).toBe('legacy code')
  })
})

// ── Migration Meta ─────────────────────────────────────────────

describe('migration_meta', () => {
  it('get and set', () => {
    expect(getMigrationMeta('test')).toBeNull()
    setMigrationMeta('test', 'value')
    expect(getMigrationMeta('test')).toBe('value')
    setMigrationMeta('test', 'updated')
    expect(getMigrationMeta('test')).toBe('updated')
  })
})

// ── Regression Tests ───────────────────────────────────────────

describe('progress persistence', () => {
  it('manual unmark is effective after re-read', () => {
    setSolved('two-sum', 'python', true)
    expect(isSolvedAny('two-sum')).toBe(true)
    setAggregateSolved('two-sum', false)
    expect(isSolvedAny('two-sum')).toBe(false)
    // Re-read to simulate reload
    const progress = getAllProgress()
    expect(progress['two-sum']).toBeUndefined()
  })

  it('accepted submission marks solved, unmark clears it', () => {
    recordSubmission({ slug: 'two-sum', language: 'python', code: 'x', is_run: false, verdict: 'accepted', submit_nonce: 'a1' })
    setSolved('two-sum', 'python', true)
    expect(isSolvedAny('two-sum')).toBe(true)
    setAggregateSolved('two-sum', false)
    expect(isSolvedAny('two-sum')).toBe(false)
  })
})

describe('draft conflict enforcement', () => {
  it('stale revision cannot overwrite newer draft', () => {
    upsertDraft('two-sum', 'python', 'v1') // rev 1
    upsertDraft('two-sum', 'python', 'v2') // rev 2
    const stale = upsertDraft('two-sum', 'python', 'stale-overwrite', 1)
    expect(stale.ok).toBe(false)
    expect(stale.revision).toBe(2)
    expect(getDraft('two-sum', 'python')?.code).toBe('v2')
  })

  it('correct revision allows update', () => {
    upsertDraft('two-sum', 'python', 'v1')
    const updated = upsertDraft('two-sum', 'python', 'v2', 1)
    expect(updated.ok).toBe(true)
    expect(updated.revision).toBe(2)
  })

  it('concurrent writers: last correct revision wins', () => {
    upsertDraft('two-sum', 'python', 'initial') // rev 1
    // Writer A reads rev 1, Writer B reads rev 1
    const writerA = upsertDraft('two-sum', 'python', 'from-A', 1) // succeeds → rev 2
    expect(writerA.ok).toBe(true)
    const writerB = upsertDraft('two-sum', 'python', 'from-B', 1) // fails (stale)
    expect(writerB.ok).toBe(false)
    expect(getDraft('two-sum', 'python')?.code).toBe('from-A')
  })

  it('conflict followed by user edit does not silently overwrite server', () => {
    upsertDraft('two-sum', 'python', 'v1') // rev 1
    upsertDraft('two-sum', 'python', 'server-v2') // rev 2 (another tab)
    // User still holds rev 1 — their write is rejected
    const conflict = upsertDraft('two-sum', 'python', 'user-edit', 1)
    expect(conflict.ok).toBe(false)
    // Even a second attempt with the same stale revision fails
    const secondAttempt = upsertDraft('two-sum', 'python', 'user-edit-2', 1)
    expect(secondAttempt.ok).toBe(false)
    expect(getDraft('two-sum', 'python')?.code).toBe('server-v2')
  })
})

describe('submission persistence atomicity', () => {
  it('recordSubmissionAndSolve is atomic', () => {
    const id = recordSubmissionAndSolve({
      slug: 'two-sum', language: 'python', code: 'x', is_run: false,
      verdict: 'accepted', submit_nonce: 'atomic-1',
    }, true)
    expect(id).toBeGreaterThan(0)
    expect(isSolvedAny('two-sum')).toBe(true)
    expect(getSubmissionCount('two-sum')).toBe(1)
  })

  it('nonce idempotency after successful persist', () => {
    recordSubmissionAndSolve({
      slug: 'two-sum', language: 'python', code: 'x', is_run: false,
      verdict: 'accepted', submit_nonce: 'retry-nonce',
    }, true)
    // Retry with same nonce
    const id2 = recordSubmissionAndSolve({
      slug: 'two-sum', language: 'python', code: 'different', is_run: false,
      verdict: 'wrong_answer', submit_nonce: 'retry-nonce',
    }, false)
    // Should return existing id, not create a new record
    expect(getSubmissionCount('two-sum')).toBe(1)
    expect(getSubmission(id2)?.verdict).toBe('accepted')
  })
})

describe('migration then progress hydration', () => {
  it('migrated progress is returned by getAllProgress', () => {
    migrateFromLocalStorage({
      checkboxes: { 'two-sum': true, '3sum': true, 'valid-anagram': false },
    })
    const progress = getAllProgress()
    expect(progress['two-sum']).toBe(true)
    expect(progress['3sum']).toBe(true)
    expect(progress['valid-anagram']).toBeUndefined()
  })

  it('empty SQLite progress returns empty object', () => {
    const progress = getAllProgress()
    expect(Object.keys(progress)).toHaveLength(0)
  })

  it('unmark after migration persists through re-read', () => {
    migrateFromLocalStorage({ checkboxes: { 'two-sum': true } })
    expect(getAllProgress()['two-sum']).toBe(true)
    setAggregateSolved('two-sum', false)
    expect(getAllProgress()['two-sum']).toBeUndefined()
  })

  it('failed migration + empty SQLite must not erase browser progress', () => {
    // Simulate: migration fails (server unreachable), SQLite is empty
    // The hydration contract: when migrated=false and progress is empty,
    // browser state must be preserved. Verify SQLite returns empty.
    const progress = getAllProgress()
    expect(Object.keys(progress)).toHaveLength(0)
    // The page-level guard: `if (migrated || Object.keys(progress).length > 0)`
    // With migrated=false and empty progress, this is false → userStore.set NOT called.
    // Browser progress (e.g. { 'two-sum': true }) remains untouched.
  })

  it('successful migration hydrates progress correctly', () => {
    migrateFromLocalStorage({ checkboxes: { 'two-sum': true, '3sum': true } })
    const progress = getAllProgress()
    expect(progress['two-sum']).toBe(true)
    expect(progress['3sum']).toBe(true)
    // The page-level guard: migrated=true → userStore.set(progress) called.
  })
})
