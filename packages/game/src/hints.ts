import { MAX_HINTS } from './timing';

/**
 * The hint ladder. Hints reveal letters at deterministic, well-spread positions
 * so every client shows the same mask and the server can reproduce it at any time.
 */

function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Letter positions in the answer, ignoring spaces and punctuation. */
function letterPositions(answer: string): number[] {
  const positions: number[] = [];
  for (let i = 0; i < answer.length; i++) {
    if (/[a-z0-9]/i.test(answer[i] ?? '')) positions.push(i);
  }
  return positions;
}

/**
 * Reveal a growing, deterministic subset of letters. Three hints reveal ~3/4 of
 * the answer's letters, so the last stretch is still a guess.
 */
export function maskAnswer(answer: string, hints: number): string {
  const reveal = Math.min(Math.max(hints, 0), MAX_HINTS);
  if (!answer) return '';
  if (reveal === 0) {
    return answer.replace(/[a-z0-9]/gi, '·');
  }
  const letters = letterPositions(answer);
  const order = letters.map((position, index) => ({ position, index }));
  const random = mulberry32(fnv1a(answer.toLowerCase()));
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const a = order[i]!;
    order[i] = order[j]!;
    order[j] = a;
  }
  const revealCount = Math.ceil((letters.length * reveal) / (MAX_HINTS + 1));
  const shown = new Set(order.slice(0, revealCount).map((entry) => entry.position));
  return [...answer]
    .map((char, index) => (shown.has(index) ? char : /[a-z0-9]/i.test(char) ? '·' : char))
    .join('');
}

/** How many hints should be visible after `elapsedMs` of a question. */
export function hintsForElapsed(elapsedMs: number, intervalMs: number): number {
  if (elapsedMs < 0) return 0;
  return Math.min(MAX_HINTS, Math.floor(elapsedMs / intervalMs));
}

/** Time until the next automatic hint, or null when the ladder is exhausted. */
export function nextHintIn(
  elapsedMs: number,
  hints: number,
  intervalMs: number,
): number | null {
  if (hints >= MAX_HINTS) return null;
  const next = (hints + 1) * intervalMs;
  return Math.max(0, next - elapsedMs);
}
