/**
 * Client-side draft sync: debounced save to server-side SQLite,
 * load from server on mount.
 *
 * localStorage remains the live editing buffer. This module adds
 * a durable server-side copy with revision-based conflict detection.
 */

import { browser } from '$app/environment'
import { saveStatus } from '$lib/stores/saveStatus'

const DEBOUNCE_MS = 1500
const timers = new Map<string, ReturnType<typeof setTimeout>>()
const inflight = new Map<string, AbortController>()
const knownRevisions = new Map<string, number>()

// Monotonic counter to guard against stale async loads
let loadGeneration = 0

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

    const prev = inflight.get(key)
    if (prev) prev.abort()

    const controller = new AbortController()
    inflight.set(key, controller)

    try {
      const expectedRevision = knownRevisions.get(key)
      const res = await fetch('/api/drafts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, language, code, expectedRevision }),
        signal: controller.signal,
      })
      if (res.ok) {
        const data = await res.json()
        if (data.revision) knownRevisions.set(key, data.revision)
        saveStatus.set('saved')
      } else if (res.status === 409) {
        // Conflict — accept server revision and retry without revision check
        const data = await res.json()
        if (data.revision) knownRevisions.set(key, data.revision)
        const retry = await fetch('/api/drafts', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slug, language, code }),
          signal: controller.signal,
        })
        if (retry.ok) {
          const retryData = await retry.json()
          if (retryData.revision) knownRevisions.set(key, retryData.revision)
          saveStatus.set('saved')
        } else {
          saveStatus.set('error')
        }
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

/** Load a draft from server. Returns null if no draft exists or the load is stale. */
export async function loadDraft(slug: string, language: string): Promise<string | null> {
  if (!browser) return null
  const gen = ++loadGeneration
  try {
    const res = await fetch(`/api/drafts?slug=${encodeURIComponent(slug)}&language=${encodeURIComponent(language)}`)
    if (!res.ok) return null
    // Stale check: if another load started after us, discard
    if (gen !== loadGeneration) return null
    const data = await res.json()
    if (data.revision) knownRevisions.set(draftKey(slug, language), data.revision)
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
      if (d.revision) knownRevisions.set(draftKey(slug, d.language), d.revision)
    }
    return result
  } catch {
    return {}
  }
}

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
    if (res.ok) {
      const data = await res.json()
      if (data.revision) knownRevisions.set(key, data.revision)
    }
    return res.ok
  } catch {
    return false
  }
}

/** Bump generation so in-flight loads from a previous context are discarded. */
export function invalidateLoads(): void {
  loadGeneration++
}
