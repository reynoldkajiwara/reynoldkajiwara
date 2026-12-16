import { describe, expect, it } from 'vitest';
// @ts-ignore A plain .mjs module with no type declarations.
import { validate, instructorNameHits, nameHash, INSTRUCTOR_NAME_HASHES } from '../scripts/content-lib.mjs';
// @ts-ignore A plain .mjs helper with no type declarations.
import { loadFixture } from './helpers/load-fixture.mjs';
import { sanitizeContent } from '../src/lib/content';
import { allDesignations, hasSyllabusDetail } from '../src/lib/courses';
import { search } from '../src/lib/search';
import type { Course } from '../src/lib/types';
import { fixtureBundle, fixtureIndex } from './helpers/fixture';

/**
 * The name check is tested with a made-up name, so no real instructor's name appears in the tests.
 * "Zorblatt" stands in for anyone who teaches an SLS course.
 */
const FAKE = new Set([nameHash('Zorblatt')]);

/** Validate the fixture set after changing its first course (SLS 302); return only that course's messages. */
function check(mutate: (c: any) => void, opts: Record<string, unknown> = {}) {
  const content = loadFixture();
  mutate(content.courses[0]);
  const { errors, warnings } = validate(content, { strict: true, nameHashes: FAKE, ...opts });
  const mine = (x: string) => x.startsWith('course SLS 302');
  return { errors: errors.filter(mine), warnings: warnings.filter(mine) };
}

describe('validate: course syllabus fields', () => {
  it('accepts the fixture courses, with and without the optional fields', () => {
    expect(check(() => {})).toEqual({ errors: [], warnings: [] });
    expect(check((c) => {
      for (const k of ['prereq', 'designations', 'topics', 'theories', 'readings', 'resources', 'faq']) delete c[k];
    })).toEqual({ errors: [], warnings: [] });
  });

  it('rejects an unknown or repeated designation', () => {
    expect(check((c) => (c.designations = ['WI', 'XYZ'])).errors.join()).toMatch(/"XYZ" is not one of/);
    expect(check((c) => (c.designations = ['WI', 'WI'])).errors.join()).toMatch(/duplicate/);
  });

  it('rejects Laulima anywhere in a course, reading citations included', () => {
    expect(check((c) => (c.resources = ['Readings on Laulima'])).errors.join()).toMatch(/Lamakū/);
    expect(check((c) => (c.readings = ['Handouts on Laulima (2024).'])).errors.join()).toMatch(/Lamakū/);
  });

  it('rejects an em dash in a theory', () => {
    expect(check((c) => (c.theories[0].gist = 'Talk helps \u2014 a lot.')).errors.join()).toMatch(/em dash/);
  });

  it('rejects grade weights that do not add up to 100', () => {
    const r = check((c) => (c.assessment = [{ task: 'Paper', weight: 60 }, { task: 'Exam', weight: 30 }]));
    expect(r.errors.join()).toMatch(/add up to 90/);
  });

  it('needs at least two offerings or versions, each with a label', () => {
    expect(check((c) => (c.versions = [{ label: 'Fall 2026 version' }])).errors.join()).toMatch(/at least 2/);
    expect(check((c) => (c.versions = [{ label: 'Earlier version' }, { topics: ['x'] }])).errors.join()).toMatch(/label/);
  });

  it('flags an instructor name in any course field except a reading citation', () => {
    expect(check((c) => (c.topics = ['Topics in Zorblatt\u2019s section'])).errors.join()).toMatch(/"Zorblatt".*never say who teaches/);
    expect(check((c) => (c.faq[0].a = 'Ask Professor Zorblatt.')).errors.join()).toMatch(/"Zorblatt"/);
    expect(check((c) => (c.versions = [{ label: 'Zorblatt version' }, { label: 'Fall 2026 version' }])).errors.join()).toMatch(/"Zorblatt"/);
    // A published work by a faculty member may be cited.
    expect(check((c) => (c.readings = ['Zorblatt, A. (2003). A practicum in example studies. Example Press.']))).toEqual({ errors: [], warnings: [] });
  });

  it('matches names whole and without regard to case or diacritics', () => {
    expect(instructorNameHits('zorblatt and ZÖRBLATT', FAKE)).toEqual(['zorblatt', 'ZÖRBLATT']);
    expect(instructorNameHits('Zorblatts and Zorbla', FAKE)).toEqual([]);
    expect(instructorNameHits(undefined, FAKE)).toEqual([]);
  });

  it('keeps the real list as hashes only', () => {
    expect(INSTRUCTOR_NAME_HASHES.size).toBeGreaterThan(10);
    for (const h of INSTRUCTOR_NAME_HASHES) expect(h).toMatch(/^[0-9a-f]{16}$/);
  });
});

describe('sanitizeContent: course syllabus fields', () => {
  const fresh = (): any => JSON.parse(JSON.stringify(fixtureBundle()));

  it('keeps a course without the optional fields as it is', () => {
    const raw = fresh();
    const r = sanitizeContent(raw);
    expect(r.content.courses[2]).toBe(raw.courses[2]);
    expect(r.content.courses[2]).not.toHaveProperty('topics');
  });

  it('cleans broken optional fields and keeps the course', () => {
    const raw = fresh();
    const c = raw.courses[0];
    c.prereq = 7;
    c.designations = ['WI', 'nope', 'WI', 3];
    c.topics = 'not a list';
    c.theories = [{ name: 'Kept', gist: 'Has both.' }, { name: 'No gist' }, 'x'];
    c.faq = [{ q: 'Q?', a: 'A.' }, { q: 'No answer' }];
    c.offerings = [{ label: 'Kept', topics: ['a', 2] }, { title: 'No label' }];
    c.versions = { label: 'not a list' };
    const r = sanitizeContent(raw);
    expect(r.dropped).toEqual([]);
    const out = r.content.courses[0];
    expect(out.prereq).toBeUndefined();
    expect(out.designations).toEqual(['WI']);
    expect(out.topics).toEqual([]);
    expect(out.theories).toEqual([{ name: 'Kept', gist: 'Has both.' }]);
    expect(out.faq).toEqual([{ q: 'Q?', a: 'A.' }]);
    expect(out.offerings).toEqual([{ label: 'Kept', topics: ['a'] }]);
    expect(out.versions).toEqual([]);
  });
});

describe('course helpers and search', () => {
  const ix = fixtureIndex();

  it('collects designations from the course and its versions, once each', () => {
    const c = { ...ix.courseBySlug['sls-303'], versions: [{ label: 'A', designations: ['WI', 'O'] }, { label: 'B' }] } as Course;
    expect(allDesignations(c)).toEqual(['WI', 'O']);
  });

  it('knows when a course has syllabus detail to show', () => {
    expect(hasSyllabusDetail(ix.courseBySlug['sls-302'])).toBe(true);
    expect(hasSyllabusDetail(ix.courseBySlug['sls-303'])).toBe(true);
    expect(hasSyllabusDetail(ix.courseBySlug['sls-311'])).toBe(false);
  });

  it('finds a course by a syllabus topic or a version topic', () => {
    expect(search(ix, 'corrective feedback').map((h) => h.title)).toContain('SLS 302 Second Language Learning');
    expect(search(ix, 'total physical response').map((h) => h.title)).toContain('SLS 303 Second Language Teaching');
  });
});
