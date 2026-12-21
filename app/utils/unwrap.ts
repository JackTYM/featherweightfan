/** Throws the Data API's real error message (and logs the full error) instead of returning it. */
export function unwrap<T = any>(res: { data: unknown; error: { message?: string; code?: string } | null }): T {
  if (res.error) {
    console.error('[data-api]', res.error);
    const err = new Error(res.error.message || 'The database request failed.') as Error & { code?: string };
    err.code = res.error.code;
    throw err;
  }
  return res.data as T;
}

/**
 * The first Data API write after the database has been idle is refused with 42501 (RLS violation) even for a
 * valid JWT, and succeeds on retry (measured: cold request ~1-2s, retry ~0.2s). Only use this where the row's
 * owner is the caller by construction (e.g. profiles.id defaults to current_owner_id()), so a 42501 can only be
 * the cold start; a persistent refusal still surfaces after the last attempt.
 */
export async function retryOnColdStart<T>(fn: () => Promise<T>, opts: { delays?: number[] } = {}): Promise<T> {
  const delays = opts.delays ?? [500, 1000, 2000];
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (err) {
      if ((err as { code?: string }).code !== '42501' || i >= delays.length) throw err;
      await new Promise((r) => setTimeout(r, delays[i]));
    }
  }
}

/** Best user-facing message from a thrown value ($fetch errors carry the server's message in data). */
export function errorMessage(err: unknown): string {
  const e = err as { data?: { message?: string }; message?: string };
  return e?.data?.message || e?.message || String(err);
}
