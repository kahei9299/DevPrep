/**
 * Data access layer for all M3 SQLite operations.
 * Thin wrappers over prepared statements — no abstraction layers.
 */

import { getDb } from './index'

// ── Editor Drafts ──────────────────────────────────────────────

export function upsertDraft(slug: string, language: string, code: string): void {
  getDb().prepare(`
    INSERT INTO editor_drafts (slug, language, code, updated_at)
    VALUES (?, ?, ?, datetime('now'))
    ON CONFLICT(slug, language) DO UPDATE SET
      code = excluded.code,
      updated_at = excluded.updated_at
    WHERE excluded.code != editor_drafts.code
  `).run(slug, language, code)
}

export function getDraft(slug: string, language: string): string | null {
  const row = getDb().prepare(
    'SELECT code FROM editor_drafts WHERE slug = ? AND language = ?'
  ).get(slug, language) as { code: string } | undefined
  return row?.code ?? null
}

export function getAllDrafts(slug: string): Array<{ language: string; code: string; updated_at: string }> {
  return getDb().prepare(
    'SELECT language, code, updated_at FROM editor_drafts WHERE slug = ? ORDER BY language'
  ).all(slug) as Array<{ language: string; code: string; updated_at: string }>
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

/** Aggregate: set solved across all languages (for checkbox compat). */
export function setAggregateSolved(slug: string, solved: boolean): void {
  if (solved) {
    // Mark as solved with a special '_aggregate' language for legacy compat
    setSolved(slug, '_aggregate', true)
  } else {
    // Remove all solved records for this slug
    getDb().prepare('UPDATE user_progress SET solved = 0, solved_at = NULL, updated_at = datetime(\'now\') WHERE slug = ?').run(slug)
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
  created_at: string
}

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
}): number {
  const result = getDb().prepare(`
    INSERT INTO submissions (slug, language, code, is_run, verdict, total_tests, passed_tests, execution_ms, memory_kb)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    params.slug,
    params.language,
    params.code,
    params.is_run ? 1 : 0,
    params.verdict,
    params.total_tests ?? null,
    params.passed_tests ?? null,
    params.execution_ms ?? null,
    params.memory_kb ?? null
  )
  return Number(result.lastInsertRowid)
}

export function getSubmissions(slug: string, limit = 50, offset = 0): SubmissionRecord[] {
  return getDb().prepare(
    'SELECT * FROM submissions WHERE slug = ? ORDER BY created_at DESC LIMIT ? OFFSET ?'
  ).all(slug, limit, offset) as SubmissionRecord[]
}

export function getSubmission(id: number): SubmissionRecord | null {
  return (getDb().prepare('SELECT * FROM submissions WHERE id = ?').get(id) as SubmissionRecord) ?? null
}

export function getSubmissionCount(slug: string): number {
  const row = getDb().prepare('SELECT COUNT(*) as count FROM submissions WHERE slug = ?').get(slug) as { count: number }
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

export function migrateFromLocalStorage(data: MigrationData): { imported: number; skipped: number } {
  const db = getDb()
  let imported = 0
  let skipped = 0

  const tx = db.transaction(() => {
    // Solutions → editor_drafts
    // Legacy solutions have no language info — store as '_legacy'
    if (data.solutions && typeof data.solutions === 'object') {
      const stmt = db.prepare(`
        INSERT INTO editor_drafts (slug, language, code, updated_at)
        VALUES (?, '_legacy', ?, datetime('now'))
        ON CONFLICT(slug, language) DO NOTHING
      `)
      for (const [slug, code] of Object.entries(data.solutions)) {
        if (typeof code !== 'string' || !code.trim()) { skipped++; continue }
        if (typeof slug !== 'string' || slug.length > 200) { skipped++; continue }
        const result = stmt.run(slug, code)
        if (result.changes > 0) imported++; else skipped++
      }
    }

    // Checkboxes → user_progress
    if (data.checkboxes && typeof data.checkboxes === 'object') {
      const stmt = db.prepare(`
        INSERT INTO user_progress (slug, language, solved, solved_at, updated_at)
        VALUES (?, '_aggregate', ?, ${`CASE WHEN ? THEN datetime('now') ELSE NULL END`}, datetime('now'))
        ON CONFLICT(slug, language) DO NOTHING
      `)
      for (const [slug, val] of Object.entries(data.checkboxes)) {
        if (typeof slug !== 'string' || slug.length > 200) { skipped++; continue }
        const solved = val === true || val === 'true' as unknown
        const result = stmt.run(slug, solved ? 1 : 0, solved ? 1 : 0)
        if (result.changes > 0) imported++; else skipped++
      }
    }

    // Settings → settings table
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

    // Bookmarks → settings as a single key
    if (data.bookmarks && typeof data.bookmarks === 'object') {
      const stmt = db.prepare(`
        INSERT INTO settings (key, value)
        VALUES ('bookmarks', ?)
        ON CONFLICT(key) DO NOTHING
      `)
      const result = stmt.run(JSON.stringify(data.bookmarks))
      if (result.changes > 0) imported++; else skipped++
    }

    setMigrationMeta('localStorage_migrated', new Date().toISOString())
    setMigrationMeta('localStorage_version', '1')
  })

  tx()
  return { imported, skipped }
}
