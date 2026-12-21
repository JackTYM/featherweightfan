import { isUuid } from '#shared/ids';
import { validateProposed } from '#shared/contributions';

export default defineEventHandler(async (event) => {
  const adminId = await requireAdmin(event);
  const id = getRouterParam(event, 'id');
  if (!isUuid(id)) throw createError({ statusCode: 404, message: 'Suggestion not found.' });
  const { note } = (await readBody<{ note?: string }>(event)) ?? {};
  if (note !== undefined && note !== null && (typeof note !== 'string' || note.length > 2000)) {
    throw createError({ statusCode: 400, message: 'The note must be text of at most 2000 characters.' });
  }
  const sql = useSql(event);
  const [c] = await sql`select part_id, proposed from part_contributions where id = ${id} and status = 'pending'`;
  if (!c) throw createError({ statusCode: 404, message: 'Suggestion not found or already reviewed.' });
  const v = validateProposed(c.proposed, c.part_id === null);
  if (!v.ok) throw createError({ statusCode: 400, message: `This suggestion cannot be applied: ${v.error}` });
  let row;
  try {
    [row] = await sql`
      select public.approve_contribution(${id}, ${adminId}, ${note?.trim() || null}, ${JSON.stringify(v.value)}::jsonb) as part_id`;
  } catch (err) {
    if (/is not pending/.test(err instanceof Error ? err.message : '')) {
      throw createError({ statusCode: 409, message: 'This suggestion was already reviewed.' });
    }
    throw err;
  }
  return { partId: row!.part_id as string };
});
