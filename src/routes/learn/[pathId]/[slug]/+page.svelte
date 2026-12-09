<script lang="ts">
  import { browser } from '$app/environment'
  import { goto, invalidateAll } from '$app/navigation'
  import { onMount, tick } from 'svelte'
  import { renderMarkdown, sanitiseHtml, highlightCodeBlocks, wrapCodeBlocksWithCopy } from '$lib/utils/markdown'
  import McqQuestion from '$lib/components/learn/McqQuestion.svelte'
  import ActiveRecallPrompt from '$lib/components/learn/ActiveRecallPrompt.svelte'
  import LessonCompletion from '$lib/components/learn/LessonCompletion.svelte'

  export let data

  // ── Session State ──────────────────────────────────────────────
  // Session is either from server loader (read-only restore) or from client fetch
  let session: typeof data.activeSession = data.activeSession
  let currentSectionIndex = 0
  let loading = false
  let errorMsg = ''
  let pendingAnswer = false
  let pendingNav = false
  let showCompletion = false
  let completionResult: { accuracy?: number; confidence?: number } | null = null
  let pendingComplete = false
  let showAbandonConfirm = false

  $: sections = session?.sections ?? []
  $: currentSection = sections[currentSectionIndex] ?? null
  $: answeredCount = session?.answeredQuestionIds?.length ?? 0
  $: totalGraded = sections.reduce((n: number, s: any) => n + (s.questions?.length ?? 0), 0)
  $: allAnswered = answeredCount >= totalGraded && totalGraded > 0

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

  // ── Session Lifecycle ──────────────────────────────────────────
  async function startSession(mode: string) {
    if (loading) return
    loading = true
    errorMsg = ''
    try {
      const res = await fetch('/api/learn/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: data.slug, mode }),
      })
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
      errorMsg = 'Network error — please try again'
    } finally {
      loading = false
    }
  }

  async function navigateToSection(index: number) {
    if (pendingNav || !session || index === currentSectionIndex) return
    const targetSection = sections[index]
    if (!targetSection) return
    pendingNav = true
    try {
      const res = await fetch(`/api/learn/sessions/${session.sessionId}/navigate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sectionId: targetSection.id }),
      })
      if (res.ok) {
        currentSectionIndex = index
      } else {
        const result = await res.json()
        errorMsg = result.error ?? 'Navigation failed'
      }
    } catch {
      errorMsg = 'Network error'
    } finally {
      pendingNav = false
    }
  }

  async function submitAnswer(questionId: string, selected: number) {
    if (pendingAnswer || !session) return
    pendingAnswer = true
    errorMsg = ''
    try {
      const res = await fetch(`/api/learn/sessions/${session.sessionId}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, selected }),
      })
      const result = await res.json()
      if (result.status === 'recorded' || result.status === 'idempotent') {
        // Immutable update to trigger Svelte reactivity for child components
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
        // Re-fetch session to reconcile
        await refetchSession()
        errorMsg = 'A different answer was already recorded. Session refreshed.'
      } else {
        errorMsg = result.error ?? `Answer failed: ${result.status}`
      }
    } catch {
      errorMsg = 'Network error — answer not saved'
    } finally {
      pendingAnswer = false
    }
  }

  async function completeSession(confidence: number) {
    if (pendingComplete || !session) return
    pendingComplete = true
    errorMsg = ''
    try {
      const res = await fetch(`/api/learn/sessions/${session.sessionId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confidence }),
      })
      const result = await res.json()
      if (result.status === 'completed' || result.status === 'already_completed') {
        completionResult = {
          accuracy: result.accuracy,
          confidence: result.confidence,
        }
        showCompletion = true
        // Refresh server data to get updated review schedule
        await invalidateAll()
      } else if (result.status === 'incomplete') {
        errorMsg = 'Some questions remain unanswered'
      } else {
        errorMsg = result.error ?? `Completion failed: ${result.status}`
      }
    } catch {
      errorMsg = 'Network error — please retry'
    } finally {
      pendingComplete = false
    }
  }

  async function abandonSession() {
    if (!session || session.completed) return
    try {
      const res = await fetch(`/api/learn/sessions/${session.sessionId}`, {
        method: 'DELETE',
      })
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
      errorMsg = 'Network error'
    }
  }

  async function refetchSession() {
    if (!session) return
    try {
      const res = await fetch(`/api/learn/sessions/${session.sessionId}`)
      if (res.ok) {
        session = await res.json()
      }
    } catch { /* keep existing state */ }
  }
</script>

<svelte:head>
  <title>{data.lessonMeta.title} — DevPrep</title>
</svelte:head>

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
                    <span class="check">✓</span>
                  {:else if lesson.reviewDue}
                    <span class="review-dot" title="Review due"></span>
                  {:else}
                    <span class="dot"></span>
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
        pathId={data.pathId}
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
      </div>

      <!-- Section Stepper -->
      <div class="stepper" role="tablist" aria-label="Lesson sections">
        {#each sections as sec, i}
          <button
            class="step"
            class:active={i === currentSectionIndex}
            class:visited={i < currentSectionIndex}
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

        <!-- Navigation -->
        <div class="section-nav">
          <button
            class="nav-btn"
            on:click={() => navigateToSection(currentSectionIndex - 1)}
            disabled={currentSectionIndex === 0 || pendingNav}
          >← Previous</button>

          <span class="section-indicator">
            {currentSectionIndex + 1} / {sections.length}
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
              <button class="btn-danger" on:click={abandonSession}>Confirm Abandon</button>
              <button class="btn-cancel" on:click={() => showAbandonConfirm = false}>Cancel</button>
            </div>
          {:else}
            <button class="btn-text" on:click={() => showAbandonConfirm = true}>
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
          <span class="badge {data.lessonMeta.difficulty === 'beginner' ? 'easy' : data.lessonMeta.difficulty === 'intermediate' ? 'medium' : 'hard'}">
            {data.lessonMeta.difficulty}
          </span>
          <span class="meta-text">{data.lessonMeta.topic}</span>
          <span class="meta-text">{data.lessonMeta.sectionCount} section{data.lessonMeta.sectionCount !== 1 ? 's' : ''}</span>
        </div>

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
    width: 1rem;
    text-align: center;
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
  .step.visited {
    color: var(--color-easy);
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
