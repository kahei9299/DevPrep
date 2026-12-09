import { describe, it, expect } from 'vitest'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const cwd = path.resolve('.')

describe('validate-lessons CLI', () => {
  it('runs successfully and outputs JSON to stdout', () => {
    const stdout = execFileSync(
      process.execPath,
      ['--import', 'tsx/esm', path.join('scripts', 'validate-lessons.ts')],
      { cwd, encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
    )
    const parsed = JSON.parse(stdout)
    expect(parsed).toHaveProperty('lessons')
    expect(parsed).toHaveProperty('errors')
    expect(parsed).toHaveProperty('warnings')
    expect(parsed).toHaveProperty('tags')
    expect(parsed).toHaveProperty('paths')
    expect(parsed.errors).toBe(0)
  })

  it('reports the hash-maps-and-sets lesson as valid', () => {
    const stdout = execFileSync(
      process.execPath,
      ['--import', 'tsx/esm', path.join('scripts', 'validate-lessons.ts')],
      { cwd, encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
    )
    const parsed = JSON.parse(stdout)
    const lesson = parsed.lessons.find((l: { slug: string }) => l.slug === 'hash-maps-and-sets')
    expect(lesson).toBeDefined()
    expect(lesson.errors).toEqual([])
  })

  it('validates paths and reports results', () => {
    const stdout = execFileSync(
      process.execPath,
      ['--import', 'tsx/esm', path.join('scripts', 'validate-lessons.ts')],
      { cwd, encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
    )
    const parsed = JSON.parse(stdout)
    expect(parsed.paths.length).toBeGreaterThan(0)
    const csFund = parsed.paths.find((p: { slug: string }) => p.slug === 'cs-fundamentals')
    expect(csFund).toBeDefined()
    expect(csFund.errors).toEqual([])
  })

  it('exits 0 when no hard errors', () => {
    // This should not throw since there are no errors
    execFileSync(
      process.execPath,
      ['--import', 'tsx/esm', path.join('scripts', 'validate-lessons.ts')],
      { cwd, encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
    )
  })

  it('--bundled-only flag is accepted', () => {
    const stdout = execFileSync(
      process.execPath,
      ['--import', 'tsx/esm', path.join('scripts', 'validate-lessons.ts'), '--bundled-only'],
      { cwd, encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }
    )
    const parsed = JSON.parse(stdout)
    expect(parsed.errors).toBe(0)
  })

  it('bundled-only CLI ignores conflicting user overlay', () => {
    const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'devprep-cli-home-'))
    try {
      // Create INVALID lesson in user dir at default content root
      const userLessons = path.join(tmpHome, 'cojudge', 'lessons', 'hash-maps-and-sets')
      fs.mkdirSync(userLessons, { recursive: true })
      fs.writeFileSync(path.join(userLessons, 'lesson.json'), '{"invalid": true}')
      fs.writeFileSync(path.join(userLessons, 'content.md'), 'bad')

      // Run CLI in bundled-only mode with temp HOME
      const stdout = execFileSync(
        process.execPath,
        ['--import', 'tsx/esm', path.join('scripts', 'validate-lessons.ts'), '--bundled-only'],
        {
          cwd,
          encoding: 'utf-8',
          stdio: ['pipe', 'pipe', 'pipe'],
          env: { ...process.env, HOME: tmpHome, USERPROFILE: tmpHome }
        }
      )
      const parsed = JSON.parse(stdout)
      // Should validate the BUNDLED lesson (valid), not the user's invalid one
      expect(parsed.errors).toBe(0)
      const lesson = parsed.lessons.find((l: { slug: string }) => l.slug === 'hash-maps-and-sets')
      expect(lesson).toBeDefined()
      expect(lesson.errors).toEqual([])
    } finally {
      fs.rmSync(tmpHome, { recursive: true, force: true })
    }
  })
})
