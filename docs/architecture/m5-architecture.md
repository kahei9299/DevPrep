# M5 Architecture Specification

Technical design for the learning platform expansion. Grounded in the existing codebase; references actual files and functions. Implements the decisions in [ADR-0006](../adr/0006-learning-platform-architecture.md) and the requirements in [m5-requirements.md](../m5-requirements.md).

**Status:** Proposed. Architecture review pending.

---

## 1. Architecture Overview

### 1.1 Current Architecture (pre-M5)

```mermaid
graph TB
    subgraph Browser
        UI[SvelteKit Frontend<br/>Monaco Editor]
        LS[localStorage<br/>Code, Settings]
    end
    subgraph "Node.js Server"
        SK[SvelteKit SSR + API Routes]
        DB[(SQLite v2<br/>8 tables)]
        MR[Marker Runner]
        CP[Container Pool]
    end
    subgraph Docker
        PY[Python 3.11]
        CPP[GCC 13 / C++20]
        JV[JDK 22]
    end
    subgraph Filesystem
        PROB[problems/]
        COURSE[courses/]
        USER[~/cojudge/]
    end
    UI -->|HTTP API| SK
    UI -->|Read/Write| LS
    SK --> DB
    SK --> CP
    CP --> PY & CPP & JV
    SK --> MR
    MR --> JV
    SK -->|Read| PROB & COURSE
    SK -->|Read/Write| USER
```

### 1.2 Proposed M5 Additions

```mermaid
graph TB
    subgraph "New Routes (M5.1)"
        LH["/learn — Hub"]
        LV["/learn/[path]/[slug] — Viewer"]
    end
    subgraph "New Routes (M5.2)"
        LE["/learn/exercises/[slug]"]
    end
    subgraph "Extended"
        REV["/reviews — +type filter"]
        HOME["/ — +gateway card"]
    end
    subgraph "New API"
        LA["/api/learn/*<br/>lessons, sessions, progress"]
    end
    subgraph "New Content"
        LESS[lessons/]
        LEARN[learn/ — paths]
        TAGS[tags.json]
    end
    subgraph "New DB Tables"
        LP[lesson_progress]
        LAN[lesson_answers]
        LSS[lesson_sessions]
        EP[exercise_progress]
    end
    subgraph "Extended DB"
        RS[review_schedule<br/>+ type column]
    end
    subgraph "New Docker (M5.2)"
        DCPP[devprep-cpp:latest<br/>GCC 14 / C++23]
    end
    subgraph "New Docker (M5.3)"
        DPY[devprep-python:latest<br/>NumPy, pandas]
    end
```

### 1.3 Module Boundaries

| Module | Responsibility | Depends On |
|---|---|---|
| Lesson content resolver | Discover, load, validate lesson files | `contentPaths.ts` (extended) |
| Assessment engine | Grade MCQs, manage session state | Lesson content, SQLite |
| Lesson scheduling adapter | Map accuracy → SM-2 quality, compute intervals | SQLite `review_schedule` |
| Learning path resolver | Load path definitions, compute progress | Lesson content, SQLite |
| Tags resolver | Load `tags.json`, compute cross-links | Lesson content, problem metadata |
| Exercise runtime profile | Resolve per-exercise Docker image | Problem `metadata.json` |
| Existing judge pipeline | Run/Submit for problems and exercises | Runners, ContainerPool, Marker |

**Dependency direction:** Learning modules → content resolver → filesystem. Learning modules → SQLite DAO. Learning modules do NOT depend on the judge pipeline (except exercises in M5.2).

### 1.4 Components to Reuse, Extend, or Introduce

| Component | Action | Notes |
|---|---|---|
| `contentPaths.ts` | Extend | Add `getLessonsDir`, `getBundledLessonsDir`, `resolveLessonDir`, `listLessonSlugs`, extend `syncUserContent` |
| `schema.ts` | Extend | Add new tables to `REQUIRED_TABLES`, define SCHEMA_V3 |
| `dao.ts` | Extend | Add lesson DAO functions, lesson scheduling adapter |
| `db/index.ts` | Extend | Add v2→v3 migration in `applyMigrations` |
| `backup.ts` | Extend | Version-gate `REQUIRED_TABLES` check |
| `markdown.ts` | Reuse | `renderMarkdown`, `highlightCodeHtml`, `marked.lexer()` |
| Reviews API + page | Extend | Add `type` parameter, filter UI |
| Homepage | Extend | Add gateway card |
| `AppDialog.svelte` | Reuse | For lesson confirmation dialogs |
| `SaveStatus.svelte` | Reuse | For session save state |
| Multi-step viewer | **New** | Lesson section stepper |
| MCQ renderer | **New** | Question stem + options + feedback |
| Path sidebar | **New** | Lesson list with progress |
| Learn hub page | **New** | `/learn` route |
| Lesson viewer page | **New** | `/learn/[path]/[slug]` route |

---

## 2. Persistence

### 2.1 Schema v3 DDL

```sql
-- New tables for M5

CREATE TABLE IF NOT EXISTS lesson_progress (
  slug          TEXT NOT NULL PRIMARY KEY,
  completed     INTEGER NOT NULL DEFAULT 0,
  accuracy      REAL,
  confidence    INTEGER,
  questions_total   INTEGER,
  questions_correct INTEGER,
  completed_at  TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lesson_sessions (
  id            TEXT NOT NULL PRIMARY KEY,
  slug          TEXT NOT NULL,
  mode          TEXT NOT NULL CHECK(mode IN ('initial', 'review', 'voluntary')),
  -- Full presentation context: question IDs, types, stems, options, correctIndex,
  -- explanations, section associations, section titles. Immutable for session lifetime.
  assessment_snapshot TEXT NOT NULL,
  current_section TEXT,            -- stable section ID of current navigation position
  completed     INTEGER NOT NULL DEFAULT 0,
  final_accuracy    REAL,          -- set on completion: first-attempt correct / total
  final_confidence  INTEGER,       -- set on completion: user self-rating 1-5
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_lesson_sessions_slug ON lesson_sessions(slug);
-- At most one active (incomplete) session per lesson per mode
CREATE UNIQUE INDEX IF NOT EXISTS idx_lesson_sessions_active
  ON lesson_sessions(slug, mode) WHERE completed = 0;

CREATE TABLE IF NOT EXISTS lesson_answers (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id    TEXT NOT NULL REFERENCES lesson_sessions(id) ON DELETE CASCADE,
  slug          TEXT NOT NULL,
  question_id   TEXT NOT NULL,
  selected      INTEGER NOT NULL,
  correct       INTEGER NOT NULL,
  is_first      INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_lesson_answers_session ON lesson_answers(session_id);
CREATE INDEX IF NOT EXISTS idx_lesson_answers_slug ON lesson_answers(slug);
-- Enforce immutable first answers: at most one first answer per session per question
CREATE UNIQUE INDEX IF NOT EXISTS idx_lesson_answers_first
  ON lesson_answers(session_id, question_id) WHERE is_first = 1;

CREATE TABLE IF NOT EXISTS exercise_progress (
  slug          TEXT NOT NULL PRIMARY KEY,
  solved        INTEGER NOT NULL DEFAULT 0,
  solved_at     TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### 2.2 Review Schedule Migration

The existing `review_schedule` PK is `slug TEXT NOT NULL PRIMARY KEY`. SQLite does not support `ALTER TABLE ... DROP PRIMARY KEY`. The migration recreates the table:

```sql
-- Within the v2→v3 migration transaction
CREATE TABLE review_schedule_v3 (
  type          TEXT NOT NULL DEFAULT 'problem',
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
```

All existing data is preserved. The `type` column defaults to `'problem'` so all legacy rows retain their identity.

### 2.3 Migration Code Pattern

Following the existing pattern in `db/index.ts:applyMigrations`:

```
if (currentVersion < 3) {
  db.exec('BEGIN')
  try {
    // 1. Create new tables (lesson_progress, lesson_answers, lesson_sessions, exercise_progress)
    // 2. Recreate review_schedule with (type, slug) PK
    // 3. Update SCHEMA_VERSION
    db.pragma('user_version = 3')
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}
```

**Three scenarios covered:**
1. **Fresh v3 initialisation** (new database): `currentVersion = 0` → runs v1 schema, then v1→v2 migration, then v2→v3 migration. All tables created from scratch.
2. **v2→v3 migration** (existing database): `currentVersion = 2` → creates new lesson tables, recreates review_schedule with composite PK. Existing data preserved.
3. **Restoration of a v2 backup** into a v3 application: `validateBackup` passes (version-gated table check), restore replaces the database file, `initDb → applyMigrations` runs the v2→v3 migration on reopen, creating missing lesson tables. Existing review and submission data restored intact.

**Migration acceptance criteria:**
- All existing review rows preserved with `type='problem'`.
- `ease_factor`, `interval_days`, `repetitions` values unchanged.
- `ON CONFLICT(type, slug)` works for both problem and lesson rows.
- Existing API clients work without modification (problem-only defaults).

### 2.4 Backup Compatibility

The current `validateBackup` in `backup.ts` checks all entries in `REQUIRED_TABLES`. A v2 backup restored into a v3 application would fail because it lacks M5 tables.

**Solution:** Version-gate the required-tables check.

```
// In schema.ts
export const REQUIRED_TABLES_V2 = [
  'user_progress', 'editor_drafts', 'submissions', 'notes',
  'reflections', 'review_schedule', 'settings', 'migration_meta',
] as const

export const REQUIRED_TABLES_V3 = [
  ...REQUIRED_TABLES_V2,
  'lesson_progress', 'lesson_answers', 'lesson_sessions', 'exercise_progress',
] as const

export function getRequiredTablesForVersion(version: number) {
  return version >= 3 ? REQUIRED_TABLES_V3 : REQUIRED_TABLES_V2
}
```

In `validateBackup`: read the backup's `user_version`, then check only the tables required for that version. After restore, `initDb → applyMigrations` upgrades the schema to v3, creating any missing tables.

### 2.5 Historical Assessment Integrity

`lesson_answers` rows are immutable once written. The `session_id` foreign key ties each answer to its originating session. Historical assessment results remain interpretable after content updates or deletion. The `assessment_snapshot` in `lesson_sessions` preserves the complete question text, options, correct answers, explanations, and section associations as they were at session start. `lesson_answers` rows reference the snapshot via `session_id`, not the current content on disk. If a lesson's content is later edited or removed, completed sessions and their scores remain intact and attributable to their original grading context.

---

## 3. Assessment Session Lifecycle

### 3.1 State Machine

```mermaid
stateDiagram-v2
    [*] --> Active: startSession(slug, mode)
    Active --> Active: answerQuestion / navigateSection
    Active --> Completed: submitCompletion (atomic)
    Active --> [*]: explicitAbandon (DELETE)
    Active --> Active: resume (browser refresh / return)
    Completed --> [*]
```

**States:** `Active` (session created, questions may or may not be answered, persists across browser refreshes), `Completed` (terminal, immutable). There is no "abandoned" state — an active session persists until explicitly completed or explicitly deleted. Navigating away is a no-op; the session resumes on return.

### 3.2 Session Modes

| Mode | Trigger | Affects SR? | Affects completion? |
|---|---|---|---|
| `initial` | First time opening an uncompleted lesson | Yes — schedules first review | Yes — records accuracy |
| `review` | Opening a lesson from the review queue | Yes — updates existing schedule | No — does not overwrite initial accuracy |
| `voluntary` | Re-opening a completed lesson outside review | No | No |

### 3.3 Session Creation

1. Client requests `POST /api/learn/sessions` with `{slug, mode}`.
2. Server validates mode eligibility:
   - `initial`: only allowed if no completed initial session exists for this lesson.
   - `review`: only allowed if the lesson has a due review in `review_schedule`.
   - `voluntary`: always allowed for completed lessons.
3. Server checks for an existing incomplete session for `(slug, mode)` via the `UNIQUE(slug, mode) WHERE completed = 0` index. If found, returns it (resume with existing answers and position).
4. Otherwise, loads `lesson.json` and `content.md`. Snapshots the complete assessment context into `assessment_snapshot`: question IDs, types, stems, options (in display order), correct answer indices, explanations, section associations, section titles, section Markdown content (the rendered teaching material for each section), and active-recall prompts. This snapshot is immutable for the session's lifetime and preserves the full teaching, presentation, and grading context. Resumed sessions display the original section content and questions even if content.md or lesson.json changes later.
5. Returns `{sessionId, sections, currentSection, answeredQuestionIds}`. Graded question stems and options are included for the current and already-visited sections. `correctIndex` and `explanation` fields are **withheld** for unanswered questions — they are revealed only via the answer submission response (§3.4). For already-answered questions (on resume), the feedback is included.

**Navigation persistence:** The `current_section` column in `lesson_sessions` stores the stable section ID of the user's current position. Updated via `POST /api/learn/sessions/:id/navigate` with `{sectionId}`. On resume, the session restores the user to the last persisted section.

### 3.4 Answer Submission

1. Client sends `POST /api/learn/sessions/:id/answer` with `{questionId, selected}`.
2. Server validates within a transaction:
   - Does the session exist and have `completed = 0`? (Rejects answers to completed or deleted sessions.)
   - Is `questionId` in the session's `assessment_snapshot`?
   - Is `selected` a valid index (integer ≥ 0 and < number of options for this question in the snapshot)?
3. Server checks the `UNIQUE(session_id, question_id) WHERE is_first = 1` constraint:
   - **First answer:** Insert into `lesson_answers` with `is_first=1`. Server looks up `correctIndex` from the `assessment_snapshot` (never from the client), computes `correct = (selected === correctIndex)`. Return `{correct, correctIndex, explanation}`.
   - **Idempotent retry** (same `questionId` and same `selected` value): return the existing answer result without inserting a new row.
   - **Conflicting retry** (same `questionId` but different `selected` value): reject with `409`. First answers are immutable.
4. The `correctIndex` and `explanation` for a question are only sent to the browser in the answer submission response — never in lesson content APIs or session load responses before the question is attempted.

### 3.5 Completion

1. Client sends `POST /api/learn/sessions/:id/complete` with `{confidence}`.
2. **Atomic transaction** (all steps within a single SQLite transaction):
   a. `UPDATE lesson_sessions SET completed = 1, final_accuracy = ?, final_confidence = ?, updated_at = datetime('now') WHERE id = ? AND completed = 0` — if 0 rows affected, the session was already completed. Return the existing completion result (idempotent).
   b. Server verifies that every graded question in the `assessment_snapshot` has exactly one first answer in `lesson_answers`. If any graded question is unanswered, reject with `400 {error: "incomplete — N questions unanswered"}`.
   c. Server validates `confidence` is an integer in `[1, 5]`. Reject invalid values.
   d. Server computes accuracy from `lesson_answers` using the snapshot's graded question count: `COUNT(correct=1 AND is_first=1) / snapshot.gradedQuestionCount`. The denominator is the snapshot's total graded question count, not the number of submitted answers, ensuring accuracy is well-defined even under edge cases.
   e. Store `final_accuracy` and `final_confidence` in the session row (durable completed result).
   f. For `initial` mode: insert/update `lesson_progress` with accuracy, confidence, completed_at. Call `initializeAndScheduleLessonReview(slug, accuracy)` — this creates the review_schedule entry AND applies the accuracy-based SM-2 quality mapping (§4.2) to set the initial interval, ease factor, and repetitions in a single operation.
   g. For `review` mode: call `updateLessonReviewSchedule(slug, accuracy)` — updates the existing review_schedule entry using the accuracy-based quality mapping.
   h. For `voluntary` mode: no progress or schedule changes.
   i. Commit.
3. **Idempotency boundary:** The `completed = 0` precondition in step (a) is the authoritative guard. A concurrent tab or retry hitting the same session finds `completed = 1` and returns the existing `final_accuracy` and `final_confidence` without side effects. No completion nonce is needed.
4. **Exactly-once guarantee:** Progress updates and scheduling occur within the same transaction as the `completed = 0 → 1` transition. If the transaction fails, nothing is written. If it succeeds, the session cannot be completed again.

### 3.6 Content Changes During Active Sessions

The session's `assessment_snapshot` is frozen at creation. If lesson content changes while a session is active, the session continues with its original sections, questions, and grading criteria from the snapshot. The next new session picks up the updated content.

### 3.7 Abandonment and Reset

Navigating away leaves the session in `completed=0` state. It persists in SQLite. On next visit to the same lesson in the same mode, the existing session is resumed with its recorded answers and position. Navigating away is NOT automatic abandonment — the session persists indefinitely for later resumption.

Users can explicitly abandon an active session via `DELETE /api/learn/sessions/:id`. The server validates that the session has `completed = 0` — **completed sessions cannot be deleted through this endpoint** (return `409 {error: "cannot delete completed session"}`). Abandonment deletes the incomplete session and its associated `lesson_answers` rows (via `ON DELETE CASCADE`) without modifying existing completion records or review schedules. This allows the user to start a fresh session for the same lesson and mode.

---

## 4. Spaced Repetition

### 4.1 Existing Problem Scheduling (Updated for Typed Identity)

`updateReviewSchedule(slug, rating: 1|2|3|4)` in `dao.ts:338`. Maps ratings to SM-2 quality: `{1→1, 2→2, 3→4, 4→5}`. Custom interval rules for Again/Hard/Good/Easy. Ease floor 1.3, interval cap 365.

The scheduling logic is preserved. All existing `review_schedule` queries in `dao.ts` must be updated to include `type` in their WHERE clauses and ON CONFLICT targets:

| Current function | Updated signature | Key SQL change |
|---|---|---|
| `getReviewSchedule(slug)` | `getReviewSchedule(type, slug)` | `WHERE type = ? AND slug = ?` |
| `getAllReviewSchedules()` | unchanged (returns all, includes `type` column) | `SELECT type, slug, ...` |
| `getDueReviews(dateStr?)` | `getDueReviews(dateStr?, type?)` | optional `AND type = ?` filter |
| `getUpcomingReviews(limit?)` | `getUpcomingReviews(limit?, type?)` | optional `AND type = ?` filter |
| `updateReviewSchedule(slug, rating, ifUpdatedAt?)` | `updateProblemReviewSchedule(slug, rating, ifUpdatedAt?)` | `ON CONFLICT(type, slug)` with `type='problem'` |
| `ensureReviewScheduled(slug)` | `ensureProblemReviewScheduled(slug)` | `INSERT ... VALUES('problem', ?) ... ON CONFLICT(type, slug)` |

Existing API clients that do not specify a type default to `type='problem'`. The combined review UI on `/reviews` explicitly requests both types or filters by one.

### 4.2 Lesson Scheduling Adapter

New function `updateLessonReviewSchedule(slug, accuracy)`:

**Step 1 — Map accuracy to SM-2 quality:**

| Condition | Quality (q) |
|---|---|
| accuracy = 100% (1.0) | 5 |
| 80% ≤ accuracy < 100% | 4 |
| 60% ≤ accuracy < 80% | 3 |
| 40% ≤ accuracy < 60% | 2 |
| 20% ≤ accuracy < 40% | 1 |
| 0% ≤ accuracy < 20% | 0 |

**Step 2 — Standard SM-2 ease-factor adjustment:**

```
EF' = max(1.3, EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))
```

**Step 3 — Interval calculation:**

| Quality | Interval |
|---|---|
| q < 3 | Reset to 1 day, repetitions = 0 |
| q ≥ 3, reps = 0 | 1 day |
| q ≥ 3, reps = 1 | 6 days |
| q ≥ 3, reps ≥ 2 | round(previous_interval × EF') |

Interval capped at 365 days. This matches standard SM-2 without the custom Again/Hard/Good/Easy rules used for problems.

### 4.3 Worked Examples

**Example 1 — Perfect score on first completion:**
- Accuracy: 100% → q=5. EF = 2.5 + (0.1 - 0×0.1) = 2.6. Interval = 1 day. Reps = 1.
- First review (100% again): q=5. EF = 2.6 + 0.1 = 2.7. Interval = 6 days. Reps = 2.
- Second review (80%): q=4. EF = 2.7 + (0.1 - 1×0.1) = 2.7. Interval = round(6 × 2.7) = 16 days. Reps = 3.

**Example 2 — Low score, then recovery:**
- Accuracy: 33% → q=1. EF = 2.5 + (0.1 - 4×(0.08 + 4×0.02)) = 2.5 + (0.1 - 4×0.16) = 2.5 - 0.54 = 1.96. Interval = 1 day. Reps = 0.
- Review (100%): q=5. EF = 1.96 + 0.1 = 2.06. Interval = 1 day. Reps = 1.
- Review (100%): q=5. EF = 2.06 + 0.1 = 2.16. Interval = 6 days. Reps = 2.

**Example 3 — Total failure:**
- Accuracy: 0% → q=0. EF = 2.5 + (0.1 - 5×(0.08 + 5×0.02)) = 2.5 + (0.1 - 5×0.18) = 2.5 - 0.8 = 1.70. Interval = 1 day. Reps = 0.

### 4.4 Review Queue Queries

All existing review queries gain a `type` filter:

```sql
-- Due reviews (all types)
SELECT * FROM review_schedule WHERE next_review <= ? ORDER BY next_review ASC

-- Due reviews (problems only — existing behavior)
SELECT * FROM review_schedule WHERE type = 'problem' AND next_review <= ?

-- Due reviews (lessons only)
SELECT * FROM review_schedule WHERE type = 'lesson' AND next_review <= ?
```

The `/reviews` page reads a `type` query parameter for filtering. Default shows all.

### 4.5 Voluntary Practice

Voluntary sessions (`mode='voluntary'`) record answers in `lesson_answers` for analytics but do not call any scheduling function. The existing `lesson_progress.accuracy` and `review_schedule` row remain unchanged.

---

## 5. Content Discovery

### 5.1 Filesystem Layout

```
<content-root>/
├── problems/<slug>/          # Existing problems + exercises
│   ├── metadata.json
│   ├── Marker.java
│   └── ...
├── courses/<courseId>/        # Existing course definitions
│   └── courseinfo.json
├── lessons/<slug>/            # NEW — lesson content
│   ├── lesson.json
│   └── content.md
├── learn/<pathId>/            # NEW — learning path definitions
│   └── pathinfo.json
└── tags.json                  # NEW — canonical tag list
```

Bundled equivalents live in the repo root: `lessons/`, `learn/`, `tags.json`.

### 5.2 Content Resolution

Extends `contentPaths.ts` with parallel functions:

| Function | Purpose |
|---|---|
| `getLessonsDir()` | `<content-root>/lessons/` |
| `getBundledLessonsDir()` | `<repo>/lessons/` |
| `resolveLessonDir(slug)` | User first, bundled fallback |
| `resolveLessonFile(slug, file)` | Same pattern as `resolveProblemFile` |
| `listLessonSlugs()` | Union of user + bundled lesson dirs |
| `getLearnPathsDir()` | `<content-root>/learn/` |
| `resolvePathFile(pathId, file)` | User first, bundled fallback |

**Coherent unit resolution:** Both `lesson.json` and `content.md` are resolved from the same directory. If the user directory has a `lesson.json` but no `content.md`, the lesson is loaded entirely from the user directory (no mixed sourcing). Missing files produce a validation diagnostic, not a silent fallback.

**Unavailable content:** If a lesson slug appears in a path definition but the lesson files don't exist on disk, the path progress excludes it and the UI shows it as unavailable. If a user has progress for a lesson whose content was later removed, the progress record is preserved (orphaned but harmless) and excluded from active display.

### 5.3 Seed Manifest Integration

`syncUserContent()` in `contentPaths.ts` currently collects files from `problems/` and `courses/`. Extend `collectBundledFiles()` to also scan `lessons/`, `learn/`, and `tags.json`. The same pristine-copy auto-update and edit-preservation semantics apply.

**Coherent lesson sync:** `lesson.json` and `content.md` are treated as a coherent unit for sync purposes. If **either** file in a lesson directory has been user-modified (hash differs from the seed manifest), the **entire** lesson is preserved as-is — the pristine file is NOT auto-updated independently. Instead, a diagnostic is reported: "Upstream update available for lesson `<slug>` — user modifications detected, automatic update skipped." This prevents silently combining updated questions with stale prose (or vice versa). To accept the upstream update, the user resets the lesson via the existing content management UI, which replaces both files from the bundled copy.

### 5.4 Content Validation

A validation function `validateLesson(slug)` returns structured results with severity levels.

**Hard errors** (lesson is rejected — not loaded, not shown in paths):
- `lesson.json` missing or not valid JSON.
- `content.md` missing or empty.
- Missing required fields in `lesson.json` (see content specification).
- Invalid or unknown question `type`.
- Duplicate question or section IDs.
- `correctIndex` out of range for the question's options array.
- Question references a non-existent section ID.
- Zero objectively graded questions.
- Zero active-recall prompts.
- Tags not found in canonical `tags.json`.

**Warnings** (lesson loads but flagged for review):
- Unresolved cross-link targets (`relatedProblems`/`relatedLessons` referencing non-existent slugs).
- Advisory educational quality issues (fewer than 3 questions, no code examples in a code-related topic).

Bundled content must pass with zero hard errors before release. Invalid user content with hard errors logs diagnostics and skips the lesson (does not crash). Warnings are reported but do not prevent loading.

**Machine-readable output:** Validation tooling produces JSON output (`{slug, errors: [...], warnings: [...]}`) for CI integration and automated content pipelines.

### 5.5 Path Traversal Protection

All slug parameters pass through `isSafeSegment()` (existing in `contentPaths.ts`): rejects empty, `.`, `..`, `/`, `\`, `\0`. Applied to lesson slugs, path IDs, and file names.

### 5.6 Markdown Rendering

Lesson `content.md` is rendered using the existing `renderMarkdown()` from `src/lib/utils/markdown.ts`. Code blocks get syntax highlighting via `highlightCodeHtml()` (35+ languages, no external dependency).

**H2 section splitting** is defined in the [content specification](m5-content-specification.md) §5. The implementation uses `marked.lexer()` to tokenise the Markdown, grouping tokens by `type: 'heading', depth: 2` boundaries. The assumption that this correctly handles `##` inside fenced code blocks requires unit test verification (see §10.2).

**Safe rendering:** The `marked` library does NOT provide built-in sanitisation — it renders Markdown to HTML faithfully, including any embedded raw HTML. All lesson-controlled Markdown must be explicitly sanitised before rendering to the DOM, including lesson prose, question stems, explanations, and active-recall reference answers. Specifically:
- Strip or escape raw HTML tags except an allowlist: `<details>`, `<summary>`, `<code>`, `<pre>`, `<strong>`, `<em>`, `<ul>`, `<ol>`, `<li>`, `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>`, `<br>`, `<hr>`, `<p>`, `<blockquote>`.
- Reject unsafe link schemes (`javascript:`, `data:`, `vbscript:`). Allow `http:`, `https:`, `#` (anchors).
- Strip `<script>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, event handler attributes (`onclick`, `onerror`, etc.).
- `<details>/<summary>` tags are supported for deep-dive expandable sections.
This applies to both bundled and user-supplied lesson content. The implementation must use an explicit sanitisation pass (e.g., DOMPurify or a server-side equivalent), not rely on `marked`'s rendering pipeline for safety.

---

## 6. Frontend and Navigation

### 6.1 Route Structure

| Route | File | M5 Phase |
|---|---|---|
| `/learn` | `src/routes/learn/+page.svelte` | M5.1 |
| `/learn/[path]/[slug]` | `src/routes/learn/[path]/[slug]/+page.svelte` | M5.1 |
| `/learn/exercises/[slug]` | `src/routes/learn/exercises/[slug]/+page.svelte` | M5.2 |

### 6.2 Learning Hub (`/learn`)

Server data: list of path definitions + per-path progress from `lesson_progress` table.

**UI structure:**
- Path cards (one per domain), each showing: title, topic count, completion percentage, lessons-due-for-review count, average score.
- Click a card → expand to topic-level breakdown with per-topic checkmarks.
- Click a topic → navigate to the first incomplete lesson in that topic.

**Progress calculation:** `completed lessons / total available validated lessons` per path. Only counts lessons whose slug appears in a path definition AND exists on disk.

### 6.3 Lesson Viewer (`/learn/[path]/[slug]`)

**Layout:** Two-column. Left: collapsible path progress sidebar. Right: lesson content area.

**Path sidebar** (modelled on cheatsheets page sidebar):
- Lists all lessons in the current path, grouped by topic.
- Checkmarks for completed lessons.
- Current lesson highlighted.
- Click to jump to any lesson.

**Content area:**
- Multi-step stepper: one H2 section at a time.
- Section navigation: Back / Next buttons.
- After each section's content: its associated graded questions and active-recall prompts.
- MCQ rendering: question stem (may contain code blocks), 4 options, select to answer.
- Immediate feedback on answer: green/red highlight + explanation.
- Active-recall prompts: collapsible "Think about this" block with reveal button.
- Completion screen: accuracy %, confidence slider (1-5), "Next Lesson" / "Back to Path" buttons.

**New components:**
- `LessonStepper.svelte` — section navigation, step indicator.
- `McqQuestion.svelte` — question stem, options, feedback.
- `ActiveRecallPrompt.svelte` — collapsible prompt with reveal.
- `PathSidebar.svelte` — lesson list with progress.
- `LessonCompletion.svelte` — score display, confidence, navigation.

### 6.4 Review Queue Integration

The existing `/reviews` page (`src/routes/reviews/+page.svelte`) is extended:

- Filter tabs: All / Coding Problems / Lessons. Controlled by a query parameter `?type=`.
- Lesson review items render differently from problems: clicking opens the lesson in review mode (questions only).
- The 4-button rating UI (Again/Hard/Good/Easy) is shown only for problems. Lesson reviews auto-score from accuracy — no manual rating buttons.
- After lesson review completion, the page refreshes via `invalidateAll()` (existing pattern).

### 6.5 Search Extension

The existing client-side search in `+page.svelte` uses a lazy statement index loaded from `/api/course-statements`. Lesson search follows the same pattern:

- New API: `GET /api/learn/lesson-index?path=<id>` returns `{titles: Record<slug, string>, descriptions: Record<slug, string>}`.
- On first search keystroke in the `/learn` context, fetch the index.
- Results grouped: "Coding Problems (N)" / "Lessons (N)".
- The `/learn` hub has its own search bar. The homepage search links to `/learn` search results.

### 6.6 Homepage Gateway Card

Add a card to the existing feature-nav section of `+page.svelte` (around line 2207, alongside Practice/Reviews/Cheatsheets links):

- Title: "Learning Paths"
- Subtitle: aggregate progress (e.g., "12/51 lessons complete")
- Link: `/learn`

### 6.7 Loading, Empty, and Error States

Following the existing inline pattern (no global error boundary):
- **Loading:** `{#if loading}` skeleton or spinner, `aria-busy=true`.
- **Empty:** "No lessons available" / "No reviews due" with contextual CTA.
- **Error:** `{#if error}` inline error message with retry option. Invalid lesson content shows a diagnostic, not a crash.

### 6.8 Regression Prevention

The M5 routes are purely additive. No existing routes are modified structurally. The two extensions (reviews filter, homepage card) are behind `{#if}` guards that degrade gracefully if lesson data is unavailable.

---

## 7. API Contracts

### 7.1 Lesson Content APIs

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/learn/lessons` | List all available lessons (slug, title, difficulty, tags) |
| GET | `/api/learn/lessons/:slug` | Load lesson content (metadata + rendered sections + question stems/options — **excludes** `correctIndex` and `explanation` for graded questions) |
| GET | `/api/learn/paths` | List all learning paths with progress |
| GET | `/api/learn/paths/:id` | Load path definition with per-lesson progress |
| GET | `/api/learn/lesson-index?path=:id` | Lazy search index for a path |
| GET | `/api/learn/tags` | Load canonical tag list |

### 7.2 Session APIs

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/learn/sessions` | Create or resume a session `{slug, mode}` (validates mode eligibility) |
| GET | `/api/learn/sessions/:id` | Load session state (questions without correctIndex/explanation) |
| POST | `/api/learn/sessions/:id/answer` | Submit answer `{questionId, selected}` → returns `{correct, correctIndex, explanation}` |
| POST | `/api/learn/sessions/:id/navigate` | Persist navigation position `{sectionId}` |
| POST | `/api/learn/sessions/:id/complete` | Complete session `{confidence}` — server computes accuracy |
| DELETE | `/api/learn/sessions/:id` | Explicitly abandon incomplete session (see §3.7) |

### 7.3 Progress APIs

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/learn/progress` | All lesson progress |
| GET | `/api/learn/progress/:slug` | Single lesson progress |
| GET | `/api/learn/exercise-progress` | All exercise progress |

### 7.4 Review API Extension

The existing `/api/reviews` gains a `type` query parameter:

```
GET /api/reviews?type=problem  — existing behavior
GET /api/reviews?type=lesson   — lesson reviews only
GET /api/reviews               — all types (default for existing clients: type=problem)
POST /api/reviews              — problems only: {slug, rating, ifUpdatedAt}
```

POST `/api/reviews` accepts problem ratings only (the existing 1-4 rating system). **Lesson review scheduling is not exposed via the review API.** Lesson schedule updates occur exclusively within the session completion transaction (§3.5) — when a review-mode session completes, the server computes accuracy from `lesson_answers` and applies the lesson scheduling adapter (§4.2) atomically. This prevents client-supplied accuracy values from bypassing the server-owned grading pipeline.

Existing API clients continue to work unchanged (problem-only POST, no `type` field needed).

### 7.5 Validation and Error Behaviour

- All slug/path parameters validated via `isSafeSegment()`.
- Missing lessons return `404 {error: "Lesson not found"}`.
- Invalid session operations return `409 {error: "..."}` (conflicting answer for already-answered question, mode ineligible).
- Malformed requests return `400 {error: "..."}`.
- Responses follow the existing `json()` pattern from SvelteKit.

### 7.6 Idempotency and Concurrency

- **Session creation** is idempotent: same `(slug, mode)` returns the existing incomplete session via the `UNIQUE(slug, mode) WHERE completed = 0` index.
- **Answer submission** is idempotent for the same `(sessionId, questionId, selected)`: returns the existing answer. A different `selected` value for an already-answered question is rejected with 409.
- **Session completion** is idempotent: the `UPDATE ... WHERE completed = 0` conditional ensures at most one completion. Retries and concurrent tabs receive the existing completion result (`final_accuracy`, `final_confidence`) without side effects.
- **Problem review scheduling** uses optimistic concurrency via `ifUpdatedAt` (existing pattern preserved).

---

## 8. Exercise Execution (M5.2)

### 8.1 Runtime Profile Abstraction

Exercises declare a runtime profile in `metadata.json`:

```json
{
  "id": "implement-ring-buffer",
  "type": "exercise",
  "runtime": "cpp23",
  ...
}
```

A profile registry maps names to Docker configuration:

```typescript
const RUNTIME_PROFILES: Record<string, { image: string, compileFlags?: string }> = {
  'cpp20':  { image: 'gcc:13',               compileFlags: '-std=c++20 -O2' },
  'cpp23':  { image: 'devprep-cpp:latest',    compileFlags: '-std=c++23 -O2' },
  'python': { image: 'python:3.11-slim' },
  'python-quant': { image: 'devprep-python:latest' },
}
```

Problems without a `runtime` field use the existing hardcoded image for their language.

### 8.2 Runner Dispatch Modification

The switch statement in `executeRun`/`executeSubmit` (`src/routes/api/run/+server.ts`, `src/routes/api/submit/+server.ts`) currently selects runners by language string. For exercises:

1. Read `metadata.json`.
2. If `type === 'exercise'` and `runtime` is defined, resolve the profile.
3. Pass the resolved image to the runner constructor (new optional parameter).
4. The runner uses this image instead of its default.

`ContainerPool` already keys by image string — a new image automatically gets its own pool lane.

### 8.3 Security and Isolation

`containerConfig.ts:cojudgeHostConfig()` applies to all containers regardless of image. Exercise containers get the same 512MB/1CPU/256PIDs/NetworkMode:none/CapDrop:ALL/no-new-privileges limits. No weakening.

### 8.4 Marker Compatibility

Exercises use `Marker.java` just like problems. The marker cache hash includes the Java image tag (`alpine/java:22-jdk`), which doesn't change for exercises — only the user-code execution image changes. The marker always runs in the standard Java container.

### 8.5 Offline Preparation

`scripts/prepare-offline.sh` gains entries for custom images:

```bash
# Build from controlled Dockerfiles — do not pull these local tags from a public registry
docker build -t devprep-cpp:latest docker/devprep-cpp/
docker build -t devprep-python:latest docker/devprep-python/
```

Dockerfiles for custom images live in `docker/devprep-cpp/` and `docker/devprep-python/`.

### 8.6 Exercise Progress

Exercise completion is tracked in `exercise_progress`, separate from `lesson_progress`. Exercises are excluded from coding practice selection (the existing practice system filters by course membership; exercises are not in any NeetCode course). Exercises are also excluded from coding-course statistics.

### 8.7 Design Gates for M5.2/M5.3

The following requirements are documented now. Their implementation is deferred to the corresponding milestones.

1. **Runtime profile completeness.** `RUNTIME_PROFILES` (§8.1) must govern language, Docker image, compiler standard, compiler flags, and relevant cache identity — not only image selection. Compiler standard and flags must be part of the cache key to prevent stale cached artefacts when flags change.
2. **Run/submit consistency.** Both `executeRun` and `executeSubmit` must resolve the same allowlisted runtime profile from the same `metadata.json` field. A mismatch would produce inconsistent results between Run and Submit.
3. **Environment override preservation.** The existing `COJUDGE_CPP_IMAGE` environment variable is preserved for ordinary coding problems. Exercise runtime profiles are a separate code path that does not interact with the env var.
4. **ContainerPool consistency.** `acquire()`, `release()`, and `cleanupStale()` must all use the profile's resolved image consistently. Verify that `cleanupStale()` does not destroy exercise containers pooled under a different image key than the one used at release time.
5. **Controlled image builds.** Custom Docker images (`devprep-cpp`, `devprep-python`) must be built from controlled Dockerfiles in `docker/`. `prepare-offline.sh` builds from the Dockerfile if the image doesn't exist locally — do not pull these local image tags from a public registry as a fallback.
6. **Offline verification.** Verify prepared installations can execute exercises entirely offline after `prepare-offline.sh` completes.
7. **Exercise isolation from coding workflows.** Exercise submissions must not contaminate normal problem solved state, review schedules, course statistics, or practice sessions. Enforced by: (a) `type: "exercise"` in `metadata.json`, (b) exercise progress in a separate `exercise_progress` table, (c) practice/course queries filtering by type.

---

## 9. Testing and Verification Strategy

### 9.1 Unit Tests (Vitest)

| Area | Tests | Pattern |
|---|---|---|
| Schema v3 migration | Migration creates tables, preserves review data, handles re-run | In-memory SQLite, `_setDb()` |
| Lesson DAO | CRUD for progress, answers, sessions | In-memory SQLite |
| Lesson scheduling adapter | All 6 quality values, ease floor, interval cap, worked examples | Pure function tests |
| Assessment session lifecycle | Create, resume, answer (first/idempotent/conflict), complete, concurrent complete, abandon, mode eligibility | In-memory SQLite |
| Content validation | Valid lesson, missing fields, invalid tags, missing questions | Fixture files in test dir |
| Content resolution | Bundled fallback, user override, coherent unit, missing file | Mock filesystem |
| H2 section splitting | Normal sections, `##` inside code fences, empty sections | Pure function tests |
| MCQ grading | Correct, incorrect, all question types | Pure function tests |
| Review type filter | Due queries with type=problem/lesson/all | In-memory SQLite |
| Runtime profile resolution | Known profile, unknown profile, missing field | Pure function tests |

### 9.2 Integration Tests

| Area | Tests |
|---|---|
| Session persistence | Create session → restart server → resume session |
| Backup/restore with v3 | Create v3 backup → validate → restore → verify tables and data |
| v2 backup restore into v3 | Restore v2 backup → migration runs → lesson tables created |
| Cross-link resolution | Lesson with relatedProblems → verify links resolve |

### 9.3 E2E Tests (Playwright)

| Area | Tests |
|---|---|
| Learn hub | Navigate to /learn, verify paths displayed, progress shown |
| Lesson viewer | Open lesson, step through sections, answer questions, complete |
| Review flow | Complete lesson → verify appears in /reviews → complete review |
| Search | Search for a lesson from homepage or /learn |

### 9.4 Existing Regression

All existing tests must continue to pass:
- `npm test` (395+ unit tests).
- `npm run build` (production build).
- `npm run check` (TypeScript/Svelte).
- Judge verification (`scripts/verify-judge.mjs`) — 78/78.
- Security tests (`tests/judge/security-verification.mjs`).

### 9.5 Acceptance Criteria Mapping

Each M5.1 engineering deliverable maps to at least one test:
- Assessment engine → MCQ grading unit tests + session lifecycle tests.
- Session persistence → integration test with server restart.
- SM-2 integration → scheduling adapter unit tests with worked examples.
- Review integration → review type filter unit tests + E2E flow.
- Search → E2E search test.
- Backup compatibility → v2 restore integration test.

---

## 10. Risks and Trade-offs

### 10.1 Confirmed Limitations

| Limitation | Impact | Mitigation |
|---|---|---|
| `review_schedule` PK change requires table recreation | Migration is slower on large review tables | Table is small (at most hundreds of rows for single user). One-time migration. |
| `REQUIRED_TABLES` gates backup validation | v2 backups fail validation against v3 required tables | Version-gated check (§2.4). |
| No global nav component | M5 nav links must be added inline in each relevant page | Consistent with codebase convention. Future refactor optional. |
| Practice sessions use localStorage, lesson sessions use SQLite | Inconsistent persistence model across features | Lessons need durability guarantees practice doesn't. Acceptable divergence. |
| `marked.lexer()` section splitting untested on edge cases | Unusual Markdown (nested fences, HTML blocks) might mis-split | Validate at build time; authored content is controlled. |

### 10.2 Assumptions Requiring Verification

| Assumption | Verification |
|---|---|
| `marked.lexer()` correctly handles `##` inside triple-backtick fences | Write a unit test with the specific pattern before building the renderer. |
| GCC 14 Docker image exists and builds on target platforms (macOS ARM64, Linux x86) | Build the Dockerfile and test on both architectures before M5.2. |
| `better-sqlite3` table recreation (DROP + RENAME) preserves indexes | Verify in a migration test. The DDL re-creates indexes explicitly. |
| `marked` default sanitization is sufficient for lesson Markdown | Verify that raw HTML and unsafe links are stripped. Write a unit test with `<script>`, `javascript:`, and `<details>` inputs. |

### 10.3 Key Trade-offs

| Trade-off | Decision | Rationale |
|---|---|---|
| Two scheduling policies in one table vs. separate tables | One table, two code paths | Unified review queue; type filter is simpler than cross-table queries. |
| Server-side session persistence vs. localStorage | Server-side (SQLite) | Durability guarantee consistent with M3 architecture. |
| Per-exercise metadata runtime field vs. directory convention | Metadata field | Explicit, inspectable, doesn't require filesystem structure changes. |
| Extending `contentPaths.ts` vs. new module | Extend existing | Maintains single source of truth for content resolution. Keep module cohesive. |
| `marked.lexer()` for splitting vs. regex | `marked.lexer()` | Correct handling of code fences. Regex would require complex state tracking. |
