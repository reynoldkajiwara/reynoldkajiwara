import { describe, expect, it } from 'vitest';
import { dayNumber, isoDay } from '../src/lib/dates';
import { calibration, conceptMastery, overall, rhythm, strandProgress, weakSpots } from '../src/lib/mastery';
import { schedule } from '../src/lib/srs';
import { defaultState } from '../src/lib/store';
import { DAY_MS, NOW, card, fixtureIndex, stateWith, withCards } from './helpers/fixture';

const ix = fixtureIndex();
const T = dayNumber(NOW);
const C = 'noticing-hypothesis';

describe('conceptMastery', () => {
  it('is new until the concept is opened or practised', () => {
    expect(conceptMastery(ix, defaultState(), C, T)).toBe('new');
    expect(conceptMastery(ix, defaultState(), 'no-such-concept', T)).toBe('new');
  });

  it('is learning once seen, even with no card answered', () => {
    const s = defaultState();
    s.concepts[C] = { seen: 1, at: 1 };
    expect(conceptMastery(ix, s, C, T)).toBe('learning');
  });

  it('is learning when any card is answered, even if the lesson was never opened', () => {
    const s = defaultState();
    s.cards[`${C}--1`] = card({ stability: 3 });
    expect(conceptMastery(ix, s, C, T)).toBe('learning');
  });

  it('moves through the thresholds on mean stability: 7 days and 30 days', () => {
    const at = (stability: number) => conceptMastery(ix, withCards(ix, stateWith([C]), [C], { stability }), C, T);
    expect(at(0.4)).toBe('learning');
    expect(at(6.99)).toBe('learning');
    expect(at(7)).toBe('familiar');
    expect(at(29.99)).toBe('familiar');
    expect(at(30)).toBe('solid');
    expect(at(365)).toBe('solid');
  });

  it('uses the mean over answered cards only', () => {
    const s = stateWith([C]);
    s.cards[`${C}--1`] = card({ stability: 4 });
    s.cards[`${C}--2`] = card({ stability: 12 });
    expect(conceptMastery(ix, s, C, T)).toBe('familiar'); // mean 8
    s.cards[`${C}--3`] = card({ stability: 1 });
    expect(conceptMastery(ix, s, C, T)).toBe('learning'); // mean 5.67
  });

  it('holds a concept at familiar for 14 days after a lapse', () => {
    const lapsed = (daysAgo: number) =>
      conceptMastery(ix, { ...withCards(ix, stateWith([C]), [C], { stability: 40 }), cards: {
        ...withCards(ix, stateWith([C]), [C], { stability: 40 }).cards,
        [`${C}--1`]: card({ stability: 40, lapses: 1, lapsed: T - daysAgo }),
      } }, C, T);
    expect(lapsed(0)).toBe('familiar');
    expect(lapsed(13)).toBe('familiar');
    expect(lapsed(14)).toBe('solid');
    expect(lapsed(200)).toBe('solid');
  });

  it('sees the lapse day that the scheduler records', () => {
    let c = schedule(undefined, 'good', T - 900, `${C}--1`);
    for (const daysAgo of [800, 600, 400, 100]) c = schedule(c, 'easy', T - daysAgo, `${C}--1`);
    expect(c.stability).toBeGreaterThan(100);
    const s = stateWith([C]);
    s.cards[`${C}--1`] = c;
    expect(conceptMastery(ix, s, C, T)).toBe('solid');
    s.cards[`${C}--1`] = schedule(c, 'again', T - 2, `${C}--1`);
    expect(s.cards[`${C}--1`].stability).toBeGreaterThanOrEqual(30);
    expect(conceptMastery(ix, s, C, T)).toBe('familiar');
    expect(conceptMastery(ix, s, C, T + 20)).toBe('solid');
  });
});

describe('progress', () => {
  it('counts a strand, weighting core concepts double', () => {
    const empty = strandProgress(ix, defaultState(), 'assessment', T);
    expect(empty).toEqual({ total: 4, learned: 0, byMastery: { new: 4, learning: 0, familiar: 0, solid: 0 }, score: 0 });
    // assessment has three core concepts and one extended (washback): weights 2 + 2 + 2 + 1
    const core = withCards(ix, stateWith(['validity']), ['validity'], { stability: 60 });
    const ext = withCards(ix, stateWith(['washback']), ['washback'], { stability: 60 });
    expect(strandProgress(ix, core, 'assessment', T).score).toBeCloseTo(2 / 7);
    expect(strandProgress(ix, ext, 'assessment', T).score).toBeCloseTo(1 / 7);
    expect(strandProgress(ix, core, 'assessment', T)).toMatchObject({ learned: 1, byMastery: { new: 3, learning: 0, familiar: 0, solid: 1 } });
    expect(strandProgress(ix, defaultState(), 'learner', T)).toMatchObject({ total: 0, score: 0 });
  });

  it('counts everything', () => {
    const all = ix.concepts.map((c) => c.id);
    const done = overall(ix, withCards(ix, stateWith(all), all, { stability: 90 }), T);
    expect(done).toEqual({ total: 16, learned: 16, byMastery: { new: 0, learning: 0, familiar: 0, solid: 16 }, score: 1 });
    expect(overall(ix, defaultState(), T).score).toBe(0);
  });
});

describe('weakSpots', () => {
  it('is empty for a new learner and for one who is doing well', () => {
    expect(weakSpots(ix, defaultState(), T)).toEqual([]);
    expect(weakSpots(ix, withCards(ix, stateWith(['validity']), ['validity'], { stability: 20, reps: 4 }), T)).toEqual([]);
    // just learned is not weak
    expect(weakSpots(ix, withCards(ix, stateWith(['validity']), ['validity'], { stability: 3, reps: 1 }), T)).toEqual([]);
  });

  it('lists concepts whose cards lapse most first', () => {
    let s = withCards(ix, stateWith(), ['validity'], { stability: 20, reps: 5, lapses: 1 });
    s = { ...s, cards: { ...s.cards, ...withCards(ix, stateWith(), ['washback'], { stability: 2, reps: 6, lapses: 3 }).cards } };
    s = { ...s, cards: { ...s.cards, ...withCards(ix, stateWith(), ['reliability'], { stability: 50, reps: 5 }).cards } };
    expect(weakSpots(ix, s, T).map((c) => c.id)).toEqual(['washback', 'validity']);
    expect(weakSpots(ix, s, T, 1).map((c) => c.id)).toEqual(['washback']);
    expect(weakSpots(ix, s, T, 0)).toEqual([]);
  });
});

describe('calibration', () => {
  it('reports nothing until there are enough confidence-checked answers', () => {
    expect(calibration(defaultState())).toEqual({ sure: null, unsure: null, n: 0 });
    const s = defaultState();
    s.days['2026-11-27'] = { n: 6, ok: 4, secs: 0, lessons: 0, cal: [3, 1, 1, 1] };
    expect(calibration(s)).toEqual({ sure: null, unsure: null, n: 6 });
  });

  it('sums across days', () => {
    const s = defaultState();
    s.days['2026-11-26'] = { n: 10, ok: 6, secs: 0, lessons: 0, cal: [4, 1, 1, 4] };
    s.days['2026-11-27'] = { n: 10, ok: 6, secs: 0, lessons: 0, cal: [4, 1, 1, 2] };
    const c = calibration(s);
    expect(c.sure).toBeCloseTo(0.8);
    expect(c.unsure).toBeCloseTo(0.25);
    expect(c.n).toBe(18);
  });
});

describe('rhythm', () => {
  const dayLog = { n: 3, ok: 2, secs: 60, lessons: 0, cal: [0, 0, 0, 0] as [number, number, number, number] };
  const on = (...daysAgo: number[]) => {
    const s = defaultState();
    for (const d of daysAgo) s.days[isoDay(new Date(NOW.getTime() - d * DAY_MS))] = dayLog;
    return s;
  };

  it('counts a run that ends today', () => {
    expect(rhythm(on(0, 1, 2), NOW)).toEqual({ run: 3, week: [false, false, false, false, true, true, true] });
  });

  it('keeps a run alive when today has not been studied yet', () => {
    expect(rhythm(on(1, 2, 3, 4), NOW).run).toBe(4);
    expect(rhythm(on(1, 2, 3, 4), NOW).week).toEqual([false, false, true, true, true, true, false]);
  });

  it('ends a run after a missed day, without any penalty beyond the count', () => {
    expect(rhythm(on(2, 3), NOW).run).toBe(0);
    expect(rhythm(on(0, 2, 3), NOW).run).toBe(1);
    expect(rhythm(defaultState(), NOW)).toEqual({ run: 0, week: [false, false, false, false, false, false, false] });
  });

  it('counts a finished lesson as study, and an empty log as none', () => {
    const s = defaultState();
    s.days[isoDay(NOW)] = { n: 0, ok: 0, secs: 200, lessons: 1, cal: [0, 0, 0, 0] };
    s.days[isoDay(new Date(NOW.getTime() - DAY_MS))] = { n: 0, ok: 0, secs: 0, lessons: 0, cal: [0, 0, 0, 0] };
    expect(rhythm(s, NOW).run).toBe(1);
  });
});
