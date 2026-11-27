/**
 * The learner's state: one signal, replaced on every change, saved local-first.
 *
 * Local storage is written after every change (debounced, flushed when the page is hidden).
 * When the host lends a private per-person store, its documents are read once, merged in
 * (per record, the newer `at` wins), and from then on only the documents that changed are written.
 */
import { effect, signal } from '@preact/signals';
import type { ReadonlySignal } from '@preact/signals';
import type { StoreModule } from './contract';
import { STRAND_IDS } from './types';
import type {
  CardState, ConceptState, DayLog, FieldNote, Goal, Grade, Prefs, StrandId, UserState,
} from './types';
import { STORAGE_KEY } from './brand';
import { dayNumber, isoDay } from './dates';
import { schedule } from './srs';
import type { CardStateX } from './srs';
import * as platform from './platform';
import { clamp, isRecord, safeStorage } from './util';
import type { StorageLike } from './util';

/**
 * UserState plus two fields only syncing needs. They ride along on the state object, in backups
 * and in the cloud documents, and the interface never has to look at them.
 *   gone:    field-note id -> when it was deleted, so a deleted note is not brought back by a merge.
 *   resetAt: when "reset everything" was last used; records older than this are dropped by a merge.
 */
export type UserStateX = UserState & { gone?: Record<string, number>; resetAt?: number };

/** Where a blob that could not be read is kept, so nothing is ever silently destroyed. */
export const BACKUP_KEY = `${STORAGE_KEY}.unreadable`;

const LOCAL_DEBOUNCE_MS = 400;
const CLOUD_DEBOUNCE_MS = 2500;
const CLOUD_READ_TIMEOUT_MS = 8000;
const CLOUD_RETRY_MS = 1500;
/** One answer never counts for more than this many seconds of study (a tab left open is not study). */
const MAX_ANSWER_SECS = 300;

// ─────────────── defaults and validation ───────────────

export function defaultState(): UserState {
  return {
    v: 1,
    prefs: {
      welcomed: false,
      goals: [],
      focus: [],
      minutes: 10,
      newPerDay: 3,
      theme: 'system',
      confidenceChecks: true,
      calm: false,
      at: 0,
    },
    cards: {},
    concepts: {},
    days: {},
    notes: [],
    stances: {},
    answers: {},
  };
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const count = (x: unknown): number => (num(x) && x > 0 ? x : 0);
const stamp = (x: unknown): number => (num(x) && x > 0 ? x : 0);
const GOALS: readonly Goal[] = ['explain', 'careers', 'talks', 'fundamentals'];

function entries(x: unknown): [string, unknown][] {
  if (!isRecord(x)) return [];
  return Object.entries(x).filter(([k]) => k.length > 0 && k.length <= 200 && !UNSAFE_KEYS.has(k));
}

function coerceCard(x: unknown): CardStateX | null {
  if (!isRecord(x)) return null;
  const { stability, difficulty, due, last, reps, lapses, at, lapsed } = x;
  if (!num(stability) || !num(difficulty) || !num(due) || !num(last)) return null;
  const card: CardStateX = {
    stability: clamp(stability, 0.1, 3650),
    difficulty: clamp(difficulty, 1, 10),
    due: Math.round(due),
    last: Math.round(last),
    reps: Math.round(count(reps)),
    lapses: Math.round(count(lapses)),
    at: stamp(at),
  };
  if (num(lapsed) && lapsed >= 0) card.lapsed = Math.round(lapsed);
  return card;
}

function coerceConcept(x: unknown): ConceptState | null {
  if (!isRecord(x)) return null;
  const out: ConceptState = { at: stamp(x.at) };
  if (num(x.seen) && x.seen > 0) out.seen = x.seen;
  if (num(x.learned) && x.learned > 0) out.learned = x.learned;
  if (x.starred === true) out.starred = true;
  if (typeof x.note === 'string' && x.note) out.note = x.note;
  if (typeof x.teachBack === 'string' && x.teachBack) out.teachBack = x.teachBack;
  return out;
}

function coerceDay(x: unknown): DayLog | null {
  if (!isRecord(x)) return null;
  const cal = Array.isArray(x.cal) ? x.cal : [];
  return {
    n: count(x.n),
    ok: count(x.ok),
    secs: count(x.secs),
    lessons: count(x.lessons),
    cal: [count(cal[0]), count(cal[1]), count(cal[2]), count(cal[3])],
  };
}

function coerceNote(x: unknown): FieldNote | null {
  if (!isRecord(x) || typeof x.id !== 'string' || !x.id || UNSAFE_KEYS.has(x.id)) return null;
  const note: FieldNote = {
    id: x.id.slice(0, 200),
    date: typeof x.date === 'string' ? x.date : '',
    title: typeof x.title === 'string' ? x.title : '',
    body: typeof x.body === 'string' ? x.body : '',
    concepts: Array.isArray(x.concepts) ? x.concepts.filter((c): c is string => typeof c === 'string') : [],
    at: stamp(x.at),
  };
  if (typeof x.by === 'string' && x.by) note.by = x.by;
  return note;
}

function coerceText(x: unknown): { text: string; at: number } | null {
  if (!isRecord(x) || typeof x.text !== 'string') return null;
  return { text: x.text, at: stamp(x.at) };
}

function coercePrefs(x: unknown): Prefs {
  const d = defaultState().prefs;
  if (!isRecord(x)) return d;
  const strands: readonly string[] = STRAND_IDS;
  const uniq = <T>(xs: T[]) => [...new Set(xs)];
  return {
    welcomed: x.welcomed === true,
    goals: Array.isArray(x.goals) ? uniq(x.goals.filter((g): g is Goal => GOALS.includes(g as Goal))) : d.goals,
    focus: Array.isArray(x.focus) ? uniq(x.focus.filter((s): s is StrandId => strands.includes(s as string))) : d.focus,
    minutes: x.minutes === 5 || x.minutes === 10 || x.minutes === 20 ? x.minutes : d.minutes,
    newPerDay: num(x.newPerDay) ? clamp(Math.round(x.newPerDay), 0, 10) : d.newPerDay,
    theme: x.theme === 'light' || x.theme === 'dark' || x.theme === 'system' ? x.theme : d.theme,
    confidenceChecks: typeof x.confidenceChecks === 'boolean' ? x.confidenceChecks : d.confidenceChecks,
    calm: x.calm === true,
    at: stamp(x.at),
  };
}

function coerceMap<T>(x: unknown, one: (v: unknown) => T | null): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [k, v] of entries(x)) {
    const ok = one(v);
    if (ok) out[k] = ok;
  }
  return out;
}

const byNewest = (a: FieldNote, b: FieldNote) => b.at - a.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * Read anything as a state. Returns null when it is not a version 1 state at all;
 * otherwise keeps every record that is well formed and drops the rest.
 */
export function coerceState(raw: unknown): UserStateX | null {
  if (!isRecord(raw) || raw.v !== 1) return null;
  const notes = new Map<string, FieldNote>();
  if (Array.isArray(raw.notes)) {
    for (const n of raw.notes) {
      const note = coerceNote(n);
      const had = note && notes.get(note.id);
      if (note && (!had || had.at < note.at)) notes.set(note.id, note);
    }
  }
  const out: UserStateX = {
    v: 1,
    prefs: coercePrefs(raw.prefs),
    cards: coerceMap(raw.cards, coerceCard),
    concepts: coerceMap(raw.concepts, coerceConcept),
    days: Object.fromEntries(
      Object.entries(coerceMap(raw.days, coerceDay)).filter(([k]) => /^\d{4}-\d{2}-\d{2}$/.test(k)),
    ),
    notes: [...notes.values()].sort(byNewest),
    stances: coerceMap(raw.stances, coerceText),
    answers: coerceMap(raw.answers, coerceText),
  };
  const gone = coerceMap(raw.gone, (v) => (num(v) && v > 0 ? v : null));
  if (Object.keys(gone).length) out.gone = gone;
  if (num(raw.resetAt) && raw.resetAt > 0) out.resetAt = raw.resetAt;
  return out;
}

// ─────────────── merging ───────────────

/** JSON with object keys in a fixed order, so equal data always gives an equal string. */
function stableJson(v: unknown): string {
  return JSON.stringify(v, (_k, val: unknown) =>
    isRecord(val) ? Object.fromEntries(Object.keys(val).sort().map((k) => [k, val[k]])) : val,
  );
}

/** The newer of two records. A tie is settled by content, so the answer does not depend on argument order. */
function newer<T extends { at: number }>(x: T | undefined, y: T | undefined): T | undefined {
  if (!x) return y;
  if (!y) return x;
  if (x.at !== y.at) return x.at > y.at ? x : y;
  if (x === y) return x;
  return stableJson(x) >= stableJson(y) ? x : y;
}

function mergeMaps<T extends { at: number }>(
  a: Record<string, T>,
  b: Record<string, T>,
  floor: number,
  join: (x: T | undefined, y: T | undefined) => T | undefined = newer,
): Record<string, T> {
  const out: Record<string, T> = {};
  // With no reset on record nothing is too old, not even a record that carries no timestamp.
  const alive = (r: T | undefined) => (r && (floor === 0 || r.at > floor) ? r : undefined);
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const r = join(alive(a[k]), alive(b[k]));
    if (r) out[k] = r;
  }
  return out;
}

const earliest = (x?: number, y?: number) => (x === undefined ? y : y === undefined ? x : Math.min(x, y));

/** Newer record wins, except that having seen or learned a concept is never forgotten. */
function joinConcepts(x: ConceptState | undefined, y: ConceptState | undefined): ConceptState | undefined {
  const w = newer(x, y);
  if (!w || !x || !y) return w;
  const seen = earliest(x.seen, y.seen);
  const learned = earliest(x.learned, y.learned);
  if (seen === w.seen && learned === w.learned) return w;
  const out: ConceptState = { ...w };
  if (seen !== undefined) out.seen = seen;
  if (learned !== undefined) out.learned = learned;
  return out;
}

function mergeDay(x: DayLog | undefined, y: DayLog | undefined): DayLog {
  if (!x) return y as DayLog;
  if (!y) return x;
  return {
    n: Math.max(x.n, y.n),
    ok: Math.max(x.ok, y.ok),
    secs: Math.max(x.secs, y.secs),
    lessons: Math.max(x.lessons, y.lessons),
    cal: [0, 1, 2, 3].map((i) => Math.max(x.cal[i] ?? 0, y.cal[i] ?? 0)) as DayLog['cal'],
  };
}

/** Pure merge used for imports and device sync: per record, the newer `at` wins. */
export function mergeStates(a: UserState, b: UserState): UserState {
  const ax = a as UserStateX;
  const bx = b as UserStateX;
  const floor = Math.max(ax.resetAt ?? 0, bx.resetAt ?? 0);
  const floorDay = floor > 0 ? isoDay(new Date(floor)) : '';

  const days: Record<string, DayLog> = {};
  for (const k of new Set([...Object.keys(a.days), ...Object.keys(b.days)])) {
    if (k >= floorDay) days[k] = mergeDay(a.days[k], b.days[k]);
  }

  const gone: Record<string, number> = {};
  for (const src of [ax.gone ?? {}, bx.gone ?? {}]) {
    for (const [id, at] of Object.entries(src)) gone[id] = Math.max(gone[id] ?? 0, at);
  }
  const notes = new Map<string, FieldNote>();
  for (const n of [...a.notes, ...b.notes]) {
    if ((floor > 0 && n.at <= floor) || (gone[n.id] !== undefined && gone[n.id] >= n.at)) continue;
    notes.set(n.id, newer(notes.get(n.id), n) as FieldNote);
  }

  const out: UserStateX = {
    v: 1,
    prefs: newer(a.prefs, b.prefs) as Prefs,
    cards: mergeMaps<CardState>(a.cards, b.cards, floor),
    concepts: mergeMaps(a.concepts, b.concepts, floor, joinConcepts),
    days,
    notes: [...notes.values()].sort(byNewest),
    stances: mergeMaps(a.stances, b.stances, floor),
    answers: mergeMaps(a.answers, b.answers, floor),
  };
  if (Object.keys(gone).length) out.gone = gone;
  if (floor > 0) out.resetAt = floor;
  return out;
}

// ─────────────── the signals ───────────────

const _state = signal<UserState>(defaultState());
const _ready = signal(false);
const _saving = signal<'device' | 'syncing' | 'account' | 'offline'>('device');

/** The learner's state. Replace, never mutate: always go through the actions below. */
export const state: ReadonlySignal<UserState> = _state;
/** True once local state has loaded. Cloud state, when there is any, is merged in afterwards. */
export const ready: ReadonlySignal<boolean> = _ready;
/** Where state is being kept. */
export const saving: ReadonlySignal<'device' | 'syncing' | 'account' | 'offline'> = _saving;

const _deviceStorage = signal(true);
/**
 * False when this browser refuses local storage (blocked site data, some private windows, embedded
 * pages with storage partitioned away). Then `saving === 'device'` keeps nothing past this visit.
 */
export const deviceStorage: ReadonlySignal<boolean> = _deviceStorage;

const env: { now: () => number; storage: StorageLike } = {
  now: () => Date.now(),
  storage: safeStorage('localStorage'),
};

// ─────────────── local persistence ───────────────

let localTimer: ReturnType<typeof setTimeout> | null = null;

function saveLocal(): void {
  if (localTimer) clearTimeout(localTimer);
  localTimer = null;
  let json: string;
  try {
    json = JSON.stringify(_state.peek());
  } catch {
    return;
  }
  env.storage.setItem(STORAGE_KEY, json);
}

/** Write local storage now if a write is waiting. */
export function flushLocal(): void {
  if (localTimer) saveLocal();
}

function scheduleLocal(): void {
  if (localTimer) clearTimeout(localTimer);
  localTimer = setTimeout(saveLocal, LOCAL_DEBOUNCE_MS);
}

/** Write, read back and remove a probe key. safeStorage swallows the throw, so a refusal reads as null. */
function probeStorage(): boolean {
  const key = `${STORAGE_KEY}.probe`;
  env.storage.setItem(key, '1');
  const ok = env.storage.getItem(key) === '1';
  env.storage.removeItem(key);
  return ok;
}

function loadLocal(): UserState {
  const raw = env.storage.getItem(STORAGE_KEY);
  if (raw === null || raw === '') return defaultState();
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = undefined;
  }
  const ok = coerceState(parsed);
  if (ok) return ok;
  // Unreadable or from a version this build does not know: keep the blob, start clean.
  env.storage.setItem(BACKUP_KEY, raw);
  return defaultState();
}

// ─────────────── cloud documents ───────────────

/** The store's view of platform.cloud, so tests can pass a fake. */
export interface CloudLike {
  read(doc: string): Promise<Record<string, unknown> | null>;
  write(doc: string, data: Record<string, unknown>): Promise<void>;
}

const DOCS = ['prefs', 'cards', 'concepts', 'log', 'notes'] as const;
type DocName = (typeof DOCS)[number];

/** The parts of the state a document holds. A document is dirty when any of these was replaced. */
function slices(doc: DocName, s: UserStateX): unknown[] {
  switch (doc) {
    case 'prefs': return [s.prefs, s.resetAt];
    case 'cards': return [s.cards];
    case 'concepts': return [s.concepts];
    case 'log': return [s.days, s.stances, s.answers];
    case 'notes': return [s.notes, s.gone];
  }
}

/** Cards are stored as short arrays: there can be a thousand of them and a document has a size limit. */
function packCard(c: CardStateX): number[] {
  return [c.stability, c.difficulty, c.due, c.last, c.reps, c.lapses, c.at, c.lapsed ?? -1];
}

function unpackCard(x: unknown): unknown {
  if (!Array.isArray(x)) return x;
  const [stability, difficulty, due, last, reps, lapses, at, lapsed] = x as unknown[];
  return { stability, difficulty, due, last, reps, lapses, at, lapsed };
}

function encodeDoc(doc: DocName, s: UserStateX): Record<string, unknown> {
  switch (doc) {
    case 'prefs': return { v: 1, prefs: s.prefs, resetAt: s.resetAt ?? 0 };
    case 'cards':
      return { v: 1, cards: Object.fromEntries(Object.entries(s.cards).map(([k, c]) => [k, packCard(c)])) };
    case 'concepts': return { v: 1, concepts: s.concepts };
    case 'log': return { v: 1, days: s.days, stances: s.stances, answers: s.answers };
    case 'notes': return { v: 1, notes: s.notes, gone: s.gone ?? {} };
  }
}

function decodeDocs(docs: Partial<Record<DocName, Record<string, unknown> | null>>): UserStateX {
  const get = (doc: DocName, field: string): unknown => {
    const d = docs[doc];
    return isRecord(d) ? d[field] : undefined;
  };
  const cards = get('cards', 'cards');
  const raw = {
    v: 1,
    prefs: get('prefs', 'prefs'),
    resetAt: get('prefs', 'resetAt'),
    cards: isRecord(cards) ? Object.fromEntries(Object.entries(cards).map(([k, c]) => [k, unpackCard(c)])) : {},
    concepts: get('concepts', 'concepts'),
    days: get('log', 'days'),
    stances: get('log', 'stances'),
    answers: get('log', 'answers'),
    notes: get('notes', 'notes'),
    gone: get('notes', 'gone'),
  };
  return coerceState(raw) ?? (defaultState() as UserStateX);
}

/** Codes after which the private store is not coming back during this visit. */
const CLOUD_OFF_CODES = new Set([
  'invalid_argument', 'not_granted', 'revoked', 'capability_disabled', 'capability_removed', 'transform_error',
]);
const codeOf = (e: unknown): string => (isRecord(e) && typeof e.code === 'string' ? e.code : '');

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject({ code: 'unavailable', message: 'timed out' }), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

let cloud: CloudLike | null = null;
let attaching: Promise<void> | null = null;
/** True when reading the cloud failed, so nothing may be written there (it would overwrite unseen data). */
let readFailed = false;
/** What each cloud document is known to hold, as stable JSON. */
let synced: Partial<Record<DocName, string>> = {};
/** The state slices each document was last written (or found equal) from. */
let clean: Partial<Record<DocName, unknown[]>> = {};
const inFlight = new Set<DocName>();
const failed = new Set<DocName>();
let cloudTimer: ReturnType<typeof setTimeout> | null = null;

function isDirty(doc: DocName): boolean {
  const was = clean[doc];
  const now = slices(doc, _state.peek());
  return !was || was.length !== now.length || was.some((x, i) => x !== now[i]);
}

function refreshSaving(): void {
  let next: 'device' | 'syncing' | 'account' | 'offline';
  if (attaching) next = 'syncing';
  else if (!cloud) next = readFailed ? 'offline' : 'device';
  else if (inFlight.size > 0 || cloudTimer) next = 'syncing';
  else if (DOCS.some((d) => failed.has(d) && isDirty(d))) next = 'offline';
  else if (DOCS.some(isDirty)) next = 'syncing';
  else next = 'account';
  if (_saving.peek() !== next) _saving.value = next;
}

function detachCloud(): void {
  cloud = null;
  if (cloudTimer) clearTimeout(cloudTimer);
  cloudTimer = null;
  failed.clear();
  refreshSaving();
}

async function writeDoc(doc: DocName): Promise<void> {
  const target = cloud;
  if (!target || inFlight.has(doc)) return;
  const s = _state.peek() as UserStateX;
  const from = slices(doc, s);
  let body: Record<string, unknown>;
  let json: string;
  try {
    // A plain JSON copy: no undefined values, nothing shared with live state.
    body = JSON.parse(JSON.stringify(encodeDoc(doc, s))) as Record<string, unknown>;
    json = stableJson(body);
  } catch {
    return;
  }
  if (json === synced[doc]) {
    clean[doc] = from;
    failed.delete(doc);
    return;
  }
  inFlight.add(doc);
  refreshSaving();
  let ok = false;
  let off = false;
  try {
    await target.write(doc, body);
    ok = true;
  } catch (e1) {
    off = CLOUD_OFF_CODES.has(codeOf(e1));
    if (!off) {
      // One retry after a short, slightly random pause. Never a loop.
      await sleep(CLOUD_RETRY_MS + Math.floor(Math.random() * 500));
      if (cloud === target) {
        try {
          await target.write(doc, body);
          ok = true;
        } catch (e2) {
          off = CLOUD_OFF_CODES.has(codeOf(e2));
        }
      }
    }
  }
  inFlight.delete(doc);
  if (cloud !== target) {
    refreshSaving();
    return;
  }
  if (ok) {
    synced[doc] = json;
    clean[doc] = from;
    failed.delete(doc);
    if (isDirty(doc)) scheduleCloud();
  } else if (off) {
    detachCloud();
    return;
  } else {
    failed.add(doc);
  }
  refreshSaving();
}

/** Write every document that changed and is not already being written. */
export function flushCloud(): void {
  if (cloudTimer) clearTimeout(cloudTimer);
  cloudTimer = null;
  if (cloud) {
    for (const doc of DOCS) {
      if (isDirty(doc) && !inFlight.has(doc)) void writeDoc(doc);
    }
  }
  refreshSaving();
}

function scheduleCloud(): void {
  if (!cloud) return;
  if (cloudTimer) clearTimeout(cloudTimer);
  cloudTimer = setTimeout(flushCloud, CLOUD_DEBOUNCE_MS);
  refreshSaving();
}

async function readAll(c: CloudLike): Promise<Partial<Record<DocName, Record<string, unknown> | null>>> {
  const docs: Partial<Record<DocName, Record<string, unknown> | null>> = {};
  await Promise.all(
    DOCS.map(async (d) => {
      docs[d] = await withTimeout(c.read(d), CLOUD_READ_TIMEOUT_MS);
    }),
  );
  return docs;
}

/** Read the cloud documents, merge them into local state, and start writing changes back. */
export function attachCloud(c: CloudLike): Promise<void> {
  if (cloud === c) return Promise.resolve();
  if (attaching) return attaching;
  readFailed = false;
  attaching = (async () => {
    let docs: Partial<Record<DocName, Record<string, unknown> | null>> | null = null;
    try {
      docs = await readAll(c);
    } catch (e1) {
      if (!CLOUD_OFF_CODES.has(codeOf(e1))) {
        await sleep(CLOUD_RETRY_MS);
        try {
          docs = await readAll(c);
        } catch {
          docs = null;
        }
      }
    }
    attaching = null;
    if (!docs) {
      readFailed = true;
      refreshSaving();
      return;
    }
    const remote = decodeDocs(docs);
    const blank = defaultState() as UserStateX;
    synced = {};
    clean = {};
    failed.clear();
    for (const d of DOCS) {
      // A document that does not exist yet counts as holding the defaults, so a new learner writes nothing.
      synced[d] = stableJson(JSON.parse(JSON.stringify(encodeDoc(d, docs[d] ? remote : blank))));
    }
    const merged = mergeStates(_state.peek(), remote);
    cloud = c;
    if (stableJson(merged) !== stableJson(_state.peek())) {
      _state.value = merged;
      scheduleLocal();
    }
    flushCloud();
  })();
  refreshSaving();
  return attaching;
}

// ─────────────── start up ───────────────

let started: Promise<void> | null = null;
let fromPlatform = false;

function commit(next: UserState): void {
  if (next === _state.peek()) return;
  _state.value = next;
  scheduleLocal();
  scheduleCloud();
  refreshSaving();
}

function update(fn: (s: UserStateX) => UserStateX): void {
  commit(fn(_state.peek() as UserStateX));
}

/** Load local state at once. The private store, when the host has one, is merged in when it answers. */
export function initStore(): Promise<void> {
  if (started) return started;
  _state.value = loadLocal();
  _deviceStorage.value = probeStorage();
  _ready.value = true;
  started = Promise.resolve();

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    const hidden = () => {
      flushLocal();
      if (cloudTimer) flushCloud();
    };
    window.addEventListener('pagehide', hidden);
    window.addEventListener('online', () => {
      if (cloud && DOCS.some(isDirty)) scheduleCloud();
      // The first read failed while offline: now is the time to try it once more.
      else if (!cloud && !attaching && readFailed && platform.can.peek().cloud && platform.cloud) {
        void attachCloud(platform.cloud);
      }
    });
    window.addEventListener('storage', (e: StorageEvent) => {
      // The same learner in another tab of this browser.
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const other = coerceState(JSON.parse(e.newValue));
        if (!other) return;
        const merged = mergeStates(_state.peek(), other);
        if (stableJson(merged) !== stableJson(_state.peek())) {
          _state.value = merged;
          scheduleCloud();
          refreshSaving();
        }
      } catch {
        /* another tab wrote something unreadable; ignore it */
      }
    });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') hidden();
      });
    }
  }

  // The private store can arrive seconds after first paint, and can be withdrawn during a visit.
  effect(() => {
    const on = platform.can.value.cloud;
    const c = platform.cloud;
    if (on && c && !cloud && !attaching) {
      fromPlatform = true;
      void attachCloud(c);
    } else if (!on && fromPlatform && cloud) {
      fromPlatform = false;
      detachCloud();
    }
  });
  return started;
}

// ─────────────── actions ───────────────

export function setPrefs(patch: Partial<Prefs>): void {
  update((s) => ({ ...s, prefs: coercePrefs({ ...s.prefs, ...patch, at: env.now() }) }));
}

const emptyDay = (): DayLog => ({ n: 0, ok: 0, secs: 0, lessons: 0, cal: [0, 0, 0, 0] });

/** Low level: used by session.ts. Updates the card and the day log, nothing else. */
export function recordAnswer(
  itemId: string,
  r: { grade: Grade; correct: boolean | 'partial'; sure?: boolean; secs: number },
  /** schedule: false logs the answer without creating or moving a review card (used for previews of unlearned concepts). */
  opts: { schedule?: boolean } = {},
): void {
  if (typeof itemId !== 'string' || !itemId || UNSAFE_KEYS.has(itemId)) return;
  const keepCard = opts.schedule === false;
  const now = env.now();
  const date = new Date(now);
  const key = isoDay(date);
  update((s) => {
    const card = keepCard ? undefined : schedule(s.cards[itemId], r.grade, dayNumber(date), itemId, now);
    const day = s.days[key] ?? emptyDay();
    const right = r.correct === true;
    const cal = [...day.cal] as DayLog['cal'];
    if (r.sure !== undefined) cal[(r.sure ? 0 : 2) + (right ? 0 : 1)] += 1;
    const secs = num(r.secs) ? clamp(r.secs, 0, MAX_ANSWER_SECS) : 0;
    return {
      ...s,
      cards: card ? { ...s.cards, [itemId]: card } : s.cards,
      days: { ...s.days, [key]: { ...day, n: day.n + 1, ok: day.ok + (right ? 1 : 0), secs: day.secs + secs, cal } },
    };
  });
}

function patchConcept(id: string, fn: (c: ConceptState, now: number) => ConceptState | null): void {
  if (typeof id !== 'string' || !id || UNSAFE_KEYS.has(id)) return;
  update((s) => {
    const now = env.now();
    const next = fn(s.concepts[id] ?? { at: 0 }, now);
    return next ? { ...s, concepts: { ...s.concepts, [id]: { ...next, at: now } } } : s;
  });
}

export function markSeen(conceptId: string): void {
  patchConcept(conceptId, (c, now) => (c.seen ? null : { ...c, seen: now }));
}

export function markLearned(conceptId: string): void {
  patchConcept(conceptId, (c, now) => (c.learned ? null : { ...c, seen: c.seen ?? now, learned: now }));
}

export function toggleStar(conceptId: string): void {
  patchConcept(conceptId, (c) => {
    const { starred, ...rest } = c;
    return starred ? rest : { ...rest, starred: true };
  });
}

export function setNote(conceptId: string, note: string): void {
  patchConcept(conceptId, (c) => {
    const { note: had, ...rest } = c;
    const text = typeof note === 'string' ? note : '';
    if ((had ?? '') === text) return null;
    return text ? { ...rest, note: text } : rest;
  });
}

export function setTeachBack(conceptId: string, text: string): void {
  patchConcept(conceptId, (c) => {
    const { teachBack: had, ...rest } = c;
    const next = typeof text === 'string' ? text : '';
    if ((had ?? '') === next) return null;
    return next ? { ...rest, teachBack: next } : rest;
  });
}

export function logLesson(secs: number): void {
  const key = isoDay(new Date(env.now()));
  update((s) => {
    const day = s.days[key] ?? emptyDay();
    const add = num(secs) ? clamp(secs, 0, 3600) : 0;
    return { ...s, days: { ...s.days, [key]: { ...day, lessons: day.lessons + 1, secs: day.secs + add } } };
  });
}

function newId(now: number): string {
  let salt = '';
  try {
    const bytes = new Uint8Array(4);
    globalThis.crypto.getRandomValues(bytes);
    salt = [...bytes].map((b) => b.toString(36)).join('');
  } catch {
    salt = Math.floor(Math.random() * 1e9).toString(36);
  }
  return `n-${now.toString(36)}-${salt}`;
}

export function saveFieldNote(note: Omit<FieldNote, 'at' | 'id'> & { id?: string }): FieldNote {
  const now = env.now();
  const saved = coerceNote({ ...note, id: note.id || newId(now), at: now }) as FieldNote;
  update((s) => ({ ...s, notes: [saved, ...s.notes.filter((n) => n.id !== saved.id)].sort(byNewest) }));
  return saved;
}

export function deleteFieldNote(id: string): void {
  if (typeof id !== 'string' || !id || UNSAFE_KEYS.has(id)) return;
  update((s) => ({
    ...s,
    notes: s.notes.filter((n) => n.id !== id),
    gone: { ...(s.gone ?? {}), [id]: env.now() },
  }));
}

export function setStance(debateId: string, text: string): void {
  if (typeof debateId !== 'string' || !debateId || UNSAFE_KEYS.has(debateId)) return;
  update((s) => ({ ...s, stances: { ...s.stances, [debateId]: { text: String(text ?? ''), at: env.now() } } }));
}

export function setDeskAnswer(scenarioId: string, text: string): void {
  if (typeof scenarioId !== 'string' || !scenarioId || UNSAFE_KEYS.has(scenarioId)) return;
  update((s) => ({ ...s, answers: { ...s.answers, [scenarioId]: { text: String(text ?? ''), at: env.now() } } }));
}

// ─────────────── backup ───────────────

/** A JSON backup of everything the learner has made. */
export function exportState(): string {
  return JSON.stringify(
    { app: 'ao-field-guide', format: 1, exportedAt: new Date(env.now()).toISOString(), state: _state.peek() },
    null,
    1,
  );
}

const NOT_A_BACKUP = 'That file is not a backup from this app.';

/** Merge a backup into current state (newest record wins). Returns a short summary, or throws on a bad file. */
export function importState(json: string): { cards: number; concepts: number; notes: number } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(String(json));
  } catch {
    throw new Error(NOT_A_BACKUP);
  }
  const incoming = coerceState(isRecord(parsed) && isRecord(parsed.state) ? parsed.state : parsed);
  if (!incoming) throw new Error(NOT_A_BACKUP);
  commit(mergeStates(_state.peek(), incoming));
  return {
    cards: Object.keys(incoming.cards).length,
    concepts: Object.keys(incoming.concepts).length,
    notes: incoming.notes.length,
  };
}

/** Start over. The reset is remembered, so an older copy on another device cannot bring the past back. */
export function resetAll(): void {
  const now = env.now();
  const fresh = defaultState() as UserStateX;
  fresh.prefs = { ...fresh.prefs, at: now };
  fresh.resetAt = now;
  commit(fresh);
  saveLocal();
}

/** For tests: swap the clock and storage, and put the module back to its just-loaded condition. */
export const storeTestHooks = {
  reset(opts: { now?: () => number; storage?: StorageLike } = {}): void {
    if (localTimer) clearTimeout(localTimer);
    if (cloudTimer) clearTimeout(cloudTimer);
    localTimer = null;
    cloudTimer = null;
    cloud = null;
    attaching = null;
    readFailed = false;
    fromPlatform = false;
    synced = {};
    clean = {};
    inFlight.clear();
    failed.clear();
    started = null;
    env.now = opts.now ?? (() => Date.now());
    env.storage = opts.storage ?? safeStorage('localStorage');
    _state.value = defaultState();
    _ready.value = false;
    _saving.value = 'device';
    _deviceStorage.value = true;
  },
};

({
  state, ready, saving, deviceStorage, initStore, setPrefs, recordAnswer, markSeen, markLearned, toggleStar, setNote,
  setTeachBack, logLesson, saveFieldNote, deleteFieldNote, setStance, setDeskAnswer, exportState,
  importState, resetAll, defaultState, mergeStates,
}) satisfies StoreModule;
