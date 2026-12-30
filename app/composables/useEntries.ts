import type { Entry, EntryRowInput, EntryWithRelations } from '#shared/types';

const ENTRY_SELECT =
  '*, valuations(id,amount,currency,valued_on,note,created_at), entry_photos(id,r2_key,sort_order,caption), studio_collection_entries(collection_id)';

export interface EntryOption { id: string; name: string; part_number: string | null }

export function useEntries() {
  const client = useNeonClient();
  const { removeObject } = useR2Upload();
  const cached = usePageCache<EntryWithRelations[]>('entries');

  async function withPartPhotos(entries: EntryWithRelations[]): Promise<EntryWithRelations[]> {
    if (!entries.some((e) => e.part_id && !e.entry_photos.length)) return entries;
    const covers = await fetchPartCovers();
    return entries.map((e) => ({ ...e, part_photo: covers[e.part_id ?? ''] ?? null }));
  }

  return {
    cached,
    async list(): Promise<EntryWithRelations[]> {
      const entries = await withPartPhotos(unwrap(await client.from('entries').select(ENTRY_SELECT).order('created_at', { ascending: false }).order('sort_order', { referencedTable: 'entry_photos' })));
      cached.value = entries;
      return entries;
    },
    async get(id: string): Promise<EntryWithRelations> {
      const entry = unwrap<EntryWithRelations>(await client.from('entries').select(ENTRY_SELECT).eq('id', id).order('sort_order', { referencedTable: 'entry_photos' }).single());
      const full = (await withPartPhotos([entry]))[0]!;
      cached.value = putRow(cached.value, full);
      return full;
    },
    async options(): Promise<EntryOption[]> {
      return unwrap(await client.from('entries').select('id,name,part_number').order('name'));
    },
    async create(row: EntryRowInput): Promise<Entry> {
      return unwrap(await client.from('entries').insert(row).select().single());
    },
    async update(id: string, row: EntryRowInput): Promise<Entry> {
      return unwrap(await client.from('entries').update(row).eq('id', id).select().single());
    },
    async remove(entry: EntryWithRelations): Promise<void> {
      // Query both fresh: photos/documents added during this edit session are not in `entry` from the initial load.
      const [photos, docs] = await Promise.all([
        client.from('entry_photos').select('r2_key').eq('entry_id', entry.id),
        client.from('entry_documents').select('r2_key').eq('entry_id', entry.id),
      ]);
      const photoRows = unwrap<{ r2_key: string }[]>(photos);
      const docRows = unwrap<{ r2_key: string }[]>(docs);
      unwrap(await client.from('entries').delete().eq('id', entry.id)); // children cascade
      cached.value = cached.value?.filter((x) => x.id !== entry.id) ?? null;
      const keys = [...photoRows.map((p) => p.r2_key), ...docRows.map((d) => d.r2_key)];
      const results = await Promise.allSettled(keys.map((k) => removeObject(k)));
      results.filter((r) => r.status === 'rejected').forEach((r) => console.warn('[r2] orphaned object', r));
    },
  };
}