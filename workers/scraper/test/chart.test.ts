import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseChart, parsePartNumbers, decodeEntities, CHART_URL } from '../src/modules/featherweight-chart';

const html = readFileSync(new URL('./fixtures/chart-sample.html', import.meta.url), 'utf8');

describe('parseChart', () => {
  const parts = parseChart(html, CHART_URL);

  it('finds every card and skips the container', () => {
    expect(parts.map((p) => p.name)).toEqual(['Presser Foot', 'Binder & Guide', 'Oil Can', 'Embroidery Set', 'Carry Case', 'Case Key']);
  });
  it('reads part numbers', () => {
    expect(parts[0]).toMatchObject({ partNumber: '45321', altPartNumbers: [] });
    expect(parts[1]).toMatchObject({ partNumber: '36594', altPartNumbers: ['121464'] });
    expect(parts[2]!.partNumber).toBeNull();
    expect(parts[3]).toMatchObject({ partNumber: '121079', altPartNumbers: ['120987'] });
    expect(parts[4]!.partNumber).toBeNull();
  });
  it('maps categories and scarcity', () => {
    expect(parts[0]!.categories).toEqual(['Common Basic']);
    expect(parts[1]!.categories).toEqual(['Fashion Aid', 'Mechanical']);
    expect(parts[1]!.rarity).toBe('Scarce');
    expect(parts[2]!.categories).toEqual(['Collectable', 'Accessory']);
    expect(parts[3]!.categories).toEqual(['Fashion Aid', 'Embroidery', 'Set']);
    expect(parts[0]!.rarity).toBeNull();
  });
  it('reads cards that are one big link, and full-size photos', () => {
    expect(parts[5]).toMatchObject({ url: 'https://singer-featherweight.com/products/example-key', image: 'https://cdn.shopify.com/s/files/1/example/Key.jpg?34' });
    expect(parts[2]!.image).toBe('https://cdn.shopify.com/s/files/1/example/Oil_Can.jpg?12');
    expect(parts[4]!.image).toBeNull(); // not the next card's
  });
  it('builds absolute links and stable ids', () => {
    expect(parts[0]!.url).toBe('https://singer-featherweight.com/products/example-foot');
    expect(parts[2]!.url).toBe(CHART_URL);
    expect(parts[1]!.externalId).toBe('binder-guide');
  });
});

describe('helpers', () => {
  it('parses numbers out of messy labels', () => {
    expect(parsePartNumbers('No. 160845, 160846')).toEqual(['160845', '160846']);
    expect(parsePartNumbers('No. 121387 (Attachment) 121392 (Throat Plate)')).toEqual(['121387', '121392']);
    expect(parsePartNumbers('No. NA-2179')).toEqual(['NA-2179']);
  });
  it('decodes entities once', () => {
    expect(decodeEntities('Tom &amp;amp; Jerry &rsquo;s')).toBe('Tom &amp; Jerry ’s');
  });
});
