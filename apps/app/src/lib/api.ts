import Constants from 'expo-constants';
import { Platform } from 'react-native';

import type {
  ChatMessage,
  LeaderboardPeriod,
  LeaderboardRow,
  PlayerSummary,
  RoomSnapshot,
  RoomStats,
} from '@trivia/game';

import { getToken, setToken } from './storage';

/**
 * The API origin. Priority:
 *  1. EXPO_PUBLIC_API_URL (set this for devices pointing at a LAN server)
 *  2. the Metro host, so a phone on the same network finds the server
 *  3. localhost:8787
 */
function inferApiUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:8787`;
  }

  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { expoGoConfig?: { debuggerHost?: string } }).expoGoConfig?.debuggerHost;
  const host = hostUri?.split(':')[0];
  return host ? `http://${host}:8787` : 'http://localhost:8787';
}

export const API_URL = inferApiUrl();

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = Platform.OS === 'web' ? null : await getToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const payload = (await response.json()) as { error?: string };
      if (payload.error) message = payload.error;
    } catch {
      /* non-JSON error */
    }
    throw new ApiError(message, response.status);
  }
  return (await response.json()) as T;
}

export async function fetchMe(): Promise<PlayerSummary | null> {
  const payload = await request<{ player: PlayerSummary | null }>('/api/me');
  return payload.player;
}

export async function signIn(name?: string): Promise<PlayerSummary> {
  const payload = await request<{ player: PlayerSummary; token?: string }>('/api/session', {
    method: 'POST',
    body: JSON.stringify(name ? { name } : {}),
  });
  if (Platform.OS !== 'web' && payload.token) await setToken(payload.token);
  return payload.player;
}

export async function signOut(): Promise<void> {
  await request<{ ok: boolean }>('/api/logout', { method: 'POST' }).catch(() => undefined);
  await setToken(null);
}

export async function fetchLeaderboard(period: LeaderboardPeriod, limit = 25): Promise<LeaderboardRow[]> {
  const payload = await request<{ rows: LeaderboardRow[] }>(`/api/leaderboard?period=${period}&limit=${limit}`);
  return payload.rows;
}

export async function fetchStats(): Promise<RoomStats> {
  return request<RoomStats>('/api/stats');
}

export interface PlayerRound {
  id: string;
  number: number;
  endedAt: number;
  elapsedMs: number | null;
  points: number;
  hints: number;
  prompt: string;
  category: string;
  answer: string;
}

export interface PlayerProfile {
  player: PlayerSummary;
  createdAt: number;
  bestStreak: number;
  lastWinAt: number | null;
  recent: PlayerRound[];
}

export async function fetchPlayer(name: string): Promise<PlayerProfile | null> {
  try {
    return await request<PlayerProfile>(`/api/players/${encodeURIComponent(name)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function fetchSnapshot(): Promise<RoomSnapshot> {
  return request<RoomSnapshot>('/api/snapshot');
}

export function buildSocketUrl(): string {
  const url = new URL(API_URL);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.pathname = '/ws';
  url.searchParams.set('room', 'trivia');
  return url.toString();
}

export type { ChatMessage };
