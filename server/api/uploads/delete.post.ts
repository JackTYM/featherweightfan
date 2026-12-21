import { isOwnedKey } from '#shared/uploads';

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event);
  const { key } = (await readBody<{ key?: string }>(event)) ?? {};
  if (typeof key !== 'string' || !isOwnedKey(userId, key)) {
    throw createError({ statusCode: 403, message: 'That file is not yours to delete.' });
  }
  const r2 = useR2(event);
  const res = await r2.client.fetch(r2.objectUrl(key), { method: 'DELETE' });
  if (!res.ok && res.status !== 404) {
    throw createError({ statusCode: 502, message: `Storage refused the delete (${res.status}).` });
  }
  return { ok: true };
});
