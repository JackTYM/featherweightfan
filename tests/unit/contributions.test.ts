import { describe, it, expect } from 'vitest';
import { validateProposed, diffPart } from '../../shared/contributions';
import type { Part } from '../../shared/types';

const part: Part = {
  id: 'p', part_number: '45321', alt_part_numbers: [], name: 'Presser Foot', categories: ['Common Basic'],
  description: null, compatibility: ['221'], compatibility_other: null, original_finish: 'Chrome',
  production_country: null, rarity: 'Common', updated_at: '',
};

describe('validateProposed', () => {
  it('accepts and normalises a valid edit', () => {
    const r = validateProposed({ name: ' Presser Foot (low shank) ', categories: ['Common Basic', 'Common Basic'], rarity: null, production_country: '' }, false);
    expect(r).toEqual({ ok: true, value: { name: 'Presser Foot (low shank)', categories: ['Common Basic'], rarity: null, production_country: null } });
  });
  it('rejects unknown fields and bad enums', () => {
    expect(validateProposed({ admin_locked_fields: [] }, false).ok).toBe(false);
    expect(validateProposed({ rarity: 'Mythic' }, false).ok).toBe(false);
    expect(validateProposed({ compatibility: ['301'] }, false).ok).toBe(false);
    expect(validateProposed({ categories: 'Set' }, false).ok).toBe(false);
  });
  it('rejects empty proposals, empty names and nameless new parts', () => {
    expect(validateProposed({}, false).ok).toBe(false);
    expect(validateProposed({ name: '   ' }, false).ok).toBe(false);
    expect(validateProposed({ part_number: '12345' }, true).ok).toBe(false);
    expect(validateProposed(['name'], false).ok).toBe(false);
  });
});

describe('diffPart', () => {
  it('keeps only changed fields', () => {
    expect(diffPart(part, { name: 'Presser Foot', original_finish: 'Black', categories: ['Common Basic'], compatibility: ['221', '222K'] }))
      .toEqual({ original_finish: 'Black', compatibility: ['221', '222K'] });
  });
});
