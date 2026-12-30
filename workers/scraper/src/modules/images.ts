import { neon } from '@neondatabase/serverless';
import { USER_AGENT } from '../http';
import type { ScraperModule } from '../types';

const BATCH = 40; // the free plan allows 50 subrequests per invocation; the database needs two
const EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' };

/** Copies the photos shown from sources into our bucket, so pages never load them from the shops. Runs after the shops. */
export const imagesModule: ScraperModule = {
  name: 'images',
  enabled: true,
  batches: 3,
  async run(env) {
    const sql = neon(env.DATABASE_URL);
    const rows = await sql`select distinct image_url from part_shop_photos where r2_key is null order by image_url limit ${BATCH}`;
    const errors: string[] = [];
    const copied: { url: string; r2_key: string }[] = [];
    for (const { image_url: url } of rows) {
      try {
        // Shopify's CDN resizes; nothing on the site is shown wider than this.
        const src = url.startsWith('https://cdn.shopify.com/') ? `${url}${url.includes('?') ? '&' : '?'}width=1600` : url;
        const res = await fetch(src, { headers: { 'user-agent': USER_AGENT, accept: 'image/jpeg,image/png,image/webp' } });
        const type = (res.headers.get('content-type') ?? '').split(';')[0]!.trim();
        if (!res.ok || !EXTENSIONS[type]) throw new Error(`${res.status} ${type}`);
        const r2_key = `sources/${await sha256(url)}.${EXTENSIONS[type]}`;
        await env.IMAGES.put(r2_key, await res.arrayBuffer(), { httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' } });
        copied.push({ url, r2_key });
      } catch (e) {
        errors.push(`${url}: ${(e as Error).message}`);
      }
    }
    if (copied.length) {
      await sql`insert into source_images (url, r2_key)
        select url, r2_key from jsonb_to_recordset(${JSON.stringify(copied)}::jsonb) as x(url text, r2_key text)
        on conflict (url) do update set r2_key = excluded.r2_key, copied_at = now()`;
    }
    return { source: 'images', found: rows.length, added: copied.length, updated: 0, errors };
  },
};

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
