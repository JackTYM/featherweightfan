import { describe, it, expect } from 'vitest';
import { nextSortOrder } from '../../shared/ordering';

describe('nextSortOrder', () => {
  it('starts at 0 when empty', () => expect(nextSortOrder([])).toBe(0));
  it('appends after the highest value', () => expect(nextSortOrder([{ sort_order: 0 }, { sort_order: 1 }])).toBe(2));
  it('does not collide after a removal leaves a gap', () => {
    // [0, 1, 2] with 0 removed has length 2, which would collide with the existing 2.
    expect(nextSortOrder([{ sort_order: 1 }, { sort_order: 2 }])).toBe(3);
  });
  it('handles unsorted input', () => expect(nextSortOrder([{ sort_order: 5 }, { sort_order: 2 }])).toBe(6));
});
