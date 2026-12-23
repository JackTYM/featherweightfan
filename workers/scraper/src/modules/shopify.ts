import { readKnownParts, writeListings } from '../db';
import { politeFetch } from '../http';
import { machinesFromDescription, machinesIn, matchListings } from '../match';
import type { ScraperModule, ShopListing, SourceRunResult } from '../types';

export interface ShopifyVariant { id: number; title?: string; sku: string | null; price: string; available?: boolean; featured_image?: { src: string } | null }
export interface ShopifyProduct { id: number; handle: string; title: string; body_html?: string; images?: { src: string }[]; variants: ShopifyVariant[] }

/** The product endpoint gives protocol-relative image links. */
const imageUrl = (image?: { src: string } | null) => image?.src.replace(/^\/\//, 'https://') ?? null;

/** Singer part numbers in a SKU. House SKUs (repro "PAR-", vendor "P60…", kits) yield nothing. */
export function normalizeSku(sku: string, skipPrefixes: readonly string[]): string[] {
  const out: string[] = [];
  for (const raw of sku.split('/')) {
    const s = raw.trim();
    if (!s || skipPrefixes.some((p) => s.toUpperCase().startsWith(p.toUpperCase()))) continue;
    const m = s.replace(/^pd60-/i, '').match(/^(\d{4,6})(?:-[A-Za-z0-9 ]+)*$/);
    if (m) out.push(m[1]!);
  }
  return [...new Set(out)];
}

export function toListing(p: ShopifyProduct, baseUrl: string, skipPrefixes: readonly string[]): ShopListing {
  const titleMachines = machinesIn(p.title);
  return {
    externalId: String(p.id),
    url: `${baseUrl}/products/${p.handle}`,
    title: p.title,
    image: imageUrl(p.images?.[0]),
    machines: titleMachines.length ? titleMachines : machinesFromDescription(p.body_html ?? ''),
    variants: p.variants.map((v) => ({
      title: !v.title || v.title === 'Default Title' ? null : v.title,
      sku: v.sku || null,
      price: Number(v.price) > 0 ? Number(v.price) : null,
      available: v.available ?? null,
      partNumbers: v.sku ? normalizeSku(v.sku, skipPrefixes) : [],
      image: imageUrl(v.featured_image),
    })),
  };
}

const isForFeatherweight = (p: ShopifyProduct) => !/not for (the )?featherweight/i.test(p.title);

/** /products/<handle>.js: like the feed, but with `description`, plain image links and prices in cents. */
async function fetchProduct(baseUrl: string, handle: string): Promise<ShopifyProduct> {
  const p = (await (await politeFetch(`${baseUrl}/products/${handle}.js`)).json()) as Omit<ShopifyProduct, 'variants' | 'images'> & {
    description: string;
    images: string[];
    variants: (Omit<ShopifyVariant, 'price'> & { price: number })[];
  };
  return { ...p, body_html: p.description, images: p.images.map((src) => ({ src })), variants: p.variants.map((v) => ({ ...v, price: String(v.price / 100) })) };
}

export interface ShopifySourceConfig {
  name: string;
  baseUrl: string;
  collections: string[];
  skipPrefixes: string[];
  enabled: boolean;
  /** Splits the parts over this many runs (default 1), for shops whose chart links need too many requests for one. */
  batches?: number;
}

const handleOf = (url: string) => new URL(url).pathname.match(/\/products\/([^/]+)/)?.[1];

export function createShopifyModule(cfg: ShopifySourceConfig): ScraperModule {
  return {
    name: cfg.name,
    enabled: cfg.enabled,
    batches: cfg.batches ?? 1,
    async run(env, batch) {
      const result: SourceRunResult = { source: cfg.name, found: 0, added: 0, updated: 0, errors: [] };
      const byHandle = new Map<string, ShopifyProduct>();
      for (const collection of cfg.collections) {
        try {
          for (let page = 1; page <= 20; page++) {
            const res = await politeFetch(`${cfg.baseUrl}/collections/${collection}/products.json?limit=250&page=${page}`);
            const { products } = (await res.json()) as { products: ShopifyProduct[] };
            if (!products?.length) break;
            for (const p of products) if (isForFeatherweight(p)) byHandle.set(p.handle, p);
          }
        } catch (e) {
          result.errors.push(`${collection}: ${(e as Error).message}`);
        }
      }

      // The identification chart links many parts straight to a product here. Its links are often old handles,
      // which only the normal product page redirects.
      const parts = (await readKnownParts(env.DATABASE_URL)).filter((_, i) => i % (cfg.batches ?? 1) === batch);
      const chartLinks = new Map<string, string>();
      for (const url of new Set(parts.map((p) => p.chartUrl))) {
        if (!url?.startsWith(`${cfg.baseUrl}/products/`)) continue;
        try {
          let handle = handleOf(url)!;
          if (!byHandle.has(handle)) {
            const page = await politeFetch(url);
            await page.body?.cancel();
            handle = handleOf(page.url) ?? handle;
          }
          if (!byHandle.has(handle)) byHandle.set(handle, await fetchProduct(cfg.baseUrl, handle));
          chartLinks.set(url, String(byHandle.get(handle)!.id));
        } catch (e) {
          result.errors.push(`${url}: ${(e as Error).message}`);
        }
      }

      const listings = [...byHandle.values()].map((p) => toListing(p, cfg.baseUrl, cfg.skipPrefixes));
      result.found = listings.length;
      const rows = matchListings(parts, listings, chartLinks);
      if (rows.length) result.updated = (await writeListings(env.DATABASE_URL, cfg.name, rows)).linked;
      return result;
    },
  };
}
