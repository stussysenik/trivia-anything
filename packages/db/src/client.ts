import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';

import * as schema from './schema';

/**
 * One database, two deployment shapes:
 *  - `file:...` — local libSQL file for development and tests
 *  - `libsql://...` — hosted Turso with an auth token in production
 */

const here = path.dirname(fileURLToPath(import.meta.url));
export const MIGRATIONS_FOLDER = path.resolve(here, '../drizzle');
export const DEFAULT_DATABASE_URL = `file:${path.resolve(here, '../../../.data/trivia.db')}`;

export function createDatabase(url = process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL, authToken = process.env.TURSO_AUTH_TOKEN) {
  const client = createClient({ url, authToken: authToken || undefined });
  const db = drizzle(client, { schema });
  return { db, client };
}

export type Database = ReturnType<typeof createDatabase>['db'];
export type DatabaseClient = ReturnType<typeof createDatabase>['client'];

export async function runMigrations(db: Database) {
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
}

export async function ensureDataDirectory(url: string) {
  if (!url.startsWith('file:')) return;
  const target = url.replace(/^file:/, '').replace(/\?.*$/, '');
  const directory = path.dirname(target);
  const { mkdir } = await import('node:fs/promises');
  await mkdir(directory, { recursive: true });
}
