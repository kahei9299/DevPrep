import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { abandonSession } from '$lib/server/assessmentEngine'

export const DELETE: RequestHandler = async ({ params }) => {
  const result = abandonSession(params.id)
  if (!result.ok) {
    const status = result.error?.includes('completed') ? 409 : 404
    return json({ error: result.error ?? 'Session not found' }, { status })
  }
  return json({ ok: true })
}
