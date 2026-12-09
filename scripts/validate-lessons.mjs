#!/usr/bin/env node

/**
 * CLI tool: validate all bundled lessons.
 * Outputs JSON validation results. Exits 1 if any hard errors found.
 *
 * Usage: node scripts/validate-lessons.mjs
 */

import fs from 'node:fs'
import path from 'node:path'

const lessonsDir = path.resolve('lessons')
const tagsPath = path.resolve('tags.json')

let tags = []
try {
  tags = JSON.parse(fs.readFileSync(tagsPath, 'utf-8'))
} catch {
  console.error('Warning: tags.json not found or invalid')
}

let slugs = []
try {
  slugs = fs.readdirSync(lessonsDir, { withFileTypes: true })
    .filter(e => e.isDirectory())
    .map(e => e.name)
    .sort()
} catch {
  console.log(JSON.stringify({ lessons: [], errors: 0, warnings: 0 }))
  console.log('No lessons/ directory found. Nothing to validate.')
  process.exit(0)
}

if (slugs.length === 0) {
  console.log(JSON.stringify({ lessons: [], errors: 0, warnings: 0 }))
  console.log('No lessons found. Nothing to validate.')
  process.exit(0)
}

// Dynamic import of the compiled validation module
// Since this runs against source, we need to use a simpler inline approach
const VALID_TYPES = new Set(['mcq', 'code-output', 'debug', 'ub', 'perf', 'scenario'])
const REQUIRED_FIELDS = ['schemaVersion', 'id', 'title', 'difficulty', 'domain', 'topic', 'tags', 'sections', 'questions', 'activeRecall', 'references']

function validateLessonFromDisk(slug) {
  const dir = path.join(lessonsDir, slug)
  const errors = []
  const warnings = []

  // Load lesson.json
  const jsonPath = path.join(dir, 'lesson.json')
  let lesson
  try {
    lesson = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'))
  } catch (e) {
    return { slug, errors: [`lesson.json missing or invalid: ${e.message}`], warnings }
  }

  // Load content.md
  const mdPath = path.join(dir, 'content.md')
  let content
  try {
    content = fs.readFileSync(mdPath, 'utf-8')
  } catch {
    errors.push('content.md missing')
  }
  if (content !== undefined && !content.trim()) {
    errors.push('content.md is empty')
  }

  // Schema version
  if (lesson.schemaVersion !== 1) {
    errors.push(`schemaVersion must be 1, got ${lesson.schemaVersion}`)
  }

  // Required fields
  for (const f of REQUIRED_FIELDS) {
    if (lesson[f] === undefined || lesson[f] === null) {
      errors.push(`Missing required field: ${f}`)
    }
  }

  // ID match
  if (lesson.id !== slug) {
    errors.push(`id "${lesson.id}" does not match directory slug "${slug}"`)
  }

  // Section and question IDs
  const sectionIds = new Set()
  for (const s of lesson.sections || []) {
    if (sectionIds.has(s.id)) errors.push(`Duplicate section ID: ${s.id}`)
    sectionIds.add(s.id)
  }

  const questionIds = new Set()
  for (const q of lesson.questions || []) {
    if (questionIds.has(q.id)) errors.push(`Duplicate question ID: ${q.id}`)
    questionIds.add(q.id)
    if (!sectionIds.has(q.sectionId)) errors.push(`Question "${q.id}" references non-existent section "${q.sectionId}"`)
    if (!VALID_TYPES.has(q.type)) errors.push(`Question "${q.id}" has invalid type: "${q.type}"`)
    if (!Array.isArray(q.options) || q.options.length < 2) {
      errors.push(`Question "${q.id}" must have at least 2 options`)
    } else if (typeof q.correctIndex !== 'number' || q.correctIndex < 0 || q.correctIndex >= q.options.length) {
      errors.push(`Question "${q.id}": correctIndex out of range`)
    }
  }

  for (const ar of lesson.activeRecall || []) {
    if (!sectionIds.has(ar.sectionId)) errors.push(`Active recall "${ar.id}" references non-existent section "${ar.sectionId}"`)
  }

  if ((lesson.questions || []).length === 0) errors.push('Zero graded questions')
  if ((lesson.activeRecall || []).length === 0) errors.push('Zero active-recall prompts')

  // H2 heading count (simple line-based, outside code fences)
  if (content) {
    let inFence = false
    const h2Titles = []
    for (const line of content.split('\n')) {
      if (line.startsWith('```')) inFence = !inFence
      if (!inFence && line.startsWith('## ')) {
        h2Titles.push(line.replace(/^## /, '').trim())
      }
    }
    const sections = lesson.sections || []
    if (h2Titles.length !== sections.length) {
      errors.push(`H2 count (${h2Titles.length}) != sections array length (${sections.length})`)
    } else {
      for (let i = 0; i < h2Titles.length; i++) {
        if (h2Titles[i] !== sections[i].title.trim()) {
          errors.push(`Section ${i}: H2 "${h2Titles[i]}" != title "${sections[i].title}"`)
        }
      }
    }
  }

  // Tags
  if (tags.length > 0) {
    const tagSet = new Set(tags)
    for (const t of lesson.tags || []) {
      if (!tagSet.has(t)) errors.push(`Unknown tag: "${t}"`)
    }
  }

  // Cross-link warnings
  for (const p of lesson.relatedProblems || []) {
    if (!fs.existsSync(path.join('problems', p))) warnings.push(`relatedProblems: "${p}" not found`)
  }
  for (const l of lesson.relatedLessons || []) {
    if (!fs.existsSync(path.join(lessonsDir, l))) warnings.push(`relatedLessons: "${l}" not found`)
  }

  return { slug, errors, warnings }
}

const results = slugs.map(validateLessonFromDisk)
const totalErrors = results.reduce((s, r) => s + r.errors.length, 0)
const totalWarnings = results.reduce((s, r) => s + r.warnings.length, 0)

console.log(JSON.stringify({ lessons: results, errors: totalErrors, warnings: totalWarnings }, null, 2))

for (const r of results) {
  if (r.errors.length > 0) {
    console.error(`\n✗ ${r.slug}: ${r.errors.length} error(s)`)
    for (const e of r.errors) console.error(`  - ${e}`)
  } else {
    console.log(`\n✓ ${r.slug}: OK${r.warnings.length > 0 ? ` (${r.warnings.length} warning(s))` : ''}`)
  }
  for (const w of r.warnings) console.warn(`  ⚠ ${w}`)
}

console.log(`\nTotal: ${slugs.length} lesson(s), ${totalErrors} error(s), ${totalWarnings} warning(s)`)
process.exit(totalErrors > 0 ? 1 : 0)
