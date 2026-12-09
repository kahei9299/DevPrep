/**
 * CLI tool: validate all bundled lessons using the authoritative runtime validation.
 * JSON output to stdout. Human diagnostics to stderr. Exit 1 on hard errors.
 *
 * Usage: npx tsx scripts/validate-lessons.ts
 */

import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { validateLesson } from '../src/lib/server/lessonValidation'
import { loadTagsSync } from '../src/lib/server/lessonContent'

const lessonsDir = resolve('lessons')
const tags = loadTagsSync()
if (tags.length === 0) {
  console.error('Warning: tags.json not found or empty')
}

let slugs: string[] = []
try {
  slugs = readdirSync(lessonsDir, { withFileTypes: true })
    .filter(e => e.isDirectory())
    .map(e => e.name)
    .sort()
} catch {
  const output = { lessons: [], errors: 0, warnings: 0 }
  console.log(JSON.stringify(output))
  console.error('No lessons/ directory found. Nothing to validate.')
  process.exit(0)
}

if (slugs.length === 0) {
  const output = { lessons: [], errors: 0, warnings: 0 }
  console.log(JSON.stringify(output))
  console.error('No lessons found. Nothing to validate.')
  process.exit(0)
}

const results = slugs.map(slug => {
  try {
    return validateLesson(slug, tags)
  } catch (e) {
    return { slug, errors: [`Validation crashed: ${e instanceof Error ? e.message : String(e)}`], warnings: [] }
  }
})

const totalErrors = results.reduce((s, r) => s + r.errors.length, 0)
const totalWarnings = results.reduce((s, r) => s + r.warnings.length, 0)

console.log(JSON.stringify({ lessons: results, errors: totalErrors, warnings: totalWarnings }, null, 2))

for (const r of results) {
  if (r.errors.length > 0) {
    console.error(`\n✗ ${r.slug}: ${r.errors.length} error(s)`)
    for (const e of r.errors) console.error(`  - ${e}`)
  } else {
    console.error(`\n✓ ${r.slug}: OK${r.warnings.length > 0 ? ` (${r.warnings.length} warning(s))` : ''}`)
  }
  for (const w of r.warnings) console.error(`  ⚠ ${w}`)
}

console.error(`\nTotal: ${slugs.length} lesson(s), ${totalErrors} error(s), ${totalWarnings} warning(s)`)
process.exit(totalErrors > 0 ? 1 : 0)
