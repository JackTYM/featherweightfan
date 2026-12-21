/**
 * Mirrors a reactive form into sessionStorage so a re-login (or reload) does not lose it.
 * Call restoreDraft() after the page has put its initial data into `state`.
 */
export function useFormDraft<T extends object>(key: string, state: T) {
  const storageKey = `ff-draft:${key}`;
  let watching = false;

  function restoreDraft(): boolean {
    const raw = import.meta.client ? sessionStorage.getItem(storageKey) : null;
    if (raw) Object.assign(state, JSON.parse(raw));
    if (!watching && import.meta.client) {
      watching = true;
      watch(() => state, (value) => sessionStorage.setItem(storageKey, JSON.stringify(value)), { deep: true });
    }
    return !!raw;
  }

  function clearDraft() {
    if (import.meta.client) sessionStorage.removeItem(storageKey);
  }

  return { restoreDraft, clearDraft };
}
