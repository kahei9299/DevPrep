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
import { getAllLessonProgress, type SessionMode } from '$lib/server/db/lessonDao'
import { getDueReviews, getReviewSchedule, getAllReviewSchedules } from '$lib/server/db/dao'
import { ensureUserContentSeeded, listPathIds } from '$lib/server/contentPaths'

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

const MODE_PRIORITY: SessionMode[] = ['initial', 'review', 'voluntary']

// ── Simulate the actual hub page loader ───────────────────────────
async function simulateHubLoader() {
  const [pathIds, discovery] = await Promise.all([listPathIds(), listAvailableLessons()])
  const validSlugs = new Set(discovery.available)
  const progressRows = getAllLessonProgress()
  const progressMap = new Map(progressRows.map(r => [r.slug, r]))
  const dueSet = new Set(getDueReviews(undefined, 'lesson').map(r => r.slug))
  const scheduleRows = getAllReviewSchedules('lesson')
  const scheduleMap = new Map(scheduleRows.map(r => [r.slug, r.next_review]))

  const paths = pathIds.map(id => {
    const def = loadPathDefinitionSync(id)
    if ('error' in def) return null
    const topics = def.topicOrder.map(topicName => {
      const lessonSlugs = (def.lessonsOfTopic[topicName] ?? []).filter(s => validSlugs.has(s))
      const lessons = lessonSlugs.map(slug => {
        const lesson = loadLessonSync(slug)
        if ('error' in lesson) return null
        const progress = progressMap.get(slug)
        return {
          slug, title: lesson.title, difficulty: lesson.difficulty,
          completed: progress?.completed === 1,
          accuracy: progress?.accuracy ?? null,
          reviewDue: dueSet.has(slug),
          nextReview: scheduleMap.get(slug) ?? null,
        }
      }).filter(Boolean)
      return { name: topicName, lessons }
    })
    return { id: def.id, title: def.title, description: def.description, topics }
  }).filter(Boolean)
  return { paths }
}

// ── Simulate the actual lesson page loader ────────────────────────
async function simulateLessonLoader(pathId: string, slug: string, sessionParam?: string, modeParam?: string) {
  const activeSessions: Array<{ mode: SessionMode; response: SessionResponse }> = []
  for (const mode of MODE_PRIORITY) {
    const row = getActiveSession(slug, mode)
    if (row) {
      const response = getSessionPublicResponse(row.id)
      if (!('error' in response) && response.slug === slug) {
        activeSessions.push({ mode, response })
      }
    }
  }

  let restoredCompletedSession: SessionResponse | null = null
  if (sessionParam) {
    const response = getSessionPublicResponse(sessionParam)
    if (!('error' in response) && response.slug === slug && response.completed) {
      restoredCompletedSession = response
    }
  }

  const pathDef = loadPathDefinitionSync(pathId)
  const pathValid = !('error' in pathDef)
  const slugInPath = pathValid && Object.values(pathDef.lessonsOfTopic).some(slugs => slugs.includes(slug))

  const hasAnySession = activeSessions.length > 0 || restoredCompletedSession != null
  if (!hasAnySession) {
    if (!pathValid) return { error: 'Learning path not found' }
    if (!slugInPath) return { error: 'Lesson not found in this path' }
    const validation = validateLesson(slug)
    if (validation.errors.length > 0) return { error: 'Lesson content is unavailable' }
  }

  const lesson = loadLessonSync(slug)
  const lessonAvailable = !('error' in lesson)

  const selectedMode = modeParam as SessionMode | null
  let primarySession: SessionResponse | null = null
  if (selectedMode && activeSessions.find(s => s.mode === selectedMode)) {
    primarySession = activeSessions.find(s => s.mode === selectedMode)!.response
  } else if (activeSessions.length > 0) {
    primarySession = activeSessions[0].response
  }

  const progress = getLessonProgress(slug)
  const reviewSchedule = getReviewSchedule('lesson', slug)
  const dueReviews = getDueReviews(undefined, 'lesson')
  const reviewDue = dueReviews.some(r => r.slug === slug)

  const discovery = await listAvailableLessons()
  const validSlugs = new Set(discovery.available)

  const sidebarTopics = pathValid ? pathDef.topicOrder.map(topicName => ({
    name: topicName,
    lessons: (pathDef.lessonsOfTopic[topicName] ?? [])
      .filter(s => validSlugs.has(s))
      .map(s => {
        const meta = loadLessonSync(s)
        return { slug: s, title: 'error' in meta ? s : meta.title }
      }),
  })) : []

  const canStartInitial = lessonAvailable && (!progress || progress.completed !== 1)
  const canStartReview = lessonAvailable && progress?.completed === 1 && reviewDue
  const canStartVoluntary = lessonAvailable && progress?.completed === 1

  return {
    pathId, slug,
    lessonMeta: lessonAvailable ? {
      title: lesson.title, difficulty: lesson.difficulty,
      sections: lesson.sections.map(s => ({ id: s.id, title: s.title })),
    } : { title: slug, difficulty: 'unknown', sections: [] },
    activeSession: primarySession,
    activeModes: activeSessions.map(s => s.mode),
    restoredCompletedSession,
    completedProgress: progress?.completed === 1 ? { accuracy: progress.accuracy } : null,
    reviewSchedule: reviewSchedule ? { nextReview: reviewSchedule.next_review } : null,
    reviewDue, canStartInitial, canStartReview, canStartVoluntary,
    sidebarTopics, contentAvailable: lessonAvailable,
  }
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

  // ── Hub loader ───────────────────────────────────────────────

  describe('hub loader', () => {
    it('lists available lessons and excludes invalid ones', async () => {
      writeInvalidLesson(dir, 'bad-lesson')
      const pathDir = path.join(dir, 'learn', 'cs-fundamentals')
      fs.writeFileSync(path.join(pathDir, 'pathinfo.json'), JSON.stringify({
        title: 'CS Fundamentals', description: 'Test path',
        'topic-order': ['Test Topic'],
        'lessons-of-topic': { 'Test Topic': [TEST_SLUG, 'bad-lesson'] },
      }))

      const result = await simulateHubLoader()
      expect(result.paths.length).toBeGreaterThanOrEqual(1)
      const testPath = result.paths.find((p: any) => p.id === 'cs-fundamentals')
      expect(testPath).toBeTruthy()
      const lessons = testPath!.topics[0].lessons
      expect(lessons.map((l: any) => l.slug)).toContain(TEST_SLUG)
      expect(lessons.map((l: any) => l.slug)).not.toContain('bad-lesson')
    })

    it('shows due-review status for completed lessons', async () => {
      // Complete a lesson
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      submitAnswer(session.sessionId, 'q-2', 1)
      completeAssessment(session.sessionId, 3)

      // Make review due
      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)

      const result = await simulateHubLoader()
      const lesson = result.paths[0]!.topics[0].lessons[0] as any
      expect(lesson.completed).toBe(true)
      expect(lesson.reviewDue).toBe(true)
    })
  })

  // ── Lesson page loader ───────────────────────────────────────

  describe('lesson page loader', () => {
    it('opening a lesson creates no session', async () => {
      const result = await simulateLessonLoader('cs-fundamentals', TEST_SLUG)
      expect('error' in result).toBe(false)
      if ('error' in result) return
      expect(result.activeSession).toBeNull()
      const count = db.prepare('SELECT COUNT(*) as c FROM lesson_sessions').get() as { c: number }
      expect(count.c).toBe(0)
    })

    it('restores active session without mutation', async () => {
      const created = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(created.sessionId, 'q-1', 1)
      const countBefore = (db.prepare('SELECT COUNT(*) as c FROM lesson_sessions').get() as { c: number }).c

      const result = await simulateLessonLoader('cs-fundamentals', TEST_SLUG)
      if ('error' in result) throw new Error(result.error)
      expect(result.activeSession).not.toBeNull()
      expect(result.activeSession!.sessionId).toBe(created.sessionId)
      expect(result.activeSession!.answeredQuestionIds).toContain('q-1')

      const countAfter = (db.prepare('SELECT COUNT(*) as c FROM lesson_sessions').get() as { c: number }).c
      expect(countAfter).toBe(countBefore)
    })

    it('restores snapshots after source deletion', async () => {
      const created = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      fs.rmSync(path.join(dir, 'lessons', TEST_SLUG), { recursive: true, force: true })

      const result = await simulateLessonLoader('cs-fundamentals', TEST_SLUG)
      if ('error' in result) throw new Error(result.error)
      expect(result.activeSession).not.toBeNull()
      expect(result.activeSession!.sessionId).toBe(created.sessionId)
      expect(result.activeSession!.sections.length).toBe(2)
      expect(result.contentAvailable).toBe(false)
    })

    it('rejects invalid path/slug combinations', async () => {
      const result = await simulateLessonLoader('nonexistent-path', TEST_SLUG)
      expect('error' in result).toBe(true)

      const result2 = await simulateLessonLoader('cs-fundamentals', 'nonexistent-slug')
      expect('error' in result2).toBe(true)
    })

    it('serialized response does not expose unanswered grading fields', async () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      const result = await simulateLessonLoader('cs-fundamentals', TEST_SLUG)
      if ('error' in result) throw new Error(result.error)
      expect(result.activeSession).not.toBeNull()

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

      const result = await simulateLessonLoader('cs-fundamentals', TEST_SLUG)
      if ('error' in result) throw new Error(result.error)
      const sidebarSlugs = result.sidebarTopics.flatMap(t => t.lessons.map((l: any) => l.slug))
      expect(sidebarSlugs).toContain(TEST_SLUG)
      expect(sidebarSlugs).not.toContain('bad-lesson')
    })

    it('restores specific completed session by ID', async () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      submitAnswer(session.sessionId, 'q-2', 1)
      completeAssessment(session.sessionId, 4)

      const result = await simulateLessonLoader('cs-fundamentals', TEST_SLUG, session.sessionId)
      if ('error' in result) throw new Error(result.error)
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

      // Try to restore with wrong slug
      writeTestLesson(dir, 'other-lesson')
      const pathDir = path.join(dir, 'learn', 'cs-fundamentals')
      fs.writeFileSync(path.join(pathDir, 'pathinfo.json'), JSON.stringify({
        title: 'CS Fundamentals', description: 'Test path',
        'topic-order': ['Test Topic'],
        'lessons-of-topic': { 'Test Topic': [TEST_SLUG, 'other-lesson'] },
      }))

      const result = await simulateLessonLoader('cs-fundamentals', 'other-lesson', session.sessionId)
      if ('error' in result) throw new Error(result.error)
      // Session belongs to test-lesson, not other-lesson — should not restore
      expect(result.restoredCompletedSession).toBeNull()
    })

    it('discovers multiple active modes', async () => {
      // Complete initial
      const initial = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(initial.sessionId, 'q-1', 1)
      submitAnswer(initial.sessionId, 'q-2', 1)
      completeAssessment(initial.sessionId, 3)

      // Start voluntary (creates new session)
      const voluntary = startOrResumeSession(TEST_SLUG, 'voluntary') as SessionResponse
      expect(voluntary.sessionId).toBeTruthy()

      // Make review due and start review
      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      const review = startOrResumeSession(TEST_SLUG, 'review') as SessionResponse
      expect(review.sessionId).toBeTruthy()

      const result = await simulateLessonLoader('cs-fundamentals', TEST_SLUG)
      if ('error' in result) throw new Error(result.error)
      expect(result.activeModes).toContain('review')
      expect(result.activeModes).toContain('voluntary')
      // Default is first in priority: review
      expect(result.activeSession!.mode).toBe('review')
    })

    it('mode parameter selects specific active session', async () => {
      // Complete initial, start review and voluntary
      const initial = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(initial.sessionId, 'q-1', 1)
      submitAnswer(initial.sessionId, 'q-2', 1)
      completeAssessment(initial.sessionId, 3)

      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      startOrResumeSession(TEST_SLUG, 'review') as SessionResponse
      const voluntary = startOrResumeSession(TEST_SLUG, 'voluntary') as SessionResponse

      const result = await simulateLessonLoader('cs-fundamentals', TEST_SLUG, undefined, 'voluntary')
      if ('error' in result) throw new Error(result.error)
      expect(result.activeSession!.mode).toBe('voluntary')
      expect(result.activeSession!.sessionId).toBe(voluntary.sessionId)
    })
  })

  // ── Completion and scheduling ────────────────────────────────

  describe('completion', () => {
    it('requires all graded answers', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      const result = completeAssessment(session.sessionId, 3)
      expect(result.status).toBe('incomplete')
    })

    it('requires valid confidence', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      submitAnswer(session.sessionId, 'q-2', 1)
      const result = completeAssessment(session.sessionId, 0)
      expect(result.status).toBe('invalid_confidence')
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
      const scheduleBefore = getReviewSchedule('lesson', TEST_SLUG)

      const voluntary = startOrResumeSession(TEST_SLUG, 'voluntary') as SessionResponse
      submitAnswer(voluntary.sessionId, 'q-1', 1)
      submitAnswer(voluntary.sessionId, 'q-2', 1)
      completeAssessment(voluntary.sessionId, 3)
      const scheduleAfter = getReviewSchedule('lesson', TEST_SLUG)

      expect(scheduleAfter?.next_review).toBe(scheduleBefore?.next_review)
      expect(scheduleAfter?.interval_days).toBe(scheduleBefore?.interval_days)
    })
  })

  // ── Conflict and answer handling ─────────────────────────────

  describe('answer handling', () => {
    it('conflict on different answer', () => {
      const session = startOrResumeSession(TEST_SLUG, 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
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
