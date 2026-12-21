import { isUuid } from '#shared/ids';

export default defineEventHandler(async (event) => {
  const adminId = await requireAdmin(event);
  const id = getRouterParam(event, 'id');
  if (!isUuid(id)) throw createError({ statusCode: 404, message: 'Suggestion not found.' });
  const { note } = (await readBody<{ note?: string }>(event)) ?? {};
  if (note !== undefined && note !== null && (typeof note !== 'string' || note.length > 2000)) {
    throw createError({ statusCode: 400, message: 'The note must be text of at most 2000 characters.' });
  }
  const rows = await useSql(event)`
    update part_contributions
       set status = 'rejected', reviewed_by = ${adminId}, reviewed_at = now(), review_note = ${note?.trim() || null}
     where id = ${id} and status = 'pending'
    returning id`;
  if (rows.length === 0) throw createError({ statusCode: 404, message: 'Suggestion not found or already reviewed.' });
  return { ok: true };
});
