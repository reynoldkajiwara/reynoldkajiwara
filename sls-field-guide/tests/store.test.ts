import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY } from '../src/lib/brand';
import { dayNumber, isoDay } from '../src/lib/dates';
import * as store from '../src/lib/store';
import type { CloudLike, UserStateX } from '../src/lib/store';
import type { FieldNote, UserState } from '../src/lib/types';
import { memoryStorage, safeStorage } from '../src/lib/util';
import { NOW, card } from './helpers/fixture';

const { mergeStates, defaultState } = store;
const T0 = NOW.getTime();
let clock = T0;
let storage = memoryStorage();

function fresh(initial?: Record<string, string>) {
  clock = T0;
  storage = memoryStorage(initial);
  store.storeTestHooks.reset({ now: () => clock, storage });
}

const note = (id: string, at: number, title = id): FieldNote => ({ id, date: '2026-11-20', title, body: 'b', concepts: [], at });
const make = (over: Partial<UserStateX>): UserState => ({ ...defaultState(), ...over });

beforeEach(() => {
  vi.useFakeTimers();
  fresh();
});
afterEach(() => {
  store.storeTestHooks.reset();
  vi.useRealTimers();
});

describe('defaultState', () => {
  it('has the documented preferences and nothing else', () => {
    expect(defaultState()).toEqual({
      v: 1,
      prefs: { welcomed: false, goals: [], focus: [], minutes: 10, newPerDay: 3, theme: 'system', confidenceChecks: true, calm: false, at: 0 },
      cards: {}, concepts: {}, days: {}, notes: [], stances: {}, answers: {},
    });
    expect(defaultState()).not.toBe(defaultState());
  });
});

describe('mergeStates', () => {
  it('keeps the newer record, whichever side it is on', () => {
    const a = make({
      cards: { x: card({ stability: 5, at: 200 }), y: card({ stability: 1, at: 100 }) },
      concepts: { c: { note: 'older', at: 100 } },
      stances: { d: { text: 'new stance', at: 300 } },
      answers: { q: { text: 'old answer', at: 100 } },
      prefs: { ...defaultState().prefs, minutes: 20, at: 500 },
    });
    const b = make({
      cards: { x: card({ stability: 9, at: 100 }), y: card({ stability: 8, at: 300 }) },
      concepts: { c: { note: 'newer', at: 200 } },
      stances: { d: { text: 'old stance', at: 100 } },
      answers: { q: { text: 'new answer', at: 400 } },
      prefs: { ...defaultState().prefs, minutes: 5, at: 400 },
    });
    for (const m of [mergeStates(a, b), mergeStates(b, a)]) {
      expect(m.cards.x.stability).toBe(5);
      expect(m.cards.y.stability).toBe(8);
      expect(m.concepts.c.note).toBe('newer');
      expect(m.stances.d.text).toBe('new stance');
      expect(m.answers.q.text).toBe('new answer');
      expect(m.prefs.minutes).toBe(20);
    }
  });

  it('never forgets that a concept was seen or learned', () => {
    const a = make({ concepts: { c: { seen: 50, learned: 60, at: 100 } } });
    const b = make({ concepts: { c: { seen: 90, note: 'written offline', at: 200 } } });
    for (const m of [mergeStates(a, b), mergeStates(b, a)]) {
      expect(m.concepts.c).toEqual({ seen: 50, learned: 60, note: 'written offline', at: 200 });
    }
  });

  it('takes the larger of each counter in a day log', () => {
    const a = make({ days: { '2026-11-27': { n: 10, ok: 4, secs: 300, lessons: 0, cal: [1, 5, 0, 2] }, '2026-11-25': { n: 1, ok: 1, secs: 5, lessons: 1, cal: [0, 0, 0, 0] } } });
    const b = make({ days: { '2026-11-27': { n: 6, ok: 6, secs: 400, lessons: 2, cal: [3, 0, 1, 2] }, '2026-11-26': { n: 2, ok: 0, secs: 9, lessons: 0, cal: [0, 0, 0, 0] } } });
    for (const m of [mergeStates(a, b), mergeStates(b, a)]) {
      expect(m.days['2026-11-27']).toEqual({ n: 10, ok: 6, secs: 400, lessons: 2, cal: [3, 5, 1, 2] });
      expect(Object.keys(m.days).sort()).toEqual(['2026-11-25', '2026-11-26', '2026-11-27']);
    }
  });

  it('merges notes by id with the newer edit winning', () => {
    const a = make({ notes: [note('n1', 100, 'first draft'), note('n2', 100)] });
    const b = make({ notes: [note('n1', 200, 'second draft'), note('n3', 150)] });
    for (const m of [mergeStates(a, b), mergeStates(b, a)]) {
      expect(m.notes.map((n) => n.id)).toEqual(['n1', 'n3', 'n2']);
      expect(m.notes[0].title).toBe('second draft');
    }
  });

  it('does not bring a deleted note back', () => {
    const kept = make({ notes: [note('n1', 100), note('n2', 100)] });
    const deleted = make({ notes: [note('n2', 100)], gone: { n1: 150 } });
    for (const m of [mergeStates(kept, deleted), mergeStates(deleted, kept)]) {
      expect(m.notes.map((n) => n.id)).toEqual(['n2']);
      expect((m as UserStateX).gone).toEqual({ n1: 150 });
      // and it stays gone when the stale copy is merged again later
      expect(mergeStates(m, kept).notes.map((n) => n.id)).toEqual(['n2']);
    }
  });

  it('keeps a note that was edited after it was deleted somewhere else', () => {
    const edited = make({ notes: [note('n1', 300, 'edited later')] });
    const deleted = make({ gone: { n1: 150 } });
    for (const m of [mergeStates(edited, deleted), mergeStates(deleted, edited)]) {
      expect(m.notes.map((n) => n.title)).toEqual(['edited later']);
    }
  });

  it('is idempotent', () => {
    const a = make({
      cards: { x: card({ at: 200 }) },
      concepts: { c: { seen: 1, learned: 2, starred: true, at: 100 } },
      days: { '2026-11-27': { n: 1, ok: 1, secs: 3, lessons: 0, cal: [1, 0, 0, 0] } },
      notes: [note('n2', 300), note('n1', 100)],
      stances: { d: { text: 's', at: 5 } },
      gone: { n9: 50 },
    });
    const b = make({ cards: { y: card({ at: 300 }) }, notes: [note('n3', 200)], gone: { n1: 400 } });
    expect(mergeStates(a, a)).toEqual(a);
    const ab = mergeStates(a, b);
    expect(mergeStates(ab, b)).toEqual(ab);
    expect(mergeStates(ab, a)).toEqual(ab);
    expect(mergeStates(ab, ab)).toEqual(ab);
  });

  it('is commutative on disjoint records, and on a tie', () => {
    const a = make({ cards: { x: card({ at: 200 }) }, concepts: { c1: { seen: 1, at: 1 } }, notes: [note('n1', 100)], stances: { d1: { text: 'a', at: 5 } }, days: { '2026-11-26': { n: 1, ok: 1, secs: 1, lessons: 0, cal: [0, 0, 0, 0] } } });
    const b = make({ cards: { y: card({ at: 300 }) }, concepts: { c2: { learned: 9, at: 9 } }, notes: [note('n2', 200)], answers: { q1: { text: 'b', at: 6 } }, days: { '2026-11-27': { n: 2, ok: 1, secs: 1, lessons: 1, cal: [0, 0, 0, 0] } } });
    expect(mergeStates(a, b)).toEqual(mergeStates(b, a));
    expect(Object.keys(mergeStates(a, b).cards).sort()).toEqual(['x', 'y']);
    const tieA = make({ cards: { x: card({ stability: 5, at: 200 }) }, stances: { d: { text: 'one', at: 7 } } });
    const tieB = make({ cards: { x: card({ stability: 6, at: 200 }) }, stances: { d: { text: 'two', at: 7 } } });
    expect(mergeStates(tieA, tieB)).toEqual(mergeStates(tieB, tieA));
  });

  it('is associative across three devices', () => {
    const a = make({ cards: { x: card({ stability: 1, at: 100 }) }, notes: [note('n1', 100)] });
    const b = make({ cards: { x: card({ stability: 2, at: 300 }) }, gone: { n1: 200 } });
    const c = make({ cards: { x: card({ stability: 3, at: 200 }) }, notes: [note('n1', 150), note('n2', 10)] });
    expect(mergeStates(mergeStates(a, b), c)).toEqual(mergeStates(a, mergeStates(b, c)));
  });

  it('does not change its arguments', () => {
    const a = make({ cards: { x: card({ at: 200 }) }, notes: [note('n1', 100)] });
    const b = make({ cards: { x: card({ at: 300 }) }, notes: [note('n1', 200)] });
    const before = JSON.stringify([a, b]);
    mergeStates(a, b);
    expect(JSON.stringify([a, b])).toBe(before);
  });

  it('drops what a reset on another device wiped', () => {
    const old = make({ cards: { x: card({ at: T0 - 900 }) }, concepts: { c: { learned: 50, at: T0 - 900 } }, notes: [note('n1', T0 - 900)], days: { '2020-01-01': { n: 4, ok: 4, secs: 9, lessons: 0, cal: [0, 0, 0, 0] } } });
    const reset = make({ resetAt: T0, cards: { y: card({ at: T0 + 100 }) } });
    for (const m of [mergeStates(old, reset), mergeStates(reset, old)]) {
      expect(Object.keys(m.cards)).toEqual(['y']);
      expect(m.concepts).toEqual({});
      expect(m.notes).toEqual([]);
      expect(m.days).toEqual({});
      expect((m as UserStateX).resetAt).toBe(T0);
    }
  });
});

describe('actions', () => {
  it('recordAnswer updates the card and the day log, and nothing else', () => {
    const before = store.state.value;
    store.recordAnswer('validity--1', { grade: 'good', correct: true, sure: true, secs: 12 });
    const s = store.state.value;
    expect(s).not.toBe(before);
    expect(before.cards).toEqual({});
    expect(s.cards['validity--1']).toMatchObject({ stability: 3, reps: 1, last: dayNumber(NOW), at: T0 });
    expect(s.days[isoDay(NOW)]).toEqual({ n: 1, ok: 1, secs: 12, lessons: 0, cal: [1, 0, 0, 0] });
    expect(s.concepts).toBe(before.concepts);
    expect(s.prefs).toBe(before.prefs);
    expect(s.notes).toBe(before.notes);
    store.recordAnswer('validity--1', { grade: 'again', correct: false, sure: true, secs: 4 });
    store.recordAnswer('validity--2', { grade: 'hard', correct: 'partial', sure: false, secs: 5 });
    store.recordAnswer('validity--3', { grade: 'hard', correct: true, sure: false, secs: 5 });
    store.recordAnswer('validity--4', { grade: 'good', correct: true, secs: 99999 });
    const day = store.state.value.days[isoDay(NOW)];
    expect(day).toMatchObject({ n: 5, ok: 3, cal: [1, 1, 1, 1] });
    expect(day.secs).toBeLessThan(400);
    expect(store.state.value.cards['validity--1']).toMatchObject({ reps: 2, lapses: 1, due: dayNumber(NOW) });
  });

  it('tracks concepts: seen, learned, starred, notes and teach-backs', () => {
    store.markSeen('validity');
    expect(store.state.value.concepts.validity).toEqual({ seen: T0, at: T0 });
    clock += 5000;
    store.markSeen('validity');
    expect(store.state.value.concepts.validity.seen).toBe(T0);
    store.markLearned('validity');
    expect(store.state.value.concepts.validity).toEqual({ seen: T0, learned: T0 + 5000, at: T0 + 5000 });
    store.markLearned('washback');
    expect(store.state.value.concepts.washback).toMatchObject({ seen: T0 + 5000, learned: T0 + 5000 });
    store.toggleStar('validity');
    expect(store.state.value.concepts.validity.starred).toBe(true);
    store.toggleStar('validity');
    expect(store.state.value.concepts.validity.starred).toBeUndefined();
    store.setNote('validity', 'Ask Dr. K about this.');
    store.setTeachBack('validity', 'A test is valid when...');
    expect(store.state.value.concepts.validity).toMatchObject({ note: 'Ask Dr. K about this.', teachBack: 'A test is valid when...', learned: T0 + 5000 });
    store.setNote('validity', '');
    expect('note' in store.state.value.concepts.validity).toBe(false);
  });

  it('logs lessons, stances and desk answers', () => {
    store.logLesson(200);
    store.logLesson(100);
    expect(store.state.value.days[isoDay(NOW)]).toEqual({ n: 0, ok: 0, secs: 300, lessons: 2, cal: [0, 0, 0, 0] });
    store.setStance('input-enough', 'Not enough by itself.');
    store.setDeskAnswer('too-old-to-learn', 'No.');
    expect(store.state.value.stances['input-enough']).toEqual({ text: 'Not enough by itself.', at: T0 });
    expect(store.state.value.answers['too-old-to-learn']).toEqual({ text: 'No.', at: T0 });
  });

  it('saves, edits and deletes field notes', () => {
    const a = store.saveFieldNote({ date: '2026-11-20', title: 'Brown bag', by: 'A. Speaker', body: 'Notes', concepts: ['validity'] });
    expect(a.id).toMatch(/^n-/);
    expect(a.at).toBe(T0);
    clock += 1000;
    const b = store.saveFieldNote({ date: '2026-11-21', title: 'Reading', body: '', concepts: [] });
    expect(b.id).not.toBe(a.id);
    expect(store.state.value.notes.map((n) => n.id)).toEqual([b.id, a.id]);
    clock += 1000;
    const edited = store.saveFieldNote({ ...a, title: 'Brown bag, revised' });
    expect(edited.id).toBe(a.id);
    expect(store.state.value.notes.map((n) => n.title)).toEqual(['Brown bag, revised', 'Reading']);
    store.deleteFieldNote(b.id);
    expect(store.state.value.notes.map((n) => n.id)).toEqual([a.id]);
    // an old copy of the deleted note cannot come back through a backup
    store.importState(JSON.stringify(make({ notes: [b] })));
    expect(store.state.value.notes.map((n) => n.id)).toEqual([a.id]);
  });

  it('validates preferences as they are set', () => {
    store.setPrefs({ minutes: 20, focus: ['assessment', 'bogus' as never, 'assessment'], newPerDay: 99, theme: 'dark', welcomed: true });
    expect(store.state.value.prefs).toMatchObject({ minutes: 20, focus: ['assessment'], newPerDay: 10, theme: 'dark', welcomed: true, at: T0 });
    store.setPrefs({ minutes: 7 as never, theme: 'neon' as never });
    expect(store.state.value.prefs).toMatchObject({ minutes: 10, theme: 'system' });
  });

  it('resets everything and remembers that it did', () => {
    store.recordAnswer('validity--1', { grade: 'good', correct: true, secs: 1 });
    store.setPrefs({ welcomed: true });
    clock += 1000;
    store.resetAll();
    const s = store.state.value as UserStateX;
    expect(s.cards).toEqual({});
    expect(s.prefs.welcomed).toBe(false);
    expect(s.resetAt).toBe(T0 + 1000);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).cards).toEqual({});
  });
});

describe('backup', () => {
  it('round-trips through export and import', () => {
    store.recordAnswer('validity--1', { grade: 'good', correct: true, sure: true, secs: 3 });
    store.markLearned('validity');
    store.saveFieldNote({ date: '2026-11-20', title: 'Talk', body: 'x', concepts: [] });
    const backup = store.exportState();
    const snapshot = store.state.value;
    expect(JSON.parse(backup).state.v).toBe(1);
    fresh();
    expect(store.importState(backup)).toEqual({ cards: 1, concepts: 1, notes: 1 });
    expect(store.state.value).toEqual(snapshot);
    // importing the same file twice changes nothing
    store.importState(backup);
    expect(store.state.value).toEqual(snapshot);
  });

  it('merges a backup into what is already here, newest record winning', () => {
    store.recordAnswer('validity--1', { grade: 'easy', correct: true, secs: 3 });
    const older = make({ cards: { 'validity--1': card({ stability: 1, at: T0 - 5000 }), 'washback--1': card({ at: T0 - 5000 }) } });
    expect(store.importState(JSON.stringify(older))).toEqual({ cards: 2, concepts: 0, notes: 0 });
    expect(store.state.value.cards['validity--1'].stability).toBe(7);
    expect(store.state.value.cards['washback--1']).toBeTruthy();
  });

  it('refuses a file that is not a backup, and leaves state alone', () => {
    store.markSeen('validity');
    const before = store.state.value;
    for (const bad of ['', 'not json', '{', 'null', '42', '"text"', '[]', '{}', '{"v":2,"cards":{}}', '{"state":{"v":"1"}}', '{"state":null}']) {
      expect(() => store.importState(bad), bad).toThrow(/not a backup/);
    }
    expect(store.state.value).toBe(before);
  });

  it('keeps the good records of a damaged backup and drops the rest', () => {
    const damaged = {
      v: 1,
      prefs: { minutes: 'lots', theme: 'dark', focus: 'all', newPerDay: -4, at: 'yesterday' },
      cards: { good: card({ at: 5 }), broken: { stability: 'high' }, alsoBroken: null, nan: { ...card(), due: Number.NaN }, __proto__: card() },
      concepts: { c: { learned: 5, note: 7, starred: 'yes', at: 5 }, d: 'learned' },
      days: { '2026-11-27': { n: 2, ok: -1, cal: [1, 'x'] }, 'some day': { n: 1 }, '2026-11-26': 3 },
      notes: [note('n1', 5), { id: '', title: 'no id' }, 'a string', null, { id: 'n2' }],
      stances: { d: { text: 'ok', at: 1 }, e: { text: 5 }, f: 'x' },
      answers: 'none',
      gone: { n9: 'long ago', n8: 10 },
    };
    expect(store.importState(JSON.stringify(damaged))).toEqual({ cards: 1, concepts: 1, notes: 2 });
    const s = store.state.value as UserStateX;
    expect(Object.keys(s.cards)).toEqual(['good']);
    expect(s.concepts).toEqual({ c: { learned: 5, at: 5 } });
    expect(s.days).toEqual({ '2026-11-27': { n: 2, ok: 0, secs: 0, lessons: 0, cal: [1, 0, 0, 0] } });
    expect(s.notes.map((n) => n.id)).toEqual(['n1', 'n2']);
    expect(s.notes[1]).toEqual({ id: 'n2', date: '', title: '', body: '', concepts: [], at: 0 });
    expect(s.stances).toEqual({ d: { text: 'ok', at: 1 } });
    expect(s.answers).toEqual({});
    expect(s.gone).toEqual({ n8: 10 });
    expect(s.prefs).toEqual(defaultState().prefs);
    expect(({} as Record<string, unknown>).stability).toBeUndefined();
  });
});

describe('local persistence', () => {
  it('writes local storage 400 ms after a change, once for a burst', () => {
    const spy = vi.spyOn(storage, 'setItem');
    store.markSeen('validity');
    store.markSeen('washback');
    vi.advanceTimersByTime(399);
    expect(spy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(Object.keys(JSON.parse(storage.getItem(STORAGE_KEY)!).concepts)).toEqual(['validity', 'washback']);
  });

  it('can be flushed at once, as it is when the page is hidden', () => {
    store.markSeen('validity');
    store.flushLocal();
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).concepts.validity.seen).toBe(T0);
  });

  it('loads what was saved', async () => {
    store.recordAnswer('validity--1', { grade: 'good', correct: true, secs: 3 });
    store.flushLocal();
    const saved = storage.dump();
    fresh(saved);
    expect(store.ready.value).toBe(false);
    await store.initStore();
    expect(store.ready.value).toBe(true);
    expect(store.saving.value).toBe('device');
    expect(store.state.value.cards['validity--1'].reps).toBe(1);
    await store.initStore();
    expect(store.state.value.cards['validity--1'].reps).toBe(1);
  });

  it('starts clean from unreadable or outdated state, and keeps the old blob', async () => {
    for (const blob of ['{not json', '"text"', '[1,2]', '{"v":0,"cards":{}}', '{"v":7}', 'null']) {
      fresh({ [STORAGE_KEY]: blob });
      await store.initStore();
      expect(store.state.value, blob).toEqual(defaultState());
      expect(store.ready.value).toBe(true);
      expect(storage.getItem(store.BACKUP_KEY)).toBe(blob);
    }
  });

  it('works when storage throws on every access', async () => {
    const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); }, removeItem: () => { throw new Error('denied'); } };
    const { safeStorage } = await import('../src/lib/util');
    store.storeTestHooks.reset({ now: () => clock, storage: safeStorage('localStorage', () => broken) });
    await store.initStore();
    expect(store.ready.value).toBe(true);
    store.markSeen('validity');
    vi.advanceTimersByTime(1000);
    store.resetAll();
    expect(store.state.value.cards).toEqual({});
  });
});

describe('cloud sync', () => {
  function fakeCloud(docs: Record<string, Record<string, unknown>> = {}) {
    const writes: string[] = [];
    let active = 0;
    let maxActive = 0;
    const perDoc = new Map<string, number>();
    let overlap = false;
    const c: CloudLike & { docs: typeof docs; writes: string[]; failWith: unknown; failReads: boolean; delay: number } = {
      docs, writes, failWith: null, failReads: false, delay: 20,
      async read(doc) {
        if (c.failReads) throw { code: 'unavailable' };
        return docs[doc] ? JSON.parse(JSON.stringify(docs[doc])) : null;
      },
      async write(doc, data) {
        if ((perDoc.get(doc) ?? 0) > 0) overlap = true;
        perDoc.set(doc, (perDoc.get(doc) ?? 0) + 1);
        maxActive = Math.max(maxActive, ++active);
        await new Promise((r) => setTimeout(r, c.delay));
        active -= 1;
        perDoc.set(doc, (perDoc.get(doc) ?? 0) - 1);
        if (c.failWith) throw c.failWith;
        writes.push(doc);
        docs[doc] = JSON.parse(JSON.stringify(data));
      },
    };
    return Object.assign(c, { overlapped: () => overlap });
  }
  const settle = (ms: number) => vi.advanceTimersByTimeAsync(ms);

  it('stays on the device when there is no cloud', () => {
    store.markSeen('validity');
    vi.advanceTimersByTime(10_000);
    expect(store.saving.value).toBe('device');
  });

  it('writes nothing for a new learner with an empty cloud', async () => {
    const cloud = fakeCloud();
    await store.attachCloud(cloud);
    await settle(5000);
    expect(cloud.writes).toEqual([]);
    expect(store.saving.value).toBe('account');
  });

  it('uploads local progress to an empty cloud, then only the documents that change', async () => {
    store.recordAnswer('validity--1', { grade: 'good', correct: true, secs: 3 });
    store.markLearned('validity');
    const cloud = fakeCloud();
    const attached = store.attachCloud(cloud);
    expect(store.saving.value).toBe('syncing');
    await attached;
    await settle(100);
    expect([...cloud.writes].sort()).toEqual(['cards', 'concepts', 'log']);
    expect(store.saving.value).toBe('account');
    expect(Array.isArray((cloud.docs.cards.cards as Record<string, unknown>)['validity--1'])).toBe(true);

    cloud.writes.length = 0;
    store.setStance('input-enough', 'It depends.');
    expect(store.saving.value).toBe('syncing');
    await settle(2400);
    expect(cloud.writes).toEqual([]);
    await settle(200);
    expect(cloud.writes).toEqual(['log']);
    expect(store.saving.value).toBe('account');

    cloud.writes.length = 0;
    store.setPrefs({ calm: true });
    store.saveFieldNote({ date: '2026-11-27', title: 't', body: 'b', concepts: [] });
    await settle(3000);
    expect([...cloud.writes].sort()).toEqual(['notes', 'prefs']);
  });

  it('merges what the cloud holds into local state, newer records winning in both directions', async () => {
    store.recordAnswer('validity--1', { grade: 'good', correct: true, secs: 3 });
    store.markSeen('validity');
    const other = make({
      cards: { 'validity--1': card({ stability: 1, at: T0 - 9000 }), 'washback--1': card({ stability: 12, at: T0 - 9000 }) },
      concepts: { validity: { seen: T0 - 9000, learned: T0 - 8000, at: T0 - 8000 }, washback: { learned: T0 - 100, at: T0 - 100 } },
      notes: [note('n1', T0 - 500)],
      prefs: { ...defaultState().prefs, minutes: 20, welcomed: true, at: T0 - 100 },
    });
    // Build the cloud documents by letting another "device" upload them.
    const cloud = fakeCloud();
    store.importState(JSON.stringify(other));
    const mine = store.state.value;
    fresh();
    store.importState(JSON.stringify(other));
    await store.attachCloud(cloud);
    await settle(100);
    expect(Object.keys(cloud.docs).sort()).toEqual(['cards', 'concepts', 'notes', 'prefs']);

    fresh();
    store.importState(JSON.stringify(mine));
    cloud.writes.length = 0;
    await store.attachCloud(cloud);
    await settle(100);
    const s = store.state.value;
    expect(s.cards['validity--1'].stability).toBe(3); // local was newer
    expect(s.cards['washback--1'].stability).toBe(12); // only in the cloud
    expect(s.concepts.validity).toMatchObject({ seen: T0 - 9000, learned: T0 - 8000 });
    expect(s.notes.map((n) => n.id)).toEqual(['n1']);
    expect(s.prefs.minutes).toBe(20);
    // only the documents where local had something newer are written back
    expect([...cloud.writes].sort()).toEqual(['cards', 'concepts', 'log']);
    expect(store.saving.value).toBe('account');
    vi.advanceTimersByTime(500);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).cards['washback--1']).toBeTruthy();
  });

  it('never has two writes to one document in flight, and writes the latest state last', async () => {
    const cloud = fakeCloud();
    cloud.delay = 4000;
    await store.attachCloud(cloud);
    store.setStance('a', 'one');
    await settle(2600); // first write of "log" is now in flight
    store.setStance('a', 'two');
    await settle(2600); // debounce fires while the first write is still in flight
    store.setStance('a', 'three');
    await settle(30_000);
    expect(cloud.overlapped()).toBe(false);
    expect((cloud.docs.log.stances as Record<string, { text: string }>).a.text).toBe('three');
    expect(store.saving.value).toBe('account');
    expect(cloud.writes.every((d) => d === 'log')).toBe(true);
  });

  it('retries a failed write once, then reports offline, and recovers on a later change', async () => {
    const cloud = fakeCloud();
    await store.attachCloud(cloud);
    const write = vi.spyOn(cloud, 'write');
    cloud.failWith = { code: 'unavailable' };
    store.setStance('a', 'one');
    await settle(20_000);
    expect(write).toHaveBeenCalledTimes(2);
    expect(store.saving.value).toBe('offline');
    await settle(60_000);
    expect(write).toHaveBeenCalledTimes(2); // no loop
    cloud.failWith = null;
    store.setStance('b', 'two');
    await settle(5000);
    expect(store.saving.value).toBe('account');
    expect(Object.keys(cloud.docs.log.stances as object).sort()).toEqual(['a', 'b']);
  });

  it('gives up on the cloud for the visit when a write is refused outright', async () => {
    const cloud = fakeCloud();
    await store.attachCloud(cloud);
    const write = vi.spyOn(cloud, 'write');
    cloud.failWith = { code: 'invalid_argument' };
    store.setStance('a', 'one');
    await settle(10_000);
    expect(write).toHaveBeenCalledTimes(1);
    expect(store.saving.value).toBe('device');
    store.setStance('b', 'two');
    await settle(10_000);
    expect(write).toHaveBeenCalledTimes(1);
    expect(store.state.value.stances.b.text).toBe('two');
  });

  it('does not write when the cloud could not be read, so unseen data is never overwritten', async () => {
    const cloud = fakeCloud({ log: { v: 1, stances: { precious: { text: 'from another device', at: 5 } }, days: {}, answers: {} } });
    cloud.failReads = true;
    store.setStance('a', 'local');
    const attached = store.attachCloud(cloud);
    await settle(10_000);
    await attached;
    expect(store.saving.value).toBe('offline');
    store.setStance('b', 'more');
    await settle(10_000);
    expect(cloud.writes).toEqual([]);
    expect((cloud.docs.log.stances as Record<string, unknown>).precious).toBeTruthy();
  });

  it('ignores junk in cloud documents', async () => {
    const cloud = fakeCloud({ cards: { v: 1, cards: { ok: [3, 5, 10, 9, 1, 0, 50, -1], bad: 'x', short: [1, 2] } }, prefs: { prefs: 'nope' }, notes: { notes: 5 }, log: [] as never });
    await store.attachCloud(cloud);
    await settle(100);
    expect(Object.keys(store.state.value.cards)).toEqual(['ok']);
    expect(store.state.value.cards.ok).toEqual({ stability: 3, difficulty: 5, due: 10, last: 9, reps: 1, lapses: 0, at: 50 });
    expect(store.state.value.prefs).toEqual(defaultState().prefs);
  });
});

describe('device storage', () => {
  it('reports that the browser keeps local state, and leaves no probe behind', async () => {
    await store.initStore();
    expect(store.deviceStorage.value).toBe(true);
    expect(Object.keys(storage.dump())).not.toContain(`${STORAGE_KEY}.probe`);
  });

  it('reports a browser that refuses storage, and still runs', async () => {
    const refuse = (): never => {
      throw new Error('The operation is insecure.');
    };
    store.storeTestHooks.reset({ now: () => clock, storage: safeStorage('localStorage', () => ({ getItem: refuse, setItem: refuse, removeItem: refuse })) });
    await store.initStore();
    expect(store.ready.value).toBe(true);
    expect(store.deviceStorage.value).toBe(false);
    expect(store.saving.value).toBe('device');
    store.setPrefs({ welcomed: true });
    store.flushLocal();
    expect(store.state.value.prefs.welcomed).toBe(true);
  });
});
