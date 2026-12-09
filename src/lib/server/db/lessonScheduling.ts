/**
 * Lesson-specific SM-2 scheduling adapter.
 * Maps objective first-attempt accuracy to SM-2 quality and computes intervals.
 * Separate from the coding problem scheduler in dao.ts.
 */

import { getDb } from './index'
import { getReviewSchedule, type ReviewScheduleRow } from './dao'

export function mapAccuracyToQuality(accuracy: number): number {
  if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 1) {
    throw new Error(`Invalid accuracy: ${accuracy}. Must be finite number in [0, 1].`)
  }
  if (accuracy === 1.0) return 5
  if (accuracy >= 0.8) return 4
  if (accuracy >= 0.6) return 3
  if (accuracy >= 0.4) return 2
  if (accuracy >= 0.2) return 1
  return 0
}

function computeEF(prevEF: number, q: number): number {
  return Math.max(1.3, prevEF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))
}

function roundEF(ef: number): number {
  return Math.round(ef * 100) / 100
}

function addDaysUTC(date: Date, days: number): string {
  const ms = date.getTime() + days * 86400000
  return new Date(ms).toISOString().slice(0, 10)
}

export function initializeAndScheduleLessonReview(slug: string, accuracy: number, referenceDate?: Date): ReviewScheduleRow {
  const q = mapAccuracyToQuality(accuracy)
  const ef = computeEF(2.5, q)
  const interval = 1
  const reps = q < 3 ? 0 : 1

  const now = referenceDate ?? new Date()
  const nextReviewStr = addDaysUTC(now, interval)

  getDb().prepare(`
    INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions, updated_at)
    VALUES ('lesson', ?, ?, ?, ?, ?, ?)
    ON CONFLICT(type, slug) DO UPDATE SET
      next_review = excluded.next_review,
      interval_days = excluded.interval_days,
      ease_factor = excluded.ease_factor,
      repetitions = excluded.repetitions,
      updated_at = excluded.updated_at
  `).run(slug, nextReviewStr, interval, roundEF(ef), reps, now.toISOString())

  return getReviewSchedule('lesson', slug)!
}

export function updateLessonReviewSchedule(slug: string, accuracy: number, referenceDate?: Date): ReviewScheduleRow | null {
  const existing = getReviewSchedule('lesson', slug)
  if (!existing) return null

  const q = mapAccuracyToQuality(accuracy)
  const ef = computeEF(existing.ease_factor, q)

  let interval: number
  let reps: number
  if (q < 3) {
    interval = 1
    reps = 0
  } else if (existing.repetitions === 0) {
    interval = 1
    reps = 1
  } else if (existing.repetitions === 1) {
    interval = 6
    reps = 2
  } else {
    interval = Math.round(existing.interval_days * ef)
    reps = existing.repetitions + 1
  }
  interval = Math.min(interval, 365)

  const now = referenceDate ?? new Date()
  const nextReviewStr = addDaysUTC(now, interval)

  getDb().prepare(`
    UPDATE review_schedule
    SET next_review = ?, interval_days = ?, ease_factor = ?, repetitions = ?, updated_at = ?
    WHERE type = 'lesson' AND slug = ?
  `).run(nextReviewStr, interval, roundEF(ef), reps, now.toISOString(), slug)

  return getReviewSchedule('lesson', slug)!
}
