#!/usr/bin/env node

/**
 * Wrapper: delegates to the TypeScript implementation using Node's --import loader.
 * Usage: node scripts/validate-lessons.mjs [--bundled-only]
 */

import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const dir = path.dirname(fileURLToPath(import.meta.url))
const script = path.join(dir, 'validate-lessons.ts')

const args = ['--import', 'tsx/esm', script, ...process.argv.slice(2)]

try {
  execFileSync(process.execPath, args, {
    stdio: ['inherit', 'inherit', 'inherit'],
    cwd: path.join(dir, '..'),
  })
} catch (e) {
  process.exit(e.status ?? 1)
}
