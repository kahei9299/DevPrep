/**
 * Client-side localStorage → SQLite migration trigger.
 * Uses a content-fingerprint (keys + values) so each browser's dataset migrates independently.
 * Never deletes localStorage data — the server uses ON CONFLICT DO NOTHING.
 */

import { browser } from '$app/environment'

const MIGRATION_FLAG_PREFIX = 'devprep-migrated:'

let migrationDone: Promise<boolean> | null = null

/** Returns a promise that resolves to true when migration has completed (or was skipped). */
export function whenMigrationDone(): Promise<boolean> {
  return migrationDone ?? Promise.resolve(false)
}

/** Deterministic hash of sorted key:value pairs from solutions and checkboxes. */
function computeFingerprint(solutions: Record<string, unknown>, checkboxes: Record<string, unknown>): string {
  const parts: string[] = []
  for (const [k, v] of Object.entries(solutions).sort(([a], [b]) => a.localeCompare(b))) {
    parts.push(`s:${k}:${typeof v === 'string' ? v : ''}`)
  }
  for (const [k, v] of Object.entries(checkboxes).sort(([a], [b]) => a.localeCompare(b))) {
    parts.push(`c:${k}:${v}`)
  }
  // djb2-style hash — matches the content the server hashes with SHA-256,
  // but we only need local dedup so a simpler hash is fine
  let hash = 5381
  const str = parts.join('\0')
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) | 0
  }
  return Math.abs(hash).toString(36)
}

export async function triggerMigrationIfNeeded(): Promise<void> {
  if (!browser) return
  const p = _doMigration()
  migrationDone = p.then(() => true, () => false)
  await p
}

async function _doMigration(): Promise<void> {

  const solutions = safeParseObj(localStorage.getItem('solutions'))
  const checkboxes = safeParseObj(localStorage.getItem('user-checkboxes'))
  const settings = safeParseObj(localStorage.getItem('user-settings'))
  const bookmarks = safeParseObj(localStorage.getItem('user-bookmarks'))
  const testcases = safeParseObj(localStorage.getItem('testcases'))

  const hasData = Object.keys(solutions).length > 0 ||
    Object.keys(checkboxes).length > 0 ||
    Object.keys(settings).length > 0 ||
    Object.keys(bookmarks).length > 0

  if (!hasData) return

  // Client fingerprint is for local dedup only — server computes its own
  const clientFp = computeFingerprint(solutions, checkboxes)
  const flagKey = MIGRATION_FLAG_PREFIX + clientFp

  if (localStorage.getItem(flagKey)) return

  try {
    const res = await fetch('/api/migration', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ solutions, checkboxes, settings, bookmarks, testcases }),
    })
    if (res.ok) {
      const result = await res.json()
      if (result.ok) {
        // Store server-computed importId for future GET checks
        localStorage.setItem(flagKey, result.importId || new Date().toISOString())
        console.log(`[DevPrep] Migration complete: ${result.imported} imported, ${result.skipped} skipped`)
      }
    }
  } catch (e) {
    console.warn('[DevPrep] Migration failed, will retry on next load:', e)
  }
}

function safeParseObj(raw: string | null): Record<string, unknown> {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
  } catch {}
  return {}
}
