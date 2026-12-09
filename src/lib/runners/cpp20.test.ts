import { describe, it, expect } from 'vitest'
import fs from 'node:fs'

describe('C++20 compiler configuration', () => {
  it('CppRunner uses -std=c++20', () => {
    const content = fs.readFileSync('src/lib/runners/CppRunner.ts', 'utf-8')
    expect(content).toContain('-std=c++20')
    expect(content).not.toContain('-std=c++17')
  })

  it('PlaygroundRunners uses -std=c++20', () => {
    const content = fs.readFileSync('src/lib/runners/PlaygroundRunners.ts', 'utf-8')
    expect(content).toContain('-std=c++20')
    expect(content).not.toContain('-std=c++17')
  })

  it('DebugRunner uses -std=c++20', () => {
    const content = fs.readFileSync('src/lib/runners/DebugRunner.ts', 'utf-8')
    expect(content).toContain('-std=c++20')
    expect(content).not.toContain('-std=c++17')
  })
})
