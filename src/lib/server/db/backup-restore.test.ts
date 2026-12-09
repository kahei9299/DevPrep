import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { SCHEMA_V1 } from './schema'
import { initDb, closeDb, getDb, _setDb, _resetDb, SCHEMA_VERSION } from './index'
import { createBackup, validateBackup, restoreFromBackup } from './backup'
import { getReviewSchedule, ensureProblemReviewScheduled } from './dao'
import { createSession, getSession, recordAnswer, getSessionAnswers, getLessonProgress, upsertLessonProgress } from './lessonDao'

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'devprep-backup-test-'))
}
function cleanup(dir: string) {
  fs.rmSync(dir, { recursive: true, force: true })
}

function createPopulatedV2(dbPath: string): void {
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
  db.prepare("INSERT INTO notes (slug, content) VALUES ('two-sum', 'my two-sum notes')").run()
  db.prepare("INSERT INTO user_progress (slug, language, solved, solved_at) VALUES ('two-sum', 'python', 1, '2026-11-01')").run()
  db.prepare(`
    INSERT INTO submissions (slug, language, code, is_run, verdict, total_tests, passed_tests)
    VALUES ('two-sum', 'python', 'def twoSum(): pass', 0, 'accepted', 10, 10)
  `).run()
  db.prepare(`
    INSERT INTO review_schedule (slug, next_review, interval_days, ease_factor, repetitions, updated_at)
    VALUES ('two-sum', '2026-12-15', 6, 2.7, 3, '2026-12-09T10:00:00.000Z')
  `).run()
  db.prepare(`
    INSERT INTO review_schedule (slug, next_review, interval_days, ease_factor, repetitions, updated_at)
    VALUES ('3sum', '2026-12-20', 16, 2.5, 5, '2026-12-04T10:00:00.000Z')
  `).run()
  db.close()
}

describe('backup validation', () => {
  let dir: string
  beforeEach(() => { dir = tmpDir() })
  afterEach(() => { closeDb(); _resetDb(); cleanup(dir) })

  it('validates a genuine v2 database file', () => {
    const dbPath = path.join(dir, 'v2.sqlite')
    createPopulatedV2(dbPath)
    expect(() => validateBackup(dbPath)).not.toThrow()
  })

  it('validates a genuine v3 database file', () => {
    const dbPath = path.join(dir, 'v3.sqlite')
    const db = initDb(dbPath)
    _setDb(db)
    ensureProblemReviewScheduled('two-sum')
    upsertLessonProgress({ slug: 'hash-maps', accuracy: 0.8, confidence: 4, questionsTotal: 5, questionsCorrect: 4 })
    closeDb()
    _resetDb()

    const backupPath = path.join(dir, 'v3-backup.sqlite')
    fs.copyFileSync(dbPath, backupPath)
    expect(() => validateBackup(backupPath)).not.toThrow()
  })

  it('rejects a file missing v2 tables', () => {
    const dbPath = path.join(dir, 'bad.sqlite')
    const db = new Database(dbPath)
    db.pragma('user_version = 2')
    db.exec('CREATE TABLE dummy (id INTEGER)')
    db.close()
    expect(() => validateBackup(dbPath)).toThrow('missing required tables')
  })

  it('rejects a file with version higher than supported', () => {
    const dbPath = path.join(dir, 'future.sqlite')
    const db = new Database(dbPath)
    db.pragma('user_version = 999')
    db.exec('CREATE TABLE dummy (id INTEGER)')
    db.close()
    expect(() => validateBackup(dbPath)).toThrow('newer than supported')
  })

  it('rejects a corrupt (non-SQLite) file before restore', () => {
    const badPath = path.join(dir, 'corrupt.bin')
    fs.writeFileSync(badPath, 'this is not a valid sqlite file at all')
    expect(() => validateBackup(badPath)).toThrow()
  })
})

describe('v2 backup restore into v3 app', () => {
  let dir: string
  let origEnv: string | undefined
  beforeEach(() => {
    dir = tmpDir()
    origEnv = process.env.DEVPREP_DATA_DIR
    process.env.DEVPREP_DATA_DIR = path.join(dir, 'live')
  })
  afterEach(() => {
    closeDb(); _resetDb()
    if (origEnv !== undefined) process.env.DEVPREP_DATA_DIR = origEnv
    else delete process.env.DEVPREP_DATA_DIR
    cleanup(dir)
  })

  it('restores a populated v2 backup, auto-migrates to v3, preserves all data', () => {
    const livePath = path.join(dir, 'live', 'devprep.sqlite')
    const liveDb = initDb(livePath)
    _setDb(liveDb)

    const backupPath = path.join(dir, 'v2-backup.sqlite')
    createPopulatedV2(backupPath)

    restoreFromBackup(backupPath)

    // restoreFromBackup installs the singleton — use getDb(), don't reopen
    const db = getDb()

    expect(db.pragma('user_version', { simple: true })).toBe(SCHEMA_VERSION)

    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[]
    const names = tables.map(t => t.name)
    expect(names).toContain('lesson_sessions')
    expect(names).toContain('lesson_answers')
    expect(names).toContain('lesson_progress')
    expect(names).toContain('exercise_progress')

    const review = getReviewSchedule('problem', 'two-sum')
    expect(review).not.toBeNull()
    expect(review!.interval_days).toBe(6)
    expect(review!.ease_factor).toBe(2.7)
    expect(review!.repetitions).toBe(3)

    const review2 = getReviewSchedule('problem', '3sum')
    expect(review2).not.toBeNull()
    expect(review2!.interval_days).toBe(16)
    expect(review2!.ease_factor).toBe(2.5)

    const note = db.prepare("SELECT content FROM notes WHERE slug = 'two-sum'").get() as any
    expect(note.content).toBe('my two-sum notes')

    const progress = db.prepare("SELECT solved FROM user_progress WHERE slug = 'two-sum' AND language = 'python'").get() as any
    expect(progress.solved).toBe(1)

    const sub = db.prepare("SELECT verdict FROM submissions WHERE slug = 'two-sum'").get() as any
    expect(sub.verdict).toBe('accepted')

    // DAO operations work on the restored+migrated database
    ensureProblemReviewScheduled('new-problem')
    expect(getReviewSchedule('problem', 'new-problem')).not.toBeNull()
  })

  it('recovers original database when v2 backup triggers migration failure', () => {
    // 1. Create a populated live v3 database
    const livePath = path.join(dir, 'live', 'devprep.sqlite')
    const liveDb = initDb(livePath)
    _setDb(liveDb)
    ensureProblemReviewScheduled('original-problem')
    upsertLessonProgress({ slug: 'live-lesson', accuracy: 0.9, confidence: 5, questionsTotal: 3, questionsCorrect: 3 })
    closeDb()
    _resetDb()

    // 2. Create a valid populated v2 backup with a blocker table
    const backupPath = path.join(dir, 'v2-with-blocker.sqlite')
    createPopulatedV2(backupPath)
    const blocker = new Database(backupPath)
    blocker.exec("CREATE TABLE review_schedule_v3 (blocker INTEGER)")
    blocker.close()

    // 3. validateBackup succeeds (it checks v2 required tables, which are all present)
    expect(() => validateBackup(backupPath)).not.toThrow()

    // 4. restoreFromBackup fails during migration (review_schedule_v3 already exists)
    expect(() => restoreFromBackup(backupPath)).toThrow()

    // 5. Original live database is recovered
    const recovered = initDb(livePath)
    _setDb(recovered)
    expect(recovered.pragma('user_version', { simple: true })).toBe(SCHEMA_VERSION)
    expect(getReviewSchedule('problem', 'original-problem')).not.toBeNull()
    const lp = getLessonProgress('live-lesson')
    expect(lp).not.toBeNull()
    expect(lp!.accuracy).toBeCloseTo(0.9)
  })
})

describe('v3 backup with learning state', () => {
  let dir: string
  let origEnv: string | undefined
  beforeEach(() => {
    dir = tmpDir()
    origEnv = process.env.DEVPREP_DATA_DIR
    process.env.DEVPREP_DATA_DIR = path.join(dir, 'live')
  })
  afterEach(() => {
    closeDb(); _resetDb()
    if (origEnv !== undefined) process.env.DEVPREP_DATA_DIR = origEnv
    else delete process.env.DEVPREP_DATA_DIR
    cleanup(dir)
  })

  it('backs up and restores v3 database preserving all learning state', async () => {
    const livePath = path.join(dir, 'live', 'devprep.sqlite')
    const liveDb = initDb(livePath)
    _setDb(liveDb)

    // Create problem review + lesson progress + session + answers
    ensureProblemReviewScheduled('two-sum')
    upsertLessonProgress({ slug: 'hash-maps', accuracy: 0.85, confidence: 4, questionsTotal: 7, questionsCorrect: 6 })
    const session = createSession('hash-maps', 'initial', '{"questions":["q1","q2","q3"]}')
    recordAnswer(session.id, 'q1', 0, true)
    recordAnswer(session.id, 'q2', 2, false)
    const sessionId = session.id

    const backupPath = path.join(dir, 'v3-backup.sqlite')
    await createBackup(backupPath)
    expect(fs.existsSync(backupPath)).toBe(true)

    // Destroy live database
    closeDb()
    _resetDb()
    fs.unlinkSync(livePath)
    try { fs.unlinkSync(livePath + '-wal') } catch {}
    try { fs.unlinkSync(livePath + '-shm') } catch {}

    // Restore from backup
    restoreFromBackup(backupPath)

    // Use getDb() — restoreFromBackup already installed the singleton
    const db = getDb()
    expect(db.pragma('user_version', { simple: true })).toBe(SCHEMA_VERSION)

    // Problem review preserved
    expect(getReviewSchedule('problem', 'two-sum')).not.toBeNull()

    // Lesson progress preserved
    const lp = getLessonProgress('hash-maps')
    expect(lp).not.toBeNull()
    expect(lp!.accuracy).toBeCloseTo(0.85)
    expect(lp!.confidence).toBe(4)
    expect(lp!.questions_total).toBe(7)

    // Session preserved with assessment snapshot
    const restoredSession = getSession(sessionId)
    expect(restoredSession).not.toBeNull()
    expect(restoredSession!.slug).toBe('hash-maps')
    expect(restoredSession!.mode).toBe('initial')
    expect(restoredSession!.assessment_snapshot).toBe('{"questions":["q1","q2","q3"]}')
    expect(restoredSession!.completed).toBe(0)

    // Answers preserved
    const answers = getSessionAnswers(sessionId)
    expect(answers).toHaveLength(2)
    expect(answers[0].question_id).toBe('q1')
    expect(answers[0].correct).toBe(1)
    expect(answers[1].question_id).toBe('q2')
    expect(answers[1].correct).toBe(0)
  })
})

describe('migration rollback', () => {
  let dir: string
  beforeEach(() => { dir = tmpDir() })
  afterEach(() => { closeDb(); _resetDb(); cleanup(dir) })

  it('v3 migration rolls back on failure, leaving v2 intact', () => {
    const dbPath = path.join(dir, 'rollback.sqlite')
    createPopulatedV2(dbPath)

    const db = new Database(dbPath)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    db.exec("CREATE TABLE review_schedule_v3 (blocker INTEGER)")
    db.close()

    expect(() => initDb(dbPath)).toThrow()

    const check = new Database(dbPath, { readonly: true })
    const version = check.pragma('user_version', { simple: true }) as number
    expect(version).toBe(2)
    const review = check.prepare("SELECT * FROM review_schedule WHERE slug = 'two-sum'").get() as any
    expect(review.interval_days).toBe(6)
    check.close()
  })
})
