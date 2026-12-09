import { existsSync, readFileSync } from 'node:fs'
import { loadLessonSync, loadTagsWithDiagnostics, loadPathDefinitionSync } from './lessonContent'
import type { ContentContext } from './lessonContent'
import { splitMarkdownSections } from '../utils/markdown'
import { isSafeSegment, getBundledProblemsDir, getProblemsDir, getBundledLessonsDir, getLessonsDir } from './contentPaths'
import path from 'node:path'

export interface ValidationResult {
  slug: string
  errors: string[]
  warnings: string[]
}

const VALID_TYPES = new Set(['mcq', 'code-output', 'debug', 'ub', 'perf', 'scenario'])
const VALID_DIFFICULTIES = new Set(['beginner', 'intermediate', 'advanced'])
const SLUG_RE = /^[a-z0-9][a-z0-9-]*[a-z0-9]$/
const SECTION_ID_RE = /^s-[a-z0-9][a-z0-9-]*$/
const QUESTION_ID_RE = /^q-[a-z0-9][a-z0-9-]*$/
const AR_ID_RE = /^ar-[a-z0-9][a-z0-9-]*$/
const MIN_SLUG_LENGTH = 3
const MAX_SLUG_LENGTH = 80

function problemExists(slug: string, context?: ContentContext): boolean {
  if (!isSafeSegment(slug)) return false
  try {
    if (context?.mode === 'bundled-only') return existsSync(path.join(getBundledProblemsDir(), slug))
    return existsSync(path.join(getProblemsDir(), slug)) || existsSync(path.join(getBundledProblemsDir(), slug))
  } catch {
    return false
  }
}

function lessonExists(slug: string, context?: ContentContext): boolean {
  if (!isSafeSegment(slug)) return false
  try {
    if (context?.mode === 'bundled-only') return existsSync(path.join(getBundledLessonsDir(), slug))
    return existsSync(path.join(getLessonsDir(), slug)) || existsSync(path.join(getBundledLessonsDir(), slug))
  } catch {
    return false
  }
}

function exerciseHasType(slug: string, context?: ContentContext): boolean {
  if (!problemExists(slug, context)) return false
  const dirs = context?.mode === 'bundled-only'
    ? [getBundledProblemsDir()]
    : [getProblemsDir(), getBundledProblemsDir()]
  for (const dir of dirs) {
    const metaPath = path.join(dir, slug, 'metadata.json')
    try {
      const raw = readFileSync(metaPath, 'utf-8')
      const json = JSON.parse(raw)
      if (json && typeof json === 'object' && json.type === 'exercise') return true
    } catch { /* continue */ }
  }
  return false
}

export interface ValidateLessonOptions {
  canonicalTags?: string[]
  context?: ContentContext
}

export function validateLesson(slug: string, opts?: string[] | ValidateLessonOptions): ValidationResult {
  // Backward compat: accept string[] or options object
  const options: ValidateLessonOptions = Array.isArray(opts) ? { canonicalTags: opts } : (opts ?? {})
  const errors: string[] = []
  const warnings: string[] = []

  const result = loadLessonSync(slug, options.context)
  if ('error' in result) {
    return { slug, errors: [result.error], warnings }
  }

  const lesson = result

  // Schema version
  if (lesson.schemaVersion !== 1) {
    errors.push(`schemaVersion must be 1, got ${lesson.schemaVersion}`)
  }

  // ID format and match
  if (!SLUG_RE.test(lesson.id)) {
    errors.push(`id "${lesson.id}" must be lowercase kebab-case (a-z0-9 and hyphens)`)
  }
  if (lesson.id.length < MIN_SLUG_LENGTH) {
    errors.push(`id "${lesson.id}" must be at least ${MIN_SLUG_LENGTH} characters`)
  }
  if (lesson.id.length > MAX_SLUG_LENGTH) {
    errors.push(`id exceeds maximum length of ${MAX_SLUG_LENGTH}`)
  }
  if (lesson.id !== slug) {
    errors.push(`id "${lesson.id}" does not match directory slug "${slug}"`)
  }

  // Difficulty
  if (!VALID_DIFFICULTIES.has(lesson.difficulty)) {
    errors.push(`Invalid difficulty: "${lesson.difficulty}". Must be beginner, intermediate, or advanced`)
  }

  // Tags — at least one, non-empty strings
  if (lesson.tags.length === 0) {
    errors.push('At least one tag is required')
  }
  for (let i = 0; i < lesson.tags.length; i++) {
    if (!lesson.tags[i].trim()) errors.push(`tags[${i}] is empty`)
  }

  // References — at least one
  if (lesson.references.length === 0) {
    errors.push('references must contain at least one entry')
  }
  for (let i = 0; i < lesson.references.length; i++) {
    if (!lesson.references[i].trim()) errors.push(`references[${i}] is empty`)
  }

  // Section IDs unique + format
  const sectionIds = new Set<string>()
  for (const s of lesson.sections) {
    if (!SECTION_ID_RE.test(s.id)) {
      errors.push(`Section ID "${s.id}" must match pattern s-<lowercase-kebab>`)
    }
    if (sectionIds.has(s.id)) errors.push(`Duplicate section ID: ${s.id}`)
    sectionIds.add(s.id)
  }

  // Question IDs unique + full validation
  const questionIds = new Set<string>()
  const questionStems = new Set<string>()
  for (const q of lesson.questions) {
    if (!QUESTION_ID_RE.test(q.id)) {
      errors.push(`Question ID "${q.id}" must match pattern q-<lowercase-kebab>`)
    }
    if (questionIds.has(q.id)) errors.push(`Duplicate question ID: ${q.id}`)
    questionIds.add(q.id)

    if (!sectionIds.has(q.sectionId)) {
      errors.push(`Question "${q.id}" references non-existent section "${q.sectionId}"`)
    }

    if (!VALID_TYPES.has(q.type)) {
      errors.push(`Question "${q.id}" has invalid type: "${q.type}"`)
    }

    if (!q.stem.trim()) {
      errors.push(`Question "${q.id}" has empty stem`)
    }

    if (!q.explanation.trim()) {
      errors.push(`Question "${q.id}" has empty explanation`)
    }

    if (!Array.isArray(q.options) || q.options.length < 2) {
      errors.push(`Question "${q.id}" must have at least 2 options`)
    } else if (q.options.length > 6) {
      errors.push(`Question "${q.id}" must have at most 6 options`)
    } else {
      for (let oi = 0; oi < q.options.length; oi++) {
        if (!q.options[oi].trim()) errors.push(`Question "${q.id}" option ${oi} is empty`)
      }
      if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex >= q.options.length) {
        errors.push(`Question "${q.id}": correctIndex ${q.correctIndex} out of range [0, ${q.options.length - 1}]`)
      }
    }

    if (q.explanation.length < 20) {
      warnings.push(`Question "${q.id}": explanation is very short (${q.explanation.length} chars)`)
    }

    if (questionStems.has(q.stem)) {
      warnings.push(`Question "${q.id}": duplicate stem`)
    }
    questionStems.add(q.stem)
  }

  // Active recall validation
  const arIds = new Set<string>()
  for (const ar of lesson.activeRecall) {
    if (!AR_ID_RE.test(ar.id)) {
      errors.push(`Active-recall ID "${ar.id}" must match pattern ar-<lowercase-kebab>`)
    }
    if (arIds.has(ar.id)) errors.push(`Duplicate active-recall ID: ${ar.id}`)
    arIds.add(ar.id)
    if (!sectionIds.has(ar.sectionId)) {
      errors.push(`Active recall "${ar.id}" references non-existent section "${ar.sectionId}"`)
    }
    if (!ar.prompt.trim()) errors.push(`Active recall "${ar.id}" has empty prompt`)
    if (!ar.referenceAnswer.trim()) errors.push(`Active recall "${ar.id}" has empty referenceAnswer`)
  }

  // Completeness
  if (lesson.questions.length === 0) {
    errors.push('Zero objectively graded questions')
  }
  if (lesson.activeRecall.length === 0) {
    errors.push('Zero active-recall prompts')
  }

  // H2 section matching
  const mdSections = splitMarkdownSections(lesson.contentMd)
  if (mdSections.length !== lesson.sections.length) {
    errors.push(`H2 heading count (${mdSections.length}) does not match sections array length (${lesson.sections.length})`)
  } else {
    for (let i = 0; i < mdSections.length; i++) {
      const mdTitle = mdSections[i].title.trim()
      const jsonTitle = lesson.sections[i].title.trim()
      if (mdTitle !== jsonTitle) {
        errors.push(`Section ${i}: H2 heading "${mdTitle}" does not match section title "${jsonTitle}"`)
      }
    }
  }

  // Canonical tags — fail-closed: always validate
  const tagsResult = options.canonicalTags ? { tags: options.canonicalTags, errors: [] as string[] } : loadTagsWithDiagnostics(options.context)
  if (tagsResult.errors.length > 0) {
    for (const e of tagsResult.errors) errors.push(`Tag config: ${e}`)
  }
  if (tagsResult.tags.length > 0) {
    const tagSet = new Set(tagsResult.tags)
    for (const tag of lesson.tags) {
      if (!tagSet.has(tag)) {
        errors.push(`Unknown tag: "${tag}" (not in canonical tags.json)`)
      }
    }
  } else if (tagsResult.errors.length === 0) {
    errors.push('Canonical tags.json is empty — cannot validate tags')
  }

  // Domain/path membership validation
  try {
    const pathResult = loadPathDefinitionSync(lesson.domain, options.context)
    if ('error' in pathResult) {
      errors.push(`Domain "${lesson.domain}" does not reference a valid path: ${pathResult.error}`)
    } else {
      if (!pathResult.topicOrder.includes(lesson.topic)) {
        warnings.push(`Topic "${lesson.topic}" not found in path "${lesson.domain}" topic-order`)
      }
      const topicLessons = pathResult.lessonsOfTopic[lesson.topic]
      if (topicLessons && !topicLessons.includes(lesson.id)) {
        warnings.push(`Lesson "${lesson.id}" not listed in path "${lesson.domain}" under topic "${lesson.topic}"`)
      }
    }
  } catch {
    // Path loading failed — domain check is best-effort
    warnings.push(`Could not load path "${lesson.domain}" to verify domain membership`)
  }

  // Cross-link warnings
  for (const s of lesson.relatedProblems) {
    if (!isSafeSegment(s)) { warnings.push(`relatedProblems: "${s}" is invalid`); continue }
    if (!problemExists(s, options.context)) warnings.push(`relatedProblems: "${s}" not found`)
  }
  for (const s of lesson.relatedLessons) {
    if (!isSafeSegment(s)) { warnings.push(`relatedLessons: "${s}" is invalid`); continue }
    if (!lessonExists(s, options.context)) warnings.push(`relatedLessons: "${s}" not found`)
  }
  for (const s of lesson.exerciseSlugs) {
    if (!isSafeSegment(s)) { warnings.push(`exerciseSlugs: "${s}" is invalid`); continue }
    if (!problemExists(s, options.context)) {
      warnings.push(`exerciseSlugs: "${s}" not found`)
    } else if (!exerciseHasType(s, options.context)) {
      warnings.push(`exerciseSlugs: "${s}" exists but does not have type "exercise"`)
    }
  }

  return { slug, errors, warnings }
}

// ── Path Validation ─────────────────────────────────────────

export function validatePath(pathId: string, context?: ContentContext): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  const result = loadPathDefinitionSync(pathId, context)
  if ('error' in result) {
    return { slug: pathId, errors: [result.error], warnings }
  }

  if (result.id && result.id !== pathId) {
    errors.push(`Path id "${result.id}" does not match directory "${pathId}"`)
  }
  if (!result.title.trim()) errors.push('title is required')
  if (result.topicOrder.length === 0) errors.push('topic-order must not be empty')

  const topicSet = new Set<string>()
  for (const t of result.topicOrder) {
    if (topicSet.has(t)) errors.push(`Duplicate topic in topic-order: "${t}"`)
    topicSet.add(t)
  }

  for (const t of result.topicOrder) {
    if (!result.lessonsOfTopic[t]) errors.push(`Topic "${t}" in topic-order has no lessons-of-topic entry`)
  }

  for (const t of Object.keys(result.lessonsOfTopic)) {
    if (!topicSet.has(t)) errors.push(`Topic "${t}" in lessons-of-topic not in topic-order`)
  }

  const allLessons = new Set<string>()
  for (const [, slugs] of Object.entries(result.lessonsOfTopic)) {
    for (const s of slugs) {
      if (allLessons.has(s)) errors.push(`Duplicate lesson "${s}" across topics`)
      allLessons.add(s)
    }
  }

  return { slug: pathId, errors, warnings }
}

// ── Tags Config Validation ──────────────────────────────────

export function validateTagsConfig(context?: ContentContext): ValidationResult {
  const result = loadTagsWithDiagnostics(context)
  const errors = [...result.errors]
  if (result.tags.length === 0 && result.errors.length === 0) {
    errors.push('tags.json is empty — at least one tag is required')
  }
  return { slug: 'tags.json', errors, warnings: [] }
}
