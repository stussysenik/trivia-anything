/**
 * Connection machine for the realtime socket. It replaces the usual pile of
 * `isConnecting` / `isReconnecting` / `isOnline` booleans with one explicit state,
 * a retry deadline and a quality level for the UI.
 */

export type ConnectionPhase =
  | 'idle'
  | 'connecting'
  | 'live'
  | 'degraded'
  | 'reconnecting'
  | 'offline';

export interface ConnectionState {
  phase: ConnectionPhase;
  attempts: number;
  retryAt: number | null;
  lastMessageAt: number | null;
  error: string | null;
  latencyMs: number | null;
}

export type ConnectionEvent =
  | { type: 'CONNECT'; now: number }
  | { type: 'OPEN'; now: number }
  | { type: 'MESSAGE'; now: number; latencyMs?: number }
  | { type: 'STALE'; now: number }
  | { type: 'DISCONNECT'; now: number }
  | { type: 'ERROR'; now: number; message: string }
  | { type: 'RETRY'; now: number };

export const createConnection = (): ConnectionState => ({
  phase: 'idle',
  attempts: 0,
  retryAt: null,
  lastMessageAt: null,
  error: null,
  latencyMs: null,
});

export function backoffMs(attempts: number): number {
  return Math.min(500 * 2 ** Math.max(attempts, 0), 15_000);
}

export function reduceConnection(
  state: ConnectionState,
  event: ConnectionEvent,
): ConnectionState {
  switch (event.type) {
    case 'CONNECT':
      return { ...state, phase: 'connecting', retryAt: null, error: null };
    case 'OPEN':
      return {
        ...state,
        phase: 'live',
        attempts: 0,
        retryAt: null,
        error: null,
        lastMessageAt: event.now,
      };
    case 'MESSAGE':
      return {
        ...state,
        phase: 'live',
        lastMessageAt: event.now,
        latencyMs: event.latencyMs ?? state.latencyMs,
      };
    case 'STALE':
      if (state.phase !== 'live') return state;
      return {
        ...state,
        phase: 'degraded',
        retryAt: event.now + backoffMs(state.attempts),
      };
    case 'DISCONNECT':
      return {
        ...state,
        phase: state.attempts >= 6 ? 'offline' : 'reconnecting',
        attempts: state.attempts + 1,
        retryAt: event.now + backoffMs(state.attempts + 1),
        error: 'Connection lost',
      };
    case 'ERROR':
      return {
        ...state,
        phase: 'reconnecting',
        attempts: state.attempts + 1,
        retryAt: event.now + backoffMs(state.attempts + 1),
        error: event.message,
      };
    case 'RETRY':
      if (state.phase !== 'reconnecting' && state.phase !== 'degraded') return state;
      if (state.retryAt !== null && event.now < state.retryAt) return state;
      return { ...state, phase: 'connecting', retryAt: null };
    default:
      return state;
  }
}

/** 0–3 for the signal-bars indicator. */
export function connectionLevel(state: ConnectionState): 0 | 1 | 2 | 3 {
  switch (state.phase) {
    case 'live':
      return 3;
    case 'degraded':
      return 2;
    case 'reconnecting':
    case 'connecting':
      return 1;
    default:
      return 0;
  }
}

export function connectionLabel(state: ConnectionState): string {
  switch (state.phase) {
    case 'live':
      return state.latencyMs !== null ? `${state.latencyMs} ms` : 'Live';
    case 'degraded':
      return 'Slow';
    case 'reconnecting':
      return 'Reconnecting';
    case 'offline':
      return 'Offline';
    case 'connecting':
      return 'Connecting';
    default:
      return 'Offline';
  }
}
