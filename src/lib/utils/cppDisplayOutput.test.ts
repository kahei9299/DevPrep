import { describe, it, expect } from 'vitest'
import fs from 'node:fs'

describe('C++ display_output overloads', () => {
  const cppUtil = fs.readFileSync('src/lib/utils/cppUtil.ts', 'utf-8')

  it('has display_output(int)', () => {
    expect(cppUtil).toContain('display_output(int val)')
  })

  it('has display_output(unsigned int) for uint32_t compatibility', () => {
    expect(cppUtil).toContain('display_output(unsigned int val)')
  })

  it('unsigned int casts to signed int for Marker compatibility', () => {
    expect(cppUtil).toContain('static_cast<int>(val)')
  })

  it('has display_output(long long)', () => {
    expect(cppUtil).toContain('display_output(long long val)')
  })

  it('has display_output(bool)', () => {
    expect(cppUtil).toContain('display_output(bool val)')
  })
})

describe('Marker fixes', () => {
  it('reorganize-string Marker validates rearrangement, not exact equality', () => {
    const marker = fs.readFileSync('problems/reorganize-string/Marker.java', 'utf-8')
    expect(marker).toContain('isValidRearrangement(s, output)')
    expect(marker).not.toMatch(/expected\.equals\(output\)/)
  })

  it('reorganize-string: isValidRearrangement checks length, chars, and no adjacent duplicates', () => {
    const marker = fs.readFileSync('problems/reorganize-string/Marker.java', 'utf-8')
    expect(marker).toContain('candidate.length() != s.length()')
    expect(marker).toContain('candidate.charAt(i - 1) == c')
    expect(marker).toContain('count[i] != 0')
  })

  it('reorganize-string: empty candidate accepted when rearrangement is impossible', () => {
    const marker = fs.readFileSync('problems/reorganize-string/Marker.java', 'utf-8')
    expect(marker).toContain('candidate.isEmpty()')
    expect(marker).toContain('max > (s.length() + 1) / 2')
  })

  it('longest-happy-string Marker validates correctness and length', () => {
    const marker = fs.readFileSync('problems/longest-happy-string/Marker.java', 'utf-8')
    expect(marker).toContain('isValidHappyString(a, b, c, output)')
    expect(marker).toContain('output.length() == expectedLen')
    expect(marker).not.toMatch(/expected\.equals\(output\)/)
  })

  it('longest-happy-string: validator rejects three consecutive identical chars', () => {
    const marker = fs.readFileSync('problems/longest-happy-string/Marker.java', 'utf-8')
    expect(marker).toContain('candidate.charAt(i - 1) == ch && candidate.charAt(i - 2) == ch')
  })

  it('longest-happy-string: validator checks used counts do not exceed inputs', () => {
    const marker = fs.readFileSync('problems/longest-happy-string/Marker.java', 'utf-8')
    expect(marker).toContain('used[0] <= a && used[1] <= b && used[2] <= c')
  })
})

describe('C++ reference correctness', () => {
  it('implement-stack-using-queues: pop appends to result', () => {
    const md = fs.readFileSync('problems/implement-stack-using-queues/solution.cpp.md', 'utf-8')
    expect(md).toContain('result.push_back(q.front())')
  })

  it('implement-queue-using-stacks: pop appends to result', () => {
    const md = fs.readFileSync('problems/implement-queue-using-stacks/solution.cpp.md', 'utf-8')
    expect(md).toContain('result.push_back(out.top())')
  })

  it('combination-sum-iv: uses modular arithmetic', () => {
    const md = fs.readFileSync('problems/combination-sum-iv/solution.cpp.md', 'utf-8')
    expect(md).toContain("1'000'000'007")
    expect(md).toContain('% MOD')
  })

  it('powx-n: uses %.17g for full precision', () => {
    const md = fs.readFileSync('problems/powx-n/solution.cpp.md', 'utf-8')
    expect(md).toContain('%.17g')
    expect(md).not.toContain('%.5f')
  })

  it('reverse-bits: returns uint32_t matching starter', () => {
    const md = fs.readFileSync('problems/reverse-bits/solution.cpp.md', 'utf-8')
    expect(md).toContain('uint32_t reverseBits(uint32_t n)')
  })
})
