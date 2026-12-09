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

export const load: PageServerLoad = async ({ url }) => {
  await ensureUserContentSeeded()
  const allProblems = await loadMergedProblemSummaries(getProblemsDir(), getBundledProblemsDir())
  const problemMap = Object.fromEntries(allProblems.map(p => [p.id, { title: p.title, difficulty: p.difficulty }]))

  const due = getDueReviews()
  const upcoming = getUpcomingReviews(20)
  const all = getAllReviewSchedules()

  return {
    due: due.map(r => ({ ...r, ...problemMap[r.slug] })),
    upcoming: upcoming.map(r => ({ ...r, ...problemMap[r.slug] })),
    totalScheduled: all.length,
    problemMap
  }
}
