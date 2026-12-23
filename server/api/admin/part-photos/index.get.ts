export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  const rows = await useSql(event)`
    select ph.id, ph.part_id, ph.r2_key, ph.created_at, p.name as part_name, p.part_number, pr.username
    from part_photos ph
    join parts p on p.id = ph.part_id
    left join profiles pr on pr.id = ph.user_id
    where ph.approved_at is null
      and ph.created_at < now() - interval '5 minutes' -- until then the upload link still works and could swap the file
    order by ph.created_at
    limit 200`;
  return { items: rows };
});
