/** Small helpers shared by the Practice screens. */
import type { ContentIndex } from '../../lib/contract';
import { untilLabel } from '../../lib/dates';
import type { Concept, Item, UserState } from '../../lib/types';

/** "1 question", "12 questions" */
export function plural(n: number, one: string, many: string = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "40 sec", "about 4 min" */
export function timeSpent(secs: number): string {
  if (secs < 60) return `${Math.max(1, Math.round(secs))} sec`;
  return `about ${Math.round(secs / 60)} min`;
}

/** The first day after today on which something comes due, and how much. null when nothing is scheduled. */
export function nextReview(ix: ContentIndex, s: UserState, today: number): { day: number; count: number } | null {
  let day = Number.POSITIVE_INFINITY;
  let count = 0;
  for (const [id, card] of Object.entries(s.cards)) {
    if (!ix.itemById[id] || !(card.due > today)) continue;
    const due = Math.ceil(card.due);
    if (due < day) {
      day = due;
      count = 1;
    } else if (due === day) count += 1;
  }
  return count > 0 ? { day, count } : null;
}

/** "tomorrow, 6 questions" */
export function nextReviewLabel(next: { day: number; count: number }, today: number): string {
  return `${untilLabel(next.day, today)}, ${plural(next.count, 'question')}`;
}

/** "A, B and 2 more" */
export function nameSome(names: string[], show: number = 2): string {
  if (names.length <= show) return names.join(names.length === 2 ? ' and ' : ', ');
  return `${names.slice(0, show).join(', ')} and ${names.length - show} more`;
}

/**
 * The concepts to name once a question is answered: its own concept, then, for a "which concept is
 * this?" question, each concept it tells apart (`contrasts`) that is in the content.
 */
export function revealConcepts(ix: ContentIndex, item: Item): Concept[] {
  const ids = [item.concept, ...(item.contrasts ?? [])];
  const seen = new Set<string>();
  const out: Concept[] = [];
  for (const id of ids) {
    const c = ix.conceptById[id];
    if (!c || seen.has(id)) continue;
    seen.add(id);
    out.push(c);
  }
  return out;
}

/** "A", "A and B", "A, B and C" */
export function andList(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
