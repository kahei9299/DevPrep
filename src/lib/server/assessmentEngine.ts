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
import { getReviewSchedule, getDueReviews } from './db/dao'
import { loadLessonSync, type LessonData } from './lessonContent'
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
  answered?: boolean; correct?: boolean; correctIndex?: number; explanation?: string
}

export interface PublicSection {
  id: string; title: string; markdown: string
  questions: PublicQuestion[]
  activeRecall: SnapshotActiveRecall[]
}

export interface SessionResponse {
  sessionId: string; mode: SessionMode; slug: string
  currentSection: string | null; answeredQuestionIds: string[]
  sections: PublicSection[]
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

function buildSessionResponse(row: LessonSessionRow, answeredIds: Set<string>, snap: AssessmentSnapshot): SessionResponse {
  return {
    sessionId: row.id,
    mode: row.mode,
    slug: row.slug,
    currentSection: row.current_section,
    answeredQuestionIds: [...answeredIds],
    sections: snap.sections.map(sec => ({
      id: sec.id,
      title: sec.title,
      markdown: sec.markdown,
      questions: sec.questions.map(q => {
        const answered = answeredIds.has(q.id)
        const pub: PublicQuestion = { id: q.id, type: q.type, stem: q.stem, options: q.options }
        if (answered) {
          pub.answered = true
          const ans = getSessionAnswers(row.id).find(a => a.question_id === q.id)
          if (ans) {
            pub.correct = ans.correct === 1
            pub.correctIndex = q.correctIndex
            pub.explanation = q.explanation
          }
        }
        return pub
      }),
      activeRecall: sec.activeRecall,
    })),
  }
}

// ── Session Lifecycle ─────────────────────────────────────────

export function startOrResumeSession(slug: string, mode: SessionMode): SessionResponse | { error: string; code: number } {
  // Resume existing active session
  const active = getActiveSession(slug, mode)
  if (active) {
    const snap = parseSnapshot(active.assessment_snapshot)
    const answers = getSessionAnswers(active.id)
    const answeredIds = new Set(answers.map(a => a.question_id))
    return buildSessionResponse(active, answeredIds, snap)
  }

  // Mode eligibility
  const progress = getLessonProgress(slug)
  if (mode === 'initial') {
    if (progress && progress.completed === 1) {
      return { error: 'Lesson already completed — use review or voluntary mode', code: 409 }
    }
  } else if (mode === 'review') {
    const schedule = getReviewSchedule('lesson', slug)
    if (!schedule) {
      return { error: 'No review scheduled for this lesson', code: 409 }
    }
    const today = new Date().toISOString().slice(0, 10)
    if (schedule.next_review && schedule.next_review > today) {
      return { error: 'Review is not yet due', code: 409 }
    }
  } else if (mode === 'voluntary') {
    if (!progress || progress.completed !== 1) {
      return { error: 'Voluntary practice requires a completed lesson', code: 409 }
    }
  }

  // Load lesson content
  const lesson = loadLessonSync(slug)
  if ('error' in lesson) {
    return { error: `Failed to load lesson: ${lesson.error}`, code: 404 }
  }

  // Build and store snapshot
  const snap = buildSnapshot(lesson)
  const row = daoCreateSession(slug, mode, JSON.stringify(snap))
  return buildSessionResponse(row, new Set(), snap)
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

export function navigateSection(sessionId: string, sectionId: string): { ok: boolean } {
  const session = getSession(sessionId)
  if (!session || session.completed === 1) return { ok: false }
  updateSessionSection(sessionId, sectionId)
  return { ok: true }
}

export function completeAssessment(sessionId: string, confidence: number): CompletionResult {
  const session = getSession(sessionId)
  if (!session) return { status: 'session_not_found' }

  // Already completed — idempotent return
  if (session.completed === 1) {
    return { status: 'already_completed', accuracy: session.final_accuracy!, confidence: session.final_confidence! }
  }

  // Validate confidence
  if (!Number.isInteger(confidence) || confidence < 1 || confidence > 5) {
    return { status: 'invalid_confidence' }
  }

  const snap = parseSnapshot(session.assessment_snapshot)
  const questions = allSnapshotQuestions(snap)
  const answers = getSessionAnswers(sessionId)
  const answeredIds = new Set(answers.map(a => a.question_id))

  // Check all graded questions answered
  const unanswered = questions.filter(q => !answeredIds.has(q.id))
  if (unanswered.length > 0) {
    return { status: 'incomplete' }
  }

  // Compute accuracy from snapshot count
  const correctCount = answers.filter(a => a.correct === 1).length
  const accuracy = snap.gradedQuestionCount > 0 ? correctCount / snap.gradedQuestionCount : 0

  // Atomic completion
  const db = getDb()
  const result = db.transaction(() => {
    const completed = daoCompleteSession(sessionId, accuracy, confidence)
    if (!completed) return null

    if (session.mode === 'initial') {
      upsertLessonProgress({
        slug: session.slug,
        accuracy,
        confidence,
        questionsTotal: snap.gradedQuestionCount,
        questionsCorrect: correctCount,
      })
      // TODO M5.1.4: initializeAndScheduleLessonReview(session.slug, accuracy)
    }
    // TODO M5.1.4: review mode → updateLessonReviewSchedule(session.slug, accuracy)

    return completed
  })()

  if (!result) {
    // Concurrent completion — session was completed by another request
    const refreshed = getSession(sessionId)!
    return { status: 'already_completed', accuracy: refreshed.final_accuracy!, confidence: refreshed.final_confidence! }
  }

  return { status: 'completed', accuracy, confidence }
}

export function abandonSession(sessionId: string): { ok: boolean; error?: string } {
  const session = getSession(sessionId)
  if (!session) return { ok: false, error: 'Session not found' }
  if (session.completed === 1) return { ok: false, error: 'Cannot abandon completed session' }
  const deleted = deleteSession(sessionId)
  return { ok: deleted }
}
