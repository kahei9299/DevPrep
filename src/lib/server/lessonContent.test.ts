import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { loadLessonSync, loadPathDefinitionSync, loadTagsSync, listAvailableLessons } from './lessonContent'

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

describe('loadPathDefinitionSync', () => {
  it('loads the bundled cs-fundamentals path', () => {
    const result = loadPathDefinitionSync('cs-fundamentals')
    expect('error' in result).toBe(false)
    if (!('error' in result)) {
      expect(result.title).toBe('CS Fundamentals')
      expect(result.categoryOrder).toContain('data-structures')
      expect(result.lessonsOfCategory['data-structures']).toContain('hash-maps-and-sets')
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
})

describe('listAvailableLessons', () => {
  it('includes the bundled hash-maps lesson', async () => {
    const slugs = await listAvailableLessons()
    expect(slugs).toContain('hash-maps-and-sets')
  })
})
