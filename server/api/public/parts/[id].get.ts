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
  setHeader(event, 'cache-control', 'public, max-age=300');
  return { part, sources };
});
