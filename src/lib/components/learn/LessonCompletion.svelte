<script lang="ts">
  export let accuracy: number | null = null
  export let confidence: number | null = null
  export let questionsCorrect: number | null = null
  export let questionsTotal: number | null = null
  export let mode: string = 'initial'
  export let reviewSchedule: { nextReview: string | null; intervalDays: number } | null = null
  export let completed: boolean = false
  export let onSubmitConfidence: (confidence: number) => void = () => {}
  export let submitting: boolean = false
  export let pathId: string = ''

  let selectedConfidence = 3
  let submitted = false

  $: isLocked = completed && confidence != null
  $: displayAccuracy = accuracy != null ? Math.round(accuracy * 100) : null

  function submit() {
    if (isLocked || submitting) return
    submitted = true
    onSubmitConfidence(selectedConfidence)
  }

  function modeLabel(m: string): string {
    if (m === 'review') return 'Review'
    if (m === 'voluntary') return 'Practice'
    return 'Lesson'
  }

  const confidenceLabels = ['', 'Not confident', 'Slightly confident', 'Somewhat confident', 'Confident', 'Very confident']
</script>

<div class="completion">
  <h2>{modeLabel(mode)} Complete</h2>

  {#if displayAccuracy != null}
    <div class="accuracy-display">
      <span class="accuracy-value" class:good={displayAccuracy >= 70} class:poor={displayAccuracy < 50}>
        {displayAccuracy}%
      </span>
      <span class="accuracy-label">First-attempt accuracy</span>
    </div>
  {/if}

  {#if questionsCorrect != null && questionsTotal != null}
    <p class="question-count">{questionsCorrect} of {questionsTotal} correct</p>
  {/if}

  {#if !isLocked}
    <div class="confidence-input">
      <label for="confidence-slider">How confident do you feel?</label>
      <div class="slider-row">
        <input
          id="confidence-slider"
          type="range"
          min="1"
          max="5"
          bind:value={selectedConfidence}
          disabled={submitting}
        />
        <span class="confidence-label">{selectedConfidence} — {confidenceLabels[selectedConfidence]}</span>
      </div>
      <button
        class="btn-primary"
        on:click={submit}
        disabled={submitting || submitted}
      >
        {#if submitting}Saving...{:else}Submit{/if}
      </button>
    </div>
  {:else}
    <div class="confidence-locked">
      <span class="confidence-result">Confidence: {confidence}/5 — {confidenceLabels[confidence ?? 3]}</span>
    </div>
  {/if}

  {#if mode === 'voluntary'}
    <p class="mode-note">Practice sessions do not affect your review schedule or progress.</p>
  {/if}

  {#if mode !== 'voluntary' && reviewSchedule?.nextReview}
    <p class="review-info">
      Next review: {reviewSchedule.nextReview}
      {#if reviewSchedule.intervalDays > 0}
        (in {reviewSchedule.intervalDays} day{reviewSchedule.intervalDays !== 1 ? 's' : ''})
      {/if}
    </p>
  {/if}

  <div class="actions">
    <a href="/learn/{pathId}" class="btn-secondary">Back to Path</a>
  </div>
</div>

<style>
  .completion {
    text-align: center;
    padding: 2rem 1rem;
  }

  h2 {
    margin-bottom: 1.5rem;
    font-size: 1.5rem;
  }

  .accuracy-display {
    margin-bottom: 0.5rem;
  }

  .accuracy-value {
    display: block;
    font-size: 3rem;
    font-weight: 700;
    line-height: 1;
    margin-bottom: 0.25rem;
    color: var(--color-text);
  }
  .accuracy-value.good { color: var(--color-correct); }
  .accuracy-value.poor { color: var(--color-incorrect); }

  .accuracy-label {
    font-size: 0.85rem;
    color: var(--color-text-secondary);
  }

  .question-count {
    color: var(--color-text-secondary);
    margin-bottom: 1.5rem;
  }

  .confidence-input {
    margin: 1.5rem auto;
    max-width: 320px;
  }

  .confidence-input label {
    display: block;
    margin-bottom: 0.5rem;
    font-size: 0.9rem;
  }

  .slider-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 1rem;
  }

  .slider-row input[type="range"] {
    flex: 1;
    accent-color: var(--color-primary);
  }

  .confidence-label {
    font-size: 0.8rem;
    color: var(--color-text-secondary);
    white-space: nowrap;
  }

  .btn-primary {
    padding: 0.5rem 1.5rem;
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

  .confidence-locked {
    margin: 1rem 0;
  }

  .confidence-result {
    font-size: 0.9rem;
    color: var(--color-text-secondary);
  }

  .mode-note {
    font-size: 0.85rem;
    color: var(--color-text-secondary);
    font-style: italic;
    margin-top: 1rem;
  }

  .review-info {
    font-size: 0.85rem;
    color: var(--color-text-secondary);
    margin-top: 0.5rem;
  }

  .actions {
    margin-top: 2rem;
  }

  .btn-secondary {
    display: inline-block;
    padding: 0.5rem 1.5rem;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background: none;
    color: var(--color-text);
    text-decoration: none;
    font-size: 0.9rem;
  }
  .btn-secondary:hover {
    background: var(--color-surface-hover);
  }
</style>
