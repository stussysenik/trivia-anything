import {
  DIFFICULTY_SAMPLE,
  EASY_SOLVE_RATE,
  HARD_SOLVE_RATE,
  POINT_MIN,
  POINT_PER_HINT,
  POINT_PER_SECOND,
  POINT_START,
  STREAK_BONUS_CAP,
  STREAK_BONUS_PER_STEP,
  STREAK_STEP,
} from './timing';

export interface ScoreInput {
  elapsedMs: number;
  hints: number;
  plays: number;
  solves: number;
  /** Wins in a row *before* this round. */
  streakBefore: number;
}

export interface ScoreBreakdown {
  base: number;
  difficulty: number;
  difficultyLabel: 'easy' | 'normal' | 'hard';
  points: number;
  streak: number;
  streakBonus: number;
  total: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Rounds to the nearest 10, so leaderboards stay readable. */
export const roundTo10 = (value: number) => Math.round(value / 10) * 10;

/**
 * Easy questions are worth half, hard questions one and a half. A question only
 * gets a rating after it has been played more than three times.
 */
export function difficultyFactor(plays: number, solves: number): number {
  if (plays <= DIFFICULTY_SAMPLE) return 1;
  const rate = solves / plays;
  if (rate > EASY_SOLVE_RATE) return 0.5;
  if (rate < HARD_SOLVE_RATE) return 1.5;
  return 1;
}

export function difficultyLabel(
  factor: number,
): 'easy' | 'normal' | 'hard' {
  return factor < 1 ? 'easy' : factor > 1 ? 'hard' : 'normal';
}

/** +100 for every five wins in the streak, capped at +500. */
export function streakBonusFor(streak: number): number {
  if (streak < STREAK_STEP) return 0;
  const steps = Math.floor(streak / STREAK_STEP);
  return Math.min(steps * STREAK_BONUS_PER_STEP, STREAK_BONUS_CAP);
}

export function scoreRound({
  elapsedMs,
  hints,
  plays,
  solves,
  streakBefore,
}: ScoreInput): ScoreBreakdown {
  const seconds = clamp(Math.floor(elapsedMs / 1000), 0, 45);
  const base = clamp(
    POINT_START - seconds * POINT_PER_SECOND - hints * POINT_PER_HINT,
    POINT_MIN,
    POINT_START,
  );
  const difficulty = difficultyFactor(plays, solves);
  const points = Math.max(POINT_MIN, roundTo10(base * difficulty));
  const streak = streakBefore + 1;
  const streakBonus = streakBonusFor(streak);
  return {
    base,
    difficulty,
    difficultyLabel: difficultyLabel(difficulty),
    points,
    streak,
    streakBonus,
    total: points + streakBonus,
  };
}

/** Flame intensity for the streak pill. */
export function streakHeat(streak: number): 0 | 1 | 2 | 3 | 4 {
  if (streak <= 0) return 0;
  if (streak < 2) return 1;
  if (streak < 5) return 2;
  if (streak < 10) return 3;
  return 4;
}

export function formatPoints(points: number): string {
  return new Intl.NumberFormat('en-US').format(points);
}

export function formatSeconds(ms: number): string {
  if (!Number.isFinite(ms)) return '—';
  return `${(ms / 1000).toFixed(2)}s`;
}
