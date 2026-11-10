import { QUESTIONS } from '@trivia/content';
import { generateName, nameKey, scoreRound, activeStreak } from '@trivia/game';

import { DEFAULT_DATABASE_URL, createDatabase, ensureDataDirectory, runMigrations, type Database } from './client';
import { countPlayers, insertRound, upsertQuestion } from './queries';
import { players, rounds } from './schema';
import { sql } from 'drizzle-orm';

/** Deterministic pseudo-random so sample data is reproducible. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function seedQuestions(db: Database, now = Date.now()) {
  for (const question of QUESTIONS) {
    await upsertQuestion(db, {
      id: question.id,
      category: question.category,
      prompt: question.prompt,
      answer: question.answer,
      accepted: question.accepted ?? [],
      source: question.source ?? null,
      now,
    });
  }
  return QUESTIONS.length;
}

const DEMO_NAMES = [
  'puzzledSmelt7',
  'siegfried',
  'bUt0_is_back',
  'monty57',
  'Legz',
  'shrewdCriminal',
  'VinWictory',
  'Tippy',
  'alfred',
  'thejazzkickazz',
  'worldlyEagle4',
  'adoringSardines8',
];

/**
 * Sample leaderboard so a fresh clone does not open onto an empty room.
 * It is generated with the real scoring function and marked clearly in the
 * README — `bun run db:reset` starts over with questions only.
 */
export async function seedDemoPlayers(db: Database, now = Date.now(), dayCount = 30) {
  const random = mulberry32(20261110);
  for (const [index, name] of DEMO_NAMES.entries()) {
    const id = `demo-${index + 1}`;
    const createdAt = now - (dayCount + 10) * 24 * 60 * 60 * 1000;
    await db
      .insert(players)
      .values({
        id,
        name,
        nameKey: nameKey(name),
        tokenHash: `demo-${index + 1}`,
        createdAt,
        lastSeenAt: now - Math.floor(random() * 6) * 60 * 60 * 1000,
      })
      .onConflictDoNothing();

    const existing = await db.select({ id: rounds.id }).from(rounds).where(sql`${rounds.winnerId} = ${id}`).limit(1);
    if (existing.length) continue;

    const skill = 1 - index / (DEMO_NAMES.length + 2);
    const roundCount = Math.round(20 + skill * 260 * (0.6 + random() * 0.8));
    let points = 0;
    let streak = 0;
    let bestStreak = 0;
    let fastest: number | null = null;
    let lastWinAt: number | null = null;

    for (let i = 0; i < roundCount; i++) {
      const daysAgo = Math.floor(random() * dayCount);
      const endedAt = now - daysAgo * 24 * 60 * 60 * 1000 - Math.floor(random() * 20 * 60 * 60 * 1000);
      const elapsedMs = Math.round((1.1 + (1 - skill) * 4 + random() * 2.4) * 1000);
      const hints = random() > 0.72 ? 1 : 0;
      const question = QUESTIONS[Math.floor(random() * QUESTIONS.length)]!;
      const streakBefore = activeStreak({ count: streak, lastWinAt }, endedAt);
      const score = scoreRound({
        elapsedMs,
        hints,
        plays: 4 + Math.floor(random() * 40),
        solves: 2 + Math.floor(random() * 20),
        streakBefore,
      });
      points += score.total;
      streak = score.streak;
      bestStreak = Math.max(bestStreak, streak);
      fastest = fastest === null ? elapsedMs : Math.min(fastest, elapsedMs);
      lastWinAt = endedAt;

      await insertRound(db, {
        id: `demo-r-${index + 1}-${i}`,
        number: i + 1,
        questionId: question.id,
        startedAt: endedAt - 45_000,
        endedAt,
        outcome: 'solved',
        winnerId: id,
        winnerName: name,
        elapsedMs,
        hints,
        points: score.points,
        streakBonus: score.streakBonus,
        online: 3 + Math.floor(random() * 6),
      });

      // Every room misses a few: keeps the solved percentage honest.
      if (random() < 0.22) {
        const missQuestion = QUESTIONS[Math.floor(random() * QUESTIONS.length)]!;
        await insertRound(db, {
          id: `demo-m-${index + 1}-${i}`,
          number: i + 1,
          questionId: missQuestion.id,
          startedAt: endedAt - 50_000,
          endedAt: endedAt - 5_000,
          outcome: 'missed',
          winnerId: null,
          winnerName: null,
          elapsedMs: null,
          hints: random() > 0.5 ? 3 : 1,
          points: 0,
          streakBonus: 0,
          online: 3 + Math.floor(random() * 6),
        });
      }
    }

    await db
      .update(players)
      .set({ points, wins: roundCount, rounds: roundCount, fastestMs: fastest, streak, bestStreak, lastWinAt })
      .where(sql`${players.id} = ${id}`);
  }
  return DEMO_NAMES.length;
}

export async function seed({ reset = false, demo = true }: { reset?: boolean; demo?: boolean } = {}) {
  const url = process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL;
  await ensureDataDirectory(url);
  const { db, client } = createDatabase(url);
  try {
    await runMigrations(db);
    if (reset) {
      await db.delete(rounds);
      await db.delete(players);
      await db.run(sql`delete from messages`);
      await db.run(sql`delete from votes`);
      await db.run(sql`delete from reports`);
    }
    const questionCount = await seedQuestions(db);
    let demoPlayers = 0;
    if (demo) {
      const existing = await countPlayers(db);
      if (existing < 3) demoPlayers = await seedDemoPlayers(db);
    }
    return { questionCount, demoPlayers };
  } finally {
    client.close();
  }
}

if (import.meta.main) {
  const reset = process.argv.includes('--reset');
  const demo = !process.argv.includes('--no-demo');
  seed({ reset, demo })
    .then((result) => {
      console.log(
        `Seeded ${result.questionCount} questions${result.demoPlayers ? ` and ${result.demoPlayers} sample players` : ''}.`,
      );
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seed failed:', error);
      process.exit(1);
    });
}

export { generateName };
