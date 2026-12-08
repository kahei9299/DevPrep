import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import { crossTabSync, isApplyingCrossTabSync } from './crossTabSync';
import { writeProgressStorageItem } from '$lib/progressBackup';

const STORAGE_KEY = 'solutions';

const defaultValue = {};

const initialValue = browser
    ? (JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || defaultValue)
    : defaultValue;

const codeStore = writable<Record<string, string>>(initialValue);

if (browser) {
    codeStore.subscribe((value) => {
        if (isApplyingCrossTabSync(STORAGE_KEY)) return;
        writeProgressStorageItem(localStorage, STORAGE_KEY, JSON.stringify(value));
    });

    crossTabSync(codeStore, STORAGE_KEY);
}

export default codeStore;
