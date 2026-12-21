import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { content, slug } from '../lib/content';
import { href } from '../lib/router';
import { STRAND_IDS, type Concept, type Mastery, type Person, type Source, type StrandId, type WatchLink } from '../lib/types';
import { Icon, type IconName } from './Icon';

function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

// ───────────────────────── Strand names ─────────────────────────

/** Used until content has loaded (and in tests). Content's own `short` names win. */
const STRAND_FALLBACK: Record<StrandId, string> = {
  learning: 'Learning',
  learner: 'Learner',
  teaching: 'Teaching',
  system: 'Language',
  society: 'Society',
  multilingual: 'Multilingual',
  assessment: 'Assessment',
  research: 'Research',
  technology: 'Technology',
};

/** The strand's short name, e.g. "Learning". */
export function strandShort(strand: StrandId): string {
  return content.value?.strandById[strand]?.short ?? STRAND_FALLBACK[strand] ?? strand;
}

/** The strand's full title, e.g. "How languages are learned". */
export function strandTitle(strand: StrandId): string {
  return content.value?.strandById[strand]?.title ?? strandShort(strand);
}

// ───────────────────────── StrandMark ─────────────────────────

const c16 = (cx0: number, cy: number, r: number) =>
  `M${cx0 - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

/** One shape per strand, so the mark reads without color. f = filled, s = stroked. 16 by 16 grid. */
const STRAND_GLYPH: Record<StrandId, { f?: string; s?: string }> = {
  // rising bars: growth
  learning: { f: 'M2 9.5h3V14H2zM6.5 6h3v8h-3zM11 2h3v12h-3z' },
  // a disc: one person
  learner: { f: c16(8, 8, 5.6) },
  // a triangle: direction given
  teaching: { f: 'M8 2.2 14.4 13.6H1.6z' },
  // square brackets around a segment: the notation of linguistic analysis
  system: { s: 'M5.6 2.6H3v10.8h2.6M10.4 2.6H13v10.8h-2.6', f: c16(8, 8, 1.7) },
  // three discs: a community
  society: { f: `${c16(8, 4.5, 2.7)}${c16(4.2, 11.2, 2.7)}${c16(11.8, 11.2, 2.7)}` },
  // two overlapping rings: two languages in one life
  multilingual: { s: `${c16(5.9, 8, 4.2)}${c16(10.1, 8, 4.2)}` },
  // a checked box: judgment against a criterion
  assessment: { s: 'M4 2.6h8a1.4 1.4 0 0 1 1.4 1.4v8a1.4 1.4 0 0 1-1.4 1.4H4A1.4 1.4 0 0 1 2.6 12V4A1.4 1.4 0 0 1 4 2.6zM5.2 8.3l2 2 3.6-4.2' },
  // a ring around a point: looking closely
  research: { s: c16(8, 8, 5.3), f: c16(8, 8, 1.9) },
  // angle brackets: markup and code
  technology: { s: 'M6 3.4 2.4 8 6 12.6M10 3.4 13.6 8 10 12.6' },
};

export interface StrandMarkProps {
  strand: StrandId;
  /** 'sm': a bare 14px glyph for rows and inline text. 'md' (default): a 24px tile. 'lg': a 40px tile for headers. */
  size?: 'sm' | 'md' | 'lg';
  /** Show the strand's short name beside the mark. */
  label?: boolean;
  /** Hide from screen readers (when the strand is already named in nearby text). */
  decorative?: boolean;
}

const GLYPH_PX = { sm: 14, md: 14, lg: 22 } as const;

/** The strand's own shape in the strand's hue. Distinguishable by shape alone. */
export function StrandMark({ strand, size = 'md', label, decorative }: StrandMarkProps) {
  const g = STRAND_GLYPH[strand] ?? STRAND_GLYPH.learning;
  const name = strandShort(strand);
  const px = GLYPH_PX[size];
  const glyph = (
    <span class={`ui-strand-mark ui-strand-mark--${size}`}>
      <svg width={px} height={px} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        {g.f ? <path d={g.f} fill="currentColor" /> : null}
        {g.s ? <path d={g.s} fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /> : null}
      </svg>
    </span>
  );
  if (label) {
    return (
      <span class="ui-strand" data-strand={strand}>
        {glyph}
        <span class="ui-strand__name">{name}</span>
      </span>
    );
  }
  return (
    <span class="ui-strand" data-strand={strand} role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : `${name} strand`} aria-hidden={decorative ? 'true' : undefined}>
      {glyph}
    </span>
  );
}

// ───────────────────────── StrandTabs ─────────────────────────

export interface StrandTabsProps {
  /** Accessible name. Default "Strands". */
  label?: string;
  /**
   * 'strip' (default): tabs in a row along the top edge of what they control; scrolls sideways on phones.
   * 'index': the nine strands stacked as a thumb index down the page edge, each with its title and question.
   */
  layout?: 'strip' | 'index';
  /** The selected strand, or null for none. */
  value?: StrandId | null;
  /** Navigation: each tab is a link. Give this OR onChange. */
  hrefFor?: (strand: StrandId) => string;
  /** Filter: each tab is a toggle button. Called with null when the selected tab is pressed again or "All" is chosen. */
  onChange?: (strand: StrandId | null) => void;
  /** Filter strips only: adds a first tab with this label that clears the filter, e.g. "All". */
  allLabel?: string;
  /** A short note per strand in the mono face: a count, "4 of 12". */
  notes?: Partial<Record<StrandId, ComponentChildren>>;
  /** Which strands, in what order. Default: all nine in the field's order. */
  strands?: readonly StrandId[];
  /** Index layout only: the line under each title. Default 'question'. */
  detail?: 'question' | 'blurb' | 'none';
}

/** The signature element: the nine strands as thumb-index tabs. Works as navigation or as a filter. */
export function StrandTabs({
  label = 'Strands', layout = 'strip', value = null, hrefFor, onChange, allLabel, notes, strands = STRAND_IDS, detail = 'question',
}: StrandTabsProps) {
  const ix = content.value;
  const list = useRef<HTMLUListElement>(null);
  // Keep the chosen tab in view inside the strip, without moving the page.
  useEffect(() => {
    const strip = list.current;
    const tab = strip?.querySelector<HTMLElement>('[aria-current="true"], [aria-pressed="true"]');
    if (!strip || !tab) return;
    const a = tab.getBoundingClientRect();
    const b = strip.getBoundingClientRect();
    if (a.left < b.left + 24) strip.scrollLeft += a.left - b.left - 24;
    else if (a.right > b.right - 24) strip.scrollLeft += a.right - b.right + 24;
  }, [value, layout]);
  const wrap = (className: string, body: ComponentChildren) =>
    hrefFor ? (
      <nav class={className} aria-label={label}>
        {body}
      </nav>
    ) : (
      <div class={className} role="group" aria-label={label}>
        {body}
      </div>
    );

  const control = (s: StrandId, className: string, inner: ComponentChildren) =>
    hrefFor ? (
      <a class={className} href={hrefFor(s)} aria-current={value === s ? 'true' : undefined}>
        {inner}
      </a>
    ) : (
      <button type="button" class={className} aria-pressed={value === s} onClick={() => onChange?.(value === s ? null : s)}>
        {inner}
      </button>
    );

  if (layout === 'index') {
    return wrap(
      'ui-strandindex',
        <ol class="ui-strandindex__list">
          {strands.map((s) => {
            const st = ix?.strandById[s];
            const sub = detail === 'none' ? null : detail === 'blurb' ? st?.blurb : st?.question;
            return (
              <li key={s} data-strand={s} class={cx('ui-strandindex__item', value === s && 'is-current')}>
                {control(
                  s,
                  'ui-strandindex__row',
                  <>
                    <span class="ui-strandindex__text">
                      <span class="ui-strandindex__title">{st?.title ?? strandShort(s)}</span>
                      {sub ? <span class="ui-strandindex__sub">{sub}</span> : null}
                    </span>
                    {notes?.[s] != null ? <span class="ui-strandindex__note u-mono">{notes[s]}</span> : null}
                    <span class="ui-strandindex__tab" aria-hidden="true">
                      <StrandMark strand={s} size="sm" decorative />
                    </span>
                  </>,
                )}
              </li>
            );
          })}
        </ol>,
    );
  }

  return wrap(
    'ui-strandtabs',
      <ul class="ui-strandtabs__list u-scroll-x" ref={list}>
        {allLabel && !hrefFor ? (
          <li class="ui-strandtabs__item">
            <button type="button" class="ui-strandtabs__tab ui-strandtabs__tab--all" aria-pressed={value == null} onClick={() => onChange?.(null)}>
              <span class="ui-strandtabs__name">{allLabel}</span>
            </button>
          </li>
        ) : null}
        {strands.map((s) => (
          <li key={s} class="ui-strandtabs__item" data-strand={s}>
            {control(
              s,
              'ui-strandtabs__tab',
              <>
                <StrandMark strand={s} size="sm" decorative />
                <span class="ui-strandtabs__name">{strandShort(s)}</span>
                {notes?.[s] != null ? <span class="ui-strandtabs__note u-mono">{notes[s]}</span> : null}
              </>,
            )}
          </li>
        ))}
      </ul>,
  );
}

// ───────────────────────── MasteryMark ─────────────────────────

export const MASTERY_LABEL: Record<Mastery, string> = {
  new: 'New',
  learning: 'Learning',
  familiar: 'Familiar',
  solid: 'Solid',
};

export interface MasteryMarkProps {
  mastery: Mastery;
  /** Show the word beside the mark. */
  label?: boolean;
  /** Pixel size of the mark. Default 16. */
  size?: number;
}

/**
 * Four states told apart by form: a dashed outline (new), a half-filled circle (learning),
 * a three-quarter circle (familiar), a full disc with a check (solid).
 */
export function MasteryMark({ mastery, label, size = 16 }: MasteryMarkProps) {
  const name = MASTERY_LABEL[mastery] ?? MASTERY_LABEL.new;
  return (
    <span class={`ui-mastery ui-mastery--${mastery}`} role={label ? undefined : 'img'} aria-label={label ? undefined : name}>
      <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        {mastery === 'new' ? (
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.4 2.31" />
        ) : mastery === 'learning' ? (
          <>
            <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.6" />
            <path d="M8 2a6 6 0 0 0 0 12z" fill="currentColor" />
          </>
        ) : mastery === 'familiar' ? (
          <>
            <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.6" />
            <path d="M8 8V2a6 6 0 1 1-6 6z" fill="currentColor" />
          </>
        ) : (
          <>
            <circle cx="8" cy="8" r="6.8" fill="currentColor" />
            <path class="ui-mastery__check" d="M4.9 8.3l2.1 2.1 4.1-4.5" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
          </>
        )}
      </svg>
      {label ? <span class="ui-mastery__label">{name}</span> : null}
    </span>
  );
}

// ───────────────────────── ConceptRow ─────────────────────────

export interface ConceptRowProps {
  concept: Concept;
  /** From conceptMastery(). Omit to show no mastery mark. */
  mastery?: Mastery;
  /** Show the strand's mark and short name. Leave off inside a single strand's page. */
  showStrand?: boolean;
  /** Where the row goes. Default: the concept's entry (#c-<id>). */
  href?: string;
  /** A few words at the end of the meta line, e.g. "due today". */
  note?: ComponentChildren;
}

/**
 * The standard way a concept appears in any list. The whole row is one link.
 * Put rows in <ul class="ui-rows"><li>…</li></ul> to get the ruled lines between them.
 */
export function ConceptRow({ concept, mastery, showStrand, href: to, note }: ConceptRowProps) {
  return (
    <a class="ui-concept-row" href={to ?? href('c', concept.id)}>
      {mastery ? (
        <span class="ui-concept-row__mastery">
          <MasteryMark mastery={mastery} />
        </span>
      ) : null}
      <span class="ui-concept-row__main">
        <span class="ui-concept-row__title">{concept.title}</span>
        <span class="ui-concept-row__gist">{concept.gist}</span>
        <span class="ui-concept-row__meta">
          {showStrand ? <StrandMark strand={concept.strand} size="sm" label /> : null}
          <span class="ui-concept-row__tier">{concept.tier}</span>
          {note ? <span class="ui-concept-row__note">{note}</span> : null}
        </span>
      </span>
      <span class="ui-concept-row__go" aria-hidden="true">
        <Icon name="chevron-right" size={18} />
      </span>
    </a>
  );
}

// ───────────────────────── ConceptLink ─────────────────────────

export interface ConceptLinkProps {
  /** Concept id. */
  id: string;
  /** Link text. Default: the concept's title. */
  children?: ComponentChildren;
}

/** An inline link to a concept's entry. Renders plain text when the id is unknown. */
export function ConceptLink({ id, children }: ConceptLinkProps) {
  const c = content.value?.conceptById[id];
  if (!c) return <span>{children ?? id}</span>;
  return (
    <a class="ui-concept-link" href={href('c', id)} data-strand={c.strand}>
      {children ?? c.title}
    </a>
  );
}

// ───────────────────────── PersonChip ─────────────────────────

export interface PersonChipProps {
  /** A Person, or a full name as concepts and debates list them. Names without an entry render as plain text chips. */
  person: Person | string;
}

export function PersonChip({ person }: PersonChipProps) {
  const p = typeof person === 'string' ? content.value?.personById[slug(person)] : person;
  const name = typeof person === 'string' ? (p?.name ?? person) : person.name;
  if (!p) return <span class="ui-person">{name}</span>;
  return (
    <a class="ui-person" href={href('person', p.id)}>
      <span class="ui-person__name">{name}</span>
      {p.years ? <span class="ui-person__years u-mono">{p.years}</span> : null}
    </a>
  );
}

// ───────────────────────── SourceList ─────────────────────────

export interface SourceListProps {
  sources: Source[];
}

/** Sources set like a reference list: hanging indent, reading face, a link out when there is a stable URL. */
export function SourceList({ sources }: SourceListProps) {
  return (
    <ol class="ui-sources">
      {sources.map((s, i) => (
        <li key={i} class="ui-sources__item">
          <span class="ui-sources__cite">{s.cite}</span>
          {s.url ? (
            <>
              {' '}
              <a class="ui-sources__link" href={s.url} target="_blank" rel="noopener">
                Open source
                <Icon name="link-out" size={14} />
              </a>
            </>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

// ───────────────────────── WatchList ─────────────────────────

export interface WatchListProps {
  videos: WatchLink[];
}

/** The site a Watch link opens on, as a reader would name it. */
export function watchSite(url: string): string {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host === 'ted.com' || host.endsWith('.ted.com')) return 'TED';
    if (host === 'youtu.be' || host === 'youtube.com' || host.endsWith('.youtube.com')) return 'YouTube';
    return host.replace(/^www\./, '');
  } catch {
    return 'another site';
  }
}

/**
 * Outside videos as plain links: title, who made it, the site. Nothing is embedded and no thumbnail is fetched,
 * so the page loads nothing from the other site until the reader follows a link (in a new tab).
 */
export function WatchList({ videos }: WatchListProps) {
  return (
    <div class="ui-watch">
      <ul class="ui-watch__list">
        {videos.map((v) => {
          const site = watchSite(v.url);
          return (
            <li key={v.url} class="ui-watch__item">
              <a class="ui-watch__link" href={v.url} target="_blank" rel="noopener noreferrer">
                <span class="ui-watch__title">{v.title}</span>
                <span class="u-visually-hidden">{`, by ${v.by}, on ${site} (opens in a new tab)`}</span>
                <Icon name="link-out" size={14} />
              </a>
              <span class="ui-watch__meta" aria-hidden="true">
                {v.by} · {site}
                {v.minutes ? ` · ${v.minutes} min` : ''}
              </span>
            </li>
          );
        })}
      </ul>
      <p class="ui-watch__note">Outside videos, chosen for this topic. They open on another site.</p>
    </div>
  );
}

// ───────────────────────── TermList ─────────────────────────

export interface TermListProps {
  terms: { term: string; def: string; concept?: string }[];
  /** Link each term to the concept that defines it (when `concept` is present). */
  link?: boolean;
  /** Extra class on the list, e.g. "ui-split" for two columns at mid widths. */
  class?: string;
}

/** Terms and definitions set as dictionary entries: bold headword, definition running on. */
export function TermList({ terms, link, class: cls }: TermListProps) {
  return (
    <dl class={cls ? `ui-terms ${cls}` : 'ui-terms'}>
      {terms.map((t, i) => (
        <div key={i} class="ui-terms__entry">
          <dt class="ui-terms__term">{link && t.concept ? <a href={href('c', t.concept)}>{t.term}</a> : t.term}</dt>
          <dd class="ui-terms__def">{t.def}</dd>
        </div>
      ))}
    </dl>
  );
}

// ───────────────────────── Highlight ─────────────────────────

export interface HighlightProps {
  children: ComponentChildren;
}

/** The highlighter drawn across the phrase that matters. One per screen: a gist, a key phrase. */
export function Highlight({ children }: HighlightProps) {
  return <mark class="ui-hl">{children}</mark>;
}

// ───────────────────────── ExampleBlock ─────────────────────────

export interface ExampleBlockProps {
  /** Default "Example". */
  label?: string;
  /** The example text, or richer content. */
  children: ComponentChildren;
}

/** A concrete case set as a field note on ruled paper. */
export function ExampleBlock({ label = 'Example', children }: ExampleBlockProps) {
  return (
    <figure class="ui-example">
      <figcaption class="ui-example__label u-mono">{label}</figcaption>
      <div class="ui-example__body">{typeof children === 'string' ? <p>{children}</p> : children}</div>
    </figure>
  );
}

// ───────────────────────── SayIt ─────────────────────────

export interface SayItProps {
  /** Words to say out loud. Quotation marks are added. */
  text: string;
  /** Default "Say it to a student". */
  label?: string;
  /** A control beside the label, e.g. a listen button. */
  action?: ComponentChildren;
}

/** How to put the idea to a student, in spoken words. */
export function SayIt({ text, label = 'Say it to a student', action }: SayItProps) {
  return (
    <figure class="ui-sayit">
      <figcaption class="ui-sayit__head">
        <span class="ui-sayit__label u-mono">{label}</span>
        {action ? <span class="ui-sayit__action">{action}</span> : null}
      </figcaption>
      <blockquote class="ui-sayit__quote">
        <p>{text}</p>
      </blockquote>
    </figure>
  );
}

// ───────────────────────── Callout ─────────────────────────

export type CalloutKind = 'note' | 'hawaii' | 'manoa' | 'myth' | 'caution';

const CALLOUT: Record<CalloutKind, { icon: IconName; title: string }> = {
  note: { icon: 'info', title: 'Note' },
  hawaii: { icon: 'place', title: 'In Hawaiʻi' },
  manoa: { icon: 'book', title: 'At Mānoa' },
  myth: { icon: 'cross', title: 'Common myth' },
  caution: { icon: 'warning', title: 'Take care' },
};

export interface CalloutProps {
  /** note: an aside. hawaii: a genuine local connection. manoa: a link to the university's faculty, department or research. myth: a wrong belief and its correction. caution: a limit or risk. */
  kind: CalloutKind;
  /** Default depends on kind: "Note", "In Hawaiʻi", "At Mānoa", "Common myth", "Take care". */
  title?: string;
  children: ComponentChildren;
}

export function Callout({ kind, title, children }: CalloutProps) {
  const k = CALLOUT[kind] ?? CALLOUT.note;
  return (
    <aside class={`ui-callout ui-callout--${kind}`}>
      <p class="ui-callout__title">
        <Icon name={k.icon} size={16} />
        <span>{title ?? k.title}</span>
      </p>
      <div class="ui-callout__body">{typeof children === 'string' ? <p>{children}</p> : children}</div>
    </aside>
  );
}
