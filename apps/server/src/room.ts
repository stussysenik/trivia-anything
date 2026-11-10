import type { ServerWebSocket } from 'bun';

import {
  activeStreak,
  CHAT_COOLDOWN_MS,
  CHAT_MAX_LENGTH,
  createRound,
  formatPoints,
  formatSeconds,
  MAX_HINTS,
  parseCommand,
  QUESTION_MS,
  reduceRound,
  REVEAL_MS,
  ROOM_NAME,
  roundView,
  COOLDOWN_MS,
  type ChatMessage,
  type ClientEvent,
  type PlayerSummary,
  type Question,
  type RoomSnapshot,
  type RoomStats,
  type RoundState,
  type ServerEvent,
} from '@trivia/game';
import { QUESTIONS } from '@trivia/content';
import {
  bumpQuestionStats,
  findPlayerById,
  findPlayerByName,
  findPlayersByIds,
  getRecentMessages,
  getRoomStats,
  insertMessage,
  insertReport,
  insertRound,
  insertVote,
  listQuestions,
  recordWin,
  toPlayerSummary,
  touchPlayer,
  type Database,
  type PlayerRow,
} from '@trivia/db';

export interface SocketData {
  socketId: string;
  playerId: string | null;
  name: string | null;
}

const FALLBACK_QUESTIONS: Question[] = QUESTIONS.map((question) => ({
  id: question.id,
  category: question.category,
  prompt: question.prompt,
  answer: question.answer,
  accepted: question.accepted ?? [],
  source: question.source ?? null,
  imageUrl: null,
  plays: 0,
  solves: 0,
}));

const EMPTY_STATS: RoomStats = {
  monthly: { rounds: 0, players: 0, solvedPct: 0 },
  total: { rounds: 0, players: 0 },
};

export class Room {
  private state: RoundState = createRound();
  private sockets = new Map<string, ServerWebSocket<SocketData>>();
  private chat: ChatMessage[] = [];
  private pool: Question[] = [];
  private recentQuestionIds: string[] = [];
  private rate = new Map<string, number>();
  private stats: RoomStats = EMPTY_STATS;
  private loop: ReturnType<typeof setInterval> | null = null;
  private heartbeat: ReturnType<typeof setInterval> | null = null;
  private lastRoundSignature = '';
  private lastStatsAt = 0;
  private started = false;

  constructor(
    private readonly db: Database,
    private readonly log: Pick<Console, 'error' | 'log' | 'warn'> = console,
  ) {}

  async start() {
    if (this.started) return;
    this.started = true;
    await this.loadQuestions();
    await this.loadChat();
    await this.refreshStats();
    this.loop = setInterval(() => this.tick(), 250);
    this.heartbeat = setInterval(() => this.beat(), 10_000);
    this.log.log(`Room ready: ${this.pool.length} questions, ${this.stats.total.rounds} rounds played.`);
  }

  async stop() {
    if (this.loop) clearInterval(this.loop);
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.loop = null;
    this.heartbeat = null;
    this.started = false;
  }

  /* ------------------------------------------------------------- lifecycle */

  private async loadQuestions() {
    try {
      const questions = await listQuestions(this.db);
      this.pool = questions.length ? questions : FALLBACK_QUESTIONS;
    } catch (error) {
      this.log.error('Question load failed, using bundled questions.', error);
      this.pool = FALLBACK_QUESTIONS;
    }
    if (!this.pool.length) this.pool = FALLBACK_QUESTIONS;
  }

  private async loadChat() {
    try {
      this.chat = await getRecentMessages(this.db, 60);
    } catch (error) {
      this.log.warn('Chat history unavailable.', error);
      this.chat = [];
    }
  }

  private tick() {
    const now = Date.now();
    const result = reduceRound(this.state, { type: 'TICK', now });
    this.apply(result, now);
  }

  private apply(result: ReturnType<typeof reduceRound>, now: number) {
    if (result.state !== this.state) this.state = result.state;
    for (const effect of result.effects) {
      if (effect.type === 'NEXT_QUESTION') this.startNextRound(now);
      if (effect.type === 'ROUND_SETTLED') void this.settleRound(effect);
    }
    this.broadcastRound(now);
  }

  private broadcastRound(now: number, force = false) {
    const signature = `${this.state.roundId}:${this.state.phase}:${this.state.hints}:${this.state.winner?.playerId ?? ''}`;
    if (!force && signature === this.lastRoundSignature) return;
    this.lastRoundSignature = signature;
    this.broadcast({ type: 'round', round: roundView(this.state, now), serverNow: now });
  }

  private beat() {
    const now = Date.now();
    this.broadcast({ type: 'presence', online: this.onlineCount() });
    if (now - this.lastStatsAt > 30_000) {
      this.lastStatsAt = now;
      void this.refreshStats();
    }
  }

  private async refreshStats() {
    try {
      this.stats = await getRoomStats(this.db, Date.now());
      this.broadcast({ type: 'stats', stats: this.stats });
    } catch (error) {
      this.log.warn('Stats refresh failed.', error);
    }
  }

  private async settleRound(effect: Extract<ReturnType<typeof reduceRound>['effects'][number], { type: 'ROUND_SETTLED' }>) {
    const question = this.state.question;
    try {
      await insertRound(this.db, {
        id: effect.roundId,
        number: this.state.number,
        questionId: effect.questionId,
        startedAt: effect.startedAt,
        endedAt: effect.endedAt,
        outcome: effect.outcome,
        winnerId: effect.winner?.playerId ?? null,
        winnerName: effect.winner?.name ?? null,
        elapsedMs: effect.winner?.elapsedMs ?? null,
        hints: effect.hints,
        points: effect.winner?.points ?? 0,
        streakBonus: effect.winner?.streakBonus ?? 0,
        online: this.onlineCount(),
      });
      await bumpQuestionStats(this.db, effect.questionId, effect.outcome === 'solved');
      this.pool = this.pool.map((entry) =>
        entry.id === effect.questionId
          ? {
              ...entry,
              plays: entry.plays + 1,
              solves: entry.solves + (effect.outcome === 'solved' ? 1 : 0),
            }
          : entry,
      );

      if (effect.winner) {
        const winner = effect.winner;
        const row = await findPlayerById(this.db, winner.playerId);
        await recordWin(this.db, {
          playerId: winner.playerId,
          points: winner.total,
          elapsedMs: winner.elapsedMs,
          streak: winner.streak,
          bestStreak: Math.max(row?.bestStreak ?? 0, winner.streak),
          now: effect.endedAt,
        });
        this.pushMessage({
          kind: 'announce',
          text: `${winner.name} got it in ${formatSeconds(winner.elapsedMs)} · +${formatPoints(winner.total)} points${winner.streakBonus > 0 ? ` (${winner.streak} in a row, +${winner.streakBonus} streak)` : ''}`,
          at: Date.now(),
          roundId: effect.roundId,
        });
      } else {
        this.pushMessage({
          kind: 'system',
          text: question ? `Nobody found it. The answer was ${question.answer}.` : 'Nobody found it.',
          at: Date.now(),
          roundId: effect.roundId,
        });
      }
      await this.broadcastPlayers();
      void this.refreshStats();
    } catch (error) {
      this.log.error('Failed to settle round.', error);
    }
  }

  private pickQuestion(): Question {
    const fresh = this.pool.filter((question) => !this.recentQuestionIds.includes(question.id));
    const list = fresh.length ? fresh : this.pool.length ? this.pool : FALLBACK_QUESTIONS;
    const question = list[Math.floor(Math.random() * list.length)] ?? FALLBACK_QUESTIONS[0]!;
    this.recentQuestionIds = [...this.recentQuestionIds.filter((id) => id !== question.id), question.id].slice(-10);
    return question;
  }

  private startNextRound(now: number) {
    if (this.sockets.size === 0) {
      this.state = reduceRound(this.state, { type: 'RESET', now }).state;
      this.lastRoundSignature = '';
      return;
    }
    if (this.state.phase === 'question') return;
    const question = this.pickQuestion();
    const roundId = crypto.randomUUID().replace(/-/g, '').slice(0, 10);
    this.state = reduceRound(this.state, { type: 'START', now, roundId, question }).state;
    this.lastRoundSignature = '';
    this.broadcastRound(now, true);
  }

  /* -------------------------------------------------------------- presence */

  connect(ws: ServerWebSocket<SocketData>) {
    this.sockets.set(ws.data.socketId, ws);
    const playerId = ws.data.playerId;
    if (playerId) {
      void touchPlayer(this.db, playerId, Date.now()).catch(() => undefined);
    }
    void this.sendSnapshot(ws);
    void this.broadcastPlayers();
    this.broadcast({ type: 'presence', online: this.onlineCount() });
    if (this.state.phase === 'lobby') this.startNextRound(Date.now());
  }

  disconnect(ws: ServerWebSocket<SocketData>) {
    this.sockets.delete(ws.data.socketId);
    this.broadcast({ type: 'presence', online: this.onlineCount() });
    void this.broadcastPlayers();
    if (this.sockets.size === 0 && this.state.phase !== 'lobby') {
      this.state = reduceRound(this.state, { type: 'RESET', now: Date.now() }).state;
      this.lastRoundSignature = '';
    }
  }

  private onlinePlayerIds(): string[] {
    const ids = new Set<string>();
    for (const socket of this.sockets.values()) {
      if (socket.data.playerId) ids.add(socket.data.playerId);
    }
    return [...ids];
  }

  private onlineCount(): number {
    return Math.max(this.sockets.size, 0);
  }

  /* ------------------------------------------------------------------ chat */

  private send(ws: ServerWebSocket<SocketData>, event: ServerEvent) {
    try {
      ws.send(JSON.stringify(event));
    } catch {
      /* socket closed between checks */
    }
  }

  private broadcast(event: ServerEvent) {
    const payload = JSON.stringify(event);
    for (const socket of this.sockets.values()) {
      try {
        socket.send(payload);
      } catch {
        /* ignore dead sockets; close handler cleans up */
      }
    }
  }

  private pushMessage(message: Omit<ChatMessage, 'id'> & { id?: string }) {
    const full: ChatMessage = { ...message, id: message.id ?? crypto.randomUUID() };
    this.chat.push(full);
    if (this.chat.length > 80) this.chat.shift();
    this.broadcast({ type: 'chat', message: full });
    void insertMessage(this.db, full).catch((error) => this.log.warn('Message persist failed.', error));
    return full;
  }

  private notice(ws: ServerWebSocket<SocketData>, text: string, kind: ChatMessage['kind'] = 'notice') {
    this.send(ws, {
      type: 'chat',
      message: { id: crypto.randomUUID(), kind, text, at: Date.now() },
    });
  }

  private async sendSnapshot(ws: ServerWebSocket<SocketData>) {
    this.send(ws, { type: 'snapshot', snapshot: await this.snapshotFor(ws.data.playerId) });
  }

  async snapshotFor(playerId: string | null): Promise<RoomSnapshot> {
    const now = Date.now();
    const onlineIds = this.onlinePlayerIds();
    let me: PlayerSummary | null = null;
    let onlineRows: PlayerRow[] = [];
    try {
      onlineRows = await findPlayersByIds(this.db, onlineIds);
      if (playerId) {
        const row = onlineRows.find((entry) => entry.id === playerId) ?? (await findPlayerById(this.db, playerId));
        me = row ? toPlayerSummary(row, onlineIds.includes(row.id)) : null;
      }
    } catch (error) {
      this.log.warn('Snapshot players failed.', error);
    }
    const players = onlineRows
      .map((entry) => toPlayerSummary(entry, true))
      .sort((a, b) => b.points - a.points);
    return {
      serverNow: now,
      me,
      round: roundView(this.state, now),
      players,
      online: this.onlineCount(),
      chat: this.chat.slice(-60),
      stats: this.stats,
      config: {
        room: ROOM_NAME,
        questionSeconds: Math.round(QUESTION_MS / 1000),
        revealSeconds: Math.round(REVEAL_MS / 1000),
        cooldownSeconds: Math.round(COOLDOWN_MS / 1000),
        maxHints: MAX_HINTS,
      },
    };
  }

  private async broadcastPlayers() {
    try {
      const rows = await findPlayersByIds(this.db, this.onlinePlayerIds());
      this.broadcast({
        type: 'players',
        players: rows.map((entry) => toPlayerSummary(entry, true)).sort((a, b) => b.points - a.points),
        online: this.onlineCount(),
      });
    } catch (error) {
      this.log.warn('Players broadcast failed.', error);
    }
  }

  /* --------------------------------------------------------------- inbound */

  async handle(ws: ServerWebSocket<SocketData>, raw: string | Buffer) {
    let event: ClientEvent;
    try {
      event = JSON.parse(String(raw)) as ClientEvent;
    } catch {
      this.send(ws, { type: 'error', message: 'Malformed message', code: 'bad-json' });
      return;
    }
    if (!event || typeof event !== 'object') return;

    if (event.type === 'ping') {
      this.send(ws, { type: 'pong', t: Number(event.t ?? 0), serverNow: Date.now() });
      return;
    }

    if (event.type === 'hint') return this.handleText(ws, '/hint');
    if (event.type === 'start') return this.handleText(ws, '/start');
    if (event.type === 'next') return this.handleText(ws, '/next');
    if (event.type === 'vote') return this.handleText(ws, `/vote ${event.value === 'down' ? 'down' : 'up'}`);
    if (event.type === 'message') return this.handleText(ws, String(event.text ?? ''));
    if (event.type === 'subscribe') {
      await this.sendSnapshot(ws);
    }
  }

  private async handleText(ws: ServerWebSocket<SocketData>, raw: string) {
    const text = raw.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, CHAT_MAX_LENGTH);
    if (!text) return;

    if (!ws.data.playerId) {
      this.send(ws, { type: 'error', message: 'Choose a name before you play.', code: 'no-session' });
      return;
    }
    const now = Date.now();
    const last = this.rate.get(ws.data.playerId) ?? 0;
    if (now - last < CHAT_COOLDOWN_MS) {
      this.send(ws, { type: 'error', message: 'One message at a time.', code: 'rate-limit' });
      return;
    }
    this.rate.set(ws.data.playerId, now);

    let player: PlayerRow | null = null;
    try {
      player = (await findPlayerById(this.db, ws.data.playerId)) ?? null;
    } catch (error) {
      this.log.warn('Player lookup failed.', error);
    }
    if (!player) {
      this.send(ws, { type: 'error', message: 'Session expired. Choose a name again.', code: 'no-session' });
      return;
    }

    const command = parseCommand(text);
    if (command) {
      await this.handleCommand(ws, player, command.name, command.args);
      return;
    }

    this.pushMessage({
      kind: 'chat',
      playerId: player.id,
      name: player.name,
      text,
      at: now,
      roundId: this.state.roundId || undefined,
    });

    if (this.state.phase !== 'question') {
      this.notice(ws, 'Wait for the next question.', 'notice');
      return;
    }

    const streakBefore = activeStreak({ count: player.streak, lastWinAt: player.lastWinAt }, now);
    const result = reduceRound(this.state, {
      type: 'ANSWER',
      now,
      playerId: player.id,
      name: player.name,
      text,
      streakBefore,
    });
    if (result.state !== this.state) {
      this.apply(result, now);
      await this.broadcastPlayers();
    }
  }

  private async handleCommand(ws: ServerWebSocket<SocketData>, player: PlayerRow, name: string, args: string) {
    const now = Date.now();
    switch (name) {
      case 'help':
      case 'commands':
        this.notice(
          ws,
          '/help · /rules · /start · /hint · /next · /vote up|down · /report — mention a player with @name.',
          'system',
        );
        return;
      case 'rules':
        this.notice(ws, 'Rules: 45 seconds, first correct answer wins. Type /help for commands.', 'system');
        return;
      case 'start':
        if (this.state.phase === 'lobby') {
          this.startNextRound(now);
          this.notice(ws, 'Started a new round.', 'notice');
        } else {
          this.notice(ws, 'The room is already running.', 'notice');
        }
        return;
      case 'hint':
      case 'h': {
        if (this.state.phase !== 'question' || this.state.hints >= MAX_HINTS) {
          this.notice(ws, 'No hints left this round.', 'notice');
          return;
        }
        this.apply(reduceRound(this.state, { type: 'HINT', now }), now);
        this.notice(ws, `Hint ${this.state.hints} revealed. It costs the winner 50 points.`, 'notice');
        return;
      }
      case 'next':
      case 'n': {
        if (this.state.phase !== 'reveal' && this.state.phase !== 'cooldown') {
          this.notice(ws, 'The next round starts when this one ends.', 'notice');
          return;
        }
        if (player.streak < 5) {
          this.notice(ws, 'A streak of 5 unlocks /next.', 'notice');
          return;
        }
        this.apply(reduceRound(this.state, { type: 'SKIP', now }), now);
        this.notice(ws, 'Skipped the wait.', 'notice');
        return;
      }
      case 'vote':
      case 'v': {
        const value = args.toLowerCase().startsWith('down') ? 'down' : args.toLowerCase().startsWith('up') ? 'up' : null;
        if (!value) {
          this.notice(ws, 'Use /vote up or /vote down.', 'notice');
          return;
        }
        if (!this.state.roundId) {
          this.notice(ws, 'Nothing to vote on yet.', 'notice');
          return;
        }
        try {
          await insertVote(this.db, {
            id: crypto.randomUUID(),
            roundId: this.state.roundId,
            playerId: player.id,
            value,
            now,
          });
          this.notice(ws, `Thanks — question rated ${value}.`, 'notice');
        } catch (error) {
          this.log.warn('Vote failed.', error);
        }
        return;
      }
      case 'report': {
        const target = /^@([\w-]+)/.exec(args)?.[1] ?? null;
        try {
          await insertReport(this.db, {
            id: crypto.randomUUID(),
            roundId: this.state.roundId || null,
            playerId: player.id,
            targetName: target,
            note: args || null,
            now,
          });
          this.notice(ws, 'Report sent. Thanks — a moderator will look at it.', 'notice');
        } catch (error) {
          this.log.warn('Report failed.', error);
        }
        return;
      }
      default:
        this.notice(ws, `Unknown command /${name}. Try /help.`, 'notice');
    }
  }

  /* ------------------------------------------------------------- diagnostics */

  get phase() {
    return this.state.phase;
  }

  get online() {
    return this.onlineCount();
  }

  get questionsInPool() {
    return this.pool.length;
  }

  async profileFor(name: string) {
    return findPlayerByName(this.db, name);
  }
}
