import { describe, expect, it } from 'vitest';
import { dayNumber, fromDayNumber, isoDay, shortDate, untilLabel } from '../src/lib/dates';

describe('dates', () => {
  it('counts whole local days', () => {
    const morning = new Date(2026, 10, 27, 0, 0, 1);
    const night = new Date(2026, 10, 27, 23, 59, 59);
    expect(dayNumber(morning)).toBe(dayNumber(night));
    expect(dayNumber(new Date(2026, 10, 28, 0, 0, 0))).toBe(dayNumber(night) + 1);
    expect(dayNumber(new Date(2027, 10, 27, 12))).toBe(dayNumber(new Date(2026, 10, 27, 12)) + 365);
  });

  it('round-trips a day number through a date', () => {
    for (const n of [0, 1, 19000, 20784, 20785, 25000]) expect(dayNumber(fromDayNumber(n))).toBe(n);
    const d = fromDayNumber(dayNumber(new Date(2026, 10, 27, 15)));
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 10, 27, 0]);
  });

  it('writes local ISO days', () => {
    expect(isoDay(new Date(2026, 10, 27, 23, 59))).toBe('2026-11-27');
    expect(isoDay(new Date(2026, 0, 5, 0, 0))).toBe('2026-01-05');
  });

  it('labels how long until something is due', () => {
    expect(untilLabel(100, 100)).toBe('today');
    expect(untilLabel(90, 100)).toBe('today');
    expect(untilLabel(101, 100)).toBe('tomorrow');
    expect(untilLabel(106, 100)).toBe('in 6 days');
    expect(untilLabel(113, 100)).toBe('in 13 days');
    expect(untilLabel(121, 100)).toBe('in 3 weeks');
    expect(untilLabel(220, 100)).toBe('in 4 months');
    expect(untilLabel(465, 100)).toBe('in a year');
    expect(untilLabel(100 + 800, 100)).toBe('in 2 years');
  });

  it('writes short dates from a date or an ISO day', () => {
    expect(shortDate(new Date(2026, 10, 27))).toBe('Fri, Nov 27');
    expect(shortDate('2026-11-27')).toBe('Fri, Nov 27');
    expect(shortDate('2026-01-01')).toBe('Thu, Jan 1');
    expect(shortDate('not a date')).toBe('');
  });
});
