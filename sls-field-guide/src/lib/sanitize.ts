/**
 * The app's own safety net for content.json. scripts/validate-content.mjs keeps bad records out of
 * bundles built through the scripts; this keeps the app standing when one gets through anyway.
 *
 * sanitizeContent() takes whatever JSON arrived and returns a bundle every screen can trust:
 *   dropped   a record without what the app cannot do without (an id, the text its headings show,
 *             a known strand, a playable item shape, a concept that exists)
 *   repaired  a record whose optional or list fields are malformed: lists become lists, entries of
 *             the wrong type are removed, optional fields of the wrong type are removed
 *   pruned    references to records that are gone or never existed
 *
 * It never throws. Valid records are passed through as they are (not copied), so it stays cheap
 * on a full bundle; a record is copied only when something in it has to change.
 */
import { DESIGNATIONS, STRAND_IDS, WATCH_HOSTS } from './types';
import type { Content, Item } from './types';

type Rec = Record<string, unknown>;

export interface SanitizeResult {
  content: Content;
  /** One short line per dropped record: "<kind> <id or #index>: <reason>". */
  dropped: string[];
  /** How many records were kept with something fixed. */
  repaired: number;
}

const isRec = (x: unknown): x is Rec => typeof x === 'object' && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
/** A string with something in it: what a heading needs. */
const hasText = (x: unknown): x is string => typeof x === 'string' && x.trim() !== '';

const STRANDS: ReadonlySet<string> = new Set(STRAND_IDS);
const DESIGNATION_CODES: ReadonlySet<string> = new Set(DESIGNATIONS);
const ITEM_TYPES: ReadonlySet<string> = new Set(['mcq', 'tf', 'cloze', 'recall', 'match', 'order']);
const BLANK = /___+/;
/**
 * Ids the progress store refuses to save under (UNSAFE_KEYS in store.ts). A record with one would
 * show, but nothing learned or answered on it could ever be kept, so it is dropped instead.
 */
const RESERVED: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

/** Copies the record the first time something has to change, and not before. */
class Patch {
  out: Rec;
  changed = false;
  constructor(readonly src: Rec) {
    this.out = src;
  }
  set(k: string, v: unknown): void {
    if (!this.changed) {
      this.out = { ...this.src };
      this.changed = true;
    }
    if (v === undefined) delete this.out[k];
    else this.out[k] = v;
  }
  get(k: string): unknown {
    return this.out[k];
  }
  /** A required string the screens print as body text: '' when it is not a string. */
  text(k: string): void {
    if (!isStr(this.out[k])) this.set(k, '');
  }
  /** An optional string: removed when it is not a string. */
  optText(k: string): void {
    const v = this.out[k];
    if (v !== undefined && !isStr(v)) this.set(k, undefined);
  }
  optBool(k: string): void {
    const v = this.out[k];
    if (v !== undefined && typeof v !== 'boolean') this.set(k, undefined);
  }
  oneOf<T>(k: string, allowed: readonly T[], fallback: T): void {
    if (!allowed.includes(this.out[k] as T)) this.set(k, fallback);
  }
  /** A list field. Optional lists stay absent when absent; anything else not a list becomes []. */
  list(k: string, clean: (v: unknown) => unknown[], optional = false): void {
    const v = this.out[k];
    if (optional && v === undefined) return;
    const c = clean(v);
    if (c !== v) this.set(k, c);
  }
}

/** The same array when every entry is a string; otherwise a new one without the others. */
function strList(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  for (const x of v) if (!isStr(x)) return v.filter(isStr);
  return v as string[];
}

/** Each entry fixed by `fix` (null drops it). The same array when nothing changed. */
function recList(v: unknown, fix: (r: Rec) => Rec | null): Rec[] {
  if (!Array.isArray(v)) return [];
  let out: Rec[] | null = null;
  for (let i = 0; i < v.length; i++) {
    const x: unknown = v[i];
    const y = isRec(x) ? fix(x) : null;
    if ((y === null || y !== x) && !out) out = (v as Rec[]).slice(0, i);
    if (out && y) out.push(y);
  }
  return out ?? (v as Rec[]);
}

/** Keep only ids in `known` (and not `self`). The same array when nothing goes. */
function keepKnown(v: unknown, known: ReadonlySet<string>, self?: string): string[] {
  const xs = strList(v);
  for (const id of xs) if (!known.has(id) || id === self) return xs.filter((x) => known.has(x) && x !== self);
  return xs;
}

/** A number, or a string that is one ("1990"); otherwise undefined. */
function num(x: unknown): number | undefined {
  if (typeof x === 'number') return Number.isFinite(x) ? x : undefined;
  if (typeof x === 'string' && x.trim() !== '') {
    const n = Number(x);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

const SOURCE_KINDS = ['book', 'article', 'chapter', 'report', 'web'] as const;

function fixSource(r: Rec): Rec | null {
  if (!hasText(r.cite)) return null;
  const p = new Patch(r);
  p.oneOf('kind', SOURCE_KINDS, 'article');
  if (r.year !== undefined) {
    const y = num(r.year);
    if (y !== r.year) p.set('year', y);
  }
  p.optText('url');
  return p.out;
}
const sources = (v: unknown) => recList(v, fixSource);

/** Whether `url` is an https address on one of the Watch hosts (or a subdomain of one, such as www.youtube.com). */
export function isWatchUrl(url: unknown): boolean {
  if (!isStr(url) || !/^https:\/\/\S+$/.test(url)) return false;
  let host: string;
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
    host = u.hostname.toLowerCase();
  } catch {
    return false;
  }
  return WATCH_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
}

/** A Watch link: kept with a title, a maker and an allowed https address; a bad running time is removed. */
function fixWatch(r: Rec): Rec | null {
  if (!hasText(r.title) || !hasText(r.by) || !isWatchUrl(r.url)) return null;
  const m = r.minutes;
  if (m === undefined || (Number.isInteger(m) && (m as number) > 0 && (m as number) <= 600)) return r;
  const p = new Patch(r);
  p.set('minutes', undefined);
  return p.out;
}
/** At most three Watch links, each one fixed or dropped. */
const watchList = (v: unknown) => {
  const xs = recList(v, fixWatch);
  return xs.length > 3 ? xs.slice(0, 3) : xs;
};

const pairOf = (a: string, b: string) => (r: Rec): Rec | null => (isStr(r[a]) && isStr(r[b]) ? r : null);

// ───────────────────────── one record of each kind ─────────────────────────
// Each returns the record to keep (the same object when nothing changed) or a reason to drop it.

type Fixed = Rec | string;

function fixStrand(r: Rec): Fixed {
  if (!STRANDS.has(r.id as string)) return 'not a known strand';
  if (!hasText(r.title)) return 'no title';
  const p = new Patch(r);
  if (!hasText(r.short)) p.set('short', r.title);
  p.text('blurb');
  p.text('question');
  p.oneOf('domain', [undefined, 'learning', 'analysis', 'pedagogy', 'research', 'use'], undefined);
  return p.out;
}

function fixConcept(r: Rec, strands: ReadonlySet<string>): Fixed {
  if (!hasText(r.title)) return 'no title';
  if (!strands.has(r.strand as string)) return 'no known strand';
  const p = new Patch(r);
  p.oneOf('tier', ['core', 'extended'], 'extended');
  if (num(r.order) !== r.order) p.set('order', num(r.order) ?? 999);
  for (const k of ['gist', 'example', 'whyItMatters', 'sayIt']) p.text(k);
  p.list('explain', strList);
  p.list('sources', sources);
  p.list('aka', strList, true);
  p.list('people', strList, true);
  p.list('prereqs', strList, true);
  p.list('related', strList, true);
  p.list('pathways', strList, true);
  p.list('misconceptions', (v) => recList(v, pairOf('myth', 'reality')), true);
  p.list('terms', (v) => recList(v, pairOf('term', 'def')), true);
  p.optText('inClass');
  p.list('watch', watchList, true);
  if (Array.isArray(p.get('watch')) && !(p.get('watch') as unknown[]).length) p.set('watch', undefined);
  p.optText('hawaii');
  p.optText('manoa');
  p.oneOf('confidence', ['high', 'medium'], 'medium');
  return p.out;
}

/** Why an item cannot be played, or null when it can. Also used by the item player as a last check. */
export function itemProblem(r: unknown): string | null {
  if (!isRec(r)) return 'not a record';
  if (!ITEM_TYPES.has(r.type as string)) return 'unknown type';
  if (!hasText(r.prompt)) return 'no prompt';
  switch (r.type) {
    case 'mcq': {
      const c = r.choices;
      if (!Array.isArray(c) || c.length !== 4 || !c.every(isStr)) return 'needs 4 choices';
      if (!Number.isInteger(r.answer) || (r.answer as number) < 0 || (r.answer as number) > 3) return 'answer out of range';
      return null;
    }
    case 'tf':
      return typeof r.answer === 'boolean' ? null : 'answer is not true or false';
    case 'cloze':
      if (!BLANK.test(r.prompt as string)) return 'prompt has no blank';
      return strList(r.answers).length > 0 ? null : 'no accepted answers';
    case 'recall':
      if (!isStr(r.answer)) return 'no model answer';
      return strList(r.points).length > 0 ? null : 'no points';
    case 'match': {
      const pairs = r.pairs;
      const ok = (x: unknown) => Array.isArray(x) && x.length === 2 && isStr(x[0]) && isStr(x[1]);
      return Array.isArray(pairs) && pairs.length >= 2 && pairs.every(ok) ? null : 'pairs are not pairs of text';
    }
    case 'order': {
      const s = r.sequence;
      return Array.isArray(s) && s.length >= 2 && s.every(isStr) ? null : 'sequence is not a list of text';
    }
    default:
      return 'unknown type';
  }
}

function fixItem(r: Rec, concepts: ReadonlySet<string>): Fixed {
  if (!concepts.has(r.concept as string)) return 'concept does not exist';
  const problem = itemProblem(r);
  if (problem) return problem;
  const p = new Patch(r);
  p.oneOf('difficulty', [1, 2, 3], 2);
  if (r.type === 'cloze') p.list('answers', strList);
  if (r.type === 'recall') p.list('points', strList);
  if (r.type === 'match') p.optText('why');
  else if (r.type !== 'recall') p.text('why');
  if (r.type === 'mcq') p.optBool('scenario');
  return p.out;
}

function fixPerson(r: Rec): Fixed {
  if (!hasText(r.name)) return 'no name';
  const p = new Patch(r);
  p.optText('years');
  p.text('knownFor');
  p.list('concepts', strList);
  p.optBool('manoa');
  p.optBool('manoaAlum');
  p.optText('manoaNote');
  return p.out;
}

function fixEvent(r: Rec, strands: ReadonlySet<string>): Fixed {
  if (!hasText(r.title)) return 'no title';
  if (!strands.has(r.strand as string)) return 'no known strand';
  const year = num(r.year);
  if (year === undefined) return 'no year';
  const p = new Patch(r);
  if (year !== r.year) p.set('year', year);
  p.text('detail');
  p.list('concepts', strList, true);
  return p.out;
}

function fixPosition(r: Rec): Rec | null {
  if (!hasText(r.label) || !isStr(r.claim)) return null;
  const p = new Patch(r);
  p.text('evidence');
  p.list('voices', strList, true);
  return p.out;
}

function fixDebate(r: Rec, strands: ReadonlySet<string>): Fixed {
  if (!hasText(r.question)) return 'no question';
  if (!strands.has(r.strand as string)) return 'no known strand';
  const positions = recList(r.positions, fixPosition);
  if (positions.length < 2) return 'fewer than 2 usable positions';
  const p = new Patch(r);
  if (positions !== r.positions) p.set('positions', positions);
  for (const k of ['stakes', 'whereItStands', 'reflect']) p.text(k);
  p.list('concepts', strList);
  p.list('sources', sources);
  return p.out;
}

function fixPathway(r: Rec): Fixed {
  if (!hasText(r.title)) return 'no title';
  const p = new Patch(r);
  // An unknown family would hide the pathway: the list and the practice hub only show known families.
  p.oneOf('family', ['teach', 'build', 'serve', 'study'], 'serve');
  for (const k of ['summary', 'work', 'entry']) p.text(k);
  for (const k of ['growth', 'caveats', 'hawaii']) p.optText(k);
  for (const k of ['titles', 'employers', 'firstSteps', 'concepts']) p.list(k, strList);
  p.list('draws', (v) => keepKnown(v, STRANDS));
  p.list('links', (v) => recList(v, pairOf('label', 'url')));
  p.optText('checked');
  return p.out;
}

function fixScenario(r: Rec): Fixed {
  if (!hasText(r.ask)) return 'no question asked';
  const p = new Patch(r);
  if (!hasText(r.who)) p.set('who', 'colleague');
  p.text('underneath');
  p.text('avoid');
  p.list('points', strList);
  p.list('concepts', strList);
  p.list('pathways', strList, true);
  p.list('links', (v) => recList(v, pairOf('label', 'url')), true);
  p.optText('checked');
  return p.out;
}

/** Known designation codes only, each once. The same array when nothing goes. */
function designationList(v: unknown): string[] {
  const xs = strList(v);
  const seen = new Set<string>();
  for (const x of xs) {
    if (!DESIGNATION_CODES.has(x) || seen.has(x)) return [...new Set(xs.filter((y) => DESIGNATION_CODES.has(y)))];
    seen.add(x);
  }
  return xs;
}

/** A grade weight: a task and a finite percentage. */
const weightOf = (r: Rec): Rec | null => (isStr(r.task) && typeof r.weight === 'number' && Number.isFinite(r.weight) ? r : null);

/**
 * The optional syllabus fields a course, an offering and a version share. Each list stays absent when absent;
 * a list of the wrong shape is cleaned, and an entry of the wrong shape is removed, so the page can draw what is left.
 */
function fixCourseDetail(p: Patch): void {
  p.list('designations', designationList, true);
  p.list('topics', strList, true);
  p.list('theories', (v) => recList(v, pairOf('name', 'gist')), true);
  p.list('readings', strList, true);
  p.list('resources', strList, true);
  p.list('assessment', (v) => recList(v, weightOf), true);
}

/** An offering of a topics course, or a version of a course: kept only with a label to head it. */
function fixVariant(r: Rec): Rec | null {
  if (!hasText(r.label)) return null;
  const p = new Patch(r);
  p.optText('title');
  p.optText('summary');
  fixCourseDetail(p);
  return p.out;
}

function fixCourse(r: Rec): Fixed {
  if (!hasText(r.title)) return 'no title';
  const p = new Patch(r);
  p.text('about');
  p.text('sourceUrl');
  p.list('concepts', strList);
  p.optText('prereq');
  fixCourseDetail(p);
  p.list('faq', (v) => recList(v, pairOf('q', 'a')), true);
  p.list('offerings', (v) => recList(v, fixVariant), true);
  p.list('versions', (v) => recList(v, fixVariant), true);
  return p.out;
}

function fixReading(r: Rec, strands: ReadonlySet<string>): Fixed {
  if (!hasText(r.cite)) return 'no citation';
  if (!strands.has(r.strand as string)) return 'no known strand';
  const year = num(r.year);
  if (year === undefined) return 'no year';
  const p = new Patch(r);
  if (year !== r.year) p.set('year', year);
  p.text('why');
  p.oneOf('level', ['start', 'next', 'deep'], 'next');
  p.optText('url');
  return p.out;
}

/**
 * A film file path: relative to the site root, inside films/, with the right extension, and nothing
 * that could leave the folder or name another scheme. An optional "?v=<hash>" (added by the bundler) is kept.
 */
export function filmPath(x: unknown, ext: 'mp4' | 'vtt' | 'jpg'): x is string {
  return typeof x === 'string' && new RegExp(`^films/[a-z0-9][a-z0-9-]*\\.${ext}(?:\\?v=[0-9a-f]{4,40})?$`).test(x);
}

const FILM_KINDS = ['pathway', 'concept', 'course'] as const;

/** A course's id in routes and film refs: the same slug as lib/content.ts slug() (not imported, to keep this module free of cycles). */
const courseSlug = (code: string): string =>
  code.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ʻ'’‘`]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const isCue = (c: unknown): boolean =>
  Array.isArray(c) && (c.length === 3 || (c.length === 4 && isStr(c[3]))) &&
  Number.isFinite(c[0]) && Number.isFinite(c[1]) && (c[0] as number) >= 0 && (c[1] as number) > (c[0] as number) && hasText(c[2]);

/** The same list when every cue is well formed; otherwise the good ones, or undefined when none is. */
function cueList(v: unknown): unknown[] | undefined {
  if (!Array.isArray(v)) return undefined;
  if (v.every(isCue)) return v.length ? v : undefined;
  const ok = v.filter(isCue);
  return ok.length ? ok : undefined;
}

function fixFilm(r: Rec, pathways: ReadonlySet<string>, concepts: ReadonlySet<string>, courses: ReadonlySet<string>): Fixed {
  if (!FILM_KINDS.includes(r.kind as (typeof FILM_KINDS)[number])) return 'unknown kind';
  if (!hasText(r.ref)) return 'no ref';
  if (!(r.kind === 'pathway' ? pathways : r.kind === 'course' ? courses : concepts).has(r.ref)) return `no such ${r.kind as string}`;
  if (!hasText(r.title)) return 'no title';
  if (!filmPath(r.src, 'mp4')) return 'no usable src';
  if (!filmPath(r.captions, 'vtt')) return 'no usable captions';
  if (!filmPath(r.poster, 'jpg')) return 'no usable poster';
  const secs = num(r.seconds);
  if (secs === undefined || secs <= 0 || secs > 600) return 'no running time';
  const p = new Patch(r);
  if (secs !== r.seconds) p.set('seconds', secs);
  p.optText('look');
  // Bad cues only cost the artifact page its captions; the film itself stays.
  if (r.cues !== undefined) {
    const cues = cueList(r.cues);
    if (cues !== r.cues) p.set('cues', cues);
  }
  return p.out;
}

/**
 * A study track: kept with an id, a title and at least one concept that exists. Its concept list keeps
 * known ids only, each once, in the authored order (a repeated id would count twice toward progress).
 */
function fixTrack(r: Rec, concepts: ReadonlySet<string>): Fixed {
  if (!hasText(r.title)) return 'no title';
  const known = keepKnown(r.concepts, concepts);
  const ids = new Set(known).size === known.length ? known : [...new Set(known)];
  if (ids.length === 0) return 'no known concepts';
  const p = new Patch(r);
  p.text('description');
  if (ids !== r.concepts) p.set('concepts', ids);
  return p.out;
}

// ───────────────────────── the bundle ─────────────────────────

interface Tally {
  dropped: string[];
  repaired: number;
}

/**
 * One pass over a collection: non-records, records without a usable key, duplicates (the first
 * wins) and records `fix` rejects are dropped; the rest are kept, repaired where needed.
 */
function sweep(
  tally: Tally,
  kind: string,
  raw: unknown,
  fix: (r: Rec) => Fixed,
  keyOf: (r: Rec) => unknown = (r) => r.id,
): { list: Rec[]; ids: Set<string> } {
  const list: Rec[] = [];
  const ids = new Set<string>();
  if (!Array.isArray(raw)) return { list, ids };
  for (let i = 0; i < raw.length; i++) {
    const r: unknown = raw[i];
    const key = isRec(r) ? keyOf(r) : undefined;
    const at = hasText(key) ? key : `#${i}`;
    let why: string;
    if (!isRec(r)) why = 'not a record';
    else if (!hasText(key)) why = 'no id';
    else if (RESERVED.has(key)) why = 'reserved id';
    else if (ids.has(key)) why = 'duplicate id';
    else {
      let out: Fixed;
      try {
        out = fix(r);
      } catch {
        out = 'could not be read';
      }
      if (typeof out !== 'string') {
        ids.add(key);
        list.push(out);
        if (out !== r) tally.repaired++;
        continue;
      }
      why = out;
    }
    tally.dropped.push(`${kind} ${at.slice(0, 60)}: ${why}`);
  }
  return { list, ids };
}

/** Second pass: drop references to records that are not there. Counts a record as repaired once. */
function prune(tally: Tally, list: Rec[], apply: (p: Patch) => void): Rec[] {
  for (let i = 0; i < list.length; i++) {
    const p = new Patch(list[i]);
    apply(p);
    if (p.changed) {
      list[i] = p.out;
      tally.repaired++;
    }
  }
  return list;
}

/** Pure, and never throws: whatever arrived in, a bundle every screen can trust out. */
export function sanitizeContent(raw: unknown): SanitizeResult {
  const tally: Tally = { dropped: [], repaired: 0 };
  const c: Rec = isRec(raw) ? raw : {};
  if (!isRec(raw)) tally.dropped.push(`bundle: not an object (${raw === null ? 'null' : Array.isArray(raw) ? 'a list' : typeof raw})`);

  const strands = sweep(tally, 'strand', c.strands, fixStrand);
  const concepts = sweep(tally, 'concept', c.concepts, (r) => fixConcept(r, strands.ids));
  const items = sweep(tally, 'item', c.items, (r) => fixItem(r, concepts.ids));
  const people = sweep(tally, 'person', c.people, fixPerson);
  const timeline = sweep(tally, 'event', c.timeline, (r) => fixEvent(r, strands.ids));
  const debates = sweep(tally, 'debate', c.debates, (r) => fixDebate(r, strands.ids));
  const pathways = sweep(tally, 'pathway', c.pathways, fixPathway);
  const scenarios = sweep(tally, 'scenario', c.scenarios, fixScenario);
  const courses = sweep(tally, 'course', c.courses, fixCourse, (r) => r.code);
  const readings = sweep(tally, 'reading', c.readings, (r) => fixReading(r, strands.ids));

  const C = concepts.ids;
  const P = pathways.ids;
  // Course films name the course by its slug ("sls-302"), as its route does.
  const K = new Set([...courses.ids].map(courseSlug));
  // After pathways, concepts and courses: a film whose pathway, concept or course is gone is dropped with it.
  const films = sweep(tally, 'film', c.films, (r) => fixFilm(r, P, C, K));
  // No films list is fine (a bundle from before films); anything else that is not a list is reported.
  if (c.films !== undefined && !Array.isArray(c.films)) tally.dropped.push('films: not a list');
  // Study tracks name concepts, so they are checked against the concepts that survived. None is fine.
  const tracks = sweep(tally, 'track', c.tracks, (r) => fixTrack(r, concepts.ids));
  if (c.tracks !== undefined && !Array.isArray(c.tracks)) tally.dropped.push('tracks: not a list');
  const conceptRefs = (k: string, optional = false) => (p: Patch) => p.list(k, (v) => keepKnown(v, C), optional);

  prune(tally, concepts.list, (p) => {
    const self = p.get('id') as string;
    p.list('prereqs', (v) => keepKnown(v, C, self), true);
    p.list('related', (v) => keepKnown(v, C, self), true);
    p.list('pathways', (v) => keepKnown(v, P), true);
  });
  prune(tally, people.list, conceptRefs('concepts'));
  prune(tally, timeline.list, conceptRefs('concepts', true));
  prune(tally, debates.list, conceptRefs('concepts'));
  prune(tally, pathways.list, conceptRefs('concepts'));
  prune(tally, scenarios.list, (p) => {
    conceptRefs('concepts')(p);
    p.list('pathways', (v) => keepKnown(v, P), true);
  });
  prune(tally, courses.list, conceptRefs('concepts'));
  // A contrast with a concept that is gone is dropped; with none left the item is an ordinary one.
  prune(tally, items.list, (p) => {
    if (p.get('contrasts') === undefined) return;
    p.list('contrasts', (v) => keepKnown(v, C, p.get('concept') as string));
    if ((p.get('contrasts') as string[]).length === 0) p.set('contrasts', undefined);
  });

  const content = {
    version: isStr(c.version) ? c.version : '',
    builtAt: isStr(c.builtAt) ? c.builtAt : '',
    strands: strands.list,
    concepts: concepts.list,
    items: items.list,
    people: people.list,
    timeline: timeline.list,
    debates: debates.list,
    pathways: pathways.list,
    scenarios: scenarios.list,
    courses: courses.list,
    readings: readings.list,
    films: films.list,
    tracks: tracks.list,
  } as unknown as Content;
  return { content, dropped: tally.dropped, repaired: tally.repaired };
}

/** True when the item player can show this item. */
export const isPlayable = (item: unknown): item is Item => itemProblem(item) === null;
