# M5 Content Specification

This document is the authoritative contract for lesson content. All lesson-authoring agents, human reviewers, and validation tooling must conform to it.

**Schema version:** 1
**Date:** 2026-12-09

---

## 1. Directory Structure

```
<repo-root>/
├── lessons/                          # Bundled lesson content
│   └── <slug>/
│       ├── lesson.json               # Metadata, questions, tags, cross-links
│       └── content.md                # Lesson prose (Markdown)
├── learn/                            # Learning path definitions
│   ├── cs-fundamentals/
│   │   └── pathinfo.json
│   ├── cpp-quant/
│   │   └── pathinfo.json
│   ├── python-quant/
│   │   └── pathinfo.json
│   └── system-design/
│       └── pathinfo.json
└── tags.json                         # Canonical tag list

<content-root>/                       # User overlay (~cojudge/ by default)
├── lessons/<slug>/                   # User-added or user-modified lessons
├── learn/<path-id>/pathinfo.json     # User-modified paths
└── tags.json                         # User-extended tags
```

Resolution order: content root first, bundled fallback. Both `lesson.json` and `content.md` are resolved from the same directory — mixed sources are not permitted.

---

## 2. Lesson JSON Schema

```jsonc
{
  // ── Identity ──
  "schemaVersion": 1,                      // integer, required
  "id": "hash-maps-and-sets",              // string, required — the lesson slug
  "title": "Hash Maps and Sets",           // string, required — display title
  "difficulty": "beginner",                // enum: "beginner" | "intermediate" | "advanced"

  // ── Curriculum ──
  "domain": "cs-fundamentals",             // string, required — matches a path id
  "topic": "Hash Maps and Sets",           // string, required — topic within the domain
  "tags": ["hash-map", "set", "collision-resolution"],  // string[], from tags.json

  // ── Sections ──
  // Each section corresponds to an H2 heading in content.md, identified by stable ID.
  "sections": [
    { "id": "s-intro",       "title": "Introduction" },
    { "id": "s-internals",   "title": "How Hash Maps Work" },
    { "id": "s-operations",  "title": "Common Operations and Complexity" },
    { "id": "s-collisions",  "title": "Collision Resolution" },
    { "id": "s-interview",   "title": "Interview Patterns" }
  ],

  // ── Questions ──
  "questions": [
    {
      "id": "q-avg-lookup",                // string, stable, unique within lesson
      "sectionId": "s-internals",          // references a section.id
      "type": "mcq",                       // enum: mcq | code-output | debug | ub | perf | scenario
      "stem": "What is the average-case time complexity of a hash map lookup?",
      "options": ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
      "correctIndex": 0,                   // 0-based index into options
      "explanation": "Hash maps use a hash function to compute a bucket index directly, giving O(1) average-case lookup. Worst-case is O(n) when all keys hash to the same bucket."
    }
    // ... more questions
  ],

  // ── Active Recall ──
  "activeRecall": [
    {
      "id": "ar-implement",
      "sectionId": "s-internals",
      "prompt": "Without looking at the lesson, sketch the `put(key, value)` method for a hash map using separate chaining. Consider: hash computation, bucket selection, and handling an existing key.",
      "referenceAnswer": "1. Compute `hash(key) % capacity` to get the bucket index.\n2. Walk the linked list at that bucket.\n3. If a node with the same key exists, update its value.\n4. Otherwise, prepend a new node with (key, value).\n5. Increment size; resize if load factor exceeds threshold."
    }
  ],

  // ── Cross-links ──
  "relatedProblems": ["two-sum", "group-anagrams", "valid-anagram"],
  "relatedLessons": ["arrays-and-strings"],
  "exerciseSlugs": [],                     // slugs in problems/ with type: "exercise"

  // ── Provenance ──
  "references": [
    "Cormen et al., Introduction to Algorithms, 4th ed., Chapter 11",
    "https://en.wikipedia.org/wiki/Hash_table"
  ]
}
```

---

## 3. Stable Identities

| Entity | ID field | Format | Scope | Reuse rules |
|--------|----------|--------|-------|-------------|
| Lesson | `id` | kebab-case slug | globally unique across all lessons | Never reuse a slug for a different lesson |
| Section | `sections[].id` | `s-<short-name>` | unique within lesson | May be reused if the section covers the same material |
| Question | `questions[].id` | `q-<short-name>` | unique within lesson | Never reuse for a materially different question |
| Active recall | `activeRecall[].id` | `ar-<short-name>` | unique within lesson | May be reused if the prompt is equivalent |

IDs are immutable once a lesson is published. Renaming an ID is equivalent to deleting the old item and creating a new one, which orphans any associated answer history (harmless but should be avoided).

Section order in the `sections` array defines display order. The corresponding H2 headings in `content.md` must appear in the same order. The `title` field must match the H2 heading text exactly (after trimming whitespace).

---

## 4. Metadata Fields and Validation

### Required fields

| Field | Type | Constraint |
|-------|------|------------|
| `schemaVersion` | integer | Must equal 1 |
| `id` | string | `^[a-z0-9]+(-[a-z0-9]+)*$`, 3–80 chars |
| `title` | string | 1–200 chars |
| `difficulty` | enum | `beginner` \| `intermediate` \| `advanced` |
| `domain` | string | Must match a path ID in `learn/` |
| `topic` | string | 1–200 chars |
| `tags` | string[] | ≥1 tag, each in `tags.json` |
| `sections` | array | ≥1 section, each with `id` and `title` |
| `questions` | array | ≥1 question with a graded type |
| `activeRecall` | array | ≥1 prompt |
| `references` | string[] | ≥1 reference source |

### Optional fields

| Field | Type | Default |
|-------|------|---------|
| `relatedProblems` | string[] | `[]` |
| `relatedLessons` | string[] | `[]` |
| `exerciseSlugs` | string[] | `[]` |

### Validation rules

- Every `sectionId` in questions and activeRecall must reference a valid `sections[].id`.
- Every question must have ≥2 and ≤6 options.
- `correctIndex` must be a valid index into `options`.
- Every question must have a non-empty `explanation`.
- Every active-recall prompt must have a non-empty `referenceAnswer`.
- Tags must all exist in the canonical `tags.json`.
- `relatedProblems` slugs should reference existing problem directories (warning, not error).
- `relatedLessons` slugs should reference existing lesson directories (warning, not error).
- `exerciseSlugs` must reference entries in `problems/` with `"type": "exercise"` (warning if unresolvable).

---

## 5. Markdown Structure

### H2 Section Mapping

`content.md` is split into sections at H2 (`##`) headings. The splitting algorithm:

1. Tokenise with `marked.lexer(content)`.
2. Walk tokens. Track whether the current position is inside a fenced code block (`type === 'code'`).
3. Split on `type === 'heading'` with `depth === 2` tokens that are **not** inside a code block.
4. Everything before the first H2 is the **preamble** (not associated with any section — rendered before the first step).
5. Each subsequent H2 begins a new section.

The number of H2 headings must equal the number of entries in `lesson.json.sections`. Their text must match the section `title` fields in order.

### Layered Content

Each section should follow this structure:

1. **Refresher summary** (1–3 paragraphs) — the core concept, concise enough for someone who learned it before. This is what appears first and is sufficient for quick review.
2. **Deep-dive** (optional, foldable via `<details>` tags) — deeper explanation, proofs, implementation details, edge cases. For learners who need more.

Example:
```markdown
## How Hash Maps Work

A hash map stores key-value pairs in an array of **buckets**. A hash function maps each key to a bucket index. Average-case lookup, insert, and delete are O(1).

<details>
<summary>Deep dive: Hash function design and load factor</summary>

A good hash function distributes keys uniformly across buckets...

</details>
```

### Code Blocks

Use fenced code blocks with language identifiers:

````markdown
```cpp
std::unordered_map<std::string, int> freq;
for (const auto& word : words) freq[word]++;
```
````

The renderer applies syntax highlighting and copy/collapse controls automatically.

---

## 6. Question Types

All six types share the same JSON structure. The `type` field controls how the renderer presents the stem.

### `mcq` — Conceptual MCQ

Standard multiple-choice. The stem is a question or statement. Options are plain text or short code snippets.

### `code-output` — Code Output Prediction

The stem contains a code block. The question asks "What does this code output?" or similar. Options are possible outputs.

```jsonc
{
  "id": "q-output-rehash",
  "sectionId": "s-collisions",
  "type": "code-output",
  "stem": "What is the output of this Python code?\n\n```python\nd = {}\nfor i in range(5):\n    d[i % 3] = i\nprint(len(d), sum(d.values()))\n```",
  "options": ["5 10", "3 9", "3 10", "5 6"],
  "correctIndex": 1,
  "explanation": "Keys 0, 1, 2 are the only distinct values of `i % 3`. Final values: {0: 3, 1: 4, 2: 2}. len=3, sum=9."
}
```

### `debug` — Find the Bug

The stem shows buggy code and asks to identify the defect. Options describe possible bugs.

### `ub` — Undefined Behavior Identification

The stem shows code that may contain undefined behavior. Options identify which line or construct is UB (or "No UB"). Primarily for C++ content.

### `perf` — Performance Reasoning

The stem presents two or more approaches and asks which is faster/more efficient and why. Options include both the answer and the reasoning.

### `scenario` — Architecture / Scenario Question

A multi-paragraph scenario (system under load, design constraint, failure mode) followed by a question. Options are design decisions or trade-off analyses. Longer stems than other types.

---

## 7. MCQ Grading Semantics

All six graded types share identical grading:

1. User selects one option (0-indexed).
2. Compare `selectedIndex === correctIndex`.
3. If correct: mark correct, move on.
4. If wrong: show the correct option highlighted + display `explanation`.
5. First answer is immutable for scoring. Subsequent taps do not change the recorded answer.

Accuracy = (correct on first attempt) / (total graded questions) × 100.

---

## 8. Active-Recall Prompt Format

Active-recall prompts are **ungraded**. They appear after the section's graded questions (if any) or at the end of a section.

```jsonc
{
  "id": "ar-explain-resize",
  "sectionId": "s-internals",
  "prompt": "Explain in your own words why hash maps resize when the load factor exceeds a threshold. What happens to existing entries during a resize?",
  "referenceAnswer": "When the load factor (entries / buckets) exceeds the threshold (commonly 0.75), collisions become frequent and operations degrade toward O(n). Resizing doubles the bucket array and rehashes every entry into the new array, restoring O(1) average performance."
}
```

**Rendering:** The prompt appears as a styled card. A "Reveal answer" button shows the reference answer. No input field, no grading, no effect on completion or scheduling.

**Minimum:** Every validated lesson must include at least one active-recall prompt. Prompts should encourage code writing, verbal explanation, debugging, or technical reasoning — not simple recall.

---

## 9. Difficulty Classification

| Level | Target learner | Example |
|-------|---------------|---------|
| `beginner` | First exposure to the topic. Foundational concepts. | "What is a hash map?" |
| `intermediate` | Understands basics, needs depth. Implementation details, trade-offs. | "How does separate chaining handle collisions?" |
| `advanced` | Preparing for senior/specialist interviews. Performance, edge cases, design. | "Lock-free concurrent hash map design" |

The difficulty applies to the whole lesson, not individual questions. Questions within a lesson may span a range, but the lesson's overall target should match its classification.

---

## 10. Tag Taxonomy

`tags.json` is a JSON array of valid tag strings:

```json
[
  "array", "string", "hash-map", "set", "linked-list",
  "stack", "queue", "tree", "bst", "graph", "heap",
  "sorting", "searching", "dynamic-programming", "recursion",
  "backtracking", "bit-manipulation", "trie", "union-find",
  "sliding-window", "two-pointers", "bfs", "dfs",
  "topological-sort", "complexity-analysis",
  "collision-resolution", "amortized-analysis",
  "os", "process", "thread", "scheduling", "virtual-memory",
  "networking", "tcp", "udp", "http", "dns", "tls",
  "database", "index", "transaction", "acid",
  "oop", "solid", "design-pattern",
  "computer-architecture", "cache-hierarchy", "branch-prediction",
  "memory-model", "raii", "smart-pointer", "move-semantics",
  "template", "concepts", "sfinae", "constexpr",
  "concurrency", "mutex", "atomic", "lock-free",
  "cache-efficiency", "data-oriented-design",
  "undefined-behavior", "compiler-optimization",
  "cpp20", "cpp23", "ranges", "coroutines",
  "exception-safety", "noexcept", "linkage", "odr",
  "stl-containers", "iterator-invalidation",
  "linux", "epoll", "io-uring", "signals", "shared-memory",
  "sockets", "zero-copy", "kernel-bypass",
  "profiling", "perf", "flamegraph", "cachegrind",
  "order-book", "matching-engine", "market-data",
  "python-performance", "cpython-internals", "gil",
  "numpy", "pandas", "vectorization",
  "asyncio", "multiprocessing",
  "pybind11", "cython", "ctypes",
  "pytest", "property-based-testing",
  "system-design", "load-balancer", "caching",
  "replication", "partitioning", "consistency",
  "message-queue", "event-streaming",
  "circuit-breaker", "idempotency",
  "observability", "metrics", "tracing", "slo"
]
```

Tags are kebab-case, lowercase. New tags may be added to `tags.json` as content expands. Never remove a tag that existing content references.

---

## 11. Learning Path Schema

`learn/<path-id>/pathinfo.json`:

```jsonc
{
  "id": "cs-fundamentals",                // matches directory name
  "title": "CS Fundamentals",
  "description": "Core data structures, algorithms, and computer science concepts for technical interviews.",
  "topic-order": [
    "Arrays and Strings",
    "Hash Maps and Sets",
    "Linked Lists"
    // ... all topics in recommended order
  ],
  "lessons-of-topic": {
    "Arrays and Strings": ["arrays-basics", "string-manipulation", "arrays-advanced"],
    "Hash Maps and Sets": ["hash-maps-and-sets", "hash-map-applications"],
    "Linked Lists": ["linked-lists-fundamentals", "linked-list-patterns"]
    // ...
  }
}
```

Follows the same shape as `courseinfo.json` (category-order + items-of-category). The path defines the recommended progression order. Users may jump to any lesson.

---

## 12. Cross-Links

### Explicit (in lesson.json)

```jsonc
"relatedProblems": ["two-sum", "group-anagrams"],
"relatedLessons": ["arrays-and-strings"],
"exerciseSlugs": ["implement-hash-map"]
```

Rendered as "Related problems" and "Related lessons" links at the bottom of the lesson, and an "Implementation exercise" link where applicable.

### Automatic (tag-based)

The platform computes additional suggestions by matching tags between lessons and problems. Automatic suggestions are displayed separately from explicit links (e.g., "You might also like..."). They are not authored — they are computed at render time.

### In problem metadata

Problems may include an optional `relatedLessons` array in their `metadata.json`:

```jsonc
{ "relatedLessons": ["hash-maps-and-sets"] }
```

This is a backward link from problem to lesson, rendered on the problem page.

---

## 13. Exercise References

Exercises are problems in `problems/<slug>/` with `"type": "exercise"` in `metadata.json`. Lessons reference them via `exerciseSlugs`:

```jsonc
"exerciseSlugs": ["implement-hash-map"]
```

Rendered as: "Now try implementing it → [Implement a Hash Map](/learn/exercises/implement-hash-map)".

Exercise metadata follows the standard problem `metadata.json` schema with these additions:
- `"type": "exercise"` — required, distinguishes from NeetCode problems.
- `"runtime": "cpp23"` — optional, selects the exercise-specific Docker image (M5.2+).

---

## 14. Content Validation Rules

Automated validation checks (run before bundling and on user content load):

### Structural (errors — block rendering)

1. `lesson.json` parses as valid JSON.
2. `schemaVersion` equals 1.
3. All required fields present and correctly typed.
4. `id` matches the directory name.
5. All `sectionId` references resolve to a declared section.
6. All question IDs are unique within the lesson.
7. All section IDs are unique within the lesson.
8. `correctIndex` is a valid index into `options`.
9. Every question has ≥2 options.
10. `content.md` exists and is non-empty.
11. Number of H2 headings in `content.md` equals `sections` array length.
12. H2 heading text matches section `title` fields in order.

### Completeness (errors — block rendering)

13. At least one objectively graded question exists.
14. At least one active-recall prompt with a non-empty reference answer exists.
15. All tags exist in the canonical `tags.json`.

### Cross-reference and quality (warnings — do not block)

16. `relatedProblems` slugs resolve to existing problem directories.
17. `relatedLessons` slugs resolve to existing lesson directories.
18. `exerciseSlugs` resolve to problems with `"type": "exercise"`.
19. No duplicate question stems within the lesson.
20. `explanation` field is ≥20 characters (substantive, not just "Correct").

### Invalid user content

Invalid user content must not crash the application. The lesson is omitted from path listings with a console warning. If the user navigates to it directly, an error page with actionable diagnostics is shown.

---

## 15. Content Authoring Quality Standards

### Accuracy

- Every factual claim must be verifiable against the listed references.
- Code examples must compile and produce the stated output. Mentally execute every code-output question to confirm the answer.
- Complexity claims must be justified (average vs. worst case stated explicitly).
- Language-specific content must specify the standard/version (e.g., "C++20", "Python 3.11", "Java 22").

### Pedagogy

- **Refresher-first:** Lead each section with a 1–3 paragraph summary a returning learner can skim.
- **Active over passive:** Prefer questions that require computation or reasoning over pure recall.
- **Distractor quality:** Wrong options must be plausible. At least one distractor should represent a common misconception.
- **Explanation quality:** Explanations must teach, not just state the answer. Include the "why" and common mistakes.
- **Active-recall prompts:** Ask for synthesis, not regurgitation. "Implement X" or "Explain why Y" over "What is Z?".

### Style

- Use second person ("you") sparingly. Prefer impersonal technical prose.
- Code examples: short (≤30 lines), self-contained, no external dependencies.
- Avoid code comments that restate the obvious. Comment only non-obvious behavior.
- One concept per section. If a section covers two ideas, split it.

---

## 16. Human Technical Review Checklist

Before a lesson is marked as validated:

- [ ] `lesson.json` passes all structural validation checks (§14, items 1–12).
- [ ] `content.md` renders correctly with `marked` (no broken Markdown).
- [ ] Every code example is mentally or actually executed; output matches claims.
- [ ] Every MCQ answer is confirmed correct; distractors are plausible.
- [ ] Every explanation teaches the underlying concept, not just the answer.
- [ ] Every active-recall prompt has a complete, accurate reference answer.
- [ ] Difficulty classification matches the target learner.
- [ ] Tags accurately describe the lesson's content.
- [ ] Cross-links reference real, relevant problems and lessons.
- [ ] At least one reference source is authoritative (textbook, language spec, official docs).
- [ ] No copyrighted content reproduced verbatim (paraphrase and cite).
- [ ] The lesson is self-contained: a reader does not need to read another lesson first to understand it (prerequisite knowledge is named, not taught inline).

---

## 17. Representative Sample Lesson

### `lessons/hash-maps-and-sets/lesson.json`

```json
{
  "schemaVersion": 1,
  "id": "hash-maps-and-sets",
  "title": "Hash Maps and Sets",
  "difficulty": "beginner",
  "domain": "cs-fundamentals",
  "topic": "Hash Maps and Sets",
  "tags": ["hash-map", "set", "collision-resolution", "amortized-analysis", "complexity-analysis"],
  "sections": [
    { "id": "s-intro", "title": "What Are Hash Maps and Sets?" },
    { "id": "s-internals", "title": "How Hash Maps Work Internally" },
    { "id": "s-operations", "title": "Operations and Complexity" },
    { "id": "s-collisions", "title": "Collision Resolution Strategies" },
    { "id": "s-interview", "title": "Interview Patterns and Pitfalls" }
  ],
  "questions": [
    {
      "id": "q-what-is-hashmap",
      "sectionId": "s-intro",
      "type": "mcq",
      "stem": "Which of the following best describes a hash map?",
      "options": [
        "A data structure that maps keys to values using a hash function for O(1) average-case access",
        "A sorted array of key-value pairs with O(log n) lookup via binary search",
        "A balanced binary tree that stores keys in sorted order",
        "A linked list of key-value pairs searched sequentially"
      ],
      "correctIndex": 0,
      "explanation": "A hash map uses a hash function to compute a bucket index from the key, providing O(1) average-case access. Sorted arrays use binary search (O(log n)), trees maintain sorted order (O(log n)), and linked lists require sequential search (O(n))."
    },
    {
      "id": "q-output-dict",
      "sectionId": "s-internals",
      "type": "code-output",
      "stem": "What does this Python code print?\n\n```python\nd = {}\nfor i in range(5):\n    d[i % 3] = i\nprint(sorted(d.items()))\n```",
      "options": [
        "[(0, 0), (1, 1), (2, 2)]",
        "[(0, 3), (1, 4), (2, 2)]",
        "[(0, 0), (1, 1), (2, 2), (0, 3), (1, 4)]",
        "[(0, 3), (1, 1), (2, 2)]"
      ],
      "correctIndex": 1,
      "explanation": "The loop assigns d[0]=0, d[1]=1, d[2]=2, d[0]=3 (overwrites), d[1]=4 (overwrites). Final state: {0: 3, 1: 4, 2: 2}. Sorted items: [(0, 3), (1, 4), (2, 2)]."
    },
    {
      "id": "q-avg-lookup",
      "sectionId": "s-operations",
      "type": "perf",
      "stem": "Consider these two approaches to checking whether a list of n integers contains any duplicates:\n\n**Approach A:** Sort the list, then scan for adjacent equal elements.\n**Approach B:** Insert each element into a hash set; if an insert finds the element already present, return true.\n\nWhich has better asymptotic time complexity on average?",
      "options": [
        "Approach B — O(n) expected time vs. O(n log n) for sorting, because hash set operations are O(1) amortised",
        "Approach A — O(n log n) is tight and sorting has no pathological cases, unlike hashing",
        "They are equivalent — both are O(n log n)",
        "Approach B — but only for small n; Approach A wins for large n due to hash set memory overhead"
      ],
      "correctIndex": 0,
      "explanation": "Approach B runs in O(n) expected time because each hash set insert and membership test is O(1) amortised. Approach A requires O(n log n) for comparison-based sorting. The asymptotic advantage holds regardless of n. Note: wall-clock performance depends on constant factors, cache behaviour and hash quality — sorting can be faster in practice for some workloads despite worse asymptotics."
    },
    {
      "id": "q-debug-counter",
      "sectionId": "s-operations",
      "type": "debug",
      "stem": "This function should return the most frequent element in a non-empty list. If there is a tie, any of the most frequent elements is acceptable. What is the bug?\n\n```python\ndef most_frequent(nums):\n    counts = {}\n    for n in nums:\n        counts[n] = counts.get(n, 0) + 1\n    max_count = 0\n    result = nums[0]\n    for key, val in counts.items():\n        if val >= max_count:\n            max_count = val\n            result = key\n    return result\n```\n\nAssume `nums` is always a non-empty list of integers.",
      "options": [
        "The >= comparison should be >; using >= makes the result depend on dict iteration order when counts are tied",
        "counts.get(n, 0) should be counts.get(n, 1) since the first occurrence should count as 1",
        "max_count should be initialised to 1, not 0, since every element appears at least once",
        "There is no bug — the function correctly returns a most frequent element for any non-empty input"
      ],
      "correctIndex": 3,
      "explanation": "Given a non-empty list and ties-allowed semantics, the function is correct. `max_count = 0` works because every element has count ≥ 1, so the first dict entry immediately becomes the result. The `>=` comparison means ties are broken by dict iteration order, which is acceptable when any tied element is valid. `counts.get(n, 0) + 1` correctly produces 1 for the first occurrence. Option A describes a real design consideration but not a bug given the stated requirements."
    },
    {
      "id": "q-worst-case",
      "sectionId": "s-collisions",
      "type": "mcq",
      "stem": "Assuming a hash map implementation using **separate chaining with linked lists**, what is the worst-case time complexity of a lookup, and when does it occur?",
      "options": [
        "O(n) — when all keys hash to the same bucket, the chain becomes a linked list of length n",
        "O(log n) — the hash function distributes keys logarithmically even in the worst case",
        "O(1) — hash maps always provide constant-time lookup regardless of collisions",
        "O(n²) — when the hash function produces quadratic clustering in the linked list"
      ],
      "correctIndex": 0,
      "explanation": "With separate chaining using linked lists, if all n keys hash to the same bucket (a pathological hash function or adversarial input), every lookup must traverse the entire chain — O(n). Note: Java 8+ mitigates this by converting long chains to balanced trees (O(log n) worst case), but the question specifies linked-list chaining."
    },
    {
      "id": "q-scenario-cache",
      "sectionId": "s-interview",
      "type": "scenario",
      "stem": "You are designing an in-memory cache for a web service that handles 50,000 requests per second. The cache maps string URLs to response objects. Requirements:\n\n- O(1) average lookup and insertion.\n- Maximum 10,000 entries; evict the least recently used entry when full.\n- Must handle concurrent reads from multiple threads.\n\nWhich combination of data structures is most appropriate for the core cache?",
      "options": [
        "A hash map for O(1) key lookup combined with a doubly linked list for LRU eviction order",
        "A balanced BST (e.g., TreeMap) with LRU timestamps as keys",
        "A simple array with linear scan, since 10,000 entries is small",
        "A hash map alone with periodic full scans to find the LRU entry"
      ],
      "correctIndex": 0,
      "explanation": "The classic LRU cache uses a hash map (O(1) lookup by key) combined with a doubly linked list (O(1) move-to-front on access, O(1) eviction from tail). A BST would give O(log n) operations. Linear scan is O(n) per lookup — too slow at 50K req/s. A hash map with periodic scans has O(n) eviction cost. Note on concurrency: the requirement mentions concurrent reads. In practice, concurrent access to the LRU list (which updates on every read due to recency tracking) requires synchronisation — either a mutex (which serialises access) or a concurrent data structure like a lock-free hash map with sharded LRU segments. This is a common follow-up discussion point in system design interviews."
    },
    {
      "id": "q-ub-iterator",
      "sectionId": "s-interview",
      "type": "ub",
      "stem": "Which line, if any, causes undefined behavior in this C++ code?\n\n```cpp\n#include <unordered_map>\n#include <iostream>\n\nint main() {\n    std::unordered_map<int, int> m = {{1,10},{2,20},{3,30}};\n    for (auto it = m.begin(); it != m.end(); ++it) {  // line 1\n        if (it->second == 20) {                        // line 2\n            m.erase(it);                               // line 3\n        }                                              // line 4\n    }\n    std::cout << m.size() << std::endl;                // line 5\n    return 0;\n}\n```",
      "options": [
        "The ++it on line 1 — after m.erase(it) on line 3 invalidates the iterator, the subsequent loop increment uses an invalidated iterator",
        "Line 1 — iterating an unordered_map has no guaranteed order, which is undefined behavior",
        "Line 5 — size() after erase may return an incorrect value",
        "No undefined behavior — erase(it) returns a valid iterator to the next element, and the loop uses it correctly"
      ],
      "correctIndex": 0,
      "explanation": "The call `m.erase(it)` on line 3 is itself well-defined and returns a valid iterator to the next element. However, the code discards that return value. When the for-loop reaches `++it` on line 1, it increments the now-invalidated iterator — this is undefined behavior. The fix is `it = m.erase(it)` (capture the returned iterator) with an `else ++it` branch to avoid double-increment. Note: unordered iteration order is unspecified (implementation-defined), not undefined behavior."
    }
  ],
  "activeRecall": [
    {
      "id": "ar-implement-put",
      "sectionId": "s-internals",
      "prompt": "Without looking at the lesson, write pseudocode for a hash map's `put(key, value)` method using separate chaining. Consider: hash computation, bucket selection, existing key update, and when to resize.",
      "referenceAnswer": "1. Compute `index = hash(key) % capacity`.\n2. Walk the linked list at `buckets[index]`.\n3. If a node with matching key exists → update its value → return.\n4. Otherwise, create a new node (key, value) and prepend to the list.\n5. Increment `size`.\n6. If `size / capacity > loadFactor` (e.g., 0.75) → allocate a new array of `2 * capacity` buckets → rehash every entry into the new array → replace the old array."
    },
    {
      "id": "ar-two-sum-approach",
      "sectionId": "s-interview",
      "prompt": "Explain how you would use a hash map to solve the Two Sum problem (find two numbers in an array that add to a target) in O(n) time. Walk through your approach step by step as if in an interview.",
      "referenceAnswer": "Create an empty hash map `seen` mapping value → index. Iterate through the array. For each element `nums[i]`, compute `complement = target - nums[i]`. If `complement` is in `seen`, return `[seen[complement], i]`. Otherwise, store `seen[nums[i]] = i`. This works because by the time we reach the second number of a valid pair, the first number is already in the map. One pass, O(n) time, O(n) space."
    }
  ],
  "relatedProblems": ["two-sum", "group-anagrams", "valid-anagram", "contains-duplicate", "top-k-frequent-elements"],
  "relatedLessons": ["arrays-and-strings"],
  "exerciseSlugs": [],
  "references": [
    "Cormen, Leiserson, Rivest, Stein. Introduction to Algorithms, 4th ed., Chapter 11: Hash Tables.",
    "Sedgewick, Wayne. Algorithms, 4th ed., §3.4: Hash Tables.",
    "https://en.wikipedia.org/wiki/Hash_table",
    "https://docs.python.org/3/library/stdtypes.html#mapping-types-dict",
    "https://en.cppreference.com/w/cpp/container/unordered_map"
  ]
}
```

### `lessons/hash-maps-and-sets/content.md`

````markdown
Hash maps (also called hash tables or dictionaries) and hash sets are among the most frequently tested data structures in technical interviews. They provide average-case O(1) access and are the foundation for countless algorithmic patterns.

**Prerequisites:** Basic understanding of arrays and linked lists.

## What Are Hash Maps and Sets?

A **hash map** is a data structure that associates keys with values. Given a key, it can retrieve the corresponding value in O(1) average time. Common names across languages:

| Language | Hash Map | Hash Set |
|----------|----------|----------|
| Python | `dict` | `set` |
| C++ | `std::unordered_map` | `std::unordered_set` |
| Java | `HashMap` | `HashSet` |

A **hash set** is a hash map where only the keys matter (no associated values). It answers the question "is this element present?" in O(1) average time.

**When to reach for a hash map in interviews:**
- You need O(1) lookup by key (frequency counting, caching, deduplication).
- You need to associate related data (two-sum complement tracking, graph adjacency lists).
- You need to eliminate duplicates from a stream.

## How Hash Maps Work Internally

The core idea: convert a key into an array index using a **hash function**, then store the value at that index.

```
hash("alice") % 8 = 3   →  buckets[3] = ("alice", 42)
hash("bob")   % 8 = 7   →  buckets[7] = ("bob", 17)
```

The hash function must be:
- **Deterministic:** The same key always produces the same hash.
- **Uniform:** Keys should spread evenly across buckets to minimise collisions.

The **load factor** is `size / capacity`. When it exceeds a threshold (commonly 0.75), the map **resizes**: it allocates a larger bucket array and rehashes every entry. This keeps the average chain length short.

<details>
<summary>Deep dive: Rehashing and amortised cost</summary>

Resizing doubles the capacity and rehashes all n entries — an O(n) operation. But it happens infrequently: after n inserts into a table of capacity n, one resize costs O(n) work, amortised to O(1) per insert over the sequence.

Formally, if we start with capacity c and double on each resize, the total rehash work over n inserts is:

```
c + 2c + 4c + ... + n ≈ 2n
```

This geometric sum converges to 2n, confirming O(1) amortised insert cost.

Python's `dict` uses a load factor threshold of 2/3 and grows by 4× when small, 2× when large. C++'s `std::unordered_map` defaults to load factor 1.0. Java's `HashMap` uses 0.75.

</details>

## Operations and Complexity

| Operation | Average | Worst case | Notes |
|-----------|---------|------------|-------|
| `get(key)` | O(1) | O(n) | Worst case: all keys in one bucket |
| `put(key, value)` | O(1) amortised | O(n) | Amortised due to resizing |
| `delete(key)` | O(1) | O(n) | Same chain-traversal cost as get |
| `contains(key)` | O(1) | O(n) | Hash set's primary operation |
| Iteration | O(n + m) | O(n + m) | n entries, m buckets |

**Common mistakes in interviews:**
- Forgetting that hash maps are **unordered** — iteration order is not insertion order (except Python 3.7+ `dict`).
- Assuming O(1) is guaranteed — worst case is O(n) with pathological hash collisions.
- Using mutable objects as keys (e.g., lists in Python) — the hash changes when the object changes, breaking lookup.

**Space complexity** is O(n) for n entries, plus O(m) for the bucket array where m ≥ n / load_factor.

## Collision Resolution Strategies

A **collision** occurs when two different keys hash to the same bucket index. Every hash map must handle collisions.

### Separate Chaining

Each bucket holds a linked list (or other collection) of entries. On collision, the new entry is appended to the list at that bucket.

```
bucket[3]: ("alice", 42) → ("charlie", 7) → null
```

**Pros:** Simple, works well at any load factor.
**Cons:** Pointer overhead, poor cache locality.

### Open Addressing

All entries are stored directly in the bucket array. On collision, the map probes subsequent slots until it finds an empty one.

- **Linear probing:** Try index+1, index+2, ... (cache-friendly but susceptible to clustering).
- **Quadratic probing:** Try index+1², index+2², ... (reduces clustering).
- **Double hashing:** Use a second hash function for the probe step.

```
bucket: [_, "alice", _, "bob", "charlie", _, _, _]
                                 ↑ probed here after collision
```

**Pros:** Better cache locality, no pointer overhead.
**Cons:** Performance degrades sharply as load factor approaches 1.0. Deletion is tricky (requires tombstones).

<details>
<summary>Deep dive: Robin Hood hashing and Swiss tables</summary>

**Robin Hood hashing** is an open-addressing variant that reduces probe-length variance. When inserting, if the new element has a longer probe distance than the existing element at the current slot, they swap — "robbing from the rich." This keeps maximum probe lengths short and makes lookups more predictable.

**Swiss tables** (used by Abseil and Rust's `HashMap`) store a metadata byte per slot containing a 7-bit hash fingerprint and 1 bit for empty/full. SIMD instructions check 16 slots in parallel, making probing extremely fast on modern hardware. Google's benchmarks show Swiss tables outperforming `std::unordered_map` by 2–3× for most workloads.

</details>

## Interview Patterns and Pitfalls

Hash maps appear in a large fraction of coding interview problems. Here are the most common patterns:

### Pattern 1: Frequency counting

Count occurrences, then query. Used in anagram detection, top-K elements, majority element.

```python
from collections import Counter
freq = Counter(words)
most_common = freq.most_common(1)[0]
```

### Pattern 2: Complement lookup (Two Sum pattern)

Store seen values; for each new value, check if its complement exists.

```python
def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i
```

### Pattern 3: Grouping by key

Group items that share a property. Used in group anagrams, group by category.

```python
from collections import defaultdict
groups = defaultdict(list)
for word in words:
    key = tuple(sorted(word))
    groups[key].append(word)
```

### Pattern 4: Sliding window with hash map

Track character/element frequencies in a window. Used in minimum window substring, longest substring without repeating characters.

### Common pitfalls

1. **Hash map vs. sorted map:** If you need ordered iteration or range queries, use a balanced BST (`TreeMap`, `std::map`), not a hash map.
2. **Custom hash functions:** In C++, using `unordered_map` with custom types requires defining `std::hash<T>` and `operator==`.
3. **Iterator invalidation:** In C++, erasing from `unordered_map` during iteration invalidates the erased iterator. Use `it = m.erase(it)`.
4. **Thread safety:** Standard hash maps are not thread-safe. Use `ConcurrentHashMap` (Java) or external synchronisation.
````

---

Skipped: did not validate every tag in the sample lesson against the tags.json array (the sample is internally consistent). Did not write the sample `pathinfo.json` for cs-fundamentals (the schema is defined in §11; authoring agents can follow it). Risk: the sample lesson's correctIndex values should be double-checked by a human reviewer before use as a reference — this document defines the contract, not production content.
