import type { H3Event } from 'h3';

/** Where our stored photos are served from. A shop photo we have not copied yet still shows from the shop. */
export const photoBase = (event: H3Event) => String(useRuntimeConfig(event).public.r2PublicBaseUrl ?? '');

/** Part id → URL of the photo that stands for the part: the first approved member photo, else a shop's. */
export async function partCovers(event: H3Event): Promise<Record<string, string>> {
  const base = photoBase(event);
  const rows = await useSql(event)`
    select id, coalesce(
      (select ${base}::text || '/' || ph.r2_key from part_photos ph where ph.part_id = parts.id and ph.approved_at is not null
        order by ph.approved_at, ph.id limit 1),
      (select coalesce(${base}::text || '/' || s.r2_key, s.image_url) from part_shop_photos s where s.part_id = parts.id
        order by s.source, s.external_id limit 1)) as url
    from parts`;
  return Object.fromEntries(rows.filter((r) => r.url).map((r) => [r.id, r.url]));
}
