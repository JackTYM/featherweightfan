import type { WishlistItem } from '#shared/types';

export type NewWishlistItem = Pick<WishlistItem, 'part_id' | 'name' | 'part_number' | 'target_price' | 'notes' | 'priority'>;

export function useWishlist() {
  const client = useNeonClient();
  const { upload, removeObject } = useR2Upload();
  const discard = async (key: string | null) => { if (key) await removeObject(key).catch(() => {}); }; // best effort: nothing refers to it any more
  return {
    async list(): Promise<WishlistItem[]> {
      return unwrap(await client.from('wishlist_items').select('*').order('priority').order('created_at', { ascending: false }));
    },
    async add(item: NewWishlistItem): Promise<WishlistItem> {
      return unwrap(await client.from('wishlist_items').insert(item).select().single());
    },
    async setPriority(id: string, priority: 1 | 2 | 3): Promise<void> {
      unwrap(await client.from('wishlist_items').update({ priority }).eq('id', id));
    },
    /** Gives the item a photo of its own, or takes it away with null. */
    async setPhoto(item: WishlistItem, file: File | null): Promise<void> {
      const key = file && (await upload('wishlist-photo', item.id, file)).key;
      try {
        unwrap(await client.from('wishlist_items').update({ photo_key: key }).eq('id', item.id));
      } catch (e) {
        await discard(key);
        throw e;
      }
      const old = item.photo_key;
      item.photo_key = key;
      await discard(old);
    },
    async remove(item: WishlistItem): Promise<void> {
      unwrap(await client.from('wishlist_items').delete().eq('id', item.id));
      await discard(item.photo_key);
    },
  };
}
