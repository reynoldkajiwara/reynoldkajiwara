/** Marking for all six item types, and the deterministic shuffle the item player uses. */
import type { Answer, GradeModule, Marked } from './contract';
import type { Item } from './types';
import { fold, seeded } from './util';

const ARTICLES = new Set(['the', 'a', 'an']);

/** Folded words without articles. "The Affective Filter" -> ["affective", "filter"]. */
function words(s: string): string[] {
  const all = fold(s).split(' ').filter(Boolean);
  const kept = all.filter((w) => !ARTICLES.has(w));
  return kept.length ? kept : all;
}

/** True when a and b differ by at most one insertion, deletion, substitution or swap of neighbours. */
function withinOneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) {
    // one substitution, or one transposition
    if (a.slice(i + 1) === b.slice(i + 1)) return true;
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }
  const [long, short] = la > lb ? [a, b] : [b, a];
  return long.slice(i + 1) === short.slice(i);
}

function matchesOne(given: string[], accepted: string[]): boolean {
  if (accepted.length === 0) return false;
  if (given.join('') === accepted.join('')) return true; // also "inter language" for "interlanguage"
  if (given.length !== accepted.length) return false;
  let typos = 0;
  for (let i = 0; i < accepted.length; i++) {
    const g = given[i];
    const a = accepted[i];
    if (g === a) continue;
    const lettersOnly = /^[a-z]+$/.test(a) && /^[a-z]+$/.test(g);
    if (!lettersOnly || a.length < 6 || !withinOneEdit(g, a)) return false;
    typos += 1;
    if (typos > 1) return false;
  }
  return true;
}

/** Case, accent, ʻokina, punctuation and article insensitive; tolerates one typo in words of 6+ letters. */
export function clozeMatches(given: string, accepted: string[]): boolean {
  if (typeof given !== 'string' || !Array.isArray(accepted)) return false;
  const g = words(given);
  if (g.length === 0) return false;
  return accepted.some((a) => typeof a === 'string' && matchesOne(g, words(a)));
}

const same = (a: unknown, b: unknown) => typeof a === 'string' && typeof b === 'string' && a.trim() === b.trim();

/** All right is correct; one slip (at most two entries out of place, at least two in place) is partial. */
function verdict(detail: boolean[]): Marked {
  const right = detail.filter(Boolean).length;
  const wrong = detail.length - right;
  const correct: Marked['correct'] = wrong === 0 ? true : wrong <= 2 && right >= 2 ? 'partial' : false;
  return { correct, detail };
}

export function mark(item: Item, answer: Answer): Marked {
  if (!item || !answer || item.type !== answer.type) return { correct: false };
  switch (item.type) {
    case 'mcq':
      return { correct: answer.type === 'mcq' && answer.choice === item.answer };
    case 'tf':
      return { correct: answer.type === 'tf' && answer.value === item.answer };
    case 'cloze':
      return { correct: answer.type === 'cloze' && clozeMatches(answer.text, item.answers) };
    case 'recall': {
      if (answer.type !== 'recall') return { correct: false };
      return { correct: answer.self === 'again' ? false : answer.self === 'hard' ? 'partial' : true };
    }
    case 'match': {
      if (answer.type !== 'match' || !Array.isArray(answer.pairs)) return { correct: false };
      const chosen = new Map<string, string>();
      for (const p of answer.pairs) {
        if (Array.isArray(p) && typeof p[0] === 'string') chosen.set(p[0].trim(), p[1]);
      }
      return verdict(item.pairs.map(([left, right]) => same(chosen.get(left.trim()), right)));
    }
    case 'order': {
      if (answer.type !== 'order' || !Array.isArray(answer.sequence)) return { correct: false };
      const seq = answer.sequence;
      if (seq.length !== item.sequence.length) {
        return { correct: false, detail: item.sequence.map((s, i) => same(seq[i], s)) };
      }
      return verdict(item.sequence.map((s, i) => same(seq[i], s)));
    }
    default:
      return { correct: false };
  }
}

/** Deterministic shuffle so a card looks the same within a day but differs across days. */
export function shuffled<T>(xs: T[], seed: string): T[] {
  const out = xs.slice();
  const rand = seeded(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

({ mark, clozeMatches, shuffled }) satisfies GradeModule;
