type Fetch = typeof fetch;

export interface DataApiGateOptions {
  /** Data API base URL; the readiness probe POSTs to `<baseUrl>/rpc/current_owner_id`. */
  baseUrl: string;
  fetch?: Fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  /** Re-run the gate when no request has succeeded for this long (the compute suspends after ~5 min idle). */
  idleMs?: number;
  /** Waits between probes; the sum is the cap on how long a request can be held. */
  delays?: number[];
}

/** The `sub` claim of a JWT, or null when it cannot be read. */
export function jwtSub(token: string): string | null {
  try {
    const part = token.split('.')[1] ?? '';
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const sub = (JSON.parse(json) as { sub?: unknown }).sub;
    return typeof sub === 'string' ? sub : null;
  } catch {
    return null;
  }
}

/**
 * Right after the Neon compute resumes, Data API requests run for a short window as if auth.user_id() were
 * null: SELECTs silently return [] and writes are refused with 42501. current_owner_id() returns the JWT's
 * sub only once the window has passed, so before the first request after an idle period we probe it until it
 * matches. Concurrent requests share one probe loop. If it never passes we let the request through anyway.
 */
export function createDataApiGate(opts: DataApiGateOptions): Fetch {
  const rawFetch = opts.fetch ?? ((...a: Parameters<Fetch>) => fetch(...a));
  const now = opts.now ?? Date.now;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const idleMs = opts.idleMs ?? 4 * 60_000;
  const delays = opts.delays ?? [250, 500, 1000, 2000, 2000];
  const probeUrl = `${opts.baseUrl.replace(/\/+$/, '')}/rpc/current_owner_id`;

  let lastOk: number | null = null;
  let inflight: Promise<void> | null = null;

  async function probe(authorization: string, sub: string): Promise<boolean> {
    try {
      const res = await rawFetch(probeUrl, {
        method: 'POST',
        headers: { authorization, 'content-type': 'application/json' },
        body: '{}',
      });
      return res.ok && (await res.json()) === sub;
    } catch {
      return false;
    }
  }

  async function run(authorization: string, sub: string): Promise<void> {
    for (let i = 0; ; i++) {
      if (await probe(authorization, sub)) {
        lastOk = now();
        return;
      }
      if (i >= delays.length) return; // give up; let the request surface its own result
      await sleep(delays[i]!);
    }
  }

  function ensureReady(init?: RequestInit, input?: RequestInfo | URL): Promise<void> {
    if (lastOk !== null && now() - lastOk < idleMs) return Promise.resolve();
    if (inflight) return inflight;
    const authorization = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined)).get('authorization');
    const sub = authorization?.startsWith('Bearer ') ? jwtSub(authorization.slice(7)) : null;
    if (!authorization || !sub) return Promise.resolve(); // anonymous: nothing to wait for
    inflight = run(authorization, sub).finally(() => {
      inflight = null;
    });
    return inflight;
  }

  return async (input, init) => {
    await ensureReady(init, input);
    const res = await rawFetch(input, init);
    if (res.ok) lastOk = now();
    return res;
  };
}
