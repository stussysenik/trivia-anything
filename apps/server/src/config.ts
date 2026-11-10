import path from 'node:path';

const root = path.resolve(import.meta.dir, '../../..');

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return value === '1' || value.toLowerCase() === 'true';
}

export interface Config {
  port: number;
  databaseUrl: string;
  tursoAuthToken: string | undefined;
  sessionSecret: string;
  origins: string[];
  seedOnBoot: boolean;
  seedDemo: boolean;
  isProduction: boolean;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const databaseUrl = env.DATABASE_URL?.trim() || `file:${path.join(root, '.data/trivia.db')}`;
  return {
    port: Number(env.PORT ?? 8787),
    databaseUrl,
    tursoAuthToken: env.TURSO_AUTH_TOKEN || undefined,
    sessionSecret: env.SESSION_SECRET?.trim() || 'dev-only-change-me',
    origins: (env.APP_ORIGINS ?? 'http://localhost:8081,http://localhost:19006,http://localhost:8082')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    seedOnBoot: bool(env.SEED_ON_BOOT, true),
    seedDemo: bool(env.SEED_DEMO, true),
    isProduction: env.NODE_ENV === 'production',
  };
}
