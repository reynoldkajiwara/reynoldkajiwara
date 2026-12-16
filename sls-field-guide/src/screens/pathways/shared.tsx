/** Pieces the Pathways screens share: ruled rows, links out, concept lists and the not-found state. */
import type { ComponentChildren } from 'preact';
import { content } from '../../lib/content';
import type { ContentIndex } from '../../lib/contract';
import { dayNumber } from '../../lib/dates';
import { filmFor, filmLength } from '../../lib/films';
import { OFFICIAL_SOURCES, checkedLabel, type OfficialLink } from '../../lib/official';
import { conceptMastery } from '../../lib/mastery';
import { href } from '../../lib/router';
import { state } from '../../lib/store';
import type { Concept, Pathway, UserState } from '../../lib/types';
import { Button, ConceptRow, Icon, Page, PageHeader, StrandMark } from '../../ui';

export type Family = Pathway['family'];

export const UP = { href: href('pathways'), label: 'Pathways' };

export const FAMILIES: { value: Family; label: string; blurb: string }[] = [
  { value: 'teach', label: 'Teach', blurb: 'Classrooms, tutoring and language programs, here and abroad.' },
  { value: 'build', label: 'Build', blurb: 'Tests, materials, technology and products.' },
  { value: 'serve', label: 'Serve', blurb: 'Advising, administration, community, government and international education.' },
  { value: 'study', label: 'Study', blurb: 'Further study, and clinical and research routes.' },
];

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The concepts behind a list of ids, skipping any id the bundle no longer has. */
export function conceptsOf(ix: ContentIndex, ids: readonly string[] | undefined): Concept[] {
  return (ids ?? []).map((id) => ix.conceptById[id]).filter((c): c is Concept => Boolean(c));
}

export function learnedCount(s: UserState, concepts: readonly Concept[]): number {
  return concepts.filter((c) => Boolean(s.concepts[c.id]?.learned)).length;
}

/** True when the learner has a written answer to this desk question. */
export function isPracticed(s: UserState, scenarioId: string): boolean {
  return Boolean(s.answers[scenarioId]?.text.trim());
}

// ───────────────────────── Who asks at the desk ─────────────────────────

/** Who asks, in the order the desk lists them. `one` opens a sentence: "A parent asks". */
export const ASKERS: { kind: string; label: string; one: string }[] = [
  { kind: 'prospective student', label: 'Prospective students', one: 'A prospective student' },
  { kind: 'current major', label: 'Current majors', one: 'A current major' },
  { kind: 'parent', label: 'Parents', one: 'A parent' },
  { kind: 'graduate applicant', label: 'Graduate applicants', one: 'A graduate applicant' },
  { kind: 'colleague', label: 'Colleagues', one: 'A colleague' },
  { kind: 'employer', label: 'Employers', one: 'An employer' },
];

export const OTHER_ASKER = { kind: 'other', label: 'Others', one: 'Someone' };

export function askerOf(who: string) {
  return ASKERS.find((a) => a.kind === who) ?? OTHER_ASKER;
}

// ───────────────────────── Row ─────────────────────────

interface RowProps {
  href: string;
  /** A mark or a code hung to the left of the title. */
  lead?: ComponentChildren;
  title: ComponentChildren;
  /** Set the title as a spoken line instead of a headword. */
  quote?: boolean;
  text?: ComponentChildren;
  /** Keep the text to two lines. */
  clamp?: boolean;
  meta?: ComponentChildren;
}

/** A ruled row that is one link: the same build as a concept row, for things that are not concepts. */
export function Row({ href: to, lead, title, quote, text, clamp, meta }: RowProps) {
  return (
    <a class="path-row" href={to}>
      {lead ? <span class="path-row__lead">{lead}</span> : null}
      <span class="path-row__main">
        <span class={quote ? 'path-row__title path-row__title--quote' : 'path-row__title'}>{title}</span>
        {text ? <span class={clamp ? 'path-row__text path-row__text--clamp' : 'path-row__text'}>{text}</span> : null}
        {meta ? <span class="path-row__meta">{meta}</span> : null}
      </span>
      <span class="path-row__go" aria-hidden="true">
        <Icon name="chevron-right" size={18} />
      </span>
    </a>
  );
}

export function PathwayRow({ pathway }: { pathway: Pathway }) {
  const ix = content.value;
  const s = state.value;
  const concepts = ix ? conceptsOf(ix, pathway.concepts) : [];
  const learned = learnedCount(s, concepts);
  const film = filmFor(ix, 'pathway', pathway.id);
  return (
    <Row
      href={href('path', pathway.id)}
      title={pathway.title}
      text={pathway.summary}
      meta={
        <>
          {pathway.draws.map((id) => (ix?.strandById[id] ? <StrandMark key={id} strand={id} size="sm" label /> : null))}
          {concepts.length ? (
            <span class="path-row__note">
              {learned} of {plural(concepts.length, 'idea', 'ideas')} learned
            </span>
          ) : null}
          {film ? (
            <span class="path-row__film">
              <Icon name="film" size={14} />
              Film, {filmLength(film.seconds)}
            </span>
          ) : null}
        </>
      }
    />
  );
}

// ───────────────────────── Concepts with mastery ─────────────────────────

export function ConceptList({ concepts }: { concepts: readonly Concept[] }) {
  const ix = content.value;
  const s = state.value;
  const today = dayNumber();
  if (!ix) return null;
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

// ───────────────────────── Links to other sites ─────────────────────────

/** A link that leaves the guide. Opens in a new tab and says so. Anything that is not a web address is shown as text. */
export function OutLink({ url, children }: { url: string; children: ComponentChildren }) {
  if (!/^https?:\/\//i.test(url)) return <span class="path-out path-out--plain">{children}</span>;
  return (
    <a class="path-out" href={url} target="_blank" rel="noopener">
      <span class="path-out__label">{children}</span>
      <Icon name="link-out" size={16} />
      <span class="u-visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}

/** Links out as ruled rows, each with the site it goes to. */
export function LinkRows({ links }: { links: readonly OfficialLink[] }) {
  return (
    <ul class="ui-rows">
      {links.map((l) => (
        <li key={l.url} class="path-out-row">
          <OutLink url={l.url}>{l.label}</OutLink>
          <span class="path-out-row__host">{hostOf(l.url)}</span>
        </li>
      ))}
    </ul>
  );
}

/** "Checked Dec 2026. Rules change, so confirm on the official page." Nothing when there is no valid date. */
export function CheckedNote({ checked }: { checked?: string }) {
  const when = checkedLabel(checked);
  if (!when) return null;
  return (
    <p class="path-checked">
      <Icon name="check" size={14} />
      <span>Checked {when}. Rules change, so confirm on the official page.</span>
    </p>
  );
}

/** The standing note wherever the guide meets policy: it never states requirements, these pages do. */
export const STANDING = 'This guide does not state requirements. For requirements and current offerings, check the official pages above.';

/**
 * The department's BA page, the current catalog and SLS advising (after any `first` links), with the standing note
 * under them. `standing` replaces the usual note where a page does state something, such as a course's prerequisite.
 */
export function OfficialSources({
  lead,
  first = [],
  standing = STANDING,
}: {
  lead?: string;
  first?: readonly OfficialLink[];
  standing?: string;
}) {
  return (
    <div class="path-official">
      <LinkRows links={[...first, ...OFFICIAL_SOURCES]} />
      <p class="path-standing">{lead ? `${lead} ${standing}` : standing}</p>
    </div>
  );
}

/** The site's name, for showing where a link goes. */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

// ───────────────────────── Not found ─────────────────────────

export function NotFound({ title, back, action }: { title: string; back: { href: string; label: string }; action: string }) {
  return (
    <Page>
      <PageHeader title={title} lede="This link may be out of date. Nothing of yours is lost." back={back} />
      <Button variant="primary" href={back.href} icon="back">
        {action}
      </Button>
    </Page>
  );
}
