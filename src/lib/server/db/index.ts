/**
 * DevPrep SQLite database singleton.
 *
 * Lazy initialization — the database is created on first access, not at
 * module load time. This avoids initialization during SvelteKit builds
 * and test harnesses that don't need the database.
 *
 * Data location: DEVPREP_DATA_DIR env var, defaulting to ./data/ in the
 * project root. The directory is created automatically. The database file
 * is never stored under node_modules, .svelte-kit, or build/.
 */

import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import { SCHEMA_V1, SCHEMA_V3_NEW_TABLES, SCHEMA_V3_REVIEW_MIGRATION } from './schema'

export const SCHEMA_VERSION = 3

let _db: Database.Database | null = null

export function getDataDir(): string {
  return path.resolve(process.env.DEVPREP_DATA_DIR || 'data')
}

export function getDbPath(): string {
  return path.join(getDataDir(), 'devprep.sqlite')
}

export function getDb(): Database.Database {
  if (_db) return _db
  _db = initDb(getDbPath())
  return _db
}

export function initDb(dbPath: string): Database.Database {
  const dir = path.dirname(dbPath)
  fs.mkdirSync(dir, { recursive: true })

  const db = new Database(dbPath)
  try {
    db.pragma('journal_mode = WAL')
    db.pragma('synchronous = NORMAL')
    db.pragma('foreign_keys = ON')
    db.pragma('busy_timeout = 5000')

    applyMigrations(db)
  } catch (e) {
    db.close()
    throw e
  }

  return db
}

function applyMigrations(db: Database.Database): void {
  const currentVersion = db.pragma('user_version', { simple: true }) as number

  if (currentVersion > SCHEMA_VERSION) {
    throw new Error(
      `Database schema version ${currentVersion} is newer than supported version ${SCHEMA_VERSION}. ` +
      `Upgrade DevPrep or restore from a compatible backup.`
    )
  }

  if (currentVersion < 1) {
    db.exec('BEGIN')
    try {
      db.exec(SCHEMA_V1)
      db.pragma(`user_version = ${SCHEMA_VERSION}`)
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }

  if (currentVersion < 2) {
    db.exec('BEGIN')
    try {
      const subCols = db.prepare("PRAGMA table_info(submissions)").all() as Array<{ name: string }>
      if (!subCols.some(c => c.name === 'submit_nonce')) {
        db.exec('ALTER TABLE submissions ADD COLUMN submit_nonce TEXT')
      }
      db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_submissions_nonce ON submissions(submit_nonce) WHERE submit_nonce IS NOT NULL')
      const draftCols = db.prepare("PRAGMA table_info(editor_drafts)").all() as Array<{ name: string }>
      if (!draftCols.some(c => c.name === 'revision')) {
        db.exec('ALTER TABLE editor_drafts ADD COLUMN revision INTEGER NOT NULL DEFAULT 1')
      }
      db.pragma('user_version = 2')
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }

  if (currentVersion < 3) {
    db.exec('BEGIN')
    try {
      db.exec(SCHEMA_V3_NEW_TABLES)
      db.exec(SCHEMA_V3_REVIEW_MIGRATION)
      db.pragma('user_version = 3')
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
}

export function closeDb(): void {
  if (_db) {
    _db.close()
    _db = null
  }
}

/** Replace the singleton with a new connection. Used by restore. */
export function _setDb(db: Database.Database): void {
  _db = db
}

/** Reset singleton — for tests only. */
export function _resetDb(): void {
  _db = null
}
