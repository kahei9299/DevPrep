import { describe, it, expect, beforeEach, vi } from 'vitest'
import { timedElapsed, timedRemaining, type TimedSession } from './practiceSession'

describe('practiceSession', () => {
  describe('timedElapsed', () => {
    it('computes elapsed time excluding pauses', () => {
      const session: TimedSession = {
        startTime: Date.now() - 60000, // 60 seconds ago
        duration: 300,
        pausedAt: null,
        totalPausedMs: 10000, // 10 seconds paused
        attempted: [],
        solved: [],
        finished: false
      }
      const elapsed = timedElapsed(session)
      // Should be ~50 seconds (60 - 10 pause)
      expect(elapsed).toBeGreaterThanOrEqual(49)
      expect(elapsed).toBeLessThanOrEqual(51)
    })

    it('uses pausedAt as current time when paused', () => {
      const now = Date.now()
      const session: TimedSession = {
        startTime: now - 120000,
        duration: 300,
        pausedAt: now - 60000, // paused 60s ago
        totalPausedMs: 0,
        attempted: [],
        solved: [],
        finished: false
      }
      // Elapsed should be based on pausedAt, not now
      const elapsed = timedElapsed(session)
      expect(elapsed).toBe(60) // 120s start to 60s pause point = 60s
    })
  })

  describe('timedRemaining', () => {
    it('returns positive remaining time', () => {
      const session: TimedSession = {
        startTime: Date.now() - 60000,
        duration: 300, // 5 minutes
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
        startTime: Date.now() - 400000, // way past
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
        startTime: Date.now() - 300000, // 300s ago
        duration: 300,
        pausedAt: null,
        totalPausedMs: 60000, // 60s paused
        attempted: [],
        solved: [],
        finished: false
      }
      // 300s elapsed - 60s paused = 240s active, 300 - 240 = 60s remaining
      const remaining = timedRemaining(session)
      expect(remaining).toBeGreaterThanOrEqual(59)
      expect(remaining).toBeLessThanOrEqual(61)
    })
  })
})
