import { PART_FIELDS, isCategory, isMachine, isRarity, type PartField } from './constants';
import type { Part, ProposedPart } from './types';

const TEXT_LIMITS: Partial<Record<PartField, number>> = {
  part_number: 40, name: 200, description: 4000, compatibility_other: 200, original_finish: 200, production_country: 100,
};

type Result = { ok: true; value: ProposedPart } | { ok: false; error: string };
const fail = (error: string): Result => ({ ok: false, error });

export function validateProposed(input: unknown, isNew: boolean): Result {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return fail('A suggestion must be a set of fields.');
  const out: ProposedPart = {};
  for (const [key, raw] of Object.entries(input)) {
    if (!(PART_FIELDS as readonly string[]).includes(key)) return fail(`Unknown field: ${key}`);
    const field = key as PartField;
    const limit = TEXT_LIMITS[field];
    if (limit !== undefined) {
      if (raw === null) {
        if (field === 'name') return fail('The name cannot be empty.');
        out[field] = null;
        continue;
      }
      if (typeof raw !== 'string') return fail(`${field} must be text.`);
      const v = raw.trim();
      if (v.length > limit) return fail(`${field} is too long (${limit} characters max).`);
      if (field === 'name' && !v) return fail('The name cannot be empty.');
      out[field] = v === '' ? null : v;
    } else if (field === 'alt_part_numbers') {
      if (!Array.isArray(raw) || !raw.every((x) => typeof x === 'string' && x.trim() !== '' && x.length <= 40)) {
        return fail('Other part numbers must be a list of part numbers.');
      }
      out[field] = [...new Set(raw.map((x: string) => x.trim()))];
    } else if (field === 'categories') {
      if (!Array.isArray(raw) || !raw.every(isCategory)) return fail('Unknown category.');
      out[field] = [...new Set(raw)];
    } else if (field === 'compatibility') {
      if (!Array.isArray(raw) || !raw.every(isMachine)) return fail('Unknown machine.');
      out[field] = [...new Set(raw)];
    } else if (field === 'rarity') {
      if (raw !== null && !isRarity(raw)) return fail('Unknown rarity.');
      out[field] = raw;
    }
  }
  if (Object.keys(out).length === 0) return fail('Nothing to change.');
  if (isNew && typeof out.name !== 'string') return fail('A new part needs a name.');
  return { ok: true, value: out };
}

/** The subset of `proposed` that actually differs from `current`. */
export function diffPart(current: Part, proposed: ProposedPart): ProposedPart {
  const out: ProposedPart = {};
  for (const [key, value] of Object.entries(proposed) as [PartField, unknown][]) {
    if (JSON.stringify(current[key] ?? null) !== JSON.stringify(value ?? null)) out[key] = value;
  }
  return out;
}
