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
import { loadPathDefinitionSync, loadLessonSync, listAvailableLessons } from '$lib/server/lessonContent'
import type { PageServerLoad } from './$types'

const VALID_FILTERS = new Set(['all', 'problem', 'lesson'])

export const load: PageServerLoad = async ({ url }) => {
  await ensureUserContentSeeded()

  const rawFilter = url.searchParams.get('type') ?? 'all'
  const typeFilter = VALID_FILTERS.has(rawFilter) ? rawFilter : 'all'

  const allProblems = await loadMergedProblemSummaries(getProblemsDir(), getBundledProblemsDir())
  const problemMap = Object.fromEntries(allProblems.map(p => [p.id, { title: p.title, difficulty: p.difficulty }]))

  const problemDue = getDueReviews(undefined, 'problem')
  const problemUpcoming = getUpcomingReviews(20, 'problem')
  const allProblemSchedules = getAllReviewSchedules('problem')

  const lessonDue = getDueReviews(undefined, 'lesson')
  const lessonUpcoming = getUpcomingReviews(20, 'lesson')
  const allLessonSchedules = getAllReviewSchedules('lesson')

  const discovery = await listAvailableLessons()
  const availableSlugs = new Set(discovery.available)

  const lessonMeta: Record<string, { title: string; pathId: string | null; available: boolean }> = {}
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
          available: availableSlugs.has(slug),
        }
      }
    }
  }
  for (const r of [...lessonDue, ...lessonUpcoming]) {
    if (lessonMeta[r.slug]) continue
    const lesson = loadLessonSync(r.slug)
    lessonMeta[r.slug] = {
      title: 'error' in lesson ? r.slug : lesson.title,
      pathId: null,
      available: availableSlugs.has(r.slug),
    }
  }

  const enrichProblem = (r: any) => ({
    ...r, ...problemMap[r.slug],
    reviewType: 'problem' as const,
    available: !!problemMap[r.slug],
  })
  const enrichLesson = (r: any) => ({
    ...r,
    title: lessonMeta[r.slug]?.title ?? r.slug,
    pathId: lessonMeta[r.slug]?.pathId ?? null,
    reviewType: 'lesson' as const,
    available: lessonMeta[r.slug]?.available ?? false,
  })

  const showProblems = typeFilter === 'all' || typeFilter === 'problem'
  const showLessons = typeFilter === 'all' || typeFilter === 'lesson'

  const due = [
    ...(showProblems ? problemDue.map(enrichProblem) : []),
    ...(showLessons ? lessonDue.map(enrichLesson) : []),
  ].sort((a, b) => (a.next_review ?? '').localeCompare(b.next_review ?? ''))

  const upcoming = [
    ...(showProblems ? problemUpcoming.map(enrichProblem) : []),
    ...(showLessons ? lessonUpcoming.map(enrichLesson) : []),
  ].sort((a, b) => (a.next_review ?? '').localeCompare(b.next_review ?? ''))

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
