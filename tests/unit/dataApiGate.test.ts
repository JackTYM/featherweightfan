import { describe, expect, it, vi } from 'vitest';
import { createDataApiGate, jwtSub } from '../../app/utils/dataApiGate';

const SUB = 'user-123';
const token = `h.${btoa(JSON.stringify({ sub: SUB }))}.s`;
const BASE = 'https://api.test/neondb/rest/v1';
const req = (gate: typeof fetch, path = 'items') => gate(`${BASE}/${path}`, { headers: { authorization: `Bearer ${token}` } });
const isProbe = (u: unknown) => String(u).endsWith('/rpc/current_owner_id');

/** Fake server: probes return null for the first `coldProbes` calls, then the sub. */
function setup(coldProbes: number, opts: { delays?: number[] } = {}) {
  let t = 1_000_000;
  const calls: string[] = [];
  let probes = 0;
  const fetchFn = vi.fn(async (u: any) => {
    calls.push(isProbe(u) ? 'probe' : 'req');
    if (isProbe(u)) return new Response(JSON.stringify(++probes > coldProbes ? SUB : null));
    return new Response('[]');
  }) as unknown as typeof fetch;
  const sleeps: number[] = [];
  const gate = createDataApiGate({
    baseUrl: BASE,
    fetch: fetchFn,
    now: () => t,
    sleep: async (ms) => { sleeps.push(ms); t += ms; },
    ...opts,
  });
  return { gate, calls, sleeps, advance: (ms: number) => (t += ms) };
}

describe('jwtSub', () => {
  it('reads sub and tolerates garbage', () => {
    expect(jwtSub(token)).toBe(SUB);
    expect(jwtSub('nope')).toBeNull();
  });
});

describe('createDataApiGate', () => {
  it('probes until current_owner_id matches before the first request', async () => {
    const { gate, calls, sleeps } = setup(2);
    await req(gate);
    expect(calls).toEqual(['probe', 'probe', 'probe', 'req']);
    expect(sleeps).toEqual([250, 500]);
  });

  it('does not probe again while requests keep succeeding, but does after the idle threshold', async () => {
    const { gate, calls, advance } = setup(0);
    await req(gate);
    advance(3 * 60_000);
    await req(gate);
    expect(calls).toEqual(['probe', 'req', 'req']);
    advance(4 * 60_000 + 1);
    await req(gate);
    expect(calls).toEqual(['probe', 'req', 'req', 'probe', 'req']);
  });

  it('shares one in-flight gate among concurrent requests', async () => {
    const { gate, calls } = setup(1);
    await Promise.all([req(gate, 'a'), req(gate, 'b'), req(gate, 'c')]);
    expect(calls.filter((c) => c === 'probe')).toHaveLength(2); // one loop: 1 cold + 1 ready
    expect(calls.filter((c) => c === 'req')).toHaveLength(3);
    expect(calls.indexOf('req')).toBeGreaterThan(calls.lastIndexOf('probe'));
  });

  it('gives up after the cap and still forwards the request', async () => {
    const { gate, calls, sleeps } = setup(Infinity);
    const res = await req(gate);
    expect(res.status).toBe(200);
    expect(sleeps).toEqual([250, 500, 1000, 2000, 2000]);
    expect(calls.filter((c) => c === 'probe')).toHaveLength(6);
    expect(calls.at(-1)).toBe('req');
  });

  it('skips the gate for anonymous requests', async () => {
    const { gate, calls } = setup(Infinity);
    await gate(`${BASE}/items`);
    expect(calls).toEqual(['req']);
  });
});
