import { neon } from '@neondatabase/serverless';
import type { ChartPart, PriceListing } from './types';

export async function writeChartParts(databaseUrl: string, source: string, items: ChartPart[]) {
  const sql = neon(databaseUrl);
  const payload = items.map((i) => ({
    external_id: i.externalId, url: i.url, part_number: i.partNumber, alt_part_numbers: i.altPartNumbers,
    name: i.name, categories: i.categories, rarity: i.rarity,
  }));
  const [row] = await sql`select public.upsert_chart_parts(${source}, ${JSON.stringify(payload)}::jsonb) as r`;
  return row!.r as { added: number; updated: number };
}

export async function writePriceSources(databaseUrl: string, source: string, items: PriceListing[]) {
  const sql = neon(databaseUrl);
  const payload = items.map((i) => ({
    external_id: i.externalId, url: i.url, part_numbers: i.partNumbers, retail_price: i.retailPrice, currency: i.currency,
  }));
  const [row] = await sql`select public.attach_price_sources(${source}, ${JSON.stringify(payload)}::jsonb) as r`;
  return row!.r as { linked: number };
}
