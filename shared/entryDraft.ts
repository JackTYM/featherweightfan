import type { Category, Machine, Rarity } from './constants';
import type { Entry, EntryRowInput, Part } from './types';

export interface EntryDraft {
  part_id: string | null;
  part_number: string;
  name: string;
  part_type: string;
  categories: Category[];
  description: string;
  compatibility: Machine[];
  compatibility_other: string;
  original_finish: string;
  additional_finish: string;
  notes: string;
  rarity: Rarity | '';
  with_original_box: boolean;
  production_country: string;
}

export function emptyEntryDraft(): EntryDraft {
  return {
    part_id: null, part_number: '', name: '', part_type: '', categories: [], description: '',
    compatibility: [], compatibility_other: '', original_finish: '', additional_finish: '', notes: '',
    rarity: '', with_original_box: false, production_country: '',
  };
}

const blankToNull = (s: string): string | null => {
  const v = s.trim();
  return v === '' ? null : v;
};

export function draftToRow(d: EntryDraft): EntryRowInput {
  return {
    part_id: d.part_id,
    part_number: blankToNull(d.part_number),
    name: d.name.trim(),
    part_type: blankToNull(d.part_type),
    categories: [...d.categories],
    description: blankToNull(d.description),
    compatibility: [...d.compatibility],
    compatibility_other: blankToNull(d.compatibility_other),
    original_finish: blankToNull(d.original_finish),
    additional_finish: blankToNull(d.additional_finish),
    notes: blankToNull(d.notes),
    rarity: d.rarity === '' ? null : d.rarity,
    with_original_box: d.with_original_box,
    production_country: blankToNull(d.production_country),
  };
}

export function entryToDraft(e: Entry): EntryDraft {
  return {
    part_id: e.part_id,
    part_number: e.part_number ?? '',
    name: e.name,
    part_type: e.part_type ?? '',
    categories: [...e.categories],
    description: e.description ?? '',
    compatibility: [...e.compatibility],
    compatibility_other: e.compatibility_other ?? '',
    original_finish: e.original_finish ?? '',
    additional_finish: e.additional_finish ?? '',
    notes: e.notes ?? '',
    rarity: e.rarity ?? '',
    with_original_box: e.with_original_box,
    production_country: e.production_country ?? '',
  };
}

export function validateDraft(d: EntryDraft): string | null {
  const name = d.name.trim();
  if (!name) return 'Give the item a name.';
  if (name.length > 200) return 'The name is too long (200 characters max).';
  return null;
}

/** Copies a parts-database record into the form, keeping anything personal the user already typed. */
export function partToDraft(p: Part, base: EntryDraft): EntryDraft {
  return {
    ...base,
    part_id: p.id,
    part_number: p.part_number ?? base.part_number,
    name: p.name,
    categories: [...p.categories],
    description: p.description ?? base.description,
    compatibility: [...p.compatibility],
    compatibility_other: p.compatibility_other ?? base.compatibility_other,
    original_finish: p.original_finish ?? base.original_finish,
    production_country: p.production_country ?? base.production_country,
    rarity: base.rarity || p.rarity || '',
  };
}
