import { describe, expect, it } from 'bun:test';
import { matchesAnswer, normalize, parseCommand } from '../src/answer';
import type { Question } from '../src/types';

const paris: Question = {
  id: 'q1',
  category: 'Geography',
  prompt: 'Capital of France?',
  answer: 'Paris',
  accepted: [],
  plays: 0,
  solves: 0,
};

describe('answer matching', () => {
  it('ignores case, accents and punctuation', () => {
    expect(normalize('  ÎLE-de-France! ')).toBe('ile de france');
    expect(matchesAnswer('PARIS.', paris)).toBe(true);
    expect(matchesAnswer('paris!', paris)).toBe(true);
  });

  it('accepts full sentences that contain the answer', () => {
    expect(matchesAnswer("I think it's Paris", paris)).toBe(true);
    expect(matchesAnswer('is it paris maybe', paris)).toBe(true);
  });

  it('does not match partial words', () => {
    expect(matchesAnswer('parish', paris)).toBe(false);
  });

  it('treats a leading "the" as optional', () => {
    const question = { answer: 'The Beatles', accepted: [] };
    expect(matchesAnswer('beatles', question)).toBe(true);
    expect(matchesAnswer('the beatles', question)).toBe(true);
  });

  it('accepts both umlaut spellings', () => {
    const question = { answer: 'Müller', accepted: [] };
    expect(matchesAnswer('muller', question)).toBe(true);
    expect(matchesAnswer('mueller', question)).toBe(true);
    expect(matchesAnswer('müller', question)).toBe(true);
  });

  it('accepts alternative answers', () => {
    const question = { answer: 'New York City', accepted: ['NYC', 'New York'] };
    expect(matchesAnswer('nyc', question)).toBe(true);
    expect(matchesAnswer('new york', question)).toBe(true);
  });

  it('parses chat commands', () => {
    expect(parseCommand('/vote up')).toEqual({ name: 'vote', args: 'up' });
    expect(parseCommand('/hint')).toEqual({ name: 'hint', args: '' });
    expect(parseCommand('paris')).toBeNull();
  });
});
