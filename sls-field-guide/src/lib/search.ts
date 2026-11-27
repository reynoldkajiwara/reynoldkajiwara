// TEMPORARY STUB (being replaced).
import type { ContentIndex, SearchHit, SearchModule } from './contract';
import { href } from './router';
import { fold } from './util';
export function search(ix: ContentIndex, q: string, limit = 12): SearchHit[] {
  const f = fold(q);
  if (!f) return [];
  return ix.concepts.filter((c) => fold(c.title).includes(f)).slice(0, limit).map((c) => ({ kind: 'concept', title: c.title, sub: c.gist, href: href('c', c.id), strand: c.strand, score: 1 }));
}
({ search }) satisfies SearchModule;
