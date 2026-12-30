import { describe, expect, it } from 'vitest';
import { shareImage } from '../../app/utils/shareImage';

const base = 'https://image.example.test';
describe('shareImage', () => {
  it('shapes our own photos into a card', () => {
    expect(shareImage(`${base}/sources/a.webp`, base)).toMatch(/^https:\/\/image\.example\.test\/cdn-cgi\/image\/width=1200,height=630,.*\/sources\/a\.webp$/);
  });
  it('leaves everything else to the site card', () => {
    for (const url of [null, undefined, 'https://cdn.shopify.com/a.jpg', `${base}.evil.test/a.jpg`]) expect(shareImage(url, base)).toBeUndefined();
    expect(shareImage('/a.jpg', '')).toBeUndefined();
  });
});
