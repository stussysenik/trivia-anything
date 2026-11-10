/**
 * Guest names, in the spirit of the original room: adjective + noun + digit.
 * Deterministic when a seed is supplied, so tests and seeds stay stable.
 */

const ADJECTIVES = [
  'adoring',
  'aloof',
  'cheerful',
  'cultured',
  'crummy',
  'eager',
  'happy',
  'humble',
  'jolly',
  'keen',
  'lively',
  'mad',
  'nimble',
  'puzzled',
  'quiet',
  'shrewd',
  'silly',
  'sugary',
  'sunny',
  'swift',
  'vengeful',
  'wandering',
  'witty',
  'worldly',
];

const NOUNS = [
  'Badger',
  'Buzzard',
  'Caviar',
  'Eagle',
  'Ferret',
  'Heron',
  'Lizard',
  'Magpie',
  'Otter',
  'Owl',
  'Panda',
  'Puffin',
  'Sardines',
  'Seagull',
  'Smelt',
  'Sparrow',
  'Stoat',
  'Walrus',
  'Weaver',
  'Wombat',
];

function pick<T>(items: T[], random: () => number): T {
  return items[Math.floor(random() * items.length)] as T;
}

export function generateName(random: () => number = Math.random): string {
  const adjective = pick(ADJECTIVES, random);
  const noun = pick(NOUNS, random);
  const digit = Math.floor(random() * 10);
  return `${adjective}${noun}${digit}`;
}

const NAME_PATTERN = /^[\p{L}\p{N} _.\-]{2,20}$/u;

/** Names are shown in chat, so keep them short, printable and non-empty. */
export function isValidName(name: string): boolean {
  const trimmed = name.trim();
  if (trimmed.length < 2 || trimmed.length > 20) return false;
  if (!NAME_PATTERN.test(trimmed)) return false;
  return !/^\d+$/.test(trimmed);
}

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/** A name used for the player id, so links stay readable. */
export function nameKey(name: string): string {
  return normalizeName(name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
}
