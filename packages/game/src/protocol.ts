import type {
  ChatMessage,
  LeaderboardPeriod,
  PlayerSummary,
  RoomSnapshot,
  RoomStats,
  RoundView,
} from './types';

/**
 * The wire protocol. One place where the server and the client agree — this is
 * what makes the realtime layer reviewable instead of scattered JSON literals.
 */

export interface ServerEvents {
  snapshot: { type: 'snapshot'; snapshot: RoomSnapshot };
  round: { type: 'round'; round: RoundView; serverNow: number };
  chat: { type: 'chat'; message: ChatMessage };
  players: { type: 'players'; players: PlayerSummary[]; online: number };
  stats: { type: 'stats'; stats: RoomStats };
  presence: { type: 'presence'; online: number };
  pong: { type: 'pong'; t: number; serverNow: number };
  error: { type: 'error'; message: string; code?: string };
}

export type ServerEvent = ServerEvents[keyof ServerEvents];

export type ClientEvent =
  | { type: 'message'; text: string }
  | { type: 'ping'; t: number }
  | { type: 'hint' }
  | { type: 'start' }
  | { type: 'next' }
  | { type: 'vote'; value: 'up' | 'down' }
  | { type: 'subscribe'; room: string };

export type { LeaderboardPeriod };

export const PROTOCOL_VERSION = 1;
