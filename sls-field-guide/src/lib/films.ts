/**
 * Explainer films: which one belongs to a pathway or concept, and how to talk about its length.
 *
 * Films are shown on both pages. Their files are published in films/ beside dist/index.html (the plain
 * site) and, as supporting files at the same relative paths, beside the claude.ai artifact page
 * (dist/page.html). Where a film file is missing or blocked, FilmPlayer shows its poster placeholder or
 * "This film did not load." and the page reads complete without it.
 *
 * Paths in content.json carry "?v=<hash>" so the plain site's host can cache films for a year. The
 * artifact page asks for the bare path instead (films/<id>.mp4): the artifact host serves supporting files
 * by path, and the page must not depend on how it treats a query string. The switch is the plain site's
 * marker, <meta name="ao-standalone"> (see isPlainSite in lib/install.ts).
 */
import type { ContentIndex } from './contract';
import { isPlainSite } from './install';
import type { Film, FilmKind } from './types';

let stamped: boolean | null = null;

/** True where film URLs keep their ?v= stamp: the plain site. Read once; it cannot change while the page is open. */
function keepStamps(): boolean {
  if (stamped === null) stamped = isPlainSite();
  return stamped;
}

/** For tests: force the answer (null goes back to detecting). */
export function setFilmStamps(v: boolean | null): void {
  stamped = v;
}

const bare = (p: string) => p.split(/[?#]/, 1)[0];
const unstamped = new WeakMap<Film, Film>();

/** The film as this page should load it: as bundled on the plain site, with bare paths elsewhere. */
function forHere(f: Film | undefined): Film | undefined {
  if (!f || keepStamps()) return f;
  let out = unstamped.get(f);
  if (!out) {
    out = { ...f, src: bare(f.src), captions: bare(f.captions), poster: bare(f.poster) };
    unstamped.set(f, out);
  }
  return out;
}

/** The film for a pathway or concept, or undefined when there is none. */
export function filmFor(ix: ContentIndex | null | undefined, kind: FilmKind, ref: string | undefined): Film | undefined {
  if (!ix || !ref) return undefined;
  return forHere(ix.filmsByRef?.[kind]?.[ref]?.[0]);
}

/** Pathways that have a film, in the bundle's order. */
export function pathwaysWithFilms(ix: ContentIndex | null | undefined): string[] {
  if (!ix) return [];
  return ix.pathways.filter((p) => ix.filmsByRef?.pathway?.[p.id]?.length).map((p) => p.id);
}

const secs = (n: number) => Math.max(1, Math.round(n));

/** "45 seconds", "1 second", "1 minute 10 seconds", "2 minutes". */
export function filmLength(seconds: number): string {
  const n = secs(seconds);
  if (n < 60) return `${n} ${n === 1 ? 'second' : 'seconds'}`;
  const m = Math.floor(n / 60);
  const r = n % 60;
  const mins = `${m} ${m === 1 ? 'minute' : 'minutes'}`;
  return r ? `${mins} ${r} ${r === 1 ? 'second' : 'seconds'}` : mins;
}

/** "45-second", for use before a noun. Under a minute only; longer films read "2-minute". */
export function filmLengthAdjective(seconds: number): string {
  const n = secs(seconds);
  return n < 90 ? `${n}-second` : `${Math.round(n / 60)}-minute`;
}

/** "A 45-second look at this path", "An 8-second look ...": the article follows the spoken number. */
export function filmLeadIn(seconds: number, what: string): string {
  const adj = filmLengthAdjective(seconds);
  const article = /^(8|11|18|80|8\d)-/.test(adj) ? 'An' : 'A';
  return `${article} ${adj} look at ${what}`;
}
