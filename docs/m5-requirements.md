# M5 — Learning Platform Expansion: Requirements and Decisions

This document consolidates all product and architectural decisions for M5, produced from a structured requirements interview (55 decisions). It serves as the basis for ADR-0006 and the M5 architecture specification.

**Date:** 2026-12-09
**Status:** Requirements finalised. Architecture and implementation planning pending.

---

## 1. Vision

Expand DevPrep from an offline coding judge into a comprehensive technical interview preparation and learning platform. M5 adds structured lessons, assessments, and learning paths covering CS fundamentals, quant-specialized C++ (low-latency/HFT), quant-specialized Python, and system design.

The platform remains single-user, offline-first, and locally deployed. No accounts, authentication, or cloud dependencies are introduced.

---

## 2. Sub-Milestone Structure

M5 is delivered as phased sub-milestones. Each is independently usable. Milestones are gated on **platform engineering**, not content completeness. Each sub-milestone must demonstrate its engineering deliverables end to end and ship with validated lessons per the content gates defined in §2.4. Remaining content is added as continuous drops.

### 2.1 M5.1 — Content Engine + CS Fundamentals + System Design

**Engineering deliverables:**
- Lesson content format (`lessons/<slug>/`, `lesson.json` + `content.md`)
- Unified assessment engine (6 static MCQ question types + ungraded active-recall prompts)
- Multi-step lesson renderer with H2-based section splitting
- Path progress sidebar in lesson viewer
- Lesson completion tracking (must attempt all graded questions, immediate feedback)
- Assessment session persistence: incomplete learning and review sessions survive browser refresh, closure, and application restart
- SM-2 integration for lessons (per-lesson scheduling via a separate scheduling adapter; see §8)
- Confidence rating (1-5) after lesson completion (metadata for M6, does not affect scheduling)
- `/learn` hub with path browser and progress visualization
- `/learn/[path]/[slug]` lesson viewer with next/previous navigation
- Learning path definitions (`pathinfo.json`, reusing `courseinfo.json` pattern)
- Tags system (`tags.json` canonical list) + cross-links (explicit + automatic tag-based)
- Review integration on existing `/reviews` page (filterable: All / Coding Problems / Lessons)
- Search extended to cover lessons (grouped results alongside problems)
- Homepage gateway card linking to `/learn` with aggregate progress
- Content overlay from configurable content root (see §3.5)
- Content validation tooling
- SQLite schema migration (from version 2) with data preservation and backup compatibility
- Learning progress and assessment history included in SQLite backup and recovery

**Content gates:**
- At least 5 validated CS Fundamentals lessons
- At least 5 validated System Design lessons
- Each validated lesson passes automated checks and human technical review

**Content domains:**
- CS Fundamentals: 20 topics (see §9.1)
- System Design: 9 topic groups using the same engine (see §9.4)

**Not included:** Implementation exercises, Docker changes.

### 2.2 M5.2 — C++ Quant Track + Implementation Exercises

**Engineering deliverables:**
- Custom `devprep-cpp` Docker image (GCC 14, C++23 support) as an exercise-specific execution profile, configured alongside the existing GCC 13/C++20 baseline for NeetCode problems
- Implementation exercise infrastructure at `/learn/exercises/[slug]`
- Exercises stored in `problems/` with `"type": "exercise"` flag in `metadata.json`
- Exercises validated via `Marker.java` (existing pipeline)
- Exercise progress tracked separately from static lesson completion
- C++ learning path definition

**Content gates:**
- At least 5 validated C++ Quant lessons

**Content domain:**
- C++ Quant: 15 topics (see §9.2)

### 2.3 M5.3 — Python Quant Track

**Engineering deliverables:**
- Custom `devprep-python` Docker image (NumPy, pandas, pybind11)
- Python learning path definition

**Content gates:**
- At least 5 validated Python Quant lessons

**Content domain:**
- Python Quant: 10 topics (see §9.3)

### 2.4 Milestone Content Gates

Each sub-milestone requires validated lessons per newly introduced domain:
- M5.1: 5 CS Fundamentals + 5 System Design
- M5.2: 5 C++ Quant
- M5.3: 5 Python Quant

A validated lesson passes automated structural checks and human technical review. Each validated lesson must contain at least one meaningful ungraded active-recall prompt with a revealable reference answer. Each sub-milestone must additionally demonstrate its engineering deliverables end to end.

Content completion remains independent of platform engineering milestones. Progress percentages in the UI reflect currently available validated lessons, not unpublished planned content.

---

## 3. Content Architecture

### 3.1 Lesson Format

Each lesson is a directory:

```
lessons/<slug>/
├── lesson.json    # Metadata, questions, tags, cross-links
└── content.md     # Lesson prose (Markdown)
```

Lessons use **stable identifiers**: sections and questions have IDs independent of ordering or display labels. H2-based Markdown section rendering is retained for the multi-step viewer, but question-to-section associations use stable IDs, not positional indices. Question IDs must not be reused for materially different questions.

Each lesson eligible for scored completion and review must contain at least one objectively graded question.

### 3.2 Content Structure

Lessons use **layered content**: a brief interview refresher summary at the top, with expandable deep-dive sections below for learners who need more depth.

**Multi-step rendering:** `content.md` is split into sections at H2 (`##`) headings. The splitting algorithm must respect fenced Markdown code blocks (triple-backtick regions): an `##` inside a code fence is literal text, not a section boundary. Each section is rendered one at a time. Questions from `lesson.json` are associated with sections by stable ID and appear after the user reads each section.

**Active-recall prompts:** Lessons may include ungraded active-recall prompts with revealable reference answers. These encourage independent code writing, verbal explanations, debugging, and technical reasoning. Active-recall prompts are a content convention within the existing lesson format, not a new assessment engine. They do not affect completion, accuracy, or review scheduling.

**Code rendering:** Code snippets in question stems, active-recall prompts, and lesson prose are syntax-highlighted Markdown fenced code blocks. No Monaco editor in the lesson viewer.

### 3.3 Content Authoring

Lessons are **AI-generated from open reference materials, then human-reviewed**. The AI generates Markdown prose and question JSON; the human verifies accuracy, adjusts examples, and checks question correctness. Authoritative reference sources are recorded for authored lessons.

### 3.4 Content Validation

Automated validation is required alongside human technical review:
- Validate required fields, unique identifiers, section associations, answer options, explanations, tags, path membership, and cross-links.
- Bundled content must pass validation before release.
- Invalid user content must not crash the application; actionable diagnostics are provided.

### 3.5 Content Versioning

**No reset on update.** When a lesson's content or questions change, the user's completion status and SR schedule are unaffected. Orphaned answer history for removed questions is harmless. No automatic version tracking or re-do triggers.

Content changes must not silently alter an in-progress assessment's question set or scoring rules. An in-progress session uses the question set it was started with; content updates take effect on the next fresh session.

### 3.6 Content Delivery and Overlay

Lessons are resolved using the existing configurable content root (`COJUDGE_CONTENT_DIR` / `COJUDGE_HOME`, defaulting to `~/cojudge/`), extending the overlay pattern from `contentPaths.ts`. Server checks the content root's `lessons/<slug>/` first, falls back to bundled `lessons/<slug>/`.

Lesson Markdown and question JSON are resolved as a coherent content unit. Incompatible bundled and user-modified lesson files are not silently combined. User modifications are preserved while pristine content receives updates (matching the existing smart-sync behaviour for problems and courses). Actionable diagnostics are provided for incomplete or malformed user content.

Path definitions (`pathinfo.json`) and the canonical tag list (`tags.json`) follow the same content discovery and overlay semantics.

---

## 4. Assessment Engine

### 4.1 Unified Engine

A single assessment engine handles all graded question types. Each question is a JSON object with a `type` field and a stable identifier. The engine renders and grades by type. All static question types are **multiple-choice (MCQ)**: the user picks from options.

### 4.2 Question Types

| Type | Input | Grading | Docker |
|---|---|---|---|
| `mcq` — Conceptual MCQ | Pick from options | Compare to correct index | No |
| `code-output` — Code output prediction | Pick from options | Compare to correct index | No |
| `debug` — Find the bug | Pick from options | Compare to correct index | No |
| `ub` — Undefined behavior identification | Pick from options | Compare to correct index | No |
| `perf` — Performance reasoning | Pick from options | Compare to correct index | No |
| `scenario` — Architecture/scenario question | Pick from options (longer stem) | Compare to correct index | No |
| `exercise` — Implementation exercise | Write code in editor | Docker execution + Marker.java | Yes |

The first 6 types are static MCQ variants — identical grading, different rendering of the question stem. The 7th (implementation exercise) reuses the existing judge pipeline and is deferred to M5.2.

No free-text grading or AI-assisted grading is introduced.

### 4.3 Wrong-Answer Behavior

- **Must attempt all graded questions** to complete a lesson (cannot skip).
- **Immediate feedback** on wrong answer: show the correct answer and explanation.
- User continues to the next section after seeing feedback.
- **First-attempt accuracy** (% correct on first try) is recorded and drives the SM-2 quality score. First answers are immutable within an assessment session for scoring purposes.

### 4.4 Assessment Session Persistence

Incomplete learning and review sessions persist across browser refreshes, closures, and application restarts. Session state includes answers given and navigation position. First answers are immutable within a session for scoring purposes.

Abandoning an incomplete session must not alter existing completion records or review schedules. Completing a session applies progress and scheduling updates atomically and at most once, including under duplicate requests and concurrent tabs. Historical assessment scores remain attributable to their original session and grading context; subsequent sessions do not retroactively alter previously recorded scores.

### 4.5 Voluntary Practice

Three session modes are distinguished: initial learning, scheduled review, and voluntary practice. Users may retake any lesson at any time as voluntary practice. Voluntary practice does not advance the review schedule or overwrite initial completion accuracy.

### 4.6 Implementation Exercises

- Stored in `problems/<slug>/` with `"type": "exercise"` in `metadata.json`.
- Use existing `metadata.json` schema (function signature, starter code, test cases).
- Validated via `Marker.java` using the existing runner pipeline.
- Served at `/learn/exercises/[slug]` with the existing problem page layout (Monaco, test runner, output panel).
- Linked from lessons: "Now implement this → [Go to exercise]".
- Not shown in the main NeetCode problem list (filtered by type).
- Excluded from ordinary coding practice selection and coding-course statistics.
- Exercise slugs remain unique within the existing `problems/` namespace.
- **Exercise completion is separate from static lesson completion.** Passing an exercise is not required to complete or review a static lesson. Exercise progress is tracked independently.
- **Deferred to M5.2** — M5.1 is static-only.

### 4.7 Execution Boundaries

Implementation exercises are restricted to deterministic, reliably judge-compatible tasks:
- Reuse the existing runner and Marker.java validation infrastructure.
- Preserve current judge isolation, resource limits, and runtime defaults.
- Use per-exercise runtime selection to route exercises to their specific Docker image (e.g., `devprep-cpp`) while preserving ordinary problem runtime behaviour unchanged. The selection mechanism must not alter the global image configuration for NeetCode problems.
- Prepared installations must be able to execute exercises entirely offline.
- Do not introduce privileged execution, hardware-dependent performance verdicts, specialised profiling-based grading, or unsupported multi-file evaluation.
- Teach unsupported exercise categories through static lessons or ungraded active-recall prompts.

---

## 5. Navigation and UX

### 5.1 Route Structure

| Route | Purpose |
|---|---|
| `/learn` | Learning hub: browse paths, see progress |
| `/learn/[path]/[slug]` | Lesson viewer (multi-step) |
| `/learn/exercises/[slug]` | Implementation exercise (Monaco editor + judge) |
| `/reviews` | Unified review queue (coding + lessons, filterable) |

### 5.2 `/learn` Hub

Displays all learning paths with:
- Per-path completion percentage (reflecting currently available validated lessons)
- Topic-level breakdown (drill into a path → per-topic progress with checkmarks)
- Review stats: lessons due for review, average score
- Path selection to begin or continue a track

### 5.3 Lesson Viewer

- **Multi-step/card-based**: one section visible at a time, forward/back navigation.
- **Path progress sidebar**: collapsible panel showing all lessons in the current path with completion checkmarks. User can jump to any lesson.
- **Next lesson navigation**: on completion, "Next: [Lesson Title]" button + "Back to [Path Name]" link.
- **Completion screen**: shows first-attempt accuracy, confidence rating slider (1-5), then navigation options.

### 5.4 Review UX

- Lessons appear on the existing `/reviews` page alongside coding problems.
- Filterable: All / Coding Problems / Lessons.
- **Questions only** on review: skip the prose, show questions in sequence. Expandable section text available on demand if the user needs a refresher.
- First-attempt accuracy on the review attempt updates the SM-2 schedule.

### 5.5 Search

- **Grouped results**: one search interaction, results separated as "Problems (N results)" / "Lessons (N results)".
- Extends the existing client-side search with lazy index loading. The current search builds a per-course statement index on first keystroke; lesson search follows the same lazy-loading pattern. Full-content payloads are avoided.
- Exercises are clearly distinguished from ordinary coding problems in search and discovery results.

### 5.6 Homepage

- **Gateway card** added to the homepage: "Learning Paths" card linking to `/learn` with aggregate progress summary (e.g., "CS Fundamentals: 24% complete").
- Existing homepage layout unchanged otherwise.

### 5.7 Cross-Links

- **Explicit cross-links**: `lesson.json` includes `relatedProblems: ["two-sum", ...]`. Problem metadata can include `relatedLessons: ["hash-maps", ...]`.
- **Automatic tag-based suggestions**: lessons and problems share tags from the canonical `tags.json` list. Cross-links are computed by matching shared tags.
- Both mechanisms coexist: explicit for high-value connections, automatic for discovery.

---

## 6. Learning Paths

### 6.1 Definition

Learning paths use the existing `courseinfo.json` pattern. A path definition file (e.g., `learn/cs-fundamentals/pathinfo.json`) lists lesson slugs in order, grouped by topic. Path definitions follow the same content overlay semantics as lessons.

### 6.2 Progressive Difficulty

Implicit in the path ordering (earlier = easier). Each lesson has a `difficulty` field (beginner / intermediate / advanced) for filtering.

### 6.3 Paths Shipping in M5

One path per domain:
- CS Fundamentals (20 topics)
- C++ Quant (15 topics)
- Python Quant (10 topics)
- System Design (9 topic groups, folded into M5.1 engine)

**Goal-specific sub-paths** (e.g., "C++ Core Refresher", "Lock-Free Deep Dive") are deferred to M6 (adaptive learning).

---

## 7. Tags System

### 7.1 Canonical Tag List

A `tags.json` file defines every valid tag. Both lessons and problems reference tags from this list. Flat namespace (no hierarchy). Tags follow the same content overlay semantics as other content files.

### 7.2 Usage

- Lessons: tagged in `lesson.json`.
- Problems: tagged via existing course category data, extended with explicit tags where needed.
- Cross-links: computed by matching shared tags between lessons and problems.
- Tag drift prevention: AI-generated content must reference tags from `tags.json`.

---

## 8. Spaced Repetition

### 8.1 Scheduling Unit

**Per-lesson.** The entire lesson (and its embedded questions) is one review item.

### 8.2 Review Identity

Review scheduling is extended to distinguish problems and lessons using `(type, slug)` as the composite identity, where `type` is `problem` or `lesson`. This replaces the current `slug`-only primary key in the `review_schedule` table. All existing review history is preserved during the schema migration (current rows receive `type = 'problem'`).

### 8.3 Scheduling Semantics

Existing coding problem review behaviour is unchanged: the current four-rating system (1=Again, 2=Hard, 3=Good, 4=Easy) with custom interval rules (as implemented in `dao.ts:updateReviewSchedule`) is preserved.

Lesson reviews use a **separate scheduling adapter** that maps objective first-attempt accuracy to SM-2 quality values. Thresholds are exact mathematical intervals on the percentage score. No subjective recall difficulty is inferred from the objective accuracy.

| Accuracy (a) | SM-2 Quality |
|---|---|
| a = 100% | 5 |
| 80% ≤ a < 100% | 4 |
| 60% ≤ a < 80% | 3 |
| 40% ≤ a < 60% | 2 |
| 20% ≤ a < 40% | 1 |
| 0% ≤ a < 20% | 0 |

The scheduling adapter applies the standard SM-2 ease-factor formula to these quality values. The technical design must define scheduling behaviour for all six values, including interval calculation and ease-factor adjustment.

Confidence rating (1-5) is recorded as metadata but **does not affect scheduling** in M5. It is stored for M6's adaptive learning to consume.

### 8.4 Scheduling Trigger

A lesson is scheduled for review upon first completion. Subsequent reviews update the schedule based on review-session accuracy.

### 8.5 Voluntary Practice

Voluntary practice sessions (§4.5) do not advance the review schedule or overwrite the accuracy from the initial completion or last scheduled review.

---

## 9. Content Domains

### 9.1 CS Fundamentals (20 topics)

1. Arrays and Strings
2. Hash Maps and Sets
3. Linked Lists
4. Stacks and Queues
5. Trees and Binary Search Trees
6. Graphs (BFS, DFS, Topological Sort)
7. Heaps / Priority Queues
8. Sorting and Searching
9. Dynamic Programming
10. Recursion and Backtracking
11. Big-O Complexity Analysis
12. Bit Manipulation
13. Tries
14. Union-Find / Disjoint Sets
15. Sliding Window / Two Pointers
16. Computer Architecture (registers, cache hierarchy, branch prediction, memory hierarchy)
17. OS Fundamentals (processes, threads, scheduling, virtual memory, paging, context switching, synchronisation, deadlocks)
18. Networking (TCP/UDP, HTTP, DNS, sockets, TLS, connection lifecycle)
19. Database Fundamentals (indexes, transactions, ACID, isolation, query execution)
20. Software Engineering Fundamentals (OOP, SOLID, design patterns, testing)

Data structure lessons (topics 1-8, 13-14) include underlying implementations, memory overhead, and complexity analysis. OS and networking topics have expanded scope compared to the original 17-topic list.

### 9.2 C++ Quant Track (15 topics)

Foundation is C++20 on GCC 13 (the current DevPrep baseline per ADR-0002), progressing into C++23 where GCC 14 supports it via the exercise-specific `devprep-cpp` image. Examples and advanced modules are progressively relevant to quantitative development and low-latency systems.

The learning progression is organised around five curriculum groupings: core language proficiency, modern C++, performance engineering, concurrency and systems, and trading infrastructure. These are curriculum groupings within a single learning path, not separate adaptive learning paths.

**Core Language Proficiency:**
1. Modern C++ value categories (lvalue, rvalue, move semantics, copy elision, perfect forwarding)
2. Memory model and object lifetime (RAII, smart pointers, ownership, stack/heap allocation, rule of zero/three/five)
3. Pointers, references, const correctness, static and dynamic polymorphism (virtual functions, vtables, object slicing)
4. Templates and type traits (basics through SFINAE/concepts)
5. Object layout, alignment, padding, allocators, and memory pools

**Modern C++ and Build:**
6. Exception safety and noexcept
7. Translation units, linkage, ODR, compilation pipeline, and build systems
8. C++20 features (concepts, ranges, coroutines, modules, `<=>`)
9. C++23 features (where GCC 14 supports them)

**Performance Engineering:**
10. STL containers and algorithms (performance characteristics, iterator invalidation)
11. Cache efficiency and data-oriented design
12. Undefined behavior: the catalog
13. Compiler behavior (optimization, inlining, devirtualization)

**Concurrency and Systems:**
14. Concurrency primitives, lock-free data structures (threads, mutexes, atomics, memory ordering)

**Systems and Trading Infrastructure:**
15. Linux systems programming, networking, profiling, and trading infrastructure (epoll, io_uring, signals, shared memory, sockets, zero-copy, kernel bypass networking, perf, flamegraphs, cachegrind, order books, matching engines, market data)

The original 15-topic numbering is preserved; expanded sub-topics (pointers/references, polymorphism, object layout, allocators, exception safety, translation units, build systems) are incorporated into the existing topic structure rather than creating new top-level entries.

### 9.3 Python Quant Track (10 topics)

Performance-aware Python for quantitative development, data processing, and C++ interoperability. Core language proficiency is established before advanced numerical libraries and C++ interoperability.

1. Python performance fundamentals (profiling, timeit, CPython internals, GIL, object/reference semantics, mutability, hashing, equality, shallow/deep copying, mutable default arguments)
2. Core language patterns (iterators, generators, decorators, context managers, closures, scoping, type hints, protocols)
3. Built-in data structure implementations and complexity
4. NumPy core (arrays, vectorization, broadcasting, memory layout)
5. pandas core (DataFrames, indexing, groupby, merge, performance pitfalls)
6. Data processing pipelines (generators, itertools, streaming, chunked processing)
7. Concurrency (threading, multiprocessing, asyncio, GIL workarounds)
8. Networking (sockets, asyncio networking, protocol buffers, FIX protocol)
9. C++ interoperability (ctypes, pybind11, Cython, shared memory, IPC)
10. Market data engineering, quantitative infrastructure, and testing (tick data, time series, order book reconstruction, backtesting patterns, risk calculation, signal processing, pytest, property-based testing, mocking, CI for quantitative code)

The original 10-topic numbering is preserved; expanded sub-topics (object semantics, decorators, context managers, closures, type hints, data structure internals) are incorporated into the existing topic structure.

### 9.4 System Design (9 topic groups)

Static lessons using the same content engine as CS fundamentals. Interactive diagramming remains excluded.

1. Requirements, capacity estimation, latency, and throughput
2. Networking, proxies, load balancers, and API gateways
3. Caching and cache invalidation
4. Storage: SQL, NoSQL, indexing, replication, and partitioning
5. Distributed systems: consistency, availability, and consensus
6. Asynchronous systems: message queues, event streaming, and pub/sub
7. Reliability: retries, idempotency, circuit breakers, and fault tolerance
8. Observability: logging, metrics, tracing, and SLOs
9. Case studies: rate limiter, URL shortener, payment system, and market data distribution

### 9.5 Practical Projects

**Project specifications are included as lesson content** (design walkthroughs, architecture decisions, component MCQs, and ungraded active-recall prompts). Examples: order books, ring buffers, market-data engines. Automated project evaluation (multi-file execution, benchmarking) is **deferred** to a future milestone.

---

## 10. Docker Infrastructure

### 10.1 Current Images (unchanged for M5.1)

| Image | Purpose | Standard |
|---|---|---|
| `python:3.11-slim` | Python code execution | Python 3.11 |
| `gcc:13` | C++ code execution (NeetCode problems) | C++20 (`-std=c++20`) |
| `alpine/java:22-jdk` | Java code execution + Marker validation | JDK 22 |

The existing GCC 13/C++20 baseline for NeetCode problems is preserved per ADR-0002. The C++20 standard flag (`-std=c++20`) is already applied across CppRunner, PlaygroundRunners, and DebugRunner.

### 10.2 Custom Images (M5.2+)

| Image | Contents | Milestone |
|---|---|---|
| `devprep-cpp:latest` | GCC 14, C++23 enabled, benchmark headers | M5.2 |
| `devprep-python:latest` | Python 3.11 + NumPy + pandas + pybind11 | M5.3 |

Custom images are built during `prepare-offline.sh` and stored locally. Exercises use per-exercise runtime selection: the runner resolves the appropriate Docker image based on exercise metadata, while ordinary NeetCode problems continue to use their stock images unchanged. Prepared installations can execute exercises entirely offline.

### 10.3 Existing Judge Independence

The existing runner/Marker pipeline is not modified for static assessments. Only implementation exercises (M5.2+) interact with Docker. The 6 static question types are graded entirely in the browser or server, with zero Docker involvement.

Current judge isolation, resource limits (512 MB memory, 1 CPU, 256 PIDs), network isolation (`NetworkMode: 'none'`), and runtime defaults are preserved for all execution containers, including those using custom images.

---

## 11. Database Changes

### 11.1 Migration

The current SQLite schema is at **version 2** (`PRAGMA user_version = 2`). M5 requires a forward migration to add learning-related tables. The migration must:
- Preserve all existing data.
- Maintain compatibility with existing valid backups (backups from schema version 2 remain restorable).
- Follow the existing transactional migration pattern in `db/index.ts:applyMigrations`.

### 11.2 New Tables

Lesson progress, completion, assessment sessions, and review scheduling require new tables in the existing SQLite database (`data/devprep.sqlite`). Detailed schema to be designed during implementation, following the patterns established in M3.

**Expected tables:**
- `lesson_progress` — per-lesson completion state and score
- `lesson_answers` — per-question answer history
- `lesson_sessions` — in-progress assessment session state (for session persistence)
- `exercise_progress` — per-exercise completion tracking (separate from lesson progress)

### 11.3 Review Schedule Migration

The existing `review_schedule` table has `slug TEXT NOT NULL PRIMARY KEY`. This must be migrated to use `(type, slug)` as the composite identity. All existing rows receive `type = 'problem'`. The migration preserves all existing review history, ease factors, intervals, and repetition counts.

### 11.4 Backup and Recovery

Learning progress and assessment history are included in the existing SQLite backup mechanism (`GET /api/backup`). The backup format naturally captures all new tables since it uses `db.backup()` for WAL-consistent snapshots.

---

## 12. Explicit Exclusions from M5

| Feature | Reason | When |
|---|---|---|
| Java language track | Focus on C++/Python quant specialisation | Reconsider post-M5 |
| Free-text question input | All static types are MCQ | Reconsider post-M5 |
| Free-text grading or AI-assisted grading | Breaks offline-first requirement | Not planned |
| Interactive system design diagramming | Major engineering effort | Future milestone |
| Automated project evaluation | Multi-file execution, benchmarking infrastructure | Future milestone |
| Cross-domain concept mastery | Requires concept graph, complex inference | M6 |
| Goal-specific learning sub-paths | Requires adaptive learning | M6 |
| Mixed daily review sessions | Requires cross-domain scheduling | M6 |
| Language-native test harnesses | Exercises use Marker.java | Future optimisation |
| Confidence rating affecting SR scheduling | Stored as metadata only | M6 |
| Multi-user, accounts, or authentication | Single-user local deployment | Not planned |
| Privileged execution or hardware-dependent verdicts | Exercises restricted to deterministic judge-compatible tasks | Not planned |

---

## 13. Architecture Governance

This document serves as the basis for **ADR-0006** (Learning Platform Architecture). The ADR should reference this requirements document and record the key decisions in the standard ADR format.

The judging architecture remains independent from learning modules (ADR-0001 reaffirmed). SQLite persistence (ADR-0005) extends naturally with new tables. The custom `devprep-cpp` image is additive for exercises only.

**ADR-0002 discrepancy:** ADR-0002 originally specifies C++17 (`-std=c++17`) as the retained standard, but the current implementation uses C++20 (`-std=c++20`) across CppRunner, PlaygroundRunners, and DebugRunner (changed during the C++20 Reference Solutions milestone). ADR-0006 must reconcile this discrepancy by documenting the C++20 upgrade as the current baseline and establishing the relationship between the GCC 13/C++20 NeetCode baseline and the GCC 14/C++23 exercise-specific image.

---

## 14. Decision Log

| # | Question | Decision |
|---|---|---|
| Q1 | Scope: one milestone or phased? | Phased sub-milestones (M5.1, M5.2, M5.3) |
| Q2 | Content depth? | Layered: refresher summary + expandable deep dives |
| Q3 | Content authoring? | AI-generated from open references, human-reviewed |
| Q4 | Assessment engine: unified or per-type? | Unified with type discriminator |
| Q5 | System design interactivity? | Static first, interactive diagramming deferred |
| Q6 | Spaced repetition in M5 or M6? | Basic SM-2 in M5, cross-domain mastery M6 |
| Q7 | Which domain first? | CS Fundamentals (M5.1), then C++ (M5.2) |
| Q8 | Assessment type classification? | 6 static MCQ + 1 Docker-executed |
| Q9 | Practical projects scope? | Specs as lesson content, execution deferred |
| Q10 | Java in M5? | Dropped |
| Q11 | Lesson page UX? | Multi-step/card-based |
| Q12 | Navigation model? | `/learn` hub + cross-links with coding problems |
| Q13 | SR unit? | Per-lesson |
| Q14 | Filesystem layout? | Flat `lessons/<slug>/` with `lesson.json` + `content.md` |
| Q15 | Completion model? | Must attempt all, immediate feedback, first-attempt % → SM-2 |
| Q16 | Cross-link mechanism? | Explicit + automatic tag-based |
| Q17 | Learning path structure? | Reuse `courseinfo.json` pattern |
| Q18 | CS Fundamentals scope? | 20 topics (expanded from 17) |
| Q19 | C++ track scope? | 15 topics (with expanded sub-topics) |
| Q20 | Exercise routing? | `/learn/exercises/[slug]` |
| Q21 | Content gating? | Gate on platform, not content (validated lessons per §2.4) |
| Q22 | Python track scope? | 10 topics (with expanded sub-topics) |
| Q23 | Docker images? | Custom `devprep-cpp` (GCC 14) for M5.2; defer `devprep-python` to M5.3 |
| Q24 | Section format? | H2 heading-based delimiters in Markdown |
| Q25 | Review UX? | Questions only, prose on demand |
| Q26 | Path count? | One per domain; goal-specific sub-paths deferred to M6 |
| Q27 | Tag taxonomy? | Flat with canonical `tags.json` list |
| Q28 | Sub-milestone boundaries? | M5.1 = engine + CS/sysdesign, M5.2 = C++ + exercises + Docker, M5.3 = Python + Docker |
| Q29 | Review integration? | Same `/reviews` page, filterable by type |
| Q30 | Self-assessment? | Confidence rating (1-5), metadata only |
| Q31 | Progress visualization? | Completion % + topic breakdown + review stats + due count |
| Q32 | Exercise validation? | Marker.java (language-native deferred) |
| Q33 | Content delivery? | Bundled + user directory overlay |
| Q34 | ADR? | ADR-0006 based on this requirements document |
| Q35 | Question input? | All MCQ (no free-text) |
| Q36 | Search? | Grouped results alongside existing search |
| Q37 | Homepage? | Gateway card linking to `/learn` |
| Q38 | System design timing? | Folds into M5.1 (same engine, just content) |
| Q39 | Lesson navigation? | Path progress sidebar + next/previous |
| Q40 | Confidence + SM-2? | Objective accuracy only; confidence is metadata |
| Q41 | Exercise filesystem? | In `problems/` with `"type": "exercise"` flag |
| Q42 | Content versioning? | No reset on update |
| Q43 | Code rendering? | Syntax-highlighted Markdown code blocks |
| Q44 | Assessment persistence? | Sessions persist across refresh/restart; atomic completion; no side effects from abandonment |
| Q45 | Stable identities? | Stable section/question IDs; no index-based associations; no ID reuse for different questions |
| Q46 | Review identity? | `(type, slug)` composite key; existing review behaviour preserved; separate lesson scheduling adapter |
| Q47 | Voluntary practice? | Three modes: initial, review, voluntary; voluntary does not affect SR |
| Q48 | Exercise completion? | Separate from lesson completion; excluded from coding practice and stats |
| Q49 | Content overlay? | Respect configurable content root; coherent unit resolution; actionable diagnostics |
| Q50 | Content validation? | Automated + human review; bundled must pass; invalid user content must not crash |
| Q51 | Curriculum expansion? | CS: 20 topics; C++/Python: expanded sub-topics within existing structure |
| Q52 | System design curriculum? | 9 topic groups defined |
| Q53 | Active recall? | Ungraded prompts with revealable answers; content convention, not new engine |
| Q54 | Milestone gates? | 5 validated lessons per domain per sub-milestone; engineering demonstrated end to end |
| Q55 | Execution boundaries? | Deterministic exercises only; reuse existing judge; explicit execution profiles; offline-capable |
