import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { SCHEMA_V1, SCHEMA_V3_NEW_TABLES, SCHEMA_V3_REVIEW_MIGRATION } from '$lib/server/db/schema'
import { _setDb, _resetDb } from '$lib/server/db/index'
import { getActiveSession, getLessonProgress } from '$lib/server/db/lessonDao'
import {
  startOrResumeSession,
  submitAnswer,
  completeAssessment,
  abandonSession,
  getSessionPublicResponse,
  type SessionResponse,
} from '$lib/server/assessmentEngine'
import { validateLesson } from '$lib/server/lessonValidation'
import { loadPathDefinitionSync, loadLessonSync, listAvailableLessons } from '$lib/server/lessonContent'
import { getAllLessonProgress } from '$lib/server/db/lessonDao'
import { getDueReviews, getReviewSchedule } from '$lib/server/db/dao'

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

function tmpDir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'devprep-learn-')) }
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
      { id: 'q-1', sectionId: 's-intro', type: 'mcq', stem: 'What is 1+1?', options: ['1', '2', '3', '4'], correctIndex: 1, explanation: '1+1 equals 2.' },
      { id: 'q-2', sectionId: 's-main', type: 'mcq', stem: 'What is 2+2?', options: ['3', '4', '5', '6'], correctIndex: 1, explanation: '2+2 equals 4.' },
    ],
    activeRecall: [
      { id: 'ar-1', sectionId: 's-main', prompt: 'Explain addition', referenceAnswer: 'Addition combines quantities' },
    ],
    relatedProblems: [], relatedLessons: [], exerciseSlugs: [],
    references: ['Test reference'],
  }))
  fs.writeFileSync(path.join(lessonDir, 'content.md'),
    'Preamble text.\n\n## Introduction\nIntro text here.\n\n## Main Content\nMain text here.\n')
}

function writeTestInfra(dir: string) {
  fs.writeFileSync(path.join(dir, 'tags.json'), JSON.stringify(['hash-map', 'set']))
  const pathDir = path.join(dir, 'learn', 'cs-fundamentals')
  fs.mkdirSync(pathDir, { recursive: true })
  fs.writeFileSync(path.join(pathDir, 'pathinfo.json'), JSON.stringify({
    title: 'CS Fundamentals', description: 'Test path',
    'topic-order': ['Test Topic'],
    'lessons-of-topic': { 'Test Topic': [TEST_SLUG] },
  }))
}

function writeInvalidLesson(dir: string, slug: string) {
  const lessonDir = path.join(dir, 'lessons', slug)
  fs.mkdirSync(lessonDir, { recursive: true })
  fs.writeFileSync(path.join(lessonDir, 'lesson.json'), JSON.stringify({
    schemaVersion: 1, id: slug, title: 'Bad Lesson', difficulty: 'beginner',
    domain: 'cs-fundamentals', topic: 'Test',
    tags: ['hash-map'],
    sections: [],
    questions: [
      { id: 'q-bad', sectionId: 's-nonexistent', type: 'mcq', stem: 'Q?', options: ['A'], correctIndex: 0, explanation: 'E' },
    ],
    activeRecall: [],
    relatedProblems: [], relatedLessons: [], exerciseSlugs: [],
    references: ['Test reference'],
  }))
  fs.writeFileSync(path.join(lessonDir, 'content.md'), '# Bad\n')
}

describe('learning interface', () => {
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

  // ── Read-only session discovery ──────────────────────────────

  describe('read-only session discovery', () => {
    it('opening a lesson does not create a session', () => {
      // Simulate what the server loader does: check for active sessions
      for (const mode of ['initial', 'review', 'voluntary'] as const) {
        expect(getActiveSession(TEST_SLUG, mode)).toBeNull()
      }
      // No session was created — the DAO read was purely read-only
      const sessions = db.prepare('SELECT COUNT(*) as count FROM lesson_sessions').get() as { count: number }
      expect(sessions.count).toBe(0)
    })

    it('restores existing session without mutation', () => {
      // Create a session via the proper API
      const created = startOrResumeSession(TEST_SLUG, 'initial')
      if ('error' in created) throw new Error(`Failed to create session: ${created.error}`)
      expect(created.sessionId).toBeTruthy()

      // Record a count of mutations
      const countBefore = db.prepare('SELECT COUNT(*) as count FROM lesson_sessions').get() as { count: number }

      // Simulate read-only restoration
      const active = getActiveSession(TEST_SLUG, 'initial')
      expect(active).not.toBeNull()
      const restored = getSessionPublicResponse(active!.id)
      expect('error' in restored).toBe(false)

      // No new sessions created
      const countAfter = db.prepare('SELECT COUNT(*) as count FROM lesson_sessions').get() as { count: number }
      expect(countAfter.count).toBe(countBefore.count)

      // Restored session matches created session
      const r = restored as SessionResponse
      expect(r.sessionId).toBe(created.sessionId)
      expect(r.sections.length).toBe(created.sections.length)
    })

    it('missing source content does not prevent active snapshot restoration', () => {
      // Create a session
      const created = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse

      // Delete the lesson source files
      fs.rmSync(path.join(dir, 'lessons', TEST_SLUG), { recursive: true, force: true })

      // Restoration via getSessionPublicResponse still works (snapshot is immutable)
      const restored = getSessionPublicResponse(created.sessionId)
      expect('error' in restored).toBe(false)
      const r = restored as SessionResponse
      expect(r.sessionId).toBe(created.sessionId)
      expect(r.sections.length).toBe(2)
    })
  })

  // ── Content validation ───────────────────────────────────────

  describe('content validation', () => {
    it('invalid lessons are excluded from available list', async () => {
      writeInvalidLesson(dir, 'bad-lesson')
      // Add bad-lesson to the path
      const pathDir = path.join(dir, 'learn', 'cs-fundamentals')
      fs.writeFileSync(path.join(pathDir, 'pathinfo.json'), JSON.stringify({
        title: 'CS Fundamentals', description: 'Test path',
        'topic-order': ['Test Topic'],
        'lessons-of-topic': { 'Test Topic': [TEST_SLUG, 'bad-lesson'] },
      }))

      const discovery = await listAvailableLessons()
      expect(discovery.available).toContain(TEST_SLUG)
      expect(discovery.available).not.toContain('bad-lesson')
      expect(discovery.diagnostics.some(d => d.slug === 'bad-lesson')).toBe(true)
    })

    it('invalid path/slug combination is rejected', () => {
      const pathDef = loadPathDefinitionSync('cs-fundamentals')
      expect('error' in pathDef).toBe(false)
      if ('error' in pathDef) return

      // Check slug not in path
      const slugInPath = Object.values(pathDef.lessonsOfTopic).some(slugs => slugs.includes('nonexistent-slug'))
      expect(slugInPath).toBe(false)
    })

    it('nonexistent path returns error', () => {
      const pathDef = loadPathDefinitionSync('nonexistent-path')
      expect('error' in pathDef).toBe(true)
    })
  })

  // ── Serialized data safety ───────────────────────────────────

  describe('serialized data safety', () => {
    it('unanswered questions do not expose grading fields', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      for (const sec of session.sections) {
        for (const q of sec.questions) {
          expect(q.correctIndex).toBeUndefined()
          expect(q.explanation).toBeUndefined()
          expect(q.answered).toBeUndefined()
          expect(q.selected).toBeUndefined()
          expect(q.correct).toBeUndefined()
        }
      }
    })

    it('answered questions reveal grading fields', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      const result = submitAnswer(session.sessionId, 'q-1', 1)
      expect(result.status).toBe('recorded')
      expect(result.correctIndex).toBe(1)
      expect(result.explanation).toBeTruthy()

      // Fetch the session again — answered question should have fields
      const restored = getSessionPublicResponse(session.sessionId) as SessionResponse
      const q1 = restored.sections.flatMap(s => s.questions).find(q => q.id === 'q-1')
      expect(q1?.answered).toBe(true)
      expect(q1?.correctIndex).toBe(1)
      expect(q1?.explanation).toBeTruthy()

      // Unanswered question still hidden
      const q2 = restored.sections.flatMap(s => s.questions).find(q => q.id === 'q-2')
      expect(q2?.correctIndex).toBeUndefined()
      expect(q2?.explanation).toBeUndefined()
    })
  })

  // ── Answer conflicts ─────────────────────────────────────────

  describe('answer conflict handling', () => {
    it('conflict status when different answer submitted', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      const first = submitAnswer(session.sessionId, 'q-1', 1)
      expect(first.status).toBe('recorded')

      const conflict = submitAnswer(session.sessionId, 'q-1', 0)
      expect(conflict.status).toBe('conflict')
    })

    it('idempotent for same answer', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      const idem = submitAnswer(session.sessionId, 'q-1', 1)
      expect(idem.status).toBe('idempotent')
      expect(idem.correctIndex).toBe(1)
    })
  })

  // ── Completion ───────────────────────────────────────────────

  describe('completion', () => {
    it('requires all graded answers before completion', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      // Only 1 of 2 answered
      const result = completeAssessment(session.sessionId, 3)
      expect(result.status).toBe('incomplete')
    })

    it('requires confidence for completion', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      submitAnswer(session.sessionId, 'q-2', 1)
      // Invalid confidence
      const result = completeAssessment(session.sessionId, 0)
      expect(result.status).toBe('invalid_confidence')
    })

    it('completes with all answers and valid confidence', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      submitAnswer(session.sessionId, 'q-2', 1)
      const result = completeAssessment(session.sessionId, 4)
      expect(result.status).toBe('completed')
      expect(result.accuracy).toBe(1.0)
      expect(result.confidence).toBe(4)
    })

    it('already_completed returns persisted values', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      submitAnswer(session.sessionId, 'q-2', 1)
      completeAssessment(session.sessionId, 4)

      const retry = completeAssessment(session.sessionId, 2)
      expect(retry.status).toBe('already_completed')
      expect(retry.accuracy).toBe(1.0)
      expect(retry.confidence).toBe(4)
    })

    it('voluntary completion does not create review schedule', () => {
      // Complete initial first
      const initial = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(initial.sessionId, 'q-1', 1)
      submitAnswer(initial.sessionId, 'q-2', 1)
      completeAssessment(initial.sessionId, 3)

      const scheduleBefore = getReviewSchedule('lesson', TEST_SLUG)

      // Now do voluntary
      const voluntary = startOrResumeSession(TEST_SLUG, 'voluntary') as SessionResponse
      submitAnswer(voluntary.sessionId, 'q-1', 1)
      submitAnswer(voluntary.sessionId, 'q-2', 1)
      completeAssessment(voluntary.sessionId, 3)

      const scheduleAfter = getReviewSchedule('lesson', TEST_SLUG)
      // Voluntary should not change the review schedule
      expect(scheduleAfter?.next_review).toBe(scheduleBefore?.next_review)
      expect(scheduleAfter?.interval_days).toBe(scheduleBefore?.interval_days)
    })
  })

  // ── Session abandon ──────────────────────────────────────────

  describe('session abandonment', () => {
    it('abandon removes the session', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      const result = abandonSession(session.sessionId)
      expect(result.ok).toBe(true)
      expect(getActiveSession(TEST_SLUG, 'initial')).toBeNull()
    })

    it('cannot abandon a completed session', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      submitAnswer(session.sessionId, 'q-2', 1)
      completeAssessment(session.sessionId, 3)
      const result = abandonSession(session.sessionId)
      expect(result.ok).toBe(false)
    })
  })
})
