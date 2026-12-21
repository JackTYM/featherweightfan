import type { PartContribution, ProposedPart } from '#shared/types';

export function useContributions() {
  const client = useNeonClient();
  return {
    async submit(input: { part_id: string | null; proposed: ProposedPart; note: string | null }): Promise<PartContribution> {
      return unwrap(await client.from('part_contributions').insert(input).select().single());
    },
    async listMine(): Promise<PartContribution[]> {
      return unwrap(await client.from('part_contributions').select('*').order('created_at', { ascending: false }));
    },
  };
}
