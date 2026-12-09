import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { navigateSection } from '$lib/server/assessmentEngine'

export const POST: RequestHandler = async ({ params, request }) => {
  const body = await request.json()
  const { sectionId } = body as { sectionId?: string }

  if (!sectionId || typeof sectionId !== 'string') {
    return json({ error: 'sectionId is required' }, { status: 400 })
  }

  const result = navigateSection(params.id, sectionId)
  if (!result.ok) {
    const status = result.error?.includes('Invalid section') ? 400 : 404
    return json({ error: result.error ?? 'Session not found or completed' }, { status })
  }
  return json({ ok: true })
}
