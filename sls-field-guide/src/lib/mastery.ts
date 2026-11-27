/** How well a concept is known, read off the scheduling state of its practice cards. */
import type { ContentIndex, MasteryModule, StrandProgress } from './contract';
import { STRAND_IDS } from './types';
import type { CardState, Concept, Mastery, StrandId, UserState } from './types';
import type { CardStateX } from './srs';
import { dayNumber } from './dates';

/** Mean stability, in days, at which a concept counts as familiar and as solid. */
export const FAMILIAR_DAYS = 7;
export const SOLID_DAYS = 30;
/** A lapse this recent keeps a concept from counting as solid. */
export const RECENT_LAPSE_DAYS = 14;
/** Fewest confidence-checked answers of one kind before a share is reported. */
const MIN_CALIBRATION = 5;

function answeredCards(ix: ContentIndex, s: UserState, conceptId: string): CardStateX[] {
  const out: CardStateX[] = [];
  for (const it of ix.itemsByConcept[conceptId] ?? []) {
    const card = s.cards[it.id] as CardStateX | undefined;
    if (card && card.reps > 0) out.push(card);
  }
  return out;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function conceptMastery(ix: ContentIndex, s: UserState, conceptId: string, today: number): Mastery {
  const cards = answeredCards(ix, s, conceptId);
  const st = s.concepts[conceptId];
  if (cards.length === 0) return st?.seen || st?.learned ? 'learning' : 'new';
  const stability = mean(cards.map((c) => c.stability));
  if (stability < FAMILIAR_DAYS) return 'learning';
  if (stability < SOLID_DAYS) return 'familiar';
  const lapsedLately = cards.some((c) => c.lapsed !== undefined && today - c.lapsed < RECENT_LAPSE_DAYS);
  return lapsedLately ? 'familiar' : 'solid';
}

const VALUE: Record<Mastery, number> = { new: 0, learning: 1 / 3, familiar: 2 / 3, solid: 1 };

function progress(ix: ContentIndex, s: UserState, concepts: Concept[], today: number): StrandProgress {
  const byMastery: Record<Mastery, number> = { new: 0, learning: 0, familiar: 0, solid: 0 };
  let learned = 0;
  let weight = 0;
  let earned = 0;
  for (const c of concepts) {
    const m = conceptMastery(ix, s, c.id, today);
    byMastery[m] += 1;
    if (s.concepts[c.id]?.learned) learned += 1;
    const w = c.tier === 'core' ? 2 : 1;
    weight += w;
    earned += w * VALUE[m];
  }
  return { total: concepts.length, learned, byMastery, score: weight ? earned / weight : 0 };
}

export function strandProgress(ix: ContentIndex, s: UserState, strand: StrandId, today: number): StrandProgress {
  return progress(ix, s, ix.conceptsByStrand[strand] ?? [], today);
}

export function overall(ix: ContentIndex, s: UserState, today: number): StrandProgress {
  return progress(ix, s, ix.concepts, today);
}

/** How shaky one card is: lapses count most, then a first answer that missed, then slow progress. */
function shakiness(c: CardState, today: number): number {
  const x = c as CardStateX;
  let w = c.lapses;
  if (x.lapsed !== undefined && today - x.lapsed < RECENT_LAPSE_DAYS) w += 1;
  if (c.stability < 1) w += 1;
  else if (c.reps >= 3 && c.stability < FAMILIAR_DAYS) w += 0.5;
  return w;
}

/** Concepts whose cards lapse most or sit at low stability, weakest first. */
export function weakSpots(ix: ContentIndex, s: UserState, today: number, n: number = 5): Concept[] {
  const scored: { c: Concept; score: number; stability: number }[] = [];
  for (const c of ix.concepts) {
    const cards = answeredCards(ix, s, c.id);
    if (cards.length === 0) continue;
    const score = mean(cards.map((k) => shakiness(k, today)));
    if (score > 0) scored.push({ c, score, stability: mean(cards.map((k) => k.stability)) });
  }
  const rank = (id: StrandId) => STRAND_IDS.indexOf(id);
  scored.sort(
    (a, b) =>
      b.score - a.score || a.stability - b.stability || rank(a.c.strand) - rank(b.c.strand) || a.c.order - b.c.order,
  );
  return scored.slice(0, Math.max(0, n)).map((x) => x.c);
}

/** Share of "sure" answers that were right, and of "unsure" answers that were right. null when too few. */
export function calibration(s: UserState): { sure: number | null; unsure: number | null; n: number } {
  const t = [0, 0, 0, 0];
  for (const day of Object.values(s.days)) {
    for (let i = 0; i < 4; i++) t[i] += day.cal?.[i] ?? 0;
  }
  const sureN = t[0] + t[1];
  const unsureN = t[2] + t[3];
  return {
    sure: sureN >= MIN_CALIBRATION ? t[0] / sureN : null,
    unsure: unsureN >= MIN_CALIBRATION ? t[2] / unsureN : null,
    n: sureN + unsureN,
  };
}

/** Consecutive days studied ending today or yesterday, and days studied in the last 7 (oldest first, today last). */
export function rhythm(s: UserState, today: Date): { run: number; week: boolean[] } {
  const base = dayNumber(today);
  const studied = new Set<number>();
  for (const [iso, day] of Object.entries(s.days)) {
    if (!(day.n > 0 || day.lessons > 0)) continue;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (m) studied.add(dayNumber(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))));
  }
  const week = [6, 5, 4, 3, 2, 1, 0].map((back) => studied.has(base - back));
  let d = studied.has(base) ? base : base - 1;
  let run = 0;
  while (studied.has(d)) {
    run += 1;
    d -= 1;
  }
  return { run, week };
}

({ conceptMastery, strandProgress, overall, weakSpots, calibration, rhythm }) satisfies MasteryModule;
