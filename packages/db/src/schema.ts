import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

/**
 * SQLite/libSQL schema. Everything the game needs to be replayable:
 * who played, what was asked, who won, what was said.
 */

export const players = sqliteTable(
  'players',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    nameKey: text('name_key').notNull(),
    /** sha256 of the session token. The token itself is never stored. */
    tokenHash: text('token_hash').notNull(),
    createdAt: integer('created_at').notNull(),
    points: integer('points').notNull().default(0),
    wins: integer('wins').notNull().default(0),
    /** Rounds won — the "Rounds" column on the leaderboard. */
    rounds: integer('rounds').notNull().default(0),
    fastestMs: integer('fastest_ms'),
    streak: integer('streak').notNull().default(0),
    bestStreak: integer('best_streak').notNull().default(0),
    lastWinAt: integer('last_win_at'),
    lastSeenAt: integer('last_seen_at').notNull().default(0),
  },
  (table) => [
    uniqueIndex('players_name_key_idx').on(table.nameKey),
    index('players_points_idx').on(table.points),
    index('players_token_idx').on(table.tokenHash),
  ],
);

export const questions = sqliteTable(
  'questions',
  {
    id: text('id').primaryKey(),
    category: text('category').notNull(),
    prompt: text('prompt').notNull(),
    answer: text('answer').notNull(),
    /** JSON array of accepted alternative answers. */
    accepted: text('accepted').notNull().default('[]'),
    source: text('source'),
    imageUrl: text('image_url'),
    plays: integer('plays').notNull().default(0),
    solves: integer('solves').notNull().default(0),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [index('questions_category_idx').on(table.category)],
);

export const rounds = sqliteTable(
  'rounds',
  {
    id: text('id').primaryKey(),
    number: integer('number').notNull().default(0),
    questionId: text('question_id').notNull(),
    startedAt: integer('started_at').notNull(),
    endedAt: integer('ended_at').notNull(),
    outcome: text('outcome', { enum: ['solved', 'missed'] }).notNull(),
    winnerId: text('winner_id'),
    winnerName: text('winner_name'),
    elapsedMs: integer('elapsed_ms'),
    hints: integer('hints').notNull().default(0),
    points: integer('points').notNull().default(0),
    streakBonus: integer('streak_bonus').notNull().default(0),
    online: integer('online').notNull().default(0),
  },
  (table) => [
    index('rounds_started_idx').on(table.startedAt),
    index('rounds_winner_idx').on(table.winnerId),
    index('rounds_question_idx').on(table.questionId),
  ],
);

export const messages = sqliteTable(
  'messages',
  {
    id: text('id').primaryKey(),
    roundId: text('round_id'),
    playerId: text('player_id'),
    name: text('name'),
    kind: text('kind', { enum: ['chat', 'system', 'notice', 'announce'] }).notNull(),
    text: text('text').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [index('messages_created_idx').on(table.createdAt)],
);

export const votes = sqliteTable(
  'votes',
  {
    id: text('id').primaryKey(),
    roundId: text('round_id').notNull(),
    playerId: text('player_id').notNull(),
    value: text('value', { enum: ['up', 'down'] }).notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [uniqueIndex('votes_round_player_idx').on(table.roundId, table.playerId)],
);

export const reports = sqliteTable(
  'reports',
  {
    id: text('id').primaryKey(),
    roundId: text('round_id'),
    playerId: text('player_id'),
    targetName: text('target_name'),
    note: text('note'),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [index('reports_created_idx').on(table.createdAt)],
);

export type PlayerRow = typeof players.$inferSelect;
export type QuestionRow = typeof questions.$inferSelect;
export type RoundRow = typeof rounds.$inferSelect;
export type MessageRow = typeof messages.$inferSelect;
