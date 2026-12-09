import { existsSync } from 'node:fs'
import { loadLessonSync, loadTagsSync } from './lessonContent'
import { splitMarkdownSections } from '../utils/markdown'
import { resolveLessonDirSync, getBundledProblemsDir, getProblemsDir, getBundledLessonsDir, getLessonsDir } from './contentPaths'
import path from 'node:path'

export interface ValidationResult {
  slug: string
  errors: string[]
  warnings: string[]
}

const VALID_TYPES = new Set(['mcq', 'code-output', 'debug', 'ub', 'perf', 'scenario'])
const VALID_DIFFICULTIES = new Set(['beginner', 'intermediate', 'advanced'])
const REQUIRED_FIELDS = ['schemaVersion', 'id', 'title', 'difficulty', 'domain', 'topic', 'tags', 'sections', 'questions', 'activeRecall', 'references'] as const

function problemExists(slug: string): boolean {
  try {
    return existsSync(path.join(getProblemsDir(), slug)) || existsSync(path.join(getBundledProblemsDir(), slug))
  } catch {
    return false
  }
}

function lessonExists(slug: string): boolean {
  try {
    return existsSync(path.join(getLessonsDir(), slug)) || existsSync(path.join(getBundledLessonsDir(), slug))
  } catch {
    return false
  }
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

  // Required fields
  for (const field of REQUIRED_FIELDS) {
    if (lesson[field] === undefined || lesson[field] === null) {
      errors.push(`Missing required field: ${field}`)
    }
  }

  // ID matches slug
  if (lesson.id !== slug) {
    errors.push(`id "${lesson.id}" does not match directory slug "${slug}"`)
  }

  // Difficulty
  if (!VALID_DIFFICULTIES.has(lesson.difficulty)) {
    errors.push(`Invalid difficulty: "${lesson.difficulty}". Must be beginner, intermediate, or advanced`)
  }

  // Section IDs unique
  const sectionIds = new Set<string>()
  for (const s of lesson.sections) {
    if (sectionIds.has(s.id)) errors.push(`Duplicate section ID: ${s.id}`)
    sectionIds.add(s.id)
  }

  // Question IDs unique + validation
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

    if (!Array.isArray(q.options) || q.options.length < 2) {
      errors.push(`Question "${q.id}" must have at least 2 options`)
    } else if (typeof q.correctIndex !== 'number' || q.correctIndex < 0 || q.correctIndex >= q.options.length) {
      errors.push(`Question "${q.id}": correctIndex ${q.correctIndex} out of range [0, ${q.options.length - 1}]`)
    }

    if (q.explanation && q.explanation.length < 20) {
      warnings.push(`Question "${q.id}": explanation is very short (${q.explanation.length} chars)`)
    }

    if (questionStems.has(q.stem)) {
      warnings.push(`Question "${q.id}": duplicate stem`)
    }
    questionStems.add(q.stem)
  }

  // Active recall validation
  for (const ar of lesson.activeRecall) {
    if (!sectionIds.has(ar.sectionId)) {
      errors.push(`Active recall "${ar.id}" references non-existent section "${ar.sectionId}"`)
    }
  }

  // Completeness: graded questions and active recall
  if (lesson.questions.length === 0) {
    errors.push('Zero objectively graded questions')
  }

  if (lesson.activeRecall.length === 0) {
    errors.push('Zero active-recall prompts')
  }

  // H2 section matching
  const sections = splitMarkdownSections(lesson.contentMd)
  if (sections.length !== lesson.sections.length) {
    errors.push(`H2 heading count (${sections.length}) does not match sections array length (${lesson.sections.length})`)
  } else {
    for (let i = 0; i < sections.length; i++) {
      const mdTitle = sections[i].title.trim()
      const jsonTitle = lesson.sections[i].title.trim()
      if (mdTitle !== jsonTitle) {
        errors.push(`Section ${i}: H2 heading "${mdTitle}" does not match section title "${jsonTitle}"`)
      }
    }
  }

  // Tags validation
  if (canonicalTags) {
    const tagSet = new Set(canonicalTags)
    for (const tag of lesson.tags) {
      if (!tagSet.has(tag)) {
        errors.push(`Unknown tag: "${tag}" (not in canonical tags.json)`)
      }
    }
  }

  // Cross-link warnings
  for (const slug of lesson.relatedProblems) {
    if (!problemExists(slug)) {
      warnings.push(`relatedProblems: "${slug}" not found`)
    }
  }
  for (const slug of lesson.relatedLessons) {
    if (!lessonExists(slug)) {
      warnings.push(`relatedLessons: "${slug}" not found`)
    }
  }
  for (const slug of lesson.exerciseSlugs) {
    if (!problemExists(slug)) {
      warnings.push(`exerciseSlugs: "${slug}" not found`)
    }
  }

  return { slug, errors, warnings }
}
