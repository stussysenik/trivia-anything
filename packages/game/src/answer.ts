import type { Question } from './types';

/**
 * Answer matching is deliberately forgiving, because the game is a chat.
 * - capitals, accents and punctuation don't matter
 * - umlauts can be written either way: Müller, Muller and Mueller all count
 * - a leading "the" is optional
 * - sentences count ("I think it's Paris" answers "Paris")
 * - several-part answers must appear in the same message, in any order
 */

const DIACRITICS = /[\u0300-\u036f]/g;
const GERMAN: Array<[RegExp, string]> = [
  [/ä/g, 'ae'],
  [/ö/g, 'oe'],
  [/ü/g, 'ue'],
  [/ß/g, 'ss'],
];

/** Collapse a string to lowercase latin words and single spaces. */
export function normalize(input: string): string {
  return input
    .normalize('NFKD')
    .replace(DIACRITICS, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[’'`´]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Additionally transliterate German umlauts into their two-letter forms.
 * Expansion has to happen before NFKD stripping, otherwise ü is already a u.
 */
export function normalizeGerman(input: string): string {
  let out = input.toLowerCase();
  for (const [pattern, replacement] of GERMAN) out = out.replace(pattern, replacement);
  return normalize(out);
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

/** All normalized spellings we accept for one answer phrase. */
export function answerVariants(phrase: string): string[] {
  const base = normalize(phrase);
  const german = normalizeGerman(phrase);
  const withoutThe = base.replace(/^the /, '');
  const germanWithoutThe = german.replace(/^the /, '');
  return unique([base, german, withoutThe, germanWithoutThe]);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Whole-word (or whole-phrase) containment on normalized text. */
export function containsPhrase(haystack: string, needle: string): boolean {
  if (!needle) return false;
  const pattern = new RegExp(`(?:^| )${escapeRegExp(needle)}(?: |$)`);
  return pattern.test(haystack);
}

export function candidatesFor(question: Pick<Question, 'answer' | 'accepted'>): string[] {
  return unique([question.answer, ...(question.accepted ?? [])]);
}

/**
 * True when the message contains one complete accepted answer. Extra words are
 * allowed on purpose: people type "is it Paris?" and should still win.
 */
export function matchesAnswer(
  input: string,
  question: Pick<Question, 'answer' | 'accepted'>,
): boolean {
  const inputVariants = unique([normalize(input), normalizeGerman(input)]);
  for (const candidate of candidatesFor(question)) {
    for (const variant of answerVariants(candidate)) {
      for (const typed of inputVariants) {
        if (containsPhrase(typed, variant)) return true;
      }
    }
  }
  return false;
}

/** Strip a leading slash/alias and return `{ name, args }`. */
export function parseCommand(
  input: string,
): { name: string; args: string } | null {
  const match = /^\/([a-z]+)\s*(.*)$/i.exec(input.trim());
  if (!match) return null;
  return { name: (match[1] ?? '').toLowerCase(), args: (match[2] ?? '').trim() };
}

/** True for text that is only commands we know (used to avoid scoring them). */
export function looksLikeCommand(input: string): boolean {
  return /^\s*\//.test(input);
}
