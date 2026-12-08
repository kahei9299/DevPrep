import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { addReflection, updateReflection, getReflections } from '$lib/server/db/dao'

export const GET: RequestHandler = async ({ url }) => {
  const slug = url.searchParams.get('slug')
  if (!slug) return json({ error: 'slug required' }, { status: 400 })
  return json({ slug, reflections: getReflections(slug) })
}

export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json()
  if (!body.slug) return json({ error: 'slug required' }, { status: 400 })
  const id = addReflection(body)
  return json({ id })
}

export const PUT: RequestHandler = async ({ request }) => {
  const { id, ...params } = await request.json()
  if (!id) return json({ error: 'id required' }, { status: 400 })
  const updated = updateReflection(id, params)
  if (!updated) return json({ error: 'Not found' }, { status: 404 })
  return json({ ok: true })
}
