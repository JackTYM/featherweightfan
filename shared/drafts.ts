export const DRAFT_PREFIX = 'ff-draft:';
export const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

export function serializeDraft(data: unknown, now = Date.now()): string {
  return JSON.stringify({ savedAt: now, data });
}

/** The saved data, or null when the draft is missing, corrupt, in the old (unwrapped) format, or older than the TTL. */
export function parseDraft<T extends object>(raw: string | null, now = Date.now()): T | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { savedAt?: unknown; data?: unknown } | null;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.savedAt !== 'number') return null;
    if (!Number.isFinite(parsed.savedAt) || now - parsed.savedAt > DRAFT_TTL_MS) return null;
    if (!parsed.data || typeof parsed.data !== 'object' || Array.isArray(parsed.data)) return null;
    return parsed.data as T;
  } catch {
    return null;
  }
}

export function clearAllDrafts(storage: Pick<Storage, 'length' | 'key' | 'removeItem'>): void {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k?.startsWith(DRAFT_PREFIX)) keys.push(k);
  }
  keys.forEach((k) => storage.removeItem(k));
}
