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

/** Best user-facing message from a thrown value ($fetch errors carry the server's message in data). */
export function errorMessage(err: unknown): string {
  const e = err as { data?: { message?: string }; message?: string };
  return e?.data?.message || e?.message || String(err);
}
