/**
 * Client-side localStorage → SQLite migration trigger.
 * Runs once on first load, sends localStorage data to the server.
 * Never deletes localStorage data — the server uses ON CONFLICT DO NOTHING.
 */

import { browser } from '$app/environment'

const MIGRATION_FLAG = 'devprep-sqlite-migrated'

export async function triggerMigrationIfNeeded(): Promise<void> {
  if (!browser) return

  // Already migrated in this browser
  if (localStorage.getItem(MIGRATION_FLAG)) return

  // Check server
  try {
    const check = await fetch('/api/migration')
    if (!check.ok) return
    const status = await check.json()
    if (status.migrated) {
      localStorage.setItem(MIGRATION_FLAG, new Date().toISOString())
      return
    }
  } catch {
    return
  }

  // Collect localStorage data
  const solutions = safeParseObj(localStorage.getItem('solutions'))
  const checkboxes = safeParseObj(localStorage.getItem('user-checkboxes'))
  const settings = safeParseObj(localStorage.getItem('user-settings'))
  const bookmarks = safeParseObj(localStorage.getItem('user-bookmarks'))
  const testcases = safeParseObj(localStorage.getItem('testcases'))

  const hasData = Object.keys(solutions).length > 0 ||
    Object.keys(checkboxes).length > 0 ||
    Object.keys(settings).length > 0 ||
    Object.keys(bookmarks).length > 0

  if (!hasData) {
    // Nothing to migrate but mark as done
    localStorage.setItem(MIGRATION_FLAG, new Date().toISOString())
    return
  }

  try {
    const res = await fetch('/api/migration', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ solutions, checkboxes, settings, bookmarks, testcases }),
    })
    if (res.ok) {
      const result = await res.json()
      localStorage.setItem(MIGRATION_FLAG, new Date().toISOString())
      console.log(`[DevPrep] Migration complete: ${result.imported} imported, ${result.skipped} skipped`)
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
