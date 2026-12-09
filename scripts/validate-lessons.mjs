#!/usr/bin/env node

/**
 * Wrapper: delegates to the TypeScript implementation via tsx.
 * Usage: node scripts/validate-lessons.mjs
 */

import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const dir = path.dirname(fileURLToPath(import.meta.url))
const script = path.join(dir, 'validate-lessons.ts')

try {
  execSync(`npx tsx ${script}`, { stdio: 'inherit' })
} catch (e) {
  process.exit(e.status ?? 1)
}
