/**
 * Test helpers: the fixture content set, built the way scripts/build-content.mjs builds the real
 * bundle, plus small builders for learner state. Tests read tests/fixtures/content directly, so
 * they do not depend on whatever public/content.json happens to hold.
 */
// @ts-ignore A plain .mjs helper with no type declarations.
import { loadFixture, slug as libSlug, STRAND_IDS as LIB_STRANDS } from './load-fixture.mjs';
import type { ContentIndex } from '../../src/lib/contract';
import { indexContent } from '../../src/lib/content';
import { defaultState } from '../../src/lib/store';
import type { CardState, Concept, Content, Item, Person, UserState } from '../../src/lib/types';

export const librarySlug: (s: string) => string = libSlug;

/** The same shaping scripts/build-content.mjs applies before it writes content.json. */
export function fixtureBundle(): Content {
  const c = loadFixture() as Omit<Content, 'version' | 'builtAt'>;
  const conceptIds = new Set(c.concepts.map((x) => x.id));
  const pathwayIds = new Set(c.pathways.map((x) => x.id));
  const keep = (ids?: string[]) => (ids ?? []).filter((id) => conceptIds.has(id));
  const rank = Object.fromEntries((LIB_STRANDS as string[]).map((s, i) => [s, i]));
  const concepts: Concept[] = c.concepts
    .map((x) => ({
      ...x,
      prereqs: keep(x.prereqs).filter((id) => id !== x.id),
      related: keep(x.related).filter((id) => id !== x.id),
      pathways: (x.pathways ?? []).filter((id) => pathwayIds.has(id)),
    }))
    .sort((a, b) => rank[a.strand] - rank[b.strand] || a.order - b.order);
  const items: Item[] = c.items.filter((i) => conceptIds.has(i.concept));
  const peopleById = new Map<string, Person>(c.people.map((p) => [p.id, { ...p, concepts: [...(p.concepts ?? [])] }]));
  for (const x of concepts) {
    for (const name of x.people ?? []) {
      const p = peopleById.get(libSlug(name));
      if (p && !p.concepts.includes(x.id)) p.concepts.push(x.id);
    }
  }
  const pathways = c.pathways.map((p) => ({ ...p, concepts: keep(p.concepts) }));
  for (const p of pathways) {
    for (const id of p.concepts) {
      const x = concepts.find((k) => k.id === id);
      if (x && !x.pathways!.includes(p.id)) x.pathways!.push(p.id);
    }
  }
  return {
    version: 'fixture',
    builtAt: '2026-11-27',
    strands: c.strands,
    concepts,
    items,
    people: [...peopleById.values()].map((p) => ({ ...p, concepts: keep(p.concepts) })),
    timeline: [...c.timeline].map((t) => ({ ...t, concepts: keep(t.concepts) })).sort((a, b) => a.year - b.year),
    debates: c.debates.map((d) => ({ ...d, concepts: keep(d.concepts) })),
    pathways,
    scenarios: c.scenarios.map((s) => ({ ...s, concepts: keep(s.concepts), pathways: (s.pathways ?? []).filter((id) => pathwayIds.has(id)) })),
    courses: c.courses.map((x) => ({ ...x, concepts: keep(x.concepts) })),
    readings: c.readings,
    films: [],
    tracks: c.tracks.map((t) => ({ ...t, concepts: [...new Set(keep(t.concepts))] })),
  };
}

let cached: ContentIndex | null = null;
export function fixtureIndex(): ContentIndex {
  return (cached ??= indexContent(fixtureBundle()));
}

/** Local noon on 27 November 2026: far from midnight, so day arithmetic is unambiguous. */
export const NOW = new Date(2026, 10, 27, 12, 0, 0);
export const DAY_MS = 86_400_000;

export function card(over: Partial<CardState> & { lapsed?: number } = {}): CardState {
  return { stability: 3, difficulty: 5, due: 0, last: 0, reps: 1, lapses: 0, at: 1, ...over };
}

/** A fresh state with these concepts marked learned at the given time. */
export function stateWith(learned: string[] = [], at: number = NOW.getTime() - 10 * DAY_MS): UserState {
  const s = defaultState();
  for (const id of learned) s.concepts[id] = { seen: at, learned: at, at };
  return s;
}

/** Give every item of these concepts a card. */
export function withCards(ix: ContentIndex, s: UserState, conceptIds: string[], over: Partial<CardState> & { lapsed?: number }): UserState {
  const cards = { ...s.cards };
  for (const id of conceptIds) for (const it of ix.itemsByConcept[id] ?? []) cards[it.id] = card(over);
  return { ...s, cards };
}
