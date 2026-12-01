import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_KEY } from '../src/lib/brand';
import { indexContent, setContent } from '../src/lib/content';
import { dueItems } from '../src/lib/plan';
import { dayNumber, isoDay } from '../src/lib/dates';
import * as sess from '../src/lib/session';
import * as store from '../src/lib/store';
import type { Content, Item, UserState } from '../src/lib/types';
import { memoryStorage } from '../src/lib/util';
import { DAY_MS, NOW, card, fixtureBundle, fixtureIndex, stateWith, withCards } from './helpers/fixture';

const ix = fixtureIndex();
const T = dayNumber(NOW);
let clock = NOW.getTime();
let tab = memoryStorage();

function load(s: UserState) {
  store.importState(JSON.stringify(s));
}
const conceptOf = (id: string) => ix.itemById[id].concept;
const strandOf = (id: string) => ix.conceptById[conceptOf(id)].strand;
const adjacent = (ids: string[], key: (id: string) => string) => ids.filter((id, i) => i > 0 && key(id) === key(ids[i - 1])).length;
/** Neighbours from one strand that are not a look-alike pair placed together on purpose. */
const unpairedStrandRepeats = (ids: string[], index = ix) =>
  ids.filter((id, i) => i > 0 && strandOf(id) === strandOf(ids[i - 1]) && !sess.lookAlike(index, index.itemById[id], index.itemById[ids[i - 1]])).length;
/** Three in a row from one strand: pairs must not chain. */
const strandRuns = (ids: string[]) => ids.filter((id, i) => i > 1 && strandOf(id) === strandOf(ids[i - 1]) && strandOf(id) === strandOf(ids[i - 2])).length;
const allDue = () => withCards(ix, stateWith(ix.concepts.map((c) => c.id)), ix.concepts.map((c) => c.id), { due: T - 2, last: T - 5 });

beforeEach(() => {
  vi.useFakeTimers();
  clock = NOW.getTime();
  tab = memoryStorage();
  store.storeTestHooks.reset({ now: () => clock, storage: memoryStorage() });
  setContent(fixtureBundle());
  sess.sessionTestHooks.reset({ now: () => clock, storage: tab });
  sess.restoreSession();
});
afterEach(() => {
  sess.sessionTestHooks.reset();
  store.storeTestHooks.reset();
  setContent(null);
  vi.useRealTimers();
});

describe('arrange', () => {
  it('alternates strands and never repeats a concept back to back when the mix allows it', () => {
    const ids = ix.concepts.flatMap((c) => ix.itemsByConcept[c.id].slice(0, 2).map((i) => i.id));
    const out = sess.arrange(ix, ids);
    expect([...out].sort()).toEqual([...ids].sort());
    expect(adjacent(out, conceptOf)).toBe(0);
    // A strand repeats only where two look-alike concepts are paired on purpose, and never three in a row.
    expect(unpairedStrandRepeats(out)).toBe(0);
    expect(strandRuns(out)).toBe(0);
  });

  it('separates a concept that makes up half the queue', () => {
    const a = ix.itemsByConcept.validity.slice(0, 3).map((i) => i.id);
    const out = sess.arrange(ix, [...a, 'washback--1', 'reliability--1']);
    expect(out).toHaveLength(5);
    expect(adjacent(out, conceptOf)).toBe(0);
    const tight = sess.arrange(ix, ['validity--1', 'validity--2', 'validity--3', 'washback--1', 'washback--2']);
    expect(adjacent(tight, conceptOf)).toBe(0);
  });

  it('still returns everything when repeats cannot be avoided', () => {
    const one = ix.itemsByConcept.validity.map((i) => i.id);
    expect([...sess.arrange(ix, one)].sort()).toEqual([...one].sort());
    const lopsided = sess.arrange(ix, [...one, 'washback--1']);
    expect(lopsided).toHaveLength(one.length + 1);
    expect(adjacent(lopsided, conceptOf)).toBe(one.length - 2);
  });

  it('drops unknown and repeated ids', () => {
    expect(sess.arrange(ix, ['validity--1', 'nope--1', 'validity--1'])).toEqual(['validity--1']);
    expect(sess.arrange(ix, [])).toEqual([]);
  });
});

describe('arrange: look-alike concepts', () => {
  // validity and reliability are related to each other; the other three concepts are related to neither, nor to each other.
  const ids = [
    'validity--1', 'input-hypothesis--1', 'hawaii-creole--1', 'task-based-language-teaching--1',
    'input-hypothesis--2', 'hawaii-creole--2', 'task-based-language-teaching--2', 'reliability--1',
  ];
  const gap = (q: string[], a: string, b: string) => Math.abs(q.indexOf(a) - q.indexOf(b));
  const bundle = (over: (b: Content) => Content) => indexContent(over(fixtureBundle()));
  const noRelations = (b: Content): Content => ({ ...b, concepts: b.concepts.map((c) => ({ ...c, related: [] })) });

  it('places items from two related concepts back to back', () => {
    expect(sess.lookAlike(ix, ix.itemById['validity--1'], ix.itemById['reliability--1'])).toBe(true);
    const out = sess.arrange(ix, ids);
    expect(gap(out, 'validity--1', 'reliability--1')).toBe(1);
    expect(adjacent(out, conceptOf)).toBe(0);
  });

  it('is what brings them together: without the relation they sit apart', () => {
    const plain = bundle(noRelations);
    expect(sess.lookAlike(plain, plain.itemById['validity--1'], plain.itemById['reliability--1'])).toBe(false);
    expect(gap(sess.arrange(plain, ids), 'validity--1', 'reliability--1')).toBeGreaterThan(2);
  });

  it('changes only the order: the same items, the same length, the same result every time', () => {
    const all = ix.items.map((i) => i.id);
    const out = sess.arrange(ix, all);
    expect(out).toHaveLength(all.length);
    expect([...out].sort()).toEqual([...all].sort());
    expect(sess.arrange(ix, all)).toEqual(out);
    expect(adjacent(out, conceptOf)).toBe(0);
    expect(strandRuns(out)).toBe(0);
  });

  it('pairs a contrast item with the concept it names, even with no relation between the concepts', () => {
    const contrast: Item = {
      id: 'input-hypothesis--9', concept: 'input-hypothesis', type: 'mcq', difficulty: 2, scenario: true,
      prompt: 'Which concept is this?', choices: ['a', 'b', 'c', 'd'], answer: 0, why: 'Because.', contrasts: ['hawaii-creole'],
    };
    const withContrast = bundle((b) => ({ ...noRelations(b), items: [...b.items, contrast] }));
    const q = ['input-hypothesis--9', 'validity--1', 'task-based-language-teaching--1', 'validity--2', 'task-based-language-teaching--2', 'hawaii-creole--1'];
    const out = sess.arrange(withContrast, q);
    expect(gap(out, 'input-hypothesis--9', 'hawaii-creole--1')).toBe(1);
    expect([...out].sort()).toEqual([...q].sort());
    // Without the contrast the same queue keeps them apart.
    const plain = bundle((b) => ({ ...noRelations(b), items: [...b.items, { ...contrast, contrasts: undefined }] }));
    expect(gap(sess.arrange(plain, q), 'input-hypothesis--9', 'hawaii-creole--1')).toBeGreaterThan(2);
  });
});

describe('contrast items wait for both concepts', () => {
  const contrast: Item = {
    id: 'validity--9', concept: 'validity', type: 'mcq', difficulty: 3, scenario: true,
    prompt: 'Which concept is this?', choices: ['Validity', 'Reliability', 'Washback', 'Practicality'], answer: 0, why: 'Because.', contrasts: ['reliability'],
  };
  const cix = indexContent({ ...fixtureBundle(), items: [...fixtureBundle().items, contrast] });

  it('joins the review queue only once every concept it names was learned on an earlier day', () => {
    expect(dueItems(cix, stateWith(['validity']), T)).not.toContain('validity--9');
    expect(dueItems(cix, stateWith(['validity']), T)).toContain('validity--1');
    const today = stateWith(['validity']);
    today.concepts.reliability = { seen: NOW.getTime(), learned: NOW.getTime(), at: NOW.getTime() };
    expect(dueItems(cix, today, T)).not.toContain('validity--9');
    expect(dueItems(cix, stateWith(['validity', 'reliability']), T)).toContain('validity--9');
  });

  it('leaves the due set of every other item as it was', () => {
    const s = stateWith(['validity', 'reliability']);
    expect(dueItems(cix, s, T).filter((id) => id !== 'validity--9')).toEqual(dueItems(ix, s, T));
  });
});

describe('the daily session', () => {
  it('is null when nothing is due', () => {
    expect(sess.startDaily()).toBeNull();
    load(withCards(ix, stateWith(['validity']), ['validity'], { due: T + 3, last: T }));
    expect(sess.startDaily()).toBeNull();
    expect(sess.session.value).toBeNull();
    expect(sess.current()).toBeNull();
  });

  it('is sized to the minutes target: two items a minute, or everything due if that is less', () => {
    load(allDue());
    expect(sess.startDaily()!.queue).toHaveLength(20);
    store.setPrefs({ minutes: 5 });
    expect(sess.startDaily()!.queue).toHaveLength(10);
    store.setPrefs({ minutes: 20 });
    const big = sess.startDaily()!;
    expect(big.queue).toHaveLength(40);
    expect(big).toMatchObject({ kind: 'daily', total: 40, done: [], startedAt: clock });
    store.storeTestHooks.reset({ now: () => clock, storage: memoryStorage() });
    load(withCards(ix, stateWith(['validity']), ['validity'], { due: T, last: T - 3 }));
    expect(sess.startDaily()!.queue).toHaveLength(4);
  });

  it('takes the most overdue items first', () => {
    let s = withCards(ix, stateWith(), ix.concepts.map((c) => c.id), { due: T - 1, last: T - 4 });
    s = { ...s, prefs: { ...s.prefs, minutes: 5 }, cards: { ...s.cards, 'washback--2': card({ due: T - 60, last: T - 70 }), 'validity--3': card({ due: T - 50, last: T - 70 }) } };
    load(s);
    const q = sess.startDaily()!.queue;
    expect(q).toHaveLength(10);
    expect(q).toContain('washback--2');
    expect(q).toContain('validity--3');
  });

  it('interleaves: no two items from one concept in a row', () => {
    load(allDue());
    store.setPrefs({ minutes: 20 });
    const q = sess.startDaily()!.queue;
    expect(new Set(q).size).toBe(q.length);
    expect(adjacent(q, conceptOf)).toBe(0);
    expect(new Set(q.map(strandOf)).size).toBe(4);
    expect(unpairedStrandRepeats(q)).toBeLessThan(q.length / 4);
  });

  it('asks exactly the due items it took, in a new order only', () => {
    const s = allDue();
    load(s);
    store.setPrefs({ minutes: 20 });
    const st = store.state.peek();
    const due = dueItems(ix, st, T);
    const size = Math.min(due.length, Math.max(1, st.prefs.minutes * 2));
    const q = sess.startDaily()!.queue;
    expect(q).toHaveLength(size);
    expect([...q].sort()).toEqual(due.slice(0, size).sort());
  });
});

describe('answering', () => {
  beforeEach(() => {
    load(allDue());
  });

  it('records the answer in the store and moves on', () => {
    const s = sess.startDaily()!;
    const first = s.queue[0];
    expect(sess.current()!.id).toBe(first);
    sess.answer({ correct: true, sure: true, secs: 7 });
    const after = sess.session.value!;
    expect(after.queue).toEqual(s.queue.slice(1));
    expect(after.done).toEqual([{ item: first, correct: true, grade: 'good', sure: true, secs: 7 }]);
    expect(after.total).toBe(20);
    expect(store.state.value.cards[first]).toMatchObject({ reps: 2, last: T });
    expect(store.state.value.cards[first].due).toBeGreaterThan(T);
    expect(store.state.value.days[isoDay(NOW)]).toMatchObject({ n: 1, ok: 1, secs: 7, cal: [1, 0, 0, 0] });
    expect(sess.current()!.id).toBe(s.queue[1]);
  });

  it('grades from the marking unless a grade is given', () => {
    sess.startDaily();
    sess.answer({ correct: true, sure: false, secs: 1 });
    sess.answer({ correct: 'partial', secs: 1 });
    sess.answer({ correct: true, secs: 1, grade: 'easy' });
    expect(sess.session.value!.done.map((d) => d.grade)).toEqual(['hard', 'hard', 'easy']);
    expect('sure' in sess.session.value!.done[1]).toBe(false);
  });

  it('brings a missed item back once, three to five places later', () => {
    const s = sess.startDaily()!;
    const missed = s.queue[0];
    sess.answer({ correct: false, secs: 3 });
    let now = sess.session.value!;
    const at = now.queue.indexOf(missed);
    expect(at).toBeGreaterThanOrEqual(3);
    expect(at).toBeLessThanOrEqual(5);
    expect(now.queue.filter((id) => id === missed)).toHaveLength(1);
    expect(now.total).toBe(21);
    expect(now.done.length + now.queue.length).toBe(now.total);
    expect(conceptOf(now.queue[at - 1])).not.toBe(conceptOf(missed));
    for (let i = 0; i < at; i++) sess.answer({ correct: true, secs: 1 });
    expect(sess.current()!.id).toBe(missed);
    // missed again: it is not queued a second time
    sess.answer({ correct: false, secs: 3 });
    now = sess.session.value!;
    expect(now.queue).not.toContain(missed);
    expect(now.total).toBe(21);
    expect(store.state.value.cards[missed]).toMatchObject({ due: T });
  });

  it('puts a missed item at the end when the queue is short', () => {
    store.storeTestHooks.reset({ now: () => clock, storage: memoryStorage() });
    const s = sess.startConcept('validity')!;
    expect(s.queue).toHaveLength(4);
    sess.answer({ correct: true, secs: 1 });
    sess.answer({ correct: true, secs: 1 });
    const missed = sess.current()!.id;
    sess.answer({ correct: false, secs: 1 });
    expect(sess.session.value!.queue[sess.session.value!.queue.length - 1]).toBe(missed);
    sess.answer({ correct: true, secs: 1 });
    expect(sess.current()!.id).toBe(missed);
    sess.answer({ correct: true, secs: 1 });
    expect(sess.session.value!.queue).toEqual([]);
    expect(sess.session.value!.done).toHaveLength(5);
    expect(sess.current()).toBeNull();
    sess.answer({ correct: true, secs: 1 });
    expect(sess.session.value!.done).toHaveLength(5);
  });

  it('skips without marking', () => {
    const s = sess.startDaily()!;
    const before = store.state.value;
    sess.skip();
    const after = sess.session.value!;
    expect(after.queue[0]).toBe(s.queue[1]);
    expect(after.queue[after.queue.length - 1]).toBe(s.queue[0]);
    expect(after.done).toEqual([]);
    expect(after.total).toBe(20);
    expect(store.state.value).toBe(before);
  });

  it('ends', () => {
    sess.startDaily();
    sess.end();
    expect(sess.session.value).toBeNull();
    expect(tab.getItem(SESSION_KEY)).toBeNull();
    sess.answer({ correct: true, secs: 1 });
    sess.skip();
    expect(sess.session.value).toBeNull();
  });
});

describe('drills', () => {
  it('drills a strand from learned concepts, or from the whole strand when none are learned', () => {
    const all = sess.startStrand('assessment')!;
    expect(all.kind).toBe('strand');
    expect(all.label).toBe(ix.strandById.assessment.title);
    expect(all.queue).toHaveLength(10);
    expect(new Set(all.queue.map(strandOf))).toEqual(new Set(['assessment']));
    expect(new Set(all.queue.map(conceptOf)).size).toBe(4);
    load(stateWith(['validity', 'washback']));
    const learned = sess.startStrand('assessment', 6)!;
    expect(learned.queue).toHaveLength(6);
    expect(new Set(learned.queue.map(conceptOf))).toEqual(new Set(['validity', 'washback']));
    expect(adjacent(learned.queue, conceptOf)).toBe(0);
    expect(sess.startStrand('learner')).toBeNull();
  });

  it('drills one concept with all of its items', () => {
    const s = sess.startConcept('validity')!;
    expect(s).toMatchObject({ kind: 'concept', label: 'Validity', total: 4 });
    expect([...s.queue].sort()).toEqual(ix.itemsByConcept.validity.map((i) => i.id).sort());
    expect(sess.startConcept('nope')).toBeNull();
  });

  it('drills weak spots only when there are some', () => {
    expect(sess.startWeak()).toBeNull();
    load(withCards(ix, stateWith(['washback', 'validity']), ['washback'], { stability: 0.5, reps: 5, lapses: 3, due: T + 2, last: T }));
    const s = sess.startWeak()!;
    expect(s.kind).toBe('weak');
    expect(new Set(s.queue.map(conceptOf))).toEqual(new Set(['washback']));
  });

  it('mixes every strand, from learned concepts once there are enough', () => {
    const cold = sess.startMixed(12)!;
    expect(cold.kind).toBe('mixed');
    expect(cold.queue).toHaveLength(12);
    expect(new Set(cold.queue.map(strandOf)).size).toBe(4);
    expect(adjacent(cold.queue, conceptOf)).toBe(0);
    load(stateWith(['validity', 'washback', 'hawaii-creole']));
    const warm = sess.startMixed(8)!;
    expect(new Set(warm.queue.map(conceptOf))).toEqual(new Set(['validity', 'washback', 'hawaii-creole']));
  });

  it('drills a pathway from its concepts', () => {
    const p = ix.pathways[0];
    const s = sess.startPathway(p.id, 6)!;
    expect(s).toMatchObject({ kind: 'pathway', label: p.title });
    for (const id of s.queue) expect(p.concepts).toContain(conceptOf(id));
    expect(sess.startPathway('nope')).toBeNull();
  });

  it('starts from a drill route id', () => {
    expect(sess.startFromRoute('mixed')!.kind).toBe('mixed');
    expect(sess.startFromRoute('weak')).toBeNull();
    expect(sess.startFromRoute('society')!.kind).toBe('strand');
    expect(sess.startFromRoute('validity')!.kind).toBe('concept');
    expect(sess.startFromRoute(`path-${ix.pathways[1].id}`)).toMatchObject({ kind: 'pathway', label: ix.pathways[1].title });
    for (const bad of ['', 'nope', 'path-nope', 'path-', '__proto__', 'learner']) expect(sess.startFromRoute(bad), bad).toBeNull();
  });

  it('gives the same drill again after a reload, and a different one after more answers', () => {
    const a = sess.startMixed(10)!.queue;
    expect(sess.startMixed(10)!.queue).toEqual(a);
    sess.answer({ correct: true, secs: 1 });
    expect(sess.startMixed(10)!.queue).not.toEqual(a);
  });

  it('does nothing before content has loaded', () => {
    setContent(null);
    expect(sess.startDaily()).toBeNull();
    expect(sess.startMixed()).toBeNull();
    expect(sess.startFromRoute('validity')).toBeNull();
    expect(sess.current()).toBeNull();
  });
});

describe('resuming after a reload', () => {
  const reload = () => {
    sess.sessionTestHooks.reset({ now: () => clock, storage: tab });
    return sess.restoreSession();
  };

  it('mirrors the session and picks it up where it stopped', () => {
    load(allDue());
    sess.startDaily();
    sess.answer({ correct: true, sure: true, secs: 2 });
    sess.answer({ correct: false, secs: 2 });
    const before = sess.session.value!;
    expect(JSON.parse(tab.getItem(SESSION_KEY)!).queue).toEqual(before.queue);
    expect(reload()).toEqual(before);
    expect(sess.session.value).toEqual(before);
    expect(sess.current()!.id).toBe(before.queue[0]);
  });

  it('does not resume a finished or ended session', () => {
    sess.startConcept('validity');
    for (let i = 0; i < 4; i++) sess.answer({ correct: true, secs: 1 });
    expect(sess.session.value!.queue).toEqual([]);
    expect(reload()).toBeNull();
    sess.startConcept('validity');
    sess.end();
    expect(reload()).toBeNull();
  });

  it('skips mirrored items that no longer exist, and drops a session with none left', () => {
    sess.startConcept('validity');
    const stored = JSON.parse(tab.getItem(SESSION_KEY)!);
    tab.setItem(SESSION_KEY, JSON.stringify({ ...stored, queue: [...stored.queue, 'removed-concept--1'] }));
    const back = reload()!;
    expect(back.queue).toEqual(stored.queue);
    expect(back.total).toBe(stored.queue.length);
    tab.setItem(SESSION_KEY, JSON.stringify({ ...stored, queue: ['removed-concept--1'] }));
    expect(reload()).toBeNull();
    expect(tab.getItem(SESSION_KEY)).toBeNull();
  });

  it('drop() takes the current item out without recording it', () => {
    sess.startConcept('validity');
    const before = sess.session.value!;
    const answered = Object.keys(store.state.value.cards).length;
    sess.drop();
    const after = sess.session.value!;
    expect(after.queue).toEqual(before.queue.slice(1));
    expect(after.total).toBe(before.total - 1);
    expect(after.done).toEqual([]);
    expect(Object.keys(store.state.value.cards).length).toBe(answered);
  });

  it('drops a mirrored session that is stale or unreadable', () => {
    sess.startConcept('validity');
    clock += 2 * DAY_MS;
    expect(reload()).toBeNull();
    for (const junk of ['{', 'null', '[]', '{"kind":"daily"}', '{"kind":"x","label":"l","queue":["validity--1"],"done":[],"startedAt":1}']) {
      tab.setItem(SESSION_KEY, junk);
      expect(reload(), junk).toBeNull();
      expect(tab.getItem(SESSION_KEY)).toBeNull();
    }
  });

  it('ends the session when everything is reset', () => {
    sess.startConcept('validity');
    clock += 1000;
    store.resetAll();
    expect(sess.session.value).toBeNull();
  });
});
