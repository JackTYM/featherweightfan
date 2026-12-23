import { MACHINES, type Machine } from '../../../shared/constants';
import type { KnownPart, ListingRow, ShopListing } from './types';

/**
 * Pairs listings with parts, by Singer part number or because the identification chart links the part to that
 * product (`chartLinks`: chart URL -> product id). The price is the one for this part's own option. When the
 * options differ in price and none carries the part's number it stays null, rather than guess.
 */
export function matchListings(parts: KnownPart[], listings: ShopListing[], chartLinks: Map<string, string>): ListingRow[] {
  const rows: ListingRow[] = [];
  for (const part of parts) {
    const chartProduct = part.chartUrl ? chartLinks.get(part.chartUrl) : undefined;
    for (const l of listings) {
      const isMatch = l.variants.map((v) => v.partNumbers.some((n) => part.partNumbers.includes(n)));
      const linked = chartProduct === l.externalId;
      if (!linked && !isMatch.includes(true)) continue;

      const matched = l.variants.filter((_, i) => isMatch[i]);
      const prices = (matched.length ? matched : l.variants).flatMap((v) => (v.price === null ? [] : [v.price]));
      const lowest = prices.length ? Math.min(...prices) : null;
      rows.push({
        part_id: part.id,
        external_id: l.externalId,
        url: l.url,
        title: l.title,
        image_url: matched.find((v) => v.image)?.image ?? l.image,
        retail_price: matched.length || lowest === Math.max(...prices) ? lowest : null,
        variants: l.variants.map(({ title, sku, price, available }, i) => ({ title, sku, price, available, matched: isMatch[i]! })),
        machines: linked ? listingMachines(l, isMatch) : [],
      });
    }
  }
  return rows;
}

function listingMachines(l: ShopListing, isMatch: boolean[]) {
  const named = l.variants.map((v) => machinesIn(v.title ?? ''));
  if (!named.some((m) => m.length)) return l.machines;
  return MACHINES.filter((m) => named.some((n, i) => isMatch[i] && n.includes(m)));
}

/** Featherweight models named in a text. A bare "221" covers the 221K and 221J, the same machine built elsewhere. */
export function machinesIn(text: string): Machine[] {
  const found = new Set<Machine>();
  for (const [m] of text.matchAll(/\b(?:221[KJ]?|222K?)\b/gi)) {
    const model = m.toUpperCase();
    if (model === '221') for (const x of ['221', '221K', '221J'] as const) found.add(x);
    else found.add(model === '222' ? '222K' : (model as Machine));
  }
  return MACHINES.filter((m) => found.has(m));
}

/** Models a product description says the part fits. Sentences with a negation are ignored. */
export function machinesFromDescription(html: string): Machine[] {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/i\.e\./g, 'ie');
  const claims = text.split(/[.!?]\s/).filter((s) => /\b(?:fits?|compatible)\b/i.test(s) && !/\b(?:not|except|cannot)\b|n[’']t\b/i.test(s));
  return machinesIn(claims.join(' '));
}
