import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { defineConfig } from 'drizzle-kit';

try {
  // drizzle-kit preloads .env, and loadEnvFile never overrides, so DRIZZLE_ENV_FILE would be ignored.
  Object.assign(process.env, parseEnv(readFileSync(process.env.DRIZZLE_ENV_FILE ?? '.env', 'utf8')));
} catch {
  // CI or a shell that already exported the variables.
}

export default defineConfig({
  schema: './drizzle/schema/index.ts',
  out: './drizzle/migrations',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED! },
});
