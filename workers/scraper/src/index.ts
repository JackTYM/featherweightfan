import { runAll } from './registry';
import type { Env } from './types';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/run') return new Response('Not found', { status: 404 });
    if (!env.SCRAPER_RUN_TOKEN || request.headers.get('authorization') !== `Bearer ${env.SCRAPER_RUN_TOKEN}`) {
      return new Response('Unauthorized', { status: 401 });
    }
    return Response.json(await runAll(env, url.searchParams.get('source') ?? undefined));
  },

  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runAll(env).then((results) => console.log(JSON.stringify({ event: 'scrape-run', results }))));
  },
};
