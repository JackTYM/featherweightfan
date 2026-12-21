import type { StudioCollection } from '#shared/types';

const COLLECTION_SELECT = '*, studio_collection_entries(entry_id, sort_order)';

export function useStudio() {
  const client = useNeonClient();
  return {
    async list(): Promise<StudioCollection[]> {
      return unwrap(await client.from('studio_collections').select(COLLECTION_SELECT).order('created_at'));
    },
    async get(id: string): Promise<StudioCollection> {
      return unwrap(await client.from('studio_collections').select(COLLECTION_SELECT).eq('id', id).single());
    },
    async create(name: string, description: string | null): Promise<StudioCollection> {
      const row = unwrap<StudioCollection>(await client.from('studio_collections').insert({ name, description }).select().single());
      return { ...row, studio_collection_entries: [] };
    },
    async update(id: string, patch: { name: string; description: string | null }): Promise<void> {
      unwrap(await client.from('studio_collections').update(patch).eq('id', id));
    },
    async remove(id: string): Promise<void> {
      unwrap(await client.from('studio_collections').delete().eq('id', id));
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
