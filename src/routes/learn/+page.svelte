<script lang="ts">
  export let data

  let expandedPaths: Record<string, boolean> = {}

  function togglePath(id: string) {
    expandedPaths[id] = !expandedPaths[id]
    expandedPaths = expandedPaths
  }

  function difficultyClass(d: string) {
    if (d === 'beginner') return 'easy'
    if (d === 'intermediate') return 'medium'
    return 'hard'
  }
</script>

<svelte:head>
  <title>Learn — DevPrep</title>
</svelte:head>

<div class="learn-page">
  <a href="/" class="back-link">← Back</a>
  <h1>Learning Paths</h1>

  {#if data.paths.length === 0}
    <p class="empty-state">No learning paths available yet.</p>
  {:else}
    <div class="path-list">
      {#each data.paths as path}
        <div class="path-card">
          <button class="path-header" on:click={() => togglePath(path.id)}>
            <div class="path-info">
              <h2>{path.title}</h2>
              <p class="path-description">{path.description}</p>
              <div class="path-meta">
                <span class="meta-item">{path.totalLessons} lesson{path.totalLessons !== 1 ? 's' : ''}</span>
                {#if path.completedLessons > 0}
                  <span class="meta-item completed-count">
                    {path.completedLessons}/{path.totalLessons} completed
                  </span>
                {/if}
                {#if path.dueCount > 0}
                  <span class="meta-item review-due">{path.dueCount} due for review</span>
                {/if}
              </div>
            </div>
            <span class="expand-icon" class:expanded={expandedPaths[path.id]}>▸</span>
          </button>

          {#if expandedPaths[path.id]}
            <div class="topics">
              {#each path.topics as topic}
                {#if topic.lessons.length > 0}
                  <div class="topic-group">
                    <h3 class="topic-name">{topic.name}</h3>
                    <div class="lesson-list">
                      {#each topic.lessons as lesson}
                        <a
                          href="/learn/{path.id}/{lesson.slug}"
                          class="lesson-row"
                        >
                          <span class="lesson-status">
                            {#if lesson.completed}
                              <span class="check" title="Completed">✓</span>
                            {:else}
                              <span class="dot"></span>
                            {/if}
                          </span>
                          <span class="lesson-title">{lesson.title}</span>
                          <span class="badge {difficultyClass(lesson.difficulty)}">{lesson.difficulty}</span>
                          {#if lesson.reviewDue}
                            <span class="review-badge" title="Review due">Review</span>
                          {/if}
                          {#if lesson.completed && lesson.accuracy != null}
                            <span class="accuracy">{Math.round(lesson.accuracy * 100)}%</span>
                          {/if}
                        </a>
                      {/each}
                    </div>
                  </div>
                {/if}
              {/each}
              {#if path.topics.every((t: { lessons: any[] }) => t.lessons.length === 0)}
                <p class="empty-topic">No lessons available in this path yet.</p>
              {/if}
            </div>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .learn-page {
    max-width: 720px;
    margin: 0 auto;
    padding: 2rem 1.5rem;
  }

  .back-link {
    color: var(--color-text-secondary);
    text-decoration: none;
    font-size: 0.875rem;
  }
  .back-link:hover { text-decoration: underline; }

  h1 {
    margin: 1rem 0 1.5rem;
    font-size: 1.5rem;
  }

  .empty-state {
    color: var(--color-text-secondary);
    text-align: center;
    padding: 3rem 0;
  }

  .path-card {
    border: 1px solid var(--color-border);
    border-radius: var(--border-radius-sm);
    background: var(--color-surface);
    margin-bottom: 1rem;
    overflow: hidden;
  }

  .path-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 1rem 1.25rem;
    border: none;
    background: none;
    color: var(--color-text);
    cursor: pointer;
    text-align: left;
    font: inherit;
  }
  .path-header:hover {
    background: var(--color-surface-hover);
  }

  .path-info {
    flex: 1;
    min-width: 0;
  }

  .path-info h2 {
    margin: 0 0 0.25rem;
    font-size: 1.1rem;
  }

  .path-description {
    margin: 0 0 0.5rem;
    color: var(--color-text-secondary);
    font-size: 0.875rem;
  }

  .path-meta {
    display: flex;
    gap: 1rem;
    font-size: 0.8rem;
    color: var(--color-text-secondary);
  }

  .completed-count { color: var(--color-easy); }
  .review-due { color: var(--color-medium); }

  .expand-icon {
    font-size: 1.25rem;
    color: var(--color-text-secondary);
    transition: transform 0.15s;
    flex-shrink: 0;
  }
  .expand-icon.expanded { transform: rotate(90deg); }

  .topics {
    border-top: 1px solid var(--color-border);
    padding: 0.75rem 1.25rem 1rem;
  }

  .topic-group {
    margin-bottom: 0.75rem;
  }
  .topic-group:last-child { margin-bottom: 0; }

  .topic-name {
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--color-text-secondary);
    margin: 0 0 0.5rem;
  }

  .lesson-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .lesson-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.5rem 0.75rem;
    border-radius: var(--border-radius-sm);
    text-decoration: none;
    color: var(--color-text);
    font-size: 0.9rem;
  }
  .lesson-row:hover {
    background: var(--color-surface-hover);
  }

  .lesson-status {
    flex-shrink: 0;
    width: 1.25rem;
    text-align: center;
  }

  .check {
    color: var(--color-easy);
    font-weight: bold;
  }

  .dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--color-border);
  }

  .lesson-title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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

  .review-badge {
    font-size: 0.7rem;
    padding: 0.1rem 0.4rem;
    border-radius: 4px;
    background: var(--color-medium);
    color: #000;
    flex-shrink: 0;
  }

  .accuracy {
    font-size: 0.8rem;
    color: var(--color-text-secondary);
    flex-shrink: 0;
  }

  .empty-topic {
    color: var(--color-text-secondary);
    font-size: 0.875rem;
    padding: 0.5rem 0;
  }

  @media (max-width: 600px) {
    .learn-page {
      padding: 1rem;
    }
    .path-meta {
      flex-wrap: wrap;
      gap: 0.5rem;
    }
  }
</style>
