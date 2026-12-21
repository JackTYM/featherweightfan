import { toWebRequest } from 'h3';

// Same-origin proxy for Neon Auth: a cross-site session cookie is silently dropped by iOS
// Safari's standalone-PWA storage partitioning, so logins would never persist once installed.
export default defineEventHandler(async (event) => {
  const upstreamBase = useRuntimeConfig(event).public.neonAuthUrl;
  const request = toWebRequest(event);
  const url = new URL(request.url);
  const upstreamUrl = `${upstreamBase}${url.pathname.slice('/auth'.length)}${url.search}`;

  const headers = new Headers(request.headers);
  headers.delete('host');
  // WebKit omits Origin on same-origin GETs and Neon's trusted-origins check needs one, so fill it in
  // only then. A real browser Origin is forwarded untouched so Neon's CSRF/origin check still applies.
  if (!headers.has('origin')) headers.set('origin', url.origin);

  const hasBody = !['GET', 'HEAD'].includes(request.method);
  const upstreamRes = await fetch(upstreamUrl, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    // @ts-expect-error duplex is required for streaming bodies but missing from RequestInit typings
    duplex: hasBody ? 'half' : undefined,
    redirect: 'manual',
  });

  const responseHeaders = new Headers(upstreamRes.headers);
  responseHeaders.delete('set-cookie');
  for (const cookie of upstreamRes.headers.getSetCookie()) {
    // Re-scope the cookie to our host and make it plain first-party.
    responseHeaders.append(
      'set-cookie',
      cookie
        .replace(/;\s*Domain=[^;]+/i, '')
        .replace(/;\s*SameSite=None/i, '; SameSite=Lax')
        .replace(/;\s*Partitioned/i, ''),
    );
  }
  return new Response(upstreamRes.body, { status: upstreamRes.status, statusText: upstreamRes.statusText, headers: responseHeaders });
});
