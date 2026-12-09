import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { loadLessonSync, loadPathDefinitionSync, loadTagsSync, listAvailableLessons } from './lessonContent'

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'devprep-content-'))
}

describe('loadLessonSync', () => {
  it('loads the bundled hash-maps-and-sets lesson', () => {
    const result = loadLessonSync('hash-maps-and-sets')
    expect('error' in result).toBe(false)
    if (!('error' in result)) {
      expect(result.id).toBe('hash-maps-and-sets')
      expect(result.title).toBe('Hash Maps and Sets')
      expect(result.schemaVersion).toBe(1)
      expect(result.sections).toHaveLength(5)
      expect(result.questions).toHaveLength(7)
      expect(result.activeRecall).toHaveLength(2)
      expect(result.contentMd).toContain('## What Are Hash Maps and Sets?')
      expect(result.tags).toContain('hash-map')
      expect(result.relatedProblems).toContain('two-sum')
    }
  })

  it('returns error for nonexistent lesson', () => {
    const result = loadLessonSync('nonexistent-lesson-xyz')
    expect('error' in result).toBe(true)
    if ('error' in result) {
      expect(result.error).toContain('lesson.json not found')
    }
  })

  it('rejects invalid slug with path traversal', () => {
    expect(() => loadLessonSync('..')).toThrow('Invalid lesson ID')
    expect(() => loadLessonSync('a/b')).toThrow('Invalid lesson ID')
  })
})

describe('loadLessonSync — runtime JSON validation', () => {
  let dir: string
  let origEnv: string | undefined
  beforeEach(() => {
    dir = tmpDir()
    origEnv = process.env.COJUDGE_CONTENT_DIR
    process.env.COJUDGE_CONTENT_DIR = dir
  })
  afterEach(() => {
    if (origEnv !== undefined) process.env.COJUDGE_CONTENT_DIR = origEnv
    else delete process.env.COJUDGE_CONTENT_DIR
    fs.rmSync(dir, { recursive: true, force: true })
  })

  function writeFiles(slug: string, json: unknown, md: string) {
    const d = path.join(dir, 'lessons', slug)
    fs.mkdirSync(d, { recursive: true })
    fs.writeFileSync(path.join(d, 'lesson.json'), typeof json === 'string' ? json : JSON.stringify(json))
    fs.writeFileSync(path.join(d, 'content.md'), md)
  }

  it('rejects null JSON root', () => {
    writeFiles('test', 'null', '## S\ntext')
    const r = loadLessonSync('test')
    expect('error' in r && r.error).toContain('JSON object')
  })

  it('rejects array JSON root', () => {
    writeFiles('test', '[]', '## S\ntext')
    const r = loadLessonSync('test')
    expect('error' in r && r.error).toContain('JSON object')
  })

  it('rejects primitive JSON root', () => {
    writeFiles('test', '"hello"', '## S\ntext')
    const r = loadLessonSync('test')
    expect('error' in r && r.error).toContain('JSON object')
  })

  it('rejects missing schemaVersion', () => {
    writeFiles('test', { id: 'test' }, '## S\ntext')
    const r = loadLessonSync('test')
    expect('error' in r && r.error).toContain('schemaVersion')
  })

  it('rejects non-string id', () => {
    writeFiles('test', { schemaVersion: 1, id: 123 }, '## S\ntext')
    const r = loadLessonSync('test')
    expect('error' in r && r.error).toContain('id must be')
  })

  it('rejects sections as object instead of array', () => {
    writeFiles('test', {
      schemaVersion: 1, id: 'test', title: 'T', difficulty: 'beginner',
      domain: 'd', topic: 't', tags: [], references: ['r'],
      sections: {}, questions: [], activeRecall: []
    }, '## S\ntext')
    const r = loadLessonSync('test')
    expect('error' in r && r.error).toContain('sections must be an array')
  })

  it('rejects null element in sections array', () => {
    writeFiles('test', {
      schemaVersion: 1, id: 'test', title: 'T', difficulty: 'beginner',
      domain: 'd', topic: 't', tags: [], references: ['r'],
      sections: [null], questions: [], activeRecall: []
    }, '## S\ntext')
    const r = loadLessonSync('test')
    expect('error' in r && r.error).toContain('sections[0] must be an object')
  })

  it('rejects question with missing nested fields', () => {
    writeFiles('test', {
      schemaVersion: 1, id: 'test', title: 'T', difficulty: 'beginner',
      domain: 'd', topic: 't', tags: [], references: ['r'],
      sections: [{ id: 's-a', title: 'A' }],
      questions: [{ id: 'q-1' }],
      activeRecall: []
    }, '## A\ntext')
    const r = loadLessonSync('test')
    expect('error' in r && r.error).toContain('sectionId')
  })
})

describe('loadPathDefinitionSync', () => {
  let origEnv: string | undefined
  let dir: string

  beforeEach(() => {
    dir = tmpDir()
    origEnv = process.env.COJUDGE_CONTENT_DIR
    process.env.COJUDGE_CONTENT_DIR = dir
  })
  afterEach(() => {
    if (origEnv !== undefined) process.env.COJUDGE_CONTENT_DIR = origEnv
    else delete process.env.COJUDGE_CONTENT_DIR
    fs.rmSync(dir, { recursive: true, force: true })
  })

  it('loads the bundled cs-fundamentals path with approved schema', () => {
    // Env override points to empty dir, falls through to bundled
    const result = loadPathDefinitionSync('cs-fundamentals')
    expect('error' in result).toBe(false)
    if (!('error' in result)) {
      expect(result.title).toBe('CS Fundamentals')
      expect(result.id).toBe('cs-fundamentals')
      expect(result.topicOrder).toContain('Hash Maps and Sets')
      expect(result.lessonsOfTopic['Hash Maps and Sets']).toContain('hash-maps-and-sets')
    }
  })

  it('returns error for nonexistent path', () => {
    const result = loadPathDefinitionSync('nonexistent-path-xyz')
    expect('error' in result).toBe(true)
  })
})

describe('loadTagsSync', () => {
  it('loads the canonical tag list', () => {
    const tags = loadTagsSync()
    expect(tags.length).toBeGreaterThan(10)
    expect(tags).toContain('hash-map')
    expect(tags).toContain('array')
    expect(tags).toContain('system-design')
  })

  it('filters out non-string entries and deduplicates', () => {
    const dir = tmpDir()
    const origEnv = process.env.COJUDGE_CONTENT_DIR
    process.env.COJUDGE_CONTENT_DIR = dir
    try {
      fs.writeFileSync(path.join(dir, 'tags.json'), JSON.stringify(['a', 'b', 'a', 123, null, 'c']))
      const tags = loadTagsSync()
      expect(tags).toEqual(['a', 'b', 'c'])
    } finally {
      if (origEnv !== undefined) process.env.COJUDGE_CONTENT_DIR = origEnv
      else delete process.env.COJUDGE_CONTENT_DIR
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('listAvailableLessons', () => {
  it('includes the bundled hash-maps lesson', async () => {
    const slugs = await listAvailableLessons()
    expect(slugs).toContain('hash-maps-and-sets')
  })
})
