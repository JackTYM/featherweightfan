import { describe, expect, it } from 'vitest';
import { machinesFromDescription, machinesIn, matchListings } from '../src/match';
import { toListing } from '../src/modules/shopify';

const BASE = 'https://shop.example';
const shirring = toListing({
  id: 1, handle: 'shirring-plate', title: 'Shirring Plate, Vintage Singer', variants: [
    { id: 1, title: 'Singer 221, 222', sku: '121170', price: '139.95', available: false },
    { id: 2, title: 'Singer 66, 99, 185, 192', sku: '35960', price: '99.95', available: false },
  ],
}, BASE, []);
const patterns = toListing({
  id: 2, handle: 'patterns', title: 'Stitch Patterns', body_html: '<p>Fits the 221 and 222K.</p>', variants: [
    { id: 1, title: 'Red', sku: 'COL-RED', price: '37.95', available: true },
    { id: 2, title: 'White', sku: 'COL-WHI', price: '89.95', available: false },
  ],
}, BASE, ['COL-']);
const part = (over = {}) => ({ id: 'p', partNumbers: ['121170'], chartUrl: null, ...over });

describe('matchListings', () => {
  it('prices a part by its own option, not the cheapest one', () => {
    const [row] = matchListings([part()], [shirring], new Map());
    expect(row!.retail_price).toBe(139.95);
    expect(row!.variants.map((v) => v.matched)).toEqual([true, false]);
  });
  it('follows the chart link when no SKU matches, and leaves an ambiguous price empty', () => {
    const url = `${BASE}/products/old-handle`;
    const [row] = matchListings([part({ partNumbers: ['161004'], chartUrl: url })], [shirring, patterns], new Map([[url, '2']]));
    expect(row).toMatchObject({ external_id: '2', retail_price: null, machines: ['221', '221K', '221J', '222K'] });
  });
  it('takes compatibility from the matched option only', () => {
    const url = `${BASE}/products/shirring-plate`;
    const links = new Map([[url, '1']]);
    expect(matchListings([part({ chartUrl: url })], [shirring], links)[0]!.machines).toEqual(['221', '221K', '221J', '222K']);
    expect(matchListings([part({ partNumbers: ['35960'], chartUrl: url })], [shirring], links)[0]!.machines).toEqual([]);
  });
  it("prefers the matched option's photo over the product's first one", () => {
    const gripper = toListing({
      id: 3, handle: 'g', title: 'Gripper', images: [{ src: '//cdn.example/main.jpg' }], variants: [
        { id: 1, title: 'Swivel', sku: '121170', price: '5', featured_image: { src: 'https://cdn.example/swivel.jpg' } },
        { id: 2, title: 'Fixed', sku: '35960', price: '4' },
      ],
    }, BASE, []);
    const image = (n: string) => matchListings([part({ partNumbers: [n] })], [gripper], new Map())[0]!.image_url;
    expect(image('121170')).toBe('https://cdn.example/swivel.jpg');
    expect(image('35960')).toBe('https://cdn.example/main.jpg');
  });
  it('ignores unrelated listings', () => {
    expect(matchListings([part({ partNumbers: [] })], [shirring, patterns], new Map())).toEqual([]);
  });
});

describe('machines', () => {
  it('reads model names', () => {
    expect(machinesIn('Darning Foot for the 222K')).toEqual(['222K']);
    expect(machinesIn('No. 121221')).toEqual([]);
  });
  it('ignores negated sentences', () => {
    expect(machinesFromDescription('<p>Fits the Singer Featherweight 221. It will not fit the 222K.</p>')).toEqual(['221', '221K', '221J']);
  });
});
