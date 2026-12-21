import type { NitroFetchOptions, NitroFetchRequest } from 'nitropack';

/** $fetch to our own Worker API with the user's JWT attached. */
export function useAuthedFetch() {
  return async function authedFetch<T>(url: string, opts: NitroFetchOptions<NitroFetchRequest> = {}): Promise<T> {
    const jwt = await getDataApiJwt();
    if (!jwt) throw new Error('Your session has expired. Please sign in again.');
    return $fetch<T>(url, { ...opts, headers: { ...(opts.headers as Record<string, string>), Authorization: `Bearer ${jwt}` } }) as Promise<T>;
  };
}
