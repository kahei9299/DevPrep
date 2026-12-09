import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { validateLesson } from './lessonValidation'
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

const VALID_JSON = {
  schemaVersion: 1,
  id: 'test-lesson',
  title: 'Test Lesson',
  difficulty: 'beginner',
  domain: 'cs-fundamentals',
  topic: 'Testing',
  tags: ['array'],
  sections: [{ id: 's-intro', title: 'Introduction' }],
  questions: [{
    id: 'q-1', sectionId: 's-intro', type: 'mcq',
    stem: 'What is 1+1?', options: ['2', '3', '4', '5'],
    correctIndex: 0, explanation: 'Basic arithmetic: one plus one equals two.'
  }],
  activeRecall: [{
    id: 'ar-1', sectionId: 's-intro',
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
    // Point content resolution to our temp dir so it doesn't fall through to bundled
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

  it('reports missing required fields', () => {
    const json = { schemaVersion: 1, id: 'missing-fields' }
    writeLesson(path.join(dir, 'lessons'), 'missing-fields', json, '## Intro\nTest')
    const r = validateLesson('missing-fields')
    expect(r.errors.some(e => e.includes('Missing required field'))).toBe(true)
  })

  it('reports id mismatch with directory slug', () => {
    writeLesson(path.join(dir, 'lessons'), 'slug-mismatch', { ...VALID_JSON, id: 'different-id' }, VALID_MD)
    const r = validateLesson('slug-mismatch')
    expect(r.errors.some(e => e.includes('does not match directory slug'))).toBe(true)
  })

  it('reports duplicate section IDs', () => {
    const json = {
      ...VALID_JSON, id: 'dup-sec',
      sections: [{ id: 's-a', title: 'A' }, { id: 's-a', title: 'B' }],
      questions: [{ ...VALID_JSON.questions[0], sectionId: 's-a' }],
      activeRecall: [{ ...VALID_JSON.activeRecall[0], sectionId: 's-a' }]
    }
    writeLesson(path.join(dir, 'lessons'), 'dup-sec', json, '## A\nTest\n## B\nTest')
    const r = validateLesson('dup-sec')
    expect(r.errors.some(e => e.includes('Duplicate section ID'))).toBe(true)
  })

  it('reports duplicate question IDs', () => {
    const json = {
      ...VALID_JSON, id: 'dup-q',
      questions: [
        { ...VALID_JSON.questions[0], id: 'q-dup' },
        { ...VALID_JSON.questions[0], id: 'q-dup' }
      ]
    }
    writeLesson(path.join(dir, 'lessons'), 'dup-q', json, VALID_MD)
    const r = validateLesson('dup-q')
    expect(r.errors.some(e => e.includes('Duplicate question ID'))).toBe(true)
  })

  it('reports invalid question type', () => {
    const json = {
      ...VALID_JSON, id: 'bad-type',
      questions: [{ ...VALID_JSON.questions[0], type: 'invalid-type' }]
    }
    writeLesson(path.join(dir, 'lessons'), 'bad-type', json, VALID_MD)
    const r = validateLesson('bad-type')
    expect(r.errors.some(e => e.includes('invalid type'))).toBe(true)
  })

  it('reports correctIndex out of range', () => {
    const json = {
      ...VALID_JSON, id: 'bad-idx',
      questions: [{ ...VALID_JSON.questions[0], correctIndex: 99 }]
    }
    writeLesson(path.join(dir, 'lessons'), 'bad-idx', json, VALID_MD)
    const r = validateLesson('bad-idx')
    expect(r.errors.some(e => e.includes('correctIndex') && e.includes('out of range'))).toBe(true)
  })

  it('reports fewer than 2 options', () => {
    const json = {
      ...VALID_JSON, id: 'few-opts',
      questions: [{ ...VALID_JSON.questions[0], options: ['only one'], correctIndex: 0 }]
    }
    writeLesson(path.join(dir, 'lessons'), 'few-opts', json, VALID_MD)
    const r = validateLesson('few-opts')
    expect(r.errors.some(e => e.includes('at least 2 options'))).toBe(true)
  })

  it('reports question referencing non-existent section', () => {
    const json = {
      ...VALID_JSON, id: 'bad-ref',
      questions: [{ ...VALID_JSON.questions[0], sectionId: 's-nonexistent' }]
    }
    writeLesson(path.join(dir, 'lessons'), 'bad-ref', json, VALID_MD)
    const r = validateLesson('bad-ref')
    expect(r.errors.some(e => e.includes('non-existent section'))).toBe(true)
  })

  it('reports zero graded questions', () => {
    const json = { ...VALID_JSON, id: 'no-q', questions: [] }
    writeLesson(path.join(dir, 'lessons'), 'no-q', json, VALID_MD)
    const r = validateLesson('no-q')
    expect(r.errors.some(e => e.includes('Zero objectively graded questions'))).toBe(true)
  })

  it('reports zero active-recall prompts', () => {
    const json = { ...VALID_JSON, id: 'no-ar', activeRecall: [] }
    writeLesson(path.join(dir, 'lessons'), 'no-ar', json, VALID_MD)
    const r = validateLesson('no-ar')
    expect(r.errors.some(e => e.includes('Zero active-recall prompts'))).toBe(true)
  })

  it('reports unknown tags', () => {
    const json = { ...VALID_JSON, id: 'bad-tag', tags: ['nonexistent-tag-xyz'] }
    writeLesson(path.join(dir, 'lessons'), 'bad-tag', json, VALID_MD)
    const r = validateLesson('bad-tag', ['array', 'hash-map'])
    expect(r.errors.some(e => e.includes('Unknown tag'))).toBe(true)
  })

  it('reports H2 count mismatch', () => {
    writeLesson(path.join(dir, 'lessons'), 'h2-mismatch', { ...VALID_JSON, id: 'h2-mismatch' }, '## First\nTest\n## Second\nTest')
    const r = validateLesson('h2-mismatch')
    expect(r.errors.some(e => e.includes('H2 heading count'))).toBe(true)
  })

  it('reports H2 title mismatch', () => {
    const json = { ...VALID_JSON, id: 'title-mismatch', sections: [{ id: 's-a', title: 'Expected Title' }] }
    writeLesson(path.join(dir, 'lessons'), 'title-mismatch', json, '## Wrong Title\nTest')
    const r = validateLesson('title-mismatch')
    expect(r.errors.some(e => e.includes('does not match section title'))).toBe(true)
  })
})

describe('validation warnings', () => {
  it('warns on unresolved cross-links', () => {
    const tags = loadTagsSync()
    const result = validateLesson('hash-maps-and-sets', tags)
    // arrays-and-strings doesn't exist as a lesson yet — should warn
    expect(result.warnings.some(w => w.includes('relatedLessons') && w.includes('arrays-and-strings'))).toBe(true)
  })
})
