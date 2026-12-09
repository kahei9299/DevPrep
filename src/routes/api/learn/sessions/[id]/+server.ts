import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { abandonSession, getSessionPublicResponse } from '$lib/server/assessmentEngine'

export const GET: RequestHandler = async ({ params }) => {
  const result = getSessionPublicResponse(params.id)
  if ('error' in result) return json({ error: result.error }, { status: 404 })
  return json(result)
}

export const DELETE: RequestHandler = async ({ params }) => {
  const result = abandonSession(params.id)
  if (!result.ok) {
    const status = result.error?.includes('completed') ? 409 : 404
    return json({ error: result.error ?? 'Session not found' }, { status })
  }
  return json({ ok: true })
}
