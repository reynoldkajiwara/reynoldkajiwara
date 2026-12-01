/**
 * A practice session: a queue of items, answered one at a time.
 *
 * Queues are interleaved across strands, and two items from the same concept never sit next to
 * each other when that can be avoided. Items from look-alike concepts (related, or contrasted by an
 * item) that are in the same queue are placed back to back, so the learner tells them apart while
 * both are fresh. A missed item comes back once, a few places later.
 * The session in progress is mirrored to sessionStorage so a reload picks it up where it stopped.
 */
import { effect, signal } from '@preact/signals';
import type { Signal } from '@preact/signals';
import type { ContentIndex, Session, SessionKind, SessionModule, SessionResult } from './contract';
import { STRAND_IDS } from './types';
import type { Grade, Item, StrandId, UserState } from './types';
import { SESSION_KEY } from './brand';
import { content } from './content';
import { dayNumber } from './dates';
import { shuffled } from './grade';
import { weakSpots } from './mastery';
import { dueItems } from './plan';
import { gradeFor, isDue } from './srs';
import { recordAnswer, state } from './store';
import type { UserStateX } from './store';
import { hashString, isRecord, safeStorage } from './util';
import type { StorageLike } from './util';

const DEFAULT_DRILL = 10;
/** A mirrored session older than this is not resumed. */
const STALE_MS = 18 * 60 * 60 * 1000;
const KINDS: readonly SessionKind[] = ['daily', 'strand', 'concept', 'weak', 'mixed', 'pathway', 'lesson'];
const GRADES: readonly Grade[] = ['again', 'hard', 'good', 'easy'];

const env: { now: () => number; storage: StorageLike } = {
  now: () => Date.now(),
  storage: safeStorage('sessionStorage'),
};

/** The session in progress, kept in memory and mirrored to sessionStorage so a reload resumes it. */
export const session: Signal<Session | null> = signal<Session | null>(null);

// ─────────────── building a queue ───────────────

/** Take one from each list in turn until all are empty. */
function roundRobin<T>(lists: T[][]): T[] {
  const out: T[] = [];
  for (let i = 0; lists.some((l) => i < l.length); i++) {
    for (const l of lists) if (i < l.length) out.push(l[i]);
  }
  return out;
}

function groupBy<T>(xs: T[], key: (x: T) => string): T[][] {
  const groups = new Map<string, T[]>();
  for (const x of xs) {
    const k = key(x);
    const g = groups.get(k);
    if (g) g.push(x);
    else groups.set(k, [x]);
  }
  return [...groups.values()];
}

/**
 * True when two items practise look-alike concepts: different concepts that either lists as
 * `related`, or an item that names the other's concept in `contrasts`.
 */
export function lookAlike(ix: ContentIndex, a: Item, b: Item): boolean {
  if (a.concept === b.concept) return false;
  const lists = (x: Item, y: Item) =>
    (ix.conceptById[x.concept]?.related ?? []).includes(y.concept) || (x.contrasts ?? []).includes(y.concept);
  return lists(a, b) || lists(b, a);
}

/**
 * Order items so strands alternate and no concept repeats back to back when that is avoidable.
 * One exception to the strand rule: when an item has a look-alike waiting (see lookAlike), the
 * look-alike comes straight after it, so the two ideas are told apart side by side. Pairs do not
 * chain: after a pair, ordinary interleaving resumes. Only the order changes, never the items.
 * Earlier items in `ids` are preferred when everything else is equal.
 */
export function arrange(ix: ContentIndex, ids: string[]): string[] {
  const left = ids
    .filter((id, i) => ix.itemById[id] && ids.indexOf(id) === i)
    .map((id) => {
      const item = ix.itemById[id];
      return { id, item, concept: item.concept, strand: ix.conceptById[item.concept]?.strand ?? '' };
    });
  const out: string[] = [];
  let lastConcept = '';
  let lastStrand = '';
  /** The item just placed, when it may still take a look-alike partner (it did not arrive as one). */
  let pairFrom: Item | null = null;
  while (left.length > 0) {
    const perConcept = new Map<string, number>();
    const perStrand = new Map<string, number>();
    for (const x of left) {
      perConcept.set(x.concept, (perConcept.get(x.concept) ?? 0) + 1);
      perStrand.set(x.strand, (perStrand.get(x.strand) ?? 0) + 1);
    }
    // A concept holding more than half of what is left has to go now, or two of its items will end up adjacent.
    let mustTake = '';
    for (const [concept, n] of perConcept) {
      if (n * 2 > left.length && concept !== lastConcept) mustTake = concept;
    }
    let best = -1;
    let bestScore = -1;
    for (let i = 0; i < left.length; i++) {
      const x = left[i];
      if (mustTake && x.concept !== mustTake) continue;
      const partner = pairFrom !== null && lookAlike(ix, pairFrom, x.item);
      const score =
        (x.concept !== lastConcept ? 10_000 : 0) +
        (partner ? 5_000 : 0) +
        (x.strand !== lastStrand ? 1_000 : 0) +
        Math.min(999, perStrand.get(x.strand) ?? 0);
      if (score > bestScore) {
        best = i;
        bestScore = score;
      }
    }
    const [taken] = left.splice(best, 1);
    pairFrom = pairFrom !== null && lookAlike(ix, pairFrom, taken.item) ? null : taken.item;
    out.push(taken.id);
    lastConcept = taken.concept;
    lastStrand = taken.strand;
  }
  return out;
}

/** From a pool: what is due first, spread across concepts, at most n. */
function choose(s: UserState, today: number, pool: Item[], n: number, seed: string): string[] {
  const mixed = shuffled(pool, seed);
  const due = mixed.filter((it) => isDue(s.cards[it.id], today));
  const rest = mixed.filter((it) => !isDue(s.cards[it.id], today));
  const spread = roundRobin(groupBy([...due, ...rest], (it) => it.concept));
  return spread.slice(0, Math.max(0, Math.floor(n))).map((it) => it.id);
}

function ready(): { ix: ContentIndex; s: UserState; today: number; seed: string } | null {
  const ix = content.peek();
  if (!ix) return null;
  const s = state.peek();
  const now = new Date(env.now());
  const today = dayNumber(now);
  // The same drill looks the same after a reload, and different once more answers are in.
  const answered = Object.values(s.days).reduce((sum, d) => sum + d.n, 0);
  return { ix, s, today, seed: `${today}:${answered}` };
}

function begin(ix: ContentIndex, kind: SessionKind, label: string, ids: string[]): Session | null {
  const queue = arrange(ix, ids);
  if (queue.length === 0) return null;
  const next: Session = { kind, label, queue, done: [], total: queue.length, startedAt: env.now() };
  session.value = next;
  return next;
}

const itemsOf = (ix: ContentIndex, conceptIds: string[]): Item[] =>
  conceptIds.flatMap((id) => ix.itemsByConcept[id] ?? []);

// ─────────────── starting ───────────────

/** Due cards, interleaved across strands, no two items from one concept in a row, sized to the minutes target. */
export function startDaily(): Session | null {
  const r = ready();
  if (!r) return null;
  const due = dueItems(r.ix, r.s, r.today);
  const size = Math.min(due.length, Math.max(1, r.s.prefs.minutes * 2));
  return begin(r.ix, 'daily', 'Today’s review', due.slice(0, size));
}

/** Items from learned concepts in a strand; falls back to all its concepts if none are learned. */
export function startStrand(strand: StrandId, n: number = DEFAULT_DRILL): Session | null {
  const r = ready();
  if (!r) return null;
  const all = r.ix.conceptsByStrand[strand] ?? [];
  const learned = all.filter((c) => r.s.concepts[c.id]?.learned);
  const pool = itemsOf(r.ix, (learned.length ? learned : all).map((c) => c.id));
  const label = r.ix.strandById[strand]?.title ?? 'Strand drill';
  return begin(r.ix, 'strand', label, choose(r.s, r.today, pool, n, `${r.seed}:${strand}`));
}

export function startConcept(conceptId: string): Session | null {
  const r = ready();
  const concept = r?.ix.conceptById[conceptId];
  if (!r || !concept) return null;
  const pool = r.ix.itemsByConcept[conceptId] ?? [];
  return begin(r.ix, 'concept', concept.title, shuffled(pool, `${r.seed}:${conceptId}`).map((it) => it.id));
}

export function startWeak(n: number = DEFAULT_DRILL): Session | null {
  const r = ready();
  if (!r) return null;
  const concepts = weakSpots(r.ix, r.s, r.today, 6);
  if (concepts.length === 0) return null;
  // Within each weak concept, the shakiest cards first.
  const lists = concepts.map((c) =>
    [...(r.ix.itemsByConcept[c.id] ?? [])].sort((a, b) => {
      const ca = r.s.cards[a.id];
      const cb = r.s.cards[b.id];
      if (!ca || !cb) return ca ? -1 : cb ? 1 : 0;
      return cb.lapses - ca.lapses || ca.stability - cb.stability;
    }),
  );
  const ids = roundRobin(lists).slice(0, Math.max(0, Math.floor(n))).map((it) => it.id);
  return begin(r.ix, 'weak', 'Weak spots', ids);
}

/** A sample across every strand, regardless of due dates: from what has been learned once there is enough of it. */
export function startMixed(n: number = DEFAULT_DRILL): Session | null {
  const r = ready();
  if (!r) return null;
  const size = Math.max(0, Math.floor(n));
  const learned = r.ix.concepts.filter((c) => r.s.concepts[c.id]?.learned);
  const enough = itemsOf(r.ix, learned.map((c) => c.id)).length >= size;
  const from = enough ? learned : r.ix.concepts;
  const perStrand = STRAND_IDS.map((strand) => {
    const pool = itemsOf(r.ix, from.filter((c) => c.strand === strand).map((c) => c.id));
    return roundRobin(groupBy(shuffled(pool, `${r.seed}:mixed:${strand}`), (it) => it.concept));
  });
  return begin(r.ix, 'mixed', 'Mixed quiz', roundRobin(perStrand).slice(0, size).map((it) => it.id));
}

export function startPathway(pathwayId: string, n: number = DEFAULT_DRILL): Session | null {
  const r = ready();
  const pathway = r?.ix.pathwayById[pathwayId];
  if (!r || !pathway) return null;
  const pool = itemsOf(r.ix, pathway.concepts);
  return begin(r.ix, 'pathway', pathway.title, choose(r.s, r.today, pool, n, `${r.seed}:${pathwayId}`));
}

/** Start from a drill route id: a strand id, a concept id, 'weak', 'mixed' or 'path-<id>'. */
export function startFromRoute(id: string): Session | null {
  if (typeof id !== 'string' || !id) return null;
  if (id === 'weak') return startWeak();
  if (id === 'mixed') return startMixed();
  const ix = content.peek();
  if (!ix) return null;
  if ((STRAND_IDS as readonly string[]).includes(id)) return startStrand(id as StrandId);
  if (ix.conceptById[id]) return startConcept(id);
  if (id.startsWith('path-')) return startPathway(id.slice('path-'.length));
  return null;
}

// ─────────────── answering ───────────────

/** Where a missed item goes back in: 3 to 5 places on, and not beside another item from its concept if that can be helped. */
function requeueAt(ix: ContentIndex | null, queue: string[], item: string, salt: number): number {
  const first = 3 + (hashString(`${item}:${salt}`) % 3);
  if (first >= queue.length) return queue.length;
  const concept = ix?.itemById[item]?.concept;
  const clash = (i: number) =>
    concept !== undefined &&
    [queue[i - 1], queue[i]].some((id) => id !== undefined && ix?.itemById[id]?.concept === concept);
  for (let i = first; i <= Math.min(queue.length, 5); i++) if (!clash(i)) return i;
  return first;
}

/** Record the answer to the current item, reschedule its card, log the day, advance. */
export function answer(result: Omit<SessionResult, 'item' | 'grade'> & { grade?: Grade }): void {
  const s = session.peek();
  if (!s || s.queue.length === 0) return;
  const item = s.queue[0];
  const grade = result.grade && GRADES.includes(result.grade) ? result.grade : gradeFor(result.correct, result.sure);
  const secs = Number.isFinite(result.secs) && result.secs > 0 ? result.secs : 0;
  // Review cards belong to concepts the learner has learned (or already has cards for).
  // A quiz that previews unlearned concepts is logged but does not fill the review queue.
  // A question that contrasts two concepts needs both learned.
  const it = content.peek()?.itemById[item];
  const ix = content.peek();
  const st = state.peek();
  const concepts = it ? [it.concept, ...(it.contrasts ?? []).filter((id) => ix?.conceptById[id])] : [];
  const schedule = !it || concepts.every((id) => Boolean(st.concepts[id]?.learned)) || Boolean(st.cards[item]);
  recordAnswer(item, { grade, correct: result.correct, sure: result.sure, secs }, { schedule });

  const entry: SessionResult = { item, correct: result.correct, grade, secs };
  if (result.sure !== undefined) entry.sure = result.sure;
  const queue = s.queue.slice(1);
  let total = s.total;
  const firstTry = !s.done.some((d) => d.item === item);
  if (grade === 'again' && firstTry) {
    queue.splice(requeueAt(content.peek(), queue, item, s.startedAt), 0, item);
    total += 1;
  }
  session.value = { ...s, queue, done: [...s.done, entry], total };
}

/** Leave the current item for later in this session without marking it. */
export function skip(): void {
  const s = session.peek();
  if (!s || s.queue.length < 2) return;
  session.value = { ...s, queue: [...s.queue.slice(1), s.queue[0]] };
}

/**
 * Take the current item out of this session without recording an answer: for an item the player
 * could not show. It does not come back, and the session's total shrinks by one.
 */
export function drop(): void {
  const s = session.peek();
  if (!s || s.queue.length === 0) return;
  const item = s.queue[0];
  const queue = s.queue.slice(1).filter((id) => id !== item);
  session.value = { ...s, queue, total: Math.max(s.done.length, s.total - (s.queue.length - queue.length)) };
}

/** Take out every queued item that is not in the content (gone since the session started, or left out at load). */
export function pruneMissing(): void {
  const s = session.peek();
  const ix = content.peek();
  if (!s || !ix) return;
  const queue = s.queue.filter((id) => Boolean(ix.itemById[id]));
  if (queue.length === s.queue.length) return;
  session.value = { ...s, queue, total: Math.max(s.done.length, s.total - (s.queue.length - queue.length)) };
}

export function end(): void {
  session.value = null;
}

export function current(): Item | null {
  const s = session.value;
  const ix = content.value;
  if (!s || !ix || s.queue.length === 0) return null;
  return ix.itemById[s.queue[0]] ?? null;
}

// ─────────────── surviving a reload ───────────────

let restored = false;

function readStored(ix: ContentIndex): Session | null {
  const raw = env.storage.getItem(SESSION_KEY);
  if (!raw) return null;
  let x: unknown;
  try {
    x = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(x) || !KINDS.includes(x.kind as SessionKind) || typeof x.label !== 'string') return null;
  if (!Array.isArray(x.queue) || !Array.isArray(x.done) || x.queue.length === 0) return null;
  if (typeof x.startedAt !== 'number' || !(env.now() - x.startedAt < STALE_MS)) return null;
  // Content can change between visits, and a malformed item is left out at load. Items that are
  // gone are skipped; a session with nothing left to ask is not resumed.
  const known = (id: unknown): id is string => typeof id === 'string' && Boolean(ix.itemById[id]);
  const queue = x.queue.filter(known);
  if (queue.length === 0) return null;
  const done: SessionResult[] = [];
  for (const d of x.done) {
    if (!isRecord(d) || !GRADES.includes(d.grade as Grade)) return null;
    if (!known(d.item)) continue;
    const correct = d.correct === 'partial' ? 'partial' : d.correct === true;
    const entry: SessionResult = { item: d.item, correct, grade: d.grade as Grade, secs: typeof d.secs === 'number' ? d.secs : 0 };
    if (typeof d.sure === 'boolean') entry.sure = d.sure;
    done.push(entry);
  }
  return {
    kind: x.kind as SessionKind,
    label: x.label,
    queue,
    done,
    total: done.length + queue.length,
    startedAt: x.startedAt,
  };
}

/** Pick up a mirrored session, if there is a usable one. Runs by itself once content has loaded. */
export function restoreSession(): Session | null {
  const ix = content.peek();
  if (!ix) return null;
  restored = true;
  const live = session.peek();
  if (live) return live;
  const stored = readStored(ix);
  if (stored) session.value = stored;
  else env.storage.removeItem(SESSION_KEY);
  return stored;
}

// Mirror every change. Before the restore has run, an empty session must not erase the stored one.
effect(() => {
  const s = session.value;
  if (!s && !restored) return;
  if (!s) {
    env.storage.removeItem(SESSION_KEY);
    return;
  }
  try {
    env.storage.setItem(SESSION_KEY, JSON.stringify(s));
  } catch {
    /* a session that cannot be mirrored still works in memory */
  }
});

effect(() => {
  if (content.value && !restored) restoreSession();
});

// "Reset everything" also ends the session in progress.
effect(() => {
  const resetAt = (state.value as UserStateX).resetAt ?? 0;
  const s = session.peek();
  if (s && resetAt > s.startedAt) session.value = null;
});

/** For tests: swap the clock and storage, and forget any session. */
export const sessionTestHooks = {
  reset(opts: { now?: () => number; storage?: StorageLike } = {}): void {
    restored = false;
    session.value = null;
    env.now = opts.now ?? (() => Date.now());
    env.storage = opts.storage ?? safeStorage('sessionStorage');
  },
};

({
  session, startDaily, startStrand, startConcept, startWeak, startMixed, startPathway, startFromRoute,
  answer, skip, end, current,
}) satisfies SessionModule;
