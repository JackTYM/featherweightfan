import type { Category, Machine } from '../../../shared/constants';

export interface ChartPart {
  externalId: string;
  url: string;
  image: string | null;
  partNumber: string | null;
  altPartNumbers: string[];
  name: string;
  categories: Category[];
  rarity: 'Scarce' | null;
}

export interface ListingVariant {
  title: string | null; // null when the product has a single, unnamed option
  sku: string | null;
  price: number | null;
  available: boolean | null; // null when the shop does not say
  partNumbers: string[];
  image: string | null; // only when the shop pictures this option separately
}

export interface ShopListing {
  externalId: string;
  url: string;
  title: string;
  image: string | null;
  variants: ListingVariant[];
  machines: Machine[]; // from the product as a whole; a variant that names machines overrides this
}

/** A catalogue part as the matcher needs it. */
export interface KnownPart {
  id: string;
  partNumbers: string[];
  chartUrl: string | null;
}

/** One part_sources row. */
export interface ListingRow {
  part_id: string;
  external_id: string;
  url: string;
  title: string;
  image_url: string | null;
  retail_price: number | null;
  variants: { title: string | null; sku: string | null; price: number | null; available: boolean | null; matched: boolean }[];
  machines: Machine[]; // empty = do not touch the part's compatibility
}

export interface SourceRunResult {
  source: string;
  found: number;
  added: number;
  updated: number;
  errors: string[];
}

export interface Env {
  DATABASE_URL: string;
  SCRAPER_RUN_TOKEN: string;
  IMAGES: R2Bucket;
}

export interface ScraperModule {
  name: string;
  enabled: boolean;
  batches: number;
  run(env: Env, batch: number): Promise<SourceRunResult>;
}
