import { likePattern, parsePartsQuery } from '#shared/partsQuery';

export default defineEventHandler(async (event) => {
  const query = parsePartsQuery(getQuery(event));
  const pattern = query.q ? likePattern(query.q) : null;
  const rows = await useSql(event)`
    select id, part_number, alt_part_numbers, name, categories::text[] as categories,
           compatibility::text[] as compatibility, rarity, count(*) over () as total,
           (select ph.r2_key from part_photos ph where ph.part_id = parts.id and ph.approved_at is not null
             order by ph.approved_at, ph.id limit 1) as photo_key,
           (select coalesce(${photoBase(event)}::text || '/' || s.r2_key, s.image_url) from part_shop_photos s where s.part_id = parts.id
             order by s.source, s.external_id limit 1) as shop_photo
    from parts
    where (${pattern}::text is null
           or name ilike ${pattern} or part_number ilike ${pattern}
           or ${query.q}::text = any(alt_part_numbers))
      and (${query.category}::category is null or ${query.category}::category = any(categories))
      and (${query.machine}::machine is null or ${query.machine}::machine = any(compatibility))
      and (${query.rarity}::rarity is null or rarity = ${query.rarity}::rarity)
    order by name, part_number, id
    limit ${query.limit} offset ${query.offset}`;
  setHeader(event, 'cache-control', 'public, max-age=300');
  const total = rows.length ? Number(rows[0]!.total) : 0;
  return { items: rows.map(({ total: _t, ...part }) => part), total };
});
