import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { normalizeSku, parseShopifyProducts, type ShopifyProduct } from '../src/modules/shopify';

const { products } = JSON.parse(readFileSync(new URL('./fixtures/shopify-sample.json', import.meta.url), 'utf8')) as { products: ShopifyProduct[] };
const SKIP = ['PAR-', 'ACC-', 'COL-', 'BOO-'];

describe('normalizeSku', () => {
  it('keeps Singer numbers and strips suffixes and prefixes', () => {
    expect(normalizeSku('45321', SKIP)).toEqual(['45321']);
    expect(normalizeSku('25527-Chr', SKIP)).toEqual(['25527']);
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

describe('parseShopifyProducts', () => {
  const listings = parseShopifyProducts(products, 'https://shop.example', SKIP);
  it('keeps only Featherweight products with Singer numbers', () => {
    expect(listings.map((l) => l.externalId)).toEqual(['1001', '1003', '1006']);
  });
  it('uses the lowest positive price and the product URL', () => {
    expect(listings[0]).toEqual({ externalId: '1001', url: 'https://shop.example/products/presser-foot-original', partNumbers: ['45321'], retailPrice: 24.95, currency: 'USD' });
    expect(listings[1]!.partNumbers).toEqual(['170167', '45924']);
    expect(listings[2]!.retailPrice).toBe(8.99);
  });
});
