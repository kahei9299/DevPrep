import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createHash } from 'node:crypto'
import { syncContentRoots, syncContentRoots, computeLessonSyncStates } from './contentPaths'
import type { SyncRoots } from './contentPaths'

function tmpDir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'devprep-sync-')) }
function cleanup(dir: string) { fs.rmSync(dir, { recursive: true, force: true }) }
function sha256(content: string) { return createHash('sha256').update(content).digest('hex') }

function readFile(dir: string, ...parts: string[]): string | null {
  try { return fs.readFileSync(path.join(dir, ...parts), 'utf-8') } catch { return null }
}

function writeFile(base: string, ...partsAndContent: string[]) {
  const content = partsAndContent[partsAndContent.length - 1]
  const parts = partsAndContent.slice(0, -1)
  const filePath = path.join(base, ...parts)
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, content)
}

function fileExists(base: string, ...parts: string[]): boolean {
  return fs.existsSync(path.join(base, ...parts))
}

function readManifest(userRoot: string): Record<string, string> {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(userRoot, '.cojudge-seed.json'), 'utf-8'))
    return raw.files ?? {}
  } catch { return {} }
}

function makeRoots(dir: string): SyncRoots {
  const bundled = path.join(dir, 'bundled')
  const user = path.join(dir, 'user')
  for (const sub of ['problems', 'courses', 'lessons', 'learn']) {
    fs.mkdirSync(path.join(bundled, sub), { recursive: true })
  }
  fs.writeFileSync(path.join(bundled, 'tags.json'), '[]')
  return {
    userRoot: user,
    bundledProblems: path.join(bundled, 'problems'),
    bundledCourses: path.join(bundled, 'courses'),
    bundledLessons: path.join(bundled, 'lessons'),
    bundledLearn: path.join(bundled, 'learn'),
    bundledTags: path.join(bundled, 'tags.json'),
  }
}

describe('lesson sync integration — syncContentRoots', () => {
  let dir: string
  let roots: SyncRoots
  beforeEach(() => { dir = tmpDir(); roots = makeRoots(dir) })
  afterEach(() => cleanup(dir))

  it('first-time seeding copies both lesson files', async () => {
    writeFile(roots.bundledLessons, 'test', 'lesson.json', '{"v":1}')
    writeFile(roots.bundledLessons, 'test', 'content.md', '## Hello\nWorld')

    await syncContentRoots(roots)

    expect(readFile(roots.userRoot, 'lessons', 'test', 'lesson.json')).toBe('{"v":1}')
    expect(readFile(roots.userRoot, 'lessons', 'test', 'content.md')).toBe('## Hello\nWorld')
  })

  it('pristine lessons receive upstream updates', async () => {
    writeFile(roots.bundledLessons, 'test', 'lesson.json', '{"v":1}')
    writeFile(roots.bundledLessons, 'test', 'content.md', '## V1')

    await syncContentRoots(roots) // seed

    // Update bundled
    writeFile(roots.bundledLessons, 'test', 'lesson.json', '{"v":2}')
    writeFile(roots.bundledLessons, 'test', 'content.md', '## V2')

    await syncContentRoots(roots) // sync

    expect(readFile(roots.userRoot, 'lessons', 'test', 'lesson.json')).toBe('{"v":2}')
    expect(readFile(roots.userRoot, 'lessons', 'test', 'content.md')).toBe('## V2')
  })

  it('modified lesson preserves both files when one upstream file changes', async () => {
    writeFile(roots.bundledLessons, 'test', 'lesson.json', '{"v":1}')
    writeFile(roots.bundledLessons, 'test', 'content.md', '## V1')

    await syncContentRoots(roots) // seed

    // User modifies lesson.json
    writeFile(roots.userRoot, 'lessons', 'test', 'lesson.json', '{"v":1,"edited":true}')

    // Upstream updates content.md
    writeFile(roots.bundledLessons, 'test', 'content.md', '## V2 updated')

    const result = await syncContentRoots(roots)

    // Both user files preserved — no mixing
    expect(readFile(roots.userRoot, 'lessons', 'test', 'lesson.json')).toBe('{"v":1,"edited":true}')
    expect(readFile(roots.userRoot, 'lessons', 'test', 'content.md')).toBe('## V1') // original, not V2
    expect(result.diagnostics.some(d => d.includes('test') && d.includes('user modifications'))).toBe(true)
  })

  it('existing empty user directory remains untouched', async () => {
    writeFile(roots.bundledLessons, 'test', 'lesson.json', '{"v":1}')
    writeFile(roots.bundledLessons, 'test', 'content.md', '## Content')

    // Create empty user dir before sync
    fs.mkdirSync(path.join(roots.userRoot, 'lessons', 'test'), { recursive: true })

    const result = await syncContentRoots(roots)

    // Empty dir treated as partial override — no files seeded
    expect(readFile(roots.userRoot, 'lessons', 'test', 'lesson.json')).toBeNull()
    expect(readFile(roots.userRoot, 'lessons', 'test', 'content.md')).toBeNull()
    expect(result.diagnostics.some(d => d.includes('test') && d.includes('incomplete override'))).toBe(true)
  })

  it('partial user override (only lesson.json) preserved', async () => {
    writeFile(roots.bundledLessons, 'test', 'lesson.json', '{"v":1}')
    writeFile(roots.bundledLessons, 'test', 'content.md', '## Content')

    // User has only lesson.json (no content.md)
    writeFile(roots.userRoot, 'lessons', 'test', 'lesson.json', '{"custom":true}')

    const result = await syncContentRoots(roots)

    // content.md NOT seeded into the partial override
    expect(readFile(roots.userRoot, 'lessons', 'test', 'lesson.json')).toBe('{"custom":true}')
    expect(readFile(roots.userRoot, 'lessons', 'test', 'content.md')).toBeNull()
    expect(result.diagnostics.some(d => d.includes('test'))).toBe(true)
  })

  it('upstream removal deletes pristine lesson coherently', async () => {
    writeFile(roots.bundledLessons, 'test', 'lesson.json', '{"v":1}')
    writeFile(roots.bundledLessons, 'test', 'content.md', '## Content')

    await syncContentRoots(roots) // seed
    expect(fileExists(roots.userRoot, 'lessons', 'test', 'lesson.json')).toBe(true)

    // Remove from bundled
    fs.rmSync(path.join(roots.bundledLessons, 'test'), { recursive: true })

    await syncContentRoots(roots) // sync

    // Both user files removed
    expect(fileExists(roots.userRoot, 'lessons', 'test', 'lesson.json')).toBe(false)
    expect(fileExists(roots.userRoot, 'lessons', 'test', 'content.md')).toBe(false)
  })

  it('upstream removal preserves both files of modified lesson', async () => {
    writeFile(roots.bundledLessons, 'test', 'lesson.json', '{"v":1}')
    writeFile(roots.bundledLessons, 'test', 'content.md', '## Content')

    await syncContentRoots(roots) // seed

    // User modifies content.md
    writeFile(roots.userRoot, 'lessons', 'test', 'content.md', '## USER EDIT')

    // Remove from bundled
    fs.rmSync(path.join(roots.bundledLessons, 'test'), { recursive: true })

    await syncContentRoots(roots) // sync

    // Both files preserved since one was modified
    expect(readFile(roots.userRoot, 'lessons', 'test', 'lesson.json')).toBe('{"v":1}')
    expect(readFile(roots.userRoot, 'lessons', 'test', 'content.md')).toBe('## USER EDIT')
  })

  it('skipped sync preserves manifest baselines', async () => {
    writeFile(roots.bundledLessons, 'test', 'lesson.json', '{"v":1}')
    writeFile(roots.bundledLessons, 'test', 'content.md', '## V1')

    await syncContentRoots(roots) // seed
    const afterSeed = readManifest(roots.userRoot)
    const originalJsonHash = afterSeed['lessons/test/lesson.json']
    const originalMdHash = afterSeed['lessons/test/content.md']

    // User modifies lesson.json
    writeFile(roots.userRoot, 'lessons', 'test', 'lesson.json', '{"edited":true}')

    // Upstream updates content.md
    writeFile(roots.bundledLessons, 'test', 'content.md', '## V2')

    await syncContentRoots(roots) // sync — skipped because modified

    const afterSkip = readManifest(roots.userRoot)
    // Manifest should preserve ORIGINAL baselines, not advance to V2
    expect(afterSkip['lessons/test/lesson.json']).toBe(originalJsonHash)
    expect(afterSkip['lessons/test/content.md']).toBe(originalMdHash)
  })

  it('repeated sync is idempotent', async () => {
    writeFile(roots.bundledLessons, 'test', 'lesson.json', '{"v":1}')
    writeFile(roots.bundledLessons, 'test', 'content.md', '## Content')

    await syncContentRoots(roots) // first sync
    const content1 = readFile(roots.userRoot, 'lessons', 'test', 'lesson.json')
    const manifest1 = readManifest(roots.userRoot)

    await syncContentRoots(roots) // second sync
    const content2 = readFile(roots.userRoot, 'lessons', 'test', 'lesson.json')
    const manifest2 = readManifest(roots.userRoot)

    expect(content1).toBe(content2)
    expect(manifest1).toEqual(manifest2)
  })

  it('problem files sync normally alongside lessons', async () => {
    // Verify problems still work in the refactored sync
    writeFile(roots.bundledProblems, 'two-sum', 'metadata.json', '{"id":"two-sum"}')
    writeFile(roots.bundledLessons, 'test', 'lesson.json', '{"v":1}')
    writeFile(roots.bundledLessons, 'test', 'content.md', '## Content')

    await syncContentRoots(roots)

    expect(readFile(roots.userRoot, 'problems', 'two-sum', 'metadata.json')).toBe('{"id":"two-sum"}')
    expect(readFile(roots.userRoot, 'lessons', 'test', 'lesson.json')).toBe('{"v":1}')
  })

  it('escaping symlink does not cause writes outside content root', async () => {
    writeFile(roots.bundledLessons, 'test', 'lesson.json', '{"v":1}')
    writeFile(roots.bundledLessons, 'test', 'content.md', '## Content')

    const escapePath = path.join(dir, 'escape-target')
    fs.mkdirSync(escapePath, { recursive: true })
    fs.mkdirSync(path.join(roots.userRoot, 'lessons'), { recursive: true })

    try {
      fs.symlinkSync(escapePath, path.join(roots.userRoot, 'lessons', 'evil'), 'dir')
    } catch {
      return // symlinks not supported
    }

    writeFile(roots.bundledLessons, 'evil', 'lesson.json', '{"evil":true}')
    writeFile(roots.bundledLessons, 'evil', 'content.md', '## Evil')

    await syncContentRoots(roots)

    expect(fileExists(escapePath, 'lesson.json')).toBe(false)
    expect(fileExists(escapePath, 'content.md')).toBe(false)
  })

  it('escaping symlink with pristine-matching files does not cause updates or removals', async () => {
    const content = '{"pristine":true}'
    const md = '## Pristine'
    writeFile(roots.bundledLessons, 'test', 'lesson.json', content)
    writeFile(roots.bundledLessons, 'test', 'content.md', md)

    // Seed first
    await syncContentRoots(roots)

    // Set up: create external target with files matching manifest hashes
    const external = path.join(dir, 'external-target')
    fs.mkdirSync(external, { recursive: true })
    fs.writeFileSync(path.join(external, 'lesson.json'), content)
    fs.writeFileSync(path.join(external, 'content.md'), md)

    // Replace user lesson dir with symlink to external
    fs.rmSync(path.join(roots.userRoot, 'lessons', 'test'), { recursive: true })
    try {
      fs.symlinkSync(external, path.join(roots.userRoot, 'lessons', 'test'), 'dir')
    } catch {
      return // symlinks not supported
    }

    // Update bundled content
    writeFile(roots.bundledLessons, 'test', 'lesson.json', '{"updated":true}')
    const result = await syncContentRoots(roots)

    // External files must NOT have been modified
    expect(fs.readFileSync(path.join(external, 'lesson.json'), 'utf-8')).toBe(content)
    expect(fs.readFileSync(path.join(external, 'content.md'), 'utf-8')).toBe(md)
    expect(result.diagnostics.some(d => d.includes('escapes content root'))).toBe(true)
  })
})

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

  it('empty user directory → partial state', async () => {
    const bundled = makeBundled('test', '{}', '# test')
    fs.mkdirSync(path.join(root, 'user', 'lessons', 'test'), { recursive: true })
    const states = await computeLessonSyncStates(bundled, {}, path.join(root, 'user'))
    expect(states.get('test')).toBe('partial')
  })

  it('new lesson (no user dir at all) → new state', async () => {
    const bundled = makeBundled('test', '{}', '# test')
    const states = await computeLessonSyncStates(bundled, {}, path.join(root, 'user'))
    expect(states.get('test')).toBe('new')
  })

  it('both pristine → pristine state', async () => {
    const json = '{"v":1}'; const md = '## S\ntext'
    const bundled = makeBundled('test', json, md)
    writeUserFile('test', 'lesson.json', json)
    writeUserFile('test', 'content.md', md)
    const prev = { 'lessons/test/lesson.json': sha256(json), 'lessons/test/content.md': sha256(md) }
    const states = await computeLessonSyncStates(bundled, prev, path.join(root, 'user'))
    expect(states.get('test')).toBe('pristine')
  })

  it('one modified → modified state', async () => {
    const json = '{"v":1}'; const md = '## S'
    const bundled = makeBundled('test', json, md)
    writeUserFile('test', 'lesson.json', '{"v":1,"edited":true}')
    writeUserFile('test', 'content.md', md)
    const prev = { 'lessons/test/lesson.json': sha256(json), 'lessons/test/content.md': sha256(md) }
    const states = await computeLessonSyncStates(bundled, prev, path.join(root, 'user'))
    expect(states.get('test')).toBe('modified')
  })

  it('includes previously-seeded slugs removed from bundled', async () => {
    const bundled = new Map<string, { abs: string; hash: string }>()
    writeUserFile('old', 'lesson.json', '{}')
    writeUserFile('old', 'content.md', '# old')
    const prev = { 'lessons/old/lesson.json': sha256('{}'), 'lessons/old/content.md': sha256('# old') }
    const states = await computeLessonSyncStates(bundled, prev, path.join(root, 'user'))
    expect(states.has('old')).toBe(true)
    expect(states.get('old')).toBe('pristine')
  })
})
