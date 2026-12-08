import { describe, it, expect } from 'vitest'
import pythonMd from './python.md?raw'
import cppMd from './cpp.md?raw'
import javaMd from './java.md?raw'

describe('cheatsheet packaging', () => {
  it('python cheatsheet loads as string via ?raw import', () => {
    expect(typeof pythonMd).toBe('string')
    expect(pythonMd.length).toBeGreaterThan(1000)
    expect(pythonMd).toContain('# Python')
    expect(pythonMd).toContain('heapq')
  })

  it('cpp cheatsheet loads as string via ?raw import', () => {
    expect(typeof cppMd).toBe('string')
    expect(cppMd.length).toBeGreaterThan(1000)
    expect(cppMd).toContain('# C++')
    expect(cppMd).toContain('priority_queue')
  })

  it('java cheatsheet loads as string via ?raw import', () => {
    expect(typeof javaMd).toBe('string')
    expect(javaMd.length).toBeGreaterThan(1000)
    expect(javaMd).toContain('# Java')
    expect(javaMd).toContain('PriorityQueue')
  })

  it('code blocks have correct language identifiers', () => {
    expect(pythonMd).toContain('```python')
    expect(cppMd).toContain('```cpp')
    expect(javaMd).toContain('```java')
  })

  it('no network dependencies in cheatsheet content', () => {
    for (const md of [pythonMd, cppMd, javaMd]) {
      expect(md).not.toMatch(/https?:\/\//)
    }
  })
})
