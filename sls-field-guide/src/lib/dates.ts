/** Day arithmetic in the learner's local time. Scheduling works in whole local days. */
import type { DatesModule } from './contract';

const DAY_MS = 86_400_000;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Whole days since 1970-01-01 in local time. */
export function dayNumber(d: Date = new Date()): number {
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60_000) / DAY_MS);
}

const two = (n: number) => String(n).padStart(2, '0');

/** Local YYYY-MM-DD. */
export function isoDay(d: Date = new Date()): string {
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

/** Local midnight of a day number. */
export function fromDayNumber(n: number): Date {
  return new Date(1970, 0, 1 + Math.floor(n));
}

/** "today", "tomorrow", "in 6 days", "in 3 weeks", "in 4 months" */
export function untilLabel(dueDay: number, today: number = dayNumber()): string {
  const d = Math.round(dueDay - today);
  if (d <= 0) return 'today';
  if (d === 1) return 'tomorrow';
  if (d < 14) return `in ${d} days`;
  if (d < 56) return `in ${Math.round(d / 7)} weeks`;
  if (d < 345) return `in ${Math.max(2, Math.round(d / 30))} months`;
  const years = Math.round(d / 365);
  return years <= 1 ? 'in a year' : `in ${years} years`;
}

function toDate(d: Date | string): Date {
  if (d instanceof Date) return d;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d.trim());
  // A bare ISO day means that day here, not midnight UTC.
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return new Date(d);
}

/** "Fri, Nov 27" */
export function shortDate(d: Date | string): string {
  const x = toDate(d);
  if (Number.isNaN(x.getTime())) return '';
  return `${WEEKDAYS[x.getDay()]}, ${MONTHS[x.getMonth()]} ${x.getDate()}`;
}

({ dayNumber, isoDay, fromDayNumber, untilLabel, shortDate }) satisfies DatesModule;
