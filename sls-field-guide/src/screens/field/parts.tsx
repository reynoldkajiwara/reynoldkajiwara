/** Small pieces shared by the Field area's screens. Not exported outside this folder. */
import type { ComponentChildren } from 'preact';
import { href } from '../../lib/router';
import type { RouteName } from '../../lib/contract';
import { Button, Cluster, Icon, Page, PageHeader, openSearch } from '../../ui';

const LENSES: { route: RouteName; label: string }[] = [
  { route: 'field', label: 'Map' },
  { route: 'tracks', label: 'Tracks' },
  { route: 'timeline', label: 'Timeline' },
  { route: 'people', label: 'People' },
  { route: 'debates', label: 'Debates' },
  { route: 'glossary', label: 'Glossary' },
  { route: 'courses', label: 'Courses' },
];

/** The seven ways into the field, as a strip of links. `current` is the one this page is. */
export function LensNav({ current }: { current: RouteName }) {
  return (
    <nav class="field-lenses" aria-label="Ways into the field">
      <ul class="field-lenses__list">
        {LENSES.map((l) => (
          <li key={l.route}>
            <a
              class={`field-lenses__link${l.route === current ? ' is-current' : ''}`}
              href={href(l.route)}
              aria-current={l.route === current ? 'page' : undefined}
            >
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** A stale link: say so plainly and offer a way back. */
export function NotFound({ title, body }: { title: string; body: string }) {
  return (
    <Page>
      <PageHeader title={title} lede={body} back={{ href: href('field'), label: 'Field' }} />
      <Cluster>
        <Button variant="primary" href={href('field')}>
          Open the field map
        </Button>
        <Button icon="search" onClick={() => openSearch()}>
          Search the guide
        </Button>
      </Cluster>
    </Page>
  );
}

/** A ruled row that links somewhere other than a concept: a debate, a course, a pathway. */
export function RefRow(props: { href: string; kicker?: ComponentChildren; title: ComponentChildren; sub?: ComponentChildren }) {
  return (
    <a class="field-ref" href={props.href}>
      <span class="field-ref__main">
        {props.kicker ? <span class="field-ref__kicker">{props.kicker}</span> : null}
        <span class="field-ref__title">{props.title}</span>
        {props.sub ? <span class="field-ref__sub">{props.sub}</span> : null}
      </span>
      <span class="field-ref__go" aria-hidden="true">
        <Icon name="chevron-right" size={18} />
      </span>
    </a>
  );
}

/** A small mono heading for a group inside a section. */
export function GroupTitle({ children, count }: { children: ComponentChildren; count?: number }) {
  return (
    <h3 class="field-group__title">
      {children}
      {count != null ? <span class="field-group__count">{count}</span> : null}
    </h3>
  );
}

/** Lower-case text without accents or ʻokina, for matching what people type. */
export function fold(s: string): string {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻ'’‘`]/g, '')
    .toLowerCase();
}

export const TIER_WORD = { core: 'core', extended: 'going further' } as const;

export function plural(n: number, one: string, many: string = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
