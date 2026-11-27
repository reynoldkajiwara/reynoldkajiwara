/** Small pieces the four Notebook screens share. */
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { href } from '../../lib/router';
import { Button, Icon } from '../../ui';

export const UP = { href: href('notebook'), label: 'Notebook' };

/** Set by the Notebook page's "Write a field note" so Field notes opens with the sheet ready. */
export const arrival = { newNote: false };

export function plural(n: number, one: string, many: string = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** The first part of a longer text, cut at a word. */
export function excerpt(text: string, max: number = 150): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  const at = cut.lastIndexOf(' ');
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.]+$/, '')}…`;
}

/** Show the first few of a long list, then more on request. */
export function useMore<T>(list: T[], first: number, step: number = 20) {
  const [n, setN] = useState(first);
  const rest = Math.max(0, list.length - n);
  return {
    shown: list.slice(0, n),
    rest,
    button:
      rest > 0 ? (
        <div class="note-more">
          <Button variant="quiet" size="sm" icon="chevron-down" onClick={() => setN(n + step)}>
            {`Show ${Math.min(step, rest)} more`}
          </Button>
        </div>
      ) : null,
  };
}

/** A ruled row that is one link: a small label, a title, a line of text. */
export function EntryRow(p: { href: string; kind?: ComponentChildren; title: ComponentChildren; text?: ComponentChildren }) {
  return (
    <a class="note-entry" href={p.href}>
      <span class="note-entry__main">
        {p.kind ? <span class="note-entry__kind">{p.kind}</span> : null}
        <span class="note-entry__title">{p.title}</span>
        {p.text ? <span class="note-entry__text">{p.text}</span> : null}
      </span>
      <span class="note-entry__go" aria-hidden="true">
        <Icon name="chevron-right" size={18} />
      </span>
    </a>
  );
}

/** The quiet line a section shows while it has nothing in it. */
export function Nothing(p: { children: ComponentChildren }) {
  return <p class="note-none">{p.children}</p>;
}
