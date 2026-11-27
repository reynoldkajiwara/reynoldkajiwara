/**
 * Everything the host can lend the page, behind one door. This is the ONLY file that touches
 * window.claude. Every ability is optional: on a plain site, or when the host says no, each one
 * reports "unavailable" and the app carries on without it.
 *
 * Capability type definitions (read these before changing anything here):
 *   /tmp/claude-0/bundled-skills/2.1.332/8743f0de2798a68a4ddcd883844e1ebf/artifact-capabilities/0.2.99/
 *   claude.d.ts, db.d.ts, user.d.ts, sample.d.ts, tts.d.ts, dictation.d.ts, downloads.d.ts, permissions.d.ts
 *
 * What those files require of this one:
 *   - window.claude has one member, use(name), which resolves a namespace or null, up to 10 s later.
 *   - db: the person's private documents live at data/users/<id>/..., where <id> is the awaited
 *     user.id(). A null id means no private store. One write at a time per document (store.ts sees to that).
 *   - sample: explicit clicks only; every failure is one rejected promise with a `code`.
 *   - tts.speak and dictation.start must be called straight from a click, before anything is awaited.
 *   - downloads.save shows the person a confirmation; "declined" is an answer, not an error.
 */
import { signal } from '@preact/signals';
import type { ReadonlySignal } from '@preact/signals';
import type { PlatformModule } from './contract';
import { isRecord } from './util';

// ─────────────── the parts of each capability this app uses ───────────────

interface DocSnapshot {
  exists: boolean;
  data(): Record<string, unknown> | undefined;
}
interface DocRef {
  get(): Promise<DocSnapshot>;
  set(data: Record<string, unknown>): Promise<void>;
}
interface DbApi {
  collection(path: string): { doc(id: string): DocRef };
}
interface UserApi {
  id(): Promise<string | null>;
}
/** Ask Claude: resolves with the whole answer, or with a parsed JSON value through `.json`. */
export interface SampleApi {
  (input: string | { role: 'user' | 'assistant'; content: string }[], options?: SampleOptions): Promise<{ text: string; truncated: boolean }>;
  json<T = unknown>(input: string | { role: 'user' | 'assistant'; content: string }[], options?: SampleOptions): Promise<T>;
}
export interface SampleOptions {
  onText?: (update: { text: string; delta: string }) => void;
  signal?: AbortSignal;
  cache?: boolean;
}
interface TtsApi {
  speak(what: string | { text: string }[]): Promise<{ playedMs: number }>;
  stop(): Promise<void>;
}
interface DictationApi {
  start(options?: { language?: string }): Promise<void>;
  stop(): Promise<void>;
  onPartial(handler: (e: { text: string }) => void): () => void;
  onFinal(handler: (e: { text: string }) => void): () => void;
  onState(handler: (e: { state: string; reason?: string }) => void): () => void;
}
interface DownloadsApi {
  save(request: { filename: string; data: string | Blob }): Promise<{ status: string }>;
}
interface ClaudeHost {
  use(name: string): Promise<unknown>;
}

const codeOf = (e: unknown): string => (isRecord(e) && typeof e.code === 'string' ? e.code : '');

function host(): ClaudeHost | null {
  try {
    if (typeof window === 'undefined') return null;
    const c = (window as unknown as { claude?: ClaudeHost }).claude;
    return c && typeof c.use === 'function' ? c : null;
  } catch {
    return null;
  }
}

/** One capability, or null. Never rejects. */
function use<T>(name: string): Promise<T | null> {
  const h = host();
  if (!h) return Promise.resolve(null);
  try {
    return Promise.resolve(h.use(name)).then(
      (ns) => (ns as T | null) ?? null,
      () => null,
    );
  } catch {
    return Promise.resolve(null);
  }
}

// ─────────────── state ───────────────

const _can = signal({ ai: false, cloud: false, speak: false, dictate: false });
const _speaking = signal(false);

export const can: ReadonlySignal<{ ai: boolean; cloud: boolean; speak: boolean; dictate: boolean }> = _can;
export const speaking: ReadonlySignal<boolean> = _speaking;

/** Private per-person documents. null when there is no cloud store. Used only by store.ts. */
export let cloud: PlatformModule['cloud'] = null;

let sampleApi: SampleApi | null = null;
let ttsApi: TtsApi | null = null;
let dictationApi: DictationApi | null = null;
let downloadsApi: DownloadsApi | null = null;

function setCan(patch: Partial<{ ai: boolean; cloud: boolean; speak: boolean; dictate: boolean }>): void {
  const now = _can.peek();
  const next = { ...now, ...patch };
  if (next.ai !== now.ai || next.cloud !== now.cloud || next.speak !== now.speak || next.dictate !== now.dictate) {
    _can.value = next;
  }
}

// ─────────────── the private store ───────────────

/** Codes after which the private store will not work again during this visit. */
const CLOUD_OFF = new Set(['invalid_argument', 'not_granted', 'revoked', 'capability_disabled', 'capability_removed']);

function cloudOff(): void {
  cloud = null;
  setCan({ cloud: false });
}

function makeCloud(db: DbApi, id: string): NonNullable<PlatformModule['cloud']> {
  // data/users/<id> is the person's own collection; each named document sits directly inside it.
  const ref = (doc: string) => db.collection('data/users/' + id).doc(doc);
  return {
    async read(doc) {
      try {
        const snap = await ref(doc).get();
        if (!snap || !snap.exists) return null;
        const data = snap.data();
        return isRecord(data) ? data : null;
      } catch (e) {
        const code = codeOf(e);
        if (code === 'not_granted' || code === 'revoked') cloudOff();
        throw e;
      }
    },
    async write(doc, data) {
      try {
        await ref(doc).set(data);
      } catch (e) {
        // A refused write means this person cannot write here (or the grant is gone): stop for the visit.
        if (CLOUD_OFF.has(codeOf(e))) cloudOff();
        throw e;
      }
    },
  };
}

async function detectCloud(): Promise<void> {
  const [db, user] = await Promise.all([use<DbApi>('db'), use<UserApi>('user')]);
  if (!db || !user) return;
  let id: string | null = null;
  try {
    id = await user.id();
  } catch {
    id = null;
  }
  // A null id means there is no private subtree. Never fall back to a shared path.
  if (typeof id !== 'string' || !id) return;
  try {
    cloud = makeCloud(db, id);
    setCan({ cloud: true });
  } catch {
    cloud = null;
  }
}

// ─────────────── detection ───────────────

const DETECT_BUDGET_MS = 2500;

const downloadsReady: Promise<void> = use<DownloadsApi>('downloads').then((ns) => {
  downloadsApi = ns && typeof ns.save === 'function' ? ns : null;
});

const settled: Promise<unknown> = Promise.all([
  detectCloud(),
  use<SampleApi>('sample').then((ns) => {
    sampleApi = typeof ns === 'function' ? ns : null;
    if (sampleApi) setCan({ ai: true });
  }),
  use<TtsApi>('tts').then((ns) => {
    ttsApi = ns && typeof ns.speak === 'function' ? ns : null;
    if (ttsApi) setCan({ speak: true });
  }),
  use<DictationApi>('dictation').then((ns) => {
    dictationApi = ns && typeof ns.start === 'function' ? ns : null;
    if (dictationApi) setCan({ dictate: true });
  }),
  downloadsReady,
]).catch(() => undefined);

/**
 * Resolves once capability detection has settled, or after 2.5 seconds, whichever is first.
 * `can` keeps updating after that: a capability that answers late still lights up.
 */
export const platformReady: Promise<void> = host()
  ? new Promise<void>((resolve) => {
      const t = setTimeout(resolve, DETECT_BUDGET_MS);
      void settled.then(() => {
        clearTimeout(t);
        resolve();
      });
    })
  : Promise.resolve();

// ─────────────── ask Claude (for ai.ts only; not part of the contract) ───────────────

/** The sample function, or null when Ask Claude is not available. */
export function getSample(): SampleApi | null {
  return _can.peek().ai ? sampleApi : null;
}

/** Hide Ask Claude for the rest of the visit (the person declined, or it is not offered to them). */
export function disableAi(): void {
  sampleApi = null;
  setCan({ ai: false });
}

// ─────────────── saving a file ───────────────

function framed(): boolean {
  try {
    return window.top !== window.self;
  } catch {
    return true;
  }
}

/** A plain browser download. Works on an ordinary site; inside the host's frame it does nothing. */
function blobDownload(filename: string, text: string, mime: string): boolean {
  try {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    return true;
  } catch {
    return false;
  }
}

/** Save a file to the person's device. Resolves false if they decline or it cannot be done here. */
export async function saveFile(filename: string, text: string, mime: string = 'application/json'): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!text) return false;
  if (host() && !downloadsApi) {
    // The capability may still be on its way; give it the same short budget as first detection.
    await Promise.race([downloadsReady, platformReady]);
  }
  if (downloadsApi) {
    try {
      await downloadsApi.save({ filename, data: text });
      return true;
    } catch (e) {
      const code = codeOf(e);
      if (code === 'not_granted' || code === 'unavailable' || code === 'host_unavailable' || code.startsWith('capability_')) {
        downloadsApi = null;
      }
      return false;
    }
  }
  // Inside the host's frame without the capability, a download link is inert: say so honestly.
  if (framed()) return false;
  return blobDownload(filename, text, mime);
}

// ─────────────── reading aloud ───────────────

const MAX_LINE = 1800;
const MAX_LINES = 100;

/** Break text into lines the reader accepts: at most 2,000 characters each, split at sentence ends. */
function toLines(text: string | string[]): { text: string }[] {
  const out: { text: string }[] = [];
  for (const part of Array.isArray(text) ? text : [text]) {
    for (const para of String(part ?? '').split(/\n{2,}/)) {
      let rest = para.replace(/\s+/g, ' ').trim();
      while (rest.length > MAX_LINE) {
        const head = rest.slice(0, MAX_LINE);
        const cut = Math.max(head.lastIndexOf('. '), head.lastIndexOf('? '), head.lastIndexOf('; '));
        const at = cut > MAX_LINE / 2 ? cut + 1 : head.lastIndexOf(' ') > 0 ? head.lastIndexOf(' ') : MAX_LINE;
        out.push({ text: rest.slice(0, at).trim() });
        rest = rest.slice(at).trim();
      }
      if (rest) out.push({ text: rest });
    }
  }
  return out.slice(0, MAX_LINES);
}

let reading = 0;

/** Read aloud. Call straight from a click. Resolves when finished or stopped; never rejects. */
export function speak(text: string | string[]): Promise<void> {
  const api = ttsApi;
  const lines = toLines(text);
  if (!api || lines.length === 0) return Promise.resolve();
  const mine = ++reading;
  _speaking.value = true;
  let call: Promise<unknown>;
  try {
    // No await before this call: the host only accepts a reading that comes straight from a click.
    call = api.speak(lines);
  } catch {
    call = Promise.reject(undefined);
  }
  return Promise.resolve(call).then(
    () => undefined,
    (e: unknown) => {
      const code = codeOf(e);
      if (code === 'not_granted') {
        // The person turned reading aloud off for this page: hide the control, never work around it.
        ttsApi = null;
        setCan({ speak: false });
      }
    },
  ).then(() => {
    if (mine === reading) _speaking.value = false;
  });
}

export function stopSpeaking(): void {
  reading += 1;
  _speaking.value = false;
  const api = ttsApi;
  if (!api) return;
  try {
    void Promise.resolve(api.stop()).catch(() => undefined);
  } catch {
    /* nothing was playing */
  }
}

// ─────────────── dictation ───────────────

/**
 * Start dictation. Call straight from a click. Returns a stop function, or null when dictation is
 * unavailable. If the person declines, `end` is called and the feature is hidden for the visit.
 */
export function dictate(on: { partial(text: string): void; final(text: string): void; end(): void }): (() => void) | null {
  const api = dictationApi;
  if (!api) return null;
  let over = false;
  const unsubs: (() => void)[] = [];
  const safely = (fn: () => void) => {
    try {
      fn();
    } catch (e) {
      console.error(e);
    }
  };
  const finish = () => {
    if (over) return;
    over = true;
    for (const u of unsubs.splice(0)) safely(u);
    safely(() => on.end());
  };
  try {
    unsubs.push(api.onPartial((e) => !over && safely(() => on.partial(String(e?.text ?? '')))));
    unsubs.push(api.onFinal((e) => !over && safely(() => on.final(String(e?.text ?? '')))));
    let live = false;
    unsubs.push(
      api.onState((e) => {
        if (e?.state === 'listening' || e?.state === 'starting') live = true;
        else if (e?.state === 'idle' && live) {
          if (e.reason === 'not_granted' || e.reason === 'unavailable') {
            dictationApi = null;
            setCan({ dictate: false });
          }
          finish();
        }
      }),
    );
    // No await before start(): it has to come straight from the click.
    void Promise.resolve(api.start()).catch((e: unknown) => {
      const code = codeOf(e);
      if (code === 'not_granted' || code === 'unavailable') {
        dictationApi = null;
        setCan({ dictate: false });
      }
      finish();
    });
  } catch {
    finish();
    return null;
  }
  return () => {
    try {
      // The last words arrive before stop() resolves, so listeners stay on until then.
      void Promise.resolve(api.stop()).then(finish, finish);
    } catch {
      finish();
    }
  };
}

({ platformReady, can, saveFile, speak, stopSpeaking, speaking, dictate, cloud }) satisfies PlatformModule;
