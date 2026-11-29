/**
 * Explainer films: which one belongs to a pathway or concept, and how to talk about its length.
 *
 * Films are shown on the plain site only. Their files are published in films/ beside dist/index.html;
 * the claude.ai artifact page (dist/page.html) is published without them, so there every film UI is
 * hidden. The switch is the same marker the Home Screen app uses (<meta name="ao-standalone">).
 */
import type { ContentIndex } from './contract';
import { isPlainSite } from './install';
import type { Film, FilmKind } from './types';

let shown: boolean | null = null;

/** True where films can play: the plain site. Read once; the answer cannot change while the page is open. */
export function filmsShown(): boolean {
  if (shown === null) shown = isPlainSite();
  return shown;
}

/** For tests: force the answer (null goes back to detecting). */
export function setFilmsShown(v: boolean | null): void {
  shown = v;
}

/** The film for a pathway or concept, or undefined when there is none or films are not shown here. */
export function filmFor(ix: ContentIndex | null | undefined, kind: FilmKind, ref: string | undefined): Film | undefined {
  if (!ix || !ref || !filmsShown()) return undefined;
  return ix.filmsByRef?.[kind]?.[ref]?.[0];
}

/** Pathways that have a film, in the bundle's order. Empty where films are not shown. */
export function pathwaysWithFilms(ix: ContentIndex | null | undefined): string[] {
  if (!ix || !filmsShown()) return [];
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
