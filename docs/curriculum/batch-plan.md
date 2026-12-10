# Curriculum Batch Plan

**Date:** 2026-12-10
**Status:** Approved — ready for batch authoring

Sequences curriculum authoring to maximise quantitative developer and interview preparation value. All counts derived from the lesson inventory.

---

## 1. Principles

1. **Quant-track priority.** C++ core language and Python foundations are authored early — these paths serve the primary target learner alongside general DSA.
2. **P0 lessons first within each track.** Core interview topics before depth or specialisation.
3. **Prerequisites before dependents.** A batch's prerequisite lessons must already exist or be in the same batch.
4. **Static before exercises.** All paths get static lessons now. Implementation exercises wait for M5.2 (C++) or M5.3 (Python) infrastructure.
5. **Independently validatable.** Each batch runs clean through the authoritative bundled-only validator.
6. **Provisional merges.** Content merges after AI review, adversarial review, and authoritative validation. Human review remains pending until explicitly performed.

---

## 2. Inventory Summary

Derived from `lesson-inventory.md`:

| Path | Total | Existing | New | P0 | P1 | P2 | Beg | Int | Adv |
|------|-------|----------|-----|----|----|-----|-----|-----|-----|
| CS Fundamentals | 32 | 5 | 27 | 20 | 10 | 2 | 9 | 22 | 1 |
| System Design | 21 | 5 | 16 | 10 | 9 | 2 | 3 | 12 | 6 |
| Modern C++ | 35 | 0 | 35 | 19 | 12 | 4 | 5 | 15 | 15 |
| Python | 19 | 0 | 19 | 8 | 10 | 1 | 1 | 10 | 8 |
| **Total** | **107** | **10** | **97** | **57** | **41** | **9** | **18** | **59** | **30** |

Counts derived from lesson-inventory.md. C++ is 35 (34 original + 1 from lock-free lesson split). New-only priorities: 47 P0, 41 P1, 9 P2.

---

## 3. Batch Schedule

### Wave A — Parallel launch: C++ Core + CS Data Structures + Python Foundations

Three independent tracks launch simultaneously. No cross-dependencies.

#### Batch 1: C++ Core Language (8 lessons)
**Branch:** `feat/curriculum-batch-1`
**Prerequisites:** None.

| Slug | Priority |
|------|----------|
| `cpp-pointers-references-const` | P0 |
| `cpp-value-categories` | P0 |
| `cpp-move-semantics` | P0 |
| `cpp-raii-and-smart-pointers` | P0 |
| `cpp-object-lifetime` | P0 |
| `cpp-stack-heap-allocation` | P0 |
| `cpp-static-dynamic-polymorphism` | P0 |
| `cpp-templates-basics` | P0 |

Internal order: pointers-references-const → value-categories → {move-semantics, raii-and-smart-pointers}. raii → {object-lifetime, stack-heap-allocation}. pointers-references-const → polymorphism → templates-basics.

#### Batch 2: CS Core Data Structures + Architecture (9 lessons)
**Branch:** `feat/curriculum-batch-2`
**Prerequisites:** big-o, arrays, hash-maps exist.

| Slug | Priority |
|------|----------|
| `strings-and-pattern-matching` | P1 |
| `linked-lists-fundamentals` | P0 |
| `linked-list-patterns` | P0 |
| `stacks-and-queues` | P0 |
| `trees-and-binary-search-trees` | P0 |
| `balanced-trees-and-self-balancing` | P1 |
| `graph-representations-and-traversals` | P0 |
| `heaps-and-priority-queues` | P0 |
| `computer-architecture-fundamentals` | P0 |

#### Batch 3: Python Foundations (7 lessons)
**Branch:** `feat/curriculum-batch-3`
**Prerequisites:** None.

| Slug | Priority |
|------|----------|
| `python-performance-fundamentals` | P0 |
| `python-object-semantics` | P0 |
| `python-iterators-generators` | P0 |
| `python-decorators-context-managers` | P0 |
| `python-data-structures-internals` | P0 |
| `python-numpy-arrays` | P0 |
| `python-pandas-fundamentals` | P0 |

---

### Wave B — C++ Templates/Layout + CS Algorithms + Python Numerical

#### Batch 4: C++ Templates, Layout, and Build (7 lessons)
**Branch:** `feat/curriculum-batch-4`
**Depends on:** Batch 1.

| Slug | Priority |
|------|----------|
| `cpp-perfect-forwarding` | P1 |
| `cpp-type-traits-and-sfinae` | P1 |
| `cpp-concepts` | P1 |
| `cpp-object-layout` | P0 |
| `cpp-allocators-and-memory-pools` | P1 |
| `cpp-exception-safety` | P1 |
| `cpp-compilation-and-linkage` | P0 |

#### Batch 5: CS Algorithms (8 lessons)
**Branch:** `feat/curriculum-batch-5`
**Depends on:** Batch 2.

| Slug | Priority |
|------|----------|
| `sorting-algorithms` | P0 |
| `binary-search-and-search-patterns` | P0 |
| `dynamic-programming-foundations` | P0 |
| `dynamic-programming-patterns` | P1 |
| `recursion-and-backtracking` | P0 |
| `sliding-window-and-two-pointers` | P0 |
| `bit-manipulation` | P1 |
| `union-find` | P1 |

#### Batch 6: Python Numerical + Concurrency (5 lessons)
**Branch:** `feat/curriculum-batch-6`
**Depends on:** Batch 3.

| Slug | Priority |
|------|----------|
| `python-numpy-advanced` | P1 |
| `python-pandas-performance` | P1 |
| `python-data-pipelines` | P1 |
| `python-threading-and-multiprocessing` | P0 |
| `python-asyncio` | P1 |

---

### Wave C — C++ Performance/Concurrency + CS Systems + System Design Core

#### Batch 7: C++ STL + Performance + UB (7 lessons)
**Branch:** `feat/curriculum-batch-7`
**Depends on:** Batch 4.

| Slug | Priority |
|------|----------|
| `cpp-stl-containers` | P0 |
| `cpp-stl-algorithms` | P1 |
| `cpp-iterator-invalidation` | P0 |
| `cpp-cache-efficiency` | P0 |
| `cpp-undefined-behaviour-catalog` | P0 |
| `cpp-ub-signed-arithmetic-aliasing` | P1 |
| `cpp-compiler-optimizations` | P0 |

#### Batch 8: CS Systems Foundations (6 lessons)
**Branch:** `feat/curriculum-batch-8`
**Depends on:** Batch 2.

| Slug | Priority |
|------|----------|
| `tries` | P1 |
| `shortest-paths-and-weighted-graphs` | P1 |
| `topological-sort-and-dag-problems` | P1 |
| `virtual-memory-and-paging` | P0 |
| `http-dns-and-tls` | P0 |
| `database-indexes-and-query-execution` | P1 |

#### Batch 9: System Design Core (8 lessons)
**Branch:** `feat/curriculum-batch-9`
**Depends on:** Existing SD lessons.

| Slug | Priority |
|------|----------|
| `api-gateways-and-reverse-proxies` | P1 |
| `consistency-models-and-cap-theorem` | P0 |
| `message-queues-and-event-streaming` | P0 |
| `retries-idempotency-and-circuit-breakers` | P0 |
| `case-study-rate-limiter` | P0 |
| `case-study-url-shortener` | P0 |
| `sql-vs-nosql` | P1 |
| `cdn-and-edge-caching` | P1 |

---

### Wave D — C++ Concurrency + CS Completion + Python Interop

#### Batch 10: C++ Concurrency (6 lessons)
**Branch:** `feat/curriculum-batch-10`
**Depends on:** Batch 7.

| Slug | Priority |
|------|----------|
| `cpp-threads-and-mutexes` | P0 |
| `cpp-atomics-and-memory-ordering` | P0 |
| `cpp-lock-free-data-structures` | P0 |
| `cpp-memory-reclamation-and-progress` | P1 |
| `cpp20-ranges` | P2 |
| `cpp20-coroutines` | P2 |

#### Batch 11: CS Engineering + SD Completion (8 lessons)
**Branch:** `feat/curriculum-batch-11`
**Depends on:** Batches 8, 9.

| Slug | Priority |
|------|----------|
| `transactions-and-isolation` | P1 |
| `oop-and-solid-principles` | P0 |
| `design-patterns` | P2 |
| `testing-fundamentals` | P2 |
| `consensus-and-distributed-coordination` | P1 |
| `observability-logging-metrics-tracing` | P1 |
| `event-driven-architecture` | P2 |
| `fault-tolerance-and-graceful-degradation` | P1 |

#### Batch 12: Python Networking + Interop (5 lessons)
**Branch:** `feat/curriculum-batch-12`
**Depends on:** Batch 6.

| Slug | Priority |
|------|----------|
| `python-networking` | P1 |
| `python-ctypes-basics` | P1 |
| `python-pybind11` | P1 |
| `python-cython-and-shared-memory` | P2 |
| `python-testing-for-quant-code` | P1 |

---

### Wave E — C++ Systems + Python Quant + SD Case Studies

#### Batch 13: C++ Low-Latency Systems (7 lessons)
**Branch:** `feat/curriculum-batch-13`
**Depends on:** Batch 10.

| Slug | Priority |
|------|----------|
| `cpp-linux-systems-programming` | P1 |
| `cpp-socket-programming` | P1 |
| `cpp-profiling-and-benchmarking` | P0 |
| `cpp-kernel-bypass-networking` | P1 |
| `cpp-order-book-and-matching-engine` | P1 |
| `cpp20-modules-spaceship` | P2 |
| `cpp23-features` | P2 |

#### Batch 14: Python Quant + SD Case Studies (6 lessons)
**Branch:** `feat/curriculum-batch-14`
**Depends on:** Batches 12, 9.

| Slug | Priority |
|------|----------|
| `python-market-data-engineering` | P1 |
| `python-quant-infrastructure` | P1 |
| `case-study-payment-system` | P1 |
| `case-study-market-data-distribution` | P1 |
| `case-study-chat-system` | P1 |
| `case-study-search-system` | P2 |

---

## 4. Dependency Graph

```
Wave A (parallel launch)      Wave B                     Wave C
┌──────────┐                  ┌──────────┐               ┌──────────┐
│ Batch 1  │─────────────────▶│ Batch 4  │──────────────▶│ Batch 7  │
│ C++ Core │                  │ Templates│               │ STL+Perf │
└──────────┘                  └──────────┘               └────┬─────┘
                                                              │
┌──────────┐                  ┌──────────┐               ┌────┴─────┐
│ Batch 2  │─────────────────▶│ Batch 5  │               │ Batch 8  │
│ CS DSA   │────────┐         │ Algos    │               │ Systems  │
└──────────┘        │         └──────────┘               └──────────┘
                    │
┌──────────┐        │         ┌──────────┐               ┌──────────┐
│ Batch 3  │────────│────────▶│ Batch 6  │               │ Batch 9  │
│ Python   │        │         │ NumPy/pd │               │ SD Core  │
└──────────┘        │         └──────────┘               └──────────┘
                    │
Wave D              │         Wave E
┌──────────┐        │         ┌──────────┐
│ Batch 10 │◀── B7  │         │ Batch 13 │◀── B10
│ C++ Conc │        │         │ C++ Sys  │
└──────────┘        │         └──────────┘
                    │
┌──────────┐        │         ┌──────────┐
│ Batch 11 │◀── B8,B9        │ Batch 14 │◀── B12,B9
│ CS+SD    │                  │ Py+SD    │
└──────────┘                  └──────────┘

┌──────────┐
│ Batch 12 │◀── B6
│ Py Inter │
└──────────┘
```

**Parallelism:** Wave A batches (1, 2, 3) run concurrently. Within each subsequent wave, batches that touch different paths can also run concurrently (e.g., Batch 4 and Batch 5 can overlap if Batches 1 and 2 respectively are done).

---

## 5. Milestone Alignment

Authored content is provisionally available after AI review and validation. Formal milestone gates require human technical review.

| Batch | Lessons | Cumulative | Gate |
|-------|---------|------------|------|
| Existing | 10 | 10 | M5.1 content gate met (5 CS + 5 SD, human-reviewed) |
| 1 | 8 | 18 | M5.2 content gate met (≥5 C++ lessons, provisional) |
| 2 | 9 | 27 | — |
| 3 | 7 | 34 | M5.3 content gate met (≥5 Python lessons, provisional) |
| 4 | 7 | 41 | — |
| 5 | 8 | 49 | — |
| 6 | 5 | 54 | — |
| 7 | 7 | 61 | — |
| 8 | 6 | 67 | — |
| 9 | 8 | 75 | — |
| 10 | 6 | 81 | C++ concurrency complete |
| 11 | 8 | 89 | CS Fundamentals complete (32/32) |
| 12 | 5 | 94 | — |
| 13 | 7 | 101 | C++ complete (35/35) |
| 14 | 6 | 107 | Full curriculum; SD case studies complete |

System Design is fully covered after Batch 14 (not Batch 11) because case studies in Batch 14 are part of the SD path.

---

## 6. Exercise Phasing

| Infrastructure | Available after | Exercises unlocked |
|---------------|----------------|-------------------|
| M5.1 content engine | Now | None (static only) |
| M5.2 `devprep-cpp` image | M5.2 merge | C++ exercises for Batches 1, 4, 7, 10, 13 |
| M5.3 `devprep-python` image | M5.3 merge | Python exercises for Batches 3, 6, 12, 14 |

Exercise `exerciseSlugs` fields remain empty until the referenced exercise is authored and merged.

---

## 7. Quality Process Per Batch

Each batch follows the [authoring workflow](authoring-workflow.md). Key additions:

- **Answer position imbalance** is a quality warning, not a hard gate.
- **UB and concurrency questions** require standards-based reasoning, not just execution evidence.
- **Implementation-dependent questions** must document compiler, runtime, and platform assumptions.
- **tags.json and pathinfo.json updates** are coordinated through a single batch integration agent.
- **No duplicate validators.** Use only the authoritative `scripts/validate-lessons.mjs --bundled-only`.

---

## 8. Recommended First Authoring Batch

**Batch 1: C++ Core Language** is the recommended starting point.

Rationale:
- 8 P0 lessons covering the most-asked C++ interview topics (value categories, move semantics, RAII, polymorphism).
- No prerequisites beyond general programming.
- No infrastructure dependencies (static content only).
- Directly serves the primary quant-track learner.
- Can run concurrently with Batches 2 and 3 (CS data structures and Python foundations) for maximum parallelism.
