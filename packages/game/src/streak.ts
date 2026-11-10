import { STREAK_WINDOW_MS } from './timing';

/**
 * Streak machine. A win within an hour continues the streak; a gap of an hour
 * or more starts a new one. The machine never derives anything from React state.
 */

export interface StreakState {
  count: number;
  lastWinAt: number | null;
  expiresAt: number | null;
  best: number;
}

export type StreakEvent =
  | { type: 'WIN'; now: number }
  | { type: 'LOSE' }
  | { type: 'TICK'; now: number }
  | { type: 'HYDRATE'; count: number; lastWinAt: number | null; best: number };

export const createStreak = (): StreakState => ({
  count: 0,
  lastWinAt: null,
  expiresAt: null,
  best: 0,
});

export function reduceStreak(state: StreakState, event: StreakEvent): StreakState {
  switch (event.type) {
    case 'WIN': {
      const continues =
        state.lastWinAt !== null && event.now - state.lastWinAt < STREAK_WINDOW_MS;
      const count = continues ? state.count + 1 : 1;
      return {
        count,
        lastWinAt: event.now,
        expiresAt: event.now + STREAK_WINDOW_MS,
        best: Math.max(state.best, count),
      };
    }
    case 'LOSE':
      return { ...state, count: 0, lastWinAt: null, expiresAt: null };
    case 'TICK':
      if (state.expiresAt !== null && event.now >= state.expiresAt) {
        return { ...state, count: 0, lastWinAt: null, expiresAt: null };
      }
      return state;
    case 'HYDRATE':
      return {
        count: event.count,
        lastWinAt: event.lastWinAt,
        expiresAt:
          event.lastWinAt === null ? null : event.lastWinAt + STREAK_WINDOW_MS,
        best: event.best,
      };
    default:
      return state;
  }
}

/** Active streak as of `now`, used when the server scores a round. */
export function activeStreak(
  state: Pick<StreakState, 'count' | 'lastWinAt'>,
  now: number,
): number {
  if (state.lastWinAt === null) return 0;
  return now - state.lastWinAt < STREAK_WINDOW_MS ? state.count : 0;
}
