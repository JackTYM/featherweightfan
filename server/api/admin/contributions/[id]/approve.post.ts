import { isUuid } from '#shared/ids';
import { validateProposed } from '#shared/contributions';

export default defineEventHandler(async (event) => {
  const adminId = await requireAdmin(event);
  const id = getRouterParam(event, 'id');
  if (!isUuid(id)) throw createError({ statusCode: 404, message: 'Suggestion not found.' });
  const { note } = (await readBody<{ note?: string }>(event)) ?? {};
  const sql = useSql(event);
  const [c] = await sql`select part_id, proposed from part_contributions where id = ${id} and status = 'pending'`;
  if (!c) throw createError({ statusCode: 404, message: 'Suggestion not found or already reviewed.' });
  const v = validateProposed(c.proposed, c.part_id === null);
  if (!v.ok) throw createError({ statusCode: 400, message: `This suggestion cannot be applied: ${v.error}` });
  const [row] = await sql`
    select public.approve_contribution(${id}, ${adminId}, ${note?.trim() || null}, ${JSON.stringify(v.value)}::jsonb) as part_id`;
  return { partId: row!.part_id as string };
});
