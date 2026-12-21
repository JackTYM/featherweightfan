export const CATEGORIES = [
  'Common Basic', 'Individual Spare', 'Fashion Aid', 'Embroidery',
  'Mechanical', 'Collectable', 'Accessory', 'Set',
] as const;
export type Category = (typeof CATEGORIES)[number];

// Ordered from most to least obtainable; the metrics bars use this order.
export const RARITIES = ['Available', 'Common', 'Uncommon', 'Scarce', 'Very Scarce', 'Exceptional'] as const;
export type Rarity = (typeof RARITIES)[number];

export const MACHINES = ['221', '221K', '221J', '222K'] as const;
export type Machine = (typeof MACHINES)[number];

export const CONTRIBUTION_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type ContributionStatus = (typeof CONTRIBUTION_STATUSES)[number];

// Columns of `parts` that contributors may propose and admins may lock.
export const PART_FIELDS = [
  'part_number', 'alt_part_numbers', 'name', 'categories', 'description', 'compatibility',
  'compatibility_other', 'original_finish', 'production_country', 'rarity',
] as const;
export type PartField = (typeof PART_FIELDS)[number];

export const STALE_VALUATION_YEARS = 2;

export const isCategory = (v: unknown): v is Category => (CATEGORIES as readonly unknown[]).includes(v);
export const isRarity = (v: unknown): v is Rarity => (RARITIES as readonly unknown[]).includes(v);
export const isMachine = (v: unknown): v is Machine => (MACHINES as readonly unknown[]).includes(v);
