/**
 * Practice session state — persisted in localStorage so it survives refresh.
 * Three modes: sequential (work through a list), random (filtered random pick),
 * timed (solve problems within a time limit).
 */

const PRACTICE_KEY = 'devprep-practice-session'
const TIMED_KEY = 'devprep-timed-session'

export type PracticeMode = 'sequential' | 'random' | 'timed'

export interface PracticeSession {
  mode: PracticeMode
  courseId: string
  /** Ordered slugs for this course */
  problems: string[]
  /** Current index in `problems` */
  currentIndex: number
  /** Filters for random mode */
  filters?: {
    difficulty?: string
    status?: string
    category?: string
  }
}

export interface TimedSession {
  /** Wall-clock start time (ms) */
  startTime: number
  /** Duration in seconds */
  duration: number
  /** Wall-clock time when paused (ms), null if running */
  pausedAt: number | null
  /** Accumulated pause time (ms) */
  totalPausedMs: number
  /** Slugs attempted during this session */
  attempted: string[]
  /** Slugs solved during this session */
  solved: string[]
  /** Whether session has ended */
  finished: boolean
  courseId?: string
}

export function loadPracticeSession(): PracticeSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(PRACTICE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

export function savePracticeSession(session: PracticeSession | null): void {
  if (typeof window === 'undefined') return
  if (!session) {
    localStorage.removeItem(PRACTICE_KEY)
    return
  }
  localStorage.setItem(PRACTICE_KEY, JSON.stringify(session))
}

export function loadTimedSession(): TimedSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(TIMED_KEY)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

export function saveTimedSession(session: TimedSession | null): void {
  if (typeof window === 'undefined') return
  if (!session) {
    localStorage.removeItem(TIMED_KEY)
    return
  }
  localStorage.setItem(TIMED_KEY, JSON.stringify(session))
}

function isSessionActive(session: TimedSession): boolean {
  if (session.finished || session.pausedAt) return false
  return timedRemaining(session) > 0
}

/** Record an attempt (Run or Submit) on a problem in the current timed session. */
export function timedRecordAttempt(slug: string): void {
  const session = loadTimedSession()
  if (!session || !isSessionActive(session)) return
  if (session.attempted.includes(slug)) return
  session.attempted.push(slug)
  saveTimedSession(session)
}

/** Record a solve (accepted full Submit) on a problem in the current timed session. */
export function timedRecordSolve(slug: string): void {
  const session = loadTimedSession()
  if (!session || !isSessionActive(session)) return
  if (session.solved.includes(slug)) return
  session.solved.push(slug)
  saveTimedSession(session)
}

/** Elapsed time in seconds, excluding pause time */
export function timedElapsed(session: TimedSession): number {
  const now = session.pausedAt ?? Date.now()
  return Math.floor((now - session.startTime - session.totalPausedMs) / 1000)
}

/** Remaining time in seconds */
export function timedRemaining(session: TimedSession): number {
  return Math.max(0, session.duration - timedElapsed(session))
}
