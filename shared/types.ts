import type { Category, ContributionStatus, Machine, PartField, Rarity } from './constants';

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  is_public: boolean;
  role: 'user' | 'admin';
  created_at: string;
}

export interface Entry {
  id: string;
  user_id: string;
  part_id: string | null;
  part_number: string | null;
  name: string;
  part_type: string | null;
  categories: Category[];
  description: string | null;
  compatibility: Machine[];
  compatibility_other: string | null;
  original_finish: string | null;
  additional_finish: string | null;
  notes: string | null;
  rarity: Rarity | null;
  with_original_box: boolean;
  production_country: string | null;
  created_at: string;
  updated_at: string;
}

export type EntryRowInput = Omit<Entry, 'id' | 'user_id' | 'created_at' | 'updated_at'>;

export interface Valuation {
  id: string;
  entry_id?: string;
  amount: number | string; // Postgres numeric may arrive as a string
  currency: string;
  valued_on: string; // YYYY-MM-DD
  note?: string | null;
  created_at: string;
}

export interface EntryPhoto {
  id: string;
  entry_id?: string;
  r2_key: string;
  sort_order: number;
  caption?: string | null;
}

export interface EntryDocument {
  id: string;
  entry_id: string;
  r2_key: string;
  filename: string;
  mime: string;
  size_bytes: number;
  created_at: string;
}

export interface EntryLink {
  id: string;
  entry_id: string;
  linked_entry_id: string;
  note: string | null;
}

export interface EntryWithRelations extends Entry {
  valuations: Valuation[];
  entry_photos: EntryPhoto[];
  part_photo?: string | null; // URL of the linked part's photo, shown while the entry has none of its own
  studio_collection_entries: { collection_id: string }[];
}

export interface StudioCollection {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
  studio_collection_entries: { entry_id: string; sort_order: number }[];
}

export interface WishlistItem {
  id: string;
  user_id: string;
  part_id: string | null;
  name: string;
  part_number: string | null;
  target_price: number | string | null;
  notes: string | null;
  priority: 1 | 2 | 3;
  photo_key: string | null;
  created_at: string;
}

export interface Part {
  id: string;
  part_number: string | null;
  alt_part_numbers: string[];
  name: string;
  categories: Category[];
  description: string | null;
  compatibility: Machine[];
  compatibility_other: string | null;
  original_finish: string | null;
  production_country: string | null;
  rarity: Rarity | null;
  updated_at: string;
}

export type PartSummary = Pick<Part, 'id' | 'part_number' | 'alt_part_numbers' | 'name' | 'categories' | 'compatibility' | 'rarity'> & { photo_key: string | null; shop_photo: string | null };

export interface PartPhoto {
  id: string;
  r2_key: string;
  username: string | null;
  credit: string | null;
  credit_url: string | null;
}

export interface ShopPhoto {
  source: string;
  image_url: string;
  url: string; // the listing or chart it comes from
}

export interface PartSource {
  id: string;
  source: string;
  url: string;
  title: string | null;
  variants: { title: string | null; sku: string | null; price: number | null; available: boolean | null; matched: boolean }[] | null;
  retail_price: number | string | null;
  currency: string;
  last_seen_at: string;
}

export type ProposedPart = Partial<Record<PartField, unknown>>;

export interface PartContribution {
  id: string;
  user_id: string;
  part_id: string | null;
  proposed: ProposedPart;
  note: string | null;
  status: ContributionStatus;
  review_note: string | null;
  created_at: string;
}
