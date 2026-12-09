import { existsSync, readFileSync } from 'node:fs'
import { loadLessonSync, loadTagsSync } from './lessonContent'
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

function problemExists(slug: string): boolean {
  if (!isSafeSegment(slug)) return false
  try {
    return existsSync(path.join(getProblemsDir(), slug)) || existsSync(path.join(getBundledProblemsDir(), slug))
  } catch {
    return false
  }
}

function lessonExists(slug: string): boolean {
  if (!isSafeSegment(slug)) return false
  try {
    return existsSync(path.join(getLessonsDir(), slug)) || existsSync(path.join(getBundledLessonsDir(), slug))
  } catch {
    return false
  }
}

function exerciseHasType(slug: string): boolean {
  if (!problemExists(slug)) return false
  for (const dir of [getProblemsDir(), getBundledProblemsDir()]) {
    const metaPath = path.join(dir, slug, 'metadata.json')
    try {
      const raw = readFileSync(metaPath, 'utf-8')
      const json = JSON.parse(raw)
      if (json && typeof json === 'object' && json.type === 'exercise') return true
    } catch { /* continue */ }
  }
  return false
}

export function validateLesson(slug: string, canonicalTags?: string[]): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  const result = loadLessonSync(slug)
  if ('error' in result) {
    return { slug, errors: [result.error], warnings }
  }

  const lesson = result

  // Schema version
  if (lesson.schemaVersion !== 1) {
    errors.push(`schemaVersion must be 1, got ${lesson.schemaVersion}`)
  }

  // ID matches slug
  if (lesson.id !== slug) {
    errors.push(`id "${lesson.id}" does not match directory slug "${slug}"`)
  }

  // Difficulty
  if (!VALID_DIFFICULTIES.has(lesson.difficulty)) {
    errors.push(`Invalid difficulty: "${lesson.difficulty}". Must be beginner, intermediate, or advanced`)
  }

  // Tags — non-empty strings
  for (let i = 0; i < lesson.tags.length; i++) {
    if (!lesson.tags[i].trim()) errors.push(`tags[${i}] is empty`)
  }

  // References — non-empty strings
  if (lesson.references.length === 0) {
    errors.push('references must contain at least one entry')
  }
  for (let i = 0; i < lesson.references.length; i++) {
    if (!lesson.references[i].trim()) errors.push(`references[${i}] is empty`)
  }

  // Section IDs unique + format
  const sectionIds = new Set<string>()
  for (const s of lesson.sections) {
    if (sectionIds.has(s.id)) errors.push(`Duplicate section ID: ${s.id}`)
    sectionIds.add(s.id)
  }

  // Question IDs unique + full validation
  const questionIds = new Set<string>()
  const questionStems = new Set<string>()
  for (const q of lesson.questions) {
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

  // Tags — canonical
  const tags = canonicalTags ?? loadTagsSync()
  if (tags.length > 0) {
    const tagSet = new Set(tags)
    for (const tag of lesson.tags) {
      if (!tagSet.has(tag)) {
        errors.push(`Unknown tag: "${tag}" (not in canonical tags.json)`)
      }
    }
  }

  // Cross-link warnings (validate slugs before filesystem access)
  for (const s of lesson.relatedProblems) {
    if (!isSafeSegment(s)) { warnings.push(`relatedProblems: "${s}" is invalid`); continue }
    if (!problemExists(s)) warnings.push(`relatedProblems: "${s}" not found`)
  }
  for (const s of lesson.relatedLessons) {
    if (!isSafeSegment(s)) { warnings.push(`relatedLessons: "${s}" is invalid`); continue }
    if (!lessonExists(s)) warnings.push(`relatedLessons: "${s}" not found`)
  }
  for (const s of lesson.exerciseSlugs) {
    if (!isSafeSegment(s)) { warnings.push(`exerciseSlugs: "${s}" is invalid`); continue }
    if (!problemExists(s)) {
      warnings.push(`exerciseSlugs: "${s}" not found`)
    } else if (!exerciseHasType(s)) {
      warnings.push(`exerciseSlugs: "${s}" exists but does not have type "exercise"`)
    }
  }

  return { slug, errors, warnings }
}
