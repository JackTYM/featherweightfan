import { describe, it, expect } from 'vitest';
import { DRAFT_TTL_MS, clearAllDrafts, parseDraft, serializeDraft } from '../../shared/drafts';

describe('draft parsing', () => {
  const now = 1_700_000_000_000;
  it('round-trips fresh drafts', () => {
    expect(parseDraft(serializeDraft({ a: 1 }, now), now + 1000)).toEqual({ a: 1 });
  });
  it('ignores drafts older than 24 hours', () => {
    expect(parseDraft(serializeDraft({ a: 1 }, now), now + DRAFT_TTL_MS)).toEqual({ a: 1 });
    expect(parseDraft(serializeDraft({ a: 1 }, now), now + DRAFT_TTL_MS + 1)).toBeNull();
  });
  it('ignores missing, corrupt, old-format and malformed drafts', () => {
    expect(parseDraft(null, now)).toBeNull();
    expect(parseDraft('{not json', now)).toBeNull();
    expect(parseDraft(JSON.stringify({ name: 'old format' }), now)).toBeNull();
    expect(parseDraft(JSON.stringify({ savedAt: 'x', data: {} }), now)).toBeNull();
    expect(parseDraft(JSON.stringify({ savedAt: now, data: 'str' }), now)).toBeNull();
    expect(parseDraft(JSON.stringify({ savedAt: now, data: [1] }), now)).toBeNull();
    expect(parseDraft('null', now)).toBeNull();
  });
});

describe('clearAllDrafts', () => {
  it('removes only ff-draft: keys', () => {
    const map = new Map([['ff-draft:a', '1'], ['other', '2'], ['ff-draft:b', '3']]);
    const storage = {
      get length() { return map.size; },
      key: (i: number) => [...map.keys()][i] ?? null,
      removeItem: (k: string) => { map.delete(k); },
    };
    clearAllDrafts(storage);
    expect([...map.keys()]).toEqual(['other']);
  });
});
