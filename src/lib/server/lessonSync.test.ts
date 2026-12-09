import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createHash } from 'node:crypto'
import { computeLessonSyncStates } from './contentPaths'

function tmpDir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'devprep-sync-')) }
function cleanup(dir: string) { fs.rmSync(dir, { recursive: true, force: true }) }
function sha256(content: string) { return createHash('sha256').update(content).digest('hex') }

function mkfile(dir: string, ...parts: string[]) {
  const p = path.join(dir, ...parts.slice(0, -1))
  fs.mkdirSync(p, { recursive: true })
  fs.writeFileSync(path.join(p, parts[parts.length - 1]), parts.join('-'))
}

function fileContent(dir: string, ...parts: string[]): string | null {
  try { return fs.readFileSync(path.join(dir, ...parts), 'utf-8') } catch { return null }
}

describe('computeLessonSyncStates', () => {
  let root: string
  beforeEach(() => { root = tmpDir() })
  afterEach(() => cleanup(root))

  function makeBundled(slug: string, jsonContent: string, mdContent: string): Map<string, { abs: string; hash: string }> {
    const bundled = new Map<string, { abs: string; hash: string }>()
    const jsonAbs = path.join(root, 'bundled', 'lessons', slug, 'lesson.json')
    const mdAbs = path.join(root, 'bundled', 'lessons', slug, 'content.md')
    fs.mkdirSync(path.dirname(jsonAbs), { recursive: true })
    fs.writeFileSync(jsonAbs, jsonContent)
    fs.writeFileSync(mdAbs, mdContent)
    bundled.set(`lessons/${slug}/lesson.json`, { abs: jsonAbs, hash: sha256(jsonContent) })
    bundled.set(`lessons/${slug}/content.md`, { abs: mdAbs, hash: sha256(mdContent) })
    return bundled
  }

  function writeUserFile(slug: string, file: string, content: string) {
    const p = path.join(root, 'user', 'lessons', slug)
    fs.mkdirSync(p, { recursive: true })
    fs.writeFileSync(path.join(p, file), content)
  }

  it('new lesson (no user files) → state is "new"', async () => {
    const bundled = makeBundled('test', '{}', '# test')
    const states = await computeLessonSyncStates(bundled, {}, path.join(root, 'user'))
    expect(states.get('test')).toBe('new')
  })

  it('both user files pristine → state is "pristine"', async () => {
    const jsonContent = '{"test": true}'
    const mdContent = '## Section\nContent'
    const bundled = makeBundled('test', jsonContent, mdContent)
    writeUserFile('test', 'lesson.json', jsonContent)
    writeUserFile('test', 'content.md', mdContent)
    const prev: Record<string, string> = {
      'lessons/test/lesson.json': sha256(jsonContent),
      'lessons/test/content.md': sha256(mdContent),
    }
    const states = await computeLessonSyncStates(bundled, prev, path.join(root, 'user'))
    expect(states.get('test')).toBe('pristine')
  })

  it('one file user-modified → state is "modified"', async () => {
    const jsonContent = '{"v": 1}'
    const mdContent = '## S\ntext'
    const bundled = makeBundled('test', jsonContent, mdContent)
    writeUserFile('test', 'lesson.json', '{"v": 1, "edited": true}') // modified
    writeUserFile('test', 'content.md', mdContent) // pristine
    const prev: Record<string, string> = {
      'lessons/test/lesson.json': sha256(jsonContent),
      'lessons/test/content.md': sha256(mdContent),
    }
    const states = await computeLessonSyncStates(bundled, prev, path.join(root, 'user'))
    expect(states.get('test')).toBe('modified')
  })

  it('partial override (only lesson.json exists) → state is "partial"', async () => {
    const bundled = makeBundled('test', '{}', '# md')
    writeUserFile('test', 'lesson.json', '{}')
    // content.md does not exist in user dir
    const prev: Record<string, string> = {
      'lessons/test/lesson.json': sha256('{}'),
      'lessons/test/content.md': sha256('# md'),
    }
    // lesson.json is pristine, content.md missing but was seeded → partial
    // Actually: jsonExists=true, mdExists=false → jsonExists !== mdExists → 'partial'
    const states = await computeLessonSyncStates(bundled, prev, path.join(root, 'user'))
    expect(states.get('test')).toBe('partial')
  })

  it('no baseline (pre-manifest) → user files treated as modified', async () => {
    const bundled = makeBundled('test', '{}', '# md')
    writeUserFile('test', 'lesson.json', '{}')
    writeUserFile('test', 'content.md', '# md')
    // No prev entries → no baseline → modified (never overwrite)
    const states = await computeLessonSyncStates(bundled, {}, path.join(root, 'user'))
    expect(states.get('test')).toBe('modified')
  })

  it('includes previously-seeded slugs not in current bundled', async () => {
    // Bundled has lesson-a, prev has lesson-a AND lesson-b (removed from bundled)
    const bundled = makeBundled('lesson-a', '{}', '# a')
    writeUserFile('lesson-b', 'lesson.json', '{}')
    writeUserFile('lesson-b', 'content.md', '# b')
    const prev: Record<string, string> = {
      'lessons/lesson-a/lesson.json': sha256('{}'),
      'lessons/lesson-a/content.md': sha256('# a'),
      'lessons/lesson-b/lesson.json': sha256('{}'),
      'lessons/lesson-b/content.md': sha256('# b'),
    }
    const states = await computeLessonSyncStates(bundled, prev, path.join(root, 'user'))
    expect(states.has('lesson-a')).toBe(true)
    expect(states.has('lesson-b')).toBe(true)
    expect(states.get('lesson-b')).toBe('pristine') // both files match baseline
  })

  it('upstream removal + user modified sibling → modified (preserves both)', async () => {
    // Bundled removes lesson-b. User modified content.md.
    const bundled = new Map<string, { abs: string; hash: string }>() // empty bundled
    writeUserFile('lesson-b', 'lesson.json', '{}')
    writeUserFile('lesson-b', 'content.md', '# MODIFIED by user')
    const prev: Record<string, string> = {
      'lessons/lesson-b/lesson.json': sha256('{}'),
      'lessons/lesson-b/content.md': sha256('# original'),
    }
    const states = await computeLessonSyncStates(bundled, prev, path.join(root, 'user'))
    expect(states.get('lesson-b')).toBe('modified')
  })

  it('repeated computation is idempotent', async () => {
    const jsonContent = '{"v": 1}'
    const mdContent = '## S\ntext'
    const bundled = makeBundled('test', jsonContent, mdContent)
    writeUserFile('test', 'lesson.json', jsonContent)
    writeUserFile('test', 'content.md', mdContent)
    const prev: Record<string, string> = {
      'lessons/test/lesson.json': sha256(jsonContent),
      'lessons/test/content.md': sha256(mdContent),
    }
    const states1 = await computeLessonSyncStates(bundled, prev, path.join(root, 'user'))
    const states2 = await computeLessonSyncStates(bundled, prev, path.join(root, 'user'))
    expect(states1.get('test')).toBe(states2.get('test'))
  })
})
