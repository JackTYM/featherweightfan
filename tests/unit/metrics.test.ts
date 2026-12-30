import { describe, it, expect } from 'vitest';
import {
  latestValuation, isValuationStale, computeMetrics, matchesSearch, matchesTidyFilter, staleCutoff,
} from '../../shared/metrics';
import type { EntryWithRelations, Valuation } from '../../shared/types';

const NOW = new Date('2026-12-21T12:00:00Z');

function val(valued_on: string, amount: number, created_at = '2026-01-01T00:00:00Z'): Valuation {
  return { id: `v-${valued_on}-${created_at}`, amount, currency: 'USD', valued_on, created_at };
}

function entry(over: Partial<EntryWithRelations> = {}): EntryWithRelations {
  return {
    id: 'e1', user_id: 'u1', part_id: null, part_number: '45321', name: 'Presser Foot', part_type: null,
    categories: [], description: null, compatibility: [], compatibility_other: null, original_finish: 'Chrome',
    additional_finish: null, notes: null, rarity: null, with_original_box: false, production_country: null,
    created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
    valuations: [], entry_photos: [], studio_collection_entries: [],
    ...over,
  };
}

describe('latestValuation', () => {
  it('returns null for no valuations', () => {
    expect(latestValuation([])).toBeNull();
  });
  it('picks the newest valued_on', () => {
    expect(latestValuation([val('2024-01-01', 10), val('2025-06-01', 20), val('2023-01-01', 30)])?.amount).toBe(20);
  });
  it('breaks a same-day tie by created_at', () => {
    const older = val('2025-06-01', 20, '2025-06-01T08:00:00Z');
    const newer = val('2025-06-01', 25, '2025-06-01T09:00:00Z');
    expect(latestValuation([newer, older])?.amount).toBe(25);
  });
});

describe('staleness', () => {
  it('cutoff is exactly two years back', () => {
    expect(staleCutoff(NOW)).toBe('2024-12-21');
  });
  it('an entry with no valuation is not stale', () => {
    expect(isValuationStale(entry(), NOW)).toBe(false);
  });
  it('latest valuation on the cutoff day is not stale', () => {
    expect(isValuationStale(entry({ valuations: [val('2024-12-21', 5)] }), NOW)).toBe(false);
  });
  it('latest valuation before the cutoff is stale even if an older one exists', () => {
    expect(isValuationStale(entry({ valuations: [val('2024-12-20', 5), val('2020-01-01', 1)] }), NOW)).toBe(true);
  });
});

describe('matchesSearch', () => {
  it('matches part number, name and finishes case-insensitively', () => {
    const e = entry();
    expect(matchesSearch(e, '4532')).toBe(true);
    expect(matchesSearch(e, 'presser')).toBe(true);
    expect(matchesSearch(e, 'CHROME')).toBe(true);
    expect(matchesSearch(e, 'buttonholer')).toBe(false);
    expect(matchesSearch(e, '   ')).toBe(true);
  });
});

describe('matchesTidyFilter', () => {
  it('flags entries without photos, stale values or collections', () => {
    const tidy = entry({
      valuations: [val('2026-06-01', 5)],
      entry_photos: [{ id: 'p', r2_key: 'k', sort_order: 0 }],
      studio_collection_entries: [{ collection_id: 'c' }],
    });
    expect(matchesTidyFilter(tidy, 'no-photo', NOW)).toBe(false);
    expect(matchesTidyFilter(tidy, 'no-value', NOW)).toBe(false);
    expect(matchesTidyFilter(tidy, 'stale-value', NOW)).toBe(false);
    expect(matchesTidyFilter(tidy, 'no-collection', NOW)).toBe(false);
    const messy = entry();
    expect(matchesTidyFilter(messy, 'no-photo', NOW)).toBe(true);
    expect(matchesTidyFilter(messy, 'no-value', NOW)).toBe(true);
    expect(matchesTidyFilter(messy, 'stale-value', NOW)).toBe(false);
    expect(matchesTidyFilter(entry({ valuations: [val('2020-01-01', 5)] }), 'stale-value', NOW)).toBe(true);
    expect(matchesTidyFilter(messy, 'no-collection', NOW)).toBe(true);
  });
});

describe('computeMetrics', () => {
  it('summarises a collection', () => {
    const m = computeMetrics([
      entry({ id: 'a', rarity: 'Scarce', with_original_box: true, categories: ['Fashion Aid', 'Mechanical'],
        valuations: [val('2020-01-01', 10), val('2026-01-01', 100.5)], entry_photos: [{ id: 'p', r2_key: 'k', sort_order: 0 }] }),
      entry({ id: 'b', rarity: 'Common', categories: ['Common Basic'], valuations: [val('2023-05-05', '19.95' as unknown as number)],
        studio_collection_entries: [{ collection_id: 'c' }] }),
      entry({ id: 'c' }),
    ], NOW);
    expect(m.entryCount).toBe(3);
    expect(m.totalValue).toBe(120.45);
    expect(m.boxedCount).toBe(1);
    expect(m.byRarity).toEqual({ Available: 0, Common: 1, Uncommon: 0, Scarce: 1, 'Very Scarce': 0, Exceptional: 0 });
    expect(m.unrated).toBe(1);
    expect(m.byCategory['Fashion Aid']).toBe(1);
    expect(m.byCategory['Common Basic']).toBe(1);
    expect(m.byCategory.Set).toBe(0);
    expect(m.noPhoto).toBe(2);
    expect(m.noValuation).toBe(1);
    expect(m.staleValuation).toBe(1);
    expect(m.notInCollection).toBe(2);
  });
  it('handles an empty collection', () => {
    expect(computeMetrics([], NOW).entryCount).toBe(0);
    expect(computeMetrics([], NOW).totalValue).toBe(0);
  });
});
