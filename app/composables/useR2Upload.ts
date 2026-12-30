import { isHeic, validateUpload, type UploadKind } from '#shared/uploads';

interface PresignResponse { uploadUrl: string; publicUrl: string; key: string; contentType: string }

export function useR2Upload() {
  const authedFetch = useAuthedFetch();

  async function upload(kind: UploadKind, targetId: string | null, file: File): Promise<PresignResponse & { stored: File }> {
    const unstorableImage = !!validateUpload(kind, file.type, 1) && (file.type.startsWith('image/') || isHeic(file.type, file.name));
    if (kind !== 'document' || unstorableImage) file = await preparePhoto(file); // also strips where the photo was taken
    const problem = validateUpload(kind, file.type, file.size);
    if (problem) throw new Error(problem);
    const presign = await authedFetch<PresignResponse>('/api/uploads/presign', {
      method: 'POST',
      body: { kind, targetId, filename: file.name, contentType: file.type, size: file.size },
    });
    // content-type is signed: send exactly what the server signed.
    await $fetch(presign.uploadUrl, { method: 'PUT', headers: { 'Content-Type': presign.contentType }, body: file });
    return { ...presign, stored: file };
  }

  async function removeObject(key: string): Promise<void> {
    await authedFetch('/api/uploads/delete', { method: 'POST', body: { key } });
  }

  return { upload, removeObject };
}
