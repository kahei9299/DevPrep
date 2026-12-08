<script lang="ts">
  import { onDestroy } from 'svelte'
  import {
    loadPracticeSession,
    savePracticeSession,
    loadTimedSession,
    saveTimedSession,
    timedElapsed,
    timedRemaining,
    type PracticeSession,
    type TimedSession
  } from '$lib/practiceSession'

  export let currentSlug: string

  let session = loadPracticeSession()
  let timed = loadTimedSession()
  let elapsed = 0
  let remaining = 0
  let interval: ReturnType<typeof setInterval> | null = null

  $: if (session && session.problems.includes(currentSlug)) {
    session.currentIndex = session.problems.indexOf(currentSlug)
    savePracticeSession(session)
  }

  $: currentIndex = session?.currentIndex ?? 0
  $: totalProblems = session?.problems.length ?? 0
  $: prevSlug = session && currentIndex > 0 ? session.problems[currentIndex - 1] : null
  $: nextSlug = session && currentIndex < totalProblems - 1 ? session.problems[currentIndex + 1] : null
  $: isTimed = session?.mode === 'timed' && timed && !timed.finished
  $: isPaused = timed?.pausedAt != null

  function tick() {
    if (!timed || timed.finished) return
    elapsed = timedElapsed(timed)
    remaining = timedRemaining(timed)
    if (remaining <= 0 && !timed.finished) {
      timed.finished = true
      saveTimedSession(timed)
    }
  }

  if (timed && !timed.finished) {
    tick()
    interval = setInterval(tick, 1000)
  }

  // Track attempted for timed sessions
  $: if (timed && !timed.finished && currentSlug && !timed.attempted.includes(currentSlug)) {
    timed.attempted = [...timed.attempted, currentSlug]
    saveTimedSession(timed)
  }

  onDestroy(() => { if (interval) clearInterval(interval) })

  function togglePause() {
    if (!timed) return
    if (timed.pausedAt) {
      timed.totalPausedMs += Date.now() - timed.pausedAt
      timed.pausedAt = null
    } else {
      timed.pausedAt = Date.now()
    }
    saveTimedSession(timed)
    timed = timed
  }

  function endSession() {
    if (timed) {
      timed.finished = true
      saveTimedSession(timed)
    }
    savePracticeSession(null)
    session = null
  }

  function endPractice() {
    savePracticeSession(null)
    saveTimedSession(null)
    session = null
    timed = null
  }

  function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  function practiceUrl(slug: string): string {
    if (!session) return `/problems/${slug}`
    return `/problems/${slug}?practice=${session.mode}&course=${session.courseId}`
  }

  $: modeLabel = session?.mode === 'sequential' ? 'Sequential' : session?.mode === 'random' ? 'Random' : 'Timed'
</script>

{#if session}
  <div class="practice-bar">
    <div class="practice-info">
      <span class="mode-badge">{modeLabel}</span>
      <span class="progress-text">{currentIndex + 1} / {totalProblems}</span>
      {#if isTimed}
        <span class="timer" class:warning={remaining < 60} class:paused={isPaused}>
          {formatTime(remaining)}
        </span>
      {/if}
    </div>
    <div class="practice-actions">
      {#if prevSlug}
        <a href={practiceUrl(prevSlug)} class="nav-btn" aria-label="Previous problem">← Prev</a>
      {/if}
      {#if nextSlug}
        <a href={practiceUrl(nextSlug)} class="nav-btn" aria-label="Next problem">Next →</a>
      {/if}
      {#if isTimed}
        <button class="nav-btn" on:click={togglePause}>
          {isPaused ? '▶ Resume' : '⏸ Pause'}
        </button>
        <button class="nav-btn end" on:click={endSession}>End</button>
      {:else}
        <button class="nav-btn end" on:click={endPractice}>Exit Practice</button>
      {/if}
    </div>
  </div>
{/if}

{#if timed?.finished}
  <div class="timed-results">
    <h3>Session Complete</h3>
    <p>Time: {formatTime(timedElapsed(timed))} | Attempted: {timed.attempted.length} | Solved: {timed.solved.length}</p>
    <div class="result-actions">
      <a href="/practice" class="nav-btn">New Session</a>
      <button class="nav-btn" on:click={() => { saveTimedSession(null); timed = null }}>Dismiss</button>
    </div>
  </div>
{/if}

<style>
  .practice-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.5rem 0.75rem;
    background: var(--color-surface);
    border-bottom: 1px solid var(--color-border);
    font-size: 0.8rem;
    flex-wrap: wrap;
  }
  .practice-info {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .mode-badge {
    padding: 0.15rem 0.5rem;
    border-radius: 4px;
    font-weight: 700;
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    background: var(--color-primary);
    color: var(--color-primary-text);
  }
  .progress-text {
    color: var(--color-text-secondary);
    font-variant-numeric: tabular-nums;
  }
  .timer {
    font-family: var(--font-mono);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .timer.warning { color: var(--color-hard); }
  .timer.paused { opacity: 0.5; }
  .practice-actions {
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }
  .nav-btn {
    padding: 0.25rem 0.6rem;
    font-size: 0.75rem;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    background: transparent;
    color: var(--color-text);
    cursor: pointer;
    text-decoration: none;
    white-space: nowrap;
  }
  .nav-btn:hover { background: var(--color-surface-hover); }
  .nav-btn.end { color: var(--color-text-secondary); }
  .timed-results {
    padding: 1rem;
    text-align: center;
    background: var(--color-surface);
    border-bottom: 1px solid var(--color-border);
  }
  .timed-results h3 { margin: 0 0 0.5rem; font-size: 1rem; }
  .timed-results p { margin: 0 0 0.75rem; font-size: 0.85rem; color: var(--color-text-secondary); }
  .result-actions { display: flex; gap: 0.5rem; justify-content: center; }
</style>
