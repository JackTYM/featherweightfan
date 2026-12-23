import { isUuid } from '#shared/ids';

// The presigned upload link lives 5 minutes. Approving sooner would let the uploader swap the file afterwards.
export default defineEventHandler(async (event) => {
  const adminId = await requireAdmin(event);
  const id = getRouterParam(event, 'id');
  if (!isUuid(id)) throw createError({ statusCode: 404, message: 'Photo not found.' });
  const rows = await useSql(event)`
    update part_photos set approved_at = now(), approved_by = ${adminId}
    where id = ${id} and approved_at is null and created_at < now() - interval '5 minutes' returning id`;
  if (rows.length === 0) throw createError({ statusCode: 404, message: 'Photo not found or already reviewed.' });
  return { ok: true };
});
