import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  timedElapsed,
  timedRemaining,
  timedRecordAttempt,
  timedRecordSolve,
  loadTimedSession,
  saveTimedSession,
  type TimedSession
} from './practiceSession'

// Mock localStorage for Node environment
const storage = new Map<string, string>()
const mockStorage = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
  clear: () => storage.clear(),
  get length() { return storage.size },
  key: (i: number) => [...storage.keys()][i] ?? null
}

describe('practiceSession', () => {
  beforeEach(() => {
    storage.clear()
    // @ts-ignore
    globalThis.window = { localStorage: mockStorage } as any
    // @ts-ignore
    globalThis.localStorage = mockStorage as any
  })

  afterEach(() => {
    // @ts-ignore
    delete globalThis.window
    // @ts-ignore
    delete globalThis.localStorage
  })

  describe('timedElapsed', () => {
    it('computes elapsed time excluding pauses', () => {
      const session: TimedSession = {
        startTime: Date.now() - 60000,
        duration: 300,
        pausedAt: null,
        totalPausedMs: 10000,
        attempted: [],
        solved: [],
        finished: false
      }
      const elapsed = timedElapsed(session)
      expect(elapsed).toBeGreaterThanOrEqual(49)
      expect(elapsed).toBeLessThanOrEqual(51)
    })

    it('uses pausedAt as current time when paused', () => {
      const now = Date.now()
      const session: TimedSession = {
        startTime: now - 120000,
        duration: 300,
        pausedAt: now - 60000,
        totalPausedMs: 0,
        attempted: [],
        solved: [],
        finished: false
      }
      expect(timedElapsed(session)).toBe(60)
    })
  })

  describe('timedRemaining', () => {
    it('returns positive remaining time', () => {
      const session: TimedSession = {
        startTime: Date.now() - 60000,
        duration: 300,
        pausedAt: null,
        totalPausedMs: 0,
        attempted: [],
        solved: [],
        finished: false
      }
      const remaining = timedRemaining(session)
      expect(remaining).toBeGreaterThanOrEqual(239)
      expect(remaining).toBeLessThanOrEqual(241)
    })

    it('returns 0 when time is up', () => {
      const session: TimedSession = {
        startTime: Date.now() - 400000,
        duration: 300,
        pausedAt: null,
        totalPausedMs: 0,
        attempted: [],
        solved: [],
        finished: false
      }
      expect(timedRemaining(session)).toBe(0)
    })

    it('accounts for paused time in remaining', () => {
      const session: TimedSession = {
        startTime: Date.now() - 300000,
        duration: 300,
        pausedAt: null,
        totalPausedMs: 60000,
        attempted: [],
        solved: [],
        finished: false
      }
      const remaining = timedRemaining(session)
      expect(remaining).toBeGreaterThanOrEqual(59)
      expect(remaining).toBeLessThanOrEqual(61)
    })
  })

  describe('timedRecordAttempt', () => {
    it('adds slug to attempted list', () => {
      const session: TimedSession = {
        startTime: Date.now(),
        duration: 300,
        pausedAt: null,
        totalPausedMs: 0,
        attempted: [],
        solved: [],
        finished: false
      }
      saveTimedSession(session)
      timedRecordAttempt('two-sum')
      const updated = loadTimedSession()!
      expect(updated.attempted).toEqual(['two-sum'])
    })

    it('deduplicates repeated attempts on same problem', () => {
      const session: TimedSession = {
        startTime: Date.now(),
        duration: 300,
        pausedAt: null,
        totalPausedMs: 0,
        attempted: ['two-sum'],
        solved: [],
        finished: false
      }
      saveTimedSession(session)
      timedRecordAttempt('two-sum')
      timedRecordAttempt('two-sum')
      const updated = loadTimedSession()!
      expect(updated.attempted).toEqual(['two-sum'])
    })

    it('does not record attempts on finished sessions', () => {
      const session: TimedSession = {
        startTime: Date.now() - 400000,
        duration: 300,
        pausedAt: null,
        totalPausedMs: 0,
        attempted: [],
        solved: [],
        finished: true
      }
      saveTimedSession(session)
      timedRecordAttempt('two-sum')
      const updated = loadTimedSession()!
      expect(updated.attempted).toEqual([])
    })

    it('does not record attempts on paused sessions', () => {
      const session: TimedSession = {
        startTime: Date.now(),
        duration: 300,
        pausedAt: Date.now(),
        totalPausedMs: 0,
        attempted: [],
        solved: [],
        finished: false
      }
      saveTimedSession(session)
      timedRecordAttempt('two-sum')
      const updated = loadTimedSession()!
      expect(updated.attempted).toEqual([])
    })
  })

  describe('timedRecordSolve', () => {
    it('adds slug to solved list', () => {
      const session: TimedSession = {
        startTime: Date.now(),
        duration: 300,
        pausedAt: null,
        totalPausedMs: 0,
        attempted: ['two-sum'],
        solved: [],
        finished: false
      }
      saveTimedSession(session)
      timedRecordSolve('two-sum')
      const updated = loadTimedSession()!
      expect(updated.solved).toEqual(['two-sum'])
    })

    it('deduplicates repeated solves', () => {
      const session: TimedSession = {
        startTime: Date.now(),
        duration: 300,
        pausedAt: null,
        totalPausedMs: 0,
        attempted: ['two-sum'],
        solved: ['two-sum'],
        finished: false
      }
      saveTimedSession(session)
      timedRecordSolve('two-sum')
      const updated = loadTimedSession()!
      expect(updated.solved).toEqual(['two-sum'])
    })

    it('does not record solves on finished sessions', () => {
      const session: TimedSession = {
        startTime: Date.now(),
        duration: 300,
        pausedAt: null,
        totalPausedMs: 0,
        attempted: [],
        solved: [],
        finished: true
      }
      saveTimedSession(session)
      timedRecordSolve('two-sum')
      const updated = loadTimedSession()!
      expect(updated.solved).toEqual([])
    })

    it('does not record solves on paused sessions', () => {
      const session: TimedSession = {
        startTime: Date.now(),
        duration: 300,
        pausedAt: Date.now(),
        totalPausedMs: 0,
        attempted: ['two-sum'],
        solved: [],
        finished: false
      }
      saveTimedSession(session)
      timedRecordSolve('two-sum')
      const updated = loadTimedSession()!
      expect(updated.solved).toEqual([])
    })

    it('does not record solves after wall-clock expiry', () => {
      const session: TimedSession = {
        startTime: Date.now() - 400000,
        duration: 300,
        pausedAt: null,
        totalPausedMs: 0,
        attempted: ['two-sum'],
        solved: [],
        finished: false
      }
      saveTimedSession(session)
      timedRecordSolve('two-sum')
      const updated = loadTimedSession()!
      expect(updated.solved).toEqual([])
    })
  })

  describe('wall-clock expiry guard', () => {
    it('does not record attempts after wall-clock expiry', () => {
      const session: TimedSession = {
        startTime: Date.now() - 400000,
        duration: 300,
        pausedAt: null,
        totalPausedMs: 0,
        attempted: [],
        solved: [],
        finished: false
      }
      saveTimedSession(session)
      timedRecordAttempt('two-sum')
      const updated = loadTimedSession()!
      expect(updated.attempted).toEqual([])
    })
  })
})
