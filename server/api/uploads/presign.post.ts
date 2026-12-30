import { isUuid } from '#shared/ids';
import { UPLOAD_KINDS, objectKey, validateUpload, type UploadKind } from '#shared/uploads';

interface PresignBody { kind?: UploadKind; targetId?: string; filename?: string; contentType?: string; size?: number }

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event);
  const body = (await readBody<PresignBody>(event)) ?? {};
  const { kind, filename, contentType, size } = body;
  if (!kind || !UPLOAD_KINDS.includes(kind)) throw createError({ statusCode: 400, message: 'Unknown upload kind.' });
  if (typeof filename !== 'string' || typeof contentType !== 'string' || typeof size !== 'number') {
    throw createError({ statusCode: 400, message: 'filename, contentType and size are required.' });
  }
  const problem = validateUpload(kind, contentType, size);
  if (problem) throw createError({ statusCode: 400, message: problem });

  let targetId: string | null = null;
  if (kind !== 'avatar') {
    if (!isUuid(body.targetId)) throw createError({ statusCode: 400, message: 'targetId is required.' });
    targetId = body.targetId;
    const sql = useSql(event);
    if (kind === 'part-photo') {
      const part = await sql`select 1 from parts where id = ${targetId}`;
      if (part.length === 0) throw createError({ statusCode: 404, message: 'Part not found.' });
    } else if (kind === 'wishlist-photo') {
      const owned = await sql`select 1 from wishlist_items where id = ${targetId} and user_id = ${userId}`;
      if (owned.length === 0) throw createError({ statusCode: 403, message: 'You can only add photos to your own wishlist.' });
    } else {
      const owned = await sql`select 1 from entries where id = ${targetId} and user_id = ${userId}`;
      if (owned.length === 0) throw createError({ statusCode: 403, message: 'You can only add files to your own entries.' });
    }
  }

  const r2 = useR2(event);
  const key = objectKey(userId, kind, targetId, filename, crypto.randomUUID());
  // allHeaders: true signs content-type AND content-length. Without it aws4fetch leaves both
  // unsigned, so a client could store HTML as an "image" or upload any size it likes.
  // aws4fetch defaults X-Amz-Expires to 86400; keep the upload window to 5 minutes.
  const uploadUrl = new URL(r2.objectUrl(key));
  uploadUrl.searchParams.set('X-Amz-Expires', '300');
  const signed = await r2.client.sign(
    new Request(uploadUrl, {
      method: 'PUT',
      headers: { 'content-type': contentType, 'content-length': String(size) },
    }),
    { aws: { signQuery: true, allHeaders: true } },
  );
  return { uploadUrl: signed.url, publicUrl: r2.publicUrl(key), key, contentType };
});
