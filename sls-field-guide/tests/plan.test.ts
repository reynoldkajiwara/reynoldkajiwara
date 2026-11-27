import { describe, expect, it } from 'vitest';
import { indexContent } from '../src/lib/content';
import { dayNumber } from '../src/lib/dates';
import { isUnlocked, nextInStrand, todayPlan } from '../src/lib/plan';
import type { UserState } from '../src/lib/types';
import { DAY_MS, NOW, card, fixtureBundle, fixtureIndex, stateWith, withCards } from './helpers/fixture';

const ix = fixtureIndex();
const T = dayNumber(NOW);
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const prefs = (s: UserState, p: Partial<UserState['prefs']>): UserState => ({ ...s, prefs: { ...s.prefs, ...p } });

describe('todayPlan: what to learn next', () => {
  it('starts a new learner with the first concept of each strand in turn', () => {
    const plan = todayPlan(ix, stateWith(), NOW);
    expect(ids(plan.next)).toEqual(['input-hypothesis', 'communicative-language-teaching', 'hawaii-creole']);
    expect(plan.learnedToday).toBe(0);
    expect(plan.due).toEqual([]);
    expect(plan.reviewMinutes).toBe(0);
    expect(plan.doneForToday).toBe(false);
  });

  it('puts focus strands first, in the order chosen', () => {
    const plan = todayPlan(ix, prefs(stateWith(), { focus: ['assessment', 'society'], newPerDay: 5 }), NOW);
    expect(ids(plan.next)).toEqual(['validity', 'hawaii-creole', 'language-ideology', 'world-englishes', 'input-hypothesis']);
    const flipped = todayPlan(ix, prefs(stateWith(), { focus: ['society', 'assessment'], newPerDay: 2 }), NOW);
    expect(ids(flipped.next)).toEqual(['hawaii-creole', 'validity']);
  });

  it('never offers a concept before its prerequisites are learned', () => {
    const all = todayPlan(ix, prefs(stateWith(), { newPerDay: 10 }), NOW).next;
    for (const c of all) expect(isUnlocked(ix, stateWith(), c.id), c.id).toBe(true);
    expect(ids(all)).not.toContain('interaction-hypothesis');
    expect(ids(all)).not.toContain('focus-on-form');
    const after = todayPlan(ix, prefs(stateWith(['input-hypothesis']), { newPerDay: 10 }), NOW).next;
    expect(ids(after)).toContain('interaction-hypothesis');
    expect(ids(after)).toContain('noticing-hypothesis');
    expect(ids(after)).not.toContain('input-hypothesis');
    expect(ids(after)).not.toContain('focus-on-form');
  });

  it('follows the order within a strand, core before extended', () => {
    const s = prefs(stateWith(['validity']), { focus: ['assessment'], newPerDay: 3 });
    expect(ids(todayPlan(ix, s, NOW).next)).toEqual(['reliability', 'norm-and-criterion-referenced-tests', 'washback']);
    expect(ids(nextInStrand(ix, stateWith(['validity']), 'assessment', 5))).toEqual(['reliability', 'norm-and-criterion-referenced-tests', 'washback']);
  });

  it('caps new concepts at the daily number, but always suggests at least one', () => {
    const today = NOW.getTime() - 60_000;
    expect(todayPlan(ix, prefs(stateWith(), { newPerDay: 1 }), NOW).next).toHaveLength(1);
    const one = stateWith(['validity'], today);
    expect(todayPlan(ix, one, NOW)).toMatchObject({ learnedToday: 1 });
    expect(todayPlan(ix, one, NOW).next).toHaveLength(2);
    const three = stateWith(['validity', 'hawaii-creole', 'input-hypothesis'], today);
    const plan = todayPlan(ix, three, NOW);
    expect(plan.learnedToday).toBe(3);
    expect(plan.next).toHaveLength(1);
    expect(plan.doneForToday).toBe(true);
    expect(todayPlan(ix, prefs(stateWith(), { newPerDay: 0 }), NOW).next).toHaveLength(1);
  });

  it('does not count concepts learned on other days as learned today', () => {
    const yesterday = stateWith(['validity', 'hawaii-creole', 'input-hypothesis'], NOW.getTime() - DAY_MS);
    expect(todayPlan(ix, yesterday, NOW).learnedToday).toBe(0);
    expect(todayPlan(ix, yesterday, NOW).next).toHaveLength(3);
  });

  it('never deadlocks: when nothing is unlocked it offers the earliest unlearned concept anyway', () => {
    const bundle = fixtureBundle();
    const [a, b] = bundle.concepts.filter((c) => c.strand === 'assessment');
    const looped = indexContent({
      ...bundle,
      concepts: [
        { ...a, prereqs: [b.id] },
        { ...b, prereqs: [a.id] },
      ],
    });
    const plan = todayPlan(looped, stateWith(), NOW);
    expect(ids(plan.next)).toEqual([a.id]);
    expect(isUnlocked(looped, stateWith(), a.id)).toBe(false);
    expect(ids(nextInStrand(looped, stateWith(), 'assessment'))).toEqual([a.id, b.id]);
  });

  it('has nothing to suggest, and says so, once everything is learned', () => {
    const all = ids(ix.concepts);
    const plan = todayPlan(ix, withCards(ix, stateWith(all), all, { due: T + 5, last: T - 1 }), NOW);
    expect(plan.next).toEqual([]);
    expect(plan.doneForToday).toBe(true);
  });

  it('ignores prerequisites that are not in the content', () => {
    const bundle = fixtureBundle();
    const odd = indexContent({ ...bundle, concepts: bundle.concepts.map((c) => (c.id === 'validity' ? { ...c, prereqs: ['not-written-yet'] } : c)) });
    expect(isUnlocked(odd, stateWith(), 'validity')).toBe(true);
    expect(isUnlocked(odd, stateWith(), 'nope')).toBe(false);
  });
});

describe('todayPlan: what is due', () => {
  it('lists due items, most overdue first, and leaves out what is not due', () => {
    const s = stateWith(['validity']);
    s.cards['validity--1'] = card({ due: T - 1, last: T - 4 });
    s.cards['validity--2'] = card({ due: T - 9, last: T - 12 });
    s.cards['validity--3'] = card({ due: T, last: T - 3 });
    s.cards['validity--4'] = card({ due: T + 1, last: T - 2 });
    s.cards['gone--1'] = card({ due: T - 50 });
    const plan = todayPlan(ix, s, NOW);
    expect(plan.due).toEqual(['validity--2', 'validity--1', 'validity--3']);
    expect(plan.reviewMinutes).toBe(2);
    expect(plan.doneForToday).toBe(false);
  });

  it('estimates about half a minute per due item', () => {
    const all = ids(ix.concepts);
    const s = withCards(ix, stateWith(all), all, { due: T - 1, last: T - 4 });
    const plan = todayPlan(ix, s, NOW);
    expect(plan.due).toHaveLength(64);
    expect(plan.reviewMinutes).toBe(32);
    const one = stateWith(['validity'], NOW.getTime());
    one.cards['validity--1'] = card({ due: T });
    expect(todayPlan(ix, one, NOW).reviewMinutes).toBe(1);
  });

  it('adds the unseen questions of a concept from the day after it was learned', () => {
    const today = stateWith(['validity'], NOW.getTime());
    today.cards['validity--1'] = card({ due: T + 3 });
    expect(todayPlan(ix, today, NOW).due).toEqual([]);
    const earlier = stateWith(['validity']);
    earlier.cards['validity--1'] = card({ due: T + 3 });
    const due = todayPlan(ix, earlier, NOW).due;
    expect(due).not.toContain('validity--1');
    expect(due).toEqual(ix.itemsByConcept['validity'].map((i) => i.id).filter((id) => id !== 'validity--1').sort());
  });
});

describe('todayPlan: the stretch', () => {
  it('rotates debate, desk question and pathway over three days', () => {
    const kinds = [0, 1, 2].map((d) => todayPlan(ix, stateWith(), new Date(NOW.getTime() + d * DAY_MS)).stretch?.kind);
    expect([...kinds].sort()).toEqual(['ask', 'debate', 'path']);
    const again = [3, 4, 5].map((d) => todayPlan(ix, stateWith(), new Date(NOW.getTime() + d * DAY_MS)).stretch?.kind);
    expect(again).toEqual(kinds);
  });

  it('prefers a debate tied to what has been learned and not yet answered', () => {
    const debateDay = [0, 1, 2].map((d) => new Date(NOW.getTime() + d * DAY_MS)).find((d) => todayPlan(ix, stateWith(), d).stretch?.kind === 'debate')!;
    const s = stateWith(['corrective-feedback-types']);
    const first = todayPlan(ix, s, debateDay).stretch;
    expect(first).toMatchObject({ kind: 'debate', debate: { id: 'recasts-or-prompts' } });
    const answered = { ...s, stances: { 'recasts-or-prompts': { text: 'Prompts, mostly.', at: 1 } } };
    expect(todayPlan(ix, answered, debateDay).stretch).toMatchObject({ kind: 'debate', debate: { id: 'input-enough' } });
  });

  it('falls back to another kind when one is empty, and to nothing when all are', () => {
    const bundle = fixtureBundle();
    const noDebates = indexContent({ ...bundle, debates: [] });
    for (const d of [0, 1, 2]) expect(todayPlan(noDebates, stateWith(), new Date(NOW.getTime() + d * DAY_MS)).stretch?.kind).not.toBe('debate');
    const none = indexContent({ ...bundle, debates: [], scenarios: [], pathways: [] });
    expect(todayPlan(none, stateWith(), NOW).stretch).toBeNull();
  });
});
