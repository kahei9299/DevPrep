import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { createBackup } from '$lib/server/db/backup'
import fs from 'node:fs'

export const POST: RequestHandler = async () => {
  try {
    const backupPath = await createBackup()
    const stat = fs.statSync(backupPath)
    return json({ ok: true, path: backupPath, sizeBytes: stat.size })
  } catch (e: any) {
    return json({ error: e.message || 'Backup failed' }, { status: 500 })
  }
}

export const GET: RequestHandler = async () => {
  try {
    const backupPath = await createBackup()
    const data = fs.readFileSync(backupPath)
    return new Response(data, {
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="devprep-backup-${new Date().toISOString().slice(0, 10)}.sqlite"`,
      }
    })
  } catch (e: any) {
    return json({ error: e.message || 'Backup failed' }, { status: 500 })
  }
}
