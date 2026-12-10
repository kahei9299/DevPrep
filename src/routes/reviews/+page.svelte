<script lang="ts">
  import { browser } from '$app/environment'
  import { goto, invalidateAll } from '$app/navigation'
  import { getDifficultyClass } from '$lib/utils/util'

  export let data

  type Review = {
    slug: string
    title?: string
    difficulty?: string
    pathId?: string | null
    next_review: string | null
    interval_days: number
    ease_factor: number
    repetitions: number
    reviewType: 'problem' | 'lesson'
    available?: boolean
  }

  let ratingSlug: string | null = null
  let ratingBusy = false
  let ratingError = ''
  let ratedSlugs = new Set<string>()

  const RATINGS = [
    { value: 1, label: 'Again', desc: 'Could not solve', color: 'var(--color-hard)' },
    { value: 2, label: 'Hard', desc: 'Substantial effort', color: 'var(--color-medium)' },
    { value: 3, label: 'Good', desc: 'Solved with thought', color: 'var(--color-primary)' },
    { value: 4, label: 'Easy', desc: 'Solved confidently', color: 'var(--color-easy)' }
  ] as const

  const FILTERS = [
    { value: 'all', label: 'All' },
    { value: 'problem', label: 'Coding' },
    { value: 'lesson', label: 'Lessons' },
  ]

  function setFilter(value: string) {
    goto(`/reviews${value !== 'all' ? `?type=${value}` : ''}`, { replaceState: true, invalidateAll: true })
  }

  async function rateReview(slug: string, rating: number) {
    if (ratingBusy) return
    ratingBusy = true
    ratingError = ''
    const review = data.due.find((r: any) => r.slug === slug)
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, rating, ifUpdatedAt: review?.updated_at })
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        ratingError = body.error || `Rating failed (${res.status})`
        return
      }
      ratedSlugs.add(slug)
      ratedSlugs = ratedSlugs
      ratingSlug = null
      await invalidateAll()
    } catch (e) {
      ratingError = 'Network error — rating not saved'
    } finally {
      ratingBusy = false
    }
  }

  function formatDate(d: string | null): string {
    if (!d) return '—'
    return new Date(d + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  }

  function daysUntil(d: string): string {
    const diff = Math.ceil((new Date(d + 'T00:00:00').getTime() - Date.now()) / 86400000)
    if (diff <= 0) return 'Today'
    if (diff === 1) return 'Tomorrow'
    return `In ${diff} days`
  }

  function reviewHref(review: Review): string {
    if (review.reviewType === 'lesson' && review.pathId) {
      return `/learn/${review.pathId}/${review.slug}`
    }
    return `/problems/${review.slug}`
  }

  $: totalDue = data.counts.problemDue + data.counts.lessonDue
</script>

<svelte:head>
  <title>Reviews — DevPrep</title>
</svelte:head>

<div class="reviews-page">
  <div class="reviews-header">
    <a href="/" class="back-link">← Back</a>
    <h1>Spaced Repetition Reviews</h1>
    <p class="subtitle">{data.totalScheduled} scheduled · {totalDue} due now</p>
  </div>

  <!-- Filter tabs -->
  <div class="filter-tabs" role="tablist">
    {#each FILTERS as f}
      <button
        class="filter-tab"
        class:active={data.typeFilter === f.value}
        on:click={() => setFilter(f.value)}
        role="tab"
        aria-selected={data.typeFilter === f.value}
      >
        {f.label}
        {#if f.value === 'problem' && data.counts.problemDue > 0}
          <span class="tab-count">{data.counts.problemDue}</span>
        {/if}
        {#if f.value === 'lesson' && data.counts.lessonDue > 0}
          <span class="tab-count">{data.counts.lessonDue}</span>
        {/if}
      </button>
    {/each}
  </div>

  {#if data.due.length > 0}
    <section class="review-section">
      <h2>Due for Review ({data.due.length})</h2>
      <div class="review-list">
        {#each data.due as review (review.reviewType + ':' + review.slug)}
          <div class="review-card">
            <div class="review-main">
              <a href={reviewHref(review)} class="review-title">
                {review.title ?? review.slug}
              </a>
              <span class="type-pill {review.reviewType}">{review.reviewType === 'lesson' ? 'Lesson' : 'Problem'}</span>
              {#if review.difficulty}
                <span class="badge {getDifficultyClass(review.difficulty)}">{review.difficulty}</span>
              {/if}
              <span class="review-meta">
                Rep #{review.repetitions} · Interval: {review.interval_days}d
              </span>
            </div>
            <div class="review-actions">
              {#if review.available === false}
                <span class="unavailable-label">Unavailable</span>
              {:else if review.reviewType === 'lesson'}
                <a href="{reviewHref(review)}" class="action-btn">Start Review</a>
              {:else if ratedSlugs.has(review.slug)}
                <span class="rated-label">Rated</span>
              {:else if ratingSlug === review.slug}
                <div class="rating-buttons">
                  {#each RATINGS as r}
                    <button
                      class="rating-btn"
                      style="--rating-color: {r.color}"
                      disabled={ratingBusy}
                      on:click={() => rateReview(review.slug, r.value)}
                      title={r.desc}
                    >{r.label}</button>
                  {/each}
                  <button class="rating-cancel" on:click={() => { ratingSlug = null; ratingError = '' }}>✕</button>
                </div>
                {#if ratingError}
                  <span class="rating-error">{ratingError}</span>
                {/if}
              {:else}
                <a href="/problems/{review.slug}" class="action-btn">Open</a>
                <button class="action-btn rate" on:click={() => { ratingSlug = review.slug; ratingError = '' }}>Rate</button>
              {/if}
            </div>
          </div>
        {/each}
      </div>
    </section>
  {:else}
    <div class="empty-state">
      <p>No reviews due right now.</p>
      <p class="hint">Solve coding problems and complete lessons — they'll be automatically scheduled for review.</p>
    </div>
  {/if}

  {#if data.upcoming.length > 0}
    <section class="review-section">
      <h2>Upcoming</h2>
      <div class="review-list">
        {#each data.upcoming as review (review.reviewType + ':' + review.slug)}
          <div class="review-card upcoming">
            <div class="review-main">
              <a href={reviewHref(review)} class="review-title">
                {review.title ?? review.slug}
              </a>
              <span class="type-pill {review.reviewType}">{review.reviewType === 'lesson' ? 'Lesson' : 'Problem'}</span>
              {#if review.difficulty}
                <span class="badge {getDifficultyClass(review.difficulty)}">{review.difficulty}</span>
              {/if}
              <span class="review-meta">
                {daysUntil(review.next_review ?? '')} · Interval: {review.interval_days}d
              </span>
            </div>
            <span class="review-date">{formatDate(review.next_review)}</span>
          </div>
        {/each}
      </div>
    </section>
  {/if}
</div>

<style>
  .reviews-page {
    max-width: 720px;
    margin: 0 auto;
    padding: 2rem 1.5rem;
    color: var(--color-text);
  }
  .reviews-header { margin-bottom: 1rem; }
  .back-link {
    font-size: 0.85rem;
    color: var(--color-text-secondary);
    text-decoration: none;
  }
  .back-link:hover { color: var(--color-text); }
  h1 { margin: 0.5rem 0 0.25rem; font-size: 1.75rem; }
  .subtitle { margin: 0; font-size: 0.85rem; color: var(--color-text-secondary); }
  h2 { font-size: 1rem; margin: 0 0 0.75rem; color: var(--color-text); }

  /* Filter tabs */
  .filter-tabs {
    display: flex;
    gap: 0.25rem;
    margin-bottom: 1.5rem;
    border-bottom: 1px solid var(--color-border);
    padding-bottom: 0.5rem;
  }
  .filter-tab {
    padding: 0.35rem 0.75rem;
    border: none;
    border-radius: var(--border-radius-sm);
    background: none;
    color: var(--color-text-secondary);
    cursor: pointer;
    font: inherit;
    font-size: 0.8rem;
  }
  .filter-tab:hover { background: var(--color-surface-hover); }
  .filter-tab.active {
    background: var(--color-surface);
    color: var(--color-text);
    font-weight: 600;
  }
  .tab-count {
    font-size: 0.65rem;
    padding: 0.05rem 0.3rem;
    border-radius: 3px;
    background: var(--color-medium);
    color: #000;
    margin-left: 0.25rem;
  }

  .review-section { margin-bottom: 2rem; }
  .review-list { display: flex; flex-direction: column; gap: 0.5rem; }
  .review-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background: var(--color-surface);
    flex-wrap: wrap;
  }
  .review-card.upcoming { opacity: 0.7; }
  .review-main { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
  .review-title {
    font-weight: 600;
    font-size: 0.9rem;
    color: var(--color-text);
    text-decoration: none;
  }
  .review-title:hover { color: var(--color-primary); }
  .review-meta { font-size: 0.75rem; color: var(--color-text-secondary); }
  .review-date { font-size: 0.8rem; color: var(--color-text-secondary); white-space: nowrap; }

  .type-pill {
    font-size: 0.6rem;
    padding: 0.1rem 0.35rem;
    border-radius: 3px;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    background: var(--color-third-bg);
    color: var(--color-text-secondary);
  }
  .type-pill.lesson { background: var(--color-second-bg); }

  .badge {
    display: inline-block;
    padding: 0.1rem 0.4rem;
    font-size: 0.7rem;
    border-radius: 3px;
    font-weight: 600;
    text-transform: capitalize;
  }
  .badge.easy { background: rgba(34, 197, 94, 0.15); color: var(--color-easy); }
  .badge.medium { background: rgba(255, 193, 7, 0.15); color: var(--color-medium); }
  .badge.hard { background: rgba(220, 53, 69, 0.15); color: var(--color-hard); }
  .review-actions { display: flex; gap: 0.35rem; align-items: center; }
  .action-btn {
    padding: 0.3rem 0.6rem;
    font-size: 0.75rem;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    background: transparent;
    color: var(--color-text);
    cursor: pointer;
    text-decoration: none;
  }
  .action-btn:hover { background: var(--color-surface-hover); }
  .action-btn.rate {
    border-color: var(--color-primary);
    color: var(--color-primary);
  }
  .rating-buttons { display: flex; gap: 0.25rem; align-items: center; }
  .rating-btn {
    padding: 0.25rem 0.5rem;
    font-size: 0.7rem;
    font-weight: 600;
    border: 1px solid var(--rating-color);
    border-radius: 4px;
    background: transparent;
    color: var(--rating-color);
    cursor: pointer;
  }
  .rating-btn:hover { background: var(--rating-color); color: #fff; }
  .rating-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .rating-cancel {
    padding: 0.2rem 0.4rem;
    font-size: 0.7rem;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    background: transparent;
    color: var(--color-text-secondary);
    cursor: pointer;
  }
  .rated-label, .unavailable-label {
    font-size: 0.75rem;
    color: var(--color-text-secondary);
    font-style: italic;
  }
  .rating-error {
    font-size: 0.7rem;
    color: var(--color-hard);
    display: block;
    margin-top: 0.25rem;
  }
  .empty-state {
    text-align: center;
    padding: 3rem 1rem;
    color: var(--color-text-secondary);
  }
  .empty-state p { margin: 0.25rem 0; }
  .hint { font-size: 0.85rem; }
</style>
