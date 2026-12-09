import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { startOrResumeSession } from '$lib/server/assessmentEngine'
import { parseJsonBody } from '$lib/server/parseRequestBody'
import type { SessionMode } from '$lib/server/db/lessonDao'

const VALID_MODES = new Set<string>(['initial', 'review', 'voluntary'])

export const POST: RequestHandler = async ({ request }) => {
  const body = await parseJsonBody(request)
  if ('error' in body) return json({ error: body.error }, { status: 400 })

  const { slug, mode } = body as { slug?: unknown; mode?: unknown }

  if (!slug || typeof slug !== 'string') {
    return json({ error: 'slug is required' }, { status: 400 })
  }
  if (!mode || typeof mode !== 'string' || !VALID_MODES.has(mode)) {
    return json({ error: 'mode must be initial, review, or voluntary' }, { status: 400 })
  }

  const result = startOrResumeSession(slug, mode as SessionMode)
  if ('error' in result) {
    return json({ error: result.error }, { status: result.code })
  }
  return json(result)
}
