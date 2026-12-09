import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { SCHEMA_V1, SCHEMA_V3_NEW_TABLES, SCHEMA_V3_REVIEW_MIGRATION } from './schema'
import { _setDb, _resetDb, getDb } from './index'
import {
  getReviewSchedule,
  getAllReviewSchedules,
  getDueReviews,
  getUpcomingReviews,
  updateProblemReviewSchedule,
  ensureProblemReviewScheduled,
  recordSubmissionAndSolve
} from './dao'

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

describe('review_schedule DAO', () => {
  let db: Database.Database

  beforeEach(() => {
    db = createTestDb()
    _setDb(db)
  })

  afterEach(() => {
    db.close()
    _resetDb()
  })

  it('ensureProblemReviewScheduled creates initial schedule', () => {
    ensureProblemReviewScheduled('two-sum')
    const schedule = getReviewSchedule('problem', 'two-sum')
    expect(schedule).not.toBeNull()
    expect(schedule!.slug).toBe('two-sum')
    expect(schedule!.interval_days).toBe(1)
    expect(schedule!.ease_factor).toBe(2.5)
    expect(schedule!.repetitions).toBe(0)
    expect(schedule!.next_review).toBeTruthy()
  })

  it('ensureProblemReviewScheduled is idempotent', () => {
    ensureProblemReviewScheduled('two-sum')
    const first = getReviewSchedule('problem', 'two-sum')
    ensureProblemReviewScheduled('two-sum')
    const second = getReviewSchedule('problem', 'two-sum')
    expect(first!.next_review).toBe(second!.next_review)
  })

  it('updateProblemReviewSchedule with Again resets repetitions', () => {
    ensureProblemReviewScheduled('two-sum')
    updateProblemReviewSchedule('two-sum', 3) // Good
    const afterGood = getReviewSchedule('problem', 'two-sum')!
    expect(afterGood.repetitions).toBe(1)

    updateProblemReviewSchedule('two-sum', 1) // Again
    const afterAgain = getReviewSchedule('problem', 'two-sum')!
    expect(afterAgain.repetitions).toBe(0)
    expect(afterAgain.interval_days).toBe(1)
  })

  it('updateProblemReviewSchedule with Good increases interval', () => {
    ensureProblemReviewScheduled('two-sum')
    const r1 = updateProblemReviewSchedule('two-sum', 3)!
    expect(r1.interval_days).toBe(1)
    expect(r1.repetitions).toBe(1)

    const r2 = updateProblemReviewSchedule('two-sum', 3)!
    expect(r2.interval_days).toBe(6)
    expect(r2.repetitions).toBe(2)

    const r3 = updateProblemReviewSchedule('two-sum', 3)!
    expect(r3.interval_days).toBeGreaterThan(6)
    expect(r3.repetitions).toBe(3)
  })

  it('updateProblemReviewSchedule with Easy gives longer intervals', () => {
    ensureProblemReviewScheduled('two-sum')
    updateProblemReviewSchedule('two-sum', 3)
    updateProblemReviewSchedule('two-sum', 3)
    const afterGood = getReviewSchedule('problem', 'two-sum')!

    ensureProblemReviewScheduled('3sum')
    updateProblemReviewSchedule('3sum', 4)
    updateProblemReviewSchedule('3sum', 4)
    const afterEasy = updateProblemReviewSchedule('3sum', 4)!
    expect(afterEasy.interval_days).toBeGreaterThan(afterGood.interval_days)
  })

  it('updateProblemReviewSchedule with Hard gives shorter intervals', () => {
    ensureProblemReviewScheduled('two-sum')
    const r = updateProblemReviewSchedule('two-sum', 2)!
    expect(r.interval_days).toBe(1)
    expect(r.repetitions).toBe(1)
  })

  it('ease factor does not go below 1.3', () => {
    ensureProblemReviewScheduled('two-sum')
    // Multiple "Again" ratings should not lower ease below 1.3
    for (let i = 0; i < 10; i++) {
      updateProblemReviewSchedule('two-sum', 1)
    }
    const schedule = getReviewSchedule('problem', 'two-sum')!
    expect(schedule.ease_factor).toBeGreaterThanOrEqual(1.3)
  })

  it('interval is capped at 365 days', () => {
    ensureProblemReviewScheduled('two-sum')
    // Push interval very high with many Easy ratings
    for (let i = 0; i < 20; i++) {
      updateProblemReviewSchedule('two-sum', 4)
    }
    const schedule = getReviewSchedule('problem', 'two-sum')!
    expect(schedule.interval_days).toBeLessThanOrEqual(365)
  })

  it('getDueReviews returns problems due today or earlier', () => {
    db.prepare(`
      INSERT INTO review_schedule (slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('due-problem', '2020-01-01', 1, 2.5, 0)
    `).run()
    db.prepare(`
      INSERT INTO review_schedule (slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('future-problem', '2099-01-01', 1, 2.5, 0)
    `).run()

    const due = getDueReviews('2024-06-01')
    expect(due).toHaveLength(1)
    expect(due[0].slug).toBe('due-problem')
  })

  it('getUpcomingReviews returns future reviews', () => {
    db.prepare(`
      INSERT INTO review_schedule (slug, next_review, interval_days, ease_factor, repetitions)
      VALUES ('future-problem', '2099-01-01', 1, 2.5, 0)
    `).run()

    const upcoming = getUpcomingReviews()
    expect(upcoming).toHaveLength(1)
    expect(upcoming[0].slug).toBe('future-problem')
  })

  it('getAllReviewSchedules returns all scheduled problems', () => {
    ensureProblemReviewScheduled('two-sum')
    ensureProblemReviewScheduled('3sum')
    const all = getAllReviewSchedules()
    expect(all).toHaveLength(2)
  })

  it('handles scheduling without prior record', () => {
    const r = updateProblemReviewSchedule('new-problem', 3)!
    expect(r.slug).toBe('new-problem')
    expect(r.repetitions).toBe(1)
    expect(r.interval_days).toBe(1)
  })

  it('empty review queue returns empty array', () => {
    expect(getDueReviews()).toEqual([])
    expect(getUpcomingReviews()).toEqual([])
    expect(getAllReviewSchedules()).toEqual([])
  })

  it('accepted submission creates review schedule', () => {
    recordSubmissionAndSolve({
      slug: 'two-sum',
      language: 'python',
      code: 'def twoSum(): pass',
      is_run: false,
      verdict: 'accepted',
      submit_nonce: 'nonce-1'
    }, true)

    const schedule = getReviewSchedule('problem', 'two-sum')
    expect(schedule).not.toBeNull()
    expect(schedule!.slug).toBe('two-sum')
    expect(schedule!.interval_days).toBe(1)
    expect(schedule!.repetitions).toBe(0)
  })

  it('repeated accepted submissions do not reset review schedule', () => {
    recordSubmissionAndSolve({
      slug: 'two-sum',
      language: 'python',
      code: 'def twoSum(): pass',
      is_run: false,
      verdict: 'accepted',
      submit_nonce: 'nonce-a'
    }, true)

    // Advance the schedule
    updateProblemReviewSchedule('two-sum', 3) // Good
    const afterGood = getReviewSchedule('problem', 'two-sum')!
    expect(afterGood.repetitions).toBe(1)

    // Submit again (new nonce)
    recordSubmissionAndSolve({
      slug: 'two-sum',
      language: 'python',
      code: 'def twoSum(): pass',
      is_run: false,
      verdict: 'accepted',
      submit_nonce: 'nonce-b'
    }, true)

    // Schedule should not have been reset
    const afterSecond = getReviewSchedule('problem', 'two-sum')!
    expect(afterSecond.repetitions).toBe(1)
    expect(afterSecond.interval_days).toBe(afterGood.interval_days)
  })

  it('failed submission does not create review schedule', () => {
    recordSubmissionAndSolve({
      slug: 'three-sum',
      language: 'python',
      code: 'def threeSum(): pass',
      is_run: false,
      verdict: 'wrong_answer',
      submit_nonce: 'nonce-fail'
    }, false)

    expect(getReviewSchedule('problem', 'three-sum')).toBeNull()
  })

  it('idempotent: repeated rating with same ifUpdatedAt returns null', () => {
    ensureProblemReviewScheduled('two-sum')
    const before = getReviewSchedule('problem', 'two-sum')!

    const result1 = updateProblemReviewSchedule('two-sum', 3, before.updated_at)
    expect(result1).not.toBeNull()
    expect(result1!.repetitions).toBe(1)

    // Retry with the stale updated_at — should be rejected
    const result2 = updateProblemReviewSchedule('two-sum', 3, before.updated_at)
    expect(result2).toBeNull()

    // Schedule was not advanced twice
    const final = getReviewSchedule('problem', 'two-sum')!
    expect(final.repetitions).toBe(1)
  })

  it('idempotent: later review with fresh updated_at succeeds', () => {
    ensureProblemReviewScheduled('two-sum')
    const r0 = getReviewSchedule('problem', 'two-sum')!
    const r1 = updateProblemReviewSchedule('two-sum', 3, r0.updated_at)!

    // Genuine later review — passes because updated_at changed
    const r2 = updateProblemReviewSchedule('two-sum', 4, r1.updated_at)
    expect(r2).not.toBeNull()
    expect(r2!.repetitions).toBe(2)
  })

  it('idempotent: omitting ifUpdatedAt always updates (backward compat)', () => {
    ensureProblemReviewScheduled('two-sum')
    const r1 = updateProblemReviewSchedule('two-sum', 3)
    expect(r1).not.toBeNull()
    const r2 = updateProblemReviewSchedule('two-sum', 3)
    expect(r2).not.toBeNull()
    expect(r2!.repetitions).toBe(2)
  })
})
