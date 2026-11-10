/** Every duration and scoring constant in one place. */

export const QUESTION_MS = 45_000;
export const REVEAL_MS = 9_000;
export const COOLDOWN_MS = 4_000;
export const HINT_INTERVAL_MS = 10_000;
export const MAX_HINTS = 3;

/** A streak ends after an hour without a win. */
export const STREAK_WINDOW_MS = 60 * 60 * 1000;
export const STREAK_STEP = 5;
export const STREAK_BONUS_PER_STEP = 100;
export const STREAK_BONUS_CAP = 500;

export const POINT_START = 1000;
export const POINT_PER_SECOND = 10;
export const POINT_PER_HINT = 50;
export const POINT_MIN = 100;

export const EASY_SOLVE_RATE = 0.8;
export const HARD_SOLVE_RATE = 0.2;
/** A question gets easy/hard ratings only after this many plays. */
export const DIFFICULTY_SAMPLE = 3;

/** Chat fairness: one answer per message, a short cooldown between them. */
export const CHAT_COOLDOWN_MS = 1_500;
export const CHAT_MAX_LENGTH = 200;

export const ROOM_NAME = 'trivia';
