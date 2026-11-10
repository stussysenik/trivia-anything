import { matchesAnswer } from './answer';
import { hintsForElapsed, maskAnswer } from './hints';
import { scoreRound } from './scoring';
import {
  COOLDOWN_MS,
  HINT_INTERVAL_MS,
  MAX_HINTS,
  QUESTION_MS,
  REVEAL_MS,
} from './timing';
import type { Outcome, Phase, Question, RoundView, Winner } from './types';

/**
 * Round lifecycle machine (authoritative on the server):
 *
 *   lobby ──START──▶ question ──TICK(45s)/ANSWER──▶ reveal ──TICK(9s)──▶ cooldown
 *     ▲                  ▲                                                  │
 *     └──────────────────┴──────────── TICK(4s) / SKIP ─────────────────────┘
 *
 * The machine is pure: it receives `now`, returns deadlines and declarative
 * effects. The server executes effects (persist, score, pick the next question).
 */

export interface RoundState {
  phase: Phase;
  roundId: string;
  number: number;
  question: Question | null;
  startedAt: number;
  endsAt: number;
  durationMs: number;
  hints: number;
  winner: Winner | null;
  outcome: Outcome | null;
}

export type RoundEffect =
  | {
      type: 'ROUND_SETTLED';
      roundId: string;
      questionId: string;
      startedAt: number;
      endedAt: number;
      outcome: Outcome;
      winner: Winner | null;
      hints: number;
    }
  | { type: 'NEXT_QUESTION' }
  | { type: 'HINT_REVEALED'; hints: number };

export type RoundEvent =
  | { type: 'START'; now: number; roundId: string; question: Question }
  | { type: 'TICK'; now: number }
  | {
      type: 'ANSWER';
      now: number;
      playerId: string;
      name: string;
      text: string;
      streakBefore: number;
    }
  | { type: 'HINT'; now: number }
  | { type: 'SKIP'; now: number }
  | { type: 'RESET'; now: number };

export interface RoundTransition {
  state: RoundState;
  effects: RoundEffect[];
}

export const createRound = (): RoundState => ({
  phase: 'lobby',
  roundId: '',
  number: 0,
  question: null,
  startedAt: 0,
  endsAt: 0,
  durationMs: QUESTION_MS,
  hints: 0,
  winner: null,
  outcome: null,
});

export function startRound(
  now: number,
  roundId: string,
  question: Question,
  number: number,
): RoundState {
  return {
    phase: 'question',
    roundId,
    number,
    question,
    startedAt: now,
    endsAt: now + QUESTION_MS,
    durationMs: QUESTION_MS,
    hints: 0,
    winner: null,
    outcome: null,
  };
}

const unchanged = (state: RoundState): RoundTransition => ({ state, effects: [] });

function settle(
  state: RoundState,
  now: number,
  outcome: Outcome,
  winner: Winner | null,
): RoundTransition {
  const next: RoundState = {
    ...state,
    phase: 'reveal',
    outcome,
    winner,
    endsAt: now + REVEAL_MS,
  };
  return {
    state: next,
    effects: [
      {
        type: 'ROUND_SETTLED',
        roundId: state.roundId,
        questionId: state.question?.id ?? '',
        startedAt: state.startedAt,
        endedAt: now,
        outcome,
        winner,
        hints: state.hints,
      },
    ],
  };
}

export function reduceRound(
  state: RoundState,
  event: RoundEvent,
): RoundTransition {
  switch (event.type) {
    case 'START':
      return {
        state: startRound(event.now, event.roundId, event.question, state.number + 1),
        effects: [],
      };

    case 'RESET':
      return { state: { ...createRound(), number: state.number }, effects: [] };

    case 'TICK': {
      if (state.phase === 'question') {
        const elapsed = event.now - state.startedAt;
        const wanted = hintsForElapsed(elapsed, HINT_INTERVAL_MS);
        let next = state;
        const effects: RoundEffect[] = [];
        if (wanted > state.hints) {
          next = { ...state, hints: wanted };
          effects.push({ type: 'HINT_REVEALED', hints: wanted });
        }
        if (event.now >= state.endsAt) return settle(next, event.now, 'missed', null);
        return { state: next, effects };
      }
      if (state.phase === 'reveal' && event.now >= state.endsAt) {
        return {
          state: { ...state, phase: 'cooldown', endsAt: event.now + COOLDOWN_MS },
          effects: [],
        };
      }
      if (state.phase === 'cooldown' && event.now >= state.endsAt) {
        return {
          state: {
            ...createRound(),
            number: state.number,
          },
          effects: [{ type: 'NEXT_QUESTION' }],
        };
      }
      return unchanged(state);
    }

    case 'ANSWER': {
      if (state.phase !== 'question' || state.winner || !state.question) {
        return unchanged(state);
      }
      if (!matchesAnswer(event.text, state.question)) return unchanged(state);
      if (event.now < state.startedAt) return unchanged(state);

      const elapsed = Math.min(
        Math.max(event.now - state.startedAt, 0),
        QUESTION_MS,
      );
      const hints = Math.max(
        state.hints,
        hintsForElapsed(elapsed, HINT_INTERVAL_MS),
      );
      const score = scoreRound({
        elapsedMs: elapsed,
        hints,
        plays: state.question.plays,
        solves: state.question.solves,
        streakBefore: event.streakBefore,
      });
      const winner: Winner = {
        playerId: event.playerId,
        name: event.name,
        at: event.now,
        elapsedMs: elapsed,
        hints,
        points: score.points,
        streak: score.streak,
        streakBonus: score.streakBonus,
        total: score.total,
      };
      return settle({ ...state, hints }, event.now, 'solved', winner);
    }

    case 'HINT': {
      if (state.phase !== 'question' || state.hints >= MAX_HINTS) {
        return unchanged(state);
      }
      const hints = state.hints + 1;
      return {
        state: { ...state, hints },
        effects: [{ type: 'HINT_REVEALED', hints }],
      };
    }

    case 'SKIP': {
      if (state.phase === 'question') {
        return settle(state, event.now, 'missed', null);
      }
      if (state.phase === 'reveal' || state.phase === 'cooldown') {
        return {
          state: { ...createRound(), number: state.number },
          effects: [{ type: 'NEXT_QUESTION' }],
        };
      }
      return unchanged(state);
    }

    default:
      return unchanged(state);
  }
}

/** A serialisable, answer-free view of the round for every client. */
export function roundView(state: RoundState, now: number): RoundView {
  const revealed = state.phase === 'reveal' || state.phase === 'cooldown';
  return {
    id: state.roundId,
    number: state.number,
    phase: state.phase,
    category: state.question?.category ?? null,
    prompt: state.phase === 'question' ? (state.question?.prompt ?? null) : null,
    mask: state.question && state.phase === 'question' ? maskAnswer(state.question.answer, state.hints) : '',
    hints: state.hints,
    startedAt: state.startedAt,
    endsAt: state.endsAt,
    durationMs: state.durationMs,
    winner: state.winner,
    outcome: state.outcome,
    answer: revealed ? (state.question?.answer ?? null) : null,
  };
}

export function isRoundOver(state: RoundState): boolean {
  return state.phase === 'reveal' || state.phase === 'cooldown';
}

export function remainingMs(state: RoundState, now: number): number {
  return Math.max(0, state.endsAt - now);
}
