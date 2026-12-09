import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import {
  getDueReviews,
  getUpcomingReviews,
  getReviewSchedule,
  getAllReviewSchedules,
  updateProblemReviewSchedule,
  ensureProblemReviewScheduled
} from '$lib/server/db/dao'
import type { ReviewType } from '$lib/server/db/dao'

export const GET: RequestHandler = async ({ url }) => {
  const slug = url.searchParams.get('slug')
  const mode = url.searchParams.get('mode') ?? 'due'
  const typeParam = url.searchParams.get('type') as ReviewType | null

  if (slug) {
    const type = typeParam ?? 'problem'
    const schedule = getReviewSchedule(type, slug)
    return json({ schedule })
  }

  if (mode === 'due') {
    return json({ reviews: getDueReviews(undefined, typeParam ?? undefined) })
  }
  if (mode === 'upcoming') {
    return json({ reviews: getUpcomingReviews(20, typeParam ?? undefined) })
  }
  if (mode === 'all') {
    return json({ reviews: getAllReviewSchedules(typeParam ?? undefined) })
  }

  return json({ reviews: getDueReviews(undefined, typeParam ?? undefined) })
}

export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json()
  const { slug, rating, action, ifUpdatedAt } = body as {
    slug?: string; rating?: number; action?: string; ifUpdatedAt?: string
  }

  if (!slug || typeof slug !== 'string') {
    return json({ error: 'slug is required' }, { status: 400 })
  }

  if (action === 'schedule') {
    ensureProblemReviewScheduled(slug)
    const schedule = getReviewSchedule('problem', slug)
    return json({ schedule })
  }

  if (!rating || ![1, 2, 3, 4].includes(rating)) {
    return json({ error: 'rating must be 1 (Again), 2 (Hard), 3 (Good), or 4 (Easy)' }, { status: 400 })
  }

  const schedule = updateProblemReviewSchedule(slug, rating as 1 | 2 | 3 | 4, ifUpdatedAt)
  if (!schedule) {
    return json({ error: 'Rating already applied', stale: true }, { status: 409 })
  }
  return json({ schedule })
}
