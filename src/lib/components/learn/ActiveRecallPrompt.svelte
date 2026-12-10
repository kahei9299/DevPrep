<script lang="ts">
  import { renderMarkdown, sanitiseHtml } from '$lib/utils/markdown'

  export let recall: { id: string; prompt: string; referenceAnswer: string }

  let revealed = false

  $: promptHtml = sanitiseHtml(renderMarkdown(recall.prompt))
  $: answerHtml = sanitiseHtml(renderMarkdown(recall.referenceAnswer))
</script>

<div class="active-recall">
  <div class="recall-header">
    <span class="recall-badge">Active Recall</span>
  </div>
  <div class="recall-prompt markdown-body">{@html promptHtml}</div>
  {#if !revealed}
    <button class="reveal-btn" on:click={() => revealed = true}>
      Reveal Reference Answer
    </button>
  {:else}
    <div class="reference-answer">
      <div class="answer-label">Reference Answer</div>
      <div class="markdown-body">{@html answerHtml}</div>
    </div>
  {/if}
</div>

<style>
  .active-recall {
    border: 1px dashed var(--color-border);
    border-radius: var(--border-radius-sm);
    padding: 1.25rem;
    margin: 1rem 0;
  }

  .recall-header {
    margin-bottom: 0.75rem;
  }

  .recall-badge {
    font-size: 0.7rem;
    padding: 0.15rem 0.5rem;
    border-radius: 4px;
    background: var(--color-second-bg);
    color: var(--color-text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  .recall-prompt {
    margin-bottom: 1rem;
  }

  .reveal-btn {
    padding: 0.5rem 1rem;
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background: none;
    color: var(--color-text);
    cursor: pointer;
    font: inherit;
    font-size: 0.875rem;
  }
  .reveal-btn:hover {
    background: var(--color-surface-hover);
  }

  .reference-answer {
    padding: 0.75rem 1rem;
    border-radius: var(--border-radius-sm);
    background: var(--color-third-bg);
  }

  .answer-label {
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    color: var(--color-text-secondary);
    margin-bottom: 0.5rem;
  }
</style>
