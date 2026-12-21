try {
  process.loadEnvFile('.env.test');
} catch {
  // variables already exported
}

const AUTH = process.env.RLS_AUTH_URL;
const DATA = process.env.RLS_DATA_API_URL;
const ORIGIN = 'http://localhost:3000';
if (!AUTH || !DATA) throw new Error('RLS_AUTH_URL and RLS_DATA_API_URL must be set (see .env.test)');

/** Signs up a fresh Neon Auth user and returns a Data API JWT for them. */
export async function signUp(label: string): Promise<string> {
  const email = `rls-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.test`;
  const res = await fetch(`${AUTH}/sign-up/email`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: ORIGIN },
    body: JSON.stringify({ email, password: 'rls-Test-password-1', name: label }),
  });
  if (!res.ok) throw new Error(`sign-up failed (${res.status}): ${await res.text()}`);
  const cookie = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  const tokenRes = await fetch(`${AUTH}/token`, { headers: { cookie, origin: ORIGIN } });
  if (!tokenRes.ok) throw new Error(`/token failed (${tokenRes.status})`);
  const { token } = (await tokenRes.json()) as { token?: string };
  if (!token) throw new Error('no token in /token response');
  return token;
}

export function userIdOf(jwt: string): string {
  const payload = JSON.parse(Buffer.from(jwt.split('.')[1]!, 'base64url').toString('utf8')) as { sub: string };
  return payload.sub;
}

export interface ApiResult { status: number; body: any }
export type Api = (path: string, init?: RequestInit) => Promise<ApiResult>;

export function api(jwt: string | null): Api {
  return async (path, init = {}) => {
    const headers = new Headers(init.headers);
    headers.set('content-type', 'application/json');
    headers.set('prefer', 'return=representation');
    if (jwt) headers.set('authorization', `Bearer ${jwt}`);
    const res = await fetch(`${DATA}/${path}`, { ...init, headers });
    const text = await res.text();
    let body: unknown = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    return { status: res.status, body };
  };
}

export const post = (a: Api, path: string, row: unknown) => a(path, { method: 'POST', body: JSON.stringify(row) });
export const patch = (a: Api, path: string, row: unknown) => a(path, { method: 'PATCH', body: JSON.stringify(row) });
export const del = (a: Api, path: string) => a(path, { method: 'DELETE' });

/** True when the call was refused, or "succeeded" while touching nothing. */
export const deniedOrEmpty = (r: ApiResult) => r.status >= 400 || (Array.isArray(r.body) && r.body.length === 0);
