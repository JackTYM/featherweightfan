import { sql } from 'drizzle-orm';

/** Default for every owner column: the signed-in user's id (see migration 0000_owner_fn). */
export const ownerDefault = sql`public.current_owner_id()`;
