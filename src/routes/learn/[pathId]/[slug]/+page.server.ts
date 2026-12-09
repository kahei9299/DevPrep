import { error } from '@sveltejs/kit'
import type { PageServerLoad } from './$types'
import { loadPathDefinitionSync, loadLessonSync } from '$lib/server/lessonContent'
import { validateLesson } from '$lib/server/lessonValidation'
import { getSessionPublicResponse, type SessionResponse } from '$lib/server/assessmentEngine'
import { getActiveSession, getLessonProgress, getAllLessonProgress, type SessionMode } from '$lib/server/db/lessonDao'
import { getReviewSchedule, getDueReviews } from '$lib/server/db/dao'

const MODE_PRIORITY: SessionMode[] = ['initial', 'review', 'voluntary']

export const load: PageServerLoad = async ({ params }) => {
  const { pathId, slug } = params

  const pathDef = loadPathDefinitionSync(pathId)
  if ('error' in pathDef) throw error(404, 'Learning path not found')

  const slugInPath = Object.values(pathDef.lessonsOfTopic).some(slugs => slugs.includes(slug))
  if (!slugInPath) throw error(404, 'Lesson not found in this path')

  const validation = validateLesson(slug)
  if (validation.errors.length > 0) throw error(404, 'Lesson content is unavailable')

  const lesson = loadLessonSync(slug)
  if ('error' in lesson) throw error(404, 'Lesson not found')

  // Read-only session discovery — no session creation
  let activeSession: SessionResponse | null = null
  for (const mode of MODE_PRIORITY) {
    const row = getActiveSession(slug, mode)
    if (row) {
      const response = getSessionPublicResponse(row.id)
      if (!('error' in response)) {
        activeSession = response
        break
      }
    }
  }

  const progress = getLessonProgress(slug)
  const reviewSchedule = getReviewSchedule('lesson', slug)
  const dueReviews = getDueReviews(undefined, 'lesson')
  const reviewDue = dueReviews.some(r => r.slug === slug)

  // Sidebar data: all lessons in this path with progress
  const allProgress = getAllLessonProgress()
  const progressMap = new Map(allProgress.map(r => [r.slug, r]))
  const dueSet = new Set(dueReviews.map(r => r.slug))

  const sidebarTopics = pathDef.topicOrder.map(topicName => ({
    name: topicName,
    lessons: (pathDef.lessonsOfTopic[topicName] ?? []).map(s => {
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
  }))

  // Determine available session modes
  const canStartInitial = !progress || progress.completed !== 1
  const canStartReview = progress?.completed === 1 && reviewDue
  const canStartVoluntary = progress?.completed === 1

  return {
    pathId,
    pathTitle: pathDef.title,
    slug,
    lessonMeta: {
      title: lesson.title,
      difficulty: lesson.difficulty,
      topic: lesson.topic,
      sectionCount: lesson.sections.length,
      sections: lesson.sections.map(s => ({ id: s.id, title: s.title })),
    },
    activeSession,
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
  }
}
