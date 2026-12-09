/**
 * Data access layer for all M3 SQLite operations.
 * Thin wrappers over prepared statements — no abstraction layers.
 */

import { getDb } from './index'
import crypto from 'node:crypto'

// ── Editor Drafts ──────────────────────────────────────────────

export interface DraftRow {
  slug: string
  language: string
  code: string
  updated_at: string
  revision: number
}

/** Upsert a draft. If expectedRevision is provided, only update if it matches (optimistic locking). */
export function upsertDraft(slug: string, language: string, code: string, expectedRevision?: number): { ok: boolean; revision: number } {
  const db = getDb()
  if (expectedRevision != null) {
    const result = db.prepare(`
      UPDATE editor_drafts SET
        code = ?,
        updated_at = datetime('now'),
        revision = revision + 1
      WHERE slug = ? AND language = ? AND revision = ?
    `).run(code, slug, language, expectedRevision)
    if (result.changes > 0) {
      const row = db.prepare('SELECT revision FROM editor_drafts WHERE slug = ? AND language = ?').get(slug, language) as { revision: number }
      return { ok: true, revision: row.revision }
    }
    // Conflict — return current revision
    const current = db.prepare('SELECT revision FROM editor_drafts WHERE slug = ? AND language = ?').get(slug, language) as { revision: number } | undefined
    if (current) return { ok: false, revision: current.revision }
    // Row doesn't exist — fall through to insert
  }
  db.prepare(`
    INSERT INTO editor_drafts (slug, language, code, updated_at, revision)
    VALUES (?, ?, ?, datetime('now'), 1)
    ON CONFLICT(slug, language) DO UPDATE SET
      code = excluded.code,
      updated_at = excluded.updated_at,
      revision = editor_drafts.revision + 1
    WHERE excluded.code != editor_drafts.code
  `).run(slug, language, code)
  const row = db.prepare('SELECT revision FROM editor_drafts WHERE slug = ? AND language = ?').get(slug, language) as { revision: number } | undefined
  return { ok: true, revision: row?.revision ?? 1 }
}

export function getDraft(slug: string, language: string): DraftRow | null {
  return (getDb().prepare(
    'SELECT slug, language, code, updated_at, revision FROM editor_drafts WHERE slug = ? AND language = ?'
  ).get(slug, language) as DraftRow) ?? null
}

export function getAllDrafts(slug: string): DraftRow[] {
  return getDb().prepare(
    'SELECT slug, language, code, updated_at, revision FROM editor_drafts WHERE slug = ? ORDER BY language'
  ).all(slug) as DraftRow[]
}

export function deleteDraft(slug: string, language: string): void {
  getDb().prepare('DELETE FROM editor_drafts WHERE slug = ? AND language = ?').run(slug, language)
}

// ── User Progress ──────────────────────────────────────────────

export function getProgress(slug: string): Array<{ language: string; solved: number; solved_at: string | null }> {
  return getDb().prepare(
    'SELECT language, solved, solved_at FROM user_progress WHERE slug = ?'
  ).all(slug) as Array<{ language: string; solved: number; solved_at: string | null }>
}

export function isSolvedAny(slug: string): boolean {
  const row = getDb().prepare(
    'SELECT 1 FROM user_progress WHERE slug = ? AND solved = 1 LIMIT 1'
  ).get(slug) as { 1: number } | undefined
  return !!row
}

export function getAllSolvedSlugs(): string[] {
  const rows = getDb().prepare(
    'SELECT DISTINCT slug FROM user_progress WHERE solved = 1'
  ).all() as Array<{ slug: string }>
  return rows.map(r => r.slug)
}

export function setSolved(slug: string, language: string, solved: boolean): void {
  getDb().prepare(`
    INSERT INTO user_progress (slug, language, solved, solved_at, updated_at)
    VALUES (?, ?, ?, ${solved ? "datetime('now')" : 'NULL'}, datetime('now'))
    ON CONFLICT(slug, language) DO UPDATE SET
      solved = excluded.solved,
      solved_at = excluded.solved_at,
      updated_at = excluded.updated_at
  `).run(slug, language, solved ? 1 : 0)
}

export function setAggregateSolved(slug: string, solved: boolean): void {
  if (solved) {
    setSolved(slug, '_aggregate', true)
  } else {
    getDb().prepare("UPDATE user_progress SET solved = 0, solved_at = NULL, updated_at = datetime('now') WHERE slug = ?").run(slug)
  }
}

export function getAllProgress(): Record<string, boolean> {
  const rows = getDb().prepare(
    'SELECT DISTINCT slug FROM user_progress WHERE solved = 1'
  ).all() as Array<{ slug: string }>
  const result: Record<string, boolean> = {}
  for (const r of rows) result[r.slug] = true
  return result
}

// ── Submissions ────────────────────────────────────────────────

export interface SubmissionRecord {
  id: number
  slug: string
  language: string
  code: string
  is_run: number
  verdict: string
  total_tests: number | null
  passed_tests: number | null
  execution_ms: number | null
  memory_kb: number | null
  submit_nonce: string | null
  created_at: string
}

/** Record a submission with nonce-based idempotency. Returns existing id if nonce already recorded. */
export function recordSubmission(params: {
  slug: string
  language: string
  code: string
  is_run: boolean
  verdict: string
  total_tests?: number | null
  passed_tests?: number | null
  execution_ms?: number | null
  memory_kb?: number | null
  submit_nonce?: string | null
}): number {
  const db = getDb()

  // Idempotency: if nonce exists, return the existing record id
  if (params.submit_nonce) {
    const existing = db.prepare(
      'SELECT id FROM submissions WHERE submit_nonce = ?'
    ).get(params.submit_nonce) as { id: number } | undefined
    if (existing) return existing.id
  }

  const result = db.prepare(`
    INSERT INTO submissions (slug, language, code, is_run, verdict, total_tests, passed_tests, execution_ms, memory_kb, submit_nonce)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    params.slug,
    params.language,
    params.code,
    params.is_run ? 1 : 0,
    params.verdict,
    params.total_tests ?? null,
    params.passed_tests ?? null,
    params.execution_ms ?? null,
    params.memory_kb ?? null,
    params.submit_nonce ?? null
  )
  return Number(result.lastInsertRowid)
}

/** Record submission and optionally mark solved + schedule review, atomically. Throws on failure. */
export function recordSubmissionAndSolve(params: Parameters<typeof recordSubmission>[0], markSolved: boolean): number {
  const db = getDb()
  let id = 0
  db.transaction(() => {
    id = recordSubmission(params)
    if (markSolved && params.slug && params.language) {
      setSolved(params.slug, params.language, true)
      ensureProblemReviewScheduled(params.slug)
    }
  })()
  return id
}

export function getSubmissions(slug: string, limit = 50, offset = 0): SubmissionRecord[] {
  return getDb().prepare(
    'SELECT * FROM submissions WHERE slug = ? AND is_run = 0 ORDER BY created_at DESC LIMIT ? OFFSET ?'
  ).all(slug, limit, offset) as SubmissionRecord[]
}

export function getSubmission(id: number): SubmissionRecord | null {
  return (getDb().prepare('SELECT * FROM submissions WHERE id = ?').get(id) as SubmissionRecord) ?? null
}

export function getSubmissionCount(slug: string): number {
  const row = getDb().prepare('SELECT COUNT(*) as count FROM submissions WHERE slug = ? AND is_run = 0').get(slug) as { count: number }
  return row.count
}

// ── Notes ──────────────────────────────────────────────────────

export function getNote(slug: string): string | null {
  const row = getDb().prepare('SELECT content FROM notes WHERE slug = ?').get(slug) as { content: string } | undefined
  return row?.content ?? null
}

export function upsertNote(slug: string, content: string): void {
  getDb().prepare(`
    INSERT INTO notes (slug, content, updated_at)
    VALUES (?, ?, datetime('now'))
    ON CONFLICT(slug) DO UPDATE SET
      content = excluded.content,
      updated_at = excluded.updated_at
  `).run(slug, content)
}

// ── Reflections ────────────────────────────────────────────────

export interface ReflectionRecord {
  id: number
  slug: string
  approach: string | null
  mistakes: string | null
  takeaways: string | null
  time_complexity: string | null
  space_complexity: string | null
  confidence: number | null
  created_at: string
}

export function addReflection(params: {
  slug: string
  approach?: string | null
  mistakes?: string | null
  takeaways?: string | null
  time_complexity?: string | null
  space_complexity?: string | null
  confidence?: number | null
}): number {
  const result = getDb().prepare(`
    INSERT INTO reflections (slug, approach, mistakes, takeaways, time_complexity, space_complexity, confidence)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    params.slug,
    params.approach ?? null,
    params.mistakes ?? null,
    params.takeaways ?? null,
    params.time_complexity ?? null,
    params.space_complexity ?? null,
    params.confidence ?? null
  )
  return Number(result.lastInsertRowid)
}

export function updateReflection(id: number, params: {
  approach?: string | null
  mistakes?: string | null
  takeaways?: string | null
  time_complexity?: string | null
  space_complexity?: string | null
  confidence?: number | null
}): boolean {
  const result = getDb().prepare(`
    UPDATE reflections SET
      approach = COALESCE(?, approach),
      mistakes = COALESCE(?, mistakes),
      takeaways = COALESCE(?, takeaways),
      time_complexity = COALESCE(?, time_complexity),
      space_complexity = COALESCE(?, space_complexity),
      confidence = COALESCE(?, confidence)
    WHERE id = ?
  `).run(
    params.approach ?? null,
    params.mistakes ?? null,
    params.takeaways ?? null,
    params.time_complexity ?? null,
    params.space_complexity ?? null,
    params.confidence ?? null,
    id
  )
  return result.changes > 0
}

export function getReflections(slug: string): ReflectionRecord[] {
  return getDb().prepare(
    'SELECT * FROM reflections WHERE slug = ? ORDER BY created_at DESC'
  ).all(slug) as ReflectionRecord[]
}

// ── Spaced Repetition (review_schedule) ───────────────────────

export type ReviewType = 'problem' | 'lesson'

export interface ReviewScheduleRow {
  type: ReviewType
  slug: string
  next_review: string | null
  interval_days: number
  ease_factor: number
  repetitions: number
  updated_at: string
}

export function getReviewSchedule(type: ReviewType, slug: string): ReviewScheduleRow | null {
  return (getDb().prepare(
    'SELECT * FROM review_schedule WHERE type = ? AND slug = ?'
  ).get(type, slug) as ReviewScheduleRow) ?? null
}

export function getAllReviewSchedules(type?: ReviewType): ReviewScheduleRow[] {
  if (type) {
    return getDb().prepare(
      'SELECT * FROM review_schedule WHERE type = ? ORDER BY next_review ASC'
    ).all(type) as ReviewScheduleRow[]
  }
  return getDb().prepare(
    'SELECT * FROM review_schedule ORDER BY next_review ASC'
  ).all() as ReviewScheduleRow[]
}

export function getDueReviews(dateStr?: string, type?: ReviewType): ReviewScheduleRow[] {
  const d = dateStr ?? new Date().toISOString().slice(0, 10)
  if (type) {
    return getDb().prepare(
      "SELECT * FROM review_schedule WHERE type = ? AND next_review IS NOT NULL AND next_review <= ? ORDER BY next_review ASC"
    ).all(type, d) as ReviewScheduleRow[]
  }
  return getDb().prepare(
    "SELECT * FROM review_schedule WHERE next_review IS NOT NULL AND next_review <= ? ORDER BY next_review ASC"
  ).all(d) as ReviewScheduleRow[]
}

export function getUpcomingReviews(limit = 20, type?: ReviewType): ReviewScheduleRow[] {
  const today = new Date().toISOString().slice(0, 10)
  if (type) {
    return getDb().prepare(
      "SELECT * FROM review_schedule WHERE type = ? AND next_review IS NOT NULL AND next_review > ? ORDER BY next_review ASC LIMIT ?"
    ).all(type, today, limit) as ReviewScheduleRow[]
  }
  return getDb().prepare(
    "SELECT * FROM review_schedule WHERE next_review IS NOT NULL AND next_review > ? ORDER BY next_review ASC LIMIT ?"
  ).all(today, limit) as ReviewScheduleRow[]
}

/**
 * SM-2-style scheduling update for coding problems.
 * rating: 1=Again, 2=Hard, 3=Good, 4=Easy
 * ifUpdatedAt: if provided, only update when the row's updated_at matches (optimistic lock).
 *   Returns null on conflict — the caller already rated this review.
 */
export function updateProblemReviewSchedule(slug: string, rating: 1 | 2 | 3 | 4, ifUpdatedAt?: string): ReviewScheduleRow | null {
  const db = getDb()
  const existing = getReviewSchedule('problem', slug)

  if (ifUpdatedAt && existing && existing.updated_at !== ifUpdatedAt) {
    return null
  }

  let interval: number
  let ease: number
  let reps: number

  if (!existing || existing.repetitions === 0) {
    ease = existing?.ease_factor ?? 2.5
    reps = 0
  } else {
    ease = existing.ease_factor
    reps = existing.repetitions
  }

  const quality = rating === 1 ? 1 : rating === 2 ? 2 : rating === 3 ? 4 : 5
  ease = Math.max(1.3, ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)))

  if (rating === 1) {
    interval = 1
    reps = 0
  } else if (rating === 2) {
    interval = reps === 0 ? 1 : reps === 1 ? 3 : Math.round(existing!.interval_days * 1.2)
    reps += 1
  } else {
    if (reps === 0) interval = 1
    else if (reps === 1) interval = 6
    else interval = Math.round(existing!.interval_days * ease)
    if (rating === 4) interval = Math.round(interval * 1.3)
    reps += 1
  }

  interval = Math.min(interval, 365)

  const nextReview = new Date()
  nextReview.setDate(nextReview.getDate() + interval)
  const nextReviewStr = nextReview.toISOString().slice(0, 10)
  const now = new Date().toISOString()

  db.prepare(`
    INSERT INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions, updated_at)
    VALUES ('problem', ?, ?, ?, ?, ?, ?)
    ON CONFLICT(type, slug) DO UPDATE SET
      next_review = excluded.next_review,
      interval_days = excluded.interval_days,
      ease_factor = excluded.ease_factor,
      repetitions = excluded.repetitions,
      updated_at = excluded.updated_at
  `).run(slug, nextReviewStr, interval, Math.round(ease * 100) / 100, reps, now)

  return getReviewSchedule('problem', slug)!
}

/** Schedule a problem for first review (e.g. after solving it). No-op if already scheduled. */
export function ensureProblemReviewScheduled(slug: string): void {
  const existing = getReviewSchedule('problem', slug)
  if (existing) return
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  getDb().prepare(`
    INSERT OR IGNORE INTO review_schedule (type, slug, next_review, interval_days, ease_factor, repetitions, updated_at)
    VALUES ('problem', ?, ?, 1, 2.5, 0, datetime('now'))
  `).run(slug, tomorrow.toISOString().slice(0, 10))
}

/** @deprecated Use updateProblemReviewSchedule — kept for backward compatibility during migration */
export const updateReviewSchedule = updateProblemReviewSchedule
/** @deprecated Use ensureProblemReviewScheduled */
export const ensureReviewScheduled = ensureProblemReviewScheduled

// ── Migration Meta ─────────────────────────────────────────────

export function getMigrationMeta(key: string): string | null {
  const row = getDb().prepare('SELECT value FROM migration_meta WHERE key = ?').get(key) as { value: string } | undefined
  return row?.value ?? null
}

export function setMigrationMeta(key: string, value: string): void {
  getDb().prepare(`
    INSERT INTO migration_meta (key, value)
    VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(key, value)
}

// ── Bulk Migration (localStorage → SQLite) ─────────────────────

export interface MigrationData {
  solutions?: Record<string, string>
  checkboxes?: Record<string, boolean>
  settings?: Record<string, unknown>
  bookmarks?: Record<string, boolean>
  testcases?: Record<string, unknown[]>
}

/** Compute a fingerprint from the full canonical payload (sorted keys + values). */
export function migrationFingerprint(data: MigrationData): string {
  const parts: string[] = []
  for (const [k, v] of Object.entries(data.solutions ?? {}).sort(([a], [b]) => a.localeCompare(b))) {
    parts.push(`s:${k}:${typeof v === 'string' ? v : ''}`)
  }
  for (const [k, v] of Object.entries(data.checkboxes ?? {}).sort(([a], [b]) => a.localeCompare(b))) {
    parts.push(`c:${k}:${v}`)
  }
  return crypto.createHash('sha256').update(parts.join('\0')).digest('hex').slice(0, 16)
}

export function migrateFromLocalStorage(data: MigrationData, _clientImportId?: string): { imported: number; skipped: number; importId: string } {
  const db = getDb()
  // Always compute server-side — don't trust client fingerprint
  const id = migrationFingerprint(data)
  let imported = 0
  let skipped = 0

  const metaKey = `migration:${id}`
  const existing = getMigrationMeta(metaKey)
  if (existing) {
    return { imported: 0, skipped: 0, importId: id }
  }

  const tx = db.transaction(() => {
    if (data.solutions && typeof data.solutions === 'object') {
      const stmt = db.prepare(`
        INSERT INTO editor_drafts (slug, language, code, updated_at, revision)
        VALUES (?, '_legacy', ?, datetime('now'), 1)
        ON CONFLICT(slug, language) DO NOTHING
      `)
      for (const [slug, code] of Object.entries(data.solutions)) {
        if (typeof code !== 'string' || !code.trim()) { skipped++; continue }
        if (typeof slug !== 'string' || slug.length > 200) { skipped++; continue }
        const result = stmt.run(slug, code)
        if (result.changes > 0) imported++; else skipped++
      }
    }

    if (data.checkboxes && typeof data.checkboxes === 'object') {
      const stmt = db.prepare(`
        INSERT INTO user_progress (slug, language, solved, solved_at, updated_at)
        VALUES (?, '_aggregate', ?, CASE WHEN ? THEN datetime('now') ELSE NULL END, datetime('now'))
        ON CONFLICT(slug, language) DO NOTHING
      `)
      for (const [slug, val] of Object.entries(data.checkboxes)) {
        if (typeof slug !== 'string' || slug.length > 200) { skipped++; continue }
        const solved = val === true || val === ('true' as unknown)
        const result = stmt.run(slug, solved ? 1 : 0, solved ? 1 : 0)
        if (result.changes > 0) imported++; else skipped++
      }
    }

    if (data.settings && typeof data.settings === 'object') {
      const stmt = db.prepare(`
        INSERT INTO settings (key, value)
        VALUES (?, ?)
        ON CONFLICT(key) DO NOTHING
      `)
      for (const [key, val] of Object.entries(data.settings)) {
        if (typeof key !== 'string') { skipped++; continue }
        const result = stmt.run(key, JSON.stringify(val))
        if (result.changes > 0) imported++; else skipped++
      }
    }

    if (data.bookmarks && typeof data.bookmarks === 'object') {
      const stmt = db.prepare(`
        INSERT INTO settings (key, value)
        VALUES ('bookmarks', ?)
        ON CONFLICT(key) DO NOTHING
      `)
      const result = stmt.run(JSON.stringify(data.bookmarks))
      if (result.changes > 0) imported++; else skipped++
    }

    // Only mark complete after all writes succeeded
    setMigrationMeta(metaKey, new Date().toISOString())
  })

  tx()
  return { imported, skipped, importId: id }
}
