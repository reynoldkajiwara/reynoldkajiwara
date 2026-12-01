import type { ComponentChildren } from 'preact';
import { Icon } from './Icon';

function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

// ───────────────────────── Page ─────────────────────────

export interface PageProps {
  /** Use the wide column (maps, tables, two-column pages). Default is the standard page column. */
  wide?: boolean;
  class?: string;
  children: ComponentChildren;
}

/** The standard page wrapper: column width, the 16px gutters the host requires, vertical rhythm. */
export function Page({ wide, class: cls, children }: PageProps) {
  return <div class={cx('ui-page', wide && 'ui-page--wide', cls)}>{children}</div>;
}

// ───────────────────────── PageHeader ─────────────────────────

export interface PageHeaderProps {
  /** A short line above the title in the mono face: a date, a strand name, a count. Optional; leave it out when it would only repeat the title. */
  eyebrow?: ComponentChildren;
  /** The page's h1. The shell moves focus here after navigation. */
  title: ComponentChildren;
  /** One or two sentences under the title, in the reading face. */
  lede?: ComponentChildren;
  /** A link back to the parent page. */
  back?: { href: string; label: string };
  /** Buttons that act on the whole page. */
  actions?: ComponentChildren;
  /** Tints the eyebrow and the rule with a strand's hue. */
  strand?: string;
}

export function PageHeader({ eyebrow, title, lede, back, actions, strand }: PageHeaderProps) {
  return (
    <header class="ui-page-header" data-strand={strand}>
      {back ? (
        <a class="ui-page-header__back" href={back.href}>
          <Icon name="back" size={16} />
          <span>{back.label}</span>
        </a>
      ) : null}
      {eyebrow ? <p class="ui-page-header__eyebrow">{eyebrow}</p> : null}
      <div class="ui-page-header__row">
        <h1 class="ui-page-header__title" tabIndex={-1}>
          {title}
        </h1>
        {actions ? <div class="ui-page-header__actions">{actions}</div> : null}
      </div>
      {lede ? <p class="ui-page-header__lede">{lede}</p> : null}
    </header>
  );
}

// ───────────────────────── Section ─────────────────────────

export interface SectionProps {
  /** The section's h2. */
  title: ComponentChildren;
  /** A small note set beside the title: a count, a link to see all. */
  aside?: ComponentChildren;
  children: ComponentChildren;
  class?: string;
  /** An id for the section, so a button on the page can move to it. Never a route: routes are hash words. */
  id?: string;
}

export function Section({ title, aside, children, class: cls, id }: SectionProps) {
  return (
    <section class={cx('ui-section', cls)} id={id}>
      <div class="ui-section__head">
        <h2 class="ui-section__title">{title}</h2>
        {aside ? <div class="ui-section__aside">{aside}</div> : null}
      </div>
      <div class="ui-section__body">{children}</div>
    </section>
  );
}

// ───────────────────────── Prose ─────────────────────────

export interface ProseProps {
  /** One string per paragraph. Rendered as text, never as markup. */
  paragraphs: string[];
  /** 'lg' for a lesson's reading step, 'md' (default) elsewhere. */
  size?: 'md' | 'lg';
  /** BCP 47 tag when the text is not English, e.g. "haw". */
  lang?: string;
  class?: string;
}

/** Running text in the reading face at a comfortable measure. */
export function Prose({ paragraphs, size = 'md', lang, class: cls }: ProseProps) {
  return (
    <div class={cx('ui-prose', size === 'lg' && 'ui-prose--lg', cls)} lang={lang}>
      {paragraphs.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

// ───────────────────────── Stack and Cluster ─────────────────────────

export type Gap = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface StackProps {
  /** Spacing step between children: --sp-1 to --sp-7. Default 4 (1rem). */
  gap?: Gap;
  class?: string;
  children: ComponentChildren;
}

/** Children in a column with even gaps. */
export function Stack({ gap = 4, class: cls, children }: StackProps) {
  return (
    <div class={cx('ui-stack', cls)} style={{ '--gap': `var(--sp-${gap})` }}>
      {children}
    </div>
  );
}

export interface ClusterProps {
  /** Spacing step between children. Default 2 (0.5rem). */
  gap?: Gap;
  /** Vertical alignment. Default 'center'. */
  align?: 'start' | 'center' | 'baseline' | 'end';
  /** Push the two ends apart. */
  spread?: boolean;
  class?: string;
  children: ComponentChildren;
}

/** Children in a row that wraps: button groups, chips, meta lines. */
export function Cluster({ gap = 2, align = 'center', spread, class: cls, children }: ClusterProps) {
  return (
    <div
      class={cx('ui-cluster', spread && 'ui-cluster--spread', cls)}
      style={{ '--gap': `var(--sp-${gap})`, '--align': align === 'start' ? 'flex-start' : align === 'end' ? 'flex-end' : align }}
    >
      {children}
    </div>
  );
}
