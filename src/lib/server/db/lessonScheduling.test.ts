import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { SCHEMA_V1, SCHEMA_V3_NEW_TABLES, SCHEMA_V3_REVIEW_MIGRATION } from './schema'
import { _setDb, _resetDb } from './index'
import {
  mapAccuracyToQuality,
  initializeAndScheduleLessonReview,
  updateLessonReviewSchedule,
} from './lessonScheduling'
import { getReviewSchedule, ensureProblemReviewScheduled, updateProblemReviewSchedule } from './dao'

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

describe('mapAccuracyToQuality', () => {
  it('100% → 5', () => expect(mapAccuracyToQuality(1.0)).toBe(5))
  it('99.9% → 4', () => expect(mapAccuracyToQuality(0.999)).toBe(4))
  it('80% → 4 (boundary)', () => expect(mapAccuracyToQuality(0.8)).toBe(4))
  it('79.9% → 3', () => expect(mapAccuracyToQuality(0.799)).toBe(3))
  it('60% → 3 (boundary)', () => expect(mapAccuracyToQuality(0.6)).toBe(3))
  it('59.9% → 2', () => expect(mapAccuracyToQuality(0.599)).toBe(2))
  it('40% → 2 (boundary)', () => expect(mapAccuracyToQuality(0.4)).toBe(2))
  it('39.9% → 1', () => expect(mapAccuracyToQuality(0.399)).toBe(1))
  it('20% → 1 (boundary)', () => expect(mapAccuracyToQuality(0.2)).toBe(1))
  it('19.9% → 0', () => expect(mapAccuracyToQuality(0.199)).toBe(0))
  it('0% → 0', () => expect(mapAccuracyToQuality(0.0)).toBe(0))
  it('rejects NaN', () => expect(() => mapAccuracyToQuality(NaN)).toThrow())
  it('rejects Infinity', () => expect(() => mapAccuracyToQuality(Infinity)).toThrow())
  it('rejects negative', () => expect(() => mapAccuracyToQuality(-0.1)).toThrow())
  it('rejects > 1', () => expect(() => mapAccuracyToQuality(1.01)).toThrow())
  it('fractional 6/7 → 4', () => expect(mapAccuracyToQuality(6 / 7)).toBe(4))
  it('fractional 1/3 → 1', () => expect(mapAccuracyToQuality(1 / 3)).toBe(1))
  it('confidence does not affect mapping (pure function)', () => {
    expect(mapAccuracyToQuality(0.8)).toBe(mapAccuracyToQuality(0.8))
  })
})

describe('initializeAndScheduleLessonReview', () => {
  let db: Database.Database
  beforeEach(() => { db = createTestDb(); _setDb(db) })
  afterEach(() => { db.close(); _resetDb() })

  it('perfect score: EF=2.6, interval=1, reps=1', () => {
    const r = initializeAndScheduleLessonReview('test', 1.0, new Date('2026-12-10'))
    expect(r.type).toBe('lesson')
    expect(r.ease_factor).toBe(2.6)
    expect(r.interval_days).toBe(1)
    expect(r.repetitions).toBe(1)
    expect(r.next_review).toBe('2026-12-11')
  })

  it('total failure: EF=1.7, interval=1, reps=0', () => {
    // q=0: EF = 2.5 + (0.1 - 5*(0.08+5*0.02)) = 2.5 + (0.1 - 0.9) = 1.7
    const r = initializeAndScheduleLessonReview('test', 0.0, new Date('2026-12-10'))
    expect(r.ease_factor).toBe(1.7)
    expect(r.interval_days).toBe(1)
    expect(r.repetitions).toBe(0)
  })

  it('low score (33%): q=1, EF=1.96, reps=0', () => {
    // q=1: EF = 2.5 + (0.1 - 4*(0.08+4*0.02)) = 2.5 + (0.1 - 0.64) = 1.96
    const r = initializeAndScheduleLessonReview('test', 1 / 3, new Date('2026-12-10'))
    expect(r.ease_factor).toBe(1.96)
    expect(r.repetitions).toBe(0)
  })

  it('medium score (60%): q=3, EF=2.36, reps=1', () => {
    const r = initializeAndScheduleLessonReview('test', 0.6, new Date('2026-12-10'))
    expect(r.ease_factor).toBe(2.36)
    expect(r.repetitions).toBe(1)
    expect(r.interval_days).toBe(1)
  })
})

describe('updateLessonReviewSchedule', () => {
  let db: Database.Database
  beforeEach(() => { db = createTestDb(); _setDb(db) })
  afterEach(() => { db.close(); _resetDb() })

  it('worked example 1: 100%→100%→80% → intervals 1,6,16', () => {
    const ref = new Date('2026-12-10')
    initializeAndScheduleLessonReview('test', 1.0, ref)

    const r2 = updateLessonReviewSchedule('test', 1.0, ref)!
    expect(r2.interval_days).toBe(6)
    expect(r2.repetitions).toBe(2)
    expect(r2.ease_factor).toBe(2.7)

    const r3 = updateLessonReviewSchedule('test', 0.8, ref)!
    expect(r3.interval_days).toBe(16)
    expect(r3.repetitions).toBe(3)
    expect(r3.ease_factor).toBe(2.7)
  })

  it('worked example 2: 33%→100%→100% shows ease recovery', () => {
    const ref = new Date('2026-12-10')
    initializeAndScheduleLessonReview('test', 1 / 3, ref)

    const r2 = updateLessonReviewSchedule('test', 1.0, ref)!
    expect(r2.ease_factor).toBe(2.06)
    expect(r2.interval_days).toBe(1)
    expect(r2.repetitions).toBe(1)

    const r3 = updateLessonReviewSchedule('test', 1.0, ref)!
    expect(r3.ease_factor).toBe(2.16)
    expect(r3.interval_days).toBe(6)
    expect(r3.repetitions).toBe(2)
  })

  it('worked example 3: total failure → EF=1.7, reps=0', () => {
    // q=0: EF = 2.5 + (0.1 - 5*0.18) = 2.5 - 0.8 = 1.7
    const ref = new Date('2026-12-10')
    initializeAndScheduleLessonReview('test', 0.0, ref)
    expect(getReviewSchedule('lesson', 'test')!.ease_factor).toBe(1.7)
    expect(getReviewSchedule('lesson', 'test')!.repetitions).toBe(0)
  })

  it('ease factor never drops below 1.3', () => {
    initializeAndScheduleLessonReview('test', 0.0, new Date('2026-12-10'))
    for (let i = 0; i < 10; i++) {
      updateLessonReviewSchedule('test', 0.0, new Date('2026-12-10'))
    }
    expect(getReviewSchedule('lesson', 'test')!.ease_factor).toBeGreaterThanOrEqual(1.3)
  })

  it('interval capped at 365 days', () => {
    initializeAndScheduleLessonReview('test', 1.0, new Date('2026-12-10'))
    for (let i = 0; i < 30; i++) {
      updateLessonReviewSchedule('test', 1.0, new Date('2026-12-10'))
    }
    expect(getReviewSchedule('lesson', 'test')!.interval_days).toBeLessThanOrEqual(365)
  })

  it('poor performance resets repetitions', () => {
    const ref = new Date('2026-12-10')
    initializeAndScheduleLessonReview('test', 1.0, ref)
    updateLessonReviewSchedule('test', 1.0, ref)
    const after = updateLessonReviewSchedule('test', 0.1, ref)!
    expect(after.repetitions).toBe(0)
    expect(after.interval_days).toBe(1)
  })

  it('returns null for lesson without schedule', () => {
    expect(updateLessonReviewSchedule('nonexistent', 1.0)).toBeNull()
  })
})

describe('existing coding problem regression', () => {
  let db: Database.Database
  beforeEach(() => { db = createTestDb(); _setDb(db) })
  afterEach(() => { db.close(); _resetDb() })

  it('problem scheduling unchanged', () => {
    ensureProblemReviewScheduled('two-sum')
    const r = updateProblemReviewSchedule('two-sum', 3)!
    expect(r.interval_days).toBe(1)
    expect(r.repetitions).toBe(1)
  })

  it('problem and lesson with same slug have independent schedules', () => {
    ensureProblemReviewScheduled('hash-maps')
    initializeAndScheduleLessonReview('hash-maps', 1.0, new Date('2026-12-10'))

    const problem = getReviewSchedule('problem', 'hash-maps')!
    const lesson = getReviewSchedule('lesson', 'hash-maps')!

    expect(problem.type).toBe('problem')
    expect(lesson.type).toBe('lesson')
    expect(lesson.ease_factor).toBe(2.6)
    expect(problem.ease_factor).toBe(2.5)
  })

  it('updating lesson schedule does not touch problem schedule', () => {
    ensureProblemReviewScheduled('shared')
    initializeAndScheduleLessonReview('shared', 1.0, new Date('2026-12-10'))

    const problemBefore = getReviewSchedule('problem', 'shared')!
    updateLessonReviewSchedule('shared', 0.5, new Date('2026-12-10'))
    const problemAfter = getReviewSchedule('problem', 'shared')!

    expect(problemAfter.ease_factor).toBe(problemBefore.ease_factor)
    expect(problemAfter.repetitions).toBe(problemBefore.repetitions)
    expect(problemAfter.interval_days).toBe(problemBefore.interval_days)
  })
})

describe('UTC date consistency', () => {
  let db: Database.Database
  beforeEach(() => { db = createTestDb(); _setDb(db) })
  afterEach(() => { db.close(); _resetDb() })

  it('month boundary: Jan 31 + 6 days = Feb 6', () => {
    initializeAndScheduleLessonReview('test', 1.0, new Date('2027-01-31T23:59:00Z'))
    const r1 = updateLessonReviewSchedule('test', 1.0, new Date('2027-01-31T23:59:00Z'))!
    expect(r1.next_review).toBe('2027-02-06')
  })

  it('year boundary: Dec 30 + 6 days = Jan 5', () => {
    initializeAndScheduleLessonReview('test', 1.0, new Date('2026-12-30T23:59:00Z'))
    const r1 = updateLessonReviewSchedule('test', 1.0, new Date('2026-12-30T23:59:00Z'))!
    expect(r1.next_review).toBe('2027-01-05')
  })

  it('DST spring forward: March 9 + 1 day = March 10', () => {
    const r = initializeAndScheduleLessonReview('test', 1.0, new Date('2027-03-09T07:00:00Z'))
    expect(r.next_review).toBe('2027-03-10')
  })

  it('DST fall back: Nov 1 + 1 day = Nov 2', () => {
    const r = initializeAndScheduleLessonReview('test', 1.0, new Date('2026-11-01T06:00:00Z'))
    expect(r.next_review).toBe('2026-11-02')
  })

  it('leap year: Feb 28 2028 + 1 day = Feb 29', () => {
    const r = initializeAndScheduleLessonReview('test', 1.0, new Date('2028-02-28T12:00:00Z'))
    expect(r.next_review).toBe('2028-02-29')
  })
})
