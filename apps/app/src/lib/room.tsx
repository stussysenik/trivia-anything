import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';

import {
  createConnection,
  reduceConnection,
  type ChatMessage,
  type ClientEvent,
  type ConnectionState,
  type RoomSnapshot,
  type ServerEvent,
} from '@trivia/game';

import { buildSocketUrl } from './api';
import { useSession } from './session';
import { getToken } from './storage';

/**
 * One socket for the whole app. Connection quality is an explicit machine, and
 * every reconnect starts from a server snapshot — the client never has to merge
 * a diff it cannot verify.
 */

interface RoomValue {
  snapshot: RoomSnapshot | null;
  messages: ChatMessage[];
  connection: ConnectionState;
  error: string | null;
  clearError: () => void;
  send: (event: ClientEvent) => boolean;
  sendText: (text: string) => boolean;
  requestHint: () => boolean;
  requestStart: () => boolean;
  requestNext: () => boolean;
  vote: (value: 'up' | 'down') => boolean;
  now: () => number;
  serverOffset: number;
  reconnect: () => void;
}

const RoomContext = createContext<RoomValue | null>(null);

const CAP = 100;

export function RoomProvider({ children }: { children: ReactNode }) {
  const { player } = useSession();
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [connection, setConnection] = useState<ConnectionState>(createConnection);
  const [error, setError] = useState<string | null>(null);
  const [serverOffset, setServerOffset] = useState(0);
  const [reconnectKey, setReconnectKey] = useState(0);

  const socketRef = useRef<WebSocket | null>(null);
  const offsetRef = useRef(0);
  const lastMessageRef = useRef(0);
  const errorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showError = useCallback((message: string) => {
    setError(message);
    if (errorTimer.current) clearTimeout(errorTimer.current);
    errorTimer.current = setTimeout(() => setError(null), 3200);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    let cancelled = false;
    let socket: WebSocket | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;

    const scheduleRetry = () => {
      if (cancelled) return;
      const delay = Math.min(500 * 2 ** attempts, 15_000);
      attempts += 1;
      retryTimer = setTimeout(connect, delay);
    };

    const connect = async () => {
      if (cancelled) return;
      setConnection((current) => reduceConnection(current, { type: 'CONNECT', now: Date.now() }));
      let token: string | null = null;
      if (Platform.OS !== 'web' && player?.id) token = await getToken();
      const base = buildSocketUrl();
      const url = token ? `${base}&token=${encodeURIComponent(token)}` : base;

      try {
        socket = new WebSocket(url);
      } catch {
        scheduleRetry();
        return;
      }
      socketRef.current = socket;

      socket.onopen = () => {
        attempts = 0;
        lastMessageRef.current = Date.now();
        setConnection((current) => reduceConnection(current, { type: 'OPEN', now: Date.now() }));
      };

      socket.onmessage = (event) => {
        lastMessageRef.current = Date.now();
        let payload: ServerEvent;
        try {
          payload = JSON.parse(String(event.data)) as ServerEvent;
        } catch {
          return;
        }
        if (payload.type === 'pong') {
          setConnection((current) =>
            reduceConnection(current, {
              type: 'MESSAGE',
              now: Date.now(),
              latencyMs: Math.max(0, Date.now() - payload.t),
            }),
          );
          return;
        }
        setConnection((current) => reduceConnection(current, { type: 'MESSAGE', now: Date.now() }));

        switch (payload.type) {
          case 'snapshot':
            offsetRef.current = payload.snapshot.serverNow - Date.now();
            setServerOffset(offsetRef.current);
            setSnapshot(payload.snapshot);
            setMessages(payload.snapshot.chat.slice(-CAP));
            break;
          case 'round':
            setSnapshot((current) =>
              current ? { ...current, round: payload.round, serverNow: payload.serverNow } : current,
            );
            break;
          case 'chat':
            setMessages((current) => {
              if (current.some((message) => message.id === payload.message.id)) return current;
              return [...current, payload.message].slice(-CAP);
            });
            break;
          case 'players':
            setSnapshot((current) =>
              current ? { ...current, players: payload.players, online: payload.online } : current,
            );
            break;
          case 'presence':
            setSnapshot((current) => (current ? { ...current, online: payload.online } : current));
            break;
          case 'stats':
            setSnapshot((current) => (current ? { ...current, stats: payload.stats } : current));
            break;
          case 'error':
            showError(payload.message);
            break;
          default:
            break;
        }
      };

      socket.onerror = () => {
        setConnection((current) =>
          reduceConnection(current, { type: 'ERROR', now: Date.now(), message: 'Connection error' }),
        );
      };

      socket.onclose = () => {
        if (cancelled) return;
        setConnection((current) => reduceConnection(current, { type: 'DISCONNECT', now: Date.now() }));
        scheduleRetry();
      };
    };

    void connect();

    const heartbeat = setInterval(() => {
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'ping', t: Date.now() }));
        if (Date.now() - lastMessageRef.current > 30_000) {
          setConnection((current) => reduceConnection(current, { type: 'STALE', now: Date.now() }));
        }
      }
    }, 12_000);

    return () => {
      cancelled = true;
      clearInterval(heartbeat);
      if (retryTimer) clearTimeout(retryTimer);
      socket?.close();
      socketRef.current = null;
    };
  }, [player?.id, reconnectKey, showError]);

  const send = useCallback(
    (event: ClientEvent) => {
      const socket = socketRef.current;
      if (!socket || socket.readyState !== WebSocket.OPEN) return false;
      socket.send(JSON.stringify(event));
      return true;
    },
    [],
  );

  const sendText = useCallback(
    (text: string) => {
      if (!text.trim()) return false;
      return send({ type: 'message', text });
    },
    [send],
  );

  const value = useMemo<RoomValue>(
    () => ({
      snapshot,
      messages,
      connection,
      error,
      clearError,
      send,
      sendText,
      requestHint: () => send({ type: 'hint' }),
      requestStart: () => send({ type: 'start' }),
      requestNext: () => send({ type: 'next' }),
      vote: (value) => send({ type: 'vote', value }),
      now: () => Date.now() + offsetRef.current,
      serverOffset,
      reconnect: () => setReconnectKey((key) => key + 1),
    }),
    [snapshot, messages, connection, error, clearError, send, sendText, serverOffset],
  );

  return <RoomContext.Provider value={value}>{children}</RoomContext.Provider>;
}

export function useRoom(): RoomValue {
  const value = useContext(RoomContext);
  if (!value) throw new Error('useRoom must be used inside <RoomProvider>');
  return value;
}
