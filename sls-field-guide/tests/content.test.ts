import { describe, expect, it } from 'vitest';
import { indexContent, slug } from '../src/lib/content';
import { STRAND_IDS } from '../src/lib/types';
import { fixtureBundle, fixtureIndex, librarySlug } from './helpers/fixture';

const ix = fixtureIndex();

describe('slug', () => {
  it('folds accents, the ʻokina and punctuation', () => {
    expect(slug('Hawaiʻi Creole (Pidgin)')).toBe('hawaii-creole-pidgin');
    expect(slug('Mānoa')).toBe('manoa');
    expect(slug('ʻŌlelo Hawaiʻi')).toBe('olelo-hawaii');
    expect(slug("Kachru's circles")).toBe('kachrus-circles');
    expect(slug('SLS 302')).toBe('sls-302');
    expect(slug('  --i + 1--  ')).toBe('i-1');
  });

  it('agrees with the content scripts on every name in the fixture set', () => {
    const names = [
      ...ix.concepts.flatMap((c) => [c.title, ...(c.aka ?? []), ...(c.people ?? []), ...(c.terms ?? []).map((t) => t.term)]),
      ...ix.people.map((p) => p.name),
      ...ix.courses.map((k) => k.code),
    ];
    expect(names.length).toBeGreaterThan(80);
    for (const n of names) expect(slug(n)).toBe(librarySlug(n));
  });
});

describe('indexContent', () => {
  it('holds the fixture set', () => {
    expect(ix.concepts).toHaveLength(16);
    expect(ix.items).toHaveLength(64);
    expect(ix.people).toHaveLength(8);
    expect(ix.debates).toHaveLength(2);
    expect(ix.pathways).toHaveLength(3);
    expect(ix.scenarios).toHaveLength(5);
    expect(ix.courses).toHaveLength(3);
    expect(ix.readings).toHaveLength(6);
  });

  it('gives every strand a list, in learning order', () => {
    for (const id of STRAND_IDS) {
      const list = ix.conceptsByStrand[id];
      expect(Array.isArray(list)).toBe(true);
      expect(Array.isArray(ix.readingsByStrand[id])).toBe(true);
      for (let i = 1; i < list.length; i++) expect(list[i].order).toBeGreaterThanOrEqual(list[i - 1].order);
      for (const c of list) expect(c.strand).toBe(id);
    }
    expect(STRAND_IDS.reduce((n, id) => n + ix.conceptsByStrand[id].length, 0)).toBe(ix.concepts.length);
    for (const s of ix.strands) expect(ix.strandById[s.id]).toBe(s);
  });

  it('resolves every reference to a real record', () => {
    for (const c of ix.concepts) {
      expect(ix.conceptById[c.id]).toBe(c);
      expect(ix.itemsByConcept[c.id].length).toBeGreaterThanOrEqual(3);
      for (const p of c.prereqs ?? []) {
        expect(ix.conceptById[p], `${c.id} needs ${p}`).toBeTruthy();
        expect(ix.unlocks[p]).toContain(c);
      }
      for (const r of c.related ?? []) expect(ix.conceptById[r]).toBeTruthy();
      for (const p of c.pathways ?? []) expect(ix.pathwayById[p]).toBeTruthy();
      expect(Array.isArray(ix.peopleByConcept[c.id])).toBe(true);
    }
    for (const it of ix.items) {
      expect(ix.itemById[it.id]).toBe(it);
      expect(ix.conceptById[it.concept]).toBeTruthy();
      expect(ix.itemsByConcept[it.concept]).toContain(it);
    }
    for (const d of ix.debates) {
      expect(ix.debateById[d.id]).toBe(d);
      for (const id of d.concepts) expect(ix.debatesByConcept[id]).toContain(d);
    }
    for (const p of ix.pathways) for (const id of p.concepts) expect(ix.conceptById[id]).toBeTruthy();
    for (const s of ix.scenarios) expect(ix.scenarioById[s.id]).toBe(s);
    expect(new Set(ix.items.map((i) => i.id)).size).toBe(ix.items.length);
    expect(new Set(ix.concepts.map((c) => c.id)).size).toBe(ix.concepts.length);
  });

  it('links people to the concepts that name them', () => {
    expect(ix.peopleByConcept['noticing-hypothesis'].map((p) => p.id)).toEqual(['richard-schmidt']);
    expect(ix.peopleByConcept['hawaii-creole']).toEqual([]);
    for (const c of ix.concepts) {
      for (const name of c.people ?? []) {
        const p = ix.personById[slug(name)];
        if (p) expect(ix.peopleByConcept[c.id]).toContain(p);
      }
    }
  });

  it('keys courses by a lower-case code with a hyphen', () => {
    expect(Object.keys(ix.courseBySlug).sort()).toEqual(['sls-302', 'sls-303', 'sls-311']);
    expect(ix.courseBySlug['sls-302'].code).toBe('SLS 302');
    for (const k of ix.courses) for (const id of k.concepts) expect(ix.coursesByConcept[id]).toContain(k);
  });

  it('builds an A to Z glossary of terms, titles and other names', () => {
    const terms = ix.glossary.map((g) => g.term);
    expect(terms).toContain('intake');
    expect(terms).toContain('The Noticing Hypothesis');
    expect(terms).toContain('TBLT');
    const title = ix.glossary.find((g) => g.term === 'The Noticing Hypothesis')!;
    expect(title.def).toBe(ix.conceptById['noticing-hypothesis'].gist);
    expect(title.concept).toBe('noticing-hypothesis');
    const intake = ix.glossary.find((g) => g.term === 'intake')!;
    expect(intake.def).toBe(ix.conceptById['noticing-hypothesis'].terms!.find((t) => t.term === 'intake')!.def);
    for (const g of ix.glossary) {
      expect(ix.conceptById[g.concept]).toBeTruthy();
      expect(g.def.length).toBeGreaterThan(0);
    }
    expect(new Set(terms.map(slug)).size).toBe(terms.length);
  });

  it('files glossary entries without their leading ʻokina or "the"', () => {
    const key = (t: string) => slug(t).replace(/^the-(?=.)/, '');
    const keys = ix.glossary.map((g) => key(g.term));
    for (let i = 1; i < keys.length; i++) {
      expect(keys[i - 1].replace(/-/g, ' ').localeCompare(keys[i].replace(/-/g, ' '), 'en', { numeric: true }), `${keys[i - 1]} before ${keys[i]}`).toBeLessThanOrEqual(0);
    }
    const at = (term: string) => ix.glossary.findIndex((g) => g.term === term);
    expect(at('The Noticing Hypothesis')).toBeGreaterThan(at('native speaker fallacy'));
    expect(at('The Noticing Hypothesis')).toBeLessThan(at('The Output Hypothesis'));
    const extra = indexContent({
      ...fixtureBundle(),
      concepts: [
        { ...ix.concepts[0], id: 'z', title: 'ʻŌlelo Hawaiʻi', aka: [], terms: [] },
        { ...ix.concepts[1], id: 'y', title: 'Zed', aka: [], terms: [] },
        { ...ix.concepts[2], id: 'x', title: 'The Apple', aka: [], terms: [] },
      ],
    });
    expect(extra.glossary.map((g) => g.term)).toEqual(['The Apple', 'ʻŌlelo Hawaiʻi', 'Zed']);
  });

  it('groups the timeline by decade, oldest first', () => {
    let last = -Infinity;
    let count = 0;
    for (const { decade, events } of ix.timelineByDecade) {
      expect(decade % 10).toBe(0);
      expect(decade).toBeGreaterThan(last);
      last = decade;
      expect(events.length).toBeGreaterThan(0);
      for (const e of events) {
        expect(Math.floor(e.year / 10) * 10).toBe(decade);
        count += 1;
      }
    }
    expect(count).toBe(ix.timeline.length);
  });

  it('finds nothing for ids that are really object internals', () => {
    for (const id of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf']) {
      expect(ix.conceptById[id], id).toBeUndefined();
      expect(ix.itemById[id]).toBeUndefined();
      expect(ix.itemsByConcept[id]).toBeUndefined();
      expect(ix.personById[id]).toBeUndefined();
      expect(ix.pathwayById[id]).toBeUndefined();
      expect(ix.debateById[id]).toBeUndefined();
      expect(ix.scenarioById[id]).toBeUndefined();
      expect(ix.courseBySlug[id]).toBeUndefined();
      expect(ix.unlocks[id]).toBeUndefined();
      expect(ix.strandById[id as never]).toBeUndefined();
      expect(ix.conceptsByStrand[id as never]).toBeUndefined();
    }
  });

  it('survives a bundle with parts missing', () => {
    const bare = indexContent({ version: 'x', builtAt: 'y', strands: [], concepts: [] } as never);
    expect(bare.items).toEqual([]);
    expect(bare.glossary).toEqual([]);
    expect(bare.conceptsByStrand.learning).toEqual([]);
    expect(bare.timelineByDecade).toEqual([]);
  });
});
