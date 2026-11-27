/** The end of a session: what went right, how long it took, what deserves another look, and what comes next. */
import { useEffect, useRef } from 'preact/hooks';
import type { ContentIndex, Session, SessionKind, SessionResult } from '../../lib/contract';
import { dayNumber } from '../../lib/dates';
import { conceptMastery } from '../../lib/mastery';
import { dueItems } from '../../lib/plan';
import { href } from '../../lib/router';
import { state } from '../../lib/store';
import type { Concept } from '../../lib/types';
import { Button, Cluster, ConceptRow, Highlight, Page, PageHeader, Section, Stack, StatLine } from '../../ui';
import { nextReview, nextReviewLabel, plural, timeSpent } from './shared';

export interface Summary {
  kind: SessionKind;
  label: string;
  /** Different questions answered. */
  items: number;
  /** Right on the first try. */
  right: number;
  /** Partly right on the first try. */
  partial: number;
  secs: number;
  /** Concept ids worth another look. */
  secondLook: string[];
  /** 'sure': answered sure and it turned out otherwise. 'missed': no confidence was asked, so the ones not yet right. */
  secondLookWhy: 'sure' | 'missed';
  strongest: { name: string; right: number; of: number } | null;
  /** Concept ids the learner set aside to read once the session was over. */
  later: string[];
}

/** Build the summary from a finished session. Call it before the session is ended. */
export function summarize(ix: ContentIndex, s: Session, later: string[]): Summary {
  const first = new Map<string, SessionResult>();
  for (const d of s.done) if (!first.has(d.item)) first.set(d.item, d);
  const firsts = [...first.values()];
  const conceptOf = (itemId: string): Concept | undefined => ix.conceptById[ix.itemById[itemId]?.concept ?? ''];

  const asked = s.done.some((d) => d.sure !== undefined);
  const flagged = asked ? s.done.filter((d) => d.sure === true && d.correct === false) : firsts.filter((d) => d.correct === false);
  const secondLook: string[] = [];
  for (const d of flagged) {
    const c = conceptOf(d.item);
    if (c && !secondLook.includes(c.id)) secondLook.push(c.id);
  }

  // Strongest: by strand when the session crossed strands, by concept when it stayed inside one.
  const strands = new Set(firsts.map((d) => conceptOf(d.item)?.strand).filter(Boolean));
  const byStrand = strands.size > 1;
  const groups = new Map<string, { name: string; right: number; of: number }>();
  for (const d of firsts) {
    const c = conceptOf(d.item);
    if (!c) continue;
    const key = byStrand ? c.strand : c.id;
    const g = groups.get(key) ?? { name: byStrand ? (ix.strandById[c.strand]?.title ?? c.strand) : c.title, right: 0, of: 0 };
    g.of += 1;
    if (d.correct === true) g.right += 1;
    groups.set(key, g);
  }
  let strongest: Summary['strongest'] = null;
  if (groups.size > 1) {
    for (const g of groups.values()) {
      if (g.right === 0) continue;
      if (!strongest || g.right / g.of > strongest.right / strongest.of || (g.right / g.of === strongest.right / strongest.of && g.of > strongest.of)) {
        strongest = g;
      }
    }
  }

  return {
    kind: s.kind,
    label: s.label,
    items: firsts.length,
    right: firsts.filter((d) => d.correct === true).length,
    partial: firsts.filter((d) => d.correct === 'partial').length,
    secs: s.done.reduce((sum, d) => sum + (d.secs > 0 ? d.secs : 0), 0),
    secondLook,
    secondLookWhy: asked ? 'sure' : 'missed',
    strongest,
    later: later.filter((id) => ix.conceptById[id]),
  };
}

export function finishedTitle(kind: SessionKind): string {
  if (kind === 'daily') return 'Review finished';
  if (kind === 'mixed') return 'Quiz finished';
  if (kind === 'lesson') return 'Practice finished';
  return 'Drill finished';
}

export function SummaryView({ ix, summary }: { ix: ContentIndex; summary: Summary }) {
  const s = state.value;
  const today = dayNumber();
  const top = useRef<HTMLDivElement>(null);

  // The summary replaces the last question without a route change, so the shell does not move focus for us.
  useEffect(() => {
    window.scrollTo(0, 0);
    top.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }, []);

  const stillDue = dueItems(ix, s, today).length;
  const next = nextReview(ix, s, today);
  const time = timeSpent(summary.secs);
  const rows = (ids: string[]) =>
    ids
      .map((id) => ix.conceptById[id])
      .filter((c): c is Concept => Boolean(c))
      .map((c) => (
        <li key={c.id}>
          <ConceptRow concept={c} showStrand mastery={conceptMastery(ix, s, c.id, today)} />
        </li>
      ));

  const lede =
    summary.right > 0 ? (
      <>
        <Highlight>
          {summary.right} of {summary.items} right
        </Highlight>{' '}
        on the first try{summary.partial > 0 ? `, ${summary.partial} partly right` : ''}, in {time}.
      </>
    ) : (
      `${plural(summary.items, 'question')} answered in ${time}. ${summary.items === 1 ? 'It comes back soon, and the second meeting is where it sticks.' : 'They come back soon, and the second meeting is where they stick.'}`
    );

  return (
    <Page>
      <div ref={top}>
        <PageHeader title={finishedTitle(summary.kind)} lede={lede} />
      </div>
      <Stack gap={6}>
        <Stack gap={4}>
          <div class="sess-sum">
            <StatLine label="Right on the first try" value={summary.right} note={`of ${summary.items}`} />
            <StatLine label="Time spent" value={time} />
            <StatLine
              label="Next review"
              value={stillDue > 0 ? `${stillDue} more due today` : next ? nextReviewLabel(next, today) : 'nothing scheduled yet'}
            />
          </div>
          {summary.strongest ? (
            <p class="sess-strong">
              <span class="sess-strong__label u-mono">Strongest</span>
              <span class="sess-strong__name">{summary.strongest.name}</span>
              <span class="u-muted">
                {summary.strongest.right} of {summary.strongest.of} right
              </span>
            </p>
          ) : null}
        </Stack>
        <Cluster gap={3}>
          <Button variant="primary" href={href('today')}>
            Back to Today
          </Button>
          <Button href={href('practice')}>More practice</Button>
        </Cluster>
      </Stack>

      {summary.secondLook.length > 0 ? (
        <Section title="Worth a second look" aside={plural(summary.secondLook.length, 'idea')}>
          <Stack gap={3}>
            <p class="sess-note">
              {summary.secondLookWhy === 'sure'
                ? 'You felt sure and the answer turned out otherwise. Those are the most useful ones to reread.'
                : 'These did not land on the first try. A quick reread now makes the next review easier.'}
            </p>
            <ul class="ui-rows">{rows(summary.secondLook)}</ul>
          </Stack>
        </Section>
      ) : null}

      {summary.later.length > 0 ? (
        <Section title="Set aside to read" aside={plural(summary.later.length, 'entry', 'entries')}>
          <ul class="ui-rows">{rows(summary.later)}</ul>
        </Section>
      ) : null}
    </Page>
  );
}
