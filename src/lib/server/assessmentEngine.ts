/**
 * Assessment engine — session lifecycle for lesson learning.
 * Stateless functions operating on the lesson DAO and content loader.
 */

import { getDb } from './db/index'
import {
  createSession as daoCreateSession,
  getSession,
  getActiveSession,
  updateSessionSection,
  completeSession as daoCompleteSession,
  deleteSession,
  recordAnswer,
  getSessionAnswers,
  getLessonProgress,
  upsertLessonProgress,
  type SessionMode,
  type LessonSessionRow,
} from './db/lessonDao'
import { getReviewSchedule } from './db/dao'
import { initializeAndScheduleLessonReview, updateLessonReviewSchedule } from './db/lessonScheduling'
import { loadLessonSync, type LessonData } from './lessonContent'
import { validateLesson } from './lessonValidation'
import { splitMarkdownSections } from '../utils/markdown'

// ── Types ─────────────────────────────────────────────────────

export interface SnapshotQuestion {
  id: string; type: string; sectionId: string
  stem: string; options: string[]; correctIndex: number; explanation: string
}

export interface SnapshotActiveRecall {
  id: string; sectionId: string; prompt: string; referenceAnswer: string
}

export interface SnapshotSection {
  id: string; title: string; markdown: string
  questions: SnapshotQuestion[]
  activeRecall: SnapshotActiveRecall[]
}

export interface AssessmentSnapshot {
  gradedQuestionCount: number
  sections: SnapshotSection[]
}

export interface PublicQuestion {
  id: string; type: string; stem: string; options: string[]
  answered?: boolean; selected?: number; correct?: boolean; correctIndex?: number; explanation?: string
}

export interface PublicSection {
  id: string; title: string; markdown: string
  questions: PublicQuestion[]
  activeRecall: SnapshotActiveRecall[]
}

export interface SessionResponse {
  sessionId: string; mode: SessionMode; slug: string
  completed: boolean
  currentSection: string | null; answeredQuestionIds: string[]
  sections: PublicSection[]
  accuracy?: number; confidence?: number
}

export interface AnswerResult {
  status: 'recorded' | 'idempotent' | 'conflict' | 'invalid_question' | 'invalid_selected' | 'session_completed' | 'session_not_found'
  correct?: boolean; correctIndex?: number; explanation?: string
}

export interface CompletionResult {
  status: 'completed' | 'already_completed' | 'incomplete' | 'invalid_confidence' | 'session_not_found'
  accuracy?: number; confidence?: number
}

// ── Snapshot Builder ──────────────────────────────────────────

function buildSnapshot(lesson: LessonData): AssessmentSnapshot {
  const mdSections = splitMarkdownSections(lesson.contentMd, lesson.sections)
  const sections: SnapshotSection[] = lesson.sections.map((sec, i) => ({
    id: sec.id,
    title: sec.title,
    markdown: mdSections[i]?.markdown ?? '',
    questions: lesson.questions
      .filter(q => q.sectionId === sec.id)
      .map(q => ({ id: q.id, type: q.type, sectionId: q.sectionId, stem: q.stem, options: [...q.options], correctIndex: q.correctIndex, explanation: q.explanation })),
    activeRecall: lesson.activeRecall
      .filter(ar => ar.sectionId === sec.id)
      .map(ar => ({ id: ar.id, sectionId: ar.sectionId, prompt: ar.prompt, referenceAnswer: ar.referenceAnswer })),
  }))
  return { gradedQuestionCount: lesson.questions.length, sections }
}

function parseSnapshot(raw: string): AssessmentSnapshot {
  return JSON.parse(raw) as AssessmentSnapshot
}

function allSnapshotQuestions(snap: AssessmentSnapshot): SnapshotQuestion[] {
  return snap.sections.flatMap(s => s.questions)
}

// ── Public Response Builder ───────────────────────────────────

export function buildSessionResponse(row: LessonSessionRow, snap: AssessmentSnapshot): SessionResponse {
  const answers = getSessionAnswers(row.id)
  const answerMap = new Map(answers.map(a => [a.question_id, a]))
  const answeredIds = [...answerMap.keys()]

  return {
    sessionId: row.id,
    mode: row.mode,
    slug: row.slug,
    completed: row.completed === 1,
    currentSection: row.current_section,
    answeredQuestionIds: answeredIds,
    accuracy: row.completed === 1 ? (row.final_accuracy ?? undefined) : undefined,
    confidence: row.completed === 1 ? (row.final_confidence ?? undefined) : undefined,
    sections: snap.sections.map(sec => ({
      id: sec.id,
      title: sec.title,
      markdown: sec.markdown,
      questions: sec.questions.map(q => {
        const ans = answerMap.get(q.id)
        const pub: PublicQuestion = { id: q.id, type: q.type, stem: q.stem, options: q.options }
        if (ans) {
          pub.answered = true
          pub.selected = ans.selected
          pub.correct = ans.correct === 1
          pub.correctIndex = q.correctIndex
          pub.explanation = q.explanation
        }
        return pub
      }),
      activeRecall: sec.activeRecall,
    })),
  }
}

// ── Session Lifecycle ─────────────────────────────────────────

const VALID_MODES = new Set<string>(['initial', 'review', 'voluntary'])

export function startOrResumeSession(slug: string, mode: SessionMode): SessionResponse | { error: string; code: number } {
  if (!VALID_MODES.has(mode)) return { error: 'Invalid mode', code: 400 }

  // Resume existing active session (no revalidation — snapshot is immutable)
  const active = getActiveSession(slug, mode)
  if (active) {
    const snap = parseSnapshot(active.assessment_snapshot)
    return buildSessionResponse(active, snap)
  }

  // Mode eligibility
  const progress = getLessonProgress(slug)
  if (mode === 'initial') {
    if (progress && progress.completed === 1) {
      return { error: 'Lesson already completed — use review or voluntary mode', code: 409 }
    }
  } else if (mode === 'review') {
    if (!progress || progress.completed !== 1) {
      return { error: 'Review requires completed lesson', code: 409 }
    }
    const schedule = getReviewSchedule('lesson', slug)
    if (!schedule || !schedule.next_review) {
      return { error: 'No review scheduled for this lesson', code: 409 }
    }
    const today = new Date().toISOString().slice(0, 10)
    if (schedule.next_review > today) {
      return { error: 'Review is not yet due', code: 409 }
    }
  } else if (mode === 'voluntary') {
    if (!progress || progress.completed !== 1) {
      return { error: 'Voluntary practice requires a completed lesson', code: 409 }
    }
  }

  // Load and validate lesson content
  const lesson = loadLessonSync(slug)
  if ('error' in lesson) {
    return { error: `Failed to load lesson: ${lesson.error}`, code: 404 }
  }

  const validation = validateLesson(slug)
  if (validation.errors.length > 0) {
    return { error: `Lesson content validation failed: ${validation.errors[0]}`, code: 400 }
  }

  // Build and store snapshot
  const snap = buildSnapshot(lesson)
  const row = daoCreateSession(slug, mode, JSON.stringify(snap))
  return buildSessionResponse(row, snap)
}

export function submitAnswer(sessionId: string, questionId: string, selected: number): AnswerResult {
  const session = getSession(sessionId)
  if (!session) return { status: 'session_not_found' }
  if (session.completed === 1) return { status: 'session_completed' }

  const snap = parseSnapshot(session.assessment_snapshot)
  const question = allSnapshotQuestions(snap).find(q => q.id === questionId)
  if (!question) return { status: 'invalid_question' }
  if (!Number.isInteger(selected) || selected < 0 || selected >= question.options.length) {
    return { status: 'invalid_selected' }
  }

  const correct = selected === question.correctIndex
  const result = recordAnswer(sessionId, questionId, selected, correct)

  if (result.status === 'recorded' || result.status === 'idempotent') {
    return {
      status: result.status,
      correct: result.answer.correct === 1,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
    }
  }
  if (result.status === 'conflict') return { status: 'conflict' }
  if (result.status === 'session_completed') return { status: 'session_completed' }
  return { status: 'session_not_found' }
}

export function navigateSection(sessionId: string, sectionId: string): { ok: boolean; error?: string } {
  const session = getSession(sessionId)
  if (!session) return { ok: false, error: 'Session not found' }
  if (session.completed === 1) return { ok: false, error: 'Session already completed' }
  const snap = parseSnapshot(session.assessment_snapshot)
  if (!snap.sections.some(s => s.id === sectionId)) return { ok: false, error: 'Invalid section ID' }
  updateSessionSection(sessionId, sectionId)
  return { ok: true }
}

export function completeAssessment(sessionId: string, confidence: number): CompletionResult {
  const db = getDb()
  return db.transaction(() => {
    const session = getSession(sessionId)
    if (!session) return { status: 'session_not_found' as const }

    if (session.completed === 1) {
      return { status: 'already_completed' as const, accuracy: session.final_accuracy ?? 0, confidence: session.final_confidence ?? 0 }
    }

    if (!Number.isInteger(confidence) || confidence < 1 || confidence > 5) {
      return { status: 'invalid_confidence' as const }
    }

    const snap = parseSnapshot(session.assessment_snapshot)
    const questions = allSnapshotQuestions(snap)

    const snapshotQids = new Set(questions.map(q => q.id))
    if (snapshotQids.size !== questions.length) {
      return { status: 'incomplete' as const }
    }
    if (questions.length === 0 || snap.gradedQuestionCount !== questions.length) {
      return { status: 'incomplete' as const }
    }

    const allAnswers = getSessionAnswers(sessionId)
    const snapshotAnswerMap = new Map<string, { selected: number; correct: number }>()
    for (const a of allAnswers) {
      if (!snapshotQids.has(a.question_id)) continue
      if (snapshotAnswerMap.has(a.question_id)) continue
      snapshotAnswerMap.set(a.question_id, { selected: a.selected, correct: a.correct })
    }

    for (const q of questions) {
      const ans = snapshotAnswerMap.get(q.id)
      if (!ans) return { status: 'incomplete' as const }
      if (ans.selected < 0 || ans.selected >= q.options.length) {
        return { status: 'incomplete' as const }
      }
    }

    const correctCount = Array.from(snapshotAnswerMap.values()).filter(a => a.correct === 1).length
    const accuracy = correctCount / snap.gradedQuestionCount

    const completed = daoCompleteSession(sessionId, accuracy, confidence)
    if (!completed) {
      const refreshed = getSession(sessionId)
      return { status: 'already_completed' as const, accuracy: refreshed?.final_accuracy ?? 0, confidence: refreshed?.final_confidence ?? 0 }
    }

    if (session.mode === 'initial') {
      upsertLessonProgress({
        slug: session.slug,
        accuracy,
        confidence,
        questionsTotal: snap.gradedQuestionCount,
        questionsCorrect: correctCount,
      })
      initializeAndScheduleLessonReview(session.slug, accuracy)
    } else if (session.mode === 'review') {
      const updated = updateLessonReviewSchedule(session.slug, accuracy)
      if (!updated) {
        throw new Error(`Review scheduling failed: no existing schedule for lesson "${session.slug}"`)
      }
    }

    return { status: 'completed' as const, accuracy, confidence }
  })()
}

export function abandonSession(sessionId: string): { ok: boolean; error?: string } {
  const session = getSession(sessionId)
  if (!session) return { ok: false, error: 'Session not found' }
  if (session.completed === 1) return { ok: false, error: 'Cannot abandon completed session' }
  const deleted = deleteSession(sessionId)
  return { ok: deleted }
}

export function getSessionPublicResponse(sessionId: string): SessionResponse | { error: string } {
  const session = getSession(sessionId)
  if (!session) return { error: 'Session not found' }
  const snap = parseSnapshot(session.assessment_snapshot)
  return buildSessionResponse(session, snap)
}
