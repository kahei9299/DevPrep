# M5 — Learning Platform Expansion: Requirements and Decisions

This document consolidates all product and architectural decisions for M5, produced from a structured requirements interview (43 decisions). It serves as the basis for ADR-0006 and the M5 architecture specification.

**Date:** 2026-12-09
**Status:** Requirements complete. Implementation not started.

---

## 1. Vision

Expand DevPrep from an offline coding judge into a comprehensive technical interview preparation and learning platform. M5 adds structured lessons, assessments, and learning paths covering CS fundamentals, quant-specialized C++ (low-latency/HFT), quant-specialized Python, and system design.

---

## 2. Sub-Milestone Structure

M5 is delivered as phased sub-milestones. Each is independently usable. Milestones are gated on **platform engineering**, not content completeness — each ships with ≥5 validated lessons; remaining content is added as continuous drops.

### M5.1 — Content Engine + CS Fundamentals + System Design

**Engineering deliverables:**
- Lesson content format (`lessons/<slug>/`, `lesson.json` + `content.md`)
- Unified assessment engine (6 static MCQ question types)
- Multi-step lesson renderer with H2-based section splitting
- Path progress sidebar in lesson viewer
- Lesson completion tracking (must attempt all questions, immediate feedback)
- SM-2 integration for lessons (per-lesson scheduling, objective accuracy → quality score)
- Confidence rating (1-5) after lesson completion (metadata for M6, does not affect scheduling)
- `/learn` hub with path browser and progress visualization
- `/learn/[path]/[slug]` lesson viewer with next/previous navigation
- Learning path definitions (`pathinfo.json`, reusing `courseinfo.json` pattern)
- Tags system (`tags.json` canonical list) + cross-links (explicit + automatic tag-based)
- Review integration on existing `/reviews` page (filterable: All / Coding Problems / Lessons)
- Unified search with grouped results (problems + lessons)
- Homepage gateway card linking to `/learn` with aggregate progress
- Content overlay from user directory (`~/cojudge/lessons/`)

**Content domains:**
- CS Fundamentals: 17 topics (≥5 lessons to validate, rest as content drops)
- System Design: static lessons using the same engine (no separate infrastructure)

**Not included:** Implementation exercises, Docker changes, free-text input.

### M5.2 — C++ Quant Track + Implementation Exercises

**Engineering deliverables:**
- Custom `devprep-cpp` Docker image (GCC 14, C++23 support)
- Implementation exercise infrastructure at `/learn/exercises/[slug]`
- Exercises stored in `problems/` with `"type": "exercise"` flag in `metadata.json`
- Exercises validated via `Marker.java` (existing pipeline)
- C++ learning path definition

**Content domain:**
- C++ Quant: 15 topics (≥5 lessons to validate, rest as content drops)

### M5.3 — Python Quant Track

**Engineering deliverables:**
- Custom `devprep-python` Docker image (NumPy, pandas, pybind11)
- Python learning path definition

**Content domain:**
- Python Quant: 10 topics (≥5 lessons to validate, rest as content drops)

---

## 3. Content Architecture

### 3.1 Lesson Format

Each lesson is a directory:

```
lessons/<slug>/
├── lesson.json    # Metadata, questions, tags, cross-links
└── content.md     # Lesson prose (Markdown)
```

**Content resolution:** Server checks `~/cojudge/lessons/<slug>/` first, falls back to bundled `lessons/<slug>/`. Same overlay pattern as problems, extending `contentPaths.ts`.

### 3.2 Content Structure

Lessons use **layered content**: a brief interview refresher summary at the top, with expandable deep-dive sections below for learners who need more depth.

**Multi-step rendering:** `content.md` is split into sections at H2 (`##`) headings. Each section is rendered one at a time. Questions from `lesson.json` are associated with sections by index and appear after the user reads each section.

**Code rendering:** Code snippets in question stems and lesson prose are syntax-highlighted Markdown fenced code blocks. No Monaco editor in the lesson viewer.

### 3.3 Content Authoring

Lessons are **AI-generated from open reference materials, then human-reviewed**. The AI generates Markdown prose and question JSON; the human verifies accuracy, adjusts examples, and checks question correctness.

### 3.4 Content Versioning

**No reset on update.** When a lesson's content or questions change, the user's completion status and SR schedule are unaffected. Orphaned answer history for removed questions is harmless. No automatic version tracking or re-do triggers.

### 3.5 Content Delivery

New lessons are added by placing files in the bundled `lessons/` directory (requires rebuild) or the user overlay directory `~/cojudge/lessons/<slug>/` (no rebuild needed). The server discovers new lessons on page load.

---

## 4. Assessment Engine

### 4.1 Unified Engine

A single assessment engine handles all question types. Each question is a JSON object with a `type` field. The engine renders and grades by type. All static question types are **multiple-choice (MCQ)**: the user picks from options.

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

The first 6 types are static MCQ variants — identical grading, different rendering of the question stem. The 7th (implementation exercise) reuses the existing judge pipeline.

### 4.3 Wrong-Answer Behavior

- **Must attempt all questions** to complete a lesson (cannot skip).
- **Immediate feedback** on wrong answer: show the correct answer and explanation.
- User continues to the next section after seeing feedback.
- **First-attempt accuracy** (% correct on first try) is recorded and drives the SM-2 quality score.

### 4.4 Implementation Exercises

- Stored in `problems/<slug>/` with `"type": "exercise"` in `metadata.json`.
- Use existing `metadata.json` schema (function signature, starter code, test cases).
- Validated via `Marker.java` using the existing runner pipeline.
- Served at `/learn/exercises/[slug]` with the existing problem page layout (Monaco, test runner, output panel).
- Linked from lessons: "Now implement this → [Go to exercise]".
- Not shown in the main NeetCode problem list (filtered by type).
- **Deferred to M5.2** — M5.1 is static-only.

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
- Per-path completion percentage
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

- **Unified search** with grouped results: one search bar, results separated as "Problems (N results)" / "Lessons (N results)".
- Extends existing search API to query both content types.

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

Learning paths use the existing `courseinfo.json` pattern. A path definition file (e.g., `learn/cs-fundamentals/pathinfo.json`) lists lesson slugs in order, grouped by topic.

### 6.2 Progressive Difficulty

Implicit in the path ordering (earlier = easier). Each lesson has a `difficulty` field (beginner / intermediate / advanced) for filtering.

### 6.3 Paths Shipping in M5

One path per domain:
- CS Fundamentals (17 topics)
- C++ Quant (15 topics)
- Python Quant (10 topics)
- System Design (folded into M5.1 engine, content added alongside CS fundamentals)

**Goal-specific sub-paths** (e.g., "C++ Core Refresher", "Lock-Free Deep Dive") are deferred to M6 (adaptive learning).

---

## 7. Tags System

### 7.1 Canonical Tag List

A `tags.json` file defines every valid tag. Both lessons and problems reference tags from this list. Flat namespace (no hierarchy).

### 7.2 Usage

- Lessons: tagged in `lesson.json`.
- Problems: tagged via existing course category data, extended with explicit tags where needed.
- Cross-links: computed by matching shared tags between lessons and problems.
- Tag drift prevention: AI-generated content must reference tags from `tags.json`.

---

## 8. Spaced Repetition

### 8.1 Scheduling Unit

**Per-lesson.** The entire lesson (and its embedded questions) is one review item. This is the same granularity model as the existing per-problem SM-2 for coding.

### 8.2 SM-2 Quality Mapping

Objective first-attempt accuracy drives the SM-2 quality score (0-5):

| Accuracy | SM-2 Quality |
|---|---|
| 100% | 5 |
| 80-99% | 4 |
| 60-79% | 3 |
| 40-59% | 2 |
| 20-39% | 1 |
| 0-19% | 0 |

Confidence rating (1-5) is recorded as metadata but **does not affect scheduling** in M5. It is stored for M6's adaptive learning to consume.

### 8.3 Scheduling Trigger

A lesson is scheduled for review upon first completion. Subsequent reviews update the schedule based on review-session accuracy.

### 8.4 Integration

Lesson review items use the existing `review_schedule` table with a `type` discriminator (`problem` vs `lesson`). The `/reviews` page shows both types, filterable.

---

## 9. Content Domains

### 9.1 CS Fundamentals (17 topics)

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
16. OS Basics (processes, threads, scheduling, memory)
17. Networking Basics (TCP/UDP, HTTP, DNS)

### 9.2 C++ Quant Track (15 topics)

Foundation is C++20, progressing into C++23 where GCC 14 supports it. Examples and advanced modules are progressively relevant to quantitative development and low-latency systems.

1. Modern C++ value categories (lvalue, rvalue, move semantics)
2. Memory model and object lifetime (RAII, smart pointers, ownership)
3. Templates and type traits (basics through SFINAE/concepts)
4. Concurrency primitives (threads, mutexes, atomics, memory ordering)
5. STL containers and algorithms (performance characteristics, iterator invalidation)
6. Cache efficiency and data-oriented design
7. Undefined behavior: the catalog
8. Compiler behavior (optimization, inlining, devirtualization)
9. C++20 features (concepts, ranges, coroutines, modules, `<=>`)
10. C++23 features (where GCC 14 supports them)
11. Lock-free data structures
12. Linux systems programming (epoll, io_uring, signals, shared memory)
13. Networking (sockets, zero-copy, kernel bypass)
14. Profiling and performance analysis (perf, flamegraphs, cachegrind)
15. Trading infrastructure (order books, matching engines, market data)

### 9.3 Python Quant Track (10 topics)

Performance-aware Python for quantitative development, data processing, and C++ interoperability.

1. Python performance fundamentals (profiling, timeit, CPython internals, GIL)
2. NumPy core (arrays, vectorization, broadcasting, memory layout)
3. pandas core (DataFrames, indexing, groupby, merge, performance pitfalls)
4. Data processing pipelines (generators, itertools, streaming, chunked processing)
5. Concurrency (threading, multiprocessing, asyncio, GIL workarounds)
6. Networking (sockets, asyncio networking, protocol buffers, FIX protocol)
7. C++ interoperability (ctypes, pybind11, Cython, shared memory, IPC)
8. Market data engineering (tick data, time series, order book reconstruction)
9. Quantitative infrastructure (backtesting patterns, risk calculation, signal processing)
10. Testing and reliability (pytest, property-based testing, mocking, CI for quant code)

### 9.4 System Design

Static lessons using the same content engine as CS fundamentals. No special infrastructure. Topics include load balancing, caching, database sharding, message queues, etc. Interactive diagramming deferred to a future milestone.

### 9.5 Practical Projects

**Project specifications are included as lesson content** (design walkthroughs, architecture decisions, component MCQs). Examples: order books, ring buffers, market-data engines. Automated project evaluation (multi-file execution, benchmarking) is **deferred** to a future milestone.

---

## 10. Docker Infrastructure

### 10.1 Current Images (unchanged for M5.1)

| Image | Purpose |
|---|---|
| `python:3.11-slim` | Python code execution |
| `gcc:13` | C++ code execution (NeetCode problems) |
| `alpine/java:22-jdk` | Java code execution + Marker validation |

### 10.2 Custom Images (M5.2+)

| Image | Contents | Milestone |
|---|---|---|
| `devprep-cpp:latest` | GCC 14, C++23 enabled, benchmark headers | M5.2 |
| `devprep-python:latest` | Python 3.11 + NumPy + pandas + pybind11 | M5.3 |

Custom images are built during `prepare-offline.sh` and stored locally. The runner code switches to custom images for learning exercises, keeps stock images for NeetCode problems.

### 10.3 Existing Judge Independence

The existing runner/Marker pipeline is not modified for static assessments. Only implementation exercises (M5.2+) interact with Docker. The 6 static question types are graded entirely in the browser or server, with zero Docker involvement.

---

## 11. Database Changes

### 11.1 New Tables

Lesson progress, completion, and review scheduling require new tables in the existing SQLite database (`data/devprep.sqlite`). Detailed schema to be designed during implementation, following the patterns established in M3.

**Expected tables:**
- `lesson_progress` — per-user, per-lesson completion state and score
- `lesson_answers` — per-user, per-question answer history
- Extensions to `review_schedule` — `type` column to distinguish `problem` vs `lesson`

### 11.2 No Changes to Existing Tables

Existing tables (submissions, drafts, notes, reflections, progress) are unmodified. The `review_schedule` table gains a `type` discriminator column only.

---

## 12. Explicit Exclusions from M5

| Feature | Reason | When |
|---|---|---|
| Java language track | Focus on C++/Python quant specialization | Reconsider post-M5 |
| Free-text question input | All static types are MCQ | Reconsider post-M5 |
| Interactive system design diagramming | Major engineering effort | Future milestone |
| Automated project evaluation | Multi-file execution, benchmarking infrastructure | Future milestone |
| Cross-domain concept mastery | Requires concept graph, complex inference | M6 |
| Goal-specific learning sub-paths | Requires adaptive learning | M6 |
| Mixed daily review sessions | Requires cross-domain scheduling | M6 |
| Language-native test harnesses | Exercises use Marker.java | Future optimization |
| AI-assisted grading | Breaks offline-first requirement | Not planned |
| Confidence rating affecting SR scheduling | Stored as metadata only | M6 |

---

## 13. Architecture Governance

This document serves as the basis for **ADR-0006** (Learning Platform Architecture). The ADR should reference this requirements document and record the key decisions in the standard ADR format.

No changes to existing architectural decisions (ADR-0001 through ADR-0005). The judging architecture remains independent from learning modules (ADR-0001 reaffirmed). SQLite persistence (ADR-0005) extends naturally with new tables.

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
| Q18 | CS Fundamentals scope? | All 17 topics |
| Q19 | C++ track scope? | All 15 topics |
| Q20 | Exercise routing? | `/learn/exercises/[slug]` |
| Q21 | Content gating? | Gate on platform, not content (≥5 lessons to ship) |
| Q22 | Python track scope? | 10 topics (confirmed) |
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
| Q36 | Search? | Unified, grouped results by type |
| Q37 | Homepage? | Gateway card linking to `/learn` |
| Q38 | System design timing? | Folds into M5.1 (same engine, just content) |
| Q39 | Lesson navigation? | Path progress sidebar + next/previous |
| Q40 | Confidence + SM-2? | Objective accuracy only; confidence is metadata |
| Q41 | Exercise filesystem? | In `problems/` with `"type": "exercise"` flag |
| Q42 | Content versioning? | No reset on update |
| Q43 | Code rendering? | Syntax-highlighted Markdown code blocks |
