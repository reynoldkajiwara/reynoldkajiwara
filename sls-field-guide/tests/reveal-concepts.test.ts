import { describe, expect, it } from 'vitest';
import { andList, revealConcepts } from '../src/screens/practice/shared';
import type { Item } from '../src/lib/types';
import { fixtureIndex } from './helpers/fixture';

const ix = fixtureIndex();
const [a, b, c] = ix.concepts;
const base = ix.items.find((i) => i.concept === a.id) as Item;

describe('naming concepts at the reveal', () => {
  it('names only the home concept for an ordinary question', () => {
    const item = { ...base, contrasts: undefined } as Item;
    expect(revealConcepts(ix, item).map((x) => x.id)).toEqual([a.id]);
  });

  it('names every concept a "which concept is this?" question tells apart, home first', () => {
    const item = { ...base, contrasts: [b.id, c.id] } as Item;
    expect(revealConcepts(ix, item).map((x) => x.id)).toEqual([a.id, b.id, c.id]);
  });

  it('skips unknown and repeated concepts', () => {
    const item = { ...base, contrasts: ['no-such-concept', a.id, b.id, b.id] } as Item;
    expect(revealConcepts(ix, item).map((x) => x.id)).toEqual([a.id, b.id]);
  });

  it('joins titles into a plain list', () => {
    expect(andList([])).toBe('');
    expect(andList(['Validity'])).toBe('Validity');
    expect(andList(['Reliability', 'Validity'])).toBe('Reliability and Validity');
    expect(andList(['Recasts', 'Prompts', 'Explicit correction'])).toBe('Recasts, Prompts and Explicit correction');
  });
});
