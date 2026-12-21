export const USER_AGENT = 'FeatherweightFanBot/1.0 (+https://featherweightfan.com)';
let lastRequest = 0;

/** At most one request per second across the whole run; identifies itself; throws on non-2xx. */
export async function politeFetch(url: string, minIntervalMs = 1000): Promise<Response> {
  const wait = lastRequest + minIntervalMs - Date.now();
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastRequest = Date.now();
  const res = await fetch(url, { headers: { 'user-agent': USER_AGENT, accept: 'text/html,application/json' } });
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`);
  return res;
}
