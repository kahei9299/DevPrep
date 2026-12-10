<script lang="ts">
  import { browser } from '$app/environment'
  import { goto, invalidateAll } from '$app/navigation'
  import { page } from '$app/stores'
  import { onMount, tick } from 'svelte'
  import { renderMarkdown, sanitiseHtml, highlightCodeBlocks, wrapCodeBlocksWithCopy } from '$lib/utils/markdown'
  import McqQuestion from '$lib/components/learn/McqQuestion.svelte'
  import ActiveRecallPrompt from '$lib/components/learn/ActiveRecallPrompt.svelte'
  import LessonCompletion from '$lib/components/learn/LessonCompletion.svelte'

  export let data

  // ── Route identity — reset state when navigating between lessons ──
  let routeSlug = data.slug
  let session: typeof data.activeSession = data.activeSession
  let currentSectionIndex = 0
  let loading = false
  let errorMsg = ''
  let pendingAnswer = false
  let pendingNav = false
  let pendingAbandon = false
  let showCompletion = false
  let completionResult: { accuracy?: number; confidence?: number } | null = null
  let pendingComplete = false
  let showAbandonConfirm = false

  // Reset all local state when route parameters change (SvelteKit reuses component)
  $: if (data.slug !== routeSlug) {
    routeSlug = data.slug
    session = data.activeSession
    currentSectionIndex = 0
    loading = false
    errorMsg = ''
    pendingAnswer = false
    pendingNav = false
    pendingAbandon = false
    showCompletion = false
    completionResult = null
    pendingComplete = false
    showAbandonConfirm = false
  }

  // Sync from server data on invalidateAll (same route) — match by session identity
  $: if (data.slug === routeSlug) {
    // Restored completed session takes precedence when explicitly requested
    if (data.restoredCompletedSession) {
      if (!session || session.sessionId !== data.restoredCompletedSession.sessionId) {
        session = data.restoredCompletedSession
      }
    }
    // Active session from server (mode switch via query param, or no local session)
    else if (data.activeSession) {
      if (!session || session.sessionId !== data.activeSession.sessionId) {
        session = data.activeSession
        showCompletion = false
        completionResult = null
      }
    }
  }

  $: sections = session?.sections ?? []
  $: currentSection = sections[currentSectionIndex] ?? null
  $: answeredCount = session?.answeredQuestionIds?.length ?? 0
  $: totalGraded = sections.reduce((n: number, s: any) => n + (s.questions?.length ?? 0), 0)
  $: allAnswered = answeredCount >= totalGraded && totalGraded > 0
  $: anyPending = pendingAnswer || pendingNav || pendingComplete || pendingAbandon || loading

  // Restore section index from session's currentSection
  $: if (session?.currentSection && sections.length > 0) {
    const idx = sections.findIndex((s: any) => s.id === session!.currentSection)
    if (idx >= 0) currentSectionIndex = idx
  }

  // Show completion if session is completed
  $: if (session?.completed) {
    showCompletion = true
    completionResult = {
      accuracy: session.accuracy,
      confidence: session.confidence,
    }
  }

  // ── Content Rendering ──────────────────────────────────────────
  let contentEl: HTMLElement | null = null

  $: sectionHtml = currentSection?.markdown
    ? sanitiseHtml(renderMarkdown(currentSection.markdown))
    : ''

  async function enhanceCodeBlocks() {
    await tick()
    if (!contentEl) return
    highlightCodeBlocks(contentEl)
    wrapCodeBlocksWithCopy(contentEl)
  }

  $: if (browser && sectionHtml && contentEl) void enhanceCodeBlocks()
  onMount(enhanceCodeBlocks)

  // ── Stale response guard ───────────────────────────────────────
  // Each async operation captures a request ID; stale responses are discarded
  let requestSeq = 0
  function captureRequest(slug: string, sessionId?: string) {
    return { seq: ++requestSeq, slug, sessionId }
  }
  function isStale(captured: { seq: number; slug: string; sessionId?: string }): boolean {
    if (captured.slug !== data.slug) return true
    if (captured.sessionId && session?.sessionId !== captured.sessionId) return true
    return false
  }

  // ── Session Lifecycle ──────────────────────────────────────────
  async function startSession(mode: string) {
    if (loading) return
    const req = captureRequest(data.slug)
    loading = true
    errorMsg = ''
    try {
      const res = await fetch('/api/learn/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: req.slug, mode }),
      })
      if (isStale(req)) return
      const result = await res.json()
      if (!res.ok) {
        errorMsg = result.error ?? 'Failed to start session'
        return
      }
      session = result
      currentSectionIndex = 0
      showCompletion = false
      completionResult = null
    } catch {
      if (!isStale(req)) errorMsg = 'Network error — please try again'
    } finally {
      if (!isStale(req)) loading = false
    }
  }

  async function navigateToSection(index: number) {
    if (pendingNav || !session || index === currentSectionIndex) return
    const targetSection = sections[index]
    if (!targetSection) return
    const req = captureRequest(data.slug, session.sessionId)
    pendingNav = true
    try {
      const res = await fetch(`/api/learn/sessions/${req.sessionId}/navigate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sectionId: targetSection.id }),
      })
      if (isStale(req)) return
      if (res.ok) {
        currentSectionIndex = index
        if (session) session = { ...session, currentSection: targetSection.id }
      } else {
        const result = await res.json()
        errorMsg = result.error ?? 'Navigation failed'
      }
    } catch {
      if (!isStale(req)) errorMsg = 'Network error'
    } finally {
      if (!isStale(req)) pendingNav = false
    }
  }

  async function submitAnswer(questionId: string, selected: number) {
    if (pendingAnswer || !session) return
    const req = captureRequest(data.slug, session.sessionId)
    pendingAnswer = true
    errorMsg = ''
    try {
      const res = await fetch(`/api/learn/sessions/${req.sessionId}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, selected }),
      })
      if (isStale(req)) return
      const result = await res.json()
      if (result.status === 'recorded' || result.status === 'idempotent') {
        session = {
          ...session,
          sections: session.sections.map((sec: any) => ({
            ...sec,
            questions: (sec.questions ?? []).map((q: any) =>
              q.id === questionId
                ? { ...q, answered: true, selected, correct: result.correct, correctIndex: result.correctIndex, explanation: result.explanation }
                : q
            ),
          })),
          answeredQuestionIds: session.answeredQuestionIds.includes(questionId)
            ? session.answeredQuestionIds
            : [...session.answeredQuestionIds, questionId],
        }
      } else if (result.status === 'conflict') {
        const reconciled = await refetchSession(req)
        if (!isStale(req)) {
          errorMsg = reconciled
            ? 'A different answer was already recorded. Session refreshed.'
            : 'Answer conflict — could not refresh session. Please reload.'
        }
      } else {
        errorMsg = result.error ?? `Answer failed: ${result.status}`
      }
    } catch {
      if (!isStale(req)) errorMsg = 'Network error — answer not saved'
    } finally {
      if (!isStale(req)) pendingAnswer = false
    }
  }

  async function completeSession(confidence: number) {
    if (pendingComplete || !session) return
    const req = captureRequest(data.slug, session.sessionId)
    pendingComplete = true
    errorMsg = ''
    try {
      const res = await fetch(`/api/learn/sessions/${req.sessionId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confidence }),
      })
      if (isStale(req)) return
      const result = await res.json()
      if (result.status === 'completed' || result.status === 'already_completed') {
        completionResult = {
          accuracy: result.accuracy,
          confidence: result.confidence,
        }
        showCompletion = true
        // Update URL with session ID so refresh restores this completed result
        if (browser) {
          const newUrl = new URL(window.location.href)
          newUrl.searchParams.set('session', req.sessionId!)
          newUrl.searchParams.delete('mode')
          goto(newUrl.pathname + newUrl.search, { replaceState: true })
        }
        await invalidateAll()
      } else if (result.status === 'incomplete') {
        errorMsg = 'Some questions remain unanswered'
      } else {
        errorMsg = result.error ?? `Completion failed: ${result.status}`
      }
    } catch {
      if (!isStale(req)) errorMsg = 'Network error — please retry'
    } finally {
      if (!isStale(req)) pendingComplete = false
    }
  }

  async function abandonSession() {
    if (!session || session.completed || pendingAbandon) return
    const req = captureRequest(data.slug, session.sessionId)
    pendingAbandon = true
    errorMsg = ''
    try {
      const res = await fetch(`/api/learn/sessions/${req.sessionId}`, {
        method: 'DELETE',
      })
      if (isStale(req)) return
      if (res.ok) {
        session = null
        showCompletion = false
        completionResult = null
        showAbandonConfirm = false
        await invalidateAll()
      } else {
        const result = await res.json()
        errorMsg = result.error ?? 'Failed to abandon session'
      }
    } catch {
      if (!isStale(req)) errorMsg = 'Network error'
    } finally {
      if (!isStale(req)) pendingAbandon = false
    }
  }

  async function refetchSession(req: { seq: number; slug: string; sessionId?: string }): Promise<boolean> {
    try {
      const res = await fetch(`/api/learn/sessions/${req.sessionId}`)
      if (isStale(req)) return false
      if (res.ok) {
        session = await res.json()
        return true
      }
      return false
    } catch {
      return false
    }
  }

  function switchMode(mode: string) {
    if (!(data.activeModes as string[]).includes(mode)) return
    goto(`/learn/${data.pathId}/${data.slug}?mode=${mode}`, { replaceState: true, invalidateAll: true })
  }
</script>

<svelte:head>
  <title>{data.lessonMeta.title} — DevPrep</title>
</svelte:head>

{#key data.slug}
<div class="lesson-page">
  <!-- Sidebar -->
  <aside class="sidebar">
    <a href="/learn" class="back-link">← Learning Paths</a>
    <h2 class="sidebar-title">{data.pathTitle}</h2>
    <nav class="sidebar-nav">
      {#each data.sidebarTopics as topic}
        {#if topic.lessons.length > 0}
          <div class="sidebar-topic">
            <div class="sidebar-topic-name">{topic.name}</div>
            {#each topic.lessons as lesson}
              <a
                href="/learn/{data.pathId}/{lesson.slug}"
                class="sidebar-lesson"
                class:current={lesson.current}
              >
                <span class="sidebar-status">
                  {#if lesson.completed}
                    <span class="check" title="Completed">✓</span>
                  {:else}
                    <span class="dot"></span>
                  {/if}
                  {#if lesson.reviewDue}
                    <span class="review-dot" title="Review due"></span>
                  {/if}
                </span>
                <span class="sidebar-lesson-title">{lesson.title}</span>
              </a>
            {/each}
          </div>
        {/if}
      {/each}
    </nav>
  </aside>

  <!-- Main Content -->
  <main class="content">
    {#if errorMsg}
      <div class="error-banner" role="alert">
        {errorMsg}
        <button class="dismiss" on:click={() => errorMsg = ''}>✕</button>
      </div>
    {/if}

    {#if showCompletion}
      <!-- Completion Screen -->
      <LessonCompletion
        accuracy={completionResult?.accuracy ?? null}
        confidence={completionResult?.confidence ?? null}
        questionsCorrect={completionResult?.accuracy != null && totalGraded > 0 ? Math.round((completionResult.accuracy) * totalGraded) : null}
        questionsTotal={totalGraded > 0 ? totalGraded : null}
        mode={session?.mode ?? 'initial'}
        reviewSchedule={data.reviewSchedule}
        completed={completionResult != null}
        onSubmitConfidence={completeSession}
        submitting={pendingComplete}
      />
    {:else if session && !session.completed}
      <!-- Active Session: Section Stepper + Content -->
      <div class="lesson-header">
        <h1>{data.lessonMeta.title}</h1>
        <span class="badge {data.lessonMeta.difficulty === 'beginner' ? 'easy' : data.lessonMeta.difficulty === 'intermediate' ? 'medium' : 'hard'}">
          {data.lessonMeta.difficulty}
        </span>
        <span class="mode-indicator">{session.mode}</span>
      </div>

      <!-- Mode switcher (when multiple active sessions exist) -->
      {#if data.activeModes.length > 1}
        <div class="mode-switcher">
          {#each data.activeModes as mode}
            <button
              class="mode-btn"
              class:active={session.mode === mode}
              on:click={() => switchMode(mode)}
              disabled={anyPending}
            >{mode}</button>
          {/each}
        </div>
      {/if}

      <!-- Section Stepper -->
      <div class="stepper" role="tablist" aria-label="Lesson sections">
        {#each sections as sec, i}
          <button
            class="step"
            class:active={i === currentSectionIndex}
            on:click={() => navigateToSection(i)}
            disabled={pendingNav}
            role="tab"
            aria-selected={i === currentSectionIndex}
          >
            <span class="step-number">{i + 1}</span>
            <span class="step-title">{sec.title}</span>
          </button>
        {/each}
      </div>

      <!-- Section Content -->
      {#if currentSection}
        {#key currentSectionIndex}
        <div class="section-content" bind:this={contentEl}>
          <div class="markdown-body">{@html sectionHtml}</div>

          <!-- Questions for this section -->
          {#each currentSection.questions ?? [] as question (question.id)}
            <McqQuestion
              {question}
              onAnswer={submitAnswer}
              disabled={pendingAnswer}
            />
          {/each}

          <!-- Active recall for this section -->
          {#each currentSection.activeRecall ?? [] as recall (recall.id)}
            <ActiveRecallPrompt {recall} />
          {/each}
        </div>
        {/key}

        <!-- Navigation -->
        <div class="section-nav">
          <button
            class="nav-btn"
            on:click={() => navigateToSection(currentSectionIndex - 1)}
            disabled={currentSectionIndex === 0 || pendingNav}
          >← Previous</button>

          <span class="section-indicator">
            {currentSectionIndex + 1} / {sections.length}
            {#if answeredCount > 0}
              · {answeredCount}/{totalGraded} answered
            {/if}
          </span>

          {#if currentSectionIndex < sections.length - 1}
            <button
              class="nav-btn"
              on:click={() => navigateToSection(currentSectionIndex + 1)}
              disabled={pendingNav}
            >Next →</button>
          {:else if allAnswered}
            <button
              class="nav-btn complete-btn"
              on:click={() => showCompletion = true}
              disabled={anyPending}
            >Complete</button>
          {:else}
            <span class="remaining">{totalGraded - answeredCount} question{totalGraded - answeredCount !== 1 ? 's' : ''} remaining</span>
          {/if}
        </div>

        <!-- Session controls -->
        <div class="session-controls">
          {#if showAbandonConfirm}
            <div class="abandon-confirm">
              <span>Abandon this session? Progress will be lost.</span>
              <button class="btn-danger" on:click={abandonSession} disabled={pendingAbandon}>
                {pendingAbandon ? 'Abandoning...' : 'Confirm Abandon'}
              </button>
              <button class="btn-cancel" on:click={() => showAbandonConfirm = false} disabled={pendingAbandon}>Cancel</button>
            </div>
          {:else}
            <button class="btn-text" on:click={() => showAbandonConfirm = true} disabled={anyPending}>
              Abandon Session
            </button>
          {/if}
        </div>
      {/if}
    {:else}
      <!-- No Active Session: Lesson Overview -->
      <div class="lesson-overview">
        <h1>{data.lessonMeta.title}</h1>
        <div class="overview-meta">
          {#if data.lessonMeta.difficulty !== 'unknown'}
            <span class="badge {data.lessonMeta.difficulty === 'beginner' ? 'easy' : data.lessonMeta.difficulty === 'intermediate' ? 'medium' : 'hard'}">
              {data.lessonMeta.difficulty}
            </span>
          {/if}
          {#if data.lessonMeta.topic}
            <span class="meta-text">{data.lessonMeta.topic}</span>
          {/if}
          <span class="meta-text">{data.lessonMeta.sectionCount} section{data.lessonMeta.sectionCount !== 1 ? 's' : ''}</span>
        </div>

        {#if !data.contentAvailable}
          <div class="content-unavailable">
            <p>Lesson content is currently unavailable. Existing sessions can still be restored.</p>
          </div>
        {/if}

        {#if data.completedProgress}
          <div class="previous-result">
            <p>Previously completed{data.completedProgress.completedAt ? ` on ${data.completedProgress.completedAt.slice(0, 10)}` : ''}</p>
            {#if data.completedProgress.accuracy != null}
              <p>Accuracy: {Math.round(data.completedProgress.accuracy * 100)}%</p>
            {/if}
          </div>
        {/if}

        <div class="section-list">
          <h3>Sections</h3>
          <ol>
            {#each data.lessonMeta.sections as sec}
              <li>{sec.title}</li>
            {/each}
          </ol>
        </div>

        {#if data.relatedProblems?.length > 0 || data.suggestedProblems?.length > 0}
          <div class="related-problems">
            <h3>Related Problems</h3>
            {#if data.relatedProblems?.length > 0}
              <div class="related-list">
                {#each data.relatedProblems as slug}
                  <a href="/problems/{slug}" class="related-link">{slug}</a>
                {/each}
              </div>
            {/if}
            {#if data.suggestedProblems?.length > 0}
              <div class="suggested-label">By topic</div>
              <div class="related-list">
                {#each data.suggestedProblems as p}
                  <a href="/problems/{p.slug}" class="related-link suggested" title={p.category}>{p.title}</a>
                {/each}
              </div>
            {/if}
          </div>
        {/if}

        <div class="start-actions">
          {#if data.canStartInitial}
            <button class="btn-primary" on:click={() => startSession('initial')} disabled={loading}>
              {loading ? 'Starting...' : 'Start Lesson'}
            </button>
          {/if}
          {#if data.canStartReview}
            <button class="btn-primary review" on:click={() => startSession('review')} disabled={loading}>
              {loading ? 'Starting...' : 'Start Review'}
            </button>
          {/if}
          {#if data.canStartVoluntary}
            <button class="btn-secondary" on:click={() => startSession('voluntary')} disabled={loading}>
              {loading ? 'Starting...' : 'Practice Again'}
            </button>
          {/if}
        </div>

        {#if data.reviewSchedule?.nextReview && !data.reviewDue}
          <p class="next-review">Next review: {data.reviewSchedule.nextReview}</p>
        {/if}
      </div>
    {/if}
  </main>
</div>
{/key}

<style>
  .lesson-page {
    display: grid;
    grid-template-columns: 220px 1fr;
    min-height: 100vh;
  }

  /* ── Sidebar ─────────────────────────────────────────────── */
  .sidebar {
    border-right: 1px solid var(--color-border);
    padding: 1.5rem 1rem;
    overflow-y: auto;
    max-height: 100vh;
    position: sticky;
    top: 0;
  }

  .back-link {
    color: var(--color-text-secondary);
    text-decoration: none;
    font-size: 0.8rem;
  }
  .back-link:hover { text-decoration: underline; }

  .sidebar-title {
    font-size: 0.9rem;
    margin: 0.75rem 0 1rem;
    color: var(--color-text);
  }

  .sidebar-topic {
    margin-bottom: 1rem;
  }

  .sidebar-topic-name {
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--color-text-secondary);
    margin-bottom: 0.25rem;
    padding: 0 0.5rem;
  }

  .sidebar-lesson {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.35rem 0.5rem;
    border-radius: 4px;
    text-decoration: none;
    color: var(--color-text);
    font-size: 0.8rem;
  }
  .sidebar-lesson:hover { background: var(--color-surface-hover); }
  .sidebar-lesson.current {
    background: var(--color-surface-hover);
    font-weight: 600;
  }

  .sidebar-status {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 2px;
    width: 1.25rem;
  }

  .check { color: var(--color-easy); font-size: 0.85rem; font-weight: bold; }
  .dot {
    display: inline-block;
    width: 5px; height: 5px;
    border-radius: 50%;
    background: var(--color-border);
  }
  .review-dot {
    display: inline-block;
    width: 5px; height: 5px;
    border-radius: 50%;
    background: var(--color-medium);
  }

  .sidebar-lesson-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* ── Main Content ────────────────────────────────────────── */
  .content {
    max-width: 720px;
    margin: 0 auto;
    padding: 2rem 2rem 4rem;
    width: 100%;
    box-sizing: border-box;
  }

  .error-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 1rem;
    margin-bottom: 1rem;
    border-radius: var(--border-radius-sm);
    background: color-mix(in srgb, var(--color-incorrect) 15%, transparent);
    color: var(--color-incorrect);
    font-size: 0.875rem;
  }
  .dismiss {
    background: none; border: none; color: inherit;
    cursor: pointer; padding: 0.25rem; font-size: 1rem;
  }

  .lesson-header {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 1rem;
  }
  .lesson-header h1 {
    font-size: 1.3rem;
    margin: 0;
  }

  .mode-indicator {
    font-size: 0.7rem;
    padding: 0.1rem 0.4rem;
    border-radius: 4px;
    background: var(--color-third-bg);
    color: var(--color-text-secondary);
    text-transform: capitalize;
  }

  .badge {
    font-size: 0.7rem;
    padding: 0.1rem 0.4rem;
    border-radius: 4px;
    text-transform: capitalize;
    flex-shrink: 0;
  }
  .badge.easy { background: var(--color-easy); color: #000; }
  .badge.medium { background: var(--color-medium); color: #000; }
  .badge.hard { background: var(--color-hard); color: #fff; }

  /* ── Mode Switcher ───────────────────────────────────────── */
  .mode-switcher {
    display: flex;
    gap: 0.25rem;
    margin-bottom: 1rem;
  }
  .mode-btn {
    padding: 0.25rem 0.6rem;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background: none;
    color: var(--color-text-secondary);
    cursor: pointer;
    font: inherit;
    font-size: 0.75rem;
    text-transform: capitalize;
  }
  .mode-btn.active {
    border-color: var(--color-primary);
    color: var(--color-text);
    font-weight: 600;
  }
  .mode-btn:disabled { opacity: 0.5; cursor: default; }

  /* ── Stepper ─────────────────────────────────────────────── */
  .stepper {
    display: flex;
    gap: 0.25rem;
    margin-bottom: 1.5rem;
    overflow-x: auto;
    padding-bottom: 0.25rem;
  }

  .step {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.35rem 0.6rem;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background: none;
    color: var(--color-text-secondary);
    cursor: pointer;
    font: inherit;
    font-size: 0.75rem;
    white-space: nowrap;
    transition: all 0.1s;
  }
  .step:hover:not(:disabled) { background: var(--color-surface-hover); }
  .step.active {
    border-color: var(--color-primary);
    color: var(--color-text);
    font-weight: 600;
  }
  .step:disabled { opacity: 0.5; cursor: default; }

  .step-number {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 1.2rem; height: 1.2rem;
    border-radius: 50%;
    border: 1px solid currentColor;
    font-size: 0.65rem;
    font-weight: 600;
  }

  .step-title {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* ── Section Content ─────────────────────────────────────── */
  .section-content {
    min-height: 200px;
  }

  /* ── Section Nav ─────────────────────────────────────────── */
  .section-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 2rem;
    padding-top: 1rem;
    border-top: 1px solid var(--color-border);
  }

  .nav-btn {
    padding: 0.5rem 1rem;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background: none;
    color: var(--color-text);
    cursor: pointer;
    font: inherit;
    font-size: 0.875rem;
  }
  .nav-btn:hover:not(:disabled) { background: var(--color-surface-hover); }
  .nav-btn:disabled { opacity: 0.4; cursor: default; }
  .nav-btn.complete-btn {
    background: var(--color-primary);
    color: var(--color-primary-text);
    border-color: var(--color-primary);
  }

  .section-indicator {
    font-size: 0.8rem;
    color: var(--color-text-secondary);
  }

  .remaining {
    font-size: 0.8rem;
    color: var(--color-text-secondary);
  }

  /* ── Session Controls ────────────────────────────────────── */
  .session-controls {
    margin-top: 1.5rem;
    text-align: center;
  }

  .btn-text {
    background: none; border: none;
    color: var(--color-text-secondary);
    cursor: pointer; font: inherit;
    font-size: 0.8rem;
    text-decoration: underline;
  }
  .btn-text:disabled { opacity: 0.5; cursor: default; }

  .abandon-confirm {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    font-size: 0.85rem;
    flex-wrap: wrap;
  }

  .btn-danger {
    padding: 0.35rem 0.75rem;
    border: none;
    border-radius: var(--border-radius-sm);
    background: var(--color-hard);
    color: #fff;
    cursor: pointer;
    font: inherit;
    font-size: 0.8rem;
  }
  .btn-danger:disabled { opacity: 0.5; cursor: default; }

  .btn-cancel {
    padding: 0.35rem 0.75rem;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background: none;
    color: var(--color-text);
    cursor: pointer;
    font: inherit;
    font-size: 0.8rem;
  }

  /* ── Lesson Overview ─────────────────────────────────────── */
  .lesson-overview h1 {
    font-size: 1.5rem;
    margin: 0 0 0.75rem;
  }

  .overview-meta {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
  }

  .meta-text {
    font-size: 0.85rem;
    color: var(--color-text-secondary);
  }

  .content-unavailable {
    padding: 0.75rem 1rem;
    border-radius: var(--border-radius-sm);
    background: color-mix(in srgb, var(--color-medium) 15%, transparent);
    margin-bottom: 1.5rem;
    font-size: 0.9rem;
  }
  .content-unavailable p { margin: 0; }

  .previous-result {
    padding: 0.75rem 1rem;
    border-radius: var(--border-radius-sm);
    background: var(--color-third-bg);
    margin-bottom: 1.5rem;
    font-size: 0.9rem;
  }
  .previous-result p { margin: 0.25rem 0; }

  .section-list {
    margin-bottom: 1.5rem;
  }
  .section-list h3 {
    font-size: 0.9rem;
    margin-bottom: 0.5rem;
  }
  .section-list ol {
    padding-left: 1.5rem;
    font-size: 0.9rem;
    color: var(--color-text-secondary);
  }
  .section-list li {
    margin-bottom: 0.25rem;
  }

  .related-problems {
    margin-bottom: 1.5rem;
  }
  .related-problems h3 {
    font-size: 0.9rem;
    margin-bottom: 0.5rem;
  }
  .related-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .related-link {
    font-size: 0.8rem;
    padding: 0.2rem 0.5rem;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    color: var(--color-text);
    text-decoration: none;
  }
  .related-link:hover {
    background: var(--color-surface-hover);
    color: var(--color-primary);
  }
  .related-link.suggested {
    border-style: dashed;
    color: var(--color-text-secondary);
  }
  .suggested-label {
    font-size: 0.7rem;
    color: var(--color-text-secondary);
    margin: 0.5rem 0 0.25rem;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  .start-actions {
    display: flex;
    gap: 0.75rem;
    flex-wrap: wrap;
  }

  .btn-primary {
    padding: 0.6rem 1.5rem;
    border: none;
    border-radius: var(--border-radius-sm);
    background: var(--color-primary);
    color: var(--color-primary-text);
    cursor: pointer;
    font: inherit;
    font-size: 0.9rem;
  }
  .btn-primary:hover:not(:disabled) { opacity: 0.9; }
  .btn-primary:disabled { opacity: 0.5; cursor: default; }
  .btn-primary.review { background: var(--color-medium); }

  .btn-secondary {
    padding: 0.6rem 1.5rem;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background: none;
    color: var(--color-text);
    cursor: pointer;
    font: inherit;
    font-size: 0.9rem;
  }
  .btn-secondary:hover:not(:disabled) { background: var(--color-surface-hover); }
  .btn-secondary:disabled { opacity: 0.5; cursor: default; }

  .next-review {
    margin-top: 1rem;
    font-size: 0.85rem;
    color: var(--color-text-secondary);
  }

  /* ── Responsive ──────────────────────────────────────────── */
  @media (max-width: 768px) {
    .lesson-page {
      grid-template-columns: 1fr;
    }
    .sidebar {
      border-right: none;
      border-bottom: 1px solid var(--color-border);
      position: static;
      max-height: none;
      padding: 1rem;
    }
    .content {
      padding: 1.5rem 1rem 3rem;
    }
    .stepper {
      flex-wrap: nowrap;
    }
  }
</style>
