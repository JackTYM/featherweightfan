import { chartModule } from './modules/featherweight-chart';
import { imagesModule } from './modules/images';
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
    batches: 6,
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
  imagesModule,
];

/**
 * One job per Worker invocation: Cloudflare's free plan allows 50 subrequests (including redirects) in each.
 * In order, because the chart has to come first.
 */
export const jobs = modules.filter((m) => m.enabled).flatMap((m) => Array.from({ length: m.batches }, (_, batch) => ({ module: m, batch })));

/** Runs one job; a failure is reported in the result, never thrown. */
export async function runJob(env: Env, index: number): Promise<SourceRunResult> {
  const { module, batch } = jobs[index]!;
  const started = Date.now();
  let r: SourceRunResult;
  try {
    r = await module.run(env, batch);
  } catch (e) {
    r = { source: module.name, found: 0, added: 0, updated: 0, errors: [(e as Error).message] };
  }
  console.log(JSON.stringify({ event: 'scrape-job', job: index, batch, ...r, ms: Date.now() - started }));
  return r;
}
