import type { EntryPhoto } from '#shared/types';

export function usePhotos() {
  const client = useNeonClient();
  const { upload, removeObject } = useR2Upload();
  return {
    async add(entryId: string, file: File, sortOrder: number): Promise<EntryPhoto> {
      const { key } = await upload('photo', entryId, file);
      try {
        return unwrap(await client.from('entry_photos').insert({ entry_id: entryId, r2_key: key, sort_order: sortOrder }).select().single());
      } catch (e) {
        await removeObject(key).catch(() => {}); // best effort: do not leave the uploaded object orphaned
        throw e;
      }
    },
    async remove(photo: EntryPhoto): Promise<void> {
      unwrap(await client.from('entry_photos').delete().eq('id', photo.id));
      await removeObject(photo.r2_key);
    },
    async reorder(photos: EntryPhoto[]): Promise<void> {
      await Promise.all(photos.map(async (p, i) => unwrap(await client.from('entry_photos').update({ sort_order: i }).eq('id', p.id))));
    },
  };
}