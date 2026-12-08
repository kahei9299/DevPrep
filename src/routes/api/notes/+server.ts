import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { getNote, upsertNote } from '$lib/server/db/dao'

export const GET: RequestHandler = async ({ url }) => {
  const slug = url.searchParams.get('slug')
  if (!slug) return json({ error: 'slug required' }, { status: 400 })
  return json({ slug, content: getNote(slug) ?? '' })
}

export const PUT: RequestHandler = async ({ request }) => {
  const { slug, content } = await request.json()
  if (!slug || typeof content !== 'string') {
    return json({ error: 'slug and content required' }, { status: 400 })
  }
  if (content.length > 200_000) {
    return json({ error: 'Note exceeds 200KB limit' }, { status: 413 })
  }
  upsertNote(slug, content)
  return json({ ok: true })
}
