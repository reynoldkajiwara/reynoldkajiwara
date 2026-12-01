/** What to do today: what is due, what to learn next, and one thing that is not a drill. */
import type { ContentIndex, PlanModule, TodayPlan } from './contract';
import { STRAND_IDS } from './types';
import type { Concept, StrandId, UserState } from './types';
import { dayNumber, isoDay } from './dates';
import { isDue, retrievability } from './srs';

const isLearned = (s: UserState, id: string) => Boolean(s.concepts[id]?.learned);

/** True when every prerequisite is learned. Prerequisites the content does not contain do not count. */
export function isUnlocked(ix: ContentIndex, s: UserState, conceptId: string): boolean {
  const c = ix.conceptById[conceptId];
  if (!c) return false;
  return (c.prereqs ?? []).every((p) => !ix.conceptById[p] || isLearned(s, p));
}

/** Learning order inside a strand: core before extended, then the author's order. */
const inOrder = (a: Concept, b: Concept) =>
  (a.tier === 'core' ? 0 : 1) - (b.tier === 'core' ? 0 : 1) || a.order - b.order || (a.id < b.id ? -1 : 1);

function unlearned(ix: ContentIndex, s: UserState, strand: StrandId): Concept[] {
  return (ix.conceptsByStrand[strand] ?? []).filter((c) => !isLearned(s, c.id)).sort(inOrder);
}

/** The next unlearned concepts in a strand: those whose prerequisites are learned first, then the rest. */
export function nextInStrand(ix: ContentIndex, s: UserState, strand: StrandId, n: number = 3): Concept[] {
  const all = unlearned(ix, s, strand);
  const open = all.filter((c) => isUnlocked(ix, s, c.id));
  const waiting = all.filter((c) => !isUnlocked(ix, s, c.id));
  return [...open, ...waiting].slice(0, Math.max(0, n));
}

/** Take one from each list in turn until all are empty. */
function roundRobin<T>(lists: T[][]): T[] {
  const out: T[] = [];
  for (let i = 0; lists.some((l) => i < l.length); i++) {
    for (const l of lists) if (i < l.length) out.push(l[i]);
  }
  return out;
}

function nextConcepts(ix: ContentIndex, s: UserState): Concept[] {
  const focus = [...new Set(s.prefs.focus)].filter((id) => STRAND_IDS.includes(id));
  const rest = STRAND_IDS.filter((id) => !focus.includes(id));
  const open = (id: StrandId) => unlearned(ix, s, id).filter((c) => isUnlocked(ix, s, c.id));
  const picked = [...roundRobin(focus.map(open)), ...roundRobin(rest.map(open))];
  if (picked.length > 0) return picked;
  // Nothing is unlocked but something is unlearned (a cycle, or a prerequisite chain that starts
  // nowhere). Never leave the learner stuck: offer the earliest unlearned concept anyway.
  const stuck = [...focus, ...rest].flatMap((id) => unlearned(ix, s, id));
  if (stuck.length === 0) return [];
  return [stuck.reduce((best, c) => (inOrder(c, best) < 0 ? c : best))];
}

function pick<T>(tiers: T[][], turn: number): T | null {
  for (const tier of tiers) if (tier.length) return tier[((turn % tier.length) + tier.length) % tier.length];
  return null;
}

function stretchFor(ix: ContentIndex, s: UserState, today: number): TodayPlan['stretch'] {
  const tied = (ids: string[] | undefined) => (ids ?? []).some((id) => isLearned(s, id));
  const turn = Math.floor(today / 3);
  const kinds = ['debate', 'ask', 'path'] as const;
  for (let k = 0; k < kinds.length; k++) {
    const kind = kinds[(((today % 3) + 3) % 3 + k) % 3];
    if (kind === 'debate') {
      const open = ix.debates.filter((d) => !s.stances[d.id]?.text);
      const debate = pick([open.filter((d) => tied(d.concepts)), open, ix.debates.filter((d) => tied(d.concepts)), ix.debates], turn);
      if (debate) return { kind, debate };
    } else if (kind === 'ask') {
      const open = ix.scenarios.filter((x) => !s.answers[x.id]?.text);
      const scenario = pick([open.filter((x) => tied(x.concepts)), open, ix.scenarios.filter((x) => tied(x.concepts)), ix.scenarios], turn);
      if (scenario) return { kind, scenario };
    } else {
      const pathway = pick([ix.pathways.filter((p) => tied(p.concepts)), ix.pathways], turn);
      if (pathway) return { kind, pathway };
    }
  }
  return null;
}

/** Item ids due now, most overdue first. */
export function dueItems(ix: ContentIndex, s: UserState, today: number): string[] {
  const due: string[] = [];
  for (const id of Object.keys(s.cards)) {
    if (ix.itemById[id] && isDue(s.cards[id], today)) due.push(id);
  }
  due.sort((a, b) => {
    const ca = s.cards[a];
    const cb = s.cards[b];
    return ca.due - cb.due || retrievability(ca, today) - retrievability(cb, today) || (a < b ? -1 : 1);
  });
  // Questions not yet seen, from concepts learned on an earlier day, join the queue on their own.
  // A question that tells two concepts apart waits until every concept it names was learned before today.
  const learnedBefore = (cid: string) => {
    const c = s.concepts[cid];
    return Boolean(c?.learned) && dayNumber(new Date(c.learned as number)) < today;
  };
  const fresh: string[] = [];
  for (const [cid, c] of Object.entries(s.concepts)) {
    if (!c.learned || !ix.conceptById[cid]) continue;
    if (dayNumber(new Date(c.learned)) >= today) continue;
    for (const it of ix.itemsByConcept[cid] ?? []) {
      if (s.cards[it.id]) continue;
      if ((it.contrasts ?? []).some((other) => ix.conceptById[other] && !learnedBefore(other))) continue;
      fresh.push(it.id);
    }
  }
  fresh.sort();
  return due.concat(fresh);
}

export function todayPlan(ix: ContentIndex, s: UserState, now: Date = new Date()): TodayPlan {
  const today = dayNumber(now);
  const todayIso = isoDay(now);
  const due = dueItems(ix, s, today);

  let learnedToday = 0;
  for (const [id, c] of Object.entries(s.concepts)) {
    if (c.learned && ix.conceptById[id] && isoDay(new Date(c.learned)) === todayIso) learnedToday += 1;
  }

  const candidates = nextConcepts(ix, s);
  const allowance = Math.max(0, Math.round(s.prefs.newPerDay) - learnedToday);
  // Always at least one suggestion. Entries past the allowance are extras; the interface tells them by position.
  const next = candidates.slice(0, Math.max(1, allowance));

  return {
    due,
    next,
    learnedToday,
    stretch: stretchFor(ix, s, today),
    reviewMinutes: due.length ? Math.max(1, Math.round(due.length * 0.5)) : 0,
    doneForToday: due.length === 0 && (learnedToday >= s.prefs.newPerDay || candidates.length === 0),
  };
}

({ todayPlan, nextInStrand, isUnlocked }) satisfies PlanModule;
