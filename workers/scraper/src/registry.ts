import { chartModule } from './modules/featherweight-chart';
import { createShopifyModule } from './modules/shopify';
import type { Env, ScraperModule, SourceRunResult } from './types';

// Order matters: the chart creates parts; the shops only attach prices to existing parts.
export const modules: ScraperModule[] = [
  chartModule,
  createShopifyModule({
    name: 'featherweight-shop',
    baseUrl: 'https://singer-featherweight.com',
    collections: ['all-vintage-original-parts', 'attachments', 'collectors-corner'],
    skipPrefixes: ['PAR-', 'ACC-', 'COL-', 'BOO-'],
    enabled: true,
  }),
  createShopifyModule({
    name: 'vintage-singer-parts',
    baseUrl: 'https://www.vintagesingerparts.com',
    collections: ['singer-221-featherweight-parts-the-most-iconic-portable-sewing-machine'],
    skipPrefixes: [],
    enabled: true,
  }),
  createShopifyModule({
    name: 'sewing-machines-plus',
    baseUrl: 'https://sewingmachinesplus.com',
    collections: ['featherweight-parts'],
    skipPrefixes: [],
    enabled: true, // robots.txt checked 2026-12-21 (Task 25 Step 5): User-agent: * does not disallow /collections/<handle>/products.json
  }),
];

/** Runs enabled sources in order (or just `only`, even if disabled). One failure never stops the rest. */
export async function runAll(env: Env, only?: string): Promise<SourceRunResult[]> {
  const results: SourceRunResult[] = [];
  for (const m of modules) {
    if (only ? m.name !== only : !m.enabled) continue;
    const started = Date.now();
    let r: SourceRunResult;
    try {
      r = await m.run(env);
    } catch (e) {
      r = { source: m.name, found: 0, added: 0, updated: 0, errors: [(e as Error).message] };
    }
    results.push(r);
    console.log(JSON.stringify({ event: 'scrape-source', ...r, ms: Date.now() - started }));
  }
  return results;
}
