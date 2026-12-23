import { isUuid } from '#shared/ids';
import { isOwnedKey } from '#shared/uploads';

const MAX_PENDING = 20;

/** Offers an already uploaded photo for a part. It stays hidden until an admin approves it. */
export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event);
  const partId = getRouterParam(event, 'id');
  const { key } = (await readBody<{ key?: string }>(event)) ?? {};
  if (!isUuid(partId) || typeof key !== 'string' || !isOwnedKey(userId, key) || key.split('/')[1] !== partId) {
    throw createError({ statusCode: 400, message: 'That photo was not uploaded for this part.' });
  }
  const rows = await useSql(event)`
    insert into part_photos (part_id, user_id, r2_key)
    select p.id, pr.id, ${key} from parts p join profiles pr on pr.id = ${userId}
    where p.id = ${partId}
      and (select count(*) from part_photos where user_id = ${userId} and approved_at is null) < ${MAX_PENDING}
    on conflict (r2_key) do nothing
    returning id`;
  if (rows.length === 0) {
    throw createError({ statusCode: 409, message: `We could not add that photo. You can have up to ${MAX_PENDING} waiting for review.` });
  }
  return { id: rows[0]!.id as string };
});
