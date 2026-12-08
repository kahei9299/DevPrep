import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { getProgress, setSolved, setAggregateSolved, getAllProgress, isSolvedAny } from '$lib/server/db/dao'

export const GET: RequestHandler = async ({ url }) => {
  const slug = url.searchParams.get('slug')
  if (slug) {
    return json({ slug, progress: getProgress(slug), solved: isSolvedAny(slug) })
  }
  return json({ progress: getAllProgress() })
}

export const PUT: RequestHandler = async ({ request }) => {
  const { slug, language, solved } = await request.json()
  if (!slug || typeof solved !== 'boolean') {
    return json({ error: 'slug and solved required' }, { status: 400 })
  }
  if (language && language !== '_aggregate') {
    setSolved(slug, language, solved)
  } else {
    setAggregateSolved(slug, solved)
  }
  return json({ ok: true })
}
