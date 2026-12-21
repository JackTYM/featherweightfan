import type { Valuation } from '#shared/types';

export interface NewValuation { amount: number; valued_on: string; note: string | null }

export function useValuations() {
  const client = useNeonClient();
  return {
    async add(entryId: string, v: NewValuation): Promise<Valuation> {
      return unwrap(await client.from('valuations').insert({ entry_id: entryId, currency: 'USD', ...v }).select().single());
    },
    async remove(id: string): Promise<void> {
      unwrap(await client.from('valuations').delete().eq('id', id));
    },
  };
}
