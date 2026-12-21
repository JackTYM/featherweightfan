import type { PriceListing } from '../types';

export interface ShopifyVariant { id: number; sku: string | null; price: string }
export interface ShopifyProduct { id: number; handle: string; title: string; variants: ShopifyVariant[] }

/** Singer part numbers in a SKU. House SKUs (repro "PAR-", vendor "P60…", kits) yield nothing. */
export function normalizeSku(sku: string, skipPrefixes: readonly string[]): string[] {
  const out: string[] = [];
  for (const raw of sku.split('/')) {
    const s = raw.trim();
    if (!s || skipPrefixes.some((p) => s.toUpperCase().startsWith(p.toUpperCase()))) continue;
    const m = s.replace(/^pd60-/i, '').match(/^(\d{4,6})(?:-[A-Za-z0-9]+)?$/);
    if (m) out.push(m[1]!);
  }
  return [...new Set(out)];
}

export function parseShopifyProducts(products: ShopifyProduct[], baseUrl: string, skipPrefixes: readonly string[]): PriceListing[] {
  const listings: PriceListing[] = [];
  for (const p of products) {
    if (/not for (the )?featherweight/i.test(p.title)) continue;
    const partNumbers = [...new Set(p.variants.flatMap((v) => (v.sku ? normalizeSku(v.sku, skipPrefixes) : [])))];
    if (partNumbers.length === 0) continue;
    const prices = p.variants.map((v) => Number(v.price)).filter((n) => Number.isFinite(n) && n > 0);
    listings.push({
      externalId: String(p.id),
      url: `${baseUrl}/products/${p.handle}`,
      partNumbers,
      retailPrice: prices.length ? Math.min(...prices) : null,
      currency: 'USD',
    });
  }
  return listings;
}
