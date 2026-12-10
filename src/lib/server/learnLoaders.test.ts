import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { SCHEMA_V1, SCHEMA_V3_NEW_TABLES, SCHEMA_V3_REVIEW_MIGRATION } from '$lib/server/db/schema'
import { _setDb, _resetDb } from '$lib/server/db/index'
import { getActiveSession } from '$lib/server/db/lessonDao'
import {
  startOrResumeSession,
  submitAnswer,
  completeAssessment,
  abandonSession,
  getSessionPublicResponse,
  type SessionResponse,
} from '$lib/server/assessmentEngine'
import { getReviewSchedule } from '$lib/server/db/dao'

// Import actual production load functions
import { load as _hubLoad } from '../../routes/learn/+page.server'
import { load as _lessonLoad } from '../../routes/learn/[pathId]/[slug]/+page.server'

// Cast to strip SvelteKit's PageServerLoad return type (depends on generated $types)
const hubLoad = _hubLoad as unknown as (event: any) => Promise<any>
const lessonLoad = _lessonLoad as unknown as (event: any) => Promise<any>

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

// Minimal event objects for SvelteKit load functions
function hubEvent() {
  return {} as any
}

function lessonEvent(pathId: string, slug: string, searchParams?: Record<string, string>) {
  const params = new URLSearchParams(searchParams)
  return {
    params: { pathId, slug },
    url: new URL(`http://localhost/learn/${pathId}/${slug}?${params}`),
  } as any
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

  // ── Hub loader (actual production load) ──────────────────────

  describe('hub loader', () => {
    it('lists available lessons and excludes invalid ones', async () => {
      writeInvalidLesson(dir, 'bad-lesson')
      const pathDir = path.join(dir, 'learn', 'cs-fundamentals')
      fs.writeFileSync(path.join(pathDir, 'pathinfo.json'), JSON.stringify({
        title: 'CS Fundamentals', description: 'Test path',
        'topic-order': ['Test Topic'],
        'lessons-of-topic': { 'Test Topic': [TEST_SLUG, 'bad-lesson'] },
      }))

      const result = await hubLoad(hubEvent())
      const testPath = result.paths.find((p: any) => p.id === 'cs-fundamentals')
      expect(testPath).toBeTruthy()
      const slugs = testPath!.topics[0].lessons.map((l: any) => l.slug)
      expect(slugs).toContain(TEST_SLUG)
      expect(slugs).not.toContain('bad-lesson')
    })

    it('shows due-review status for completed lessons', async () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      submitAnswer(session.sessionId, 'q-2', 1)
      completeAssessment(session.sessionId, 3)
      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)

      const result = await hubLoad(hubEvent())
      const testPath = result.paths.find((p: any) => p.id === 'cs-fundamentals')
      const lesson = testPath!.topics[0].lessons[0]
      expect(lesson.completed).toBe(true)
      expect(lesson.reviewDue).toBe(true)
    })
  })

  // ── Lesson page loader (actual production load) ──────────────

  describe('lesson page loader', () => {
    it('opening a lesson creates no session', async () => {
      const result = await lessonLoad(lessonEvent('cs-fundamentals', TEST_SLUG))
      expect(result.activeSession).toBeNull()
      const count = db.prepare('SELECT COUNT(*) as c FROM lesson_sessions').get() as { c: number }
      expect(count.c).toBe(0)
    })

    it('restores active session without mutation', async () => {
      const created = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(created.sessionId, 'q-1', 1)
      const countBefore = (db.prepare('SELECT COUNT(*) as c FROM lesson_sessions').get() as { c: number }).c

      const result = await lessonLoad(lessonEvent('cs-fundamentals', TEST_SLUG))
      expect(result.activeSession).not.toBeNull()
      expect(result.activeSession!.sessionId).toBe(created.sessionId)
      expect(result.activeSession!.answeredQuestionIds).toContain('q-1')

      const countAfter = (db.prepare('SELECT COUNT(*) as c FROM lesson_sessions').get() as { c: number }).c
      expect(countAfter).toBe(countBefore)
    })

    it('restores snapshots after source deletion', async () => {
      const created = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      fs.rmSync(path.join(dir, 'lessons', TEST_SLUG), { recursive: true, force: true })

      const result = await lessonLoad(lessonEvent('cs-fundamentals', TEST_SLUG))
      expect(result.activeSession).not.toBeNull()
      expect(result.activeSession!.sessionId).toBe(created.sessionId)
      expect(result.activeSession!.sections.length).toBe(2)
      expect(result.contentAvailable).toBe(false)
    })

    it('rejects invalid path', async () => {
      await expect(lessonLoad(lessonEvent('nonexistent-path', TEST_SLUG)))
        .rejects.toThrow()
    })

    it('rejects slug not in path', async () => {
      await expect(lessonLoad(lessonEvent('cs-fundamentals', 'nonexistent-slug')))
        .rejects.toThrow()
    })

    it('unanswered questions do not expose grading fields', async () => {
      startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      const result = await lessonLoad(lessonEvent('cs-fundamentals', TEST_SLUG))

      for (const sec of result.activeSession!.sections) {
        for (const q of sec.questions) {
          if (!q.answered) {
            expect(q.correctIndex).toBeUndefined()
            expect(q.explanation).toBeUndefined()
          }
        }
      }
    })

    it('sidebar excludes unavailable content', async () => {
      writeInvalidLesson(dir, 'bad-lesson')
      const pathDir = path.join(dir, 'learn', 'cs-fundamentals')
      fs.writeFileSync(path.join(pathDir, 'pathinfo.json'), JSON.stringify({
        title: 'CS Fundamentals', description: 'Test path',
        'topic-order': ['Test Topic'],
        'lessons-of-topic': { 'Test Topic': [TEST_SLUG, 'bad-lesson'] },
      }))

      const result = await lessonLoad(lessonEvent('cs-fundamentals', TEST_SLUG))
      const sidebarSlugs = result.sidebarTopics.flatMap((t: any) => t.lessons.map((l: any) => l.slug))
      expect(sidebarSlugs).toContain(TEST_SLUG)
      expect(sidebarSlugs).not.toContain('bad-lesson')
    })

    it('restores specific completed session by ID', async () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      submitAnswer(session.sessionId, 'q-2', 1)
      completeAssessment(session.sessionId, 4)

      const result = await lessonLoad(lessonEvent('cs-fundamentals', TEST_SLUG, { session: session.sessionId }))
      expect(result.restoredCompletedSession).not.toBeNull()
      expect(result.restoredCompletedSession!.sessionId).toBe(session.sessionId)
      expect(result.restoredCompletedSession!.completed).toBe(true)
      expect(result.restoredCompletedSession!.accuracy).toBe(1.0)
      expect(result.restoredCompletedSession!.confidence).toBe(4)
    })

    it('rejects session ID for wrong slug', async () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      submitAnswer(session.sessionId, 'q-2', 1)
      completeAssessment(session.sessionId, 4)

      writeTestLesson(dir, 'other-lesson')
      const pathDir = path.join(dir, 'learn', 'cs-fundamentals')
      fs.writeFileSync(path.join(pathDir, 'pathinfo.json'), JSON.stringify({
        title: 'CS Fundamentals', description: 'Test path',
        'topic-order': ['Test Topic'],
        'lessons-of-topic': { 'Test Topic': [TEST_SLUG, 'other-lesson'] },
      }))

      const result = await lessonLoad(lessonEvent('cs-fundamentals', 'other-lesson', { session: session.sessionId }))
      expect(result.restoredCompletedSession).toBeNull()
    })

    it('discovers multiple active modes', async () => {
      const initial = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(initial.sessionId, 'q-1', 1)
      submitAnswer(initial.sessionId, 'q-2', 1)
      completeAssessment(initial.sessionId, 3)

      const voluntary = startOrResumeSession(TEST_SLUG, 'voluntary') as SessionResponse
      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      const review = startOrResumeSession(TEST_SLUG, 'review') as SessionResponse

      const result = await lessonLoad(lessonEvent('cs-fundamentals', TEST_SLUG))
      expect(result.activeModes).toContain('review')
      expect(result.activeModes).toContain('voluntary')
      expect(result.activeSession!.mode).toBe('review')
    })

    it('mode parameter selects specific active session', async () => {
      const initial = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(initial.sessionId, 'q-1', 1)
      submitAnswer(initial.sessionId, 'q-2', 1)
      completeAssessment(initial.sessionId, 3)

      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      startOrResumeSession(TEST_SLUG, 'review')
      const voluntary = startOrResumeSession(TEST_SLUG, 'voluntary') as SessionResponse

      const result = await lessonLoad(lessonEvent('cs-fundamentals', TEST_SLUG, { mode: 'voluntary' }))
      expect(result.activeSession!.mode).toBe('voluntary')
      expect(result.activeSession!.sessionId).toBe(voluntary.sessionId)
    })

    it('does not offer new sessions for invalid content', async () => {
      writeInvalidLesson(dir, 'bad-lesson')
      const pathDir = path.join(dir, 'learn', 'cs-fundamentals')
      fs.writeFileSync(path.join(pathDir, 'pathinfo.json'), JSON.stringify({
        title: 'CS Fundamentals', description: 'Test path',
        'topic-order': ['Test Topic'],
        'lessons-of-topic': { 'Test Topic': [TEST_SLUG, 'bad-lesson'] },
      }))

      // Create a session for bad-lesson via direct API (bypasses validation)
      // so the loader can discover it but should not offer new starts
      const session = startOrResumeSession('bad-lesson', 'initial')
      if (!('error' in session)) {
        // If the engine allowed it, the loader should still not allow new starts
        const result = await lessonLoad(lessonEvent('cs-fundamentals', 'bad-lesson'))
        expect(result.canStartInitial).toBe(false)
        expect(result.canStartReview).toBe(false)
        expect(result.canStartVoluntary).toBe(false)
      }
    })
  })

  // ── Completion and scheduling ────────────────────────────────

  describe('completion', () => {
    it('requires all graded answers', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      expect(completeAssessment(session.sessionId, 3).status).toBe('incomplete')
    })

    it('requires valid confidence', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      submitAnswer(session.sessionId, 'q-2', 1)
      expect(completeAssessment(session.sessionId, 0).status).toBe('invalid_confidence')
    })

    it('already_completed returns persisted values (retry safety)', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      submitAnswer(session.sessionId, 'q-2', 1)
      completeAssessment(session.sessionId, 4)
      const retry = completeAssessment(session.sessionId, 2)
      expect(retry.status).toBe('already_completed')
      expect(retry.accuracy).toBe(1.0)
      expect(retry.confidence).toBe(4)
    })

    it('voluntary completion does not advance review schedule', () => {
      const initial = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(initial.sessionId, 'q-1', 1)
      submitAnswer(initial.sessionId, 'q-2', 1)
      completeAssessment(initial.sessionId, 3)
      const before = getReviewSchedule('lesson', TEST_SLUG)

      const voluntary = startOrResumeSession(TEST_SLUG, 'voluntary') as SessionResponse
      submitAnswer(voluntary.sessionId, 'q-1', 1)
      submitAnswer(voluntary.sessionId, 'q-2', 1)
      completeAssessment(voluntary.sessionId, 3)
      const after = getReviewSchedule('lesson', TEST_SLUG)

      expect(after?.next_review).toBe(before?.next_review)
      expect(after?.interval_days).toBe(before?.interval_days)
    })
  })

  // ── Conflict and answer handling ─────────────────────────────

  describe('answer handling', () => {
    it('conflict on different answer', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      expect(submitAnswer(session.sessionId, 'q-1', 0).status).toBe('conflict')
    })

    it('idempotent for same answer', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      const idem = submitAnswer(session.sessionId, 'q-1', 1)
      expect(idem.status).toBe('idempotent')
      expect(idem.correctIndex).toBe(1)
    })
  })

  // ── Abandon ──────────────────────────────────────────────────

  describe('session abandonment', () => {
    it('abandon removes the session', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      expect(abandonSession(session.sessionId).ok).toBe(true)
      expect(getActiveSession(TEST_SLUG, 'initial')).toBeNull()
    })

    it('cannot abandon a completed session', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      submitAnswer(session.sessionId, 'q-2', 1)
      completeAssessment(session.sessionId, 3)
      expect(abandonSession(session.sessionId).ok).toBe(false)
    })
  })
})
