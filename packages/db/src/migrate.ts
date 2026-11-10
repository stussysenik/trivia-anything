import { DEFAULT_DATABASE_URL, createDatabase, ensureDataDirectory, runMigrations } from './client';

if (import.meta.main) {
  const url = process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL;
  await ensureDataDirectory(url);
  const { db, client } = createDatabase(url);
  try {
    await runMigrations(db);
    console.log('Migrations applied.');
  } finally {
    client.close();
  }
}
