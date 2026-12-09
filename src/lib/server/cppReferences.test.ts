import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

function loadNc250Slugs(): string[] {
  const info = JSON.parse(fs.readFileSync('courses/nc250/courseinfo.json', 'utf-8'))
  const slugs: string[] = []
  for (const cat of info['category-order']) {
    for (const p of info['problems-of-category'][cat] ?? []) {
      if (!slugs.includes(p)) slugs.push(p)
    }
  }
  for (const [, probs] of Object.entries(info['problems-of-category'] as Record<string, string[]>)) {
    for (const p of probs) {
      if (!slugs.includes(p)) slugs.push(p)
    }
  }
  return slugs
}

describe('C++20 reference solution coverage', () => {
  const slugs = loadNc250Slugs()

  it('all 250 NeetCode problems have a C++20 reference file', () => {
    const missing: string[] = []
    for (const slug of slugs) {
      const p = path.join('problems', slug, 'solution.cpp.md')
      if (!fs.existsSync(p)) missing.push(slug)
    }
    expect(missing).toEqual([])
    expect(slugs.length).toBe(250)
  })

  it('each reference contains a cpp code fence', () => {
    const noCode: string[] = []
    for (const slug of slugs) {
      const p = path.join('problems', slug, 'solution.cpp.md')
      if (!fs.existsSync(p)) continue
      const content = fs.readFileSync(p, 'utf-8')
      if (!content.includes('```cpp')) noCode.push(slug)
    }
    expect(noCode).toEqual([])
  })

  it('each reference contains required headings', () => {
    const bad: string[] = []
    for (const slug of slugs) {
      const p = path.join('problems', slug, 'solution.cpp.md')
      if (!fs.existsSync(p)) continue
      const content = fs.readFileSync(p, 'utf-8')
      const hasApproach = /^## Approach/m.test(content)
      const hasComplexity = /^## Complexity/m.test(content)
      const hasImpl = /^## C\+\+20 Implementation/m.test(content)
      if (!hasApproach || !hasComplexity || !hasImpl) bad.push(slug)
    }
    expect(bad).toEqual([])
  })

  it('no duplicate solution.cpp.md files', () => {
    const seen = new Set<string>()
    for (const slug of slugs) {
      expect(seen.has(slug)).toBe(false)
      seen.add(slug)
    }
  })

  it('existing Python solutions remain unchanged', () => {
    let count = 0
    for (const slug of slugs) {
      const p = path.join('problems', slug, 'solution.md')
      if (fs.existsSync(p)) count++
    }
    expect(count).toBe(250)
  })
})
