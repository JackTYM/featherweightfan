import type { EntryPhoto } from '#shared/types';

export function usePhotos() {
  const client = useNeonClient();
  const { upload, removeObject } = useR2Upload();

  async function add(entryId: string, file: File, sortOrder: number): Promise<EntryPhoto> {
    const { key } = await upload('photo', entryId, file);
    try {
      return unwrap(await client.from('entry_photos').insert({ entry_id: entryId, r2_key: key, sort_order: sortOrder }).select().single());
    } catch (e) {
      await removeObject(key).catch(() => {}); // best effort: do not leave the uploaded object orphaned
      throw e;
    }
  }

  async function remove(photo: EntryPhoto): Promise<void> {
    unwrap(await client.from('entry_photos').delete().eq('id', photo.id));
    await removeObject(photo.r2_key);
  }

  return {
    add,
    remove,
    /** Puts a new file in the place of `photo`. The new one is stored first, so a failure never loses the old one. */
    async replace(entryId: string, photo: EntryPhoto, file: File): Promise<EntryPhoto> {
      const fresh = await add(entryId, file, photo.sort_order);
      await remove(photo);
      return fresh;
    },
    async reorder(photos: EntryPhoto[]): Promise<void> {
      await Promise.all(photos.map(async (p, i) => unwrap(await client.from('entry_photos').update({ sort_order: i }).eq('id', p.id))));
    },
  };
}
