import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm';

import type { ChatMessage, LeaderboardPeriod, LeaderboardRow, PlayerSummary, Question, RoomStats } from '@trivia/game';
import { ROOM_NAME } from '@trivia/game';

import type { Database } from './client';
import { messages, players, questions, reports, rounds, votes, type PlayerRow } from './schema';

const row = <T>(rows: T[]): T | undefined => rows[0];

export function toPlayerSummary(player: PlayerRow, online = false): PlayerSummary {
  return {
    id: player.id,
    name: player.name,
    points: player.points,
    wins: player.wins,
    streak: player.streak,
    fastestMs: player.fastestMs ?? null,
    online,
  };
}

export function toQuestion(rowValue: {
  id: string;
  category: string;
  prompt: string;
  answer: string;
  accepted: string;
  source: string | null;
  imageUrl: string | null;
  plays: number;
  solves: number;
}): Question {
  let accepted: string[] = [];
  try {
    const parsed: unknown = JSON.parse(rowValue.accepted);
    if (Array.isArray(parsed)) accepted = parsed.filter((value): value is string => typeof value === 'string');
  } catch {
    accepted = [];
  }
  return {
    id: rowValue.id,
    category: rowValue.category,
    prompt: rowValue.prompt,
    answer: rowValue.answer,
    accepted,
    source: rowValue.source,
    imageUrl: rowValue.imageUrl,
    plays: rowValue.plays,
    solves: rowValue.solves,
  };
}

/* ------------------------------------------------------------------ players */

export async function findPlayerByToken(db: Database, tokenHash: string) {
  return row(await db.select().from(players).where(eq(players.tokenHash, tokenHash)).limit(1));
}

export async function findPlayerByName(db: Database, nameKey: string) {
  return row(await db.select().from(players).where(eq(players.nameKey, nameKey)).limit(1));
}

export async function findPlayerById(db: Database, id: string) {
  return row(await db.select().from(players).where(eq(players.id, id)).limit(1));
}

export async function findPlayersByIds(db: Database, ids: string[]) {
  if (!ids.length) return [];
  return db.select().from(players).where(inArray(players.id, ids));
}

export async function createPlayer(db: Database, input: { id: string; name: string; nameKey: string; tokenHash: string; now: number }) {
  await db.insert(players).values({
    id: input.id,
    name: input.name,
    nameKey: input.nameKey,
    tokenHash: input.tokenHash,
    createdAt: input.now,
    lastSeenAt: input.now,
  });
  return findPlayerById(db, input.id);
}

export async function touchPlayer(db: Database, id: string, now: number) {
  await db.update(players).set({ lastSeenAt: now }).where(eq(players.id, id));
}

export async function recordWin(
  db: Database,
  input: {
    playerId: string;
    points: number;
    elapsedMs: number;
    streak: number;
    bestStreak: number;
    now: number;
  },
) {
  const current = await findPlayerById(db, input.playerId);
  if (!current) return null;
  const fastest =
    current.fastestMs === null ? input.elapsedMs : Math.min(current.fastestMs, input.elapsedMs);
  await db
    .update(players)
    .set({
      points: current.points + input.points,
      wins: current.wins + 1,
      rounds: current.rounds + 1,
      fastestMs: fastest,
      streak: input.streak,
      bestStreak: Math.max(current.bestStreak, input.bestStreak),
      lastWinAt: input.now,
      lastSeenAt: input.now,
    })
    .where(eq(players.id, input.playerId));
  return findPlayerById(db, input.playerId);
}

/* ---------------------------------------------------------------- questions */

export async function listQuestions(db: Database) {
  const rows = await db.select().from(questions);
  return rows.map(toQuestion);
}

export async function upsertQuestion(
  db: Database,
  input: {
    id: string;
    category: string;
    prompt: string;
    answer: string;
    accepted: string[];
    source?: string | null;
    now: number;
  },
) {
  await db
    .insert(questions)
    .values({
      id: input.id,
      category: input.category,
      prompt: input.prompt,
      answer: input.answer,
      accepted: JSON.stringify(input.accepted),
      source: input.source ?? null,
      createdAt: input.now,
    })
    .onConflictDoUpdate({
      target: questions.id,
      set: {
        category: input.category,
        prompt: input.prompt,
        answer: input.answer,
        accepted: JSON.stringify(input.accepted),
        source: input.source ?? null,
      },
    });
}

export async function bumpQuestionStats(db: Database, questionId: string, solved: boolean) {
  await db
    .update(questions)
    .set({
      plays: sql`${questions.plays} + 1`,
      solves: sql`${questions.solves} + ${solved ? 1 : 0}`,
    })
    .where(eq(questions.id, questionId));
}

/* ------------------------------------------------------------------- rounds */

export async function insertRound(
  db: Database,
  input: {
    id: string;
    number: number;
    questionId: string;
    startedAt: number;
    endedAt: number;
    outcome: 'solved' | 'missed';
    winnerId: string | null;
    winnerName: string | null;
    elapsedMs: number | null;
    hints: number;
    points: number;
    streakBonus: number;
    online: number;
  },
) {
  await db.insert(rounds).values(input);
}

function periodStart(period: LeaderboardPeriod, now: number): number {
  const date = new Date(now);
  const day = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  switch (period) {
    case 'today':
      return day;
    case 'week': {
      const weekday = new Date(day).getUTCDay();
      const offset = (weekday + 6) % 7;
      return day - offset * 24 * 60 * 60 * 1000;
    }
    case 'month':
      return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
    default:
      return 0;
  }
}

export async function getLeaderboard(
  db: Database,
  period: LeaderboardPeriod,
  now: number,
  limit = 25,
): Promise<LeaderboardRow[]> {
  if (period === 'all') {
    const rows = await db
      .select()
      .from(players)
      .where(sql`${players.rounds} > 0`)
      .orderBy(desc(players.points))
      .limit(limit);
    return rows.map((player, index) => ({
      rank: index + 1,
      id: player.id,
      name: player.name,
      points: player.points,
      rounds: player.rounds,
      average: player.rounds > 0 ? Math.round(player.points / player.rounds) : 0,
      fastestMs: player.fastestMs ?? null,
    }));
  }

  const since = periodStart(period, now);
  const rows = await db
    .select({
      id: players.id,
      name: players.name,
      points: sql<number>`sum(${rounds.points} + ${rounds.streakBonus})`,
      roundCount: sql<number>`count(*)`,
      fastest: sql<number | null>`min(${rounds.elapsedMs})`,
    })
    .from(rounds)
    .innerJoin(players, eq(rounds.winnerId, players.id))
    .where(and(gte(rounds.startedAt, since), eq(rounds.outcome, 'solved')))
    .groupBy(players.id)
    .orderBy(desc(sql`sum(${rounds.points} + ${rounds.streakBonus})`))
    .limit(limit);

  return rows.map((entry, index) => {
    const points = Number(entry.points ?? 0);
    const roundCount = Number(entry.roundCount ?? 0);
    return {
      rank: index + 1,
      id: entry.id,
      name: entry.name,
      points,
      rounds: roundCount,
      average: roundCount > 0 ? Math.round(points / roundCount) : 0,
      fastestMs: entry.fastest === null ? null : Number(entry.fastest),
    };
  });
}

export async function getPlayerProfile(db: Database, nameKey: string, limit = 12) {
  const player = await findPlayerByName(db, nameKey);
  if (!player) return null;
  const recent = await db
    .select({
      id: rounds.id,
      number: rounds.number,
      questionId: rounds.questionId,
      endedAt: rounds.endedAt,
      elapsedMs: rounds.elapsedMs,
      points: rounds.points,
      hints: rounds.hints,
      outcome: rounds.outcome,
    })
    .from(rounds)
    .where(eq(rounds.winnerId, player.id))
    .orderBy(desc(rounds.endedAt))
    .limit(limit);
  const promptRows = recent.length
    ? await db
        .select({ id: questions.id, prompt: questions.prompt, category: questions.category, answer: questions.answer })
        .from(questions)
        .where(inArray(questions.id, recent.map((entry) => entry.questionId)))
    : [];
  const promptById = new Map(promptRows.map((entry) => [entry.id, entry]));
  return {
    player: toPlayerSummary(player),
    createdAt: player.createdAt,
    bestStreak: player.bestStreak,
    lastWinAt: player.lastWinAt,
    recent: recent.map((entry) => ({
      ...entry,
      prompt: promptById.get(entry.questionId)?.prompt ?? '',
      category: promptById.get(entry.questionId)?.category ?? '',
      answer: promptById.get(entry.questionId)?.answer ?? '',
    })),
  };
}

export async function getRoomStats(db: Database, now: number): Promise<RoomStats> {
  const since = periodStart('month', now);
  const monthlyRows = await db
    .select({
      total: sql<number>`count(*)`,
      solved: sql<number>`sum(case when ${rounds.outcome} = 'solved' then 1 else 0 end)`,
      players: sql<number>`count(distinct ${rounds.winnerId})`,
    })
    .from(rounds)
    .where(gte(rounds.startedAt, since));
  const monthly = monthlyRows[0];
  const totalRounds = await db.select({ total: sql<number>`count(*)` }).from(rounds);
  const totalPlayers = await db.select({ total: sql<number>`count(*)` }).from(players);
  const monthlyTotal = Number(monthly?.total ?? 0);
  const monthlySolved = Number(monthly?.solved ?? 0);
  return {
    monthly: {
      rounds: monthlyTotal,
      players: Number(monthly?.players ?? 0),
      solvedPct: monthlyTotal > 0 ? Math.round((monthlySolved / monthlyTotal) * 100) : 0,
    },
    total: {
      rounds: Number(totalRounds[0]?.total ?? 0),
      players: Number(totalPlayers[0]?.total ?? 0),
    },
  };
}

/* ----------------------------------------------------------------- messages */

export async function insertMessage(db: Database, message: ChatMessage & { roundId?: string }) {
  await db.insert(messages).values({
    id: message.id,
    roundId: message.roundId ?? null,
    playerId: message.playerId ?? null,
    name: message.name ?? null,
    kind: message.kind,
    text: message.text,
    createdAt: message.at,
  });
}

export async function getRecentMessages(db: Database, limit = 60): Promise<ChatMessage[]> {
  const rows = await db.select().from(messages).orderBy(desc(messages.createdAt)).limit(limit);
  return rows
    .reverse()
    .map((entry) => ({
      id: entry.id,
      kind: entry.kind,
      playerId: entry.playerId ?? undefined,
      name: entry.name ?? undefined,
      text: entry.text,
      at: entry.createdAt,
      roundId: entry.roundId ?? undefined,
    }));
}

export async function insertVote(db: Database, input: { id: string; roundId: string; playerId: string; value: 'up' | 'down'; now: number }) {
  await db
    .insert(votes)
    .values({ id: input.id, roundId: input.roundId, playerId: input.playerId, value: input.value, createdAt: input.now })
    .onConflictDoUpdate({
      target: [votes.roundId, votes.playerId],
      set: { value: input.value, createdAt: input.now },
    });
}

export async function insertReport(
  db: Database,
  input: { id: string; roundId: string | null; playerId: string | null; targetName: string | null; note: string | null; now: number },
) {
  await db.insert(reports).values({
    id: input.id,
    roundId: input.roundId,
    playerId: input.playerId,
    targetName: input.targetName,
    note: input.note,
    createdAt: input.now,
  });
}

export async function countPlayers(db: Database) {
  const rows = await db.select({ total: sql<number>`count(*)` }).from(players);
  return Number(rows[0]?.total ?? 0);
}

export { ROOM_NAME };
