/** Schema SQL — embedded as strings so they work after SvelteKit bundles server code. */

export const REQUIRED_TABLES_V2 = [
  'user_progress', 'editor_drafts', 'submissions', 'notes',
  'reflections', 'review_schedule', 'settings', 'migration_meta',
] as const

export const REQUIRED_TABLES_V3 = [
  ...REQUIRED_TABLES_V2,
  'lesson_progress', 'lesson_sessions', 'lesson_answers', 'exercise_progress',
] as const

/** @deprecated Use getRequiredTablesForVersion instead */
export const REQUIRED_TABLES = REQUIRED_TABLES_V2

export function getRequiredTablesForVersion(version: number): readonly string[] {
  return version >= 3 ? REQUIRED_TABLES_V3 : REQUIRED_TABLES_V2
}

export const SCHEMA_V1 = `
CREATE TABLE IF NOT EXISTS user_progress (
  slug       TEXT NOT NULL,
  language   TEXT NOT NULL,
  solved     INTEGER NOT NULL DEFAULT 0,
  solved_at  TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (slug, language)
);

CREATE TABLE IF NOT EXISTS editor_drafts (
  slug       TEXT NOT NULL,
  language   TEXT NOT NULL,
  code       TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  revision   INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (slug, language)
);

CREATE TABLE IF NOT EXISTS submissions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  slug        TEXT NOT NULL,
  language    TEXT NOT NULL,
  code        TEXT NOT NULL,
  is_run      INTEGER NOT NULL DEFAULT 0,
  verdict     TEXT NOT NULL,
  total_tests INTEGER,
  passed_tests INTEGER,
  execution_ms REAL,
  memory_kb   REAL,
  submit_nonce TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_submissions_slug ON submissions(slug);
CREATE INDEX IF NOT EXISTS idx_submissions_slug_lang ON submissions(slug, language);
CREATE UNIQUE INDEX IF NOT EXISTS idx_submissions_nonce ON submissions(submit_nonce) WHERE submit_nonce IS NOT NULL;

CREATE TABLE IF NOT EXISTS notes (
  slug       TEXT NOT NULL PRIMARY KEY,
  content    TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reflections (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  slug        TEXT NOT NULL,
  approach    TEXT,
  mistakes    TEXT,
  takeaways   TEXT,
  time_complexity TEXT,
  space_complexity TEXT,
  confidence  INTEGER,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_reflections_slug ON reflections(slug);

CREATE TABLE IF NOT EXISTS review_schedule (
  slug        TEXT NOT NULL PRIMARY KEY,
  next_review TEXT,
  interval_days INTEGER NOT NULL DEFAULT 1,
  ease_factor REAL NOT NULL DEFAULT 2.5,
  repetitions INTEGER NOT NULL DEFAULT 0,
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT NOT NULL PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS migration_meta (
  key   TEXT NOT NULL PRIMARY KEY,
  value TEXT NOT NULL
);
`

export const SCHEMA_V3_NEW_TABLES = `
CREATE TABLE IF NOT EXISTS lesson_progress (
  slug              TEXT NOT NULL PRIMARY KEY,
  completed         INTEGER NOT NULL DEFAULT 0,
  accuracy          REAL,
  confidence        INTEGER,
  questions_total   INTEGER,
  questions_correct INTEGER,
  completed_at      TEXT,
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lesson_sessions (
  id                TEXT NOT NULL PRIMARY KEY,
  slug              TEXT NOT NULL,
  mode              TEXT NOT NULL CHECK(mode IN ('initial', 'review', 'voluntary')),
  assessment_snapshot TEXT NOT NULL,
  current_section   TEXT,
  completed         INTEGER NOT NULL DEFAULT 0,
  final_accuracy    REAL,
  final_confidence  INTEGER,
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_lesson_sessions_slug ON lesson_sessions(slug);
CREATE UNIQUE INDEX IF NOT EXISTS idx_lesson_sessions_active
  ON lesson_sessions(slug, mode) WHERE completed = 0;

CREATE TABLE IF NOT EXISTS lesson_answers (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id  TEXT NOT NULL REFERENCES lesson_sessions(id) ON DELETE CASCADE,
  slug        TEXT NOT NULL,
  question_id TEXT NOT NULL,
  selected    INTEGER NOT NULL,
  correct     INTEGER NOT NULL,
  is_first    INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_lesson_answers_session ON lesson_answers(session_id);
CREATE INDEX IF NOT EXISTS idx_lesson_answers_slug ON lesson_answers(slug);
CREATE UNIQUE INDEX IF NOT EXISTS idx_lesson_answers_first
  ON lesson_answers(session_id, question_id) WHERE is_first = 1;

CREATE TABLE IF NOT EXISTS exercise_progress (
  slug        TEXT NOT NULL PRIMARY KEY,
  solved      INTEGER NOT NULL DEFAULT 0,
  solved_at   TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
`

export const SCHEMA_V3_REVIEW_MIGRATION = `
CREATE TABLE review_schedule_v3 (
  type          TEXT NOT NULL DEFAULT 'problem' CHECK(type IN ('problem', 'lesson')),
  slug          TEXT NOT NULL,
  next_review   TEXT,
  interval_days INTEGER NOT NULL DEFAULT 1,
  ease_factor   REAL NOT NULL DEFAULT 2.5,
  repetitions   INTEGER NOT NULL DEFAULT 0,
  updated_at    TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (type, slug)
);

INSERT INTO review_schedule_v3 (type, slug, next_review, interval_days, ease_factor, repetitions, updated_at)
  SELECT 'problem', slug, next_review, interval_days, ease_factor, repetitions, updated_at
  FROM review_schedule;

DROP TABLE review_schedule;
ALTER TABLE review_schedule_v3 RENAME TO review_schedule;
`
