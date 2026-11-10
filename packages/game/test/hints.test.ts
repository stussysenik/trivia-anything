import { describe, expect, it } from 'bun:test';
import { maskAnswer, nextHintIn } from '../src/hints';

describe('hint ladder', () => {
  it('hides every letter at zero hints', () => {
    expect(maskAnswer('Paris', 0)).toBe('·····');
    expect(maskAnswer('New York', 0)).toBe('··· ····');
  });

  it('reveals more letters with each hint and stays deterministic', () => {
    const zero = maskAnswer('Katherine Johnson', 0);
    const one = maskAnswer('Katherine Johnson', 1);
    const two = maskAnswer('Katherine Johnson', 2);
    const three = maskAnswer('Katherine Johnson', 3);
    expect(one).toBe(maskAnswer('Katherine Johnson', 1));
    const visible = (value: string) => [...value].filter((char) => /[a-z]/i.test(char)).length;
    expect(visible(zero)).toBe(0);
    expect(visible(one)).toBeGreaterThan(0);
    expect(visible(two)).toBeGreaterThan(visible(one));
    expect(visible(three)).toBeGreaterThan(visible(two));
    expect(three).toContain(' ');
  });

  it('never reveals everything, even at three hints', () => {
    expect(maskAnswer('Paris', 3)).not.toBe('Paris');
  });

  it('counts down to the next hint and stops at three', () => {
    expect(nextHintIn(0, 0, 10_000)).toBe(10_000);
    expect(nextHintIn(1_000, 0, 10_000)).toBe(9_000);
    expect(nextHintIn(35_000, 3, 10_000)).toBeNull();
  });
});
