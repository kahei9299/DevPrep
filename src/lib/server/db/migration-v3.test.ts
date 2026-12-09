import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { SCHEMA_V1, SCHEMA_V3_NEW_TABLES, SCHEMA_V3_REVIEW_MIGRATION, REQUIRED_TABLES_V2, REQUIRED_TABLES_V3, getRequiredTablesForVersion } from './schema'
import { initDb, _setDb, _resetDb, closeDb, SCHEMA_VERSION } from './index'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'devprep-migration-v3-'))
}
function cleanup(dir: string) {
  fs.rmSync(dir, { recursive: true, force: true })
}

function createV2Db(dbPath: string): Database.Database {
  const db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.exec(SCHEMA_V1)
  const subCols = db.prepare("PRAGMA table_info(submissions)").all() as Array<{ name: string }>
  if (!subCols.some(c => c.name === 'submit_nonce')) {
    db.exec('ALTER TABLE submissions ADD COLUMN submit_nonce TEXT')
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_submissions_nonce ON submissions(submit_nonce) WHERE submit_nonce IS NOT NULL')
  const draftCols = db.prepare("PRAGMA table_info(editor_drafts)").all() as Array<{ name: string }>
  if (!draftCols.some(c => c.name === 'revision')) {
    db.exec('ALTER TABLE editor_drafts ADD COLUMN revision INTEGER NOT NULL DEFAULT 1')
  }
  db.pragma('user_version = 2')
  return db
}

describe('schema v3 migration', () => {
  let dir: string
  beforeEach(() => { dir = tmpDir() })
  afterEach(() => { closeDb(); _resetDb(); cleanup(dir) })

  it('fresh database creates v3 schema with all 12 tables', () => {
    const dbPath = path.join(dir, 'fresh.sqlite')
    const db = initDb(dbPath)
    _setDb(db)

    const version = db.pragma('user_version', { simple: true })
    expect(version).toBe(3)

    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all() as { name: string }[]
    const names = tables.map(t => t.name)
    for (const t of REQUIRED_TABLES_V3) {
      expect(names, `missing table: ${t}`).toContain(t)
    }
    db.close()
  })

  it('v2 database migrates to v3 preserving all review data', () => {
    const dbPath = path.join(dir, 'v2.sqlite')
    const v2 = createV2Db(dbPath)

    v2.prepare(`
      INSERT INTO review_schedule (slug, next_review, interval_days, ease_factor, repetitions, updated_at)
      VALUES ('two-sum', '2026-12-15', 6, 2.7, 3, '2026-12-09T10:00:00.000Z')
    `).run()
    v2.prepare(`
      INSERT INTO review_schedule (slug, next_review, interval_days, ease_factor, repetitions, updated_at)
      VALUES ('3sum', '2026-12-20', 16, 2.5, 5, '2026-12-04T10:00:00.000Z')
    `).run()
    v2.close()

    const db = initDb(dbPath)
    _setDb(db)

    expect(db.pragma('user_version', { simple: true })).toBe(3)

    const rows = db.prepare('SELECT * FROM review_schedule ORDER BY slug').all() as Array<{
      type: string; slug: string; next_review: string; interval_days: number; ease_factor: number; repetitions: number; updated_at: string
    }>
    expect(rows).toHaveLength(2)

    const threeSum = rows.find(r => r.slug === '3sum')!
    expect(threeSum.type).toBe('problem')
    expect(threeSum.next_review).toBe('2026-12-20')
    expect(threeSum.interval_days).toBe(16)
    expect(threeSum.ease_factor).toBe(2.5)
    expect(threeSum.repetitions).toBe(5)
    expect(threeSum.updated_at).toBe('2026-12-04T10:00:00.000Z')

    const twoSum = rows.find(r => r.slug === 'two-sum')!
    expect(twoSum.type).toBe('problem')
    expect(twoSum.interval_days).toBe(6)
    expect(twoSum.ease_factor).toBe(2.7)
    expect(twoSum.repetitions).toBe(3)

    db.close()
  })

  it('v2→v3 migration creates all new tables', () => {
    const dbPath = path.join(dir, 'v2-tables.sqlite')
    const v2 = createV2Db(dbPath)
    v2.close()

    const db = initDb(dbPath)
    _setDb(db)

    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all() as { name: string }[]
    const names = tables.map(t => t.name)
    expect(names).toContain('lesson_progress')
    expect(names).toContain('lesson_sessions')
    expect(names).toContain('lesson_answers')
    expect(names).toContain('exercise_progress')

    db.close()
  })

  it('review_schedule has (type, slug) composite primary key after migration', () => {
    const dbPath = path.join(dir, 'pk.sqlite')
    const v2 = createV2Db(dbPath)
    v2.close()

    const db = initDb(dbPath)
    _setDb(db)

    db.prepare(`
      INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('problem', 'two-sum', '2026-12-15', 1, 2.5, 0)
    `).run()
    db.prepare(`
      INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('lesson', 'two-sum', '2026-12-16', 1, 2.5, 0)
    `).run()

    const rows = db.prepare("SELECT type, slug FROM review_schedule WHERE slug = 'two-sum'").all() as Array<{ type: string; slug: string }>
    expect(rows).toHaveLength(2)
    expect(rows.map(r => r.type).sort()).toEqual(['lesson', 'problem'])

    db.close()
  })

  it('ON CONFLICT(type, slug) works for problem reviews', () => {
    const dbPath = path.join(dir, 'conflict.sqlite')
    const v2 = createV2Db(dbPath)
    v2.close()

    const db = initDb(dbPath)
    _setDb(db)

    db.prepare(`
      INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('problem', 'two-sum', '2026-12-15', 1, 2.5, 0)
    `).run()
    db.prepare(`
      INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('problem', 'two-sum', '2026-12-20', 6, 2.7, 1)
      ON CONFLICT(type, slug) DO UPDATE SET
        next_review = excluded.next_review,
        interval_days = excluded.interval_days,
        ease_factor = excluded.ease_factor,
        repetitions = excluded.repetitions
    `).run()

    const row = db.prepare("SELECT * FROM review_schedule WHERE type = 'problem' AND slug = 'two-sum'").get() as any
    expect(row.interval_days).toBe(6)
    expect(row.repetitions).toBe(1)

    db.close()
  })

  it('v2→v3 preserves existing coding data untouched', () => {
    const dbPath = path.join(dir, 'preserve.sqlite')
    const v2 = createV2Db(dbPath)
    v2.prepare("INSERT INTO notes (slug, content) VALUES ('two-sum', 'my notes')").run()
    v2.prepare("INSERT INTO user_progress (slug, language, solved) VALUES ('two-sum', 'python', 1)").run()
    v2.prepare(`
      INSERT INTO submissions (slug, language, code, is_run, verdict)
      VALUES ('two-sum', 'python', 'def twoSum(): pass', 0, 'accepted')
    `).run()
    v2.close()

    const db = initDb(dbPath)
    _setDb(db)

    const note = db.prepare("SELECT content FROM notes WHERE slug = 'two-sum'").get() as any
    expect(note.content).toBe('my notes')

    const progress = db.prepare("SELECT solved FROM user_progress WHERE slug = 'two-sum' AND language = 'python'").get() as any
    expect(progress.solved).toBe(1)

    const sub = db.prepare("SELECT verdict FROM submissions WHERE slug = 'two-sum'").get() as any
    expect(sub.verdict).toBe('accepted')

    db.close()
  })

  it('lesson_sessions enforces active session uniqueness per (slug, mode)', () => {
    const dbPath = path.join(dir, 'unique.sqlite')
    const db = initDb(dbPath)
    _setDb(db)

    db.prepare(`
      INSERT INTO lesson_sessions (id, slug, mode, assessment_snapshot, completed)
      VALUES ('s1', 'hash-maps', 'initial', '{}', 0)
    `).run()

    expect(() => {
      db.prepare(`
        INSERT INTO lesson_sessions (id, slug, mode, assessment_snapshot, completed)
        VALUES ('s2', 'hash-maps', 'initial', '{}', 0)
      `).run()
    }).toThrow()

    db.prepare(`
      UPDATE lesson_sessions SET completed = 1 WHERE id = 's1'
    `).run()
    db.prepare(`
      INSERT INTO lesson_sessions (id, slug, mode, assessment_snapshot, completed)
      VALUES ('s3', 'hash-maps', 'initial', '{}', 0)
    `).run()

    db.close()
  })

  it('lesson_answers enforces first-answer uniqueness per (session, question)', () => {
    const dbPath = path.join(dir, 'first-answer.sqlite')
    const db = initDb(dbPath)
    _setDb(db)

    db.prepare(`
      INSERT INTO lesson_sessions (id, slug, mode, assessment_snapshot, completed)
      VALUES ('s1', 'hash-maps', 'initial', '{}', 0)
    `).run()
    db.prepare(`
      INSERT INTO lesson_answers (session_id, slug, question_id, selected, correct, is_first)
      VALUES ('s1', 'hash-maps', 'q1', 0, 1, 1)
    `).run()

    expect(() => {
      db.prepare(`
        INSERT INTO lesson_answers (session_id, slug, question_id, selected, correct, is_first)
        VALUES ('s1', 'hash-maps', 'q1', 1, 0, 1)
      `).run()
    }).toThrow()

    db.close()
  })

  it('lesson_answers cascade delete when session is deleted', () => {
    const dbPath = path.join(dir, 'cascade.sqlite')
    const db = initDb(dbPath)
    _setDb(db)

    db.prepare(`
      INSERT INTO lesson_sessions (id, slug, mode, assessment_snapshot, completed)
      VALUES ('s1', 'hash-maps', 'initial', '{}', 0)
    `).run()
    db.prepare(`
      INSERT INTO lesson_answers (session_id, slug, question_id, selected, correct, is_first)
      VALUES ('s1', 'hash-maps', 'q1', 0, 1, 1)
    `).run()
    db.prepare(`
      INSERT INTO lesson_answers (session_id, slug, question_id, selected, correct, is_first)
      VALUES ('s1', 'hash-maps', 'q2', 2, 0, 1)
    `).run()

    const before = db.prepare("SELECT COUNT(*) as c FROM lesson_answers WHERE session_id = 's1'").get() as any
    expect(before.c).toBe(2)

    db.prepare("DELETE FROM lesson_sessions WHERE id = 's1'").run()

    const after = db.prepare("SELECT COUNT(*) as c FROM lesson_answers WHERE session_id = 's1'").get() as any
    expect(after.c).toBe(0)

    db.close()
  })

  it('re-running migration on v3 database is idempotent', () => {
    const dbPath = path.join(dir, 'idempotent.sqlite')
    const db1 = initDb(dbPath)
    db1.close()

    const db2 = initDb(dbPath)
    _setDb(db2)
    expect(db2.pragma('user_version', { simple: true })).toBe(3)
    db2.close()
  })
})

describe('getRequiredTablesForVersion', () => {
  it('returns v2 tables for version 2', () => {
    const tables = getRequiredTablesForVersion(2)
    expect(tables).toEqual(REQUIRED_TABLES_V2)
    expect(tables).not.toContain('lesson_progress')
  })

  it('returns v3 tables for version 3', () => {
    const tables = getRequiredTablesForVersion(3)
    expect(tables).toEqual(REQUIRED_TABLES_V3)
    expect(tables).toContain('lesson_progress')
    expect(tables).toContain('lesson_sessions')
    expect(tables).toContain('lesson_answers')
    expect(tables).toContain('exercise_progress')
  })

  it('returns v2 tables for version 1', () => {
    expect(getRequiredTablesForVersion(1)).toEqual(REQUIRED_TABLES_V2)
  })
})
