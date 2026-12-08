import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { migrateFromLocalStorage, getMigrationMeta } from '$lib/server/db/dao'
import { getDb } from '$lib/server/db/index'

export const GET: RequestHandler = async ({ url }) => {
  const importId = url.searchParams.get('importId')
  if (importId) {
    const migrated = getMigrationMeta(`migration:${importId}`)
    return json({ migrated: !!migrated, migratedAt: migrated, importId })
  }
  try {
    const row = getDb().prepare("SELECT COUNT(*) as c FROM migration_meta WHERE key LIKE 'migration:%'").get() as { c: number }
    return json({ migrated: row.c > 0 })
  } catch {
    return json({ migrated: false })
  }
}

export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json()

  if (!body || typeof body !== 'object') {
    return json({ error: 'Invalid payload' }, { status: 400 })
  }

  const raw = JSON.stringify(body)
  if (raw.length > 10_000_000) {
    return json({ error: 'Payload too large' }, { status: 413 })
  }

  const importId = typeof body._importId === 'string' ? body._importId : undefined

  try {
    const result = migrateFromLocalStorage(body, importId)
    return json({ ok: true, ...result })
  } catch (e: any) {
    return json({ error: e.message || 'Migration failed' }, { status: 500 })
  }
}
