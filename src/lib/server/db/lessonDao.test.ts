import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { SCHEMA_V1, SCHEMA_V3_NEW_TABLES, SCHEMA_V3_REVIEW_MIGRATION } from './schema'
import { _setDb, _resetDb } from './index'
import {
  createSession, getSession, getActiveSession, updateSessionSection,
  completeSession, deleteSession,
  recordAnswer, getSessionAnswers, getFirstAnswerCount,
  getLessonProgress, getAllLessonProgress, upsertLessonProgress,
  getExerciseProgress, getAllExerciseProgress, setExerciseSolved
} from './lessonDao'

function createTestDb(): Database.Database {
  const db = new Database(':memory:')
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.exec(SCHEMA_V1)
  db.exec(SCHEMA_V3_NEW_TABLES)
  db.exec(SCHEMA_V3_REVIEW_MIGRATION)
  db.pragma('user_version = 3')
  return db
}

describe('lesson sessions', () => {
  let db: Database.Database
  beforeEach(() => { db = createTestDb(); _setDb(db) })
  afterEach(() => { db.close(); _resetDb() })

  it('creates a session and retrieves it', () => {
    const session = createSession('hash-maps', 'initial', '{"questions":[]}')
    expect(session.slug).toBe('hash-maps')
    expect(session.mode).toBe('initial')
    expect(session.completed).toBe(0)
    expect(session.assessment_snapshot).toBe('{"questions":[]}')

    const retrieved = getSession(session.id)
    expect(retrieved).not.toBeNull()
    expect(retrieved!.id).toBe(session.id)
  })

  it('getActiveSession finds incomplete session', () => {
    createSession('hash-maps', 'initial', '{}')
    const active = getActiveSession('hash-maps', 'initial')
    expect(active).not.toBeNull()
    expect(active!.completed).toBe(0)
  })

  it('getActiveSession returns null when no active session', () => {
    expect(getActiveSession('hash-maps', 'initial')).toBeNull()
  })

  it('getActiveSession returns null for completed session', () => {
    const session = createSession('hash-maps', 'initial', '{}')
    completeSession(session.id, 0.8, 4)
    expect(getActiveSession('hash-maps', 'initial')).toBeNull()
  })

  it('updateSessionSection persists navigation position', () => {
    const session = createSession('hash-maps', 'initial', '{}')
    updateSessionSection(session.id, 's-operations')
    const updated = getSession(session.id)!
    expect(updated.current_section).toBe('s-operations')
  })

  it('completeSession sets accuracy, confidence, and completed flag', () => {
    const session = createSession('hash-maps', 'initial', '{}')
    const completed = completeSession(session.id, 0.75, 3)
    expect(completed).not.toBeNull()
    expect(completed!.completed).toBe(1)
    expect(completed!.final_accuracy).toBeCloseTo(0.75)
    expect(completed!.final_confidence).toBe(3)
  })

  it('completeSession returns null if already completed', () => {
    const session = createSession('hash-maps', 'initial', '{}')
    completeSession(session.id, 0.8, 4)
    const second = completeSession(session.id, 0.9, 5)
    expect(second).toBeNull()
  })

  it('deleteSession removes incomplete session', () => {
    const session = createSession('hash-maps', 'initial', '{}')
    expect(deleteSession(session.id)).toBe(true)
    expect(getSession(session.id)).toBeNull()
  })

  it('deleteSession refuses to delete completed session', () => {
    const session = createSession('hash-maps', 'initial', '{}')
    completeSession(session.id, 0.8, 4)
    expect(deleteSession(session.id)).toBe(false)
    expect(getSession(session.id)).not.toBeNull()
  })

  it('only one active session per (slug, mode) allowed', () => {
    createSession('hash-maps', 'initial', '{}')
    expect(() => createSession('hash-maps', 'initial', '{}')).toThrow()
  })

  it('allows new active session after completing the first', () => {
    const s1 = createSession('hash-maps', 'initial', '{}')
    completeSession(s1.id, 1.0, 5)
    const s2 = createSession('hash-maps', 'initial', '{}')
    expect(s2.id).not.toBe(s1.id)
  })

  it('allows different modes for the same slug', () => {
    createSession('hash-maps', 'initial', '{}')
    const vol = createSession('hash-maps', 'voluntary', '{}')
    expect(vol.mode).toBe('voluntary')
  })
})

describe('lesson answers', () => {
  let db: Database.Database
  beforeEach(() => { db = createTestDb(); _setDb(db) })
  afterEach(() => { db.close(); _resetDb() })

  it('records a first answer', () => {
    const session = createSession('hash-maps', 'initial', '{}')
    const answer = recordAnswer(session.id, 'hash-maps', 'q1', 0, true)
    expect(answer).not.toBeNull()
    expect(answer!.selected).toBe(0)
    expect(answer!.correct).toBe(1)
    expect(answer!.is_first).toBe(1)
  })

  it('idempotent: same answer returns existing record', () => {
    const session = createSession('hash-maps', 'initial', '{}')
    const a1 = recordAnswer(session.id, 'hash-maps', 'q1', 0, true)
    const a2 = recordAnswer(session.id, 'hash-maps', 'q1', 0, true)
    expect(a2!.id).toBe(a1!.id)
  })

  it('rejects conflicting answer (different selected)', () => {
    const session = createSession('hash-maps', 'initial', '{}')
    recordAnswer(session.id, 'hash-maps', 'q1', 0, true)
    const conflict = recordAnswer(session.id, 'hash-maps', 'q1', 1, false)
    expect(conflict).toBeNull()
  })

  it('getSessionAnswers returns all first answers', () => {
    const session = createSession('hash-maps', 'initial', '{}')
    recordAnswer(session.id, 'hash-maps', 'q1', 0, true)
    recordAnswer(session.id, 'hash-maps', 'q2', 2, false)
    const answers = getSessionAnswers(session.id)
    expect(answers).toHaveLength(2)
  })

  it('getFirstAnswerCount returns correct totals', () => {
    const session = createSession('hash-maps', 'initial', '{}')
    recordAnswer(session.id, 'hash-maps', 'q1', 0, true)
    recordAnswer(session.id, 'hash-maps', 'q2', 2, false)
    recordAnswer(session.id, 'hash-maps', 'q3', 1, true)
    const counts = getFirstAnswerCount(session.id)
    expect(counts.total).toBe(3)
    expect(counts.correct).toBe(2)
  })

  it('answers cascade delete with session', () => {
    const session = createSession('hash-maps', 'initial', '{}')
    recordAnswer(session.id, 'hash-maps', 'q1', 0, true)
    recordAnswer(session.id, 'hash-maps', 'q2', 1, false)
    deleteSession(session.id)
    const answers = getSessionAnswers(session.id)
    expect(answers).toHaveLength(0)
  })
})

describe('lesson progress', () => {
  let db: Database.Database
  beforeEach(() => { db = createTestDb(); _setDb(db) })
  afterEach(() => { db.close(); _resetDb() })

  it('upserts and retrieves progress', () => {
    upsertLessonProgress({ slug: 'hash-maps', accuracy: 0.8, confidence: 4, questionsTotal: 5, questionsCorrect: 4 })
    const p = getLessonProgress('hash-maps')
    expect(p).not.toBeNull()
    expect(p!.completed).toBe(1)
    expect(p!.accuracy).toBeCloseTo(0.8)
    expect(p!.confidence).toBe(4)
    expect(p!.questions_total).toBe(5)
    expect(p!.questions_correct).toBe(4)
  })

  it('upsert overwrites on second completion', () => {
    upsertLessonProgress({ slug: 'hash-maps', accuracy: 0.6, confidence: 3, questionsTotal: 5, questionsCorrect: 3 })
    upsertLessonProgress({ slug: 'hash-maps', accuracy: 0.8, confidence: 4, questionsTotal: 5, questionsCorrect: 4 })
    const p = getLessonProgress('hash-maps')!
    expect(p.accuracy).toBeCloseTo(0.8)
  })

  it('getAllLessonProgress returns all entries', () => {
    upsertLessonProgress({ slug: 'hash-maps', accuracy: 0.8, confidence: 4, questionsTotal: 5, questionsCorrect: 4 })
    upsertLessonProgress({ slug: 'arrays', accuracy: 1.0, confidence: 5, questionsTotal: 3, questionsCorrect: 3 })
    const all = getAllLessonProgress()
    expect(all).toHaveLength(2)
  })

  it('getLessonProgress returns null for unknown slug', () => {
    expect(getLessonProgress('nonexistent')).toBeNull()
  })
})

describe('exercise progress', () => {
  let db: Database.Database
  beforeEach(() => { db = createTestDb(); _setDb(db) })
  afterEach(() => { db.close(); _resetDb() })

  it('marks exercise solved', () => {
    setExerciseSolved('ring-buffer', true)
    const p = getExerciseProgress('ring-buffer')
    expect(p).not.toBeNull()
    expect(p!.solved).toBe(1)
    expect(p!.solved_at).not.toBeNull()
  })

  it('marks exercise unsolved', () => {
    setExerciseSolved('ring-buffer', true)
    setExerciseSolved('ring-buffer', false)
    const p = getExerciseProgress('ring-buffer')!
    expect(p.solved).toBe(0)
    expect(p.solved_at).toBeNull()
  })

  it('getAllExerciseProgress returns all entries', () => {
    setExerciseSolved('ring-buffer', true)
    setExerciseSolved('order-book', false)
    expect(getAllExerciseProgress()).toHaveLength(2)
  })
})
