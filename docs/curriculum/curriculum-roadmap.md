# Curriculum Roadmap

**Date:** 2026-12-10
**Status:** Proposed — pending review

---

## 1. Vision

DevPrep prepares computer science undergraduates for software engineering interviews and, progressively, for quantitative developer and low-latency engineering roles. The curriculum develops genuine technical understanding and the ability to explain concepts clearly under interview conditions.

Four learning paths cover the full progression:

| Path | Target | Lessons | Existing | New | Milestone |
|------|--------|---------|----------|-----|-----------|
| CS Fundamentals | General SWE interviews | 32 | 5 | 27 | M5.1 |
| System Design | Backend / infra / senior interviews | 21 | 5 | 16 | M5.1 |
| Modern C++20/23 | Quant / HFT / systems interviews | 35 | 0 | 35 | M5.2 |
| Python | Quant / data / performance interviews | 19 | 0 | 19 | M5.3 |
| **Total** | | **107** | **10** | **97** | |

Priority distribution: 57 P0 (critical interview), 41 P1 (important), 9 P2 (depth).
New lessons only: 47 P0, 41 P1, 9 P2.

---

## 2. Learner Profile

**Primary:** CS undergraduate (junior/senior) preparing for new-grad SWE interviews at technology companies.

**Progressive:** The same learner later targeting quantitative developer, low-latency systems, or infrastructure engineering roles.

**Assumed knowledge:** Programming in at least one language, basic data structure awareness, comfort with a terminal. No prior systems or C++ knowledge assumed — the curriculum builds from foundations.

**Outcomes by path:**

- **CS Fundamentals:** Confident explanation of core CS concepts. Ability to analyse complexity, reason about data structure trade-offs, and answer foundational technical questions.
- **System Design:** Structured approach to open-ended design problems. Capacity estimation, component selection, trade-off articulation.
- **Modern C++:** Deep understanding of object lifetimes, templates, undefined behaviour, concurrency, and cache-aware programming. Ability to reason about compiler behaviour and write correct lock-free code.
- **Python:** Mastery of CPython internals affecting performance. Proficient NumPy/pandas usage. Ability to bridge Python and C++ for performance-critical paths.

---

## 3. Learning Paths

### 3.1 CS Fundamentals

20 topic areas from the M5 requirements (§9.1). 32 lessons progressing from core data structures through algorithms, then into systems topics.

**Progression:**
1. Complexity analysis (foundation for all other topics)
2. Core data structures (arrays → hash maps → linked lists → stacks/queues → trees → graphs → heaps)
3. Algorithm paradigms (sorting → DP → recursion/backtracking → sliding window/two pointers)
4. Specialised structures (tries, union-find, bit manipulation)
5. Systems foundations (architecture → OS → networking → databases → software engineering)

**Interview coverage:** Data structure and algorithm questions (the majority of SWE coding interviews), plus systems knowledge questions common at infrastructure-focused companies.

### 3.2 System Design

9 topic groups from the M5 requirements (§9.4). 21 lessons progressing from estimation fundamentals through component design to end-to-end case studies.

**Progression:**
1. Foundations (requirements, estimation, latency, throughput)
2. Infrastructure components (load balancing, caching, databases)
3. Distributed systems theory (consistency, consensus, partitioning)
4. Operational concerns (async systems, reliability, observability)
5. Synthesis (case studies applying all concepts)

**Interview coverage:** System design interviews at mid-level and senior levels. The case studies directly mirror common interview questions (rate limiter, URL shortener, payment system).

### 3.3 Modern C++20/23

15 topic areas from the M5 requirements (§9.2). 35 lessons — the largest path, reflecting the depth required for quantitative and low-latency roles.

**Progression:**
1. Core language (value categories, memory model, RAII, pointers, const, polymorphism)
2. Generic programming (templates, type traits, SFINAE, concepts)
3. Memory and layout (object layout, alignment, allocators, pools)
4. Build and correctness (exception safety, linkage, ODR, compilation pipeline)
5. Modern standards (C++20 features, C++23 features)
6. Performance (STL internals, cache efficiency, data-oriented design)
7. Correctness under the standard (undefined behaviour catalog, compiler optimisation)
8. Concurrency (threads, mutexes, atomics, memory ordering, lock-free)
9. Systems integration (Linux syscalls, networking, profiling, trading infrastructure)

**Runtime dependency:** Lessons 1–7 are static (no Docker). Exercises from topic 1 onward require the `devprep-cpp` image (M5.2). Lessons 8–9 may reference GCC 14 / C++23 features requiring M5.2 infrastructure.

**Interview coverage:** C++ language questions (common at quant firms), systems design for low-latency, whiteboard implementation of data structures with correct memory management, reasoning about undefined behaviour and compiler optimisation.

### 3.4 Python

10 topic areas from the M5 requirements (§9.3). 19 lessons covering CPython internals through numerical computing and C++ interoperability.

**Progression:**
1. Language internals (performance fundamentals, CPython, GIL, object semantics)
2. Core patterns (iterators, generators, decorators, context managers, type hints)
3. Data structures (built-in implementations and complexity)
4. Numerical computing (NumPy, pandas)
5. Data pipelines (generators, itertools, streaming, chunked processing)
6. Concurrency (threading, multiprocessing, asyncio)
7. Networking and protocols (sockets, asyncio networking, protobuf, FIX)
8. C++ interop (ctypes, pybind11, Cython, shared memory)
9. Quantitative applications (market data, backtesting, testing)

**Runtime dependency:** Lessons 1–3 are static (no Docker) or use stock Python image. Lessons 4+ require the `devprep-python` image (M5.3) for exercises.

**Interview coverage:** Python performance questions (common at quant firms), data manipulation tasks, understanding of GIL and concurrency trade-offs, ability to bridge Python and C++ code.

---

## 4. Cross-Path Concept Ownership

Overlapping concepts are taught once at the appropriate abstraction level, then specialised in domain-specific paths.

| Concept | Primary path | Specialisation |
|---------|-------------|----------------|
| Concurrency fundamentals (threads, mutexes, deadlocks) | CS Fundamentals | — |
| C++ atomics, memory ordering, lock-free | Modern C++ | References CS Fundamentals concurrency |
| Python GIL, multiprocessing, asyncio | Python | References CS Fundamentals concurrency |
| Networking fundamentals (TCP/UDP, HTTP, DNS) | CS Fundamentals | — |
| Socket programming (C) | Modern C++ | References CS Fundamentals networking |
| Socket programming (Python) | Python | References CS Fundamentals networking |
| Database fundamentals (indexes, ACID, isolation) | CS Fundamentals | — |
| Distributed storage (replication, partitioning) | System Design | References CS Fundamentals databases |
| OOP, polymorphism (general) | CS Fundamentals | — |
| Virtual functions, vtables, slicing | Modern C++ | References CS Fundamentals OOP |
| Protocols, ABCs, duck typing | Python | References CS Fundamentals OOP |
| Hash tables (general) | CS Fundamentals | — |
| `std::unordered_map` internals, Swiss tables | Modern C++ | References CS Fundamentals hash maps |
| `dict` internals, CPython implementation | Python | References CS Fundamentals hash maps |
| Complexity analysis (Big-O, amortised) | CS Fundamentals | — |
| Cache complexity, data-oriented design | Modern C++ | References CS Fundamentals architecture |
| Profiling, `timeit`, CPython internals | Python | References CS Fundamentals complexity |

---

## 5. Difficulty Distribution

Target distribution across the full curriculum:

| Difficulty | CS Fund. | Sys. Design | C++ | Python | Total |
|-----------|----------|-------------|-----|--------|-------|
| Beginner | 9 | 3 | 5 | 1 | 18 |
| Intermediate | 22 | 12 | 15 | 10 | 59 |
| Advanced | 1 | 6 | 15 | 8 | 30 |

Each path starts with beginner lessons and progresses. Advanced lessons assume significant prior knowledge and target specialised interview scenarios (lock-free concurrency, kernel bypass networking, quantitative infrastructure).

---

## 6. Infrastructure Dependencies

| Deliverable | Required for | Milestone |
|-------------|-------------|-----------|
| Content engine (renderer, validator, session persistence) | All lessons | M5.1 (complete) |
| `devprep-cpp` Docker image (GCC 14, C++23) | C++ exercises | M5.2 |
| `devprep-python` Docker image (NumPy, pandas, pybind11) | Python exercises | M5.3 |
| Exercise infrastructure (`/learn/exercises/[slug]`) | All implementation exercises | M5.2 |

**Key principle:** Static lessons (teaching content + MCQ assessment) can be authored and deployed for any path using the M5.1 content engine. Only implementation exercises require M5.2/M5.3 infrastructure. Curriculum authoring should not block on exercise infrastructure.

---

## 7. Quality Standards

All lessons conform to the [M5 content specification](../architecture/m5-content-specification.md).

- Every lesson passes the authoritative bundled-only validator with 0 errors, 0 warnings.
- Every question has exactly one defensible correct answer under stated assumptions.
- Code-output answers are verified by execution where applicable.
- Numerical calculations are verified independently.
- Technical terminology is precise (e.g., expected vs amortised complexity, undefined vs unspecified behaviour).
- Active-recall prompts require synthesis, not regurgitation.
- Cross-links and references are verified.
- Independent AI review is never classified as human validation.

See [authoring-workflow.md](authoring-workflow.md) for the repeatable QA process.

---

## 8. Success Metrics

| Metric | Target |
|--------|--------|
| M5.1 content gate | ≥5 CS Fundamentals + ≥5 System Design validated lessons |
| M5.2 content gate | ≥5 C++ validated lessons |
| M5.3 content gate | ≥5 Python validated lessons |
| Curriculum breadth | All 20 CS topics, all 9 SD groups, all 15 C++ topics, all 10 Python topics have ≥1 lesson |
| Assessment density | ≥5 graded questions per lesson |
| Active recall | ≥2 prompts per lesson |
| Answer distribution | No position holds >40% of correct answers |
| Reference quality | ≥1 authoritative source (textbook/RFC/language spec) per lesson |

---

## 9. Relationship to Product Milestones

This curriculum plan is a **content workstream** that runs in parallel with platform engineering. It does not introduce application code, schema changes, or new dependencies.

| Platform milestone | Curriculum dependency |
|-------------------|---------------------|
| M5.1 — Content engine + CS/SD | 10 lessons delivered (PR #18 merged). Remaining CS and SD lessons can be authored continuously. |
| M5.2 — C++ + exercises | C++ static lessons can be authored now. Exercises wait for Docker infrastructure. |
| M5.3 — Python + exercises | Python static lessons can be authored now. Exercises wait for Docker infrastructure. |

The [batch plan](batch-plan.md) sequences curriculum authoring to maximise what can be validated with existing infrastructure.
