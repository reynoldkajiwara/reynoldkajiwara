/**
 * Hash routing. A route is one hash word of ASCII letters, digits and hyphens (a hosting rule),
 * so a route with a parameter is "<prefix>-<id>". See contract.ts for the full list.
 */
import { signal } from '@preact/signals';
import type { ReadonlySignal } from '@preact/signals';
import type { Route, RouteName, RouterModule } from './contract';
import { STRAND_IDS } from './types';

const PLAIN = [
  'today', 'welcome', 'field', 'debates', 'timeline', 'people', 'courses', 'glossary', 'practice',
  'session', 'pathways', 'desk', 'notebook', 'notes', 'library', 'progress', 'prefs', 'about',
] as const satisfies readonly RouteName[];

const WITH_ID = [
  'strand', 'c', 'learn', 'teach', 'debate', 'person', 'course', 'path', 'ask', 'drill',
] as const satisfies readonly RouteName[];

const PLAIN_SET: ReadonlySet<string> = new Set(PLAIN);
const ID_SET: ReadonlySet<string> = new Set(WITH_ID);
const STRAND_SET: ReadonlySet<string> = new Set(STRAND_IDS);

const HOME: Route = { name: 'today' };
const WORD = /^[a-z0-9]+(?:-+[a-z0-9]+)*$/;

/** Total: any string at all gives a route, and anything unknown gives today. */
export function parse(hash: string): Route {
  if (typeof hash !== 'string') return HOME;
  let h = hash.trim();
  if (h.startsWith('#')) h = h.slice(1);
  if (h.length === 0 || h.length > 200) return HOME;
  h = h.toLowerCase();
  if (!WORD.test(h)) return HOME;
  if (PLAIN_SET.has(h)) return { name: h as RouteName };
  const cut = h.indexOf('-');
  if (cut <= 0) return HOME;
  const prefix = h.slice(0, cut);
  const id = h.slice(cut + 1);
  if (!ID_SET.has(prefix) || id.length === 0) return HOME;
  if (prefix === 'strand' && !STRAND_SET.has(id)) return HOME;
  return { name: prefix as RouteName, id };
}

/** Make any id safe for a hash word: "SLS 302" -> "sls-302". */
function cleanId(id: string): string {
  return String(id)
    .normalize('NFD')
    .replace(/[̀-ͯʻ'’‘`]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** "#c-noticing-hypothesis" */
export function href(name: RouteName, id?: string): string {
  if (ID_SET.has(name)) {
    const clean = id === undefined ? '' : cleanId(id);
    return clean ? `#${name}-${clean}` : '#today';
  }
  return PLAIN_SET.has(name) ? `#${name}` : '#today';
}

const _route = signal<Route>(HOME);
export const route: ReadonlySignal<Route> = _route;

const same = (a: Route, b: Route) => a.name === b.name && a.id === b.id;

/** How many in-app navigations sit behind the current view, so back() knows if there is anywhere to go. */
let depth = 0;
let started = false;

function scrollTop(): void {
  if (typeof window === 'undefined') return;
  try {
    window.scrollTo(0, 0);
    const root = document.scrollingElement;
    if (root) root.scrollTop = 0;
    // A shell that scrolls inside its own container can mark it with data-scroll-root.
    document.querySelectorAll('[data-scroll-root]').forEach((el) => {
      el.scrollTop = 0;
    });
  } catch {
    /* scrolling is a courtesy */
  }
}

function show(next: Route): void {
  if (same(_route.peek(), next)) return;
  _route.value = next;
  scrollTop();
}

export function go(name: RouteName, id?: string, opts?: { replace?: boolean }): void {
  const target = href(name, id);
  const next = parse(target);
  if (typeof window !== 'undefined') {
    try {
      if (window.location.hash !== target) {
        if (opts?.replace) window.location.replace(target);
        else {
          window.location.hash = target;
          depth += 1;
        }
      }
    } catch {
      /* a host that refuses the hash still gets the view */
    }
  }
  show(next);
}

export function back(fallback: RouteName = 'today'): void {
  if (typeof window !== 'undefined' && depth > 0) {
    depth -= 1;
    try {
      window.history.back();
      return;
    } catch {
      /* fall through to the fallback */
    }
  }
  go(fallback, undefined, { replace: true });
}

/** Start listening to hashchange. Unknown hashes resolve to today. Safe to call twice. */
export function startRouter(): void {
  if (typeof window === 'undefined') return;
  const read = () => {
    let h = '';
    try {
      h = window.location.hash;
    } catch {
      /* treated as empty */
    }
    return parse(h);
  };
  _route.value = read();
  if (started) return;
  started = true;
  window.addEventListener('hashchange', () => show(read()));
}

const SECTION: Record<RouteName, ReturnType<RouterModule['section']>> = {
  today: 'today', welcome: 'today', prefs: 'today', about: 'today',
  field: 'field', strand: 'field', c: 'field', learn: 'field', glossary: 'field',
  debates: 'field', debate: 'field', timeline: 'field', people: 'field', person: 'field',
  practice: 'practice', session: 'practice', drill: 'practice', teach: 'practice',
  pathways: 'pathways', path: 'pathways', desk: 'pathways', ask: 'pathways', courses: 'pathways', course: 'pathways',
  notebook: 'notebook', notes: 'notebook', library: 'notebook', progress: 'notebook',
};

/** The primary tab a route belongs to, for highlighting navigation. */
export function section(r: Route): 'today' | 'field' | 'practice' | 'pathways' | 'notebook' {
  return SECTION[r.name] ?? 'today';
}

({ route, href, go, back, parse, startRouter, section }) satisfies RouterModule;
