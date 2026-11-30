/**
 * Explainer films: which one belongs to a pathway, concept or course, and how to talk about its length.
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
 *
 * Captions are drawn by FilmPlayer itself, on both pages, from the cues the bundler put in content.json
 * (film.cues): a text overlay inside the player, so they stay on screen in its full-screen mode too (the
 * native players of iOS, and some hosts' iframes, do not reliably draw a script-built text track). The
 * same cues also go into a text track (attachCues) that is kept hidden, and only shown when the video
 * itself is presented natively (picture in picture, or a full screen the browser opened on the video
 * element), where the overlay cannot be seen. No captions file, blob: or data: URL is ever asked for on
 * the artifact page (its host will not serve .vtt). Only a plain-site film with no cues in the bundle falls
 * back to its .vtt in a <track>.
 */
import type { ContentIndex } from './contract';
import { isPlainSite } from './install';
import type { Film, FilmCue, FilmKind } from './types';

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

/** True where a captions file must never be asked for (every page but the plain site): captions come only from the bundle's cues. */
export function captionsFromCues(): boolean {
  return !keepStamps();
}

type CueLike = TextTrackCue & {
  vertical?: string; line?: number | 'auto'; lineAlign?: string; snapToLines?: boolean;
  position?: number | 'auto'; positionAlign?: string; size?: number; align?: string;
};

const pct = (v: string) => (/^\d+(?:\.\d+)?%$/.test(v) ? Number(v.slice(0, -1)) : null);

/** Apply WebVTT cue settings ("line:90% position:50%,center align:start" ...). A value the browser refuses is skipped. */
export function applyCueSettings(cue: CueLike, settings: string): void {
  for (const pair of settings.trim().split(/\s+/)) {
    const [name, value = ''] = pair.split(':', 2);
    const [v, how] = value.split(',', 2);
    try {
      if (name === 'vertical' && (v === 'rl' || v === 'lr')) cue.vertical = v;
      else if (name === 'line') {
        const p = pct(v);
        if (p !== null) { cue.snapToLines = false; cue.line = p; }
        else if (/^-?\d+$/.test(v)) { cue.snapToLines = true; cue.line = Number(v); }
        if (how) cue.lineAlign = how;
      } else if (name === 'position') {
        const p = pct(v);
        if (p !== null) cue.position = p;
        if (how) cue.positionAlign = how;
      } else if (name === 'size') {
        const p = pct(v);
        if (p !== null) cue.size = p;
      } else if (name === 'align' && v) cue.align = v;
    } catch {
      /* this browser does not take that setting */
    }
  }
}

/**
 * Add an English captions track built from `cues` to the video, with no file to fetch. Returns the track,
 * or null when there are no cues or the browser has no addTextTrack or VTTCue (the film then plays
 * without captions). The track starts hidden; the player shows it.
 */
export function attachCues(video: HTMLVideoElement, cues: readonly FilmCue[] | undefined): TextTrack | null {
  if (!cues || !cues.length) return null;
  try {
    const Cue = (globalThis as { VTTCue?: new (start: number, end: number, text: string) => CueLike }).VTTCue;
    if (typeof video.addTextTrack !== 'function' || typeof Cue !== 'function') return null;
    const track = video.addTextTrack('captions', 'English', 'en');
    for (const [start, end, text, settings] of cues) {
      try {
        const cue = new Cue(start, end, text);
        if (settings) applyCueSettings(cue, settings);
        track.addCue(cue);
      } catch {
        /* one bad cue does not cost the rest */
      }
    }
    return track;
  } catch {
    return null;
  }
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', nbsp: '\u00a0', lrm: '', rlm: '', quot: '"', apos: "'" };

/** A cue's text as plain lines: WebVTT tags (<i>, <c.x>, <v Name>, timestamps) dropped, entities read. */
export function cueText(text: string): string {
  return text
    .replace(/<[^>]*>/g, '')
    .replace(/&(amp|lt|gt|nbsp|lrm|rlm|quot|apos);/g, (_, e: string) => ENTITIES[e])
    .trim();
}

/**
 * The caption to show at `t` seconds: the text of every cue with start <= t < end, one per line in the
 * order listed; '' when none is. Cues come sorted from the bundler, but this does not rely on it.
 */
export function captionAt(cues: readonly FilmCue[] | undefined, t: number): string {
  if (!cues || !Number.isFinite(t)) return '';
  const out: string[] = [];
  for (const [start, end, text] of cues) if (start <= t && t < end) out.push(cueText(text));
  return out.filter(Boolean).join('\n');
}

/** Just enough of the Fullscreen API to decide; the real document and element fit it. */
export interface FullscreenDoc {
  fullscreenEnabled?: boolean;
  webkitFullscreenEnabled?: boolean;
}
export interface FullscreenEl {
  requestFullscreen?: unknown;
  webkitRequestFullscreen?: unknown;
}

/**
 * How the player goes full screen: 'element' where the Fullscreen API works on an ordinary element
 * (desktop browsers, Android, iPad), so the whole player, captions and controls included, fills the screen;
 * 'page' everywhere else (iPhone Safari has no element full screen, and an iframe without permission
 * reports it disabled), where the player fills the page's viewport instead.
 */
export function fullscreenRoute(doc: FullscreenDoc | null | undefined, el: FullscreenEl | null | undefined): 'element' | 'page' {
  try {
    if (!doc || !el) return 'page';
    if (doc.fullscreenEnabled === true && typeof el.requestFullscreen === 'function') return 'element';
    if (doc.webkitFullscreenEnabled === true && typeof el.webkitRequestFullscreen === 'function') return 'element';
  } catch {
    /* a host that throws on the question: use the page */
  }
  return 'page';
}

/** "0:07", "1:05": a time in the film, for the position slider's spoken value. */
export function clock(seconds: number): string {
  const n = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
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

/** The film for a pathway, concept or course (ref: the course's slug, "sls-302"), or undefined when there is none. */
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
