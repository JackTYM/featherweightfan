import { isUuid } from '#shared/ids';
import type { EntryLink } from '#shared/types';

export function useEntryLinks() {
  const client = useNeonClient();
  return {
    /** Links in either direction. */
    async list(entryId: string): Promise<EntryLink[]> {
      if (!isUuid(entryId)) throw new Error('That entry id is not valid.'); // it is interpolated into the .or() filter
      return unwrap(await client.from('entry_links').select('*').or(`entry_id.eq.${entryId},linked_entry_id.eq.${entryId}`));
    },
    async add(entryId: string, linkedEntryId: string, note: string | null): Promise<EntryLink> {
      return unwrap(await client.from('entry_links').insert({ entry_id: entryId, linked_entry_id: linkedEntryId, note }).select().single());
    },
    async remove(id: string): Promise<void> {
      unwrap(await client.from('entry_links').delete().eq('id', id));
    },
  };
}

/** The entry on the other end of a link. */
export function otherEnd(link: EntryLink, entryId: string): string {
  return link.entry_id === entryId ? link.linked_entry_id : link.entry_id;
}