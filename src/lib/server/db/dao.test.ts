import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { initDb, _setDb, _resetDb, closeDb } from './index'
import {
  upsertDraft, getDraft, getAllDrafts, deleteDraft,
  setSolved, isSolvedAny, getAllSolvedSlugs, getProgress, setAggregateSolved, getAllProgress,
  recordSubmission, getSubmissions, getSubmission, getSubmissionCount,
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

describe('editor_drafts', () => {
  it('upsert and get', () => {
    upsertDraft('two-sum', 'python', 'print("hi")')
    expect(getDraft('two-sum', 'python')).toBe('print("hi")')
    expect(getDraft('two-sum', 'java')).toBeNull()
  })

  it('updates existing', () => {
    upsertDraft('two-sum', 'python', 'v1')
    upsertDraft('two-sum', 'python', 'v2')
    expect(getDraft('two-sum', 'python')).toBe('v2')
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
})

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
})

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
    })
    expect(id).toBeGreaterThan(0)
    const sub = getSubmission(id)
    expect(sub?.verdict).toBe('accepted')
    expect(sub?.total_tests).toBe(10)
  })

  it('list by slug', () => {
    recordSubmission({ slug: 'two-sum', language: 'python', code: 'a', is_run: false, verdict: 'accepted' })
    recordSubmission({ slug: 'two-sum', language: 'java', code: 'b', is_run: false, verdict: 'wrong_answer' })
    recordSubmission({ slug: '3sum', language: 'python', code: 'c', is_run: false, verdict: 'timeout' })
    expect(getSubmissions('two-sum')).toHaveLength(2)
    expect(getSubmissionCount('two-sum')).toBe(2)
    expect(getSubmissionCount('3sum')).toBe(1)
  })
})

describe('notes', () => {
  it('upsert and get', () => {
    expect(getNote('two-sum')).toBeNull()
    upsertNote('two-sum', '# My notes')
    expect(getNote('two-sum')).toBe('# My notes')
    upsertNote('two-sum', 'Updated')
    expect(getNote('two-sum')).toBe('Updated')
  })
})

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

describe('migration', () => {
  it('migrates localStorage data', () => {
    const result = migrateFromLocalStorage({
      solutions: { 'two-sum': 'print(42)', '3sum': '' },
      checkboxes: { 'two-sum': true, '3sum': false },
      settings: { theme: 'dark' },
      bookmarks: { 'two-sum': true },
    })
    expect(result.imported).toBeGreaterThan(0)
    // Solutions become _legacy drafts
    expect(getDraft('two-sum', '_legacy')).toBe('print(42)')
    // Empty solutions are skipped
    expect(getDraft('3sum', '_legacy')).toBeNull()
    // Checkboxes become progress
    expect(isSolvedAny('two-sum')).toBe(true)
    // Migration meta is set
    expect(getMigrationMeta('localStorage_migrated')).toBeTruthy()
  })

  it('is idempotent', () => {
    const r1 = migrateFromLocalStorage({ solutions: { 'two-sum': 'code' } })
    const r2 = migrateFromLocalStorage({ solutions: { 'two-sum': 'newer code' } })
    // Second migration skips because ON CONFLICT DO NOTHING
    expect(r2.skipped).toBeGreaterThan(0)
    expect(getDraft('two-sum', '_legacy')).toBe('code')
  })
})

describe('migration_meta', () => {
  it('get and set', () => {
    expect(getMigrationMeta('test')).toBeNull()
    setMigrationMeta('test', 'value')
    expect(getMigrationMeta('test')).toBe('value')
    setMigrationMeta('test', 'updated')
    expect(getMigrationMeta('test')).toBe('updated')
  })
})
