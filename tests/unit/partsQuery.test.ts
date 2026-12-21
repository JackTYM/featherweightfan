import { describe, it, expect } from 'vitest';
import { parsePartsQuery, likePattern } from '../../shared/partsQuery';

describe('parsePartsQuery', () => {
  it('applies defaults', () => {
    expect(parsePartsQuery({})).toEqual({ q: null, category: null, machine: null, rarity: null, limit: 48, offset: 0 });
  });
  it('keeps valid filters and drops unknown ones', () => {
    const p = parsePartsQuery({ q: '  binder ', category: 'Fashion Aid', machine: '222K', rarity: 'Legendary' });
    expect(p.q).toBe('binder');
    expect(p.category).toBe('Fashion Aid');
    expect(p.machine).toBe('222K');
    expect(p.rarity).toBeNull();
  });
  it('clamps paging', () => {
    expect(parsePartsQuery({ limit: '500', offset: '-3' })).toMatchObject({ limit: 100, offset: 0 });
    expect(parsePartsQuery({ limit: 'abc' }).limit).toBe(48);
  });
});

describe('likePattern', () => {
  it('escapes LIKE wildcards', () => {
    expect(likePattern('50%_off')).toBe('%50\\%\\_off%');
  });
});
