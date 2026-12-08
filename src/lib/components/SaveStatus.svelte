<script lang="ts">
    import { saveStatus } from '$lib/stores/saveStatus';
    import { fade } from 'svelte/transition';
    import Tooltip from "./Tooltip.svelte";
    import { createEventDispatcher } from 'svelte';

    const dispatch = createEventDispatcher();
</script>

{#if $saveStatus !== 'idle'}
    <Tooltip text={$saveStatus === 'saving' ? 'Saving…' : $saveStatus === 'error' ? 'Save failed — retrying on next edit' : $saveStatus === 'conflict' ? 'Another tab saved a newer version. Your code is safe locally.' : 'Saved'}>
        <span
            class="save-status"
            class:saving={$saveStatus === 'saving'}
            class:saved={$saveStatus === 'saved'}
            class:error={$saveStatus === 'error'}
            class:conflict={$saveStatus === 'conflict'}
            transition:fade={{ duration: 200 }}
        >
            {#if $saveStatus === 'conflict'}
                Unsaved (conflict)
                <button class="resolve-btn" on:click={() => dispatch('resolveConflict')} title="Overwrite the server draft with your local code">Overwrite</button>
            {:else}
                {$saveStatus === 'saving' ? 'Saving' : $saveStatus === 'error' ? 'Save failed' : 'Saved'}
            {/if}
        </span>
    </Tooltip>
{/if}

<style>
    .save-status {
        font-size: 0.85rem;
        transition: color 0.2s ease;
        user-select: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
    }
    .saving { color: var(--color-text-secondary); }
    .saved { color: var(--color-text-secondary); }
    .error { color: var(--color-error, #e53935); }
    .conflict { color: var(--color-warning, #f59e0b); }
    .resolve-btn {
        font-size: 0.75rem;
        padding: 1px 6px;
        border: 1px solid currentColor;
        border-radius: 3px;
        background: none;
        color: inherit;
        cursor: pointer;
    }
    .resolve-btn:hover { background: rgba(245, 158, 11, 0.15); }
</style>
