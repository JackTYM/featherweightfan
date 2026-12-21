import { createClient } from '@neondatabase/neon-js';

// Module-level singleton. Safe only because no auth method is ever called during SSR
// (the middleware bails on the server). Workers share isolates across users, so calling
// an auth method server-side would risk leaking a session between requests.
let client: ReturnType<typeof createClient> | null = null;

function authUrl(): string {
  // The SDK validates its URL with new URL(url) and no base, so it must be absolute.
  return import.meta.server ? `${useRequestURL().origin}/auth` : new URL('/auth', window.location.origin).toString();
}

/** A Data API JWT for the current session, or null when signed out or expired. */
export async function getDataApiJwt(): Promise<string | null> {
  try {
    const res = await fetch(`${authUrl()}/token`, { credentials: 'include' });
    if (!res.ok) return null;
    const { token } = (await res.json()) as { token?: string };
    return token ?? null;
  } catch {
    return null;
  }
}

export function useNeonClient() {
  if (!client) {
    const config = useRuntimeConfig();
    // Auth goes through our same-origin proxy (server/routes/auth/[...path].ts).
    client = createClient({ auth: { url: authUrl() }, dataApi: { url: config.public.neonDataApiUrl } });
    // The SDK's built-in Data API token derivation falls back to an opaque session token that the
    // Data API rejects (AuthRequiredError). GET /auth/token reliably returns a real JWT, so graft a
    // custom-token Data API client's `from` onto the auth-integrated client.
    // Its fetch is wrapped in a readiness gate: neon-js applies the Authorization header before calling this
    // fetch, so the gate sees the same JWT. See app/utils/dataApiGate.ts for why it exists.
    const dataApiUrl = config.public.neonDataApiUrl;
    const dataApiClient = createClient({
      dataApi: { url: dataApiUrl, getToken: getDataApiJwt, options: { global: { fetch: createDataApiGate({ baseUrl: dataApiUrl }) } } },
    });
    client.from = dataApiClient.from.bind(dataApiClient);
  }
  return client;
}
