import type { Category } from '../../../shared/constants';

export interface ChartPart {
  externalId: string;
  url: string;
  partNumber: string | null;
  altPartNumbers: string[];
  name: string;
  categories: Category[];
  rarity: 'Scarce' | null;
}

export interface PriceListing {
  externalId: string;
  url: string;
  partNumbers: string[];
  retailPrice: number | null;
  currency: string;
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
}

export interface ScraperModule {
  name: string;
  enabled: boolean;
  run(env: Env): Promise<SourceRunResult>;
}
