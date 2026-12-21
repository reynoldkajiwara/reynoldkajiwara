import { describe, expect, it } from 'vitest';
import type { RouteName } from '../src/lib/contract';
import { href, parse, section } from '../src/lib/router';

const PLAIN: RouteName[] = [
  'today', 'welcome', 'field', 'debates', 'timeline', 'people', 'courses', 'glossary', 'practice',
  'session', 'pathways', 'desk', 'notebook', 'notes', 'library', 'progress', 'prefs', 'about', 'tracks',
];
const WITH_ID: [RouteName, string][] = [
  ['strand', 'learning'], ['c', 'noticing-hypothesis'], ['learn', 'noticing-hypothesis'],
  ['teach', 'input-hypothesis'], ['debate', 'input-enough'], ['person', 'richard-schmidt'],
  ['course', 'sls-302'], ['path', 'language-assessment'], ['ask', 'too-old-to-learn'],
  ['drill', 'assessment'], ['drill', 'weak'], ['drill', 'mixed'], ['drill', 'validity'], ['track', 'assessment-essentials'],
];

describe('router', () => {
  it('round-trips every plain route', () => {
    for (const name of PLAIN) {
      expect(href(name)).toBe(`#${name}`);
      expect(parse(href(name))).toEqual({ name });
    }
  });

  it('round-trips every route that takes an id', () => {
    for (const [name, id] of WITH_ID) {
      expect(href(name, id)).toBe(`#${name}-${id}`);
      expect(parse(href(name, id))).toEqual({ name, id });
    }
  });

  it('keeps the whole id of a pathway drill', () => {
    expect(parse('#drill-path-language-assessment')).toEqual({ name: 'drill', id: 'path-language-assessment' });
    expect(parse(href('drill', 'path-language-assessment'))).toEqual({ name: 'drill', id: 'path-language-assessment' });
  });

  it('writes only hash words made of letters, digits and hyphens', () => {
    expect(href('course', 'SLS 302')).toBe('#course-sls-302');
    expect(href('person', 'Hawaiʻi Mānoa')).toBe('#person-hawaii-manoa');
    for (const [name, id] of WITH_ID) expect(href(name, id)).toMatch(/^#[a-z0-9-]+$/);
    expect(href('c')).toBe('#today');
    expect(href('c', '///')).toBe('#today');
  });

  it('accepts a hash with or without the leading mark, in any case', () => {
    expect(parse('glossary')).toEqual({ name: 'glossary' });
    expect(parse('#Glossary')).toEqual({ name: 'glossary' });
    expect(parse('  #c-validity ')).toEqual({ name: 'c', id: 'validity' });
  });

  it('lets a stale id through, so its screen can say it was not found', () => {
    expect(parse('#strand-nonsense')).toEqual({ name: 'strand', id: 'nonsense' });
    expect(parse('#c-no-such-concept')).toEqual({ name: 'c', id: 'no-such-concept' });
  });

  it('sends anything unknown or hostile to today', () => {
    const hostile: unknown[] = [
      '', '#', '##', '#nope', '#c', '#c-', '#-c', '#/c/validity', '#c=validity',
      '#c-validity?x=1', '#c-validity/..', '#c-<script>alert(1)</script>', '#c-%3Cscript%3E', '#__proto__',
      '#constructor', '#settings', '#sidebar', '#customize', '#upgrade', '#downloads', '#comment-12',
      '#c-validity#again', '#today today', '#c-ʻokina', '#' + 'a'.repeat(5000), '#c-' + 'a-'.repeat(400),
      'javascript:alert(1)', '#c--', null, undefined, 42, {}, [],
    ];
    for (const h of hostile) expect(parse(h as string)).toEqual({ name: 'today' });
  });

  it('never throws and always returns a known route', () => {
    const names = new Set<string>([...PLAIN, ...WITH_ID.map(([n]) => n)]);
    let seed = 7;
    const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const alphabet = 'abc-#/?=%<> ʻāz09_.:';
    for (let i = 0; i < 500; i++) {
      let h = '';
      for (let j = 0; j < Math.floor(rand() * 24); j++) h += alphabet[Math.floor(rand() * alphabet.length)];
      const r = parse(h);
      expect(names.has(r.name)).toBe(true);
      if (r.id !== undefined) expect(r.id).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it('files every route under one of the five tabs', () => {
    expect(section({ name: 'today' })).toBe('today');
    expect(section({ name: 'prefs' })).toBe('today');
    expect(section({ name: 'c', id: 'validity' })).toBe('field');
    expect(section({ name: 'glossary' })).toBe('field');
    expect(section({ name: 'person', id: 'x' })).toBe('field');
    expect(section({ name: 'drill', id: 'weak' })).toBe('practice');
    expect(section({ name: 'session' })).toBe('practice');
    expect(section({ name: 'ask', id: 'x' })).toBe('pathways');
    expect(section({ name: 'course', id: 'sls-302' })).toBe('pathways');
    expect(section({ name: 'library' })).toBe('notebook');
    // Study tracks sit in the Field area, apart from the career pathways.
    expect(section({ name: 'tracks' })).toBe('field');
    expect(section({ name: 'track', id: 'x' })).toBe('field');
    expect(parse('#track-sla-foundations')).toEqual({ name: 'track', id: 'sla-foundations' });
    expect(parse('#tracks')).toEqual({ name: 'tracks' });
    for (const name of PLAIN) expect(['today', 'field', 'practice', 'pathways', 'notebook']).toContain(section({ name }));
  });
});
