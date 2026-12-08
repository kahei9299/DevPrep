import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { upsertDraft, getDraft, getAllDrafts, deleteDraft } from '$lib/server/db/dao'

export const GET: RequestHandler = async ({ url }) => {
  const slug = url.searchParams.get('slug')
  const language = url.searchParams.get('language')
  if (!slug) return json({ error: 'slug required' }, { status: 400 })

  if (language) {
    const code = getDraft(slug, language)
    return json({ slug, language, code })
  }
  return json({ slug, drafts: getAllDrafts(slug) })
}

export const PUT: RequestHandler = async ({ request }) => {
  const { slug, language, code } = await request.json()
  if (!slug || !language || typeof code !== 'string') {
    return json({ error: 'slug, language, and code required' }, { status: 400 })
  }
  if (code.length > 500_000) {
    return json({ error: 'Code exceeds 500KB limit' }, { status: 413 })
  }
  upsertDraft(slug, language, code)
  return json({ ok: true })
}

export const DELETE: RequestHandler = async ({ url }) => {
  const slug = url.searchParams.get('slug')
  const language = url.searchParams.get('language')
  if (!slug || !language) return json({ error: 'slug and language required' }, { status: 400 })
  deleteDraft(slug, language)
  return json({ ok: true })
}
