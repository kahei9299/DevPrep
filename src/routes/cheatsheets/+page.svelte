<script lang="ts">
  import { browser } from '$app/environment'
  import { goto } from '$app/navigation'
  import { page } from '$app/stores'
  import { renderMarkdown, highlightCodeBlocks, wrapCodeBlocksWithCopy } from '$lib/utils/markdown'
  import { onMount, tick } from 'svelte'

  export let data

  let selectedLang = data.selectedLang
  let searchQuery = ''
  let contentEl: HTMLElement | null = null

  $: content = data.sheets[selectedLang] ?? ''
  $: renderedHtml = renderMarkdown(content)

  // Extract headings for category nav
  $: headings = (() => {
    const h2re = /^## (.+)$/gm
    const result: { text: string; id: string }[] = []
    let match
    while ((match = h2re.exec(content)) !== null) {
      const text = match[1]
      const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      result.push({ text, id })
    }
    return result
  })()

  function selectLang(lang: string) {
    selectedLang = lang
    searchQuery = ''
    if (browser) goto(`/cheatsheets?lang=${lang}`, { replaceState: true, noScroll: true })
  }

  function scrollToHeading(id: string) {
    const el = contentEl?.querySelector(`#${CSS.escape(id)}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function enhanceCodeBlocks() {
    await tick()
    if (!contentEl) return
    highlightCodeBlocks(contentEl)
    wrapCodeBlocksWithCopy(contentEl)
  }

  $: if (browser && renderedHtml && contentEl) void enhanceCodeBlocks()

  onMount(enhanceCodeBlocks)
</script>

<svelte:head>
  <title>Cheatsheets — DevPrep</title>
</svelte:head>

<div class="cheatsheet-page">
  <div class="cheatsheet-sidebar">
    <a href="/" class="back-link">← Back</a>
    <h2>Cheatsheets</h2>
    <div class="lang-tabs">
      {#each data.languages as lang}
        <button
          class="lang-tab"
          class:active={selectedLang === lang.id}
          on:click={() => selectLang(lang.id)}
        >{lang.label}</button>
      {/each}
    </div>
    <input
      type="text"
      class="sidebar-search"
      placeholder="Search..."
      bind:value={searchQuery}
      aria-label="Search cheatsheet"
    />
    <nav class="heading-nav">
      {#each headings as heading}
        {@const visible = !searchQuery || heading.text.toLowerCase().includes(searchQuery.toLowerCase())}
        {#if visible}
          <button class="heading-link" on:click={() => scrollToHeading(heading.id)}>
            {heading.text}
          </button>
        {/if}
      {/each}
    </nav>
  </div>
  <div class="cheatsheet-content" bind:this={contentEl}>
    <div class="markdown-body">
      {@html renderedHtml}
    </div>
  </div>
</div>

<style>
  .cheatsheet-page {
    display: grid;
    grid-template-columns: 220px 1fr;
    min-height: 100vh;
    color: var(--color-text);
  }
  .cheatsheet-sidebar {
    padding: 1.25rem 1rem;
    border-right: 1px solid var(--color-border);
    background: var(--color-surface);
    overflow-y: auto;
    position: sticky;
    top: 0;
    height: 100vh;
  }
  .back-link {
    font-size: 0.8rem;
    color: var(--color-text-secondary);
    text-decoration: none;
  }
  .back-link:hover { color: var(--color-text); }
  h2 {
    margin: 0.5rem 0 1rem;
    font-size: 1.1rem;
  }
  .lang-tabs {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin-bottom: 1rem;
  }
  .lang-tab {
    padding: 0.4rem 0.6rem;
    text-align: left;
    font-size: 0.85rem;
    border: 1px solid transparent;
    border-radius: 4px;
    background: transparent;
    color: var(--color-text);
    cursor: pointer;
  }
  .lang-tab:hover { background: var(--color-surface-hover); }
  .lang-tab.active {
    background: var(--color-primary);
    color: var(--color-primary-text);
    font-weight: 600;
  }
  .sidebar-search {
    width: 100%;
    padding: 0.4rem 0.6rem;
    font-size: 0.8rem;
    border: 1px solid var(--color-border);
    border-radius: 4px;
    background: var(--color-bg);
    color: var(--color-text);
    margin-bottom: 0.75rem;
  }
  .sidebar-search:focus {
    border-color: var(--color-primary);
    outline: none;
  }
  .heading-nav {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }
  .heading-link {
    padding: 0.25rem 0.5rem;
    text-align: left;
    font-size: 0.75rem;
    border: none;
    border-radius: 3px;
    background: transparent;
    color: var(--color-text-secondary);
    cursor: pointer;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .heading-link:hover {
    background: var(--color-surface-hover);
    color: var(--color-text);
  }
  .cheatsheet-content {
    padding: 2rem 2.5rem;
    overflow-y: auto;
    max-width: 900px;
  }
  .cheatsheet-content :global(h1) { font-size: 1.5rem; margin: 0 0 1.5rem; }
  .cheatsheet-content :global(h2) { font-size: 1.2rem; margin: 2rem 0 0.75rem; padding-top: 0.5rem; border-top: 1px solid var(--color-border); }
  .cheatsheet-content :global(h3) { font-size: 1rem; margin: 1.25rem 0 0.5rem; }
  .cheatsheet-content :global(pre) { font-size: 0.8rem; }
  @media (max-width: 700px) {
    .cheatsheet-page { grid-template-columns: 1fr; }
    .cheatsheet-sidebar {
      position: static;
      height: auto;
      border-right: none;
      border-bottom: 1px solid var(--color-border);
    }
  }
</style>
