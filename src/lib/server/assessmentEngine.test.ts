import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { SCHEMA_V1, SCHEMA_V3_NEW_TABLES, SCHEMA_V3_REVIEW_MIGRATION } from './db/schema'
import { _setDb, _resetDb, getDb } from './db/index'
import { getSession, getSessionAnswers, getLessonProgress } from './db/lessonDao'
import { getReviewSchedule } from './db/dao'
import {
  startOrResumeSession,
  submitAnswer,
  navigateSection,
  completeAssessment,
  abandonSession,
  getSessionPublicResponse,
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

function writeTestLesson(dir: string, slug = TEST_SLUG) {
  const lessonDir = path.join(dir, 'lessons', slug)
  fs.mkdirSync(lessonDir, { recursive: true })
  fs.writeFileSync(path.join(lessonDir, 'lesson.json'), JSON.stringify({
    schemaVersion: 1, id: slug, title: 'Test Lesson', difficulty: 'beginner',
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

function writeTestInfra(dir: string) {
  fs.writeFileSync(path.join(dir, 'tags.json'), JSON.stringify(['hash-map', 'set', 'test']))
  const pathDir = path.join(dir, 'learn', 'cs-fundamentals')
  fs.mkdirSync(pathDir, { recursive: true })
  fs.writeFileSync(path.join(pathDir, 'pathinfo.json'), JSON.stringify({
    title: 'CS Fundamentals', description: 'Test path',
    'topic-order': ['Test Topic'],
    'lessons-of-topic': { 'Test Topic': [TEST_SLUG] },
  }))
}

function writeInvalidLesson(dir: string, slug: string, json: Record<string, unknown>, md: string) {
  const lessonDir = path.join(dir, 'lessons', slug)
  fs.mkdirSync(lessonDir, { recursive: true })
  fs.writeFileSync(path.join(lessonDir, 'lesson.json'), JSON.stringify(json))
  fs.writeFileSync(path.join(lessonDir, 'content.md'), md)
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
    writeTestInfra(dir)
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
      expect(res.completed).toBe(false)
      expect(res.sections).toHaveLength(2)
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

      const res1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in res1) throw new Error(res1.error)
      submitAnswer(res1.sessionId, 'q-1', 0)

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
      const r = submitAnswer(s.sessionId, 'q-1', 1)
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
      expect(submitAnswer(s.sessionId, 'q-nonexistent', 0).status).toBe('invalid_question')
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
          expect(q.selected).toBeUndefined()
        }
      }
    })

    it('answered questions include selected option in response', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 0)

      const resumed = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in resumed) throw new Error(resumed.error)
      const q = resumed.sections[0].questions[0]
      expect(q.answered).toBe(true)
      expect(q.selected).toBe(0)
      expect(q.correctIndex).toBe(1)
      expect(q.explanation).toBeTruthy()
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
      const lessonDir = path.join(dir, 'lessons', TEST_SLUG)
      fs.writeFileSync(path.join(lessonDir, 'content.md'),
        '## Introduction\nChanged intro.\n\n## Main Content\nChanged main.\n')
      const resumed = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in resumed) throw new Error(resumed.error)
      expect(resumed.sections[0].markdown).toContain('Intro text')
      expect(resumed.sections[0].markdown).not.toContain('Changed')
    })

    it('deleted lesson content does not affect active session', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      fs.rmSync(path.join(dir, 'lessons', TEST_SLUG), { recursive: true })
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
      submitAnswer(s.sessionId, 'q-1', 1)
      expect(completeAssessment(s.sessionId, 4).status).toBe('incomplete')
    })

    it('computes accuracy using snapshot graded question count', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 0)
      const r = completeAssessment(s.sessionId, 3)
      expect(r.status).toBe('completed')
      expect(r.accuracy).toBeCloseTo(0.5)
    })

    it('validates confidence is integer in [1, 5]', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)
      expect(completeAssessment(s.sessionId, 0).status).toBe('invalid_confidence')
      expect(completeAssessment(s.sessionId, 6).status).toBe('invalid_confidence')
      expect(completeAssessment(s.sessionId, 2.5).status).toBe('invalid_confidence')
      expect(completeAssessment(s.sessionId, 4).status).toBe('completed')
    })

    it('concurrent completion — second request returns existing result', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)
      const r1 = completeAssessment(s.sessionId, 4)
      expect(r1.status).toBe('completed')
      const r2 = completeAssessment(s.sessionId, 3)
      expect(r2.status).toBe('already_completed')
      expect(r2.accuracy).toBe(r1.accuracy)
      expect(r2.confidence).toBe(4)
    })

    it('stores final_accuracy and final_confidence durably', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 0)
      completeAssessment(s.sessionId, 3)
      const row = getSession(s.sessionId)
      expect(row).not.toBeNull()
      expect(row!.completed).toBe(1)
      expect(row!.final_accuracy).toBeCloseTo(0.5)
      expect(row!.final_confidence).toBe(3)
    })
  })

  // ── Abandonment ─────────────────────────────────────────────

  describe('abandonment', () => {
    it('abandons incomplete session, cascading answer deletion', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      expect(abandonSession(s.sessionId).ok).toBe(true)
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
    })

    it('review mode requires completed lesson progress', () => {
      db.prepare(`INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions) VALUES ('lesson', ?, '2020-01-01', 1, 2.5, 0)`).run(TEST_SLUG)
      const r = startOrResumeSession(TEST_SLUG, 'review')
      expect('error' in r).toBe(true)
      if ('error' in r) expect(r.error).toContain('completed lesson')
    })

    it('review mode with null next_review is rejected', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)
      completeAssessment(s.sessionId, 4)
      // Override the schedule created by completion to have null next_review
      db.prepare("UPDATE review_schedule SET next_review = NULL WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      const r = startOrResumeSession(TEST_SLUG, 'review')
      expect('error' in r).toBe(true)
    })

    it('review mode with future review date is rejected', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)
      completeAssessment(s.sessionId, 4)
      // Override to a future date
      db.prepare("UPDATE review_schedule SET next_review = '2099-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      const r = startOrResumeSession(TEST_SLUG, 'review')
      expect('error' in r).toBe(true)
      if ('error' in r) expect(r.error).toContain('not yet due')
    })

    it('review mode with current/overdue review date is allowed', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)
      completeAssessment(s.sessionId, 4)
      // Override to a past date
      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      const r = startOrResumeSession(TEST_SLUG, 'review')
      expect('error' in r).toBe(false)
    })

    it('voluntary practice rejected before initial completion', () => {
      const r = startOrResumeSession(TEST_SLUG, 'voluntary')
      expect('error' in r).toBe(true)
      if ('error' in r) expect(r.error).toContain('completed lesson')
    })

    it('voluntary mode allowed for completed lessons', () => {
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

    it('voluntary completion preserves progress and existing schedule', () => {
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      submitAnswer(s1.sessionId, 'q-2', 1)
      completeAssessment(s1.sessionId, 5)

      const progressBefore = getLessonProgress(TEST_SLUG)!
      // Override the schedule created by initial completion to have specific values
      db.prepare("UPDATE review_schedule SET next_review = '2026-12-20', interval_days = 6, ease_factor = 2.7, repetitions = 3 WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)

      const s2 = startOrResumeSession(TEST_SLUG, 'voluntary')
      if ('error' in s2) throw new Error(s2.error)
      submitAnswer(s2.sessionId, 'q-1', 0)
      submitAnswer(s2.sessionId, 'q-2', 0)
      completeAssessment(s2.sessionId, 1)

      const progressAfter = getLessonProgress(TEST_SLUG)!
      expect(progressAfter.accuracy).toBe(progressBefore.accuracy)
      expect(progressAfter.confidence).toBe(progressBefore.confidence)

      const schedule = db.prepare(`SELECT * FROM review_schedule WHERE type = 'lesson' AND slug = ?`).get(TEST_SLUG) as any
      expect(schedule.interval_days).toBe(6)
      expect(schedule.ease_factor).toBe(2.7)
    })

    it('invalid mode is rejected', () => {
      const r = startOrResumeSession(TEST_SLUG, 'invalid' as any)
      expect('error' in r).toBe(true)
      if ('error' in r) expect(r.code).toBe(400)
    })
  })

  // ── Content validation on session creation ──────────────────

  describe('content validation on session creation', () => {
    it('rejects session creation for lesson with zero graded questions', () => {
      writeInvalidLesson(dir, 'bad-no-questions', {
        schemaVersion: 1, id: 'bad-no-questions', title: 'Bad', difficulty: 'beginner',
        domain: 'cs-fundamentals', topic: 'Test Topic', tags: ['hash-map'],
        sections: [{ id: 's-intro', title: 'Intro' }],
        questions: [],
        activeRecall: [{ id: 'ar-1', sectionId: 's-intro', prompt: 'Think about it', referenceAnswer: 'Answer here' }],
        relatedProblems: [], relatedLessons: [], exerciseSlugs: [], references: ['Ref'],
      }, '## Intro\nContent')

      const r = startOrResumeSession('bad-no-questions', 'initial')
      expect('error' in r).toBe(true)
      if ('error' in r) {
        expect(r.code).toBe(400)
        expect(r.error).toContain('validation failed')
      }
      // No session or progress created
      expect(getSession('bad-no-questions')).toBeNull()
      expect(getLessonProgress('bad-no-questions')).toBeNull()
    })

    it('rejects session creation for lesson with duplicate question IDs', () => {
      writeInvalidLesson(dir, 'bad-dup-ids', {
        schemaVersion: 1, id: 'bad-dup-ids', title: 'Bad', difficulty: 'beginner',
        domain: 'cs-fundamentals', topic: 'Test Topic', tags: ['hash-map'],
        sections: [{ id: 's-intro', title: 'Intro' }],
        questions: [
          { id: 'q-1', sectionId: 's-intro', type: 'mcq', stem: 'Q1 stem text?', options: ['A', 'B'], correctIndex: 0, explanation: 'Because A is correct answer.' },
          { id: 'q-1', sectionId: 's-intro', type: 'mcq', stem: 'Q2 stem text?', options: ['C', 'D'], correctIndex: 0, explanation: 'Because C is correct answer.' },
        ],
        activeRecall: [{ id: 'ar-1', sectionId: 's-intro', prompt: 'Think about it', referenceAnswer: 'Answer here' }],
        relatedProblems: [], relatedLessons: [], exerciseSlugs: [], references: ['Ref'],
      }, '## Intro\nContent')

      const r = startOrResumeSession('bad-dup-ids', 'initial')
      expect('error' in r).toBe(true)
      if ('error' in r) expect(r.code).toBe(400)
    })

    it('rejects session creation for lesson with invalid correctIndex', () => {
      writeInvalidLesson(dir, 'bad-index', {
        schemaVersion: 1, id: 'bad-index', title: 'Bad', difficulty: 'beginner',
        domain: 'cs-fundamentals', topic: 'Test Topic', tags: ['hash-map'],
        sections: [{ id: 's-intro', title: 'Intro' }],
        questions: [
          { id: 'q-1', sectionId: 's-intro', type: 'mcq', stem: 'Which one?', options: ['A', 'B'], correctIndex: 5, explanation: 'Out of range explanation.' },
        ],
        activeRecall: [{ id: 'ar-1', sectionId: 's-intro', prompt: 'Think about it', referenceAnswer: 'Answer here' }],
        relatedProblems: [], relatedLessons: [], exerciseSlugs: [], references: ['Ref'],
      }, '## Intro\nContent')

      const r = startOrResumeSession('bad-index', 'initial')
      expect('error' in r).toBe(true)
      if ('error' in r) expect(r.code).toBe(400)
    })

    it('rejected content creates no session or progress records', () => {
      writeInvalidLesson(dir, 'bad-empty', {
        schemaVersion: 1, id: 'bad-empty', title: 'Bad', difficulty: 'beginner',
        domain: 'cs-fundamentals', topic: 'Test Topic', tags: ['hash-map'],
        sections: [], questions: [], activeRecall: [],
        relatedProblems: [], relatedLessons: [], exerciseSlugs: [], references: ['Ref'],
      }, '')

      startOrResumeSession('bad-empty', 'initial')
      const sessions = db.prepare("SELECT COUNT(*) as c FROM lesson_sessions WHERE slug = 'bad-empty'").get() as any
      expect(sessions.c).toBe(0)
    })
  })

  // ── Transactional safety ────────────────────────────────────

  describe('transactional safety', () => {
    it('failed completion rolls back — session remains active (incomplete)', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      const r = completeAssessment(s.sessionId, 4)
      expect(r.status).toBe('incomplete')
      const session = getSession(s.sessionId)
      expect(session).not.toBeNull()
      expect(session!.completed).toBe(0)
    })

    it('genuine transaction rollback on failure during progress update', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)

      // Inject a failure trigger on lesson_progress INSERT
      db.exec(`
        CREATE TRIGGER test_rollback_trigger
        BEFORE INSERT ON lesson_progress
        BEGIN
          SELECT RAISE(ABORT, 'injected failure for rollback test');
        END
      `)

      let threw = false
      try {
        completeAssessment(s.sessionId, 4)
      } catch {
        threw = true
      }
      expect(threw).toBe(true)

      // Session remains active — transaction rolled back
      const sessionAfter = getSession(s.sessionId)
      expect(sessionAfter).not.toBeNull()
      expect(sessionAfter!.completed).toBe(0)
      expect(sessionAfter!.final_accuracy).toBeNull()
      expect(sessionAfter!.final_confidence).toBeNull()
      expect(getLessonProgress(TEST_SLUG)).toBeNull()

      // Remove trigger and verify successful completion
      db.exec('DROP TRIGGER test_rollback_trigger')
      const success = completeAssessment(s.sessionId, 4)
      expect(success.status).toBe('completed')
      expect(success.accuracy).toBe(1.0)
    })
  })

  // ── Navigation validation ───────────────────────────────────

  describe('navigation', () => {
    it('validates sectionId against snapshot', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)

      const ok = navigateSection(s.sessionId, 's-intro')
      expect(ok.ok).toBe(true)

      const bad = navigateSection(s.sessionId, 's-nonexistent')
      expect(bad.ok).toBe(false)
      expect(bad.error).toContain('Invalid section')
    })

    it('rejects navigation on completed session', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)
      completeAssessment(s.sessionId, 4)

      const r = navigateSection(s.sessionId, 's-intro')
      expect(r.ok).toBe(false)
    })
  })

  // ── GET session response ────────────────────────────────────

  describe('getSessionPublicResponse', () => {
    it('returns active session without internal grading data', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)

      const r = getSessionPublicResponse(s.sessionId)
      if ('error' in r) throw new Error(r.error)
      expect(r.completed).toBe(false)
      expect(r.accuracy).toBeUndefined()
      for (const sec of r.sections) {
        for (const q of sec.questions) {
          expect(q.correctIndex).toBeUndefined()
          expect(q.explanation).toBeUndefined()
        }
      }
      // Verify raw snapshot is not in the response
      expect(JSON.stringify(r)).not.toContain('assessment_snapshot')
    })

    it('returns completed session with accuracy and confidence', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)
      completeAssessment(s.sessionId, 4)

      const r = getSessionPublicResponse(s.sessionId)
      if ('error' in r) throw new Error(r.error)
      expect(r.completed).toBe(true)
      expect(r.accuracy).toBe(1.0)
      expect(r.confidence).toBe(4)
    })

    it('returns error for nonexistent session', () => {
      const r = getSessionPublicResponse('nonexistent-id')
      expect('error' in r).toBe(true)
    })
  })

  // ── Scoring integrity ──────────────────────────────────────────

  describe('completion scoring integrity', () => {
    it('ignores injected answer records for non-snapshot questions', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1) // correct
      submitAnswer(s.sessionId, 'q-2', 0) // wrong

      // Inject a "correct" answer for a fake question directly in DB
      db.prepare(`
        INSERT INTO lesson_answers (session_id, slug, question_id, selected, correct, is_first)
        VALUES (?, ?, 'fake-injected', 0, 1, 1)
      `).run(s.sessionId, TEST_SLUG)

      const result = completeAssessment(s.sessionId, 3)
      expect(result.status).toBe('completed')
      // Accuracy should be 1/2 = 0.5, NOT 2/3 from the injected answer
      expect(result.accuracy).toBeCloseTo(0.5)
    })

    it('rejects completion with out-of-range selected index in stored answer', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)

      // Corrupt the stored answer to have an out-of-range index
      db.prepare(`
        UPDATE lesson_answers SET selected = 99 WHERE session_id = ? AND question_id = 'q-1'
      `).run(s.sessionId)

      const result = completeAssessment(s.sessionId, 3)
      expect(result.status).toBe('incomplete')
    })

    it('calculates accuracy exclusively from snapshot question answers', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1) // correct
      submitAnswer(s.sessionId, 'q-2', 1) // correct

      // Inject multiple extra "wrong" answers for fake questions
      for (let i = 0; i < 5; i++) {
        db.prepare(`
          INSERT INTO lesson_answers (session_id, slug, question_id, selected, correct, is_first)
          VALUES (?, ?, ?, 0, 0, 1)
        `).run(s.sessionId, TEST_SLUG, `fake-${i}`)
      }

      const result = completeAssessment(s.sessionId, 4)
      expect(result.status).toBe('completed')
      // Accuracy is 2/2 = 1.0, NOT 2/7 from all answers
      expect(result.accuracy).toBe(1.0)
    })
  })

  // ── parseJsonBody and route-level validation ───────────────────

  describe('parseJsonBody', () => {
    // Import the utility directly since it has no SvelteKit dependencies
    let parseJsonBody: (req: Request) => Promise<Record<string, unknown> | { error: string }>

    beforeEach(async () => {
      const mod = await import('./parseRequestBody')
      parseJsonBody = mod.parseJsonBody
    })

    it('rejects malformed JSON', async () => {
      const req = new Request('http://localhost', { method: 'POST', body: 'not json{{{', headers: { 'Content-Type': 'application/json' } })
      const result = await parseJsonBody(req)
      expect('error' in result).toBe(true)
      expect((result as { error: string }).error).toContain('Invalid JSON')
    })

    it('rejects null body', async () => {
      const req = new Request('http://localhost', { method: 'POST', body: 'null', headers: { 'Content-Type': 'application/json' } })
      const result = await parseJsonBody(req)
      expect('error' in result).toBe(true)
      expect((result as { error: string }).error).toContain('JSON object')
    })

    it('rejects array body', async () => {
      const req = new Request('http://localhost', { method: 'POST', body: '[]', headers: { 'Content-Type': 'application/json' } })
      const result = await parseJsonBody(req)
      expect('error' in result).toBe(true)
      expect((result as { error: string }).error).toContain('JSON object')
    })

    it('rejects primitive body', async () => {
      const req = new Request('http://localhost', { method: 'POST', body: '"string"', headers: { 'Content-Type': 'application/json' } })
      const result = await parseJsonBody(req)
      expect('error' in result).toBe(true)
    })

    it('accepts valid JSON object', async () => {
      const req = new Request('http://localhost', { method: 'POST', body: '{"slug":"test","mode":"initial"}', headers: { 'Content-Type': 'application/json' } })
      const result = await parseJsonBody(req)
      expect('error' in result).toBe(false)
      expect((result as Record<string, unknown>).slug).toBe('test')
    })
  })

  describe('response shape — no answer leakage', () => {
    it('session creation response does not contain correctIndex for unanswered questions', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      const serialized = JSON.stringify(s)
      // correctIndex should NOT appear anywhere in the response for unanswered questions
      for (const sec of s.sections) {
        for (const q of sec.questions) {
          expect(q.correctIndex).toBeUndefined()
          expect(q.explanation).toBeUndefined()
          expect(q.selected).toBeUndefined()
        }
      }
    })

    it('answer response only reveals feedback for the answered question', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      const ans = submitAnswer(s.sessionId, 'q-1', 1)
      expect(ans.correctIndex).toBe(1)
      expect(ans.explanation).toBeTruthy()

      // After answering q-1, resume should show q-1 feedback but NOT q-2 feedback
      const resumed = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in resumed) throw new Error(resumed.error)
      for (const sec of resumed.sections) {
        for (const q of sec.questions) {
          if (q.id === 'q-1') {
            expect(q.answered).toBe(true)
            expect(q.selected).toBe(1)
            expect(q.correctIndex).toBe(1)
          } else {
            expect(q.answered).toBeUndefined()
            expect(q.correctIndex).toBeUndefined()
            expect(q.explanation).toBeUndefined()
            expect(q.selected).toBeUndefined()
          }
        }
      }
    })

    it('client-supplied correctness fields cannot alter grading', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      // Even if someone crafts a request with extra fields, the engine ignores them
      // submitAnswer only takes (sessionId, questionId, selected) — no correct field
      const ans = submitAnswer(s.sessionId, 'q-1', 0) // wrong answer (correctIndex is 1)
      expect(ans.correct).toBe(false)
    })

    it('answer conflict returns conflict status', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      const conflict = submitAnswer(s.sessionId, 'q-1', 0) // different selection
      expect(conflict.status).toBe('conflict')
    })

    it('completion retry returns existing result', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)
      const first = completeAssessment(s.sessionId, 4)
      const retry = completeAssessment(s.sessionId, 3) // different confidence
      expect(retry.status).toBe('already_completed')
      expect(retry.accuracy).toBe(first.accuracy)
      expect(retry.confidence).toBe(4) // original confidence, not the retry's
    })

    it('abandoning completed session returns error', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)
      completeAssessment(s.sessionId, 4)
      const result = abandonSession(s.sessionId)
      expect(result.ok).toBe(false)
      expect(result.error).toContain('completed')
    })
  })

  describe('scheduling integration', () => {
    it('initial completion creates lesson review schedule', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1) // correct
      submitAnswer(s.sessionId, 'q-2', 1) // correct
      completeAssessment(s.sessionId, 4)

      const schedule = getReviewSchedule('lesson', TEST_SLUG)
      expect(schedule).not.toBeNull()
      expect(schedule.type).toBe('lesson')
      expect(schedule.ease_factor).toBe(2.6) // 100% → q=5
      expect(schedule.repetitions).toBe(1)
      expect(schedule.interval_days).toBe(1)
    })

    it('repeated completion does not advance schedule', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)
      completeAssessment(s.sessionId, 4)

      const before = getReviewSchedule('lesson', TEST_SLUG)!

      // Idempotent retry
      completeAssessment(s.sessionId, 3)
      const after = getReviewSchedule('lesson', TEST_SLUG)!

      expect(after.ease_factor).toBe(before.ease_factor)
      expect(after.repetitions).toBe(before.repetitions)
      expect(after.interval_days).toBe(before.interval_days)
    })

    it('review completion updates existing schedule', () => {
      // Complete initial
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      submitAnswer(s1.sessionId, 'q-2', 1)
      completeAssessment(s1.sessionId, 4)

      // Make review due
      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)

      // Complete review (50% accuracy — one right, one wrong)
      const s2 = startOrResumeSession(TEST_SLUG, 'review')
      if ('error' in s2) throw new Error(s2.error)
      submitAnswer(s2.sessionId, 'q-1', 1) // correct
      submitAnswer(s2.sessionId, 'q-2', 0) // wrong
      completeAssessment(s2.sessionId, 3)

      const after = getReviewSchedule('lesson', TEST_SLUG)!
      // 50% → q=2 → repetitions reset to 0
      expect(after.repetitions).toBe(0)
      expect(after.interval_days).toBe(1)
    })

    it('review completion does not overwrite initial accuracy in progress', () => {
      // Complete initial with 100%
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      submitAnswer(s1.sessionId, 'q-2', 1)
      completeAssessment(s1.sessionId, 4)

      const progressBefore = getLessonProgress(TEST_SLUG)!
      expect(progressBefore.accuracy).toBeCloseTo(1.0)

      // Make review due
      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)

      // Complete review with 50%
      const s2 = startOrResumeSession(TEST_SLUG, 'review')
      if ('error' in s2) throw new Error(s2.error)
      submitAnswer(s2.sessionId, 'q-1', 1)
      submitAnswer(s2.sessionId, 'q-2', 0)
      completeAssessment(s2.sessionId, 3)

      // Initial progress accuracy unchanged
      const progressAfter = getLessonProgress(TEST_SLUG)!
      expect(progressAfter.accuracy).toBeCloseTo(1.0)
    })

    it('voluntary completion does not create or update schedule', () => {
      // Complete initial first
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      submitAnswer(s1.sessionId, 'q-2', 1)
      completeAssessment(s1.sessionId, 4)

      const before = getReviewSchedule('lesson', TEST_SLUG)!

      // Voluntary practice
      const s2 = startOrResumeSession(TEST_SLUG, 'voluntary')
      if ('error' in s2) throw new Error(s2.error)
      submitAnswer(s2.sessionId, 'q-1', 0) // wrong
      submitAnswer(s2.sessionId, 'q-2', 0) // wrong
      completeAssessment(s2.sessionId, 2)

      const after = getReviewSchedule('lesson', TEST_SLUG)!
      expect(after.ease_factor).toBe(before.ease_factor)
      expect(after.repetitions).toBe(before.repetitions)
      expect(after.interval_days).toBe(before.interval_days)
    })

    it('abandoning incomplete session does not change schedule', () => {
      // Complete initial
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      submitAnswer(s1.sessionId, 'q-2', 1)
      completeAssessment(s1.sessionId, 4)

      const before = getReviewSchedule('lesson', TEST_SLUG)!

      // Make review due
      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)

      // Start review, answer partially, abandon
      const s2 = startOrResumeSession(TEST_SLUG, 'review')
      if ('error' in s2) throw new Error(s2.error)
      submitAnswer(s2.sessionId, 'q-1', 1)
      abandonSession(s2.sessionId)

      const after = getReviewSchedule('lesson', TEST_SLUG)!
      expect(after.ease_factor).toBe(before.ease_factor)
      expect(after.repetitions).toBe(before.repetitions)
    })

    it('transactional rollback: scheduling failure rolls back everything', () => {
      const s = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s) throw new Error(s.error)
      submitAnswer(s.sessionId, 'q-1', 1)
      submitAnswer(s.sessionId, 'q-2', 1)

      // Inject failure on review_schedule INSERT
      db.exec(`
        CREATE TRIGGER test_scheduling_rollback
        BEFORE INSERT ON review_schedule
        WHEN NEW.type = 'lesson'
        BEGIN
          SELECT RAISE(ABORT, 'injected scheduling failure');
        END
      `)

      let threw = false
      try { completeAssessment(s.sessionId, 4) } catch { threw = true }
      expect(threw).toBe(true)

      // Session remains active
      const session = getSession(s.sessionId)!
      expect(session.completed).toBe(0)
      expect(session.final_accuracy).toBeNull()

      // No progress
      expect(getLessonProgress(TEST_SLUG)).toBeNull()

      // No schedule
      expect(getReviewSchedule('lesson', TEST_SLUG)).toBeNull()

      // Remove trigger, retry succeeds
      db.exec('DROP TRIGGER test_scheduling_rollback')
      const result = completeAssessment(s.sessionId, 4)
      expect(result.status).toBe('completed')
      expect(getReviewSchedule('lesson', TEST_SLUG)).not.toBeNull()
    })

    it('review completion retry does not change schedule', () => {
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      submitAnswer(s1.sessionId, 'q-2', 1)
      completeAssessment(s1.sessionId, 4)

      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      const s2 = startOrResumeSession(TEST_SLUG, 'review')
      if ('error' in s2) throw new Error(s2.error)
      submitAnswer(s2.sessionId, 'q-1', 1)
      submitAnswer(s2.sessionId, 'q-2', 1)
      completeAssessment(s2.sessionId, 3)
      const scheduleAfter = getReviewSchedule('lesson', TEST_SLUG)!

      const retry = completeAssessment(s2.sessionId, 3)
      expect(retry.status).toBe('already_completed')
      const scheduleRetry = getReviewSchedule('lesson', TEST_SLUG)!
      expect(scheduleRetry.ease_factor).toBe(scheduleAfter.ease_factor)
      expect(scheduleRetry.repetitions).toBe(scheduleAfter.repetitions)
      expect(scheduleRetry.interval_days).toBe(scheduleAfter.interval_days)
    })

    it('deleted schedule during review causes transactional failure', () => {
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      submitAnswer(s1.sessionId, 'q-2', 1)
      completeAssessment(s1.sessionId, 4)

      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      const s2 = startOrResumeSession(TEST_SLUG, 'review')
      if ('error' in s2) throw new Error(s2.error)
      submitAnswer(s2.sessionId, 'q-1', 1)
      submitAnswer(s2.sessionId, 'q-2', 1)

      db.prepare("DELETE FROM review_schedule WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)

      let threw = false
      try { completeAssessment(s2.sessionId, 3) } catch { threw = true }
      expect(threw).toBe(true)

      const session = getSession(s2.sessionId)!
      expect(session.completed).toBe(0)
      expect(session.final_accuracy).toBeNull()
      expect(session.final_confidence).toBeNull()
    })

    it('review scheduling failure rollback preserves existing schedule', () => {
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      submitAnswer(s1.sessionId, 'q-2', 1)
      completeAssessment(s1.sessionId, 4)

      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      const scheduleBefore = getReviewSchedule('lesson', TEST_SLUG)!

      const s2 = startOrResumeSession(TEST_SLUG, 'review')
      if ('error' in s2) throw new Error(s2.error)
      submitAnswer(s2.sessionId, 'q-1', 1)
      submitAnswer(s2.sessionId, 'q-2', 1)

      db.exec(`
        CREATE TRIGGER test_review_rollback
        BEFORE UPDATE ON review_schedule
        WHEN NEW.type = 'lesson'
        BEGIN SELECT RAISE(ABORT, 'injected review scheduling failure'); END
      `)
      let threw = false
      try { completeAssessment(s2.sessionId, 3) } catch { threw = true }
      expect(threw).toBe(true)
      db.exec('DROP TRIGGER test_review_rollback')

      const scheduleAfter = getReviewSchedule('lesson', TEST_SLUG)!
      expect(scheduleAfter.ease_factor).toBe(scheduleBefore.ease_factor)
      expect(scheduleAfter.repetitions).toBe(scheduleBefore.repetitions)
      expect(scheduleAfter.next_review).toBe(scheduleBefore.next_review)
      expect(scheduleAfter.updated_at).toBe(scheduleBefore.updated_at)
    })

    it('voluntary practice preserves complete schedule', () => {
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      submitAnswer(s1.sessionId, 'q-2', 1)
      completeAssessment(s1.sessionId, 4)
      const scheduleBefore = getReviewSchedule('lesson', TEST_SLUG)!

      const s2 = startOrResumeSession(TEST_SLUG, 'voluntary')
      if ('error' in s2) throw new Error(s2.error)
      submitAnswer(s2.sessionId, 'q-1', 0)
      submitAnswer(s2.sessionId, 'q-2', 0)
      completeAssessment(s2.sessionId, 2)

      const scheduleAfter = getReviewSchedule('lesson', TEST_SLUG)!
      expect(scheduleAfter.next_review).toBe(scheduleBefore.next_review)
      expect(scheduleAfter.updated_at).toBe(scheduleBefore.updated_at)
      expect(scheduleAfter.ease_factor).toBe(scheduleBefore.ease_factor)
    })

    it('abandonment preserves complete schedule', () => {
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      submitAnswer(s1.sessionId, 'q-2', 1)
      completeAssessment(s1.sessionId, 4)
      const scheduleBefore = getReviewSchedule('lesson', TEST_SLUG)!

      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      const s2 = startOrResumeSession(TEST_SLUG, 'review')
      if ('error' in s2) throw new Error(s2.error)
      submitAnswer(s2.sessionId, 'q-1', 1)
      abandonSession(s2.sessionId)

      const scheduleAfter = getReviewSchedule('lesson', TEST_SLUG)!
      expect(scheduleAfter.ease_factor).toBe(scheduleBefore.ease_factor)
      expect(scheduleAfter.repetitions).toBe(scheduleBefore.repetitions)
    })

    it('confidence does not affect scheduling parameters', () => {
      const s1 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s1) throw new Error(s1.error)
      submitAnswer(s1.sessionId, 'q-1', 1)
      submitAnswer(s1.sessionId, 'q-2', 1)
      completeAssessment(s1.sessionId, 1)

      const r1 = getReviewSchedule('lesson', TEST_SLUG)!

      db.prepare("DELETE FROM review_schedule WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      db.prepare("DELETE FROM lesson_progress WHERE slug = ?").run(TEST_SLUG)
      db.prepare("DELETE FROM lesson_sessions WHERE slug = ?").run(TEST_SLUG)

      const s2 = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in s2) throw new Error(s2.error)
      submitAnswer(s2.sessionId, 'q-1', 1)
      submitAnswer(s2.sessionId, 'q-2', 1)
      completeAssessment(s2.sessionId, 5)

      const r2 = getReviewSchedule('lesson', TEST_SLUG)!

      expect(r2.ease_factor).toBe(r1.ease_factor)
      expect(r2.interval_days).toBe(r1.interval_days)
      expect(r2.repetitions).toBe(r1.repetitions)
    })
  })
})
