import { CATEGORIES, RARITIES, STALE_VALUATION_YEARS, type Category, type Rarity } from './constants';
import type { Entry, EntryWithRelations, Valuation } from './types';

export function latestValuation(vals: readonly Valuation[]): Valuation | null {
  let best: Valuation | null = null;
  for (const v of vals) {
    if (!best || v.valued_on > best.valued_on || (v.valued_on === best.valued_on && v.created_at > best.created_at)) {
      best = v;
    }
  }
  return best;
}

/** ISO date (YYYY-MM-DD) `years` before `now` (UTC). Valuations dated before it are stale. */
export function staleCutoff(now: Date, years = STALE_VALUATION_YEARS): string {
  const d = new Date(Date.UTC(now.getUTCFullYear() - years, now.getUTCMonth(), now.getUTCDate()));
  return d.toISOString().slice(0, 10);
}

export function isValuationStale(entry: Pick<EntryWithRelations, 'valuations'>, now: Date): boolean {
  const latest = latestValuation(entry.valuations);
  return !latest || latest.valued_on < staleCutoff(now);
}

export type TidyFilter = 'no-photo' | 'stale-value' | 'no-collection';
export const TIDY_FILTERS: readonly TidyFilter[] = ['no-photo', 'stale-value', 'no-collection'];
export const isTidyFilter = (v: unknown): v is TidyFilter => (TIDY_FILTERS as readonly unknown[]).includes(v);

export function matchesTidyFilter(entry: EntryWithRelations, filter: TidyFilter, now: Date): boolean {
  switch (filter) {
    case 'no-photo':
      return entry.entry_photos.length === 0;
    case 'stale-value':
      return isValuationStale(entry, now);
    case 'no-collection':
      return entry.studio_collection_entries.length === 0;
  }
}

export function matchesSearch(
  entry: Pick<Entry, 'name' | 'part_number' | 'original_finish' | 'additional_finish'>,
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [entry.name, entry.part_number, entry.original_finish, entry.additional_finish]
    .some((field) => field?.toLowerCase().includes(q));
}

export interface CollectionMetrics {
  entryCount: number;
  totalValue: number;
  boxedCount: number;
  byRarity: Record<Rarity, number>;
  unrated: number;
  byCategory: Record<Category, number>;
  noPhoto: number;
  staleValuation: number;
  notInCollection: number;
}

export function computeMetrics(entries: readonly EntryWithRelations[], now: Date = new Date()): CollectionMetrics {
  const m: CollectionMetrics = {
    entryCount: entries.length,
    totalValue: 0,
    boxedCount: 0,
    byRarity: Object.fromEntries(RARITIES.map((r) => [r, 0])) as Record<Rarity, number>,
    unrated: 0,
    byCategory: Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>,
    noPhoto: 0,
    staleValuation: 0,
    notInCollection: 0,
  };
  for (const e of entries) {
    const latest = latestValuation(e.valuations);
    if (latest) m.totalValue += Number(latest.amount);
    if (e.with_original_box) m.boxedCount++;
    if (e.rarity) m.byRarity[e.rarity]++;
    else m.unrated++;
    for (const c of e.categories) m.byCategory[c]++;
    if (matchesTidyFilter(e, 'no-photo', now)) m.noPhoto++;
    if (matchesTidyFilter(e, 'stale-value', now)) m.staleValuation++;
    if (matchesTidyFilter(e, 'no-collection', now)) m.notInCollection++;
  }
  m.totalValue = Math.round(m.totalValue * 100) / 100;
  return m;
}
