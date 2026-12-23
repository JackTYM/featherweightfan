import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { normalizeSku, toListing, type ShopifyProduct } from '../src/modules/shopify';

const { products } = JSON.parse(readFileSync(new URL('./fixtures/shopify-sample.json', import.meta.url), 'utf8')) as { products: ShopifyProduct[] };
const SKIP = ['PAR-', 'ACC-', 'COL-', 'BOO-'];

describe('normalizeSku', () => {
  it('keeps Singer numbers and strips suffixes and prefixes', () => {
    expect(normalizeSku('45321', SKIP)).toEqual(['45321']);
    expect(normalizeSku('25527-Chr', SKIP)).toEqual(['25527']);
    expect(normalizeSku('121318-SW-NOBOX', SKIP)).toEqual(['121318']);
    expect(normalizeSku('170167 / 45924', SKIP)).toEqual(['170167', '45924']);
    expect(normalizeSku('pd60-45785-10', SKIP)).toEqual(['45785']);
  });
  it('drops house SKUs', () => {
    expect(normalizeSku('PAR-45321-TFS', SKIP)).toEqual([]);
    expect(normalizeSku('P60221', SKIP)).toEqual([]);
    expect(normalizeSku('pd60-P60221NS', SKIP)).toEqual([]);
    expect(normalizeSku('CMSS-MK002', SKIP)).toEqual([]);
    expect(normalizeSku('Key-221', SKIP)).toEqual([]);
  });
});

describe('toListing', () => {
  it('keeps each option with its price, stock and Singer numbers', () => {
    const l = toListing(products[0]!, 'https://shop.example', SKIP);
    expect(l.url).toBe('https://shop.example/products/presser-foot-original');
    expect(l.variants[0]).toEqual({ title: null, sku: '45321', price: 24.95, available: null, partNumbers: ['45321'], image: null });
    expect(toListing(products[2]!, 'https://shop.example', SKIP).variants[0]!.partNumbers).toEqual(['170167', '45924']);
  });
  it('treats a zero price as unknown', () => {
    expect(toListing(products[4]!, 'https://shop.example', SKIP).variants[1]!.price).toBeNull();
  });
});
