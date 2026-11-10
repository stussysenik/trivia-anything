import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  createSession,
  generateName,
  isValidName,
  reduceSession,
  type PlayerSummary,
  type SessionPhase,
  type SessionState,
} from '@trivia/game';

import { fetchMe, signIn, signOut as apiSignOut } from './api';

interface SessionValue {
  phase: SessionPhase;
  player: PlayerSummary | null;
  name: string;
  error: string | null;
  signedIn: boolean;
  busy: boolean;
  ready: boolean;
  suggestName: () => void;
  setName: (name: string) => void;
  join: (name?: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  refreshPlayer: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>(() => {
    const initial = createSession();
    return reduceSession(initial, { type: 'SUGGEST', name: generateName() });
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const player = await fetchMe();
        if (cancelled) return;
        if (player) {
          setState((current) =>
            reduceSession(current, { type: 'JOINED', playerId: player.id, name: player.name }),
          );
        }
      } catch {
        /* offline: stay anonymous, the room will reconnect */
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const suggestName = useCallback(() => {
    setState((current) => reduceSession(current, { type: 'SUGGEST', name: generateName() }));
  }, []);

  const setName = useCallback((name: string) => {
    setState((current) => reduceSession(current, { type: 'NAME', name }));
  }, []);

  const join = useCallback(
    async (requested?: string) => {
      const name = (requested ?? state.name).trim();
      if (!isValidName(name)) {
        setState((current) => ({
          ...current,
          phase: current.playerId ? current.phase : 'naming',
          error: 'Use 2–20 letters, numbers, spaces, dots or hyphens.',
        }));
        return false;
      }
      setState((current) => reduceSession(reduceSession(current, { type: 'NAME', name }), { type: 'JOIN' }));
      try {
        const player = await signIn(name);
        setState((current) =>
          reduceSession(current, { type: 'JOINED', playerId: player.id, name: player.name }),
        );
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Could not join. Try again.';
        setState((current) => reduceSession(current, { type: 'FAILED', message }));
        return false;
      }
    },
    [state.name],
  );

  const signOut = useCallback(async () => {
    await apiSignOut();
    const fresh = reduceSession(createSession(), { type: 'SUGGEST', name: generateName() });
    setState(fresh);
  }, []);

  const refreshPlayer = useCallback(async () => {
    try {
      const player = await fetchMe();
      if (player) {
        setState((current) =>
          reduceSession(current, { type: 'JOINED', playerId: player.id, name: player.name }),
        );
      }
    } catch {
      /* keep current */
    }
  }, []);

  const value = useMemo<SessionValue>(
    () => ({
      phase: state.phase,
      player: state.playerId
        ? {
            id: state.playerId,
            name: state.name,
            points: 0,
            wins: 0,
            streak: 0,
            fastestMs: null,
            online: true,
          }
        : null,
      name: state.name,
      error: state.error,
      signedIn: Boolean(state.playerId),
      busy: state.phase === 'joining',
      ready,
      suggestName,
      setName,
      join,
      signOut,
      refreshPlayer,
    }),
    [state, ready, suggestName, setName, join, signOut, refreshPlayer],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside <SessionProvider>');
  return value;
}
