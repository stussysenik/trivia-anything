import { defineConfig } from 'drizzle-kit';

/**
 * drizzle-kit only needs this to generate SQL. Migrations are applied at runtime
 * by packages/db/src/client.ts, so the credentials here are presentation-only.
 */
export default defineConfig({
  dialect: 'sqlite',
  schema: './src/schema.ts',
  out: './drizzle',
  strict: true,
  verbose: true,
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'file:../../.data/trivia.db',
  },
});
