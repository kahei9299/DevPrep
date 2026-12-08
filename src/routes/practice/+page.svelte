<script lang="ts">
  import { browser } from '$app/environment'
  import { goto } from '$app/navigation'
  import userStore from '$lib/stores/userStore'
  import {
    savePracticeSession,
    loadPracticeSession,
    saveTimedSession,
    loadTimedSession,
    timedRemaining,
    type PracticeSession,
    type TimedSession
  } from '$lib/practiceSession'

  export let data

  let selectedCourse = 'nc150'
  let mode: 'sequential' | 'random' | 'timed' = 'sequential'

  // Filters for random mode
  let filterDifficulty = ''
  let filterCategory = ''
  let filterStatus: '' | 'solved' | 'unsolved' = ''
  let emptyPoolMessage = ''

  // Timed mode settings
  let timedDuration = 30
  const DURATION_PRESETS = [15, 30, 45, 60]

  // Existing sessions
  let existingPractice = loadPracticeSession()
  let existingTimed = loadTimedSession()
  $: activeTimedRemaining = existingTimed && !existingTimed.finished ? timedRemaining(existingTimed) : 0

  $: courseInfo = data.courses.find((c: any) => c.id === selectedCourse)
  $: checkMap = $userStore ?? {}

  async function fetchCourseProblems(courseId: string): Promise<{ id: string; title: string; difficulty: string; category?: string }[]> {
    const res = await fetch(`/api/course-problems?course=${encodeURIComponent(courseId)}`)
    const json = await res.json()
    return json.problems ?? []
  }

  async function startSequential() {
    const problems = await fetchCourseProblems(selectedCourse)
    if (!problems.length) return
    // Find first unsolved, or start from beginning
    let startIndex = problems.findIndex(p => !checkMap[p.id])
    if (startIndex === -1) startIndex = 0
    const session: PracticeSession = {
      mode: 'sequential',
      courseId: selectedCourse,
      problems: problems.map(p => p.id),
      currentIndex: startIndex
    }
    savePracticeSession(session)
    goto(`/problems/${problems[startIndex].id}?practice=sequential&course=${selectedCourse}`)
  }

  async function startRandom() {
    emptyPoolMessage = ''
    const problems = await fetchCourseProblems(selectedCourse)
    let pool = problems
    if (filterDifficulty) {
      pool = pool.filter(p => p.difficulty.toLowerCase() === filterDifficulty)
    }
    if (filterCategory) {
      pool = pool.filter(p => p.category === filterCategory)
    }
    if (filterStatus === 'solved') {
      pool = pool.filter(p => checkMap[p.id])
    } else if (filterStatus === 'unsolved') {
      pool = pool.filter(p => !checkMap[p.id])
    }
    if (!pool.length) {
      emptyPoolMessage = `No problems match the selected filters (${problems.length} total in this list).`
      return
    }
    const session: PracticeSession = {
      mode: 'random',
      courseId: selectedCourse,
      problems: pool.map(p => p.id),
      currentIndex: 0,
      filters: { difficulty: filterDifficulty, status: filterStatus, category: filterCategory }
    }
    // Shuffle
    const shuffled = [...session.problems]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    session.problems = shuffled
    savePracticeSession(session)
    goto(`/problems/${shuffled[0]}?practice=random&course=${selectedCourse}`)
  }

  async function startTimed() {
    const problems = await fetchCourseProblems(selectedCourse)
    if (!problems.length) return
    const session: TimedSession = {
      startTime: Date.now(),
      duration: timedDuration * 60,
      pausedAt: null,
      totalPausedMs: 0,
      attempted: [],
      solved: [],
      finished: false,
      courseId: selectedCourse
    }
    saveTimedSession(session)
    // Also start sequential for navigation
    const practice: PracticeSession = {
      mode: 'timed',
      courseId: selectedCourse,
      problems: problems.map(p => p.id),
      currentIndex: Math.max(0, problems.findIndex(p => !checkMap[p.id]))
    }
    savePracticeSession(practice)
    goto(`/problems/${practice.problems[Math.max(0, practice.currentIndex)]}?practice=timed&course=${selectedCourse}`)
  }

  function resumePractice() {
    if (!existingPractice) return
    const slug = existingPractice.problems[existingPractice.currentIndex]
    if (!slug) return
    goto(`/problems/${slug}?practice=${existingPractice.mode}&course=${existingPractice.courseId}`)
  }

  function resumeTimed() {
    if (!existingTimed || !existingPractice) return
    const slug = existingPractice.problems[existingPractice.currentIndex]
    if (!slug) return
    goto(`/problems/${slug}?practice=timed&course=${existingPractice.courseId}`)
  }

  function endPractice() {
    savePracticeSession(null)
    existingPractice = null
  }

  function endTimed() {
    saveTimedSession(null)
    savePracticeSession(null)
    existingTimed = null
    existingPractice = null
  }

  function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
</script>

<svelte:head>
  <title>Practice — DevPrep</title>
</svelte:head>

<div class="practice-page">
  <div class="practice-header">
    <a href="/" class="back-link">← Back to Problems</a>
    <h1>Practice</h1>
  </div>

  {#if existingPractice && existingPractice.mode !== 'timed'}
    <div class="resume-card">
      <div class="resume-info">
        <strong>Active session:</strong>
        {existingPractice.mode === 'sequential' ? 'Sequential' : 'Random'} practice
        — {existingPractice.courseId.toUpperCase()}
        — Problem {existingPractice.currentIndex + 1} of {existingPractice.problems.length}
      </div>
      <div class="resume-actions">
        <button class="btn btn-primary" on:click={resumePractice}>Resume</button>
        <button class="btn btn-secondary" on:click={endPractice}>End Session</button>
      </div>
    </div>
  {/if}

  {#if existingTimed && !existingTimed.finished}
    <div class="resume-card timed">
      <div class="resume-info">
        <strong>Timed session active:</strong>
        {formatTime(activeTimedRemaining)} remaining
        — {existingTimed.attempted.length} attempted, {existingTimed.solved.length} solved
      </div>
      <div class="resume-actions">
        <button class="btn btn-primary" on:click={resumeTimed}>Resume</button>
        <button class="btn btn-secondary" on:click={endTimed}>End Session</button>
      </div>
    </div>
  {/if}

  <div class="mode-cards">
    <div class="mode-card" class:active={mode === 'sequential'}>
      <button class="mode-select" on:click={() => mode = 'sequential'}>
        <h2>Sequential</h2>
        <p>Work through problems in order within a study list. Resume where you left off.</p>
      </button>
    </div>
    <div class="mode-card" class:active={mode === 'random'}>
      <button class="mode-select" on:click={() => mode = 'random'}>
        <h2>Random</h2>
        <p>Get random problems matching your filters. No repeats until the pool is exhausted.</p>
      </button>
    </div>
    <div class="mode-card" class:active={mode === 'timed'}>
      <button class="mode-select" on:click={() => mode = 'timed'}>
        <h2>Timed</h2>
        <p>Solve as many problems as you can within a time limit. Pause and resume freely.</p>
      </button>
    </div>
  </div>

  <div class="config-section">
    <label class="config-label">
      Study List
      <select bind:value={selectedCourse} class="config-select">
        {#each data.courses as course}
          <option value={course.id}>{course.title} ({course.solved}/{course.total})</option>
        {/each}
      </select>
    </label>

    {#if mode === 'random'}
      <label class="config-label">
        Difficulty
        <select bind:value={filterDifficulty} class="config-select">
          <option value="">Any</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </label>
      <label class="config-label">
        Topic
        <select bind:value={filterCategory} class="config-select">
          <option value="">Any</option>
          {#each courseInfo?.categories ?? [] as cat}
            <option value={cat}>{cat.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
          {/each}
        </select>
      </label>
      <label class="config-label">
        Status
        <select bind:value={filterStatus} class="config-select">
          <option value="">Any</option>
          <option value="solved">Solved</option>
          <option value="unsolved">Unsolved</option>
        </select>
      </label>
    {/if}

    {#if mode === 'timed'}
      <div class="config-label">
        Duration
        <div class="duration-presets">
          {#each DURATION_PRESETS as preset}
            <button
              class="duration-btn"
              class:active={timedDuration === preset}
              on:click={() => timedDuration = preset}
            >{preset} min</button>
          {/each}
        </div>
      </div>
    {/if}

    {#if emptyPoolMessage}
      <p class="empty-pool-msg">{emptyPoolMessage}</p>
    {/if}
    <button
      class="btn btn-primary start-btn"
      on:click={() => mode === 'sequential' ? startSequential() : mode === 'random' ? startRandom() : startTimed()}
    >
      Start {mode === 'sequential' ? 'Sequential' : mode === 'random' ? 'Random' : 'Timed'} Practice
    </button>
  </div>
</div>

<style>
  .practice-page {
    max-width: 720px;
    margin: 0 auto;
    padding: 2rem 1.5rem;
    color: var(--color-text);
  }
  .practice-header {
    margin-bottom: 2rem;
  }
  .back-link {
    font-size: 0.85rem;
    color: var(--color-text-secondary);
    text-decoration: none;
  }
  .back-link:hover { color: var(--color-text); }
  h1 {
    margin: 0.5rem 0 0;
    font-size: 1.75rem;
  }
  .resume-card {
    border: 1px solid var(--color-primary);
    border-radius: var(--border-radius-sm);
    padding: 1rem 1.25rem;
    margin-bottom: 1.5rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    flex-wrap: wrap;
    background: var(--color-surface);
  }
  .resume-card.timed { border-color: var(--color-medium); }
  .resume-info { font-size: 0.9rem; }
  .resume-actions { display: flex; gap: 0.5rem; }
  .mode-cards {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.75rem;
    margin-bottom: 1.5rem;
  }
  .mode-card {
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    overflow: hidden;
    transition: border-color 0.15s;
  }
  .mode-card.active { border-color: var(--color-primary); }
  .mode-select {
    width: 100%;
    padding: 1rem;
    text-align: left;
    background: var(--color-surface);
    border: none;
    cursor: pointer;
    color: var(--color-text);
  }
  .mode-select:hover { background: var(--color-surface-hover); }
  .mode-select h2 { margin: 0 0 0.35rem; font-size: 1rem; }
  .mode-select p { margin: 0; font-size: 0.8rem; color: var(--color-text-secondary); line-height: 1.4; }
  .config-section {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .config-label {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    font-size: 0.85rem;
    font-weight: 600;
  }
  .config-select {
    padding: 0.5rem 0.75rem;
    font-size: 0.9rem;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background: var(--color-surface);
    color: var(--color-text);
  }
  .duration-presets {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  .duration-btn {
    padding: 0.4rem 0.8rem;
    font-size: 0.85rem;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background: var(--color-surface);
    color: var(--color-text);
    cursor: pointer;
  }
  .duration-btn.active {
    border-color: var(--color-primary);
    background: var(--color-primary);
    color: var(--color-primary-text);
  }
  .btn {
    padding: 0.5rem 1rem;
    font-size: 0.9rem;
    border-radius: var(--border-radius-sm);
    border: 1px solid var(--color-border);
    cursor: pointer;
    font-weight: 600;
  }
  .btn-primary {
    background: var(--color-primary);
    color: var(--color-primary-text);
    border-color: var(--color-primary);
  }
  .btn-secondary {
    background: transparent;
    color: var(--color-text-secondary);
  }
  .btn-secondary:hover { background: var(--color-surface-hover); }
  .empty-pool-msg {
    color: var(--color-hard);
    font-size: 0.85rem;
    margin: 0;
  }
  .start-btn {
    margin-top: 0.5rem;
    padding: 0.75rem;
    font-size: 1rem;
  }
  @media (max-width: 600px) {
    .mode-cards { grid-template-columns: 1fr; }
  }
</style>
