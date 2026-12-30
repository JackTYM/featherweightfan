import type { EntryDocument } from '#shared/types';

export function useDocuments() {
  const client = useNeonClient();
  const { upload, removeObject } = useR2Upload();
  return {
    async list(entryId: string): Promise<EntryDocument[]> {
      return unwrap(await client.from('entry_documents').select('*').eq('entry_id', entryId).order('created_at'));
    },
    async add(entryId: string, file: File): Promise<EntryDocument> {
      const { key, stored } = await upload('document', entryId, file);
      try {
        return unwrap(
          await client.from('entry_documents')
            .insert({ entry_id: entryId, r2_key: key, filename: stored.name, mime: stored.type, size_bytes: stored.size })
            .select().single(),
        );
      } catch (e) {
        await removeObject(key).catch(() => {}); // best effort: do not leave the uploaded object orphaned
        throw e;
      }
    },
    async remove(doc: EntryDocument): Promise<void> {
      unwrap(await client.from('entry_documents').delete().eq('id', doc.id));
      await removeObject(doc.r2_key);
    },
  };
}