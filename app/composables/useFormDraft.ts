import { DRAFT_PREFIX, parseDraft, serializeDraft } from '#shared/drafts';

/**
 * Mirrors a reactive form into sessionStorage (24 h TTL) so a re-login (or reload) does not lose it.
 * Call restoreDraft() after the page has put its initial data into `state`; `restored` tells the page
 * to offer discardDraft(). restoreDraft(true) drops any saved draft instead of applying it.
 */
export function useFormDraft<T extends object>(key: string, state: T) {
  const storageKey = `${DRAFT_PREFIX}${key}`;
  const restored = ref(false);
  let stopWatch: (() => void) | null = null;
  let initial: string | null = null;

  function startWatching() {
    stopWatch = watch(() => state, (value) => sessionStorage.setItem(storageKey, serializeDraft(value)), { deep: true });
  }

  function restoreDraft(skip = false): boolean {
    if (!import.meta.client) return false;
    const raw = sessionStorage.getItem(storageKey);
    const data = skip ? null : parseDraft<T>(raw);
    if (raw && !data) sessionStorage.removeItem(storageKey); // skipped, expired, old-format or corrupt
    if (data) {
      initial = JSON.stringify(state);
      Object.assign(state, data);
      restored.value = true;
    }
    if (!stopWatch) startWatching();
    return !!data;
  }

  function clearDraft() {
    if (import.meta.client) sessionStorage.removeItem(storageKey);
  }

  async function discardDraft() {
    if (!restored.value || initial === null) return;
    stopWatch?.();
    stopWatch = null;
    Object.assign(state, JSON.parse(initial));
    clearDraft();
    restored.value = false;
    await nextTick();
    startWatching();
  }

  return { restoreDraft, clearDraft, discardDraft, restored };
}
