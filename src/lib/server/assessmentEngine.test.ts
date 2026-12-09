import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { SCHEMA_V1, SCHEMA_V3_NEW_TABLES, SCHEMA_V3_REVIEW_MIGRATION } from './db/schema'
import { _setDb, _resetDb, getDb } from './db/index'
import { getSession, getSessionAnswers, getLessonProgress } from './db/lessonDao'
import {
  startOrResumeSession,
  submitAnswer,
  navigateSection,
  completeAssessment,
  abandonSession,
} from './assessmentEngine'

function createV3Db(): Database.Database {
  const db = new Database(':memory:')
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.exec(SCHEMA_V1)
  db.exec(SCHEMA_V3_NEW_TABLES)
  db.exec(SCHEMA_V3_REVIEW_MIGRATION)
  db.pragma('user_version = 3')
  return db
}

function tmpDir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'devprep-assess-')) }
function cleanup(dir: string) { fs.rmSync(dir, { recursive: true, force: true }) }

const TEST_SLUG = 'test-lesson'

function writeTestLesson(dir: string) {
  const lessonDir = path.join(dir, 'lessons', TEST_SLUG)
  fs.mkdirSync(lessonDir, { recursive: true })
  fs.writeFileSync(path.join(lessonDir, 'lesson.json'), JSON.stringify({
    schemaVersion: 1, id: TEST_SLUG, title: 'Test Lesson', difficulty: 'beginner',
    domain: 'cs-fundamentals', topic: 'Test Topic',
    tags: ['hash-map'],
    sections: [
      { id: 's-intro', title: 'Introduction' },
      { id: 's-main', title: 'Main Content' },
    ],
    questions: [
      { id: 'q-1', sectionId: 's-intro', type: 'mcq', stem: 'What is 1+1?', options: ['1', '2', '3', '4'], correctIndex: 1, explanation: '1+1 equals 2 by definition of addition.' },
      { id: 'q-2', sectionId: 's-main', type: 'mcq', stem: 'What is 2+2?', options: ['3', '4', '5', '6'], correctIndex: 1, explanation: '2+2 equals 4 by definition of addition.' },
    ],
    activeRecall: [
      { id: 'ar-1', sectionId: 's-main', prompt: 'Explain addition', referenceAnswer: 'Addition combines quantities' },
    ],
    relatedProblems: [], relatedLessons: [], exerciseSlugs: [],
    references: ['Arithmetic textbook'],
  }))
  fs.writeFileSync(path.join(lessonDir, 'content.md'),
    'Preamble text.\n\n## Introduction\nIntro text here.\n\n## Main Content\nMain text here.\n')
}

describe('assessment engine', () => {
  let db: Database.Database
  let dir: string
  let origEnv: string | undefined

  beforeEach(() => {
    db = createV3Db()
    _setDb(db)
    dir = tmpDir()
    origEnv = process.env.COJUDGE_CONTENT_DIR
    process.env.COJUDGE_CONTENT_DIR = dir
    writeTestLesson(dir)
  })

  afterEach(() => {
    db.close()
    _resetDb()
    if (origEnv !== undefined) process.env.COJUDGE_CONTENT_DIR = origEnv
    else delete process.env.COJUDGE_CONTENT_DIR
    cleanup(dir)
  })

  // ── Session creation and resume ─────────────────────────────

  describe('session creation and resume', () => {
    it('creates an initial session for an uncompleted lesson', () => {
      const res = startOrResumeSession(TEST_SLUG, 'initial')
      expect('error' in res).toBe(false)
      if ('error' in res) return
      expect(res.sessionId).toBeTruthy()
      expect(res.mode).toBe('initial')
      expect(res.slug).toBe(TEST_SLUG)
      expect(res.sections).toHaveLength(2)
      expect(res.sections[0].questions).toHaveLength(1)
      expect(res.sections[1].questions).toHaveLength(1)
    })

    it('resumes an existing incomplete session with answers and position', () => {
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      navigateSection(s1.sessionId, 's-main')

      const s2 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s2) throw new Error(s2.error)
      expect(s2.sessionId).toBe(s1.sessionId)
      expect(s2.currentSection).toBe('s-main')
      expect(s2.answeredQuestionIds).toContain('q-1')
    })

    it('persistence across simulated restart — close DB, reopen, resume', () => {
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      const sid = s1.sessionId

      // Simulate restart: use a file-based DB
      const dbDir = tmpDir()
      const dbPath = path.join(dbDir, 'test.sqlite')
      const fileDb = new Database(dbPath)
      fileDb.pragma('journal_mode = WAL')
      fileDb.pragma('foreign_keys = ON')
      fileDb.exec(SCHEMA_V1)
      fileDb.exec(SCHEMA_V3_NEW_TABLES)
      fileDb.exec(SCHEMA_V3_REVIEW_MIGRATION)
      fileDb.pragma('user_version = 3')
      _setDb(fileDb)

      // Create session in file DB
      const res1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in res1) throw new Error(res1.error)
      submitAnswer(res1.sessionId, 'q-1', 0)

      // Close and reopen
      fileDb.close()
      const reopened = new Database(dbPath)
      reopened.pragma('journal_mode = WAL')
      reopened.pragma('foreign_keys = ON')
      _setDb(reopened)

      const res2 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in res2) throw new Error(res2.error)
      expect(res2.sessionId).toBe(res1.sessionId)
      expect(res2.answeredQuestionIds).toContain('q-1')

      reopened.close()
      _resetDb()
      cleanup(dbDir)
      // Restore in-memory DB for afterEach
      db = createV3Db()
      _setDb(db)
    })

    it('navigation position persists across resume', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      navigateSection(s.sessionId, 's-main')

      const resumed = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in resumed) throw new Error(resumed.error)
      expect(resumed.currentSection).toBe('s-main')
    })
  })

  // ── Answer submission ───────────────────────────────────────

  describe('answer submission', () => {
    it('records first answer and returns correct/explanation', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)

      const r = submitAnswer(s.sessionId, 'q-1', 1) // correct
      expect(r.status).toBe('recorded')
      expect(r.correct).toBe(true)
      expect(r.correctIndex).toBe(1)
      expect(r.explanation).toContain('1+1')
    })

    it('idempotent retry of same answer returns same result', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)

      submitAnswer(s.sessionId, 'q-1', 1)
      const r2 = submitAnswer(s.sessionId, 'q-1', 1)
      expect(r2.status).toBe('idempotent')
      expect(r2.correct).toBe(true)
    })

    it('conflicting answer (different selected) is rejected', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)

      submitAnswer(s.sessionId, 'q-1', 1)
      const r = submitAnswer(s.sessionId, 'q-1', 0)
      expect(r.status).toBe('conflict')
    })

    it('rejects answer with invalid questionId', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)

      const r = submitAnswer(s.sessionId, 'q-nonexistent', 0)
      expect(r.status).toBe('invalid_question')
    })

    it('rejects answer with out-of-range selected index', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)

      expect(submitAnswer(s.sessionId, 'q-1', -1).status).toBe('invalid_selected')
      expect(submitAnswer(s.sessionId, 'q-1', 4).status).toBe('invalid_selected')
      expect(submitAnswer(s.sessionId, 'q-1', 1.5).status).toBe('invalid_selected')
    })

    it('server computes correctness from snapshot, not client', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)

      // q-1 correctIndex is 1. Submit selected=0 → should be incorrect
      const r = submitAnswer(s.sessionId, 'q-1', 0)
      expect(r.status).toBe('recorded')
      expect(r.correct).toBe(false)
      expect(r.correctIndex).toBe(1)
    })

    it('correctIndex and explanation are NOT in session creation response for unanswered questions', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)

      for (const sec of s.sections) {
        for (const q of sec.questions) {
          expect(q.correctIndex).toBeUndefined()
          expect(q.explanation).toBeUndefined()
          expect(q.answered).toBeUndefined()
        }
      }
    })
  })

  // ── Immutable snapshots ─────────────────────────────────────

  describe('immutable snapshots', () => {
    it('assessment snapshot includes section markdown content', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)

      expect(s.sections[0].markdown).toContain('Intro text')
      expect(s.sections[1].markdown).toContain('Main text')
    })

    it('content changes after session creation do not affect active session', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)

      // Overwrite lesson content on disk
      const lessonDir = path.join(dir, 'lessons', TEST_SLUG)
      fs.writeFileSync(path.join(lessonDir, 'content.md'),
        '## Introduction\nChanged intro.\n\n## Main Content\nChanged main.\n')

      // Resume should use original snapshot
      const resumed = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in resumed) throw new Error(resumed.error)
      expect(resumed.sections[0].markdown).toContain('Intro text')
      expect(resumed.sections[0].markdown).not.toContain('Changed')
    })

    it('deleted lesson content does not affect active session', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)

      // Delete lesson from disk
      fs.rmSync(path.join(dir, 'lessons', TEST_SLUG), { recursive: true })

      // Resume still works from snapshot
      const resumed = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in resumed) throw new Error(resumed.error)
      expect(resumed.sessionId).toBe(s.sessionId)
      expect(resumed.sections).toHaveLength(2)
    })
  })

  // ── Completion ──────────────────────────────────────────────

  describe('completion', () => {
    it('rejects premature completion when questions are unanswered', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)

      submitAnswer(s.sessionId, 'q-1', 1) // answer only 1 of 2
      const r = completeAssessment(s.sessionId, 4)
      expect(r.status).toBe('incomplete')
    })

    it('computes accuracy using snapshot graded question count', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)

      submitAnswer(s.sessionId, 'q-1', 1) // correct
      submitAnswer(s.sessionId, 'q-2', 0) // incorrect (correctIndex=1)
      const r = completeAssessment(s.sessionId, 3)
      expect(r.status).toBe('completed')
      expect(r.accuracy).toBeCloseTo(0.5) // 1 correct / 2 total
    })

    it('validates confidence is integer in [1, 5]', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)

      expect(completeAssessment(s.sessionId, 0).status).toBe('invalid_confidence')
      expect(completeAssessment(s.sessionId, 6).status).toBe('invalid_confidence')
      expect(completeAssessment(s.sessionId, 2.5).status).toBe('invalid_confidence')

      const r = completeAssessment(s.sessionId, 4)
      expect(r.status).toBe('completed')
    })

    it('concurrent completion — second request returns existing result', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)

      const r1 = completeAssessment(s.sessionId, 4)
      expect(r1.status).toBe('completed')

      const r2 = completeAssessment(s.sessionId, 3) // different confidence
      expect(r2.status).toBe('already_completed')
      expect(r2.accuracy).toBe(r1.accuracy) // original result
      expect(r2.confidence).toBe(4) // original confidence, not 3
    })

    it('stores final_accuracy and final_confidence durably', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 0)
      completeAssessment(s.sessionId, 3)

      const row = getSession(s.sessionId)!
      expect(row.completed).toBe(1)
      expect(row.final_accuracy).toBeCloseTo(0.5)
      expect(row.final_confidence).toBe(3)
    })
  })

  // ── Abandonment ─────────────────────────────────────────────

  describe('abandonment', () => {
    it('abandons incomplete session, cascading answer deletion', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)

      const r = abandonSession(s.sessionId)
      expect(r.ok).toBe(true)
      expect(getSession(s.sessionId)).toBeNull()
      expect(getSessionAnswers(s.sessionId)).toHaveLength(0)
    })

    it('refuses to abandon completed session', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)
      completeAssessment(s.sessionId, 4)

      const r = abandonSession(s.sessionId)
      expect(r.ok).toBe(false)
      expect(r.error).toContain('completed')
      expect(getSession(s.sessionId)).not.toBeNull()
    })
  })

  // ── Mode eligibility ────────────────────────────────────────

  describe('mode eligibility', () => {
    it('initial mode blocked when lesson already completed', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)
      completeAssessment(s.sessionId, 4)

      const r = startOrResumeSession(TEST_SLUG, 'initial')
      expect('error' in r).toBe(true)
      if ('error' in r) expect(r.code).toBe(409)
    })

    it('review mode blocked when no due review exists', () => {
      const r = startOrResumeSession(TEST_SLUG, 'review')
      expect('error' in r).toBe(true)
      if ('error' in r) expect(r.error).toContain('No review')
    })

    it('voluntary mode allowed for completed lessons', () => {
      // Complete initial
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      submitAnswer(s1.sessionId, 'q-2', 1)
      completeAssessment(s1.sessionId, 4)

      const s2 = startOrResumeSession(TEST_SLUG, 'voluntary')
      expect('error' in s2).toBe(false)
      if ('error' in s2) return
      expect(s2.mode).toBe('voluntary')
    })

    it('voluntary mode does not affect progress or scheduling', () => {
      // Complete initial
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      submitAnswer(s1.sessionId, 'q-2', 1)
      completeAssessment(s1.sessionId, 5)

      const progressBefore = getLessonProgress(TEST_SLUG)!

      // Complete voluntary with worse score
      const s2 = startOrResumeSession(TEST_SLUG, 'voluntary')
      if ('error' in s2) throw new Error(s2.error)
      submitAnswer(s2.sessionId, 'q-1', 0)
      submitAnswer(s2.sessionId, 'q-2', 0)
      completeAssessment(s2.sessionId, 1)

      const progressAfter = getLessonProgress(TEST_SLUG)!
      expect(progressAfter.accuracy).toBe(progressBefore.accuracy)
      expect(progressAfter.confidence).toBe(progressBefore.confidence)
    })
  })

  // ── Transactional safety ────────────────────────────────────

  describe('transactional safety', () => {
    it('failed completion rolls back — session remains active', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      // Don't answer all questions → completion should fail with 'incomplete'
      submitAnswer(s.sessionId, 'q-1', 1)

      const r = completeAssessment(s.sessionId, 4)
      expect(r.status).toBe('incomplete')

      // Session should still be active
      const session = getSession(s.sessionId)!
      expect(session.completed).toBe(0)
    })
  })
})
