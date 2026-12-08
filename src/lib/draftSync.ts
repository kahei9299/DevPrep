/**
 * Client-side draft sync: debounced save to server-side SQLite,
 * load from server on mount.
 *
 * localStorage remains the live editing buffer. This module adds
 * a durable server-side copy.
 */

import { browser } from '$app/environment'
import { saveStatus } from '$lib/stores/saveStatus'

const DEBOUNCE_MS = 1500
const timers = new Map<string, ReturnType<typeof setTimeout>>()
const inflight = new Map<string, AbortController>()

function draftKey(slug: string, language: string): string {
  return `${slug}:${language}`
}

export function saveDraft(slug: string, language: string, code: string): void {
  if (!browser) return
  const key = draftKey(slug, language)

  const existing = timers.get(key)
  if (existing) clearTimeout(existing)

  saveStatus.set('saving')

  timers.set(key, setTimeout(async () => {
    timers.delete(key)

    // Cancel any in-flight save for this key
    const prev = inflight.get(key)
    if (prev) prev.abort()

    const controller = new AbortController()
    inflight.set(key, controller)

    try {
      const res = await fetch('/api/drafts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, language, code }),
        signal: controller.signal,
      })
      if (res.ok) {
        saveStatus.set('saved')
      } else {
        saveStatus.set('error')
      }
    } catch (e: any) {
      if (e.name !== 'AbortError') {
        saveStatus.set('error')
      }
    } finally {
      if (inflight.get(key) === controller) {
        inflight.delete(key)
      }
    }
  }, DEBOUNCE_MS))
}

export async function loadDraft(slug: string, language: string): Promise<string | null> {
  if (!browser) return null
  try {
    const res = await fetch(`/api/drafts?slug=${encodeURIComponent(slug)}&language=${encodeURIComponent(language)}`)
    if (!res.ok) return null
    const data = await res.json()
    return data.code ?? null
  } catch {
    return null
  }
}

export async function loadAllDrafts(slug: string): Promise<Record<string, string>> {
  if (!browser) return {}
  try {
    const res = await fetch(`/api/drafts?slug=${encodeURIComponent(slug)}`)
    if (!res.ok) return {}
    const data = await res.json()
    const result: Record<string, string> = {}
    for (const d of data.drafts ?? []) {
      result[d.language] = d.code
    }
    return result
  } catch {
    return {}
  }
}

/** Flush any pending debounce timer immediately. */
export async function flushDraft(slug: string, language: string, code: string): Promise<boolean> {
  if (!browser) return false
  const key = draftKey(slug, language)
  const existing = timers.get(key)
  if (existing) {
    clearTimeout(existing)
    timers.delete(key)
  }

  try {
    const res = await fetch('/api/drafts', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, language, code }),
    })
    return res.ok
  } catch {
    return false
  }
}
