import type { WishlistItem } from '#shared/types';

export type NewWishlistItem = Pick<WishlistItem, 'part_id' | 'name' | 'part_number' | 'target_price' | 'notes' | 'priority'>;

export function useWishlist() {
  const client = useNeonClient();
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
    async remove(id: string): Promise<void> {
      unwrap(await client.from('wishlist_items').delete().eq('id', id));
    },
  };
}
