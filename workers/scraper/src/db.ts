import { neon } from '@neondatabase/serverless';
import type { ChartPart, KnownPart, ListingRow } from './types';

export async function writeChartParts(databaseUrl: string, source: string, items: ChartPart[]) {
  const sql = neon(databaseUrl);
  const payload = items.map((i) => ({
    external_id: i.externalId, url: i.url, image_url: i.image, part_number: i.partNumber, alt_part_numbers: i.altPartNumbers,
    name: i.name, categories: i.categories, rarity: i.rarity,
  }));
  const [row] = await sql`select public.upsert_chart_parts(${source}, ${JSON.stringify(payload)}::jsonb) as r`;
  return row!.r as { added: number; updated: number };
}

export async function readKnownParts(databaseUrl: string): Promise<KnownPart[]> {
  const sql = neon(databaseUrl);
  const rows = await sql`
    select p.id, array_remove(p.part_number || p.alt_part_numbers, null) as part_numbers,
           (select s.url from part_sources s where s.part_id = p.id and s.source = 'featherweight-shop-chart' limit 1) as chart_url
    from parts p order by p.id`;
  return rows.map((r) => ({ id: r.id, partNumbers: r.part_numbers, chartUrl: r.chart_url }));
}

export async function writeListings(databaseUrl: string, source: string, rows: ListingRow[]) {
  const sql = neon(databaseUrl);
  const [row] = await sql`select public.attach_shop_listings(${source}, ${JSON.stringify(rows)}::jsonb) as r`;
  return row!.r as { linked: number };
}
