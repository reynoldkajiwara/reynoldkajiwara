/** Pieces the lenses screens share: lookups, the not-found state, concept rows and the debate row. */
import type { ContentIndex } from '../../lib/contract';
import { dayNumber } from '../../lib/dates';
import { conceptMastery } from '../../lib/mastery';
import { href } from '../../lib/router';
import { state } from '../../lib/store';
import type { Concept, Debate } from '../../lib/types';
import { Button, ConceptRow, Icon, Page, PageHeader, StrandMark } from '../../ui';

export const FIELD = { href: href('field'), label: 'Field' };
export const DEBATES = { href: href('debates'), label: 'Debates' };
export const PEOPLE = { href: href('people'), label: 'People' };

/** A lookup that only answers for real entries (a route id such as "constructor" finds nothing). */
export function own<T>(rec: Record<string, T>, id: string | undefined): T | undefined {
  return id && Object.prototype.hasOwnProperty.call(rec, id) ? rec[id] : undefined;
}

export function conceptsOf(ix: ContentIndex, ids: readonly string[] | undefined): Concept[] {
  const out: Concept[] = [];
  for (const id of ids ?? []) {
    const c = own(ix.conceptById, id);
    if (c && !out.includes(c)) out.push(c);
  }
  return out;
}

/** Lower case with accents, ʻokina and apostrophes removed, for matching what someone types. */
export function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻ‘’'`]/g, '')
    .toLowerCase();
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function hasStance(debateId: string): boolean {
  return Boolean(own(state.value.stances, debateId)?.text.trim());
}

/** A stale link: say so, and offer the way back. */
export function NotFound(p: { title: string; body: string; back: { href: string; label: string } }) {
  return (
    <Page>
      <PageHeader title={p.title} lede={p.body} back={p.back} />
      <Button variant="primary" href={p.back.href} icon="back">
        {`Go to ${p.back.label}`}
      </Button>
    </Page>
  );
}

export function ConceptRows({ ix, concepts }: { ix: ContentIndex; concepts: Concept[] }) {
  const s = state.value;
  const today = dayNumber();
  return (
    <ul class="ui-rows">
      {concepts.map((c) => (
        <li key={c.id}>
          <ConceptRow concept={c} mastery={conceptMastery(ix, s, c.id, today)} showStrand />
        </li>
      ))}
    </ul>
  );
}

/** A debate in a list: the question, how many positions, and whether the learner has written theirs. */
export function DebateRow({ debate, showStrand }: { debate: Debate; showStrand?: boolean }) {
  const written = hasStance(debate.id);
  return (
    <a class="lens-row" href={href('debate', debate.id)}>
      <span class="lens-row__main">
        <span class="lens-row__title">{debate.question}</span>
        <span class="lens-row__meta">
          {showStrand ? <StrandMark strand={debate.strand} size="sm" label /> : null}
          <span>{plural(debate.positions.length, 'position')}</span>
          {written ? (
            <span class="lens-row__done">
              <Icon name="check" size={14} />
              Your position is written
            </span>
          ) : (
            <span>No position yet</span>
          )}
        </span>
      </span>
      <Icon name="chevron-right" size={18} class="lens-row__go" />
    </a>
  );
}
