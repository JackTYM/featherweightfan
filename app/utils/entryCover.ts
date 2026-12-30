import type { EntryWithRelations } from '#shared/types';

/** Part id → photo URL. A failure only costs the stand-in pictures, so it is not reported. */
export function fetchPartCovers(): Promise<Record<string, string>> {
  return $fetch<Record<string, string>>('/api/public/parts/covers').catch(() => ({}));
}

/** The collector's first photo, else the linked part's. */
export function entryCover(entry: EntryWithRelations): string | null {
  const own = [...entry.entry_photos].sort((a, b) => a.sort_order - b.sort_order)[0];
  return own ? photoUrl(own.r2_key) : (entry.part_photo ?? null);
}
