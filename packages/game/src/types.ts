/**
 * Shared domain types. These are the words the server, the engine and the client
 * all use — nothing in here may depend on a runtime.
 */

export type Phase = 'lobby' | 'question' | 'reveal' | 'cooldown';

export type Outcome = 'solved' | 'missed';

export interface Question {
  id: string;
  category: string;
  prompt: string;
  answer: string;
  /** Alternative spellings/answers that also count as correct. */
  accepted: string[];
  source?: string | null;
  imageUrl?: string | null;
  /** How often the question has been played / solved (drives difficulty). */
  plays: number;
  solves: number;
}

export interface Winner {
  playerId: string;
  name: string;
  at: number;
  elapsedMs: number;
  hints: number;
  /** Question points only. */
  points: number;
  streak: number;
  streakBonus: number;
  total: number;
}

export interface PlayerSummary {
  id: string;
  name: string;
  points: number;
  wins: number;
  streak: number;
  fastestMs: number | null;
  online: boolean;
}

export interface ChatMessage {
  id: string;
  kind: 'chat' | 'system' | 'notice' | 'announce';
  playerId?: string;
  name?: string;
  text: string;
  at: number;
  roundId?: string;
}

export interface LeaderboardRow {
  rank: number;
  id: string;
  name: string;
  points: number;
  rounds: number;
  average: number;
  fastestMs: number | null;
}

export type LeaderboardPeriod = 'today' | 'week' | 'month' | 'all';

export interface RoomStats {
  monthly: { rounds: number; players: number; solvedPct: number };
  total: { rounds: number; players: number };
}

export interface RoundView {
  id: string;
  number: number;
  phase: Phase;
  category: string | null;
  prompt: string | null;
  /** Answer with hidden letters, e.g. "P·R·S". Empty outside a question. */
  mask: string;
  hints: number;
  startedAt: number;
  endsAt: number;
  durationMs: number;
  winner: Winner | null;
  outcome: Outcome | null;
  /** Only present during reveal/cooldown. */
  answer: string | null;
}

export interface RoomSnapshot {
  serverNow: number;
  me: PlayerSummary | null;
  round: RoundView;
  players: PlayerSummary[];
  online: number;
  chat: ChatMessage[];
  stats: RoomStats;
  config: {
    questionSeconds: number;
    cooldownSeconds: number;
    revealSeconds: number;
    maxHints: number;
    room: string;
  };
}
