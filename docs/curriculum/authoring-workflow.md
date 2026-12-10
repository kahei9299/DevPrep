# Curriculum Authoring Workflow

**Date:** 2026-12-10
**Status:** Proposed — pending review

This document defines the repeatable process for authoring, reviewing, and validating curriculum lessons. All roles and gates apply to every lesson regardless of path.

---

## 1. Roles

| Role | Responsibility | Who |
|------|---------------|-----|
| **Lesson Author** | Writes `lesson.json` and `content.md` conforming to the content specification. Runs the authoritative validator. Verifies answers. | AI agent (fork or subagent) |
| **Independent Technical Reviewer** | Reads lesson files without having authored them. Verifies every answer, executes code, checks complexity claims, flags ambiguity. | Separate AI agent (fresh, not fork) |
| **Adversarial Reviewer** | Attempts to find wrong answers, defensible alternatives, imprecise terminology, unsupported absolute claims. Checks consistency between question, options, explanation, and teaching material. | Separate AI agent or human |
| **Human Reviewer** | Final technical sign-off per M5 content specification §16. Checks accuracy, pedagogy, and interview relevance against their domain expertise. | Product owner or domain expert |
| **Automated Validator** | Runs `node scripts/validate-lessons.mjs --bundled-only`. Structural checks only — does not verify technical correctness. | CI or manual |

**Independent AI review is never classified as human validation.** All lessons remain "pending human technical review" until a human with domain expertise signs off.

---

## 2. Workflow Stages

### Stage 1 — Authoring

**Input:** Lesson definition from [lesson-inventory.md](lesson-inventory.md) (slug, topic, difficulty, objectives, key concepts, references, assessment types).

**Process:**
1. Author creates `lessons/<slug>/lesson.json` and `lessons/<slug>/content.md`.
2. Follows the [M5 content specification](../architecture/m5-content-specification.md) exactly.
3. Runs `node scripts/validate-lessons.mjs --bundled-only <slug>` — must pass with 0 errors.
4. Verifies every `correctIndex` by independent reasoning (not by assuming the first option is correct).
5. Executes code-output questions in a Python or C++ interpreter.
6. Computes numerical answers independently.
7. Checks answer position distribution (flag as quality warning if any index holds >40% of a lesson's answers — not a hard gate).

**Output:** Lesson files passing structural validation with author-verified answers.

### Stage 2 — Independent Technical Review

**Input:** Authored lesson files.

**Process:**
1. A reviewer who did not author the lesson reads both files.
2. For every question:
   - Independently determine which answer is correct.
   - Flag if the marked answer is wrong.
   - Flag if multiple answers are defensible under reasonable interpretation.
   - Execute code-output questions.
   - Verify numerical calculations.
3. For content.md:
   - Check complexity claims (average vs worst vs amortised vs expected).
   - Check technical terminology precision.
   - Verify that explanations teach the "why."
   - Confirm code examples are self-contained and correct.
4. For cross-links:
   - Verify `relatedProblems` slugs exist in `problems/`.
   - Verify `relatedLessons` slugs exist in `lessons/`.
   - Verify all tags exist in `tags.json`.

**Output:** Per-lesson review report documenting findings. See report template below.

### Stage 3 — Adversarial Review

**Input:** Lesson files and independent review report.

**Process:**
1. For every question, attempt to construct a scenario where a different option is correct.
2. Check for unsupported absolute claims ("always," "never," "must") that have exceptions.
3. Check consistency between:
   - Question stem and correct option.
   - Correct option and explanation.
   - Explanation and teaching material in content.md.
   - Teaching material and referenced sources.
4. Check for implicit assumptions not stated in the question stem.
5. Verify that explanations for wrong options are fair (not strawmen).

**Output:** List of ambiguous or contested questions with specific objections.

### Stage 4 — Correction

**Input:** Review findings from stages 2 and 3.

**Process:**
1. Apply corrections. Preserve stable IDs unless a question's meaning materially changes.
2. When changing options, verify the `correctIndex` still points to the right option.
3. Re-run the authoritative validator.
4. Re-execute any code-output questions whose options changed.

**Output:** Corrected lesson files passing validation.

### Stage 5 — Automated Validation

**Input:** Corrected lesson files.

**Process:**
1. Run `node scripts/validate-lessons.mjs --bundled-only` on the full lesson set.
2. Verify 0 errors, 0 warnings.
3. Verify cross-link integrity (all relatedProblems and relatedLessons resolve).
4. Audit answer position distribution across the batch.

**Output:** Validation report (JSON from validator + position distribution).

### Stage 6 — Human Technical Review

**Input:** Lesson files, review reports, validation results.

**Process:**
1. Human reviewer follows the checklist in M5 content specification §16.
2. Focus areas: accuracy, pedagogy, interview relevance, distractor quality.
3. Mark each lesson as approved or requiring revisions.

**Output:** Human sign-off or revision requests. Lessons move from "pending human review" to "human-reviewed" only after this stage.

---

## 3. Review Report Template

Each independent review produces a report per lesson:

```markdown
## [slug]

**Reviewer:** [agent name or human name]
**Date:** YYYY-MM-DD

### Questions reviewed
- Total: N
- Code-output executed: N
- Numerical verified: N

### Answer verification
- All correct / [list wrong or ambiguous questions]

### Technical findings
- [Finding 1]
- [Finding 2]
- None

### Corrections applied
- [Correction 1]
- [Correction 2]
- None

### Cross-link verification
- relatedProblems: N/N resolved
- relatedLessons: N/N resolved

### Reference verification
- Verified: N
- Broken: N
- Unverifiable: N

### Automated validation
- Errors: 0
- Warnings: 0

### Human review status
- [ ] Pending human technical review
```

---

## 4. Batch Authoring Process

Lessons are authored in batches (5–10 per batch, as defined in [batch-plan.md](batch-plan.md)).

**Per-batch process:**

1. **Branch:** Create `feat/curriculum-batch-N` from latest `main`.
2. **Author:** Fork one agent per lesson for parallel authoring. Each agent gets the lesson definition from the inventory.
3. **Initial validation:** Run the authoritative validator across the batch.
4. **Independent review:** Launch fresh reviewer agents (not the authoring agents).
5. **Adversarial review:** Launch adversarial reviewer agents.
6. **Corrections:** Apply all findings. Re-validate.
7. **Answer audit:** Check position distribution across the batch.
8. **Commit:** One commit per lesson or coherent group for reviewable diffs.
9. **PR:** Create PR against `main` with per-lesson review reports in the description.
10. **Provisional merge:** After independent AI review, adversarial review, and authoritative validation, content may be merged provisionally. Human technical review status remains "pending" until explicitly performed. Human review is required for formal milestone acceptance but does not block provisional content availability.

**Parallel batches:** Multiple batches can be in progress simultaneously on separate branches, as long as they don't modify overlapping files. Tags.json and pathinfo.json updates must be coordinated through a single batch integration agent to prevent conflicts and duplicate validators.

**Exercise references:** Lesson `exerciseSlugs` must remain empty until the referenced exercise is authored and merged. Do not reference exercises that do not exist yet.

---

## 5. Quality Gates

A lesson is ready for human review when all of the following are true:

| Gate | Verified by |
|------|------------|
| Passes authoritative validator (0 errors, 0 warnings) | Automated |
| Every answer independently verified correct | Independent reviewer |
| No question has multiple defensible answers | Adversarial reviewer |
| Code-output questions verified by execution | Author + reviewer |
| Numerical answers verified by computation | Author + reviewer |
| All cross-links resolve | Automated |
| References include ≥1 authoritative source | Reviewer |
| Answer positions distributed (warning if any index >40%) | Automated |
| Explanations teach the "why," not just state the answer | Reviewer |
| Active-recall prompts require synthesis | Reviewer |
| Technical terminology is precise | Reviewer |
| Content specification compliance (schema, sections, IDs) | Automated |
| Compiler/runtime/platform assumptions documented for implementation-dependent questions | Author + reviewer |
| UB and concurrency answers justified by standards reasoning, not execution alone | Adversarial reviewer |

---

## 6. Tag and Path Management

When a batch introduces lessons for a new topic:

1. Add any needed tags to `tags.json` (preserving existing tags, alphabetical within groups).
2. Add the topic to the appropriate `learn/<path>/pathinfo.json` `topic-order` array.
3. Add the lesson slug to `lessons-of-topic` under the correct topic.
4. Verify: `node scripts/validate-lessons.mjs --bundled-only` shows 0 warnings for topic membership.

---

## 7. Constraints

- **No application code changes.** Curriculum work produces only content files (`lessons/`, `learn/`, `tags.json`).
- **No schema changes.** Content conforms to schemaVersion 1.
- **No new dependencies.** No npm packages, Docker images, or build changes.
- **No production lesson authoring during planning.** The [lesson-inventory.md](lesson-inventory.md) defines what to build; actual authoring happens in separate branches per the batch plan.
- **C++/Python exercises wait for infrastructure.** Static lessons for all paths can be authored now. Implementation exercises require M5.2 (C++) or M5.3 (Python) Docker infrastructure.
