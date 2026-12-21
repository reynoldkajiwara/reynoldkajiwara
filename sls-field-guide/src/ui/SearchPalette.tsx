/**
 * Search everywhere. Opened by openSearch() (the shell's search button, "/" and Cmd/Ctrl+K), closed by
 * Escape, a click outside, or choosing a result. Mounted once, in src/app.tsx.
 *
 * A modal on the native <dialog>, like Sheet, but anchored to the top of the screen so the phone
 * keyboard never covers the results. The input is a combobox over a grouped listbox: focus stays in
 * the input, the arrow keys move the active result, Enter goes to it.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks';
import '../styles/ui-search.css';
import { content } from '../lib/content';
import type { SearchHit, SearchKind } from '../lib/contract';
import { search } from '../lib/search';
import { IconButton } from './controls';
import { StrandMark } from './domain';
import { Icon } from './Icon';
import { closeSearch, searchOpen } from './search-state';

const GROUP: Record<SearchKind, string> = {
  concept: 'Concepts',
  term: 'Terms',
  person: 'People',
  debate: 'Debates',
  pathway: 'Pathways',
  course: 'Courses',
  track: 'Study tracks',
  reading: 'Readings',
};

interface Group {
  kind: SearchKind;
  hits: { hit: SearchHit; n: number }[];
}

/** Group hits by kind. Groups come in the order of their best hit, so the top result stays on top. */
function grouped(hits: SearchHit[]): { groups: Group[]; flat: SearchHit[] } {
  const byKind = new Map<SearchKind, SearchHit[]>();
  for (const h of hits) {
    const list = byKind.get(h.kind);
    if (list) list.push(h);
    else byKind.set(h.kind, [h]);
  }
  const flat: SearchHit[] = [];
  const groups: Group[] = [];
  for (const [kind, list] of byKind) {
    groups.push({ kind, hits: list.map((hit) => ({ hit, n: flat.push(hit) - 1 })) });
  }
  return { groups, flat };
}

function Palette() {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const ix = content.value;
  const query = q.trim();

  const { groups, flat } = useMemo(() => grouped(ix && query ? search(ix, query, 24) : []), [ix, query]);
  const at = Math.min(active, Math.max(0, flat.length - 1));

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const opener = document.activeElement;
    try {
      if (!el.open) el.showModal();
    } catch {
      el.setAttribute('open', '');
    }
    input.current?.focus();
    // Any navigation closes the palette, however it was caused.
    const onHash = () => closeSearch();
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('hashchange', onHash);
      if (el.open) el.close();
      // Back to whatever opened it, unless a result took the learner to a new page.
      if (opener instanceof HTMLElement && opener.isConnected && (document.activeElement === document.body || document.activeElement === null)) {
        opener.focus({ preventScroll: true });
      }
    };
  }, []);

  useEffect(() => {
    list.current?.querySelector('.ui-search__hit.is-active')?.scrollIntoView({ block: 'nearest' });
  }, [at, query]);

  const open = (n: number) => {
    const hit = flat[n];
    if (!hit) return;
    closeSearch();
    // The same page (a term inside the open entry, say) fires no hashchange; closing is enough.
    if (window.location.hash !== hit.href) window.location.hash = hit.href;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!flat.length) return;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((at + step + flat.length) % flat.length);
    } else if (e.key === 'Home' && flat.length && query) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === 'End' && flat.length && query) {
      e.preventDefault();
      setActive(flat.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      open(at);
    }
  };

  return (
    <dialog
      ref={dialog}
      class="ui-search"
      aria-label="Search"
      onCancel={(e) => {
        e.preventDefault();
        closeSearch();
      }}
      onKeyDown={(e) => {
        // Two stops only, the input and the close button: keep Tab between them.
        if (e.key !== 'Tab') return;
        const stops = Array.from(dialog.current?.querySelectorAll<HTMLElement>('input, button') ?? []);
        if (stops.length < 2) return;
        const here = document.activeElement;
        const first = stops[0];
        const last = stops[stops.length - 1];
        if (e.shiftKey && here === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && here === last) {
          e.preventDefault();
          first.focus();
        }
      }}
      onClick={(e) => {
        if (e.target === dialog.current) closeSearch();
      }}
    >
      <div class="ui-search__panel">
        <div class="ui-search__bar">
          <Icon name="search" size={20} class="ui-search__glass" />
          <input
            ref={input}
            class="ui-search__input"
            type="text"
            role="combobox"
            aria-label="Search the field guide"
            aria-expanded={flat.length > 0}
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            aria-activedescendant={flat.length ? `${id}-o${at}` : undefined}
            placeholder="Search"
            autocomplete="off"
            autocapitalize="off"
            autocorrect="off"
            spellcheck={false}
            enterkeyhint="go"
            value={q}
            onInput={(e) => {
              setQ((e.target as HTMLInputElement).value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
          />
          <IconButton icon="close" label="Close search" onClick={closeSearch} />
        </div>

        <div class="ui-search__body" ref={list}>
          <div id={`${id}-list`} role="listbox" aria-label="Results">
            {groups.map((g) => (
              <div key={g.kind} class="ui-search__group" role="group" aria-labelledby={`${id}-g-${g.kind}`}>
                <p class="ui-search__kind u-mono" id={`${id}-g-${g.kind}`}>
                  {GROUP[g.kind]}
                </p>
                {g.hits.map(({ hit, n }) => (
                  <a
                    key={`${hit.href}:${hit.title}`}
                    id={`${id}-o${n}`}
                    class={n === at ? 'ui-search__hit is-active' : 'ui-search__hit'}
                    role="option"
                    aria-selected={n === at}
                    tabIndex={-1}
                    href={hit.href}
                    onClick={(e) => {
                      e.preventDefault();
                      open(n);
                    }}
                    onMouseMove={() => {
                      if (n !== at) setActive(n);
                    }}
                  >
                    <span class="ui-search__mark">{hit.strand ? <StrandMark strand={hit.strand} size="sm" decorative /> : null}</span>
                    <span class="ui-search__text">
                      <span class="ui-search__title">{hit.title}</span>
                      {hit.sub ? <span class="ui-search__sub">{hit.sub}</span> : null}
                    </span>
                  </a>
                ))}
              </div>
            ))}
          </div>

          {!query ? <p class="ui-search__empty">Try a term, a name, or a course code</p> : null}
          {query && flat.length === 0 ? (
            <p class="ui-search__empty">
              {ix ? `Nothing matches “${query}”. Check the spelling, or try a shorter word.` : 'The guide is still loading. Try again in a moment.'}
            </p>
          ) : null}
        </div>

        {flat.length ? (
          <p class="ui-search__keys u-mono" aria-hidden="true">
            Arrow keys to move, Enter to open, Esc to close
          </p>
        ) : null}

        <p class="u-visually-hidden" role="status">
          {!query ? '' : flat.length === 0 ? 'No results.' : flat.length === 1 ? '1 result.' : `${flat.length} results.`}
        </p>
      </div>
    </dialog>
  );
}

/** Mount once in the shell. Renders nothing until search is opened; the query starts empty each time. */
export function SearchPalette() {
  return searchOpen.value ? <Palette /> : null;
}
