import { describe, expect, it } from 'bun:test';
import {
  connectionLevel,
  createConnection,
  reduceConnection,
} from '../src/connection';
import { createComposer, reduceComposer } from '../src/composer';
import { activeStreak, createStreak, reduceStreak } from '../src/streak';
import { createSession, reduceSession } from '../src/session';

describe('connection machine', () => {
  it('goes live, degrades and reconnects with backoff', () => {
    let state = createConnection();
    state = reduceConnection(state, { type: 'CONNECT', now: 0 });
    expect(state.phase).toBe('connecting');
    state = reduceConnection(state, { type: 'OPEN', now: 10 });
    expect(state.phase).toBe('live');
    expect(connectionLevel(state)).toBe(3);

    state = reduceConnection(state, { type: 'DISCONNECT', now: 20 });
    expect(state.phase).toBe('reconnecting');
    expect(state.retryAt).toBe(20 + 1_000);
    expect(connectionLevel(state)).toBe(1);

    const tooEarly = reduceConnection(state, { type: 'RETRY', now: 500 });
    expect(tooEarly.phase).toBe('reconnecting');
    const retrying = reduceConnection(state, { type: 'RETRY', now: 1_020 });
    expect(retrying.phase).toBe('connecting');
  });

  it('gives up into offline after repeated failures', () => {
    let state = createConnection();
    for (let i = 0; i < 7; i++) {
      state = reduceConnection(state, { type: 'DISCONNECT', now: i * 1_000 });
    }
    expect(state.phase).toBe('offline');
    expect(connectionLevel(state)).toBe(0);
  });
});

describe('composer machine', () => {
  it('opens the command palette on slash and completes it', () => {
    let state = createComposer();
    state = reduceComposer(state, { type: 'INPUT', value: '/hi', now: 0 });
    expect(state.mode).toBe('command');
    expect(state.matches).toEqual(['hint']);
    state = reduceComposer(state, { type: 'ACCEPT' });
    expect(state.value).toBe('/hint');
    expect(state.mode).toBe('idle');
  });

  it('opens mentions and completes a name', () => {
    let state = createComposer();
    state = reduceComposer(state, { type: 'INPUT', value: 'hi @ad', now: 0 }, ['ada', 'adoring']);
    expect(state.mode).toBe('mention');
    expect(state.matches).toEqual(['ada', 'adoring']);
    state = reduceComposer(state, { type: 'ACCEPT' });
    expect(state.value).toBe('hi @ada ');
  });

  it('submits once, clears, then rate limits', () => {
    let state = createComposer();
    state = reduceComposer(state, { type: 'INPUT', value: 'paris', now: 0 });
    state = reduceComposer(state, { type: 'SUBMIT', now: 0 });
    expect(state.status).toBe('sending');
    expect(state.value).toBe('paris');
    state = reduceComposer(state, { type: 'SENT', now: 0 });
    expect(state.value).toBe('');
    expect(state.status).toBe('cooldown');
    state = reduceComposer(state, { type: 'INPUT', value: 'lyon', now: 100 });
    state = reduceComposer(state, { type: 'SUBMIT', now: 100 });
    expect(state.status).toBe('cooldown');
    state = reduceComposer(state, { type: 'TICK', now: 2_000 });
    expect(state.status).toBe('idle');
  });

  it('caps messages at 200 characters', () => {
    const state = reduceComposer(createComposer(), {
      type: 'INPUT',
      value: 'x'.repeat(400),
      now: 0,
    });
    expect(state.value).toHaveLength(200);
  });
});

describe('streak machine', () => {
  it('continues within an hour and expires after it', () => {
    let state = createStreak();
    state = reduceStreak(state, { type: 'WIN', now: 0 });
    state = reduceStreak(state, { type: 'WIN', now: 1_000 });
    expect(state.count).toBe(2);
    expect(activeStreak(state, 2_000)).toBe(2);
    state = reduceStreak(state, { type: 'TICK', now: 60 * 60 * 1000 + 1_000 });
    expect(state.count).toBe(0);
  });

  it('starts a new streak after a long gap', () => {
    let state = createStreak();
    state = reduceStreak(state, { type: 'WIN', now: 0 });
    state = reduceStreak(state, { type: 'WIN', now: 2 * 60 * 60 * 1000 });
    expect(state.count).toBe(1);
    expect(state.best).toBe(1);
  });
});

describe('session machine', () => {
  it('names, joins and survives a reconnect', () => {
    let state = createSession();
    state = reduceSession(state, { type: 'SUGGEST', name: 'quietOtter3' });
    state = reduceSession(state, { type: 'JOIN' });
    expect(state.phase).toBe('joining');
    state = reduceSession(state, { type: 'JOINED', playerId: 'p1', name: 'quietOtter3' });
    expect(state.phase).toBe('joined');
    state = reduceSession(state, { type: 'DISCONNECTED' });
    expect(state.phase).toBe('reconnecting');
    state = reduceSession(state, { type: 'RECONNECTED' });
    expect(state.phase).toBe('joined');
  });
});
