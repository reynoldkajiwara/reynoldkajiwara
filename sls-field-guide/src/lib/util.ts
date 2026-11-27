/**
 * Small shared helpers for the logic layer: text folding, a seeded random source,
 * and storage access that can never throw. Not part of the contract; lib modules only.
 */

/** Combining marks left behind by NFD normalisation. */
const MARKS = /[̀-ͯ]/g;
/** ʻokina and the apostrophes people type in its place. */
const OKINA = /[ʻ'’‘`]/g;

/**
 * Lower-case, accent- and ʻokina-free text with single spaces between words.
 * "Hawaiʻi" -> "hawaii", "Mānoa" -> "manoa". The same folding slug() uses, with spaces kept.
 */
export function fold(s: string): string {
  return String(s ?? '')
    .normalize('NFD')
    .replace(MARKS, '')
    .replace(OKINA, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** 32-bit FNV-1a hash of a string. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // A final avalanche so that near-identical strings give unrelated seeds.
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** mulberry32: a tiny seeded generator of numbers in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random source seeded from a string. */
export function seeded(seed: string): () => number {
  return mulberry32(hashString(seed));
}

export function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

export function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

/** The subset of Storage the app uses, so tests can pass a plain object. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function browserStorage(kind: 'localStorage' | 'sessionStorage'): StorageLike | null {
  try {
    const s = (globalThis as unknown as Record<string, StorageLike | undefined>)[kind];
    return s ?? null;
  } catch {
    return null;
  }
}

/** Storage that swallows every failure: private windows, blocked site data, full quota. */
export function safeStorage(kind: 'localStorage' | 'sessionStorage', override?: () => StorageLike | null): StorageLike {
  const get = () => (override ? override() : browserStorage(kind));
  return {
    getItem(key) {
      try {
        return get()?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    setItem(key, value) {
      try {
        get()?.setItem(key, value);
      } catch {
        /* storage is a convenience, never a requirement */
      }
    },
    removeItem(key) {
      try {
        get()?.removeItem(key);
      } catch {
        /* same */
      }
    },
  };
}

/** A Map-backed StorageLike for tests and for pages where storage is blocked. */
export function memoryStorage(initial: Record<string, string> = {}): StorageLike & { dump(): Record<string, string> } {
  const m = new Map(Object.entries(initial));
  return {
    getItem: (k) => (m.has(k) ? (m.get(k) as string) : null),
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    dump: () => Object.fromEntries(m),
  };
}
