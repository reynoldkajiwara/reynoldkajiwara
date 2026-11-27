// TEMPORARY STUB (being replaced).
import { signal } from '@preact/signals';
import type { Session, SessionModule, SessionResult } from './contract';
import type { Grade, Item, StrandId } from './types';
import { content } from './content';
import { gradeFor } from './srs';
import { recordAnswer } from './store';
export const session = signal<Session | null>(null);
function start(kind: Session['kind'], label: string, ids: string[]): Session | null {
  if (!ids.length) return null;
  const s: Session = { kind, label, queue: ids, done: [], total: ids.length, startedAt: Date.now() };
  session.value = s;
  return s;
}
const ofConcepts = (ids: string[], n: number) => ids.flatMap((id) => content.value?.itemsByConcept[id] ?? []).map((i) => i.id).slice(0, n);
export function startDaily(): Session | null { return null; }
export function startStrand(strand: StrandId, n = 10): Session | null { return start('strand', strand, ofConcepts((content.value?.conceptsByStrand[strand] ?? []).map((c) => c.id), n)); }
export function startConcept(id: string): Session | null { return start('concept', content.value?.conceptById[id]?.title ?? id, ofConcepts([id], 99)); }
export function startWeak(_n = 10): Session | null { return null; }
export function startMixed(n = 10): Session | null { return start('mixed', 'Mixed quiz', (content.value?.items ?? []).slice(0, n).map((i) => i.id)); }
export function startPathway(id: string, n = 10): Session | null { return start('pathway', content.value?.pathwayById[id]?.title ?? id, ofConcepts(content.value?.pathwayById[id]?.concepts ?? [], n)); }
export function startFromRoute(id: string): Session | null {
  if (id === 'weak') return startWeak();
  if (id === 'mixed') return startMixed();
  if (id.startsWith('path-')) return startPathway(id.slice(5));
  if (content.value?.strandById[id as StrandId]) return startStrand(id as StrandId);
  return startConcept(id);
}
export function answer(r: Omit<SessionResult, 'item' | 'grade'> & { grade?: Grade }): void {
  const s = session.value;
  if (!s || !s.queue.length) return;
  const item = s.queue[0];
  const grade = r.grade ?? gradeFor(r.correct, r.sure);
  recordAnswer(item, { grade, correct: r.correct, sure: r.sure, secs: r.secs });
  session.value = { ...s, queue: s.queue.slice(1), done: [...s.done, { item, correct: r.correct, grade, sure: r.sure, secs: r.secs }] };
}
export function skip(): void { const s = session.value; if (s && s.queue.length > 1) session.value = { ...s, queue: [...s.queue.slice(1), s.queue[0]] }; }
export function end(): void { session.value = null; }
export function current(): Item | null { const s = session.value; return (s && content.value?.itemById[s.queue[0]]) || null; }
({ session, startDaily, startStrand, startConcept, startWeak, startMixed, startPathway, startFromRoute, answer, skip, end, current }) satisfies SessionModule;
