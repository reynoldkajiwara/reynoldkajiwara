/** Loads content.json and builds every lookup the interface needs. */
import { signal } from '@preact/signals';
import type { ReadonlySignal } from '@preact/signals';
import type { ContentIndex, ContentModule, GlossaryEntry } from './contract';
import { STRAND_IDS } from './types';
import type {
  Concept, Content, Course, Debate, Film, Item, Person, Reading, StrandId, TimelineEvent, Track,
} from './types';
import { sanitizeContent } from './sanitize';
import { fold } from './util';

export { sanitizeContent } from './sanitize';
export type { SanitizeResult } from './sanitize';

/** kebab-case, accent- and ʻokina-insensitive. The same algorithm as scripts/content-lib.mjs slug(). */
export function slug(s: string): string {
  return String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻ'’‘`]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * A lookup table with no inherited keys, so an id taken from a URL (say "constructor" or
 * "__proto__") can only ever find a real record or nothing.
 */
const dict = <T>(): Record<string, T> => Object.create(null) as Record<string, T>;

const byStrand = <T>(make: () => T): Record<StrandId, T> => {
  const out = dict<T>() as Record<StrandId, T>;
  for (const id of STRAND_IDS) out[id] = make();
  return out;
};

function push<T>(map: Record<string, T[]>, key: string, value: T): void {
  (map[key] ||= []).push(value);
}

const list = <T>(x: unknown): T[] => (Array.isArray(x) ? (x as T[]) : []);

/** What an entry is filed under: no leading ʻokina, no leading "the". */
function sortKey(term: string): string {
  return fold(term).replace(/^the (?=\S)/, '');
}

const LEVEL_RANK: Record<Reading['level'], number> = { start: 0, next: 1, deep: 2 };

/** Pure: build the index from a bundle. */
export function indexContent(c: Content): ContentIndex {
  const strands = list<Content['strands'][number]>(c.strands);
  const concepts = list<Concept>(c.concepts);
  const items = list<Item>(c.items);
  const people = list<Person>(c.people);
  const timeline = list<TimelineEvent>(c.timeline);
  const debates = list<Debate>(c.debates);
  const pathways = list<Content['pathways'][number]>(c.pathways);
  const scenarios = list<Content['scenarios'][number]>(c.scenarios);
  const courses = list<Course>(c.courses);
  const readings = list<Reading>(c.readings);
  const films = list<Film>(c.films);
  const tracks = list<Track>(c.tracks);

  const strandById = dict() as ContentIndex['strandById'];
  for (const s of strands) strandById[s.id] = s;

  const conceptById = dict<Concept>();
  const conceptsByStrand = byStrand<Concept[]>(() => []);
  for (const x of concepts) {
    conceptById[x.id] = x;
    (conceptsByStrand[x.strand] ||= []).push(x);
  }
  for (const id of Object.keys(conceptsByStrand) as StrandId[]) {
    conceptsByStrand[id].sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  }

  const itemById = dict<Item>();
  const itemsByConcept = dict<Item[]>();
  for (const x of concepts) itemsByConcept[x.id] = [];
  for (const it of items) {
    itemById[it.id] = it;
    push(itemsByConcept, it.concept, it);
  }

  const personById = dict<Person>();
  for (const p of people) personById[p.id] = p;
  const peopleByConcept = dict<Person[]>();
  for (const x of concepts) {
    const found: Person[] = [];
    for (const name of x.people ?? []) {
      const p = personById[slug(name)];
      if (p && !found.includes(p)) found.push(p);
    }
    for (const p of people) {
      if (list<string>(p.concepts).includes(x.id) && !found.includes(p)) found.push(p);
    }
    peopleByConcept[x.id] = found;
  }

  const pathwayById: ContentIndex['pathwayById'] = dict();
  for (const p of pathways) pathwayById[p.id] = p;

  const debateById = dict<Debate>();
  const debatesByConcept = dict<Debate[]>();
  for (const d of debates) {
    debateById[d.id] = d;
    for (const id of list<string>(d.concepts)) push(debatesByConcept, id, d);
  }

  const scenarioById: ContentIndex['scenarioById'] = dict();
  for (const s of scenarios) scenarioById[s.id] = s;

  const courseBySlug = dict<Course>();
  const coursesByConcept = dict<Course[]>();
  for (const k of courses) {
    courseBySlug[slug(k.code)] = k;
    for (const id of list<string>(k.concepts)) push(coursesByConcept, id, k);
  }

  const unlocks = dict<Concept[]>();
  for (const x of concepts) {
    for (const pre of x.prereqs ?? []) {
      if (conceptById[pre]) push(unlocks, pre, x);
    }
  }

  // Glossary: defined terms first, then titles and other names, which borrow the gist.
  const seen = new Set<string>();
  const glossary: GlossaryEntry[] = [];
  const add = (term: string, def: string, concept: string) => {
    const key = slug(term);
    if (!key || !def || seen.has(key)) return;
    seen.add(key);
    glossary.push({ term, def, concept });
  };
  for (const x of concepts) for (const t of x.terms ?? []) add(t.term, t.def, x.id);
  for (const x of concepts) {
    add(x.title, x.gist, x.id);
    for (const a of x.aka ?? []) add(a, x.gist, x.id);
  }
  glossary.sort(
    (a, b) =>
      sortKey(a.term).localeCompare(sortKey(b.term), 'en', { sensitivity: 'base', numeric: true }) ||
      a.term.localeCompare(b.term, 'en'),
  );

  const readingsByStrand = byStrand<Reading[]>(() => []);
  for (const r of readings) (readingsByStrand[r.strand] ||= []).push(r);
  for (const id of Object.keys(readingsByStrand) as StrandId[]) {
    readingsByStrand[id].sort((a, b) => LEVEL_RANK[a.level] - LEVEL_RANK[b.level] || a.year - b.year);
  }

  const decades = new Map<number, TimelineEvent[]>();
  for (const e of [...timeline].sort((a, b) => a.year - b.year)) {
    const decade = Math.floor(e.year / 10) * 10;
    const bucket = decades.get(decade);
    if (bucket) bucket.push(e);
    else decades.set(decade, [e]);
  }
  const timelineByDecade = [...decades.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([decade, events]) => ({ decade, events }));

  // Films: only those whose pathway, concept or course is in the bundle, shortest first within each.
  // A course film's ref is the course's slug (the id in its route: "sls-302").
  const filmsByRef: ContentIndex['filmsByRef'] = { pathway: dict<Film[]>(), concept: dict<Film[]>(), course: dict<Film[]>() };
  for (const f of films) {
    const known =
      f.kind === 'pathway' ? pathwayById[f.ref] : f.kind === 'concept' ? conceptById[f.ref] : f.kind === 'course' ? courseBySlug[f.ref] : undefined;
    if (known) push(filmsByRef[f.kind], f.ref, f);
  }
  for (const kind of ['pathway', 'concept', 'course'] as const) {
    for (const ref of Object.keys(filmsByRef[kind])) filmsByRef[kind][ref].sort((a, b) => a.seconds - b.seconds);
  }

  // Study tracks, and for each concept the tracks that include it (in track order, each track once).
  const trackById = dict<Track>();
  const tracksByConcept = dict<Track[]>();
  for (const t of tracks) {
    trackById[t.id] = t;
    for (const id of new Set(list<string>(t.concepts))) if (conceptById[id]) push(tracksByConcept, id, t);
  }

  return {
    version: String(c.version ?? ''),
    builtAt: String(c.builtAt ?? ''),
    strands, concepts, items, people, timeline, debates, pathways, scenarios, courses, readings, films, tracks,
    strandById, conceptById, conceptsByStrand, itemById, itemsByConcept, personById, peopleByConcept,
    pathwayById, debateById, debatesByConcept, scenarioById, courseBySlug, coursesByConcept, unlocks,
    glossary, readingsByStrand, timelineByDecade, filmsByRef, trackById, tracksByConcept,
  };
}

const _content = signal<ContentIndex | null>(null);
const _status = signal<'loading' | 'ready' | 'error'>('loading');

/** null until loaded. */
export const content: ReadonlySignal<ContentIndex | null> = _content;
export const contentStatus: ReadonlySignal<'loading' | 'ready' | 'error'> = _status;

let inflight: Promise<void> | null = null;

/** Fetch ./content.json (relative URL), index it, set the signals. Safe to call twice; a call after a failure tries again. */
export function loadContent(): Promise<void> {
  if (_status.peek() === 'ready') return Promise.resolve();
  if (inflight) return inflight;
  _status.value = 'loading';
  inflight = (async () => {
    try {
      const res = await fetch('./content.json');
      if (!res.ok) throw new Error(`content.json answered ${res.status}`);
      const raw: unknown = await res.json();
      const { content: clean, dropped, repaired } = sanitizeContent(raw);
      if (dropped.length || repaired) {
        console.warn(
          `content.json: ${dropped.length} records left out, ${repaired} repaired.` +
            (dropped.length ? `\n  ${dropped.slice(0, 20).join('\n  ')}${dropped.length > 20 ? `\n  and ${dropped.length - 20} more` : ''}` : ''),
        );
      }
      if (clean.strands.length === 0 || clean.concepts.length === 0) {
        throw new Error('content.json has no usable strands or concepts');
      }
      _content.value = indexContent(clean);
      _status.value = 'ready';
    } catch (e) {
      console.error('Could not load content.json', e);
      _status.value = 'error';
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/** For tests and previews: put an already-built bundle in place of the fetch. */
export function setContent(c: Content | null): void {
  _content.value = c ? indexContent(c) : null;
  _status.value = c ? 'ready' : 'loading';
}

({ content, contentStatus, loadContent, indexContent, slug }) satisfies ContentModule;
