/**
 * The modules that touch the browser, exercised against small stand-ins for window, document
 * and fetch: the router's hash handling, content loading, and the store finding the host's
 * private store through platform.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY } from '../src/lib/brand';
import { fixtureBundle } from './helpers/fixture';

function fakeWindow(hash = '') {
  const listeners = new Map<string, ((e?: unknown) => void)[]>();
  const scrolled: number[] = [];
  const win = {
    location: {
      _hash: hash,
      get hash() {
        return this._hash;
      },
      set hash(v: string) {
        const next = v.startsWith('#') ? v : `#${v}`;
        if (next === this._hash) return;
        this._hash = next;
        win.history.length += 1;
        queueMicrotask(() => win.fire('hashchange'));
      },
      replace(v: string) {
        this._hash = v;
        queueMicrotask(() => win.fire('hashchange'));
      },
    },
    history: { length: 1, back: vi.fn() },
    addEventListener(type: string, fn: (e?: unknown) => void) {
      listeners.set(type, [...(listeners.get(type) ?? []), fn]);
    },
    fire(type: string, e?: unknown) {
      for (const fn of listeners.get(type) ?? []) fn(e);
    },
    scrollTo: (_x: number, y: number) => void scrolled.push(y),
    scrolled,
    count: (type: string) => (listeners.get(type) ?? []).length,
  };
  return win;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('router in a page', () => {
  async function boot(hash: string) {
    vi.resetModules();
    const win = fakeWindow(hash);
    const root = { scrollTop: 50 };
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', { scrollingElement: root, querySelectorAll: () => [] });
    const router = await import('../src/lib/router');
    return { win, root, router };
  }

  it('shows the view named by the hash on load, and today for anything else', async () => {
    const a = await boot('#c-validity');
    a.router.startRouter();
    expect(a.router.route.value).toEqual({ name: 'c', id: 'validity' });
    const b = await boot('#/nonsense?x=1');
    b.router.startRouter();
    expect(b.router.route.value).toEqual({ name: 'today' });
    const c = await boot('');
    c.router.startRouter();
    expect(c.router.route.value).toEqual({ name: 'today' });
  });

  it('follows hash changes and scrolls to the top', async () => {
    const { win, root, router } = await boot('#field');
    router.startRouter();
    router.startRouter();
    expect(win.count('hashchange')).toBe(1);
    win.location._hash = '#glossary';
    win.fire('hashchange');
    expect(router.route.value).toEqual({ name: 'glossary' });
    expect(win.scrolled).toEqual([0]);
    expect(root.scrollTop).toBe(0);
    win.location._hash = '#settings';
    win.fire('hashchange');
    expect(router.route.value).toEqual({ name: 'today' });
  });

  it('navigates by setting the hash, updates at once, and replaces when asked', async () => {
    const { win, router } = await boot('#today');
    router.startRouter();
    router.go('c', 'washback');
    expect(win.location.hash).toBe('#c-washback');
    expect(router.route.value).toEqual({ name: 'c', id: 'washback' });
    expect(win.history.length).toBe(2);
    await Promise.resolve();
    expect(router.route.value).toEqual({ name: 'c', id: 'washback' });
    router.go('practice', undefined, { replace: true });
    expect(win.location.hash).toBe('#practice');
    expect(win.history.length).toBe(2);
    expect(router.route.value).toEqual({ name: 'practice' });
  });

  it('goes back when there is somewhere to go back to, and to the fallback when there is not', async () => {
    const { win, router } = await boot('#c-validity');
    router.startRouter();
    router.back('field');
    expect(win.history.back).not.toHaveBeenCalled();
    expect(router.route.value).toEqual({ name: 'field' });
    router.go('glossary');
    router.back();
    expect(win.history.back).toHaveBeenCalledTimes(1);
  });

  it('works with no window at all', async () => {
    vi.resetModules();
    const router = await import('../src/lib/router');
    router.startRouter();
    router.go('person', 'richard-schmidt');
    expect(router.route.value).toEqual({ name: 'person', id: 'richard-schmidt' });
    router.back();
    expect(router.route.value).toEqual({ name: 'today' });
  });
});

describe('loading content', () => {
  beforeEach(() => vi.resetModules());

  it('fetches ./content.json once, indexes it and reports ready', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200, json: async () => fixtureBundle() }));
    vi.stubGlobal('fetch', fetchMock);
    const c = await import('../src/lib/content');
    expect(c.contentStatus.value).toBe('loading');
    expect(c.content.value).toBeNull();
    const both = Promise.all([c.loadContent(), c.loadContent()]);
    await both;
    await c.loadContent();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('./content.json');
    expect(c.contentStatus.value).toBe('ready');
    expect(c.content.value!.conceptById.validity.title).toBe('Validity');
  });

  it('reports an error for a missing or malformed bundle, and can try again', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const replies: unknown[] = [
      { ok: false, status: 404, json: async () => ({}) },
      { ok: true, status: 200, json: async () => ({ hello: 'world' }) },
      { ok: true, status: 200, json: async () => { throw new SyntaxError('bad json'); } },
    ];
    const fetchMock = vi.fn(async () => replies.shift() ?? { ok: true, status: 200, json: async () => fixtureBundle() });
    vi.stubGlobal('fetch', fetchMock);
    const c = await import('../src/lib/content');
    for (let i = 0; i < 3; i++) {
      await c.loadContent();
      expect(c.contentStatus.value).toBe('error');
      expect(c.content.value).toBeNull();
    }
    await c.loadContent();
    expect(c.contentStatus.value).toBe('ready');
    expect(fetchMock).toHaveBeenCalledTimes(4);
    quiet.mockRestore();
  });
});

describe('the store finding the private store through the host', () => {
  it('merges and writes under data/users/<id>, after first paint, without being asked', async () => {
    vi.useFakeTimers();
    vi.resetModules();
    const docs = new Map<string, Record<string, unknown>>();
    docs.set('data/users/u_7/log', { v: 1, days: {}, answers: {}, stances: { 'input-enough': { text: 'From my phone.', at: 5 } } });
    const db = {
      collection: (path: string) => ({
        doc: (id: string) => ({
          get: async () => ({ exists: docs.has(`${path}/${id}`), data: () => docs.get(`${path}/${id}`) }),
          set: async (data: Record<string, unknown>) => void docs.set(`${path}/${id}`, data),
        }),
      }),
    };
    const host: Record<string, unknown> = { db, user: { id: async () => 'u_7' } };
    const local = new Map<string, string>();
    const win = Object.assign(fakeWindow(), {
      // The host answers three seconds in: after the 2.5 second detection budget has passed.
      claude: { use: (name: string) => new Promise((r) => setTimeout(() => r(host[name] ?? null), 3000)) },
    });
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', { addEventListener: () => {}, visibilityState: 'visible' });
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => local.get(k) ?? null,
      setItem: (k: string, v: string) => void local.set(k, v),
      removeItem: (k: string) => void local.delete(k),
    });

    const store = await import('../src/lib/store');
    const platform = await import('../src/lib/platform');
    await store.initStore();
    expect(store.ready.value).toBe(true);
    expect(store.saving.value).toBe('device');
    store.markLearned('validity');
    await vi.advanceTimersByTimeAsync(2600);
    await platform.platformReady;
    expect(platform.can.value.cloud).toBe(false);
    expect(store.saving.value).toBe('device');
    expect(JSON.parse(local.get(STORAGE_KEY)!).concepts.validity.learned).toBeGreaterThan(0);

    await vi.advanceTimersByTimeAsync(1000);
    expect(platform.can.value.cloud).toBe(true);
    await vi.advanceTimersByTimeAsync(100);
    expect(store.state.value.stances['input-enough'].text).toBe('From my phone.');
    expect([...docs.keys()].sort()).toEqual(['data/users/u_7/concepts', 'data/users/u_7/log']);
    expect((docs.get('data/users/u_7/concepts')!.concepts as Record<string, unknown>).validity).toBeTruthy();
    expect(store.saving.value).toBe('account');

    store.setStance('recasts-or-prompts', 'Prompts.');
    expect(store.saving.value).toBe('syncing');
    await vi.advanceTimersByTimeAsync(3000);
    expect(Object.keys(docs.get('data/users/u_7/log')!.stances as object).sort()).toEqual(['input-enough', 'recasts-or-prompts']);
    expect(store.saving.value).toBe('account');

    // The page is hidden right after a change: local storage is written at once.
    store.setNote('validity', 'Remember Messick.');
    win.fire('pagehide');
    expect(JSON.parse(local.get(STORAGE_KEY)!).concepts.validity.note).toBe('Remember Messick.');
    store.storeTestHooks.reset();
  });
});
