import { validateUpload, type UploadKind } from '#shared/uploads';

interface PresignResponse { uploadUrl: string; publicUrl: string; key: string; contentType: string }

export function useR2Upload() {
  const authedFetch = useAuthedFetch();

  async function upload(kind: UploadKind, targetId: string | null, file: File): Promise<PresignResponse> {
    const problem = validateUpload(kind, file.type, file.size, file.name);
    if (problem) throw new Error(problem);
    if (kind !== 'document') file = await preparePhoto(file); // strips where the photo was taken
    const presign = await authedFetch<PresignResponse>('/api/uploads/presign', {
      method: 'POST',
      body: { kind, targetId, filename: file.name, contentType: file.type, size: file.size },
    });
    // content-type is signed: send exactly what the server signed.
    await $fetch(presign.uploadUrl, { method: 'PUT', headers: { 'Content-Type': presign.contentType }, body: file });
    return presign;
  }

  async function removeObject(key: string): Promise<void> {
    await authedFetch('/api/uploads/delete', { method: 'POST', body: { key } });
  }

  return { upload, removeObject };
}
