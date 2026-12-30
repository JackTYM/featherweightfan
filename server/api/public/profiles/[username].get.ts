export default defineEventHandler(async (event) => {
  const username = getRouterParam(event, 'username')?.toLowerCase();
  if (!username || !/^[a-z0-9-]{3,30}$/.test(username)) throw createError({ statusCode: 404, message: 'Collector not found.' });
  const sql = useSql(event);
  const [profile] = await sql`
    select id, username, display_name, avatar_url, bio from profiles
    where username = ${username} and is_public`;
  if (!profile) throw createError({ statusCode: 404, message: 'Collector not found.' });
  // Belt and braces next to the profiles_avatar_url_host CHECK: never hand out an avatar from another host.
  const imageBase = String(useRuntimeConfig(event).public.r2PublicBaseUrl ?? '');
  if (!imageBase || !String(profile.avatar_url ?? '').startsWith(`${imageBase}/`)) profile.avatar_url = null;

  // Notes, valuation notes and documents stay private even on a public profile.
  const entries = await sql`
    select e.id, e.user_id, e.part_id, e.part_number, e.name, e.part_type, e.categories::text[] as categories,
           e.description, e.compatibility::text[] as compatibility, e.compatibility_other, e.original_finish,
           e.additional_finish, null::text as notes, e.rarity, e.with_original_box, e.production_country,
           e.created_at, e.updated_at,
           coalesce((select json_agg(json_build_object('id', v.id, 'amount', v.amount, 'currency', v.currency,
                     'valued_on', v.valued_on, 'created_at', v.created_at))
                     from valuations v where v.entry_id = e.id), '[]'::json) as valuations,
           coalesce((select json_agg(json_build_object('id', p.id, 'r2_key', p.r2_key, 'sort_order', p.sort_order,
                     'caption', p.caption) order by p.sort_order)
                     from entry_photos p where p.entry_id = e.id), '[]'::json) as entry_photos,
           coalesce((select json_agg(json_build_object('collection_id', s.collection_id))
                     from studio_collection_entries s where s.entry_id = e.id), '[]'::json) as studio_collection_entries
    from entries e where e.user_id = ${profile.id}
    order by e.created_at desc`;
  if (entries.some((e) => e.part_id && !e.entry_photos.length)) {
    const covers = await partCovers(event);
    for (const e of entries) e.part_photo = covers[e.part_id] ?? null;
  }
  const collections = await sql`
    select c.id, c.user_id, c.name, c.description, c.created_at,
           coalesce((select json_agg(json_build_object('entry_id', s.entry_id, 'sort_order', s.sort_order) order by s.sort_order)
                     from studio_collection_entries s where s.collection_id = c.id), '[]'::json) as studio_collection_entries
    from studio_collections c where c.user_id = ${profile.id}
    order by c.created_at`;
  setHeader(event, 'cache-control', 'public, max-age=60');
  return { profile, entries, collections };
});