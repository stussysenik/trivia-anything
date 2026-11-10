import { describe, expect, it } from 'bun:test';
import {
  createRound,
  reduceRound,
  roundView,
  startRound,
} from '../src/round';
import { COOLDOWN_MS, HINT_INTERVAL_MS, QUESTION_MS, REVEAL_MS } from '../src/timing';
import type { Question } from '../src/types';

const question: Question = {
  id: 'q-paris',
  category: 'Geography',
  prompt: 'Capital of France?',
  answer: 'Paris',
  accepted: [],
  plays: 0,
  solves: 0,
};

const started = () => startRound(1_000, 'r1', question, 1);

describe('round lifecycle', () => {
  it('starts in the lobby and moves to a question', () => {
    const lobby = createRound();
    expect(lobby.phase).toBe('lobby');
    const state = started();
    expect(state.phase).toBe('question');
    expect(state.endsAt).toBe(1_000 + QUESTION_MS);
    expect(roundView(state, 1_000).prompt).toBe(question.prompt);
    expect(roundView(state, 1_000).answer).toBeNull();
  });

  it('reveals hints at ten second intervals, never more than three', () => {
    let state = started();
    let result = reduceRound(state, { type: 'TICK', now: 1_000 + HINT_INTERVAL_MS });
    expect(result.state.hints).toBe(1);
    result = reduceRound(result.state, { type: 'TICK', now: 1_000 + 35_000 });
    expect(result.state.hints).toBe(3);
    result = reduceRound(result.state, { type: 'TICK', now: 1_000 + 44_000 });
    expect(result.state.hints).toBe(3);
  });

  it('awards the first correct answer and ignores later ones', () => {
    const state = started();
    const at = 1_000 + 3_500;
    const first = reduceRound(state, {
      type: 'ANSWER',
      now: at,
      playerId: 'p1',
      name: 'ada',
      text: 'I think Paris',
      streakBefore: 2,
    });
    expect(first.state.phase).toBe('reveal');
    expect(first.state.winner?.playerId).toBe('p1');
    expect(first.state.winner?.elapsedMs).toBe(3_500);
    expect(first.state.winner?.points).toBe(970);
    expect(first.state.winner?.streak).toBe(3);
    expect(first.effects[0]?.type).toBe('ROUND_SETTLED');

    const second = reduceRound(first.state, {
      type: 'ANSWER',
      now: at + 100,
      playerId: 'p2',
      name: 'grace',
      text: 'paris',
      streakBefore: 0,
    });
    expect(second.state.winner?.playerId).toBe('p1');
    expect(second.effects).toHaveLength(0);
  });

  it('ignores wrong answers', () => {
    const result = reduceRound(started(), {
      type: 'ANSWER',
      now: 5_000,
      playerId: 'p1',
      name: 'ada',
      text: 'Lyon',
      streakBefore: 0,
    });
    expect(result.state.phase).toBe('question');
    expect(result.state.winner).toBeNull();
  });

  it('settles a missed round when time runs out', () => {
    const result = reduceRound(started(), {
      type: 'TICK',
      now: 1_000 + QUESTION_MS,
    });
    expect(result.state.phase).toBe('reveal');
    expect(result.state.outcome).toBe('missed');
    expect(result.effects[0]).toMatchObject({ type: 'ROUND_SETTLED', outcome: 'missed' });
  });

  it('walks reveal → cooldown → asks the host for the next question', () => {
    let state = reduceRound(started(), {
      type: 'TICK',
      now: 1_000 + QUESTION_MS,
    }).state;
    const revealEndsAt = state.endsAt;
    expect(revealEndsAt).toBe(1_000 + QUESTION_MS + REVEAL_MS);

    state = reduceRound(state, { type: 'TICK', now: revealEndsAt }).state;
    expect(state.phase).toBe('cooldown');

    const done = reduceRound(state, { type: 'TICK', now: revealEndsAt + COOLDOWN_MS });
    expect(done.state.phase).toBe('lobby');
    expect(done.effects).toEqual([{ type: 'NEXT_QUESTION' }]);
  });

  it('reveals the answer and mask only during a question/reveal', () => {
    const state = started();
    expect(roundView(state, 1_000).answer).toBeNull();
    const reveal = reduceRound(state, {
      type: 'ANSWER',
      now: 2_000,
      playerId: 'p1',
      name: 'ada',
      text: 'paris',
      streakBefore: 0,
    }).state;
    expect(roundView(reveal, 2_000).answer).toBe('Paris');
    expect(roundView(reveal, 2_000).prompt).toBeNull();
  });

  it('lets a player ask for a hint, up to the ladder maximum', () => {
    let state = started();
    for (let i = 0; i < 5; i++) {
      state = reduceRound(state, { type: 'HINT', now: 2_000 + i }).state;
    }
    expect(state.hints).toBe(3);
  });
});
