import {
  getDueReviews,
  getUpcomingReviews,
  getAllReviewSchedules
} from '$lib/server/db/dao'
import {
  loadMergedProblemSummaries,
} from '$lib/server/courseCatalog'
import {
  ensureUserContentSeeded,
  getBundledProblemsDir,
  getProblemsDir,
  listPathIds,
} from '$lib/server/contentPaths'
import { loadPathDefinitionSync, loadLessonSync } from '$lib/server/lessonContent'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ url }) => {
  await ensureUserContentSeeded()

  const typeFilter = url.searchParams.get('type') ?? 'all'

  const allProblems = await loadMergedProblemSummaries(getProblemsDir(), getBundledProblemsDir())
  const problemMap = Object.fromEntries(allProblems.map(p => [p.id, { title: p.title, difficulty: p.difficulty }]))

  // Problem reviews
  const problemDue = getDueReviews(undefined, 'problem')
  const problemUpcoming = getUpcomingReviews(20, 'problem')
  const allProblemSchedules = getAllReviewSchedules('problem')

  // Lesson reviews
  const lessonDue = getDueReviews(undefined, 'lesson')
  const lessonUpcoming = getUpcomingReviews(20, 'lesson')
  const allLessonSchedules = getAllReviewSchedules('lesson')

  // Build lesson slug → {title, pathId} map
  const lessonMeta: Record<string, { title: string; pathId: string }> = {}
  const pathIds = await listPathIds()
  for (const pid of pathIds) {
    const def = loadPathDefinitionSync(pid)
    if ('error' in def) continue
    for (const slugs of Object.values(def.lessonsOfTopic)) {
      for (const slug of slugs) {
        if (lessonMeta[slug]) continue
        const lesson = loadLessonSync(slug)
        lessonMeta[slug] = {
          title: 'error' in lesson ? slug : lesson.title,
          pathId: pid,
        }
      }
    }
  }

  const enrichProblem = (r: any) => ({ ...r, ...problemMap[r.slug], reviewType: 'problem' as const })
  const enrichLesson = (r: any) => ({
    ...r,
    title: lessonMeta[r.slug]?.title ?? r.slug,
    pathId: lessonMeta[r.slug]?.pathId ?? null,
    reviewType: 'lesson' as const,
  })

  // Filter
  const showProblems = typeFilter === 'all' || typeFilter === 'problem'
  const showLessons = typeFilter === 'all' || typeFilter === 'lesson'

  const due = [
    ...(showProblems ? problemDue.map(enrichProblem) : []),
    ...(showLessons ? lessonDue.map(enrichLesson) : []),
  ]
  const upcoming = [
    ...(showProblems ? problemUpcoming.map(enrichProblem) : []),
    ...(showLessons ? lessonUpcoming.map(enrichLesson) : []),
  ]

  return {
    due,
    upcoming,
    totalScheduled: (showProblems ? allProblemSchedules.length : 0) + (showLessons ? allLessonSchedules.length : 0),
    problemMap,
    typeFilter,
    counts: {
      problemDue: problemDue.length,
      lessonDue: lessonDue.length,
    },
  }
}
