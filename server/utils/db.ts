import { neon } from '@neondatabase/serverless';
import type { H3Event } from 'h3';

/**
 * Privileged SQL (neondb_owner): bypasses RLS. Every query written with it must filter by
 * owner or `is_public` itself. Postgres enum arrays come back as raw strings from this driver,
 * so always select them as `col::text[]`.
 */
export function useSql(event: H3Event) {
  return neon(useRuntimeConfig(event).databaseUrl);
}
