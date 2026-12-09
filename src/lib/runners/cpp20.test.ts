import { describe, it, expect } from 'vitest'

describe('C++20 compiler configuration', () => {
  it('CppRunner uses -std=c++20', async () => {
    const { CppRunner } = await import('./CppRunner')
    const source = CppRunner.prototype.constructor.toString()
    // The compile command is in the class — verify by reading the actual file
    const fs = await import('node:fs')
    const content = fs.readFileSync('src/lib/runners/CppRunner.ts', 'utf-8')
    expect(content).toContain('-std=c++20')
    expect(content).not.toContain('-std=c++17')
  })

  it('PlaygroundRunners uses -std=c++20', async () => {
    const fs = await import('node:fs')
    const content = fs.readFileSync('src/lib/runners/PlaygroundRunners.ts', 'utf-8')
    expect(content).toContain('-std=c++20')
    expect(content).not.toContain('-std=c++17')
  })

  it('DebugRunner uses -std=c++20', async () => {
    const fs = await import('node:fs')
    const content = fs.readFileSync('src/lib/runners/DebugRunner.ts', 'utf-8')
    expect(content).toContain('-std=c++20')
    expect(content).not.toContain('-std=c++17')
  })
})
