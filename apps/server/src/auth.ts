import { createHash, randomBytes } from 'node:crypto';

import type { Database, PlayerRow } from '@trivia/db';
import { findPlayerByToken } from '@trivia/db';

/**
 * Sessions are opaque random tokens. Only the sha256 hash is stored, so a database
 * leak cannot be replayed. The same token is a bearer token for native clients and
 * an httpOnly cookie for the web app.
 */

export function newSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function tokenFromCookieHeader(cookieHeader: string | null, name = 'tr_session'): string | null {
  if (!cookieHeader) return null;
  for (const pair of cookieHeader.split(';')) {
    const [key, ...rest] = pair.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

export function tokenFromRequest(request: Request): string | null {
  const header = request.headers.get('authorization');
  if (header?.startsWith('Bearer ')) return header.slice(7).trim() || null;
  const query = new URL(request.url).searchParams.get('token');
  if (query) return query;
  return tokenFromCookieHeader(request.headers.get('cookie'));
}

export async function authenticate(db: Database, request: Request): Promise<PlayerRow | null> {
  const token = tokenFromRequest(request);
  if (!token) return null;
  return (await findPlayerByToken(db, hashToken(token))) ?? null;
}

export const SESSION_COOKIE = 'tr_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 180;
