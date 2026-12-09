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
} from '$lib/server/contentPaths'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async () => {
  await ensureUserContentSeeded()
  const allProblems = await loadMergedProblemSummaries(getProblemsDir(), getBundledProblemsDir())
  const problemMap = Object.fromEntries(allProblems.map(p => [p.id, { title: p.title, difficulty: p.difficulty }]))

  const due = getDueReviews(undefined, 'problem')
  const upcoming = getUpcomingReviews(20, 'problem')
  const all = getAllReviewSchedules('problem')

  return {
    due: due.map(r => ({ ...r, ...problemMap[r.slug] })),
    upcoming: upcoming.map(r => ({ ...r, ...problemMap[r.slug] })),
    totalScheduled: all.length,
    problemMap
  }
}
