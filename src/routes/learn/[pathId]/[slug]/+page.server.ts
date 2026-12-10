import { error } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
import { ensureUserContentSeeded, getBundledProblemsDir, getProblemsDir } from '$lib/server/contentPaths'
import { loadPathDefinitionSync, loadLessonSync, listAvailableLessons } from '$lib/server/lessonContent'
import { validateLesson } from '$lib/server/lessonValidation'
import { loadMergedProblemSummaries } from '$lib/server/courseCatalog'
import { getSessionPublicResponse, type SessionResponse } from '$lib/server/assessmentEngine'
import { getActiveSession, getLessonProgress, getAllLessonProgress, type SessionMode } from '$lib/server/db/lessonDao'
import { getReviewSchedule, getDueReviews } from '$lib/server/db/dao'

const MODE_PRIORITY: SessionMode[] = ['initial', 'review', 'voluntary']

export const load: PageServerLoad = async ({ params, url }) => {
  await ensureUserContentSeeded()

  const { pathId, slug } = params

  // ── Session discovery FIRST — before content validation ──────
  // Discover all active sessions for this slug (read-only, no creation)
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

  // Restore a specific completed session by ID if requested via query param
  const sessionIdParam = url.searchParams.get('session')
  let restoredCompletedSession: SessionResponse | null = null
  if (sessionIdParam) {
    const response = getSessionPublicResponse(sessionIdParam)
    if (!('error' in response) && response.slug === slug && response.completed) {
      restoredCompletedSession = response
    }
  }

  // ── Content validation ───────────────────────────────────────
  // Even with invalid/deleted content, active snapshots must be restorable
  const pathDef = loadPathDefinitionSync(pathId)
  const pathValid = !('error' in pathDef)
  const slugInPath = pathValid && Object.values(pathDef.lessonsOfTopic).some(slugs => slugs.includes(slug))

  // Load lesson content (may fail if deleted — session snapshots still work)
  const lesson = loadLessonSync(slug)
  const lessonAvailable = !('error' in lesson)

  // If no active session, require valid content in the requested path
  const hasAnySession = activeSessions.length > 0 || restoredCompletedSession != null
  if (!hasAnySession) {
    if (!pathValid) throw error(404, 'Learning path not found')
    if (!slugInPath) throw error(404, 'Lesson not found in this path')
    if (!lessonAvailable) throw error(404, 'Lesson not found')
    const earlyValidation = validateLesson(slug)
    if (earlyValidation.errors.length > 0) throw error(404, 'Lesson content is unavailable')
  }

  // Determine which active session to show (default: priority order, or selected mode)
  const selectedMode = url.searchParams.get('mode') as SessionMode | null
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

  // Sidebar: filter to available lessons only
  const discovery = await listAvailableLessons()
  const validSlugs = new Set(discovery.available)
  const allProgress = getAllLessonProgress()
  const progressMap = new Map(allProgress.map(r => [r.slug, r]))
  const dueSet = new Set(dueReviews.map(r => r.slug))

  const sidebarTopics = pathValid ? pathDef.topicOrder.map(topicName => ({
    name: topicName,
    lessons: (pathDef.lessonsOfTopic[topicName] ?? [])
      .filter(s => validSlugs.has(s))
      .map(s => {
        const p = progressMap.get(s)
        const meta = loadLessonSync(s)
        return {
          slug: s,
          title: 'error' in meta ? s : meta.title,
          completed: p?.completed === 1,
          reviewDue: dueSet.has(s),
          current: s === slug,
        }
      }),
  })) : []

  // Content must be loadable, valid, AND in the requested path to start new sessions
  const validation = lessonAvailable ? validateLesson(slug) : null
  const contentEligible = lessonAvailable && slugInPath && validation != null && validation.errors.length === 0
  const canStartInitial = contentEligible && (!progress || progress.completed !== 1)
  const canStartReview = contentEligible && progress?.completed === 1 && reviewDue
  const canStartVoluntary = contentEligible && progress?.completed === 1

  // Build lesson metadata from source or fall back to session snapshot
  const fallbackSession = primarySession ?? restoredCompletedSession
  const lessonMeta = lessonAvailable ? {
    title: lesson.title,
    difficulty: lesson.difficulty,
    topic: lesson.topic,
    sectionCount: lesson.sections.length,
    sections: lesson.sections.map(s => ({ id: s.id, title: s.title })),
  } : fallbackSession ? {
    title: slug,
    difficulty: 'unknown',
    topic: '',
    sectionCount: fallbackSession.sections.length,
    sections: fallbackSession.sections.map(s => ({ id: s.id, title: s.title })),
  } : null

  if (!lessonMeta) throw error(404, 'Lesson not found')

  return {
    pathId,
    pathTitle: pathValid ? pathDef.title : 'Learning Path',
    slug,
    lessonMeta,
    activeSession: primarySession,
    activeModes: activeSessions.map(s => s.mode),
    restoredCompletedSession,
    completedProgress: progress?.completed === 1 ? {
      accuracy: progress.accuracy,
      confidence: progress.confidence,
      questionsTotal: progress.questions_total,
      questionsCorrect: progress.questions_correct,
      completedAt: progress.completed_at,
    } : null,
    reviewSchedule: reviewSchedule ? {
      nextReview: reviewSchedule.next_review,
      intervalDays: reviewSchedule.interval_days,
      repetitions: reviewSchedule.repetitions,
    } : null,
    reviewDue,
    canStartInitial,
    canStartReview,
    canStartVoluntary,
    sidebarTopics,
    contentAvailable: lessonAvailable,
    relatedProblems: lessonAvailable ? lesson.relatedProblems : [],
    suggestedProblems: await computeTagSuggestions(
      lessonAvailable ? lesson.tags : [],
      lessonAvailable ? lesson.relatedProblems : []
    ),
  }
}

async function computeTagSuggestions(tags: string[], explicitSlugs: string[]): Promise<Array<{ slug: string; title: string; category: string }>> {
  if (tags.length === 0) return []
  const tagSet = new Set(tags.map(t => t.toLowerCase()))
  const explicitSet = new Set(explicitSlugs)
  try {
    const problems = await loadMergedProblemSummaries(getProblemsDir(), getBundledProblemsDir())
    return problems
      .filter(p => !explicitSet.has(p.id) && p.category && tagSet.has(p.category.toLowerCase().replace(/\s+/g, '-')))
      .slice(0, 8)
      .map(p => ({ slug: p.id, title: p.title, category: p.category ?? '' }))
  } catch {
    return []
  }
}
