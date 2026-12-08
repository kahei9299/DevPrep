/**
 * Client-side localStorage → SQLite migration trigger.
 * Uses a content-fingerprint so each browser's dataset migrates independently.
 * Never deletes localStorage data — the server uses ON CONFLICT DO NOTHING.
 */

import { browser } from '$app/environment'

const MIGRATION_FLAG_PREFIX = 'devprep-migrated:'

function computeFingerprint(): string {
  const solutions = safeParseObj(localStorage.getItem('solutions'))
  const checkboxes = safeParseObj(localStorage.getItem('user-checkboxes'))
  const keys = [...Object.keys(solutions), ...Object.keys(checkboxes)].sort()
  // Simple hash from key list length + first/last keys
  const raw = `${keys.length}:${keys[0] ?? ''}:${keys[keys.length - 1] ?? ''}`
  let hash = 0
  for (let i = 0; i < raw.length; i++) {
    hash = ((hash << 5) - hash + raw.charCodeAt(i)) | 0
  }
  return Math.abs(hash).toString(36)
}

export async function triggerMigrationIfNeeded(): Promise<void> {
  if (!browser) return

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

  const fp = computeFingerprint()
  const flagKey = MIGRATION_FLAG_PREFIX + fp

  if (localStorage.getItem(flagKey)) return

  try {
    const checkRes = await fetch(`/api/migration?importId=${encodeURIComponent(fp)}`)
    if (checkRes.ok) {
      const status = await checkRes.json()
      if (status.migrated) {
        localStorage.setItem(flagKey, new Date().toISOString())
        return
      }
    }
  } catch {
    return
  }

  try {
    const res = await fetch('/api/migration', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ solutions, checkboxes, settings, bookmarks, testcases, _importId: fp }),
    })
    if (res.ok) {
      const result = await res.json()
      if (result.ok) {
        localStorage.setItem(flagKey, new Date().toISOString())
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
