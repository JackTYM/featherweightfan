/** A photo chosen but not uploaded yet: what will be uploaded, and the uncropped original for another go. */
export interface StagedPhoto { file: File; url: string; original: File; originalUrl: string }

export function stagePhoto(file: File, original: File): StagedPhoto {
  return { file, url: URL.createObjectURL(file), original, originalUrl: URL.createObjectURL(original) };
}

export function unstagePhoto(photo: StagedPhoto): void {
  URL.revokeObjectURL(photo.url);
  URL.revokeObjectURL(photo.originalUrl);
}
