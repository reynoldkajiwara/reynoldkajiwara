import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { indexContent, sanitizeContent } from '../src/lib/content';
import type { Content } from '../src/lib/types';
import { fixtureBundle } from './helpers/fixture';

/** A fresh, writable copy of the fixture bundle, as JSON would deliver it. */
const fresh = (): any => JSON.parse(JSON.stringify(fixtureBundle()));
const run = (raw: unknown) => sanitizeContent(raw);
const ids = (xs: { id?: string }[]) => xs.map((x) => x.id);
const firstOfType = (c: any, type: string) => c.items.findIndex((i: any) => i.type === type);

describe('sanitizeContent: valid content', () => {
  it('passes the fixture through with nothing dropped or repaired, and indexes identically', () => {
    const raw = fresh();
    const r = run(raw);
    expect(r.dropped).toEqual([]);
    expect(r.repaired).toBe(0);
    for (const k of ['strands', 'concepts', 'items', 'people', 'timeline', 'debates', 'pathways', 'scenarios', 'courses', 'readings']) {
      expect((r.content as any)[k]).toHaveLength(raw[k].length);
      // Valid records are not copied.
      (r.content as any)[k].forEach((x: unknown, i: number) => expect(x).toBe(raw[k][i]));
    }
    expect(JSON.stringify(indexContent(r.content))).toBe(JSON.stringify(indexContent(fresh() as Content)));
  });
});

describe('sanitizeContent: drop rules', () => {
  const dropsOne = (mutate: (c: any) => void, kind: string, reason: RegExp) => {
    const c = fresh();
    mutate(c);
    const r = run(c);
    expect(r.dropped.some((d) => d.startsWith(`${kind} `) && reason.test(d)), r.dropped.join(' | ')).toBe(true);
    return r;
  };

  it('a record with no id, or an empty one', () => {
    const r = dropsOne((c) => delete c.concepts[0].id, 'concept', /no id/);
    expect(r.content.concepts).toHaveLength(fresh().concepts.length - 1);
    dropsOne((c) => (c.people[0].id = '  '), 'person', /no id/);
    dropsOne((c) => (c.debates[0].id = 7), 'debate', /no id/);
  });

  it('a course with no code', () => {
    dropsOne((c) => delete c.courses[0].code, 'course', /no id/);
  });

  it('a record whose id the progress store will not save under', () => {
    dropsOne((c) => (c.concepts[0].id = '__proto__'), 'concept', /reserved id/);
    dropsOne((c) => (c.concepts[0].id = 'constructor'), 'concept', /reserved id/);
    dropsOne((c) => (c.items[0].id = 'prototype'), 'item', /reserved id/);
    dropsOne((c) => (c.courses[0].code = '__proto__'), 'course', /reserved id/);
  });

  it('a record without the text its heading shows', () => {
    dropsOne((c) => delete c.concepts[0].title, 'concept', /no title/);
    dropsOne((c) => delete c.people[0].name, 'person', /no name/);
    dropsOne((c) => (c.debates[0].question = ''), 'debate', /no question/);
    dropsOne((c) => (c.scenarios[0].ask = null), 'scenario', /no question asked/);
    dropsOne((c) => (c.readings[0].cite = 3), 'reading', /no citation/);
    dropsOne((c) => (c.pathways[0].title = []), 'pathway', /no title/);
    dropsOne((c) => delete c.timeline[0].title, 'event', /no title/);
    dropsOne((c) => delete c.courses[0].title, 'course', /no title/);
    dropsOne((c) => delete c.strands[0].title, 'strand', /no title/);
  });

  it('an unknown strand, where the type needs one', () => {
    dropsOne((c) => (c.strands[0].id = 'cooking'), 'strand', /not a known strand/);
    dropsOne((c) => (c.concepts[0].strand = 'cooking'), 'concept', /no known strand/);
    dropsOne((c) => (c.debates[0].strand = null), 'debate', /no known strand/);
    dropsOne((c) => (c.timeline[0].strand = 'x'), 'event', /no known strand/);
    dropsOne((c) => (c.readings[0].strand = 'x'), 'reading', /no known strand/);
  });

  it('concepts in a strand that was dropped go too', () => {
    const c = fresh();
    const strand = c.strands[0].id;
    delete c.strands[0].title;
    const r = run(c);
    expect(r.content.concepts.some((x) => x.strand === strand)).toBe(false);
  });

  it('items of an unknown type, or without what their type needs', () => {
    dropsOne((c) => (c.items[0].type = 'essay'), 'item', /unknown type/);
    dropsOne((c) => delete c.items[0].prompt, 'item', /no prompt/);
    dropsOne((c) => (c.items[firstOfType(c, 'mcq')].choices = ['a', 'b', 'c']), 'item', /4 choices/);
    dropsOne((c) => (c.items[firstOfType(c, 'mcq')].choices = ['a', 'b', 'c', 4]), 'item', /4 choices/);
    dropsOne((c) => (c.items[firstOfType(c, 'mcq')].answer = 4), 'item', /out of range/);
    dropsOne((c) => (c.items[firstOfType(c, 'mcq')].answer = 1.5), 'item', /out of range/);
    dropsOne((c) => (c.items[firstOfType(c, 'tf')].answer = 'true'), 'item', /true or false/);
    dropsOne((c) => (c.items[firstOfType(c, 'cloze')].prompt = 'No blank here'), 'item', /no blank/);
    dropsOne((c) => (c.items[firstOfType(c, 'cloze')].answers = [1, null]), 'item', /no accepted answers/);
    dropsOne((c) => delete c.items[firstOfType(c, 'recall')].answer, 'item', /model answer/);
    dropsOne((c) => (c.items[firstOfType(c, 'recall')].points = 'x'), 'item', /no points/);
    dropsOne((c) => (c.items[firstOfType(c, 'match')].pairs = [['a', 'b'], ['c']]), 'item', /pairs/);
    dropsOne((c) => (c.items[firstOfType(c, 'order')].sequence = null), 'item', /sequence/);
  });

  it('items whose concept does not exist, or was dropped', () => {
    dropsOne((c) => (c.items[0].concept = 'no-such-concept'), 'item', /concept does not exist/);
    const c = fresh();
    const gone = c.concepts[0].id;
    delete c.concepts[0].title;
    const r = run(c);
    expect(r.content.items.some((i) => i.concept === gone)).toBe(false);
  });

  it('a debate with fewer than 2 usable positions', () => {
    dropsOne((c) => (c.debates[0].positions = null), 'debate', /fewer than 2/);
    dropsOne((c) => (c.debates[0].positions = [c.debates[0].positions[0], null, { claim: 'no label' }]), 'debate', /fewer than 2/);
  });

  it('records that are not records', () => {
    const c = fresh();
    c.concepts[1] = null;
    c.people[0] = 'a string';
    c.items[0] = [1, 2];
    const r = run(c);
    expect(r.dropped).toEqual(expect.arrayContaining(['concept #1: not a record', 'person #0: not a record', 'item #0: not a record']));
  });

  it('keeps the first of duplicate ids', () => {
    const c = fresh();
    const twin = { ...c.concepts[1], id: c.concepts[0].id, title: 'The twin' };
    c.concepts.push(twin);
    const r = run(c);
    expect(r.dropped).toContain(`concept ${c.concepts[0].id}: duplicate id`);
    expect(r.content.concepts.filter((x) => x.id === c.concepts[0].id).map((x) => x.title)).toEqual([c.concepts[0].title]);
  });
});

describe('sanitizeContent: repair rules', () => {
  it('a pathway with an unknown family gets a known one, so the lists still show it', () => {
    const c = fresh();
    c.pathways[0].family = 'cooking';
    const r = run(c);
    expect(r.dropped).toEqual([]);
    expect(r.repaired).toBe(1);
    expect(r.content.pathways[0].family).toBe('serve');
    expect(indexContent(r.content).pathways.map((p) => p.id)).toContain(c.pathways[0].id);
  });

  it('list fields become lists, with entries of the wrong type removed', () => {
    const c = fresh();
    c.concepts[0].explain = 'one paragraph as a string';
    c.concepts[1].explain = ['fine', 3, null];
    c.concepts[2].aka = 'x';
    c.concepts[3].sources = [null, { cite: 'A. (2000). B.', kind: 'zine' }, { kind: 'book' }];
    c.concepts[4].misconceptions = [{ myth: 'm' }, { myth: 'm', reality: 'r' }];
    c.concepts[5].terms = 'none';
    delete c.people[0].concepts;
    c.pathways[0].links = [{ label: 'x' }, 7];
    c.pathways[0].titles = null;
    c.pathways[0].draws = ['learning', 'cooking'];
    c.scenarios[0].points = [1, 'a point'];
    c.debates[0].positions[0].voices = 'Someone';
    c.debates[0].sources = { cite: 'x' };
    const r = run(c);
    expect(r.dropped).toEqual([]);
    const k = r.content;
    expect(k.concepts[0].explain).toEqual([]);
    expect(k.concepts[1].explain).toEqual(['fine']);
    expect(k.concepts[2].aka).toEqual([]);
    expect(k.concepts[3].sources).toEqual([{ cite: 'A. (2000). B.', kind: 'article' }]);
    expect(k.concepts[4].misconceptions).toEqual([{ myth: 'm', reality: 'r' }]);
    expect(k.concepts[5].terms).toEqual([]);
    expect(k.people[0].concepts).toEqual([]);
    expect(k.pathways[0].links).toEqual([]);
    expect(k.pathways[0].titles).toEqual([]);
    expect(k.pathways[0].draws).toEqual(['learning']);
    expect(k.scenarios[0].points).toEqual(['a point']);
    expect(k.debates[0].positions[0].voices).toEqual([]);
    expect(k.debates[0].sources).toEqual([]);
    expect(r.repaired).toBe(10);
  });

  it('optional fields of the wrong type are removed; body text of the wrong type becomes empty', () => {
    const c = fresh();
    c.concepts[0].hawaii = 42;
    c.concepts[0].manoa = ['not', 'text'];
    c.concepts[0].gist = { not: 'text' };
    c.people[0].years = 1950;
    c.people[0].manoa = 'yes';
    c.pathways[0].growth = [];
    const r = run(c);
    expect('hawaii' in r.content.concepts[0]).toBe(false);
    expect('manoa' in r.content.concepts[0]).toBe(false);
    expect(r.content.concepts[0].gist).toBe('');
    expect('years' in r.content.people[0]).toBe(false);
    expect('manoa' in r.content.people[0]).toBe(false);
    expect('growth' in r.content.pathways[0]).toBe(false);
  });

  it('a concept with no usable explain paragraphs keeps an empty list', () => {
    const c = fresh();
    c.concepts[0].explain = [null, 5];
    const r = run(c);
    expect(r.content.concepts[0].id).toBe(c.concepts[0].id);
    expect(r.content.concepts[0].explain).toEqual([]);
  });

  it('a year given as a numeric string becomes a number; any other year drops the event', () => {
    const c = fresh();
    c.timeline[0].year = String(c.timeline[0].year);
    c.timeline[1].year = 'long ago';
    const r = run(c);
    expect(r.content.timeline[0].year).toBe(Number(c.timeline[0].year));
    expect(r.dropped).toContain(`event ${c.timeline[1].id}: no year`);
  });

  it('does not change the input', () => {
    const c = fresh();
    c.concepts[0].explain = 'x';
    const before = JSON.stringify(c);
    run(c);
    expect(JSON.stringify(c)).toBe(before);
  });
});

describe('sanitizeContent: references', () => {
  it('removes references to dropped and unknown records', () => {
    const c = fresh();
    const gone = c.concepts[0].id;
    delete c.concepts[0].title;
    c.concepts[1].prereqs = [gone, 'no-such', c.concepts[1].id, c.concepts[2].id];
    c.concepts[1].related = [gone];
    c.concepts[1].pathways = ['no-such-pathway', c.pathways[0].id];
    c.people[0].concepts = [gone, c.concepts[2].id];
    c.debates[0].concepts = [gone];
    c.pathways[0].concepts = [gone, 'nope'];
    c.scenarios[0].concepts = [gone];
    c.scenarios[0].pathways = ['nope'];
    c.courses[0].concepts = [gone];
    c.timeline[0].concepts = [gone];
    const r = run(c).content;
    const x = r.concepts.find((k) => k.id === c.concepts[1].id)!;
    expect(x.prereqs).toEqual([c.concepts[2].id]);
    expect(x.related).toEqual([]);
    expect(x.pathways).toEqual([c.pathways[0].id]);
    expect(r.people[0].concepts).toEqual([c.concepts[2].id]);
    expect(r.debates[0].concepts).toEqual([]);
    expect(r.pathways[0].concepts).toEqual([]);
    expect(r.scenarios[0].concepts).toEqual([]);
    expect(r.scenarios[0].pathways).toEqual([]);
    expect(r.courses[0].concepts).toEqual([]);
    expect(r.timeline[0].concepts).toEqual([]);
    expect(() => indexContent(run(c).content)).not.toThrow();
  });

  it('keeps an item\'s contrasts to known concepts and drops the rest', () => {
    const c = fresh();
    const i = c.items.findIndex((x: any) => x.concept === c.concepts[1].id);
    const j = c.items.findIndex((x: any) => x.concept === c.concepts[2].id);
    const k = c.items.findIndex((x: any) => x.concept === c.concepts[3].id);
    c.items[i].contrasts = [c.concepts[2].id, 'no-such', c.concepts[1].id, 7];
    c.items[j].contrasts = ['no-such'];
    c.items[k].contrasts = [c.concepts[0].id];
    const r = run(c);
    expect(r.dropped).toEqual([]);
    const byId = (id: string) => r.content.items.find((x) => x.id === id)!;
    // Unknown ids, its own concept and non-text entries go; known ones stay.
    expect(byId(c.items[i].id).contrasts).toEqual([c.concepts[2].id]);
    // Nothing left: the item becomes an ordinary one.
    expect('contrasts' in byId(c.items[j].id)).toBe(false);
    // A valid list is passed through untouched.
    expect(byId(c.items[k].id)).toBe(c.items[k]);
  });
});

describe('sanitizeContent: hostile input', () => {
  const collections = ['strands', 'concepts', 'items', 'people', 'timeline', 'debates', 'pathways', 'scenarios', 'courses', 'readings'];

  it.each([null, undefined, [], 'x', 5, true, {}])('never throws on %j, and returns empty lists', (raw) => {
    const r = run(raw);
    for (const k of collections) expect((r.content as any)[k]).toEqual([]);
    expect(() => indexContent(r.content)).not.toThrow();
  });

  it('an object with every collection set to a number', () => {
    const raw = Object.fromEntries(collections.map((k) => [k, 5]));
    const r = run(raw);
    for (const k of collections) expect((r.content as any)[k]).toEqual([]);
  });

  it('ids such as toString are ordinary ids; __proto__ and constructor are dropped, and links to them pruned', () => {
    const c = fresh();
    c.concepts[0].id = '__proto__';
    c.concepts[1].id = 'toString';
    c.concepts[2].prereqs = ['__proto__', 'toString', 'hasOwnProperty'];
    const r = run(JSON.parse(JSON.stringify(c)));
    expect(ids(r.content.concepts)).not.toContain('__proto__');
    expect(ids(r.content.concepts)).toContain('toString');
    expect(r.content.concepts.find((x) => x.id === c.concepts[2].id)?.prereqs).toEqual(['toString']);
    const ix = indexContent(r.content);
    expect(ix.conceptById['toString']?.title).toBe(c.concepts[1].title);
    expect(ix.conceptById['__proto__']).toBeUndefined();
    expect(ix.conceptById['hasOwnProperty']).toBeUndefined();
    expect(({} as any).title).toBeUndefined();
  });

  it('a 5,000-entry list of junk, quickly', () => {
    const junk: unknown[] = [];
    const kinds = [null, 1, 'x', [], {}, { id: 1 }, { id: 'a', title: 2 }, { id: 'b', strand: {} }, { id: 'c', positions: 'x' }, { id: '__proto__' }];
    for (let i = 0; i < 5000; i++) junk.push(kinds[i % kinds.length]);
    const raw = Object.fromEntries(collections.map((k) => [k, junk]));
    const t = performance.now();
    const r = run(raw);
    expect(performance.now() - t).toBeLessThan(500);
    for (const k of collections) expect((r.content as any)[k]).toEqual([]);
    expect(r.dropped.length).toBe(5000 * collections.length);
  });

  it('deeply wrong shapes inside otherwise good records', () => {
    const c = fresh();
    c.concepts[0].sources = { 0: 'x' };
    c.concepts[0].terms = [[], 'x', { term: {}, def: [] }];
    c.items[0].pairs = { a: 1 };
    c.debates[0].positions = [{ label: 'A', claim: 'a', voices: [{}, 'ok'] }, { label: 'B', claim: 'b', evidence: 9 }];
    c.pathways[0].links = 'http://x';
    expect(() => indexContent(run(c).content)).not.toThrow();
    const d = run(c).content.debates[0];
    expect(d.positions[0].voices).toEqual(['ok']);
    expect(d.positions[1].evidence).toBe('');
  });
});

describe('loadContent with malformed records', () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads the rest, and warns once with a summary line and the details', async () => {
    const bad = fresh();
    bad.debates[0].positions = null;
    delete bad.people[0].name;
    bad.items[0].type = 'essay';
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => bad })));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const c = await import('../src/lib/content');
    await c.loadContent();
    expect(c.contentStatus.value).toBe('ready');
    expect(c.content.value!.debateById[bad.debates[0].id]).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    const text = String(warn.mock.calls[0][0]);
    expect(text.split('\n')[0]).toMatch(/^content\.json: 3 records left out/);
    expect(text.split('\n')).toHaveLength(4);
    expect(error).not.toHaveBeenCalled();
  });

  it('ends in the error state when no strands or concepts survive', async () => {
    const bad = fresh();
    bad.strands = null;
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => bad })));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const c = await import('../src/lib/content');
    await c.loadContent();
    expect(c.contentStatus.value).toBe('error');
    expect(c.content.value).toBeNull();
  });

  it('caps the details at 20', async () => {
    const bad = fresh();
    bad.items = bad.items.map(() => null);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => bad })));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const c = await import('../src/lib/content');
    await c.loadContent();
    const lines = String(warn.mock.calls[0][0]).split('\n');
    expect(lines).toHaveLength(22);
    expect(lines[21]).toMatch(/and \d+ more/);
  });
});
