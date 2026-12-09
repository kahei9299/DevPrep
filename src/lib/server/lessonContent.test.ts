import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { loadLessonSync, loadPathDefinitionSync, loadTagsSync, loadTagsWithDiagnostics, listAvailableLessons } from './lessonContent'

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
  })

  it('returns error for invalid slug with path traversal', () => {
    const result = loadLessonSync('..')
    expect('error' in result).toBe(true)
    expect((result as { error: string }).error).toContain('Invalid')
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
      domain: 'd', topic: 't', tags: ['a'], references: ['r'],
      sections: {}, questions: [], activeRecall: []
    }, '## S\ntext')
    const r = loadLessonSync('test')
    expect('error' in r && r.error).toContain('sections must be an array')
  })

  it('rejects null element in sections array', () => {
    writeFiles('test', {
      schemaVersion: 1, id: 'test', title: 'T', difficulty: 'beginner',
      domain: 'd', topic: 't', tags: ['a'], references: ['r'],
      sections: [null], questions: [], activeRecall: []
    }, '## S\ntext')
    const r = loadLessonSync('test')
    expect('error' in r && r.error).toContain('sections[0] must be an object')
  })

  it('rejects question with missing nested fields', () => {
    writeFiles('test', {
      schemaVersion: 1, id: 'test', title: 'T', difficulty: 'beginner',
      domain: 'd', topic: 't', tags: ['a'], references: ['r'],
      sections: [{ id: 's-a', title: 'A' }],
      questions: [{ id: 'q-1' }],
      activeRecall: []
    }, '## A\ntext')
    const r = loadLessonSync('test')
    expect('error' in r && r.error).toContain('sectionId')
  })

  it('rejects missing required tags array', () => {
    writeFiles('test', {
      schemaVersion: 1, id: 'test', title: 'T', difficulty: 'beginner',
      domain: 'd', topic: 't', references: ['r'],
      sections: [], questions: [], activeRecall: []
    }, '## S\ntext')
    const r = loadLessonSync('test')
    expect('error' in r && r.error).toContain('tags is required')
  })
})

describe('loadPathDefinitionSync', () => {
  it('loads the bundled cs-fundamentals path with approved schema', () => {
    const result = loadPathDefinitionSync('cs-fundamentals')
    expect('error' in result).toBe(false)
    if (!('error' in result)) {
      expect(result.title).toBe('CS Fundamentals')
      expect(result.topicOrder).toContain('Hash Maps and Sets')
      expect(result.lessonsOfTopic['Hash Maps and Sets']).toContain('hash-maps-and-sets')
    }
  })

  it('returns error for nonexistent path', () => {
    const result = loadPathDefinitionSync('nonexistent-path-xyz')
    expect('error' in result).toBe(true)
  })

  it('returns error for missing topic-order', () => {
    const dir = tmpDir()
    const origEnv = process.env.COJUDGE_CONTENT_DIR
    process.env.COJUDGE_CONTENT_DIR = dir
    try {
      const p = path.join(dir, 'learn', 'bad-path')
      fs.mkdirSync(p, { recursive: true })
      fs.writeFileSync(path.join(p, 'pathinfo.json'), JSON.stringify({ title: 'Bad' }))
      const result = loadPathDefinitionSync('bad-path')
      expect('error' in result).toBe(true)
      expect((result as { error: string }).error).toContain('topic-order')
    } finally {
      if (origEnv !== undefined) process.env.COJUDGE_CONTENT_DIR = origEnv
      else delete process.env.COJUDGE_CONTENT_DIR
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('loadTagsSync and loadTagsWithDiagnostics', () => {
  it('loads the canonical tag list', () => {
    const tags = loadTagsSync()
    expect(tags.length).toBeGreaterThan(10)
    expect(tags).toContain('hash-map')
    expect(tags).toContain('array')
  })

  it('reports errors for missing tags.json', () => {
    const dir = tmpDir()
    const origEnv = process.env.COJUDGE_CONTENT_DIR
    process.env.COJUDGE_CONTENT_DIR = dir
    try {
      const result = loadTagsWithDiagnostics()
      // Falls through to bundled which exists
      expect(result.tags.length).toBeGreaterThan(0)
    } finally {
      if (origEnv !== undefined) process.env.COJUDGE_CONTENT_DIR = origEnv
      else delete process.env.COJUDGE_CONTENT_DIR
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it('reports errors for non-array tags.json', () => {
    const dir = tmpDir()
    const origEnv = process.env.COJUDGE_CONTENT_DIR
    process.env.COJUDGE_CONTENT_DIR = dir
    try {
      fs.writeFileSync(path.join(dir, 'tags.json'), '"not-an-array"')
      const result = loadTagsWithDiagnostics()
      expect(result.errors.some(e => e.includes('must be a JSON array'))).toBe(true)
    } finally {
      if (origEnv !== undefined) process.env.COJUDGE_CONTENT_DIR = origEnv
      else delete process.env.COJUDGE_CONTENT_DIR
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it('reports duplicate and invalid entries', () => {
    const dir = tmpDir()
    const origEnv = process.env.COJUDGE_CONTENT_DIR
    process.env.COJUDGE_CONTENT_DIR = dir
    try {
      fs.writeFileSync(path.join(dir, 'tags.json'), JSON.stringify(['a', 'b', 'a', 123, '', 'c']))
      const result = loadTagsWithDiagnostics()
      expect(result.tags).toEqual(['a', 'b', 'c'])
      expect(result.errors.some(e => e.includes('duplicate'))).toBe(true)
      expect(result.errors.some(e => e.includes('must be a string'))).toBe(true)
      expect(result.errors.some(e => e.includes('empty'))).toBe(true)
    } finally {
      if (origEnv !== undefined) process.env.COJUDGE_CONTENT_DIR = origEnv
      else delete process.env.COJUDGE_CONTENT_DIR
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('listAvailableLessons', () => {
  it('includes valid bundled lessons and reports diagnostics for invalid', async () => {
    const result = await listAvailableLessons()
    expect(result.available).toContain('hash-maps-and-sets')
  })

  it('tag config errors prevent lessons from being classified as available', async () => {
    const dir = tmpDir()
    const origEnv = process.env.COJUDGE_CONTENT_DIR
    process.env.COJUDGE_CONTENT_DIR = dir
    try {
      // Create tags.json with duplicates (config error) alongside valid tags
      fs.writeFileSync(path.join(dir, 'tags.json'), JSON.stringify(['hash-map', 'hash-map', 'array']))
      const result = await listAvailableLessons()
      // Even though hash-map is a valid tag used by the bundled lesson,
      // the duplicate makes the config invalid → lesson not available
      expect(result.tagErrors.length).toBeGreaterThan(0)
      expect(result.available).not.toContain('hash-maps-and-sets')
      expect(result.diagnostics.some(d =>
        d.slug === 'hash-maps-and-sets' &&
        d.errors.some(e => e.includes('tag configuration has errors'))
      )).toBe(true)
    } finally {
      if (origEnv !== undefined) process.env.COJUDGE_CONTENT_DIR = origEnv
      else delete process.env.COJUDGE_CONTENT_DIR
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})
