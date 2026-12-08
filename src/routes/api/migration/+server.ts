import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { migrateFromLocalStorage, getMigrationMeta } from '$lib/server/db/dao'

export const GET: RequestHandler = async () => {
  const migrated = getMigrationMeta('localStorage_migrated')
  return json({ migrated: !!migrated, migratedAt: migrated })
}

export const POST: RequestHandler = async ({ request }) => {
  const alreadyMigrated = getMigrationMeta('localStorage_migrated')
  if (alreadyMigrated) {
    return json({ ok: true, alreadyMigrated: true, imported: 0, skipped: 0 })
  }

  const body = await request.json()

  // Basic size limit: reject payloads over 10MB
  const raw = JSON.stringify(body)
  if (raw.length > 10_000_000) {
    return json({ error: 'Payload too large' }, { status: 413 })
  }

  try {
    const result = migrateFromLocalStorage(body)
    return json({ ok: true, ...result })
  } catch (e: any) {
    return json({ error: e.message || 'Migration failed' }, { status: 500 })
  }
}
