import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { upsertDraft, getDraft, getAllDrafts, deleteDraft } from '$lib/server/db/dao'

export const GET: RequestHandler = async ({ url }) => {
  const slug = url.searchParams.get('slug')
  const language = url.searchParams.get('language')
  if (!slug) return json({ error: 'slug required' }, { status: 400 })

  if (language) {
    const row = getDraft(slug, language)
    return json({ slug, language, code: row?.code ?? null, revision: row?.revision ?? 0 })
  }
  const drafts = getAllDrafts(slug)
  return json({ slug, drafts: drafts.map(d => ({ language: d.language, code: d.code, updated_at: d.updated_at, revision: d.revision })) })
}

export const PUT: RequestHandler = async ({ request }) => {
  const { slug, language, code, expectedRevision } = await request.json()
  if (!slug || !language || typeof code !== 'string') {
    return json({ error: 'slug, language, and code required' }, { status: 400 })
  }
  if (code.length > 500_000) {
    return json({ error: 'Code exceeds 500KB limit' }, { status: 413 })
  }
  const result = upsertDraft(slug, language, code, expectedRevision)
  if (!result.ok) {
    return json({ ok: false, conflict: true, revision: result.revision }, { status: 409 })
  }
  return json({ ok: true, revision: result.revision })
}

export const DELETE: RequestHandler = async ({ url }) => {
  const slug = url.searchParams.get('slug')
  const language = url.searchParams.get('language')
  if (!slug || !language) return json({ error: 'slug and language required' }, { status: 400 })
  deleteDraft(slug, language)
  return json({ ok: true })
}
