/**
 * Spaced repetition, small enough to explain in a paragraph.
 *
 * Each card has a stability: the number of days its memory is expected to last (at that point the
 * chance of recall is about 90 percent). A right answer multiplies stability, and multiplies it more
 * when the answer came late and was still right (the spacing effect) and when the card is easy.
 * A miss cuts stability to under a third and brings the card back in the same session.
 */
import type { SrsModule } from './contract';
import type { CardState, Grade } from './types';
import { clamp, hashString } from './util';

/**
 * CardState plus the day of the last lapse, which mastery needs ("no lapse in the last 14 days").
 * The field is optional and travels with the card through storage, merging and backup.
 */
export type CardStateX = CardState & { lapsed?: number };

export const MIN_STABILITY = 0.4;
export const MAX_STABILITY = 365;

const FIRST_STABILITY: Record<Grade, number> = { again: 0.4, hard: 1, good: 3, easy: 7 };
const FIRST_DIFFICULTY: Record<Grade, number> = { again: 7, hard: 6, good: 5, easy: 4 };
const GROWTH: Record<Exclude<Grade, 'again'>, number> = { hard: 0.35, good: 1.0, easy: 1.8 };

const round = (n: number, places: number) => {
  const f = 10 ** places;
  return Math.round(n * f) / f;
};

function recall(stability: number, elapsedDays: number): number {
  const s = Math.max(MIN_STABILITY, stability);
  return 1 / (1 + Math.max(0, elapsedDays) / (9 * s));
}

/** 0..1 chance the learner still remembers it today. */
export function retrievability(card: CardState, today: number): number {
  return recall(card.stability, today - card.last);
}

/** A steady 0.92..1.08 for one item at one repetition, so reviews learned together drift apart. */
function fuzz(itemId: string, reps: number): number {
  return 0.92 + (hashString(`${itemId}#${reps}`) / 4294967296) * 0.16;
}

/** Schedule a card after an answer. `card` is undefined the first time. Pure. */
export function schedule(
  card: CardState | undefined,
  grade: Grade,
  today: number,
  itemId: string,
  now: number = Date.now(),
): CardState {
  const prev = card as CardStateX | undefined;
  let stability: number;
  let difficulty: number;
  let lapses = prev?.lapses ?? 0;
  let lapsed = prev?.lapsed;
  const reps = (prev?.reps ?? 0) + 1;

  if (!prev || !(prev.reps > 0)) {
    stability = FIRST_STABILITY[grade];
    difficulty = FIRST_DIFFICULTY[grade];
  } else if (grade === 'again') {
    stability = Math.max(MIN_STABILITY, prev.stability * 0.3);
    difficulty = prev.difficulty + 1;
    lapses += 1;
    lapsed = today;
  } else {
    const r = recall(prev.stability, today - prev.last);
    const d = clamp(prev.difficulty, 1, 10);
    const factor = 1 + GROWTH[grade] * ((11 - d) / 6) * (0.5 + 2 * (1 - r));
    stability = prev.stability * factor;
    difficulty = prev.difficulty + (grade === 'easy' ? -0.3 : grade === 'hard' ? 0.3 : 0);
  }

  stability = round(clamp(stability, MIN_STABILITY, MAX_STABILITY), 3);
  difficulty = round(clamp(difficulty, 1, 10), 2);

  // A miss stays due today (the session brings it back) and so is due tomorrow at the latest.
  const due = grade === 'again' ? today : today + Math.max(1, Math.round(stability * fuzz(itemId, reps)));

  const next: CardStateX = { stability, difficulty, due, last: today, reps, lapses, at: now };
  if (lapsed !== undefined) next.lapsed = lapsed;
  return next;
}

export function isDue(card: CardState | undefined, today: number): boolean {
  return card !== undefined && card.due <= today;
}

/** Turn an auto-marked answer into a grade. sure === undefined when confidence checks are off. */
export function gradeFor(correct: boolean | 'partial', sure?: boolean): Grade {
  if (correct === false) return 'again';
  if (correct === 'partial') return 'hard';
  return sure === false ? 'hard' : 'good';
}

({ schedule, retrievability, isDue, gradeFor }) satisfies SrsModule;
