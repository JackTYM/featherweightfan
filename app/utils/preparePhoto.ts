import { PHOTO_TYPES, isHeic, sizeProblem } from '#shared/uploads';

export const MAX_PHOTO_EDGE = 2400;

/** The photo in a form this browser can show. Only Safari opens iPhone HEIC photos itself; elsewhere they become JPEGs here. */
export async function readablePhoto(file: File): Promise<File> {
  const problem = sizeProblem('photo', file.size);
  if (problem) throw new Error(problem);
  if ((PHOTO_TYPES as readonly string[]).includes(file.type)) return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (bitmap) {
    bitmap.close();
    return file;
  }
  // The decoder is about 3 MB, so it loads only when needed, and never into the Worker.
  if (import.meta.client && isHeic(file.type, file.name)) {
    const { heicTo } = await import('heic-to');
    const blob = await heicTo({ blob: file, type: 'image/jpeg', quality: 0.95 }).catch(() => null);
    if (blob) return new File([blob], file.name.replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' });
  }
  throw new Error('This browser cannot open that kind of photo. Please save it as a JPEG and try again.');
}

/** Redraws a photo as a JPEG. That drops its metadata (phones embed where it was taken) and caps its size. */
export async function preparePhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(await readablePhoto(file)).catch(() => {
    throw new Error('That file could not be read as a photo.');
  });
  const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff'; // JPEG has no transparency
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  if (!blob) throw new Error('That photo could not be prepared for upload.');
  return new File([blob], file.name.replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' });
}
