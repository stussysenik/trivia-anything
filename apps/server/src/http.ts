import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

import { generateName, isValidName, nameKey, normalizeName, type LeaderboardPeriod } from '@trivia/game';
import {
  createPlayer,
  findPlayerByName,
  getLeaderboard,
  getPlayerProfile,
  getRoomStats,
  toPlayerSummary,
  type Database,
} from '@trivia/db';

import type { Config } from './config';
import { authenticate, hashToken, newSessionToken, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, tokenFromRequest } from './auth';
import type { Room } from './room';

const PERIODS: LeaderboardPeriod[] = ['today', 'week', 'month', 'all'];

export function createApp({ db, room, config }: { db: Database; room: Room; config: Config }) {
  const app = new Hono();

  app.use('*', async (c, next) => {
    const origin = c.req.header('origin');
    if (origin && config.origins.includes(origin)) {
      c.header('Access-Control-Allow-Origin', origin);
      c.header('Access-Control-Allow-Credentials', 'true');
      c.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      c.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      c.header('Vary', 'Origin');
    }
    if (c.req.method === 'OPTIONS') return c.body(null, 204);
    await next();
  });

  app.get('/api/health', (c) =>
    c.json({
      ok: true,
      room: room.phase,
      online: room.online,
      questions: room.questionsInPool,
      now: Date.now(),
    }),
  );

  app.get('/api/me', async (c) => {
    const player = await authenticate(db, c.req.raw);
    return c.json({ player: player ? toPlayerSummary(player, room.online > 0) : null });
  });

  app.post('/api/session', async (c) => {
    const existingToken = tokenFromRequest(c.req.raw);
    if (existingToken) {
      const { findPlayerByToken } = await import('@trivia/db');
      const existing = await findPlayerByToken(db, hashToken(existingToken));
      if (existing) {
        return c.json({ player: toPlayerSummary(existing, true), token: existingToken });
      }
    }

    const body = await c.req.json().catch(() => ({}) as { name?: unknown });
    const requested = typeof body.name === 'string' ? normalizeName(body.name) : '';

    let name = requested;
    if (!name) {
      for (let i = 0; i < 8; i++) {
        const candidate = generateName();
        if (!(await findPlayerByName(db, nameKey(candidate)))) {
          name = candidate;
          break;
        }
      }
    }
    if (!name) return c.json({ error: 'Could not find a free name. Try again.' }, 503);
    if (!isValidName(name)) {
      return c.json({ error: 'Use 2–20 letters, numbers, spaces, dots or hyphens.' }, 400);
    }
    if (await findPlayerByName(db, nameKey(name))) {
      return c.json({ error: 'That name is taken. Try another.' }, 409);
    }

    const token = newSessionToken();
    const player = await createPlayer(db, {
      id: crypto.randomUUID(),
      name,
      nameKey: nameKey(name),
      tokenHash: hashToken(token),
      now: Date.now(),
    });
    if (!player) return c.json({ error: 'Could not create player.' }, 500);

    setCookie(c, SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'Lax',
      secure: config.isProduction,
      path: '/',
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    return c.json({ player: toPlayerSummary(player, true), token }, 201);
  });

  app.post('/api/logout', (c) => {
    deleteCookie(c, SESSION_COOKIE, { path: '/' });
    return c.json({ ok: true });
  });

  app.get('/api/snapshot', async (c) => {
    const player = await authenticate(db, c.req.raw);
    return c.json(await room.snapshotFor(player?.id ?? null));
  });

  app.get('/api/leaderboard', async (c) => {
    const requested = (c.req.query('period') ?? 'month') as LeaderboardPeriod;
    const period = PERIODS.includes(requested) ? requested : 'month';
    const limit = Math.min(Math.max(Number(c.req.query('limit') ?? 25), 1), 100);
    const rows = await getLeaderboard(db, period, Date.now(), limit);
    return c.json({ period, rows, now: Date.now() });
  });

  app.get('/api/players/:name', async (c) => {
    const param = c.req.param('name');
    const profile = await getPlayerProfile(db, nameKey(param));
    if (!profile) return c.json({ error: 'Player not found' }, 404);
    return c.json(profile);
  });

  app.get('/api/stats', async (c) => c.json(await getRoomStats(db, Date.now())));

  app.notFound((c) => c.json({ error: 'Not found' }, 404));

  app.onError((error, c) => {
    console.error('HTTP error', error);
    return c.json({ error: 'Something went wrong.' }, 500);
  });

  // `getCookie` is imported for the cookie helpers and kept for local debugging.
  void getCookie;

  return app;
}
