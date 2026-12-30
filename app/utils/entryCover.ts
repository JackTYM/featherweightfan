import type { EntryWithRelations, StudioCollection } from '#shared/types';

/** Part id → photo URL. A failure only costs the stand-in pictures, so it is not reported. */
export function fetchPartCovers(): Promise<Record<string, string>> {
  return $fetch<Record<string, string>>('/api/public/parts/covers').catch(() => ({}));
}

/** The collector's first photo, else the linked part's. */
export function entryCover(entry: EntryWithRelations): string | null {
  const own = [...entry.entry_photos].sort((a, b) => a.sort_order - b.sort_order)[0];
  return own ? photoUrl(own.r2_key) : (entry.part_photo ?? null);
}

/** The cover of the collection's first entry. */
export function collectionCover(c: StudioCollection, entries: EntryWithRelations[]): string | null {
  const first = [...c.studio_collection_entries].sort((a, b) => a.sort_order - b.sort_order)[0];
  const entry = first && entries.find((e) => e.id === first.entry_id);
  return entry ? entryCover(entry) : null;
}
