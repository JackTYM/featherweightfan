import { describe, it, expect } from 'vitest';
import { emptyEntryDraft, draftToRow, entryToDraft, validateDraft, partToDraft } from '../../shared/entryDraft';
import type { Part } from '../../shared/types';

describe('entry drafts', () => {
  it('converts blanks to null and trims', () => {
    const d = { ...emptyEntryDraft(), name: '  Ruffler ', part_number: ' 86662 ', notes: '   ', rarity: '' as const };
    const row = draftToRow(d);
    expect(row.name).toBe('Ruffler');
    expect(row.part_number).toBe('86662');
    expect(row.notes).toBeNull();
    expect(row.rarity).toBeNull();
    expect(row.with_original_box).toBe(false);
  });

  it('round-trips an entry', () => {
    const row = draftToRow({ ...emptyEntryDraft(), name: 'Tucker', categories: ['Fashion Aid'], compatibility: ['221', '222K'], rarity: 'Scarce' });
    const back = entryToDraft({ ...row, id: 'x', user_id: 'u', created_at: '', updated_at: '' });
    expect(back.name).toBe('Tucker');
    expect(back.categories).toEqual(['Fashion Aid']);
    expect(back.compatibility).toEqual(['221', '222K']);
    expect(back.rarity).toBe('Scarce');
    expect(back.notes).toBe('');
  });

  it('requires a name', () => {
    expect(validateDraft({ ...emptyEntryDraft(), name: '  ' })).toMatch(/name/i);
    expect(validateDraft({ ...emptyEntryDraft(), name: 'x'.repeat(201) })).toMatch(/too long/i);
    expect(validateDraft({ ...emptyEntryDraft(), name: 'Bobbin case' })).toBeNull();
  });

  it('prefills from a database part without overwriting a chosen rarity', () => {
    const part: Part = {
      id: 'p1', part_number: '160506', alt_part_numbers: [], name: 'Buttonholer', categories: ['Mechanical'],
      description: null, compatibility: ['221'], compatibility_other: null, original_finish: 'Chrome',
      production_country: 'USA', rarity: 'Common', updated_at: '',
    };
    const d = partToDraft(part, { ...emptyEntryDraft(), rarity: 'Scarce', notes: 'mine' });
    expect(d.part_id).toBe('p1');
    expect(d.name).toBe('Buttonholer');
    expect(d.part_number).toBe('160506');
    expect(d.rarity).toBe('Scarce');
    expect(d.notes).toBe('mine');
    expect(d.production_country).toBe('USA');
  });
});
