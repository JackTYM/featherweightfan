import { isCategory, isMachine, isRarity, type Category, type Machine, type Rarity } from './constants';

export interface PartsQuery {
  q: string | null;
  category: Category | null;
  machine: Machine | null;
  rarity: Rarity | null;
  limit: number;
  offset: number;
}

const int = (v: unknown, fallback: number, min: number, max: number) => {
  const n = Number(v);
  return v !== undefined && v !== '' && Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export function parsePartsQuery(raw: Record<string, unknown>): PartsQuery {
  const q = typeof raw.q === 'string' && raw.q.trim() ? raw.q.trim().slice(0, 100) : null;
  return {
    q,
    category: isCategory(raw.category) ? raw.category : null,
    machine: isMachine(raw.machine) ? raw.machine : null,
    rarity: isRarity(raw.rarity) ? raw.rarity : null,
    limit: int(raw.limit, 48, 1, 100),
    offset: int(raw.offset, 0, 0, 100_000),
  };
}

/** ILIKE pattern that treats the user's text literally. */
export function likePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
}
