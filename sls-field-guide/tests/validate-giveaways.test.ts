import { describe, expect, it } from 'vitest';
// @ts-ignore A plain .mjs module with no type declarations.
import { keyIsLongest, LONG_KEY_SHARE, TF_TRUE_RANGE, validate } from '../scripts/content-lib.mjs';
// @ts-ignore A plain .mjs helper with no type declarations.
import { loadFixture } from './helpers/load-fixture.mjs';

type Rec = Record<string, unknown>;

const mcq = (n: number, longKey: boolean): Rec => ({
  id: `x--${n}`,
  type: 'mcq',
  answer: n % 4,
  choices: [0, 1, 2, 3].map((i) => (i === n % 4 && longKey ? 'the right answer, spelled out at much greater length' : `choice number ${i} of four`)),
});
const tf = (n: number, answer: boolean): Rec => ({ id: `y--${n}`, type: 'tf', answer });

/** Warnings about one extra strand file, checked alongside the fixture set (only the file-level checks read it). */
function fileWarnings(items: Rec[]): string[] {
  const c = loadFixture();
  c.conceptFiles = [...c.conceptFiles, { file: 'concepts/zz-test.json', data: { concepts: [], items } }];
  return validate(c, { strict: true }).warnings.filter((w: string) => w.startsWith('concepts/zz-test.json'));
}

describe('keyIsLongest', () => {
  it('flags a right answer more than 10% longer than every other choice', () => {
    expect(keyIsLongest({ type: 'mcq', answer: 0, choices: ['a'.repeat(67), 'b'.repeat(60), 'c'.repeat(55), 'd'.repeat(40)] })).toBe(true);
  });

  it('lets a right answer that is longest by 10% or less, or not longest, pass', () => {
    expect(keyIsLongest({ type: 'mcq', answer: 0, choices: ['a'.repeat(66), 'b'.repeat(60), 'c'.repeat(55), 'd'.repeat(40)] })).toBe(false);
    expect(keyIsLongest({ type: 'mcq', answer: 3, choices: ['a'.repeat(66), 'b'.repeat(60), 'c'.repeat(55), 'd'.repeat(40)] })).toBe(false);
  });

  it('ignores items that are not well-formed multiple choice', () => {
    expect(keyIsLongest({ type: 'tf', answer: true })).toBe(false);
    expect(keyIsLongest({ type: 'mcq', answer: 0 })).toBe(false);
    expect(keyIsLongest(null)).toBe(false);
  });
});

describe('validate: the longest choice gives the answer away', () => {
  it('warns when too many of a strand file\'s multiple-choice items have the longest right answer', () => {
    const items = Array.from({ length: 20 }, (_, n) => mcq(n, n < 6)); // 30%
    const w = fileWarnings(items);
    expect(w.some((x) => /6 of 20 multiple-choice items \(30%\) the right answer is the longest choice/.test(x))).toBe(true);
    expect(w.join()).toMatch(/x--0, x--1, x--2, x--3, x--4, \.\.\./);
  });

  it('stays quiet at or under the threshold, and for files too small to judge', () => {
    const atLimit = Math.floor(20 * LONG_KEY_SHARE); // 3 of 20 = 15%
    expect(fileWarnings(Array.from({ length: 20 }, (_, n) => mcq(n, n < atLimit))).some((x) => /longest choice/.test(x))).toBe(false);
    expect(fileWarnings(Array.from({ length: 11 }, (_, n) => mcq(n, true))).some((x) => /longest choice/.test(x))).toBe(false);
  });

  it('is a warning, never an error', () => {
    const c = loadFixture();
    c.conceptFiles = [...c.conceptFiles, { file: 'concepts/zz-test.json', data: { concepts: [], items: Array.from({ length: 20 }, (_, n) => mcq(n, true)) } }];
    expect(validate(c, { strict: true }).errors.filter((e: string) => /longest/.test(e))).toEqual([]);
  });
});

describe('validate: true/false balance in a strand', () => {
  const balance = (nTrue: number, n: number) => fileWarnings(Array.from({ length: n }, (_, i) => tf(i, i < nTrue))).filter((x) => /true\/false/.test(x));

  it('warns below 40% true and above 60% true', () => {
    expect(TF_TRUE_RANGE).toEqual([0.4, 0.6]);
    expect(balance(7, 20)[0]).toMatch(/35% true; keep them between 40% and 60%/);
    expect(balance(13, 20)[0]).toMatch(/65% true/);
  });

  it('accepts anything from 40% to 60% true', () => {
    expect(balance(8, 20)).toEqual([]);
    expect(balance(10, 20)).toEqual([]);
    expect(balance(12, 20)).toEqual([]);
  });

  it('does not judge a strand with fewer than 8 true/false items', () => {
    expect(balance(0, 7)).toEqual([]);
  });
});
