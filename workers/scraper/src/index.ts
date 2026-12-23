import { jobs, runJob } from './registry';
import type { Env } from './types';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/run') return new Response('Not found', { status: 404 });
    if (!env.SCRAPER_RUN_TOKEN || request.headers.get('authorization') !== `Bearer ${env.SCRAPER_RUN_TOKEN}`) {
      return new Response('Unauthorized', { status: 401 });
    }
    const job = Number(url.searchParams.get('job') ?? NaN);
    if (!jobs[job]) return new Response(`Pass ?job=0 to ?job=${jobs.length - 1}`, { status: 400 });
    return Response.json(await runJob(env, job));
  },

  /** Fires every 5 minutes for an hour (wrangler.toml); each firing runs the next job, and the spare ones do nothing. */
  async scheduled(event: ScheduledController, env: Env): Promise<void> {
    const job = new Date(event.scheduledTime).getUTCMinutes() / 5;
    if (jobs[job]) await runJob(env, job);
  },
};
