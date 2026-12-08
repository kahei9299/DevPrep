import { writable } from 'svelte/store';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'conflict';

export const saveStatus = writable<SaveStatus>('idle');
