import { describe, expect, it } from 'vitest';
import { clozeMatches, mark, shuffled } from '../src/lib/grade';
import type { ClozeItem, MatchItem, McqItem, OrderItem, RecallItem, TfItem } from '../src/lib/types';
import { fixtureIndex } from './helpers/fixture';

const base = { id: 'x--1', concept: 'x', difficulty: 1 as const };
const mcq: McqItem = { ...base, type: 'mcq', prompt: 'p', choices: ['a', 'b', 'c', 'd'], answer: 2, why: 'w' };
const tf: TfItem = { ...base, type: 'tf', prompt: 'p', answer: false, why: 'w' };
const cloze: ClozeItem = { ...base, type: 'cloze', prompt: 'A ___ b.', answers: ['intake'], why: 'w' };
const recall: RecallItem = { ...base, type: 'recall', prompt: 'p', answer: 'a', points: ['one', 'two'] };
const match: MatchItem = { ...base, type: 'match', prompt: 'p', pairs: [['recast', 'r'], ['prompt', 'p'], ['uptake', 'u'], ['repair', 'x']] };
const order: OrderItem = { ...base, type: 'order', prompt: 'p', sequence: ['one', 'two', 'three', 'four'], why: 'w' };

describe('mark', () => {
  it('marks multiple choice', () => {
    expect(mark(mcq, { type: 'mcq', choice: 2 })).toEqual({ correct: true });
    expect(mark(mcq, { type: 'mcq', choice: 0 })).toEqual({ correct: false });
  });

  it('marks true or false', () => {
    expect(mark(tf, { type: 'tf', value: false }).correct).toBe(true);
    expect(mark(tf, { type: 'tf', value: true }).correct).toBe(false);
  });

  it('marks cloze through clozeMatches', () => {
    expect(mark(cloze, { type: 'cloze', text: ' Intake. ' }).correct).toBe(true);
    expect(mark(cloze, { type: 'cloze', text: 'input' }).correct).toBe(false);
    expect(mark(cloze, { type: 'cloze', text: '' }).correct).toBe(false);
  });

  it('marks recall from the self-check', () => {
    expect(mark(recall, { type: 'recall', self: 'again' }).correct).toBe(false);
    expect(mark(recall, { type: 'recall', self: 'hard' }).correct).toBe('partial');
    expect(mark(recall, { type: 'recall', self: 'good' }).correct).toBe(true);
    expect(mark(recall, { type: 'recall', self: 'easy' }).correct).toBe(true);
  });

  it('marks matching with per-pair detail, and one swap as partial', () => {
    const right = match.pairs.map(([l, r]) => [l, r] as [string, string]);
    expect(mark(match, { type: 'match', pairs: [...right].reverse() })).toEqual({ correct: true, detail: [true, true, true, true] });
    const swapped: [string, string][] = [['recast', 'p'], ['prompt', 'r'], ['uptake', 'u'], ['repair', 'x']];
    expect(mark(match, { type: 'match', pairs: swapped })).toEqual({ correct: 'partial', detail: [false, false, true, true] });
    const mess: [string, string][] = [['recast', 'p'], ['prompt', 'u'], ['uptake', 'r'], ['repair', 'x']];
    expect(mark(match, { type: 'match', pairs: mess }).correct).toBe(false);
    expect(mark(match, { type: 'match', pairs: [] })).toEqual({ correct: false, detail: [false, false, false, false] });
    // with three pairs a swap leaves only one right, which is not a slip
    const three: MatchItem = { ...match, pairs: match.pairs.slice(0, 3) };
    expect(mark(three, { type: 'match', pairs: [['recast', 'p'], ['prompt', 'r'], ['uptake', 'u']] }).correct).toBe(false);
  });

  it('marks ordering with per-position detail, and one swap as partial', () => {
    expect(mark(order, { type: 'order', sequence: ['one', 'two', 'three', 'four'] })).toEqual({ correct: true, detail: [true, true, true, true] });
    expect(mark(order, { type: 'order', sequence: ['two', 'one', 'three', 'four'] })).toEqual({ correct: 'partial', detail: [false, false, true, true] });
    expect(mark(order, { type: 'order', sequence: ['four', 'three', 'two', 'one'] }).correct).toBe(false);
    expect(mark(order, { type: 'order', sequence: ['one', 'two'] }).correct).toBe(false);
  });

  it('treats an answer of the wrong kind, or no answer, as wrong', () => {
    expect(mark(mcq, { type: 'tf', value: true }).correct).toBe(false);
    expect(mark(order, { type: 'match', pairs: [] }).correct).toBe(false);
    expect(mark(mcq, undefined as never).correct).toBe(false);
    expect(mark(match, { type: 'match', pairs: 'nope' as never }).correct).toBe(false);
  });

  it('accepts the listed answer of every fixture item, whatever its type', () => {
    const ix = fixtureIndex();
    const seen = new Set<string>();
    for (const it of ix.items) {
      seen.add(it.type);
      const m =
        it.type === 'mcq' ? mark(it, { type: 'mcq', choice: it.answer })
        : it.type === 'tf' ? mark(it, { type: 'tf', value: it.answer })
        : it.type === 'cloze' ? mark(it, { type: 'cloze', text: it.answers[it.answers.length - 1].toUpperCase() })
        : it.type === 'recall' ? mark(it, { type: 'recall', self: 'good' })
        : it.type === 'match' ? mark(it, { type: 'match', pairs: shuffled(it.pairs, it.id) })
        : mark(it, { type: 'order', sequence: [...it.sequence] });
      expect(m.correct, it.id).toBe(true);
    }
    expect([...seen].sort()).toEqual(['cloze', 'match', 'mcq', 'order', 'recall', 'tf']);
  });
});

describe('clozeMatches', () => {
  it('ignores case, punctuation and spacing', () => {
    expect(clozeMatches('INTAKE', ['intake'])).toBe(true);
    expect(clozeMatches('  intake!  ', ['intake'])).toBe(true);
    expect(clozeMatches('inter-rater reliability', ['inter-rater reliability'])).toBe(true);
    expect(clozeMatches('interrater reliability', ['inter-rater reliability'])).toBe(true);
    expect(clozeMatches('inter rater  reliability', ['inter-rater reliability'])).toBe(true);
  });

  it('ignores accents and the ʻokina', () => {
    expect(clozeMatches('Hawaii Creole', ['Hawaiʻi Creole'])).toBe(true);
    expect(clozeMatches("Hawai'i Creole", ['Hawaiʻi Creole'])).toBe(true);
    expect(clozeMatches('Hawaiʻi Creole', ['Hawaii Creole'])).toBe(true);
    expect(clozeMatches('manoa', ['Mānoa'])).toBe(true);
    expect(clozeMatches('olelo hawaii', ['ʻŌlelo Hawaiʻi'])).toBe(true);
    expect(clozeMatches('naive', ['naïve'])).toBe(true);
  });

  it('ignores articles', () => {
    expect(clozeMatches('the affective filter', ['affective filter'])).toBe(true);
    expect(clozeMatches('affective filter', ['the affective filter'])).toBe(true);
    expect(clozeMatches('a recast', ['recast'])).toBe(true);
    expect(clozeMatches('an interlanguage', ['interlanguage'])).toBe(true);
  });

  it('forgives one typo in a word of six letters or more', () => {
    expect(clozeMatches('wasback', ['washback'])).toBe(true); // a letter missing
    expect(clozeMatches('washbackk', ['washback'])).toBe(true); // a letter extra
    expect(clozeMatches('washbeck', ['washback'])).toBe(true); // a letter wrong
    expect(clozeMatches('wahsback', ['washback'])).toBe(true); // two letters swapped
    expect(clozeMatches('afective filter', ['affective filter'])).toBe(true);
    expect(clozeMatches('intke', ['intake'])).toBe(true); // six letters is long enough
  });

  it('does not forgive two typos, or any typo in a short word', () => {
    expect(clozeMatches('wasbak', ['washback'])).toBe(false);
    expect(clozeMatches('afective filtre', ['affective filter'])).toBe(false);
    expect(clozeMatches('tsak', ['task'])).toBe(false);
    expect(clozeMatches('tasks', ['task'])).toBe(false);
    expect(clozeMatches('i + 2', ['i + 1'])).toBe(false);
  });

  it('accepts any listed variant and rejects everything else', () => {
    expect(clozeMatches('backwash', ['washback', 'backwash'])).toBe(true);
    expect(clozeMatches('validity', ['washback', 'backwash'])).toBe(false);
    expect(clozeMatches('', ['washback'])).toBe(false);
    expect(clozeMatches('   ', ['washback'])).toBe(false);
    expect(clozeMatches('washback', [])).toBe(false);
    expect(clozeMatches(undefined as never, ['washback'])).toBe(false);
  });
});

describe('shuffled', () => {
  const xs = Array.from({ length: 12 }, (_, i) => i);

  it('is the same for the same seed and leaves the input alone', () => {
    const copy = [...xs];
    expect(shuffled(xs, 'card--1:20784')).toEqual(shuffled(xs, 'card--1:20784'));
    expect(xs).toEqual(copy);
  });

  it('keeps every element exactly once', () => {
    expect([...shuffled(xs, 'seed')].sort((a, b) => a - b)).toEqual(xs);
    expect(shuffled([], 'seed')).toEqual([]);
    expect(shuffled(['only'], 'seed')).toEqual(['only']);
  });

  it('differs from day to day and does not favour any position', () => {
    const orders = new Set<string>();
    const firsts = new Map<number, number>();
    for (let day = 0; day < 400; day++) {
      const out = shuffled([0, 1, 2, 3], `card--1:${20000 + day}`);
      orders.add(out.join(''));
      firsts.set(out[0], (firsts.get(out[0]) ?? 0) + 1);
    }
    expect(orders.size).toBe(24);
    for (const n of firsts.values()) expect(n).toBeGreaterThan(60);
  });
});
