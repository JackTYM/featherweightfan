import { isUuid } from '#shared/ids';

/** Rejects a pending photo or takes down an approved one: the file goes first, so a failure leaves the row to retry. */
export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  const id = getRouterParam(event, 'id');
  if (!isUuid(id)) throw createError({ statusCode: 404, message: 'Photo not found.' });
  const sql = useSql(event);
  const [photo] = await sql`select r2_key from part_photos where id = ${id}`;
  if (!photo) throw createError({ statusCode: 404, message: 'Photo not found.' });
  const r2 = useR2(event);
  const res = await r2.client.fetch(r2.objectUrl(photo.r2_key), { method: 'DELETE' });
  if (!res.ok && res.status !== 404) throw createError({ statusCode: 502, message: `Storage refused the delete (${res.status}).` });
  await sql`delete from part_photos where id = ${id}`;
  return { ok: true };
});
