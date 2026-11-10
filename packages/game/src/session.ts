/**
 * Session machine: anonymous visitor → naming → joining → joined, with a
 * reconnecting state when the socket drops while playing.
 */

export type SessionPhase = 'anonymous' | 'naming' | 'joining' | 'joined' | 'reconnecting';

export interface SessionState {
  phase: SessionPhase;
  name: string;
  playerId: string | null;
  error: string | null;
  attempts: number;
}

export type SessionEvent =
  | { type: 'SUGGEST'; name: string }
  | { type: 'NAME'; name: string }
  | { type: 'JOIN' }
  | { type: 'JOINED'; playerId: string; name: string }
  | { type: 'FAILED'; message: string }
  | { type: 'DISCONNECTED' }
  | { type: 'RECONNECTED' }
  | { type: 'LEAVE' };

export const createSession = (): SessionState => ({
  phase: 'anonymous',
  name: '',
  playerId: null,
  error: null,
  attempts: 0,
});

export function reduceSession(state: SessionState, event: SessionEvent): SessionState {
  switch (event.type) {
    case 'SUGGEST':
      return state.phase === 'joined' ? state : { ...state, name: event.name };
    case 'NAME':
      return { ...state, name: event.name.slice(0, 20) };
    case 'JOIN':
      return { ...state, phase: 'joining', error: null };
    case 'JOINED':
      return {
        phase: 'joined',
        name: event.name,
        playerId: event.playerId,
        error: null,
        attempts: 0,
      };
    case 'FAILED':
      return {
        ...state,
        phase: state.playerId ? 'reconnecting' : 'naming',
        error: event.message,
        attempts: state.attempts + 1,
      };
    case 'DISCONNECTED':
      return state.phase === 'joined'
        ? { ...state, phase: 'reconnecting' }
        : state;
    case 'RECONNECTED':
      return state.phase === 'reconnecting' ? { ...state, phase: 'joined' } : state;
    case 'LEAVE':
      return createSession();
    default:
      return state;
  }
}

export function isPlaying(state: SessionState): boolean {
  return state.phase === 'joined' || state.phase === 'reconnecting';
}
