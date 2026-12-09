import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { SCHEMA_V1, SCHEMA_V3_NEW_TABLES, SCHEMA_V3_REVIEW_MIGRATION } from './schema'
import { _setDb, _resetDb } from './index'
import {
  getReviewSchedule,
  getAllReviewSchedules,
  getDueReviews,
  getUpcomingReviews,
  updateProblemReviewSchedule,
  ensureProblemReviewScheduled
} from './dao'
import type { ReviewType } from './dao'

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

describe('typed review identity — same slug different types', () => {
  let db: Database.Database
  beforeEach(() => { db = createTestDb(); _setDb(db) })
  afterEach(() => { db.close(); _resetDb() })

  it('problem and lesson with same slug coexist independently', () => {
    db.prepare(`
      INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('problem', 'two-sum', '2026-12-15', 6, 2.7, 3)
    `).run()
    db.prepare(`
      INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('lesson', 'two-sum', '2026-12-16', 1, 2.5, 0)
    `).run()

    const problem = getReviewSchedule('problem', 'two-sum')
    expect(problem!.interval_days).toBe(6)
    expect(problem!.type).toBe('problem')

    const lesson = getReviewSchedule('lesson', 'two-sum')
    expect(lesson!.interval_days).toBe(1)
    expect(lesson!.type).toBe('lesson')
  })

  it('updating problem review does not affect lesson review with same slug', () => {
    ensureProblemReviewScheduled('two-sum')
    db.prepare(`
      INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('lesson', 'two-sum', '2026-12-16', 1, 2.5, 0)
    `).run()

    updateProblemReviewSchedule('two-sum', 3)

    const problem = getReviewSchedule('problem', 'two-sum')
    expect(problem!.repetitions).toBe(1)

    const lesson = getReviewSchedule('lesson', 'two-sum')
    expect(lesson!.repetitions).toBe(0)
  })

  it('getDueReviews with type=problem excludes lessons', () => {
    db.prepare(`
      INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('problem', 'two-sum', '2020-01-01', 1, 2.5, 0)
    `).run()
    db.prepare(`
      INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('lesson', 'hash-maps', '2020-01-01', 1, 2.5, 0)
    `).run()

    const problemsOnly = getDueReviews('2026-12-31', 'problem')
    expect(problemsOnly).toHaveLength(1)
    expect(problemsOnly[0].slug).toBe('two-sum')
    expect(problemsOnly[0].type).toBe('problem')

    const lessonsOnly = getDueReviews('2026-12-31', 'lesson')
    expect(lessonsOnly).toHaveLength(1)
    expect(lessonsOnly[0].slug).toBe('hash-maps')

    const all = getDueReviews('2026-12-31')
    expect(all).toHaveLength(2)
  })

  it('getUpcomingReviews with type filter works', () => {
    db.prepare(`
      INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('problem', 'two-sum', '2099-01-01', 1, 2.5, 0)
    `).run()
    db.prepare(`
      INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('lesson', 'hash-maps', '2099-01-01', 1, 2.5, 0)
    `).run()

    expect(getUpcomingReviews(20, 'problem')).toHaveLength(1)
    expect(getUpcomingReviews(20, 'lesson')).toHaveLength(1)
    expect(getUpcomingReviews(20)).toHaveLength(2)
  })

  it('getAllReviewSchedules with type filter works', () => {
    ensureProblemReviewScheduled('two-sum')
    db.prepare(`
      INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('lesson', 'hash-maps', '2026-12-16', 1, 2.5, 0)
    `).run()

    expect(getAllReviewSchedules('problem')).toHaveLength(1)
    expect(getAllReviewSchedules('lesson')).toHaveLength(1)
    expect(getAllReviewSchedules()).toHaveLength(2)
  })

  it('CHECK constraint rejects invalid type values', () => {
    expect(() => {
      db.prepare(`
        INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions)
        VALUES ('invalid', 'test', '2026-12-16', 1, 2.5, 0)
      `).run()
    }).toThrow()
  })
})
