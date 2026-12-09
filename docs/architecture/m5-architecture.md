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

CREATE TABLE IF NOT EXISTS lesson_answers (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id    TEXT NOT NULL,
  slug          TEXT NOT NULL,
  question_id   TEXT NOT NULL,
  selected      INTEGER NOT NULL,
  correct       INTEGER NOT NULL,
  is_first      INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_lesson_answers_session ON lesson_answers(session_id);
CREATE INDEX IF NOT EXISTS idx_lesson_answers_slug ON lesson_answers(slug);

CREATE TABLE IF NOT EXISTS lesson_sessions (
  id            TEXT NOT NULL PRIMARY KEY,
  slug          TEXT NOT NULL,
  mode          TEXT NOT NULL CHECK(mode IN ('initial', 'review', 'voluntary')),
  question_snapshot TEXT NOT NULL,
  answers_json  TEXT NOT NULL DEFAULT '{}',
  current_section TEXT,
  completed     INTEGER NOT NULL DEFAULT 0,
  completion_nonce TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_lesson_sessions_slug ON lesson_sessions(slug);
CREATE UNIQUE INDEX IF NOT EXISTS idx_lesson_sessions_nonce
  ON lesson_sessions(completion_nonce) WHERE completion_nonce IS NOT NULL;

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

`lesson_answers` rows are immutable once written. The `session_id` foreign key ties each answer to its originating session. `lesson_sessions.question_snapshot` preserves the question set at session-start time. Subsequent content updates do not alter recorded scores.

---

## 3. Assessment Session Lifecycle

### 3.1 State Machine

```mermaid
stateDiagram-v2
    [*] --> Created: startSession(slug, mode)
    Created --> InProgress: answerQuestion(questionId, selected)
    InProgress --> InProgress: answerQuestion / navigateSection
    InProgress --> Completing: allQuestionsAnswered + submitCompletion
    Completing --> Completed: atomic commit
    InProgress --> Abandoned: user navigates away
    Abandoned --> InProgress: resumeSession
    Completed --> [*]
```

### 3.2 Session Modes

| Mode | Trigger | Affects SR? | Affects completion? |
|---|---|---|---|
| `initial` | First time opening an uncompleted lesson | Yes — schedules first review | Yes — records accuracy |
| `review` | Opening a lesson from the review queue | Yes — updates existing schedule | No — does not overwrite initial accuracy |
| `voluntary` | Re-opening a completed lesson outside review | No | No |

### 3.3 Session Creation

1. Client requests `POST /api/learn/sessions` with `{slug, mode}`.
2. Server checks for an existing incomplete session for `(slug, mode)`. If found, returns it (resume).
3. Otherwise, loads `lesson.json`, snapshots the graded question set into `question_snapshot` (a JSON array of question IDs and correct answers). This snapshot is immutable for the session's lifetime.
4. Returns `{sessionId, questions, currentSection}`.

### 3.4 Answer Submission

1. Client sends `POST /api/learn/sessions/:id/answer` with `{questionId, selected}`.
2. Server checks: is this question in the session's snapshot? Has it been answered before in this session?
3. If first answer: record in `lesson_answers` with `is_first=1`. Update `answers_json` in the session. Return `{correct, explanation}`.
4. If already answered: reject. First answers are immutable.

### 3.5 Completion

1. Client sends `POST /api/learn/sessions/:id/complete` with `{confidence, nonce}`.
2. Server validates: all questions answered? Session not already completed?
3. **Atomic transaction:**
   - Compute accuracy = (first-attempt correct) / (total graded questions).
   - For `initial` mode: insert/update `lesson_progress` with accuracy, confidence, completed_at. Call `ensureLessonReviewScheduled(slug)`.
   - For `review` mode: call `updateLessonReviewSchedule(slug, accuracy)`.
   - For `voluntary` mode: no progress or schedule changes.
   - Set `lesson_sessions.completed = 1`, `completion_nonce = nonce`.
4. The `completion_nonce` unique index prevents duplicate completions.
5. Concurrent tabs: second `complete` call fails on nonce conflict → returns the existing completion result.

### 3.6 Content Changes During Active Sessions

The session's `question_snapshot` is frozen at creation. If lesson content changes while a session is active, the session continues with its original questions. The next new session picks up the updated content.

### 3.7 Abandonment

Navigating away leaves the session in `completed=0` state. It persists in SQLite. On next visit to the same lesson in the same mode, the existing session is resumed with its recorded answers and position.

Sessions older than 30 days with `completed=0` can be garbage-collected.

---

## 4. Spaced Repetition

### 4.1 Existing Problem Scheduling (Unchanged)

`updateReviewSchedule(slug, rating: 1|2|3|4)` in `dao.ts:338`. Maps ratings to SM-2 quality: `{1→1, 2→2, 3→4, 4→5}`. Custom interval rules for Again/Hard/Good/Easy. Ease floor 1.3, interval cap 365.

This function is not modified. It continues to operate on `type='problem'` rows via the slug alone (a wrapper adds the type filter).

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
- Accuracy: 33% → q=1. EF = 2.5 + (0.1 - 4×0.4) = 0.9 → clamped to 1.3. Interval = 1 day. Reps = 0.
- Review (100%): q=5. EF = 1.3 + 0.1 = 1.4. Interval = 1 day. Reps = 1.
- Review (100%): q=5. EF = 1.5. Interval = 6 days. Reps = 2.

**Example 3 — Total failure:**
- Accuracy: 0% → q=0. EF = 2.5 + (0.1 - 5×0.5) = 0.1 → clamped to 1.3. Interval = 1 day. Reps = 0.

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

### 5.3 Seed Manifest Integration

`syncUserContent()` in `contentPaths.ts` currently collects files from `problems/` and `courses/`. Extend `collectBundledFiles()` to also scan `lessons/`, `learn/`, and `tags.json`. The same pristine-copy auto-update and edit-preservation semantics apply.

### 5.4 Content Validation

A validation function `validateLesson(slug)` checks:
- `lesson.json` exists and parses as valid JSON.
- `content.md` exists and is non-empty.
- All required fields present in `lesson.json` (see content specification).
- All question IDs are unique.
- All section IDs in question associations exist in content.md H2 headings.
- All tags reference entries in `tags.json`.
- At least one graded question exists.
- At least one active-recall prompt exists.
- Cross-link targets (relatedProblems, relatedLessons) reference valid slugs.

Invalid bundled content fails the build. Invalid user content logs diagnostics and skips the lesson (does not crash).

### 5.5 Path Traversal Protection

All slug parameters pass through `isSafeSegment()` (existing in `contentPaths.ts`): rejects empty, `.`, `..`, `/`, `\`, `\0`. Applied to lesson slugs, path IDs, and file names.

### 5.6 Markdown Rendering

Lesson `content.md` is rendered using the existing `renderMarkdown()` from `src/lib/utils/markdown.ts`. Code blocks get syntax highlighting via `highlightCodeHtml()` (35+ languages, no external dependency).

**H2 section splitting** is defined in the [content specification](m5-content-specification.md) §5. The implementation uses `marked.lexer()` to tokenise the Markdown, grouping tokens by `type: 'heading', depth: 2` boundaries. The assumption that this correctly handles `##` inside fenced code blocks requires unit test verification (see §10.2).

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
| GET | `/api/learn/lessons/:slug` | Load lesson content (metadata + rendered sections + questions) |
| GET | `/api/learn/paths` | List all learning paths with progress |
| GET | `/api/learn/paths/:id` | Load path definition with per-lesson progress |
| GET | `/api/learn/lesson-index?path=:id` | Lazy search index for a path |
| GET | `/api/learn/tags` | Load canonical tag list |

### 7.2 Session APIs

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/learn/sessions` | Create or resume a session `{slug, mode}` |
| GET | `/api/learn/sessions/:id` | Load session state |
| POST | `/api/learn/sessions/:id/answer` | Submit answer `{questionId, selected}` |
| POST | `/api/learn/sessions/:id/complete` | Complete session `{confidence, nonce}` |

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
GET /api/reviews               — all types (default, existing behavior preserved)
POST /api/reviews              — extended: {type, slug, rating?, accuracy?, ifUpdatedAt}
```

For problems: `rating` is required (1-4), `accuracy` is ignored.
For lessons: `accuracy` is required (0-1), `rating` is ignored. The lesson adapter computes quality internally.

### 7.5 Validation and Error Behaviour

- All slug/path parameters validated via `isSafeSegment()`.
- Missing lessons return `404 {error: "Lesson not found"}`.
- Invalid session operations return `409 {error: "..."}` (already answered, already completed, nonce conflict).
- Malformed requests return `400 {error: "..."}`.
- Responses follow the existing `json()` pattern from SvelteKit.

### 7.6 Idempotency

- Session creation is idempotent: same `(slug, mode)` returns the existing incomplete session.
- Answer submission is idempotent for the same `(sessionId, questionId)`: returns the existing answer.
- Session completion uses a nonce unique index — duplicate `complete` calls return the existing result.
- Review scheduling uses optimistic concurrency via `ifUpdatedAt`.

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
docker pull devprep-cpp:latest 2>/dev/null || docker build -t devprep-cpp:latest docker/devprep-cpp/
docker pull devprep-python:latest 2>/dev/null || docker build -t devprep-python:latest docker/devprep-python/
```

Dockerfiles for custom images live in `docker/devprep-cpp/` and `docker/devprep-python/`.

### 8.6 Exercise Progress

Exercise completion is tracked in `exercise_progress`, separate from `lesson_progress`. Exercises are excluded from coding practice selection (the existing practice system filters by course membership; exercises are not in any NeetCode course). Exercises are also excluded from coding-course statistics.

---

## 9. Testing and Verification Strategy

### 9.1 Unit Tests (Vitest)

| Area | Tests | Pattern |
|---|---|---|
| Schema v3 migration | Migration creates tables, preserves review data, handles re-run | In-memory SQLite, `_setDb()` |
| Lesson DAO | CRUD for progress, answers, sessions | In-memory SQLite |
| Lesson scheduling adapter | All 6 quality values, ease floor, interval cap, worked examples | Pure function tests |
| Assessment session lifecycle | Create, resume, answer, complete, abandon, duplicate nonce | In-memory SQLite |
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
| Session garbage collection (30-day cleanup) doesn't affect active users | Single-user model — a session older than 30 days is safely abandoned. |

### 10.3 Key Trade-offs

| Trade-off | Decision | Rationale |
|---|---|---|
| Two scheduling policies in one table vs. separate tables | One table, two code paths | Unified review queue; type filter is simpler than cross-table queries. |
| Server-side session persistence vs. localStorage | Server-side (SQLite) | Durability guarantee consistent with M3 architecture. |
| Per-exercise metadata runtime field vs. directory convention | Metadata field | Explicit, inspectable, doesn't require filesystem structure changes. |
| Extending `contentPaths.ts` vs. new module | Extend existing | Maintains single source of truth for content resolution. Keep module cohesive. |
| `marked.lexer()` for splitting vs. regex | `marked.lexer()` | Correct handling of code fences. Regex would require complex state tracking. |
