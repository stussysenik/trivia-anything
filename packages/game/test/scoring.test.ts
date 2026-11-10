import { describe, expect, it } from 'bun:test';
import {
  difficultyFactor,
  scoreRound,
  streakBonusFor,
  streakHeat,
} from '../src/scoring';

const base = { plays: 0, solves: 0, streakBefore: 0 };

describe('scoring', () => {
  it('starts at 1000 and loses 10 per second and 50 per hint', () => {
    const score = scoreRound({ ...base, elapsedMs: 4_000, hints: 1 });
    expect(score.base).toBe(1000 - 40 - 50);
    expect(score.points).toBe(910);
    expect(score.total).toBe(910);
  });

  it('never awards less than 100', () => {
    const slow = scoreRound({ ...base, elapsedMs: 45_000, hints: 3, streakBefore: 0 });
    expect(slow.points).toBe(400);
    expect(slow.points).toBeGreaterThanOrEqual(100);
    const floor = scoreRound({ ...base, elapsedMs: 45_000, hints: 30 });
    expect(floor.points).toBe(100);
  });

  it('halves easy questions and boosts hard ones after three plays', () => {
    expect(difficultyFactor(3, 3)).toBe(1);
    expect(difficultyFactor(10, 9)).toBe(0.5);
    expect(difficultyFactor(10, 1)).toBe(1.5);
  });

  it('adds a streak bonus every five wins, capped at 500', () => {
    expect(streakBonusFor(4)).toBe(0);
    expect(streakBonusFor(5)).toBe(100);
    expect(streakBonusFor(10)).toBe(200);
    expect(streakBonusFor(40)).toBe(500);
    expect(scoreRound({ ...base, elapsedMs: 0, hints: 0, streakBefore: 4 }).streakBonus).toBe(100);
  });

  it('maps streaks to flame heat', () => {
    expect(streakHeat(0)).toBe(0);
    expect(streakHeat(1)).toBe(1);
    expect(streakHeat(3)).toBe(2);
    expect(streakHeat(7)).toBe(3);
    expect(streakHeat(12)).toBe(4);
  });
});
