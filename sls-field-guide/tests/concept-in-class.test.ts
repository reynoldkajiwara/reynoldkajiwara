import { describe, expect, it } from 'vitest';
// @ts-ignore A plain .mjs module with no type declarations.
import { validate, nameHash } from '../scripts/content-lib.mjs';
// @ts-ignore A plain .mjs helper with no type declarations.
import { loadFixture } from './helpers/load-fixture.mjs';
import { sanitizeContent } from '../src/lib/content';
import { search } from '../src/lib/search';
import { fixtureBundle, fixtureIndex } from './helpers/fixture';

/** "Zorblatt" stands in for anyone who teaches an SLS course, so no real name appears in the tests. */
const FAKE = new Set([nameHash('Zorblatt')]);

/** Validate the fixture set with `inClass` on input-hypothesis set to `v`; return only that field's messages. */
function check(v: unknown) {
  const c = loadFixture();
  const concept = c.concepts.find((x: { id: string }) => x.id === 'input-hypothesis');
  if (v === undefined) delete concept.inClass;
  else concept.inClass = v;
  const { errors, warnings } = validate(c, { strict: true, nameHashes: FAKE });
  const mine = (x: string) => x.startsWith('concept input-hypothesis.inClass');
  return { errors: errors.filter(mine), warnings: warnings.filter(mine) };
}

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ');

describe('concept inClass ("In the classroom")', () => {
  it('accepts the fixture paragraph, and a concept without one', () => {
    expect(check(loadFixture().concepts.find((x: { id: string }) => x.id === 'input-hypothesis').inClass)).toEqual({ errors: [], warnings: [] });
    expect(check(undefined)).toEqual({ errors: [], warnings: [] });
  });

  it('holds it to 60 words: a warning just over, an error well over', () => {
    expect(check(words(60))).toEqual({ errors: [], warnings: [] });
    expect(check(words(70)).warnings.join()).toMatch(/aim for 60/);
    expect(check(words(90)).errors.join()).toMatch(/limit is 60/);
  });

  it('rejects text that is not a string, is empty, or has an em dash', () => {
    expect(check(['a', 'list']).errors.join()).toMatch(/expected text/);
    expect(check('  ').errors.join()).toMatch(/is empty/);
    expect(check('Ask what they do\u2014then listen.').errors.join()).toMatch(/em dash/);
  });

  it('rejects Laulima and the name of someone who teaches an SLS course', () => {
    expect(check('Post the readers on Laulima.').errors.join()).toMatch(/Lamakū/);
    expect(check('Post the readers on Lamakū.')).toEqual({ errors: [], warnings: [] });
    expect(check('In Zorblatt\u2019s section students keep a journal.').errors.join()).toMatch(/"Zorblatt"/);
    expect(check('An SLS 302 reading makes the same point.')).toEqual({ errors: [], warnings: [] });
  });

  it('is kept when it is text and dropped when it is not, without losing the concept', () => {
    const raw: any = JSON.parse(JSON.stringify(fixtureBundle()));
    expect(sanitizeContent(raw).content.concepts.find((c) => c.id === 'input-hypothesis')?.inClass).toMatch(/graded readers/);
    raw.concepts.find((c: any) => c.id === 'input-hypothesis').inClass = { not: 'text' };
    const r = sanitizeContent(raw);
    const c = r.content.concepts.find((x) => x.id === 'input-hypothesis');
    expect(c).toBeDefined();
    expect(c && 'inClass' in c).toBe(false);
  });

  it('is searchable: a phrase found only in inClass finds the concept', () => {
    const hits = search(fixtureIndex(), 'graded readers');
    expect(hits[0]).toMatchObject({ kind: 'concept', href: '#c-input-hypothesis' });
  });
});
