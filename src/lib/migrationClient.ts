/**
 * Client-side localStorage → SQLite migration trigger.
 * Uses a content-fingerprint (keys + values) so each browser's dataset migrates independently.
 * Never deletes localStorage data — the server uses ON CONFLICT DO NOTHING.
 */

import { browser } from '$app/environment'

const MIGRATION_FLAG_PREFIX = 'devprep-migrated:'

let migrationResult: Promise<boolean> | null = null

/**
 * Resolves to:
 *  true  — migration succeeded (or was previously completed)
 *  false — migration failed, was skipped, or hasn't run
 */
export function whenMigrationDone(): Promise<boolean> {
  return migrationResult ?? Promise.resolve(false)
}

function computeFingerprint(solutions: Record<string, unknown>, checkboxes: Record<string, unknown>): string {
  const parts: string[] = []
  for (const [k, v] of Object.entries(solutions).sort(([a], [b]) => a.localeCompare(b))) {
    parts.push(`s:${k}:${typeof v === 'string' ? v : ''}`)
  }
  for (const [k, v] of Object.entries(checkboxes).sort(([a], [b]) => a.localeCompare(b))) {
    parts.push(`c:${k}:${v}`)
  }
  let hash = 5381
  const str = parts.join('\0')
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) | 0
  }
  return Math.abs(hash).toString(36)
}

export async function triggerMigrationIfNeeded(): Promise<void> {
  if (!browser) return
  migrationResult = _doMigration()
  await migrationResult
}

/** Returns true only when the server confirmed the import (or it was already done). */
async function _doMigration(): Promise<boolean> {
  const solutions = safeParseObj(localStorage.getItem('solutions'))
  const checkboxes = safeParseObj(localStorage.getItem('user-checkboxes'))
  const settings = safeParseObj(localStorage.getItem('user-settings'))
  const bookmarks = safeParseObj(localStorage.getItem('user-bookmarks'))
  const testcases = safeParseObj(localStorage.getItem('testcases'))

  const hasData = Object.keys(solutions).length > 0 ||
    Object.keys(checkboxes).length > 0 ||
    Object.keys(settings).length > 0 ||
    Object.keys(bookmarks).length > 0

  // No legacy data — not a migration failure, but SQLite may already have
  // data from a previous session. Return false so hydration preserves
  // browser state unless SQLite actually has progress.
  if (!hasData) return false

  const clientFp = computeFingerprint(solutions, checkboxes)
  const flagKey = MIGRATION_FLAG_PREFIX + clientFp

  // Previously confirmed — treat as success
  if (localStorage.getItem(flagKey)) return true

  try {
    const res = await fetch('/api/migration', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ solutions, checkboxes, settings, bookmarks, testcases }),
    })
    if (res.ok) {
      const result = await res.json()
      if (result.ok) {
        localStorage.setItem(flagKey, result.importId || new Date().toISOString())
        console.log(`[DevPrep] Migration complete: ${result.imported} imported, ${result.skipped} skipped`)
        return true
      }
    }
    return false
  } catch (e) {
    console.warn('[DevPrep] Migration failed, will retry on next load:', e)
    return false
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
