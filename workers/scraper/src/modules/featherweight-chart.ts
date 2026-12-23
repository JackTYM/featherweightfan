import type { Category } from '../../../../shared/constants';
import { writeChartParts } from '../db';
import { politeFetch } from '../http';
import type { ChartPart, ScraperModule } from '../types';

export const CHART_URL = 'https://singer-featherweight.com/blogs/schoolhouse/vintage-singer-attachments-accessories';

// data-cat keyword -> our category. Order here is the order categories are stored in.
const CATEGORY_KEYWORDS: [RegExp, Category][] = [
  [/\bcommon basic\b/, 'Common Basic'],
  [/\bindividual spare\b/, 'Individual Spare'],
  [/\bfashion aid\b/, 'Fashion Aid'],
  [/\bembroidery\b/, 'Embroidery'],
  [/\bmechanical\b/, 'Mechanical'],
  [/\bcollectible\b/, 'Collectable'],
  [/\baccessory\b/, 'Accessory'],
  [/\bset\b/, 'Set'],
];

export function decodeEntities(s: string): string {
  return s
    .replace(/&rsquo;|&#8217;/g, '’')
    .replace(/&lsquo;|&#8216;/g, '‘')
    .replace(/&quot;|&#34;/g, '"')
    .replace(/&#39;|&#039;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&amp;/g, '&'); // last, so "&amp;rsquo;" is not decoded twice
}

export function parsePartNumbers(label: string): string[] {
  const found = label.match(/\b(?:\d{4,6}|[A-Z]{2}-\d{3,5})\b/g) ?? [];
  return [...new Set(found)];
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function parseChart(html: string, pageUrl: string): ChartPart[] {
  const origin = new URL(pageUrl).origin;
  const seen = new Set<string>();
  const parts: ChartPart[] = [];
  // A card is a <div>, or an <a> when the whole card is one link.
  for (const block of html.split(/<(?=(?:div|a) class="card[ "])/).slice(1)) {
    const cat = block.match(/^[^>]*data-cat="([^"]*)"/)?.[1];
    const rawName = block.match(/class="nm">([^<]*)</)?.[1];
    if (!cat || !rawName) continue; // anything that is not an item card
    const name = decodeEntities(rawName).trim();
    const numbers = parsePartNumbers(decodeEntities(block.match(/class="pn">([^<]*)</)?.[1] ?? ''));
    const href = (block.match(/^a [^>]*href="([^"]+)"/) ?? block.match(/class="card-l" href="([^"]+)"/))?.[1];
    const image = block.match(/<img src="(https:[^"]+)"/)?.[1];
    let externalId = slugify(name);
    if (seen.has(externalId)) externalId = `${externalId}-${numbers[0] ?? 2}`;
    seen.add(externalId);
    parts.push({
      externalId,
      url: href ? new URL(href, origin).toString() : pageUrl,
      image: image?.replace(/_compact(?=\.\w+(?:\?|$))/, '') ?? null, // the full-size file
      partNumber: numbers[0] ?? null,
      altPartNumbers: numbers.slice(1),
      name,
      categories: CATEGORY_KEYWORDS.filter(([re]) => re.test(cat)).map(([, c]) => c),
      rarity: /\bscarce\b/.test(cat) ? 'Scarce' : null,
    });
  }
  return parts;
}

export const chartModule: ScraperModule = {
  name: 'featherweight-shop-chart',
  enabled: true,
  batches: 1,
  async run(env) {
    const html = await (await politeFetch(CHART_URL)).text();
    const items = parseChart(html, CHART_URL);
    if (items.length === 0) throw new Error('Chart parsed to 0 items; the page layout has probably changed.');
    const missed = (html.match(/class="nm"/g)?.length ?? 0) - items.length;
    const { added, updated } = await writeChartParts(env.DATABASE_URL, 'featherweight-shop-chart', items);
    return { source: 'featherweight-shop-chart', found: items.length, added, updated, errors: missed ? [`${missed} chart cards could not be read`] : [] };
  },
};
