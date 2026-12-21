import { defineConfig } from 'drizzle-kit';

try {
  process.loadEnvFile(process.env.DRIZZLE_ENV_FILE ?? '.env');
} catch {
  // CI or a shell that already exported the variables.
}

export default defineConfig({
  schema: './drizzle/schema/index.ts',
  out: './drizzle/migrations',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED! },
});
