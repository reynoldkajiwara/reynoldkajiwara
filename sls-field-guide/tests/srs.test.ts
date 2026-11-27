import { describe, expect, it } from 'vitest';
import { gradeFor, isDue, retrievability, schedule } from '../src/lib/srs';
import type { CardState, Grade } from '../src/lib/types';

const T = 20000;
const GRADES: Grade[] = ['again', 'hard', 'good', 'easy'];

describe('srs', () => {
  it('starts a card from the first answer', () => {
    expect(schedule(undefined, 'again', T, 'a--1', 5)).toMatchObject({ stability: 0.4, difficulty: 7, reps: 1, lapses: 0, last: T, at: 5 });
    expect(schedule(undefined, 'hard', T, 'a--1').stability).toBe(1);
    expect(schedule(undefined, 'good', T, 'a--1')).toMatchObject({ stability: 3, difficulty: 5 });
    expect(schedule(undefined, 'easy', T, 'a--1')).toMatchObject({ stability: 7, difficulty: 4 });
  });

  it('is pure: the same inputs give the same card and the input is untouched', () => {
    const first = schedule(undefined, 'good', T, 'a--1', 1);
    const copy = { ...first };
    const a = schedule(first, 'good', T + 3, 'a--1', 2);
    const b = schedule(first, 'good', T + 3, 'a--1', 2);
    expect(a).toEqual(b);
    expect(first).toEqual(copy);
  });

  it('shrinks stability on a miss and counts the lapse', () => {
    const card = schedule(undefined, 'good', T, 'a--1');
    const grown = schedule(card, 'good', T + 3, 'a--1');
    const missed = schedule(grown, 'again', T + 9, 'a--1');
    expect(missed.stability).toBeLessThan(grown.stability);
    expect(missed.stability).toBeCloseTo(Math.max(0.4, grown.stability * 0.3), 2);
    expect(missed.lapses).toBe(grown.lapses + 1);
    expect(missed.difficulty).toBe(grown.difficulty + 1);
    expect(missed.due).toBe(T + 9);
    expect(isDue(missed, T + 9)).toBe(true);
    expect(isDue(missed, T + 10)).toBe(true);
    // never below the floor, however many misses
    let c = missed;
    for (let i = 0; i < 12; i++) c = schedule(c, 'again', T + 10 + i, 'a--1');
    expect(c.stability).toBeGreaterThanOrEqual(0.4);
    expect(c.difficulty).toBeLessThanOrEqual(10);
  });

  it('grows stability on every kind of success, more for easier grades', () => {
    const card = schedule(undefined, 'good', T, 'a--1');
    const hard = schedule(card, 'hard', T + 3, 'a--1');
    const good = schedule(card, 'good', T + 3, 'a--1');
    const easy = schedule(card, 'easy', T + 3, 'a--1');
    expect(hard.stability).toBeGreaterThan(card.stability);
    expect(good.stability).toBeGreaterThan(hard.stability);
    expect(easy.stability).toBeGreaterThan(good.stability);
    expect(hard.difficulty).toBeCloseTo(card.difficulty + 0.3);
    expect(easy.difficulty).toBeCloseTo(card.difficulty - 0.3);
    expect(good.lapses).toBe(0);
  });

  it('rewards a late correct answer more than an early one (the spacing effect)', () => {
    const card = schedule(undefined, 'good', T, 'a--1');
    const early = schedule(card, 'good', T, 'a--1');
    const onTime = schedule(card, 'good', T + 3, 'a--1');
    const late = schedule(card, 'good', T + 30, 'a--1');
    expect(early.stability).toBeLessThan(onTime.stability);
    expect(onTime.stability).toBeLessThan(late.stability);
    // an early review grows little: 1 + 1.0 * ((11 - 5) / 6) * 0.5 = 1.5 times
    expect(early.stability).toBeCloseTo(4.5, 2);
  });

  it('grows harder cards more slowly', () => {
    const base: CardState = { stability: 5, difficulty: 3, due: T, last: T - 5, reps: 3, lapses: 0, at: 0 };
    const easyCard = schedule(base, 'good', T, 'a--1');
    const hardCard = schedule({ ...base, difficulty: 9 }, 'good', T, 'a--1');
    expect(easyCard.stability).toBeGreaterThan(hardCard.stability);
  });

  it('never schedules before today, and after a success never before tomorrow', () => {
    let seed = 99;
    const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let run = 0; run < 60; run++) {
      let c: CardState | undefined;
      let day = T;
      for (let step = 0; step < 25; step++) {
        const grade = GRADES[Math.floor(rand() * 4)];
        day += Math.floor(rand() * 40);
        c = schedule(c, grade, day, `item--${run}`);
        expect(c.due).toBeGreaterThanOrEqual(day);
        if (grade !== 'again') expect(c.due).toBeGreaterThan(day);
        expect(c.last).toBe(day);
        expect(c.stability).toBeGreaterThanOrEqual(0.4);
        expect(c.stability).toBeLessThanOrEqual(365);
        expect(c.difficulty).toBeGreaterThanOrEqual(1);
        expect(c.difficulty).toBeLessThanOrEqual(10);
        expect(c.reps).toBe(step + 1);
      }
    }
  });

  it('caps stability at a year', () => {
    let c = schedule(undefined, 'easy', T, 'a--1');
    let day = T;
    for (let i = 0; i < 40; i++) {
      day += 400;
      c = schedule(c, 'easy', day, 'a--1');
    }
    expect(c.stability).toBe(365);
    expect(c.due - day).toBeLessThanOrEqual(Math.round(365 * 1.08));
  });

  it('spreads due dates with a steady fuzz of at most 8 percent', () => {
    const base: CardState = { stability: 100, difficulty: 5, due: T, last: T - 100, reps: 4, lapses: 0, at: 0 };
    const gaps = new Set<number>();
    for (let i = 0; i < 40; i++) {
      const next = schedule(base, 'good', T, `concept--${i}`);
      const gap = next.due - T;
      expect(gap).toBeGreaterThanOrEqual(Math.floor(next.stability * 0.92));
      expect(gap).toBeLessThanOrEqual(Math.ceil(next.stability * 1.08));
      expect(schedule(base, 'good', T, `concept--${i}`).due).toBe(next.due);
      gaps.add(gap);
    }
    expect(gaps.size).toBeGreaterThan(5);
  });

  it('estimates recall: certain at once, about 90 percent at one stability, falling after', () => {
    const c: CardState = { stability: 10, difficulty: 5, due: T + 10, last: T, reps: 2, lapses: 0, at: 0 };
    expect(retrievability(c, T)).toBe(1);
    expect(retrievability(c, T + 10)).toBeCloseTo(0.9, 5);
    expect(retrievability(c, T + 50)).toBeLessThan(retrievability(c, T + 10));
    expect(retrievability(c, T - 3)).toBe(1);
  });

  it('knows what is due', () => {
    expect(isDue(undefined, T)).toBe(false);
    const c = schedule(undefined, 'good', T, 'a--1');
    expect(isDue(c, T)).toBe(false);
    expect(isDue(c, c.due - 1)).toBe(false);
    expect(isDue(c, c.due)).toBe(true);
    expect(isDue(c, c.due + 30)).toBe(true);
  });

  it('turns a marked answer into a grade', () => {
    expect(gradeFor(false)).toBe('again');
    expect(gradeFor(false, true)).toBe('again');
    expect(gradeFor('partial')).toBe('hard');
    expect(gradeFor('partial', true)).toBe('hard');
    expect(gradeFor(true, true)).toBe('good');
    expect(gradeFor(true, false)).toBe('hard');
    expect(gradeFor(true)).toBe('good');
  });
});
