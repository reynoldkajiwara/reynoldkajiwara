/**
 * Search over everything in the bundle. Text is folded the same way slug() folds it, so
 * "hawaii" finds "Hawaiʻi" and "manoa" finds "Mānoa". The folded index is built once per
 * bundle; a query is then a few string comparisons per entry, fast enough for every keystroke.
 */
import type { ContentIndex, SearchHit, SearchKind, SearchModule } from './contract';
import type { StrandId } from './types';
import { slug } from './content';
import { href } from './router';
import { fold } from './util';

interface Entry {
  kind: SearchKind;
  title: string;
  sub: string;
  href: string;
  strand?: StrandId;
  /** Folded title. */
  t: string;
  /** Folded other names: akas, terms, job titles. */
  alt: string[];
  /** Folded supporting text. */
  body: string;
}

const SCORE = {
  exactTitle: 100,
  titlePrefix: 80,
  wordPrefix: 60,
  altExact: 50,
  altPrefix: 45,
  altWord: 40,
  titleInside: 30,
  altInside: 25,
  body: 15,
  bodyWords: 10,
} as const;

/** Which kind comes first when two hits match equally well. */
const KIND_BONUS: Record<SearchKind, number> = {
  concept: 6, term: 5, person: 4, debate: 3, pathway: 3, track: 3, course: 2, reading: 0,
};

const cache = new WeakMap<ContentIndex, Entry[]>();

function build(ix: ContentIndex): Entry[] {
  const out: Entry[] = [];
  const add = (e: Omit<Entry, 't' | 'alt' | 'body'> & { alt?: string[]; body?: string }) => {
    out.push({ ...e, t: fold(e.title), alt: (e.alt ?? []).map(fold).filter(Boolean), body: fold(e.body ?? e.sub) });
  };
  for (const c of ix.concepts) {
    add({
      kind: 'concept', title: c.title, sub: c.gist, href: href('c', c.id), strand: c.strand, alt: c.aka ?? [],
      body: `${c.gist} ${c.inClass ?? ''} ${c.hawaii ?? ''} ${c.manoa ?? ''}`,
    });
    const taken = new Set([slug(c.title), ...(c.aka ?? []).map(slug)]);
    for (const t of c.terms ?? []) {
      if (taken.has(slug(t.term))) continue;
      add({ kind: 'term', title: t.term, sub: t.def, href: href('c', c.id), strand: c.strand });
    }
  }
  for (const p of ix.people) {
    add({ kind: 'person', title: p.name, sub: p.knownFor, href: href('person', p.id), body: `${p.knownFor} ${p.manoaNote ?? ''}` });
  }
  for (const d of ix.debates) {
    add({ kind: 'debate', title: d.question, sub: d.stakes, href: href('debate', d.id), strand: d.strand });
  }
  for (const p of ix.pathways) {
    add({ kind: 'pathway', title: p.title, sub: p.summary, href: href('path', p.id), alt: p.titles ?? [] });
  }
  for (const k of ix.courses) {
    // Topic titles of a topics course count as other names; syllabus topics and theory names as supporting text.
    const offerings = k.offerings ?? [];
    const alt = [k.title, ...offerings.map((o) => o.title ?? o.label)];
    const parts = [k, ...offerings, ...(k.versions ?? [])];
    const body = [k.about, ...parts.flatMap((d) => [...(d.topics ?? []), ...(d.theories ?? []).map((t) => t.name)])].join(' ');
    add({ kind: 'course', title: `${k.code} ${k.title}`, sub: k.about, href: href('course', slug(k.code)), alt, body });
  }
  // Study tracks by title; the description is supporting text.
  for (const t of ix.tracks ?? []) {
    add({ kind: 'track', title: t.title, sub: t.description, href: href('track', t.id) });
  }
  for (const r of ix.readings) {
    add({ kind: 'reading', title: r.cite, sub: r.why, href: href('library'), strand: r.strand });
  }
  return out;
}

/** True when every query word starts some word of the text. */
function wordsStart(text: string, tokens: string[]): boolean {
  if (!text) return false;
  const padded = ` ${text}`;
  return tokens.every((tok) => padded.includes(` ${tok}`));
}

function scoreEntry(e: Entry, q: string, tokens: string[]): number {
  if (e.t === q) return SCORE.exactTitle;
  if (e.t.startsWith(q)) return SCORE.titlePrefix;
  if (wordsStart(e.t, tokens)) return SCORE.wordPrefix;
  let best = 0;
  for (const a of e.alt) {
    if (a === q) best = Math.max(best, SCORE.altExact);
    else if (a.startsWith(q)) best = Math.max(best, SCORE.altPrefix);
    else if (wordsStart(a, tokens)) best = Math.max(best, SCORE.altWord);
    else if (q.length >= 3 && a.includes(q)) best = Math.max(best, SCORE.altInside);
  }
  if (best >= SCORE.altWord) return best;
  if (q.length >= 3 && e.t.includes(q)) return Math.max(best, SCORE.titleInside);
  if (best) return best;
  if (q.length >= 3 && e.body.includes(q)) return SCORE.body;
  if (tokens.length > 1 && tokens.every((tok) => tok.length >= 3 && `${e.t} ${e.body}`.includes(tok))) return SCORE.bodyWords;
  return 0;
}

/** Prefix and substring matching over titles, akas, terms, names and gists; accent- and ʻokina-insensitive. */
export function search(ix: ContentIndex, q: string, limit: number = 12): SearchHit[] {
  const query = fold(typeof q === 'string' ? q.slice(0, 120) : '');
  if (!query || !ix) return [];
  let entries = cache.get(ix);
  if (!entries) {
    entries = build(ix);
    cache.set(ix, entries);
  }
  const tokens = query.split(' ');
  const hits: (SearchHit & { len: number })[] = [];
  for (const e of entries) {
    const base = scoreEntry(e, query, tokens);
    if (base === 0) continue;
    const hit: SearchHit & { len: number } = {
      kind: e.kind, title: e.title, sub: e.sub, href: e.href, score: base + KIND_BONUS[e.kind], len: e.t.length,
    };
    if (e.strand) hit.strand = e.strand;
    hits.push(hit);
  }
  hits.sort((a, b) => b.score - a.score || a.len - b.len || a.title.localeCompare(b.title));
  return hits.slice(0, Math.max(0, Math.floor(limit))).map(({ len: _len, ...hit }) => hit);
}

({ search }) satisfies SearchModule;
