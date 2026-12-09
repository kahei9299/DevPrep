import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { validateLesson, validatePath, validateTagsConfig } from './lessonValidation'
import { loadTagsSync } from './lessonContent'

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'devprep-validation-'))
}

function writeLesson(dir: string, slug: string, json: Record<string, unknown>, md: string) {
  const lessonDir = path.join(dir, slug)
  fs.mkdirSync(lessonDir, { recursive: true })
  fs.writeFileSync(path.join(lessonDir, 'lesson.json'), JSON.stringify(json))
  fs.writeFileSync(path.join(lessonDir, 'content.md'), md)
}

const VALID_JSON: Record<string, unknown> = {
  schemaVersion: 1,
  id: 'test-lesson',
  title: 'Test Lesson',
  difficulty: 'beginner',
  domain: 'cs-fundamentals',
  topic: 'Hash Maps and Sets',
  tags: ['array'],
  sections: [{ id: 's-intro', title: 'Introduction' }],
  questions: [{
    id: 'q-test', sectionId: 's-intro', type: 'mcq',
    stem: 'What is 1+1?', options: ['2', '3', '4', '5'],
    correctIndex: 0, explanation: 'Basic arithmetic: one plus one equals two.'
  }],
  activeRecall: [{
    id: 'ar-test', sectionId: 's-intro',
    prompt: 'Explain addition in your own words.',
    referenceAnswer: 'Adding two numbers produces their sum.'
  }],
  references: ['Test reference'],
  relatedProblems: [],
  relatedLessons: [],
  exerciseSlugs: []
}

const VALID_MD = '## Introduction\n\nThis is a test lesson.\n'

describe('validateLesson', () => {
  it('validates the bundled hash-maps-and-sets lesson', () => {
    const tags = loadTagsSync()
    const result = validateLesson('hash-maps-and-sets', tags)
    expect(result.errors).toEqual([])
  })

  it('returns error for nonexistent lesson', () => {
    const result = validateLesson('nonexistent-xyz')
    expect(result.errors.length).toBeGreaterThan(0)
  })
})

describe('validation hard errors', () => {
  let dir: string
  let origEnv: string | undefined

  beforeEach(() => {
    dir = tmpDir()
    origEnv = process.env.COJUDGE_CONTENT_DIR
    process.env.COJUDGE_CONTENT_DIR = dir
    fs.mkdirSync(path.join(dir, 'lessons'), { recursive: true })
  })

  afterEach(() => {
    if (origEnv !== undefined) process.env.COJUDGE_CONTENT_DIR = origEnv
    else delete process.env.COJUDGE_CONTENT_DIR
    fs.rmSync(dir, { recursive: true, force: true })
  })

  it('reports missing lesson.json', () => {
    fs.mkdirSync(path.join(dir, 'lessons', 'bad-lesson'), { recursive: true })
    fs.writeFileSync(path.join(dir, 'lessons', 'bad-lesson', 'content.md'), '# test')
    const r = validateLesson('bad-lesson')
    expect(r.errors.some(e => e.includes('lesson.json not found'))).toBe(true)
  })

  it('reports invalid JSON', () => {
    const lessonDir = path.join(dir, 'lessons', 'bad-json')
    fs.mkdirSync(lessonDir, { recursive: true })
    fs.writeFileSync(path.join(lessonDir, 'lesson.json'), '{invalid json')
    fs.writeFileSync(path.join(lessonDir, 'content.md'), '## Test\nContent')
    const r = validateLesson('bad-json')
    expect(r.errors.some(e => e.includes('not valid JSON'))).toBe(true)
  })

  it('reports wrong schemaVersion', () => {
    writeLesson(path.join(dir, 'lessons'), 'wrong-ver', { ...VALID_JSON, id: 'wrong-ver', schemaVersion: 99 }, VALID_MD)
    const r = validateLesson('wrong-ver')
    expect(r.errors.some(e => e.includes('schemaVersion must be 1'))).toBe(true)
  })

  it('reports id mismatch with directory slug', () => {
    writeLesson(path.join(dir, 'lessons'), 'slug-mismatch', { ...VALID_JSON, id: 'different-id' }, VALID_MD)
    const r = validateLesson('slug-mismatch')
    expect(r.errors.some(e => e.includes('does not match directory slug'))).toBe(true)
  })

  it('reports invalid id format', () => {
    writeLesson(path.join(dir, 'lessons'), 'bad-id', { ...VALID_JSON, id: 'BAD_ID' }, VALID_MD)
    const r = validateLesson('bad-id')
    expect(r.errors.some(e => e.includes('kebab-case'))).toBe(true)
  })

  it('reports duplicate section IDs', () => {
    writeLesson(path.join(dir, 'lessons'), 'dup-sec', {
      ...VALID_JSON, id: 'dup-sec',
      sections: [{ id: 's-a', title: 'A' }, { id: 's-a', title: 'B' }],
      questions: [{ ...(VALID_JSON.questions as object[])[0], sectionId: 's-a' }],
      activeRecall: [{ ...(VALID_JSON.activeRecall as object[])[0], sectionId: 's-a' }]
    }, '## A\nTest\n## B\nTest')
    const r = validateLesson('dup-sec')
    expect(r.errors.some(e => e.includes('Duplicate section ID'))).toBe(true)
  })

  it('reports duplicate question IDs', () => {
    const q = (VALID_JSON.questions as object[])[0]
    writeLesson(path.join(dir, 'lessons'), 'dup-q', { ...VALID_JSON, id: 'dup-q', questions: [{ ...q, id: 'q-dup' }, { ...q, id: 'q-dup' }] }, VALID_MD)
    const r = validateLesson('dup-q')
    expect(r.errors.some(e => e.includes('Duplicate question ID'))).toBe(true)
  })

  it('reports invalid question type', () => {
    const q = (VALID_JSON.questions as object[])[0]
    writeLesson(path.join(dir, 'lessons'), 'bad-type', { ...VALID_JSON, id: 'bad-type', questions: [{ ...q, type: 'invalid' }] }, VALID_MD)
    const r = validateLesson('bad-type')
    expect(r.errors.some(e => e.includes('invalid type'))).toBe(true)
  })

  it('reports correctIndex out of range', () => {
    const q = (VALID_JSON.questions as object[])[0]
    writeLesson(path.join(dir, 'lessons'), 'bad-idx', { ...VALID_JSON, id: 'bad-idx', questions: [{ ...q, correctIndex: 99 }] }, VALID_MD)
    const r = validateLesson('bad-idx')
    expect(r.errors.some(e => e.includes('correctIndex') && e.includes('out of range'))).toBe(true)
  })

  it('reports fewer than 2 options', () => {
    const q = (VALID_JSON.questions as object[])[0]
    writeLesson(path.join(dir, 'lessons'), 'few-opts', { ...VALID_JSON, id: 'few-opts', questions: [{ ...q, options: ['one'], correctIndex: 0 }] }, VALID_MD)
    const r = validateLesson('few-opts')
    expect(r.errors.some(e => e.includes('at least 2 options'))).toBe(true)
  })

  it('reports more than 6 options', () => {
    const q = (VALID_JSON.questions as object[])[0]
    writeLesson(path.join(dir, 'lessons'), 'many-opts', { ...VALID_JSON, id: 'many-opts', questions: [{ ...q, options: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], correctIndex: 0 }] }, VALID_MD)
    const r = validateLesson('many-opts')
    expect(r.errors.some(e => e.includes('at most 6 options'))).toBe(true)
  })

  it('reports empty stem', () => {
    const q = (VALID_JSON.questions as object[])[0]
    writeLesson(path.join(dir, 'lessons'), 'empty-stem', { ...VALID_JSON, id: 'empty-stem', questions: [{ ...q, stem: '  ' }] }, VALID_MD)
    const r = validateLesson('empty-stem')
    expect(r.errors.some(e => e.includes('empty stem'))).toBe(true)
  })

  it('reports zero graded questions', () => {
    writeLesson(path.join(dir, 'lessons'), 'no-q', { ...VALID_JSON, id: 'no-q', questions: [] }, VALID_MD)
    const r = validateLesson('no-q')
    expect(r.errors.some(e => e.includes('Zero objectively graded questions'))).toBe(true)
  })

  it('reports zero active-recall prompts', () => {
    writeLesson(path.join(dir, 'lessons'), 'no-ar', { ...VALID_JSON, id: 'no-ar', activeRecall: [] }, VALID_MD)
    const r = validateLesson('no-ar')
    expect(r.errors.some(e => e.includes('Zero active-recall prompts'))).toBe(true)
  })

  it('reports unknown tags', () => {
    writeLesson(path.join(dir, 'lessons'), 'bad-tag', { ...VALID_JSON, id: 'bad-tag', tags: ['nonexistent-tag-xyz'] }, VALID_MD)
    const r = validateLesson('bad-tag', ['array', 'hash-map'])
    expect(r.errors.some(e => e.includes('Unknown tag'))).toBe(true)
  })

  it('reports at least one tag required', () => {
    writeLesson(path.join(dir, 'lessons'), 'no-tags', { ...VALID_JSON, id: 'no-tags', tags: [] }, VALID_MD)
    const r = validateLesson('no-tags', ['array'])
    expect(r.errors.some(e => e.includes('At least one tag'))).toBe(true)
  })

  it('reports H2 count mismatch', () => {
    writeLesson(path.join(dir, 'lessons'), 'h2-mismatch', { ...VALID_JSON, id: 'h2-mismatch' }, '## First\nTest\n## Second\nTest')
    const r = validateLesson('h2-mismatch')
    expect(r.errors.some(e => e.includes('H2 heading count'))).toBe(true)
  })

  it('reports section ID format error', () => {
    writeLesson(path.join(dir, 'lessons'), 'bad-sec-id', {
      ...VALID_JSON, id: 'bad-sec-id',
      sections: [{ id: 'BAD', title: 'Introduction' }],
      questions: [{ ...(VALID_JSON.questions as object[])[0], sectionId: 'BAD' }],
      activeRecall: [{ ...(VALID_JSON.activeRecall as object[])[0], sectionId: 'BAD' }]
    }, VALID_MD)
    const r = validateLesson('bad-sec-id')
    expect(r.errors.some(e => e.includes('Section ID') && e.includes('pattern'))).toBe(true)
  })

  it('reports question ID format error', () => {
    writeLesson(path.join(dir, 'lessons'), 'bad-q-id', {
      ...VALID_JSON, id: 'bad-q-id',
      questions: [{ ...(VALID_JSON.questions as object[])[0], id: 'BAD' }]
    }, VALID_MD)
    const r = validateLesson('bad-q-id')
    expect(r.errors.some(e => e.includes('Question ID') && e.includes('pattern'))).toBe(true)
  })

  it('valid lesson passes all checks', () => {
    writeLesson(path.join(dir, 'lessons'), 'test-lesson', VALID_JSON, VALID_MD)
    const r = validateLesson('test-lesson', ['array'])
    expect(r.errors).toEqual([])
  })
})

describe('validation warnings', () => {
  it('warns on unresolved cross-links', () => {
    const dir = tmpDir()
    const origEnv = process.env.COJUDGE_CONTENT_DIR
    process.env.COJUDGE_CONTENT_DIR = dir
    try {
      fs.mkdirSync(path.join(dir, 'lessons', 'warn-test'), { recursive: true })
      fs.writeFileSync(path.join(dir, 'lessons', 'warn-test', 'lesson.json'), JSON.stringify({
        schemaVersion: 1, id: 'warn-test', title: 'Warning Test', difficulty: 'beginner',
        domain: 'cs-fundamentals', topic: 'Test', tags: ['array'],
        sections: [{ id: 's-intro', title: 'Intro' }],
        questions: [{ id: 'q-1', sectionId: 's-intro', type: 'mcq', stem: 'Q?', options: ['A', 'B'], correctIndex: 0, explanation: 'A is correct because...' }],
        activeRecall: [{ id: 'ar-1', sectionId: 's-intro', prompt: 'Think about this', referenceAnswer: 'Answer here' }],
        relatedProblems: [], relatedLessons: ['nonexistent-lesson'], exerciseSlugs: [], references: ['Ref']
      }))
      fs.writeFileSync(path.join(dir, 'lessons', 'warn-test', 'content.md'), '## Intro\nContent here')
      const result = validateLesson('warn-test', ['array'])
      expect(result.errors).toEqual([])
      expect(result.warnings.some(w => w.includes('relatedLessons') && w.includes('nonexistent-lesson'))).toBe(true)
    } finally {
      process.env.COJUDGE_CONTENT_DIR = origEnv ?? undefined
      if (!origEnv) delete process.env.COJUDGE_CONTENT_DIR
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it('no warning when cross-links resolve', () => {
    const dir = tmpDir()
    const origEnv = process.env.COJUDGE_CONTENT_DIR
    process.env.COJUDGE_CONTENT_DIR = dir
    try {
      // Create target lesson directory (just needs to exist)
      fs.mkdirSync(path.join(dir, 'lessons', 'target-lesson'), { recursive: true })
      fs.writeFileSync(path.join(dir, 'lessons', 'target-lesson', 'lesson.json'), '{}')
      // Create source lesson
      fs.mkdirSync(path.join(dir, 'lessons', 'link-test'), { recursive: true })
      fs.writeFileSync(path.join(dir, 'lessons', 'link-test', 'lesson.json'), JSON.stringify({
        schemaVersion: 1, id: 'link-test', title: 'Link Test', difficulty: 'beginner',
        domain: 'cs-fundamentals', topic: 'Test', tags: ['array'],
        sections: [{ id: 's-intro', title: 'Intro' }],
        questions: [{ id: 'q-1', sectionId: 's-intro', type: 'mcq', stem: 'Q?', options: ['A', 'B'], correctIndex: 0, explanation: 'A is correct because...' }],
        activeRecall: [{ id: 'ar-1', sectionId: 's-intro', prompt: 'Think about this', referenceAnswer: 'Answer here' }],
        relatedProblems: [], relatedLessons: ['target-lesson'], exerciseSlugs: [], references: ['Ref']
      }))
      fs.writeFileSync(path.join(dir, 'lessons', 'link-test', 'content.md'), '## Intro\nContent here')
      const result = validateLesson('link-test', ['array'])
      expect(result.errors).toEqual([])
      expect(result.warnings.filter(w => w.includes('relatedLessons'))).toEqual([])
    } finally {
      process.env.COJUDGE_CONTENT_DIR = origEnv ?? undefined
      if (!origEnv) delete process.env.COJUDGE_CONTENT_DIR
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('validatePath', () => {
  it('validates bundled cs-fundamentals path', () => {
    const r = validatePath('cs-fundamentals')
    expect(r.errors).toEqual([])
  })

  it('validates bundled system-design path', () => {
    const r = validatePath('system-design')
    expect(r.errors).toEqual([])
  })

  it('reports duplicate topics', () => {
    const dir = tmpDir()
    const origEnv = process.env.COJUDGE_CONTENT_DIR
    process.env.COJUDGE_CONTENT_DIR = dir
    try {
      const p = path.join(dir, 'learn', 'dup-path')
      fs.mkdirSync(p, { recursive: true })
      fs.writeFileSync(path.join(p, 'pathinfo.json'), JSON.stringify({
        title: 'Test', description: 'Test', 'topic-order': ['A', 'A'], 'lessons-of-topic': { 'A': [] }
      }))
      const r = validatePath('dup-path')
      expect(r.errors.some(e => e.includes('Duplicate topic'))).toBe(true)
    } finally {
      if (origEnv !== undefined) process.env.COJUDGE_CONTENT_DIR = origEnv
      else delete process.env.COJUDGE_CONTENT_DIR
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('validateTagsConfig', () => {
  it('validates the bundled tags.json', () => {
    const r = validateTagsConfig()
    expect(r.errors).toEqual([])
  })
})
