import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { SCHEMA_V1, SCHEMA_V3_NEW_TABLES, SCHEMA_V3_REVIEW_MIGRATION } from '$lib/server/db/schema'
import { _setDb, _resetDb, getDb } from '$lib/server/db/index'
import {
  startOrResumeSession,
  submitAnswer,
  completeAssessment,
  type SessionResponse,
} from '$lib/server/assessmentEngine'
import { getAllLessonProgress } from '$lib/server/db/lessonDao'
import { getDueReviews, getAllReviewSchedules } from '$lib/server/db/dao'
import { listAvailableLessons } from '$lib/server/lessonContent'
import { __resetEnsureMemoForTests } from '$lib/server/contentPaths'

import { load as reviewsLoad } from '../../routes/reviews/+page.server'
import { load as lessonLoad } from '../../routes/learn/[pathId]/[slug]/+page.server'

const reviewLoad = reviewsLoad as unknown as (event: any) => Promise<any>
const lessonPageLoad = lessonLoad as unknown as (event: any) => Promise<any>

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

function tmpDir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'devprep-platform-')) }
function cleanup(dir: string) { fs.rmSync(dir, { recursive: true, force: true }) }

const TEST_SLUG = 'test-lesson'

function writeTestLesson(dir: string, slug = TEST_SLUG) {
  const lessonDir = path.join(dir, 'lessons', slug)
  fs.mkdirSync(lessonDir, { recursive: true })
  fs.writeFileSync(path.join(lessonDir, 'lesson.json'), JSON.stringify({
    schemaVersion: 1, id: slug, title: 'Test Lesson', difficulty: 'beginner',
    domain: 'cs-fundamentals', topic: 'Test Topic',
    tags: ['hash-map', 'array'],
    sections: [{ id: 's-intro', title: 'Introduction' }],
    questions: [
      { id: 'q-1', sectionId: 's-intro', type: 'mcq', stem: 'Q?', options: ['A', 'B', 'C', 'D'], correctIndex: 1, explanation: 'B.' },
    ],
    activeRecall: [
      { id: 'ar-1', sectionId: 's-intro', prompt: 'Explain', referenceAnswer: 'Answer' },
    ],
    relatedProblems: ['two-sum'],
    relatedLessons: [], exerciseSlugs: [],
    references: ['Test ref'],
  }))
  fs.writeFileSync(path.join(lessonDir, 'content.md'), '## Introduction\nHello.\n')
}

function writeTestInfra(dir: string) {
  fs.writeFileSync(path.join(dir, 'tags.json'), JSON.stringify(['hash-map', 'set', 'array']))
  const pathDir = path.join(dir, 'learn', 'cs-fundamentals')
  fs.mkdirSync(pathDir, { recursive: true })
  fs.writeFileSync(path.join(pathDir, 'pathinfo.json'), JSON.stringify({
    title: 'CS Fundamentals', description: 'Test path',
    'topic-order': ['Test Topic'],
    'lessons-of-topic': { 'Test Topic': [TEST_SLUG] },
  }))
  fs.mkdirSync(path.join(dir, 'courses'), { recursive: true })
  fs.mkdirSync(path.join(dir, 'problems'), { recursive: true })
}

function completeTestLesson(slug = TEST_SLUG) {
  const session = startOrResumeSession(slug, 'initial') as SessionResponse
  submitAnswer(session.sessionId, 'q-1', 1)
  completeAssessment(session.sessionId, 3)
  return session
}

describe('platform integration (M5.1.6)', () => {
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
    __resetEnsureMemoForTests()
    if (origEnv !== undefined) process.env.COJUDGE_CONTENT_DIR = origEnv
    else delete process.env.COJUDGE_CONTENT_DIR
    cleanup(dir)
  })

  describe('homepage progress counts', () => {
    it('counts completed lessons against available set', async () => {
      completeTestLesson()
      const discovery = await listAvailableLessons()
      expect(discovery.available).toContain(TEST_SLUG)
      const availableSet = new Set(discovery.available)
      const progress = getAllLessonProgress()
      const completed = progress.filter(p => p.completed === 1 && availableSet.has(p.slug)).length
      expect(completed).toBe(1)
    })

    it('excludes unavailable historical lessons from completed count', async () => {
      completeTestLesson()
      fs.rmSync(path.join(dir, 'lessons', TEST_SLUG), { recursive: true, force: true })
      const discovery = await listAvailableLessons()
      const availableSet = new Set(discovery.available)
      const progress = getAllLessonProgress()
      const completed = progress.filter(p => p.completed === 1 && availableSet.has(p.slug)).length
      expect(completed).toBe(0)
      expect(progress.some(p => p.slug === TEST_SLUG && p.completed === 1)).toBe(true)
    })

    it('combined badge counts both problem and lesson due reviews', () => {
      completeTestLesson()
      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      db.prepare("INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions) VALUES ('problem', 'some-problem', '2020-01-01', 1, 2.5, 0)").run()
      const dueLessons = getDueReviews(undefined, 'lesson').length
      const dueProblems = getDueReviews(undefined, 'problem').length
      expect(dueLessons + dueProblems).toBe(2)
    })
  })

  describe('review filtering', () => {
    it('mixed problem and lesson review counts', async () => {
      completeTestLesson()
      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      db.prepare("INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions) VALUES ('problem', 'two-sum', '2020-01-01', 1, 2.5, 0)").run()

      const result = await reviewLoad({ url: new URL('http://localhost/reviews') })
      expect(result.counts.problemDue).toBe(1)
      expect(result.counts.lessonDue).toBe(1)
      expect(result.due.length).toBe(2)
    })

    it('type filter returns only matching reviews', async () => {
      completeTestLesson()
      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      db.prepare("INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions) VALUES ('problem', 'two-sum', '2020-01-01', 1, 2.5, 0)").run()

      const lessonOnly = await reviewLoad({ url: new URL('http://localhost/reviews?type=lesson') })
      expect(lessonOnly.due.every((r: any) => r.reviewType === 'lesson')).toBe(true)

      const problemOnly = await reviewLoad({ url: new URL('http://localhost/reviews?type=problem') })
      expect(problemOnly.due.every((r: any) => r.reviewType === 'problem')).toBe(true)
    })

    it('normalizes unsupported type to all', async () => {
      const result = await reviewLoad({ url: new URL('http://localhost/reviews?type=invalid') })
      expect(result.typeFilter).toBe('all')
    })

    it('identical slugs across problem and lesson are distinct', async () => {
      writeTestLesson(dir, 'overlap-slug')
      const pathDir = path.join(dir, 'learn', 'cs-fundamentals')
      fs.writeFileSync(path.join(pathDir, 'pathinfo.json'), JSON.stringify({
        title: 'CS Fundamentals', description: 'Test path',
        'topic-order': ['Test Topic'],
        'lessons-of-topic': { 'Test Topic': [TEST_SLUG, 'overlap-slug'] },
      }))

      const session = startOrResumeSession('overlap-slug', 'initial') as SessionResponse
      submitAnswer(session.sessionId, 'q-1', 1)
      completeAssessment(session.sessionId, 3)
      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run('overlap-slug')
      db.prepare("INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions) VALUES ('problem', 'overlap-slug', '2020-01-01', 1, 2.5, 0)").run()

      const result = await reviewLoad({ url: new URL('http://localhost/reviews') })
      const matches = result.due.filter((r: any) => r.slug === 'overlap-slug')
      expect(matches.length).toBe(2)
      expect(matches.map((r: any) => r.reviewType).sort()).toEqual(['lesson', 'problem'])
    })

    it('unavailable lesson reviews show availability flag', async () => {
      completeTestLesson()
      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)
      fs.rmSync(path.join(dir, 'lessons', TEST_SLUG), { recursive: true, force: true })

      const result = await reviewLoad({ url: new URL('http://localhost/reviews') })
      const lessonReview = result.due.find((r: any) => r.slug === TEST_SLUG && r.reviewType === 'lesson')
      expect(lessonReview).toBeTruthy()
      expect(lessonReview.available).toBe(false)
    })
  })

  describe('review navigation with existing voluntary session', () => {
    it('review can start alongside voluntary session', async () => {
      completeTestLesson()
      startOrResumeSession(TEST_SLUG, 'voluntary')
      db.prepare("UPDATE review_schedule SET next_review = '2020-01-01' WHERE type = 'lesson' AND slug = ?").run(TEST_SLUG)

      const result = await lessonPageLoad({
        params: { pathId: 'cs-fundamentals', slug: TEST_SLUG },
        url: new URL('http://localhost/learn/cs-fundamentals/' + TEST_SLUG),
      })
      expect(result.activeModes).toContain('voluntary')
      expect(result.canStartReview).toBe(true)
    })
  })

  describe('cross-links', () => {
    it('explicit relatedProblems are returned', async () => {
      const result = await lessonPageLoad({
        params: { pathId: 'cs-fundamentals', slug: TEST_SLUG },
        url: new URL('http://localhost/learn/cs-fundamentals/' + TEST_SLUG),
      })
      expect(result.relatedProblems).toContain('two-sum')
    })

    it('automatic tag suggestions exclude explicit links', async () => {
      const result = await lessonPageLoad({
        params: { pathId: 'cs-fundamentals', slug: TEST_SLUG },
        url: new URL('http://localhost/learn/cs-fundamentals/' + TEST_SLUG),
      })
      const suggestedSlugs = result.suggestedProblems.map((p: any) => p.slug)
      expect(suggestedSlugs).not.toContain('two-sum')
    })
  })
})
