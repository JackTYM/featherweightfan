import type { H3Event } from 'h3';

export async function requireAdmin(event: H3Event): Promise<string> {
  const userId = await requireUserId(event);
  const rows = await useSql(event)`select role from profiles where id = ${userId}`;
  if (rows[0]?.role !== 'admin') throw createError({ statusCode: 403, message: 'Admins only.' });
  return userId;
}
