import type { StudioCollection } from '#shared/types';

const COLLECTION_SELECT = '*, studio_collection_entries(entry_id, sort_order)';

export function useStudio() {
  const client = useNeonClient();
  const cached = usePageCache<StudioCollection[]>('studio');
  return {
    cached,
    async list(): Promise<StudioCollection[]> {
      const collections = unwrap<StudioCollection[]>(await client.from('studio_collections').select(COLLECTION_SELECT).order('created_at'));
      cached.value = collections;
      return collections;
    },
    async get(id: string): Promise<StudioCollection> {
      const row = unwrap<StudioCollection>(await client.from('studio_collections').select(COLLECTION_SELECT).eq('id', id).single());
      cached.value = putRow(cached.value, row);
      return cached.value?.find((c) => c.id === id) ?? row; // the cached one, so later changes reach the list too
    },
    async create(name: string, description: string | null): Promise<StudioCollection> {
      const row = unwrap<StudioCollection>(await client.from('studio_collections').insert({ name, description }).select().single());
      cached.value?.push({ ...row, studio_collection_entries: [] });
      return { ...row, studio_collection_entries: [] };
    },
    async update(id: string, patch: { name: string; description: string | null }): Promise<void> {
      unwrap(await client.from('studio_collections').update(patch).eq('id', id));
    },
    async remove(id: string): Promise<void> {
      unwrap(await client.from('studio_collections').delete().eq('id', id));
      cached.value = cached.value?.filter((c) => c.id !== id) ?? null;
    },
    async addEntry(collectionId: string, entryId: string, sortOrder: number): Promise<void> {
      unwrap(await client.from('studio_collection_entries').insert({ collection_id: collectionId, entry_id: entryId, sort_order: sortOrder }));
    },
    async removeEntry(collectionId: string, entryId: string): Promise<void> {
      unwrap(await client.from('studio_collection_entries').delete().eq('collection_id', collectionId).eq('entry_id', entryId));
    },
    async reorder(collectionId: string, entryIds: string[]): Promise<void> {
      await Promise.all(entryIds.map(async (entryId, i) =>
        unwrap(await client.from('studio_collection_entries').update({ sort_order: i }).eq('collection_id', collectionId).eq('entry_id', entryId))));
    },
  };
}
