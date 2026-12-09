/**
 * Data access layer for M5 learning persistence.
 * Thin wrappers over prepared statements — same pattern as dao.ts.
 */

import { getDb } from './index'
import crypto from 'node:crypto'

// ── Lesson Sessions ───────────────────────────────────────────

export type SessionMode = 'initial' | 'review' | 'voluntary'

export interface LessonSessionRow {
  id: string
  slug: string
  mode: SessionMode
  assessment_snapshot: string
  current_section: string | null
  completed: number
  final_accuracy: number | null
  final_confidence: number | null
  created_at: string
  updated_at: string
}

export function createSession(slug: string, mode: SessionMode, assessmentSnapshot: string): LessonSessionRow {
  const id = crypto.randomUUID()
  getDb().prepare(`
    INSERT INTO lesson_sessions (id, slug, mode, assessment_snapshot, completed, created_at, updated_at)
    VALUES (?, ?, ?, ?, 0, datetime('now'), datetime('now'))
  `).run(id, slug, mode, assessmentSnapshot)
  return getSession(id)!
}

export function getSession(id: string): LessonSessionRow | null {
  return (getDb().prepare(
    'SELECT * FROM lesson_sessions WHERE id = ?'
  ).get(id) as LessonSessionRow) ?? null
}

export function getActiveSession(slug: string, mode: SessionMode): LessonSessionRow | null {
  return (getDb().prepare(
    'SELECT * FROM lesson_sessions WHERE slug = ? AND mode = ? AND completed = 0'
  ).get(slug, mode) as LessonSessionRow) ?? null
}

export function updateSessionSection(id: string, sectionId: string): void {
  getDb().prepare(`
    UPDATE lesson_sessions SET current_section = ?, updated_at = datetime('now')
    WHERE id = ? AND completed = 0
  `).run(sectionId, id)
}

export function completeSession(id: string, accuracy: number, confidence: number): LessonSessionRow | null {
  const result = getDb().prepare(`
    UPDATE lesson_sessions
    SET completed = 1, final_accuracy = ?, final_confidence = ?, updated_at = datetime('now')
    WHERE id = ? AND completed = 0
  `).run(accuracy, confidence, id)
  if (result.changes === 0) return null
  return getSession(id)
}

export function deleteSession(id: string): boolean {
  const result = getDb().prepare('DELETE FROM lesson_sessions WHERE id = ? AND completed = 0').run(id)
  return result.changes > 0
}

// ── Lesson Answers ────────────────────────────────────────────

export interface LessonAnswerRow {
  id: number
  session_id: string
  slug: string
  question_id: string
  selected: number
  correct: number
  is_first: number
  created_at: string
}

export type RecordAnswerResult =
  | { status: 'recorded'; answer: LessonAnswerRow }
  | { status: 'idempotent'; answer: LessonAnswerRow }
  | { status: 'conflict' }
  | { status: 'session_completed' }
  | { status: 'session_not_found' }

export function recordAnswer(sessionId: string, questionId: string, selected: number, correct: boolean): RecordAnswerResult {
  const db = getDb()

  const session = db.prepare(
    'SELECT slug, completed FROM lesson_sessions WHERE id = ?'
  ).get(sessionId) as { slug: string; completed: number } | undefined
  if (!session) return { status: 'session_not_found' }
  if (session.completed === 1) return { status: 'session_completed' }

  const existing = db.prepare(
    'SELECT * FROM lesson_answers WHERE session_id = ? AND question_id = ? AND is_first = 1'
  ).get(sessionId, questionId) as LessonAnswerRow | undefined

  if (existing) {
    if (existing.selected === selected) return { status: 'idempotent', answer: existing }
    return { status: 'conflict' }
  }

  db.prepare(`
    INSERT INTO lesson_answers (session_id, slug, question_id, selected, correct, is_first, created_at)
    VALUES (?, ?, ?, ?, ?, 1, datetime('now'))
  `).run(sessionId, session.slug, questionId, selected, correct ? 1 : 0)

  const answer = db.prepare(
    'SELECT * FROM lesson_answers WHERE session_id = ? AND question_id = ? AND is_first = 1'
  ).get(sessionId, questionId) as LessonAnswerRow
  return { status: 'recorded', answer }
}

export function getSessionAnswers(sessionId: string): LessonAnswerRow[] {
  return getDb().prepare(
    'SELECT * FROM lesson_answers WHERE session_id = ? AND is_first = 1 ORDER BY created_at ASC'
  ).all(sessionId) as LessonAnswerRow[]
}

export function getFirstAnswerCount(sessionId: string): { total: number; correct: number } {
  const row = getDb().prepare(`
    SELECT COUNT(*) as total, SUM(correct) as correct
    FROM lesson_answers WHERE session_id = ? AND is_first = 1
  `).get(sessionId) as { total: number; correct: number }
  return { total: row.total, correct: row.correct ?? 0 }
}

// ── Lesson Progress ───────────────────────────────────────────

export interface LessonProgressRow {
  slug: string
  completed: number
  accuracy: number | null
  confidence: number | null
  questions_total: number | null
  questions_correct: number | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

export function getLessonProgress(slug: string): LessonProgressRow | null {
  return (getDb().prepare(
    'SELECT * FROM lesson_progress WHERE slug = ?'
  ).get(slug) as LessonProgressRow) ?? null
}

export function getAllLessonProgress(): LessonProgressRow[] {
  return getDb().prepare(
    'SELECT * FROM lesson_progress ORDER BY updated_at DESC'
  ).all() as LessonProgressRow[]
}

export function upsertLessonProgress(params: {
  slug: string
  accuracy: number
  confidence: number
  questionsTotal: number
  questionsCorrect: number
}): void {
  getDb().prepare(`
    INSERT INTO lesson_progress (slug, completed, accuracy, confidence, questions_total, questions_correct, completed_at, updated_at)
    VALUES (?, 1, ?, ?, ?, ?, datetime('now'), datetime('now'))
    ON CONFLICT(slug) DO UPDATE SET
      completed = 1,
      accuracy = excluded.accuracy,
      confidence = excluded.confidence,
      questions_total = excluded.questions_total,
      questions_correct = excluded.questions_correct,
      completed_at = excluded.completed_at,
      updated_at = excluded.updated_at
  `).run(params.slug, params.accuracy, params.confidence, params.questionsTotal, params.questionsCorrect)
}

// ── Exercise Progress ─────────────────────────────────────────

export interface ExerciseProgressRow {
  slug: string
  solved: number
  solved_at: string | null
  created_at: string
  updated_at: string
}

export function getExerciseProgress(slug: string): ExerciseProgressRow | null {
  return (getDb().prepare(
    'SELECT * FROM exercise_progress WHERE slug = ?'
  ).get(slug) as ExerciseProgressRow) ?? null
}

export function getAllExerciseProgress(): ExerciseProgressRow[] {
  return getDb().prepare(
    'SELECT * FROM exercise_progress ORDER BY updated_at DESC'
  ).all() as ExerciseProgressRow[]
}

export function setExerciseSolved(slug: string, solved: boolean): void {
  getDb().prepare(`
    INSERT INTO exercise_progress (slug, solved, solved_at, updated_at)
    VALUES (?, ?, ${solved ? "datetime('now')" : 'NULL'}, datetime('now'))
    ON CONFLICT(slug) DO UPDATE SET
      solved = excluded.solved,
      solved_at = excluded.solved_at,
      updated_at = excluded.updated_at
  `).run(slug, solved ? 1 : 0)
}
