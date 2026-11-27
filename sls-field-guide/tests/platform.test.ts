import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Platform = typeof import('../src/lib/platform');

interface Host {
  db?: unknown; user?: unknown; sample?: unknown; tts?: unknown; dictation?: unknown; downloads?: unknown;
}

function fakeDb() {
  const docs = new Map<string, Record<string, unknown>>();
  let failWith: unknown = null;
  return {
    docs,
    fail(e: unknown) {
      failWith = e;
    },
    collection(path: string) {
      return {
        doc(id: string) {
          const key = `${path}/${id}`;
          return {
            async get() {
              if (failWith) throw failWith;
              const d = docs.get(key);
              return { exists: Boolean(d), data: () => d };
            },
            async set(data: Record<string, unknown>) {
              if (failWith) throw failWith;
              docs.set(key, data);
            },
          };
        },
      };
    },
  };
}

/** Load a fresh copy of platform.ts against a pretend host. `delays` holds how long each capability takes to answer. */
async function boot(host: Host | null, delays: Record<string, number> = {}): Promise<Platform> {
  vi.resetModules();
  if (host) {
    const use = vi.fn((name: string) => new Promise((resolve) => setTimeout(() => resolve((host as Record<string, unknown>)[name] ?? null), delays[name] ?? 5)));
    const win = { claude: { use }, top: null as unknown, self: null as unknown };
    win.top = {};
    win.self = win;
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', {});
  }
  return import('../src/lib/platform');
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('platform on a plain site', () => {
  it('reports everything unavailable at once', async () => {
    const p = await boot(null);
    await p.platformReady;
    expect(p.can.value).toEqual({ ai: false, cloud: false, speak: false, dictate: false });
    expect(p.cloud).toBeNull();
    expect(p.getSample()).toBeNull();
    expect(p.speaking.value).toBe(false);
    await expect(p.speak('hello')).resolves.toBeUndefined();
    expect(p.dictate({ partial() {}, final() {}, end() {} })).toBeNull();
    expect(await p.saveFile('backup.json', '{}')).toBe(false);
    p.stopSpeaking();
  });
});

describe('platform inside the host', () => {
  it('lights up what the host offers', async () => {
    const db = fakeDb();
    const sample = Object.assign(async () => ({ text: 'x', truncated: false }), { json: async () => ({}) });
    const p = await boot({ db, user: { id: async () => 'u_123' }, sample, tts: { speak: async () => ({ playedMs: 1 }), stop: async () => {} } });
    expect(p.can.value).toEqual({ ai: false, cloud: false, speak: false, dictate: false });
    await vi.advanceTimersByTimeAsync(50);
    await p.platformReady;
    expect(p.can.value).toEqual({ ai: true, cloud: true, speak: true, dictate: false });
    expect(p.getSample()).toBe(sample);
    p.disableAi();
    expect(p.can.value.ai).toBe(false);
    expect(p.getSample()).toBeNull();
  });

  it('keeps the person’s documents in their own private collection', async () => {
    const db = fakeDb();
    const p = await boot({ db, user: { id: async () => 'u_123' } });
    await vi.advanceTimersByTimeAsync(50);
    expect(await p.cloud!.read('prefs')).toBeNull();
    await p.cloud!.write('prefs', { v: 1, prefs: { minutes: 5 } });
    expect([...db.docs.keys()]).toEqual(['data/users/u_123/prefs']);
    expect(await p.cloud!.read('prefs')).toEqual({ v: 1, prefs: { minutes: 5 } });
  });

  it('has no private store without an id, or without both capabilities', async () => {
    for (const host of [{ db: fakeDb(), user: { id: async () => null } }, { db: fakeDb() }, { user: { id: async () => 'u' } }, { db: fakeDb(), user: { id: async () => { throw new Error('x'); } } }]) {
      const p = await boot(host);
      await vi.advanceTimersByTimeAsync(50);
      await p.platformReady;
      expect(p.cloud).toBeNull();
      expect(p.can.value.cloud).toBe(false);
    }
  });

  it('turns the private store off for the visit when a write is refused', async () => {
    for (const code of ['invalid_argument', 'not_granted', 'revoked']) {
      const db = fakeDb();
      const p = await boot({ db, user: { id: async () => 'u' } });
      await vi.advanceTimersByTimeAsync(50);
      const cloud = p.cloud!;
      db.fail({ code, message: 'no' });
      await expect(cloud.write('cards', { v: 1 })).rejects.toMatchObject({ code });
      expect(p.cloud).toBeNull();
      expect(p.can.value.cloud).toBe(false);
    }
  });

  it('keeps the private store through a passing failure', async () => {
    const db = fakeDb();
    const p = await boot({ db, user: { id: async () => 'u' } });
    await vi.advanceTimersByTimeAsync(50);
    db.fail({ code: 'unavailable', message: 'later' });
    await expect(p.cloud!.write('cards', { v: 1 })).rejects.toMatchObject({ code: 'unavailable' });
    await expect(p.cloud!.read('cards')).rejects.toMatchObject({ code: 'unavailable' });
    expect(p.can.value.cloud).toBe(true);
  });

  it('is ready after 2.5 seconds even if the host is slow, and keeps listening', async () => {
    const sample = Object.assign(async () => ({ text: 'x', truncated: false }), { json: async () => ({}) });
    const p = await boot({ sample }, { sample: 6000, db: 10_000, user: 10_000, tts: 10_000, dictation: 10_000, downloads: 10_000 });
    let ready = false;
    void p.platformReady.then(() => (ready = true));
    await vi.advanceTimersByTimeAsync(2400);
    expect(ready).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(ready).toBe(true);
    expect(p.can.value.ai).toBe(false);
    await vi.advanceTimersByTimeAsync(4000);
    expect(p.can.value.ai).toBe(true);
  });

  it('survives a host whose use() throws or rejects', async () => {
    vi.resetModules();
    vi.stubGlobal('window', { claude: { use: (name: string) => (name === 'db' ? Promise.reject(new Error('x')) : (() => { throw new Error('y'); })()) } });
    const p: Platform = await import('../src/lib/platform');
    await p.platformReady;
    expect(p.can.value).toEqual({ ai: false, cloud: false, speak: false, dictate: false });
  });

  it('reads aloud straight from the click, in lines the host accepts', async () => {
    let finish: () => void = () => {};
    const speak = vi.fn(() => new Promise<{ playedMs: number }>((r) => (finish = () => r({ playedMs: 5 }))));
    const stop = vi.fn(async () => {});
    const p = await boot({ tts: { speak, stop } });
    await vi.advanceTimersByTimeAsync(50);
    const long = 'A sentence that is short. '.repeat(200);
    const done = p.speak(['First paragraph.', long]);
    expect(speak).toHaveBeenCalledTimes(1); // synchronously, before anything is awaited
    const lines = speak.mock.calls[0][0 as never] as unknown as { text: string }[];
    expect(lines[0]).toEqual({ text: 'First paragraph.' });
    expect(lines.length).toBeGreaterThan(2);
    for (const l of lines) expect(l.text.length).toBeLessThanOrEqual(2000);
    expect(lines.map((l) => l.text).join(' ').replace(/\s+/g, ' ')).toBe(`First paragraph. ${long}`.trim().replace(/\s+/g, ' '));
    expect(p.speaking.value).toBe(true);
    finish();
    await done;
    expect(p.speaking.value).toBe(false);
    void p.speak('again');
    p.stopSpeaking();
    expect(stop).toHaveBeenCalledTimes(1);
    expect(p.speaking.value).toBe(false);
  });

  it('never rejects from speak, and hides the control when reading aloud is turned off', async () => {
    const speak = vi.fn(async () => {
      throw { code: 'stopped', reason: 'viewer_stopped' };
    });
    const p = await boot({ tts: { speak, stop: async () => { throw { code: 'unavailable' }; } } });
    await vi.advanceTimersByTimeAsync(50);
    await expect(p.speak('text')).resolves.toBeUndefined();
    expect(p.can.value.speak).toBe(true);
    p.stopSpeaking();
    speak.mockImplementation(async () => {
      throw { code: 'not_granted' };
    });
    await expect(p.speak('text')).resolves.toBeUndefined();
    expect(p.can.value.speak).toBe(false);
    expect(p.speaking.value).toBe(false);
    await p.speak('text');
    expect(speak).toHaveBeenCalledTimes(2);
  });

  function fakeDictation() {
    const h: { partial?: (e: { text: string }) => void; final?: (e: { text: string }) => void; state?: (e: { state: string; reason?: string }) => void } = {};
    const api = {
      start: vi.fn(async () => {}),
      stop: vi.fn(async () => {
        h.state?.({ state: 'idle', reason: 'stopped' });
      }),
      onPartial: (f: typeof h.partial) => ((h.partial = f), () => (h.partial = undefined)),
      onFinal: (f: typeof h.final) => ((h.final = f), () => (h.final = undefined)),
      onState: (f: typeof h.state) => ((h.state = f), () => (h.state = undefined)),
    };
    return { api, h };
  }

  it('takes dictation: starts from the click, passes words on, ends once', async () => {
    const { api, h } = fakeDictation();
    const p = await boot({ dictation: api });
    await vi.advanceTimersByTimeAsync(50);
    const got: string[] = [];
    const stop = p.dictate({ partial: (t) => got.push(`~${t}`), final: (t) => got.push(t), end: () => got.push('END') });
    expect(api.start).toHaveBeenCalledTimes(1);
    expect(typeof stop).toBe('function');
    h.state!({ state: 'listening' });
    h.partial!({ text: 'notic' });
    h.final!({ text: 'Noticing' });
    h.final!({ text: ' matters.' });
    stop!();
    await vi.advanceTimersByTimeAsync(10);
    expect(got).toEqual(['~notic', 'Noticing', ' matters.', 'END']);
    expect(h.partial).toBeUndefined();
    stop!();
    await vi.advanceTimersByTimeAsync(10);
    expect(got.filter((g) => g === 'END')).toHaveLength(1);
  });

  it('hides dictation when the person declines it', async () => {
    const { api } = fakeDictation();
    api.start.mockImplementation(async () => {
      throw { code: 'not_granted' };
    });
    const p = await boot({ dictation: api });
    await vi.advanceTimersByTimeAsync(50);
    const end = vi.fn();
    p.dictate({ partial() {}, final() {}, end });
    await vi.advanceTimersByTimeAsync(10);
    expect(end).toHaveBeenCalledTimes(1);
    expect(p.can.value.dictate).toBe(false);
    expect(p.dictate({ partial() {}, final() {}, end })).toBeNull();
  });

  it('saves a file through the host, and reports a decline as false', async () => {
    const save = vi.fn(async () => ({ status: 'saved' }));
    const p = await boot({ downloads: { save } });
    await vi.advanceTimersByTimeAsync(50);
    expect(await p.saveFile('ao-backup.json', '{"v":1}')).toBe(true);
    expect(save).toHaveBeenCalledWith({ filename: 'ao-backup.json', data: '{"v":1}' });
    save.mockImplementation(async () => {
      throw { code: 'declined' };
    });
    expect(await p.saveFile('ao-backup.json', '{"v":1}')).toBe(false);
    expect(await p.saveFile('ao-backup.json', '')).toBe(false);
  });

  it('does not pretend to save inside the host when the host cannot', async () => {
    const p = await boot({});
    await vi.advanceTimersByTimeAsync(50);
    expect(await p.saveFile('ao-backup.json', '{"v":1}')).toBe(false);
  });
});
