import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { getSubmissions, getSubmission, getSubmissionCount } from '$lib/server/db/dao'

export const GET: RequestHandler = async ({ url }) => {
  const slug = url.searchParams.get('slug')
  const id = url.searchParams.get('id')

  if (id) {
    const submission = getSubmission(Number(id))
    if (!submission) return json({ error: 'Not found' }, { status: 404 })
    return json(submission)
  }

  if (!slug) return json({ error: 'slug required' }, { status: 400 })
  const limit = Math.min(Number(url.searchParams.get('limit')) || 50, 200)
  const offset = Number(url.searchParams.get('offset')) || 0
  return json({
    submissions: getSubmissions(slug, limit, offset),
    total: getSubmissionCount(slug)
  })
}
