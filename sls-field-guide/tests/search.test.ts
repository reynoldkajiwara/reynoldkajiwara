import { describe, expect, it } from 'vitest';
import { parse } from '../src/lib/router';
import { search } from '../src/lib/search';
import { fixtureIndex } from './helpers/fixture';

const ix = fixtureIndex();
const titles = (q: string, limit?: number) => search(ix, q, limit).map((h) => h.title);

describe('search', () => {
  it('returns nothing for an empty query', () => {
    expect(search(ix, '')).toEqual([]);
    expect(search(ix, '   ')).toEqual([]);
    expect(search(ix, '?!')).toEqual([]);
    expect(search(ix, undefined as never)).toEqual([]);
  });

  it('folds the ʻokina and macrons: "hawaii" finds "Hawaiʻi" and "manoa" finds "Mānoa"', () => {
    const hawaii = search(ix, 'hawaii');
    expect(hawaii[0]).toMatchObject({ kind: 'concept', title: 'Hawaiʻi Creole (Pidgin)', href: '#c-hawaii-creole', strand: 'society' });
    expect(titles('Hawaiʻi')[0]).toBe('Hawaiʻi Creole (Pidgin)');
    expect(titles("hawai'i")[0]).toBe('Hawaiʻi Creole (Pidgin)');
    expect(titles('HAWAII creole')[0]).toBe('Hawaiʻi Creole (Pidgin)');
    const manoa = search(ix, 'manoa');
    expect(manoa.length).toBeGreaterThan(0);
    expect(manoa.map((h) => h.title)).toContain('Richard Schmidt');
    expect(titles('Mānoa')).toEqual(titles('manoa'));
  });

  it('ranks an exact title above a title prefix above a word prefix', () => {
    expect(titles('validity')[0]).toBe('Validity');
    expect(titles('washback')[0]).toBe('Washback');
    const t = search(ix, 'task');
    expect(t[0]).toMatchObject({ kind: 'term', title: 'task' });
    expect(t[1].title).toBe('Task-Based Language Teaching');
    const lang = titles('language');
    expect(lang[0]).toBe('Language Ideology');
    expect(lang.indexOf('Language Ideology')).toBeLessThan(lang.indexOf('Communicative Language Teaching'));
  });

  it('ranks a word prefix above another name, and another name above a mention in the gist', () => {
    const hyp = search(ix, 'hypo');
    expect(hyp.slice(0, 4).every((h) => h.kind === 'concept' && /Hypothesis/.test(h.title))).toBe(true);
    expect(titles('tblt')[0]).toBe('Task-Based Language Teaching');
    expect(titles('pidgin')[0]).toMatch(/Pidgin/);
    const scores = search(ix, 'feedback', 50);
    const title = scores.find((h) => h.title === 'Types of Corrective Feedback')!;
    const inGist = scores.filter((h) => !/feedback/i.test(h.title) && h.kind === 'concept');
    for (const h of inGist) expect(h.score).toBeLessThan(title.score);
    for (let i = 1; i < scores.length; i++) expect(scores[i - 1].score).toBeGreaterThanOrEqual(scores[i].score);
  });

  it('finds a concept by words in its Hawaiʻi or Mānoa note', () => {
    expect(search(ix, 'junko').map((h) => h.href)).toContain('#c-hawaii-creole');
    expect(search(ix, 'east-west').map((h) => h.href)).toContain('#c-world-englishes');
  });

  it('finds people by any part of the name', () => {
    expect(search(ix, 'schmidt')[0]).toMatchObject({ kind: 'person', title: 'Richard Schmidt', href: '#person-richard-schmidt' });
    expect(titles('kach')[0]).toBe('Braj Kachru');
    expect(titles('merrill sw')[0]).toBe('Merrill Swain');
  });

  it('finds terms, courses, pathways, debates and readings', () => {
    expect(search(ix, 'recast')[0]).toMatchObject({ kind: 'term', title: 'recast', href: '#c-corrective-feedback-types' });
    expect(search(ix, 'sls 302')[0]).toMatchObject({ kind: 'course', href: '#course-sls-302' });
    expect(search(ix, 'SLS302').length).toBe(0);
    expect(search(ix, 'teaching english')[0]).toMatchObject({ kind: 'pathway', title: 'Teaching English abroad' });
    const kinds = new Set(search(ix, 'input', 50).map((h) => h.kind));
    expect(kinds.has('concept')).toBe(true);
    expect(kinds.has('debate')).toBe(true);
    expect(search(ix, ix.readings[0].cite.split(' ')[0].replace(/\W/g, ''), 50).some((h) => h.kind === 'reading')).toBe(true);
  });

  it('gives every hit somewhere real to go', () => {
    for (const q of ['a', 'in', 'language', 'test', 'hawaii', 'teach', 's']) {
      for (const h of search(ix, q, 100)) {
        expect(h.href).toMatch(/^#[a-z0-9-]+$/);
        const r = parse(h.href);
        expect(h.href === '#today' ? true : r.name !== 'today', h.href).toBe(true);
        expect(h.sub.length).toBeGreaterThan(0);
        expect(h.score).toBeGreaterThan(0);
      }
    }
  });

  it('respects the limit and is quick enough for every keystroke', () => {
    expect(search(ix, 'e', 5).length).toBeLessThanOrEqual(5);
    expect(search(ix, 'language').length).toBeLessThanOrEqual(12);
    expect(search(ix, 'language', 0)).toEqual([]);
    const t0 = performance.now();
    for (let i = 0; i < 300; i++) search(ix, ['lang', 'hyp', 'test v', 'hawaii', 'feedb'][i % 5]);
    expect((performance.now() - t0) / 300).toBeLessThan(2);
  });

  it('does not match on nothing in particular', () => {
    expect(search(ix, 'zzzzqq')).toEqual([]);
    expect(search(ix, 'xylophone quartet')).toEqual([]);
  });
});
