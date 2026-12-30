import { isUuid } from '#shared/ids';

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id');
  if (!isUuid(id)) throw createError({ statusCode: 404, message: 'Part not found.' });
  const sql = useSql(event);
  const [part] = await sql`
    select id, part_number, alt_part_numbers, name, categories::text[] as categories, description,
           compatibility::text[] as compatibility, compatibility_other, original_finish,
           production_country, rarity, updated_at
    from parts where id = ${id}`;
  if (!part) throw createError({ statusCode: 404, message: 'Part not found.' });
  const sources = await sql`
    select id, source, url, title, variants, retail_price, currency, last_seen_at
    from part_sources where part_id = ${id} order by source`;
  const photos = await sql`
    select ph.id, ph.r2_key, pr.username, ph.credit, ph.credit_url
    from part_photos ph left join profiles pr on pr.id = ph.user_id
    where ph.part_id = ${id} and ph.approved_at is not null order by ph.approved_at, ph.id`;
  const shopPhotos = await sql`
    select source, coalesce(${photoBase(event)}::text || '/' || r2_key, image_url) as image_url, url from part_shop_photos where part_id = ${id} order by source, external_id`;
  setHeader(event, 'cache-control', 'public, max-age=300');
  return { part, sources, photos, shopPhotos };
});
