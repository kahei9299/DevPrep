/**
 * CLI tool: validate lessons using the authoritative runtime validation.
 * JSON output to stdout. Human diagnostics to stderr. Exit 1 on hard errors.
 *
 * Usage: node --import tsx/esm scripts/validate-lessons.ts [--bundled-only]
 *
 * --bundled-only: validate only bundled lessons (ignores user overlay)
 */

import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { validateLesson, validatePath, validateTagsConfig } from '../src/lib/server/lessonValidation'
import { loadTagsSync } from '../src/lib/server/lessonContent'
import type { ContentContext } from '../src/lib/server/lessonContent'

const bundledOnly = process.argv.includes('--bundled-only')
const context: ContentContext | undefined = bundledOnly ? { mode: 'bundled-only' } : undefined

const tagsResult = validateTagsConfig(context)
if (tagsResult.errors.length > 0) {
  console.error('Tags configuration errors:')
  for (const e of tagsResult.errors) console.error(`  - ${e}`)
}

const tags = loadTagsSync(context)
const lessonsDir = resolve('lessons')

let slugs: string[] = []
try {
  slugs = readdirSync(lessonsDir, { withFileTypes: true })
    .filter(e => e.isDirectory())
    .map(e => e.name)
    .sort()
} catch {
  const output = { tags: tagsResult, lessons: [], paths: [], errors: tagsResult.errors.length, warnings: 0 }
  console.log(JSON.stringify(output, null, 2))
  console.error('No lessons/ directory found.')
  process.exit(tagsResult.errors.length > 0 ? 1 : 0)
}

const lessonResults = slugs.map(slug => {
  try {
    return validateLesson(slug, { canonicalTags: tags, context })
  } catch (e) {
    return { slug, errors: [`Validation crashed: ${e instanceof Error ? e.message : String(e)}`], warnings: [] as string[] }
  }
})

// Validate paths
const learnDir = resolve('learn')
let pathIds: string[] = []
try {
  pathIds = readdirSync(learnDir, { withFileTypes: true })
    .filter(e => e.isDirectory())
    .map(e => e.name)
    .sort()
} catch {
  // no paths — that's fine
}

const pathResults = pathIds.map(id => {
  try {
    return validatePath(id, context)
  } catch (e) {
    return { slug: id, errors: [`Validation crashed: ${e instanceof Error ? e.message : String(e)}`], warnings: [] as string[] }
  }
})

const totalErrors = tagsResult.errors.length
  + lessonResults.reduce((s, r) => s + r.errors.length, 0)
  + pathResults.reduce((s, r) => s + r.errors.length, 0)
const totalWarnings = lessonResults.reduce((s, r) => s + r.warnings.length, 0)
  + pathResults.reduce((s, r) => s + r.warnings.length, 0)

const output = {
  tags: tagsResult,
  lessons: lessonResults,
  paths: pathResults,
  errors: totalErrors,
  warnings: totalWarnings,
}
console.log(JSON.stringify(output, null, 2))

for (const r of lessonResults) {
  if (r.errors.length > 0) {
    console.error(`\n✗ ${r.slug}: ${r.errors.length} error(s)`)
    for (const e of r.errors) console.error(`  - ${e}`)
  } else {
    console.error(`\n✓ ${r.slug}: OK${r.warnings.length > 0 ? ` (${r.warnings.length} warning(s))` : ''}`)
  }
  for (const w of r.warnings) console.error(`  ⚠ ${w}`)
}

for (const r of pathResults) {
  if (r.errors.length > 0) {
    console.error(`\n✗ path/${r.slug}: ${r.errors.length} error(s)`)
    for (const e of r.errors) console.error(`  - ${e}`)
  } else {
    console.error(`\n✓ path/${r.slug}: OK`)
  }
}

console.error(`\nTotal: ${slugs.length} lesson(s), ${pathIds.length} path(s), ${totalErrors} error(s), ${totalWarnings} warning(s)`)
process.exit(totalErrors > 0 ? 1 : 0)
