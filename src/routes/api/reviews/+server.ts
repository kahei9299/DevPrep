import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import {
  getDueReviews,
  getUpcomingReviews,
  getReviewSchedule,
  getAllReviewSchedules,
  updateReviewSchedule,
  ensureReviewScheduled
} from '$lib/server/db/dao'

export const GET: RequestHandler = async ({ url }) => {
  const slug = url.searchParams.get('slug')
  const mode = url.searchParams.get('mode') ?? 'due'

  if (slug) {
    const schedule = getReviewSchedule(slug)
    return json({ schedule })
  }

  if (mode === 'due') {
    return json({ reviews: getDueReviews() })
  }
  if (mode === 'upcoming') {
    return json({ reviews: getUpcomingReviews() })
  }
  if (mode === 'all') {
    return json({ reviews: getAllReviewSchedules() })
  }

  return json({ reviews: getDueReviews() })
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
    ensureReviewScheduled(slug)
    const schedule = getReviewSchedule(slug)
    return json({ schedule })
  }

  if (!rating || ![1, 2, 3, 4].includes(rating)) {
    return json({ error: 'rating must be 1 (Again), 2 (Hard), 3 (Good), or 4 (Easy)' }, { status: 400 })
  }

  const schedule = updateReviewSchedule(slug, rating as 1 | 2 | 3 | 4, ifUpdatedAt)
  if (!schedule) {
    return json({ error: 'Rating already applied', stale: true }, { status: 409 })
  }
  return json({ schedule })
}
