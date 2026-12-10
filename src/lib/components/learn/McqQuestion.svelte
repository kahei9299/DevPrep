<script lang="ts">
  import { renderMarkdown, sanitiseHtml } from '$lib/utils/markdown'

  export let question: {
    id: string; type: string; stem: string; options: string[]
    answered?: boolean; selected?: number; correct?: boolean
    correctIndex?: number; explanation?: string
  }
  export let onAnswer: (questionId: string, selected: number) => void = () => {}
  export let disabled: boolean = false

  $: stemHtml = sanitiseHtml(renderMarkdown(question.stem))
  $: optionHtmls = question.options.map(o => sanitiseHtml(renderMarkdown(o)))
  $: explanationHtml = question.explanation ? sanitiseHtml(renderMarkdown(question.explanation)) : ''

  function select(index: number) {
    if (question.answered || disabled) return
    onAnswer(question.id, index)
  }

  function optionClass(index: number): string {
    if (!question.answered) return ''
    if (index === question.correctIndex) return 'correct'
    if (index === question.selected && !question.correct) return 'incorrect'
    return ''
  }

  function typeLabel(type: string): string {
    const labels: Record<string, string> = {
      'mcq': 'Multiple Choice',
      'code-output': 'Code Output',
      'debug': 'Debug',
      'ub': 'Undefined Behaviour',
      'perf': 'Performance',
      'scenario': 'Scenario',
    }
    return labels[type] ?? type
  }
</script>

<div class="mcq-question" class:answered={question.answered}>
  <div class="question-header">
    <span class="type-badge">{typeLabel(question.type)}</span>
  </div>
  <div class="stem markdown-body">{@html stemHtml}</div>
  <div class="options" role="radiogroup" aria-label="Answer options">
    {#each question.options as _, i}
      <button
        class="option {optionClass(i)}"
        class:selected={question.selected === i}
        on:click={() => select(i)}
        disabled={question.answered || disabled}
        role="radio"
        aria-checked={question.selected === i}
      >
        <span class="option-letter">{String.fromCharCode(65 + i)}</span>
        <span class="option-text markdown-body">{@html optionHtmls[i]}</span>
        {#if question.answered && i === question.correctIndex}
          <span class="result-icon" aria-label="Correct answer">✓</span>
        {/if}
        {#if question.answered && i === question.selected && !question.correct}
          <span class="result-icon wrong" aria-label="Your answer (incorrect)">✗</span>
        {/if}
      </button>
    {/each}
  </div>
  {#if question.answered && explanationHtml}
    <div class="explanation">
      <strong>Explanation:</strong>
      <div class="markdown-body">{@html explanationHtml}</div>
    </div>
  {/if}
</div>

<style>
  .mcq-question {
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    padding: 1.25rem;
    margin: 1rem 0;
    background: var(--color-surface);
  }

  .question-header {
    margin-bottom: 0.75rem;
  }

  .type-badge {
    font-size: 0.7rem;
    padding: 0.15rem 0.5rem;
    border-radius: 4px;
    background: var(--color-third-bg);
    color: var(--color-text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  .stem {
    margin-bottom: 1rem;
  }

  .options {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .option {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background: none;
    color: var(--color-text);
    cursor: pointer;
    text-align: left;
    font: inherit;
    font-size: 0.9rem;
    transition: border-color 0.1s, background 0.1s;
  }
  .option:hover:not(:disabled) {
    background: var(--color-surface-hover);
    border-color: var(--color-text-secondary);
  }
  .option:disabled {
    cursor: default;
  }
  .option.selected:not(.correct):not(.incorrect) {
    border-color: var(--color-primary);
    background: var(--color-surface-hover);
  }
  .option.correct {
    border-color: var(--color-correct);
    background: color-mix(in srgb, var(--color-correct) 10%, transparent);
  }
  .option.incorrect {
    border-color: var(--color-incorrect);
    background: color-mix(in srgb, var(--color-incorrect) 10%, transparent);
  }

  .option-letter {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 1.5rem;
    height: 1.5rem;
    border-radius: 50%;
    border: 1px solid var(--color-border);
    font-size: 0.75rem;
    font-weight: 600;
    flex-shrink: 0;
  }

  .option-text {
    flex: 1;
    min-width: 0;
  }

  .result-icon {
    font-weight: bold;
    color: var(--color-correct);
    flex-shrink: 0;
  }
  .result-icon.wrong {
    color: var(--color-incorrect);
  }

  .explanation {
    margin-top: 1rem;
    padding: 0.75rem 1rem;
    border-radius: var(--border-radius-sm);
    background: var(--color-third-bg);
    font-size: 0.9rem;
  }

  .stem :global(pre) {
    font-size: 0.85rem;
  }

  .option-text :global(p) {
    margin: 0;
  }
  .option-text :global(pre) {
    margin: 0.25rem 0;
    font-size: 0.85rem;
  }
</style>
