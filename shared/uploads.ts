import { isUuid } from './ids';

export type UploadKind = 'photo' | 'document' | 'avatar' | 'part-photo' | 'wishlist-photo';
export const UPLOAD_KINDS: readonly UploadKind[] = ['photo', 'document', 'avatar', 'part-photo', 'wishlist-photo'];

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const DOCUMENT_TYPES = ['application/pdf', ...PHOTO_TYPES] as const;
export const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 25 * 1024 * 1024;

/** For file inputs. Browsers convert anything outside PHOTO_TYPES before upload; some do not know HEIC is an image. */
export const PHOTO_ACCEPT = 'image/*,.heic,.heif';

const mb = (bytes: number) => `${Math.round(bytes / 1024 / 1024)} MB`;

export function isHeic(contentType: string, filename: string): boolean {
  return /^image\/hei[cf]/i.test(contentType) || /\.hei[cf]$/i.test(filename);
}

export function sizeProblem(kind: UploadKind, size: number): string | null {
  if (!Number.isInteger(size) || size <= 0) return 'The file is empty.';
  const max = kind === 'document' ? MAX_DOCUMENT_BYTES : MAX_PHOTO_BYTES;
  return size > max ? `That file is too large (limit ${mb(max)}).` : null;
}

/** Returns a user-facing problem, or null when the file can be stored as it is. */
export function validateUpload(kind: UploadKind, contentType: string, size: number): string | null {
  const allowed: readonly string[] = kind === 'document' ? DOCUMENT_TYPES : PHOTO_TYPES;
  if (!allowed.includes(contentType)) {
    return kind === 'document' ? 'Documents must be PDF, JPEG, PNG or WebP files.' : 'Photos must be JPEG, PNG or WebP files.';
  }
  return sizeProblem(kind, size);
}

/** Strips directories and unsafe characters so a filename can never add a path segment. */
export function sanitizeFilename(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? '';
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, '_').replace(/^\.+/, '');
  return cleaned.slice(0, 200) || 'file';
}

/** `targetId` is the entry the file belongs to, the part for a part-photo, or the item for a wishlist-photo. */
export function objectKey(userId: string, kind: UploadKind, targetId: string | null, filename: string, id: string): string {
  const name = `${id}-${sanitizeFilename(filename)}`;
  return kind === 'avatar' ? `${userId}/avatar/${name}` : `${userId}/${targetId}/${name}`;
}

// Exactly the shapes objectKey() emits after the user prefix: <entry or part uuid | "avatar">/<uuid>-<sanitised name>.
const OWNED_KEY_TAIL = /^(?:avatar|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-[A-Za-z0-9._-]{1,200}$/i;

/** Strict allow-list: anything not shaped like an objectKey() result (encoded dots, %, backslashes...) is not ours. */
export function isOwnedKey(userId: string, key: string): boolean {
  if (!isUuid(userId) || !key.startsWith(`${userId}/`)) return false;
  return OWNED_KEY_TAIL.test(key.slice(userId.length + 1));
}

/** The object key of a user's own avatar given its public URL, or null when the URL is not one of ours (other host, other user, not an avatar). */
export function ownedAvatarKey(userId: string, url: string | null | undefined, publicBase: string): string | null {
  if (!url || !publicBase || !url.startsWith(`${publicBase}/`)) return null;
  const key = url.slice(publicBase.length + 1);
  return key.startsWith(`${userId}/avatar/`) && isOwnedKey(userId, key) ? key : null;
}
