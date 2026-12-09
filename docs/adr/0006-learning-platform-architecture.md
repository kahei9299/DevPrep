# ADR-0006: Learning Platform Architecture

**Status:** Proposed

**Date:** 2026-12-09

## Context

DevPrep v1.0 (M1–M4) is a fully offline coding judge: 250 NeetCode problems, Docker-based execution across Python/C++/Java, SQLite persistence for submissions, notes, reflections, and SM-2 spaced repetition. The platform is single-user and locally deployed.

M5 expands DevPrep into a comprehensive technical interview preparation and learning platform, adding:
- Structured multi-step lessons with embedded MCQ assessments.
- Four content domains: CS Fundamentals (20 topics), System Design (9 topic groups), Quant-specialised C++ (15 topics), and Quant-specialised Python (10 topics).
- Learning paths, progress tracking, and spaced repetition for learning content.
- Implementation exercises using Docker execution (deferred to M5.2/M5.3).
- Cross-links between coding problems and lessons.

The full requirements are documented in [docs/m5-requirements.md](../m5-requirements.md) (55 decisions).

### Constraints

1. **Offline-first.** All learning features must work without network after initial setup (PROJECT.md principle #1).
2. **Single-user, local.** No accounts, authentication, or cloud dependencies.
3. **Incremental extension.** New routes, tables, and content directories. No restructuring of existing code (ADR-0001).
4. **Judge independence.** The runner/Marker system must not depend on learning modules (ADR-0001, ARCHITECTURE.md §Part 2).
5. **Data preservation.** Existing coding progress, submissions, reviews, notes, and backups must survive the M5 migration intact.
6. **ADR-0002 reconciliation.** ADR-0002 specifies C++17; the current implementation uses C++20 (`-std=c++20`). This ADR reconciles the discrepancy.

## Decision

### 1. Learning Modules Are Additive, Not Integrative

Learning content (lessons, paths, tags, assessments) is implemented as new SvelteKit routes, new API endpoints, new SQLite tables, and new filesystem content directories. No existing routes, tables, or runner code is modified to add learning functionality.

**Shared touchpoints are limited to:**
- The `/reviews` page gains a type filter (lessons vs. problems).
- The homepage gains a gateway card linking to `/learn`.
- The existing search extends to cover lessons via the same lazy-index pattern.
- The `review_schedule` table gains a `type` column in a forward migration.
- The `REQUIRED_TABLES` constant in `schema.ts` is extended.

### 2. Filesystem for Content, SQLite for State

Lesson content (prose, questions, metadata) lives on the filesystem in `lessons/<slug>/`, following the same overlay pattern as problems (`contentPaths.ts`). The configurable content root (`COJUDGE_CONTENT_DIR` / `COJUDGE_HOME`, defaulting to `~/cojudge/`) is extended with `lessons/`, `learn/` (path definitions), and `tags.json`.

Learning state (completion, session progress, answer history, review schedules) lives in SQLite, following the patterns established in M3/ADR-0005.

**Rationale:** This mirrors the existing architecture where problem content is filesystem-based and user progress is SQLite-based. Lessons are content (authored, versioned, bundled); progress is state (per-user, mutable, backed up).

### 3. Unified Assessment Engine with Type Discriminator

All six static question types (MCQ, code-output, debug, UB, perf, scenario) share one grading path: compare selected option index to correct option index. The question `type` field controls rendering (how the stem is presented) but not grading logic.

Ungraded active-recall prompts are a content convention (a Markdown pattern with revealable answers), not an engine feature.

Implementation exercises (M5.2) are a separate code path that delegates to the existing runner/Marker pipeline.

**Rationale:** Six MCQ variants with identical grading don't justify separate engines. The type discriminator provides extensibility without complexity.

### 4. Typed Review Identity with Separate Scheduling Policies

The `review_schedule` table's primary key changes from `slug` to `(type, slug)`, where `type` is `'problem'` or `'lesson'`. Existing rows migrate with `type = 'problem'`.

Coding problems retain their current four-rating system (1=Again, 2=Hard, 3=Good, 4=Easy) with the existing interval rules in `updateReviewSchedule()`. This code path is not modified.

Lessons use a separate scheduling adapter that maps objective first-attempt accuracy to SM-2 quality values (0–5) via exact mathematical thresholds. The two policies coexist in the same table but are invoked through different code paths.

All existing DAO queries (`getReviewSchedule`, `getDueReviews`, `getUpcomingReviews`, `updateReviewSchedule`, `ensureReviewScheduled`) are updated to use typed identities in their WHERE clauses and ON CONFLICT targets. Existing API clients that do not specify a type default to `type='problem'`.

**Rationale:** A single table avoids data fragmentation and enables the unified `/reviews` page. Separate scheduling policies accommodate the fundamentally different input signals (user-selected rating vs. computed accuracy).

### 5. Per-Exercise Runtime Profiles (M5.2)

Exercise metadata declares a runtime profile (e.g., `"runtime": "cpp23"`). A profile registry maps profile names to Docker image tags and compiler flags. The runner dispatcher reads the profile from `metadata.json` and passes the resolved image to the runner constructor.

The existing `ContainerPool` already keys by image string, so separate pool lanes are created automatically for exercise-specific images. Security configuration (`containerConfig.ts`) applies uniformly.

Ordinary NeetCode problems have no `runtime` field and continue to use their stock images unchanged. The global `COJUDGE_CPP_IMAGE` environment variable is not repurposed for per-exercise selection.

**Rationale:** Per-metadata profile selection is surgical — it affects only exercises that declare a profile, with zero risk to existing problems. The ContainerPool's image-keyed architecture requires no modification.

### 6. C++ Standard Reconciliation

ADR-0002 (October 2026) retained GCC 13 with `-std=c++17`. The C++20 Reference Solutions milestone subsequently upgraded all C++ execution paths to `-std=c++20`, which is the current state of the codebase.

This ADR acknowledges **C++20 on GCC 13 as the current NeetCode problem baseline**. ADR-0002's C++17 specification is superseded by the implemented C++20 upgrade. The exercise-specific `devprep-cpp` image (GCC 14, C++23) is additive — it does not modify the NeetCode baseline.

### 7. Assessment Session Persistence

Assessment sessions (learning and review) are persisted server-side in SQLite. Session state includes the question set snapshot, answers given, and navigation position. Sessions survive browser refresh, closure, and application restart.

Completion is conditional: a database-enforced uniqueness constraint on `(slug, mode) WHERE completed = 0` ensures at most one active session per lesson per mode. Completion atomically transitions the session to `completed = 1` within a transaction that checks the precondition (`WHERE completed = 0`), preventing double-completion regardless of client retry behaviour. Accuracy is computed server-side from persisted answers; it is never accepted from the client.

**Rationale:** Server-side persistence is consistent with the M3 architecture (SQLite for all user state). Client-side session storage (as used by practice sessions) would not survive browser data clearing, which contradicts the durability requirements established in M3.

### 8. Content Overlay for Lessons

Lesson content resolution extends the existing smart-sync pattern in `contentPaths.ts`:
- Bundled lessons ship in `lessons/` in the repository.
- User lessons live in `<content-root>/lessons/<slug>/`.
- `lesson.json` and `content.md` are resolved as a coherent unit from the same directory. Mixed resolution (JSON from bundled, Markdown from user) is not supported.
- Path definitions and `tags.json` follow the same overlay semantics.
- The seed manifest (`.cojudge-seed.json`) is extended to track lesson files for pristine-copy auto-updates.

## Alternatives Considered

### Learning content in SQLite (rejected)

Storing lesson prose and questions in SQLite instead of the filesystem was considered. Rejected because:
- It would diverge from the established content-on-filesystem pattern.
- Filesystem content is directly editable by users and versionable in Git.
- The overlay/seed-manifest system already handles content delivery and updates.

### Shared scheduling function for problems and lessons (rejected)

Extending the existing `updateReviewSchedule(slug, rating)` to handle lessons was considered. Rejected because the input signal is fundamentally different: problems use user-selected ratings (1–4); lessons use computed accuracy (0–100%). A single function with mode switches would be harder to maintain than two focused functions.

### Per-exercise image via environment variable (rejected)

Using `COJUDGE_CPP_IMAGE` to point exercises at a custom image was considered. Rejected because the env var is a global override — it would change all C++ executions, not just exercises. Per-metadata profile selection is more targeted and preserves existing problem behaviour.

### Separate `exercises/` content directory (rejected)

Storing exercises in a dedicated `exercises/<slug>/` directory was considered. Rejected because exercises are structurally identical to problems (same metadata.json schema, same Marker.java, same test cases). Storing them in `problems/` with a type flag reuses the entire content resolution pipeline.

## Consequences

### Positive

- Learning modules are fully additive — zero risk to existing coding judge functionality.
- Lessons use the same content patterns as problems — consistent developer experience.
- The unified review table enables the cross-domain review experience planned for M6.
- Per-exercise runtime profiles are extensible to future languages and environments.
- Assessment session persistence guarantees data durability, consistent with M3 principles.

### Negative

- The `review_schedule` schema migration requires careful handling — the primary key changes from single-column to composite. All existing queries must be updated.
- Two scheduling policies in one table increase conceptual complexity. Clear code-path separation mitigates this.
- The content overlay extension adds lesson-specific resolution logic to `contentPaths.ts`, increasing the module's scope.
- Custom Docker images for exercises increase offline preparation time and disk usage.

### Risks

- **Backup compatibility.** The `REQUIRED_TABLES` constant gates backup validation. New tables must be added, but old v2 backups lack them. Mitigation: version-gate the table check — v2 backups validate against v2 required tables; v3 backups validate against v3 required tables.
- **Review migration.** Changing a primary key on a populated table requires CREATE-new → INSERT-SELECT → DROP-old → ALTER-RENAME. Must be transactional. Existing ease factors, intervals, and repetition counts must be preserved exactly.
- **Content coherence.** Mixed bundled/user lesson files could produce invalid lessons. Mitigation: resolve both files from the same directory; validate coherence at load time.

## Related

- Requirements: [docs/m5-requirements.md](../m5-requirements.md) — 55 accepted decisions.
- Architecture specification: [docs/architecture/m5-architecture.md](../architecture/m5-architecture.md).
- Content specification: [docs/architecture/m5-content-specification.md](../architecture/m5-content-specification.md).
- Reaffirms: [ADR-0001](0001-extend-cojudge.md) (extend, don't rewrite), [ADR-0005](0005-sqlite-persistence-proposal.md) (SQLite persistence).
- Supersedes ADR-0002's C++17 specification: [ADR-0002](0002-retain-cojudge-runtime-versions.md) — the codebase uses C++20 as of the C++20 Reference Solutions milestone.
- Preserves: [ADR-0003](0003-docker-security-hardening.md) (security controls apply to exercise containers).
- Source files: `src/lib/server/db/schema.ts`, `src/lib/server/db/dao.ts`, `src/lib/server/db/index.ts`, `src/lib/server/contentPaths.ts`, `src/lib/server/containerConfig.ts`, `src/lib/runners/ContainerPool.ts`, `src/routes/reviews/+page.svelte`, `src/routes/api/reviews/+server.ts`.
