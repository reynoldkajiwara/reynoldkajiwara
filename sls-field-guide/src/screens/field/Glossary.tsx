/** Glossary: every key term and concept title, A to Z, with a filter box and a letter index. */
import { useMemo, useRef, useState } from 'preact/hooks';
import { content } from '../../lib/content';
import { href } from '../../lib/router';
import type { GlossaryEntry } from '../../lib/contract';
import { Button, Cluster, EmptyState, Page, PageHeader, TermList, TextInput, openSearch } from '../../ui';
import { LensNav, fold, plural } from './parts';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
/** Terms that start with a digit or a symbol are filed together, before A. */
const OTHER = '0-9';

function letterOf(term: string): string {
  const first = fold(term).replace(/[^a-z0-9]/g, '').charAt(0).toUpperCase();
  return first >= 'A' && first <= 'Z' ? first : OTHER;
}

export function Glossary() {
  const ix = content.value;
  const [q, setQ] = useState('');
  const indexRef = useRef<HTMLElement>(null);

  const all = ix?.glossary ?? [];
  const { groups, shown } = useMemo(() => {
    const needle = fold(q).trim();
    const list = needle ? all.filter((e) => fold(e.term).includes(needle)) : all;
    const by = new Map<string, GlossaryEntry[]>();
    for (const e of list) {
      const L = letterOf(e.term);
      const g = by.get(L);
      if (g) g.push(e);
      else by.set(L, [e]);
    }
    const order = [OTHER, ...LETTERS].filter((L) => by.has(L));
    return { groups: order.map((L) => ({ letter: L, entries: by.get(L) ?? [] })), shown: list.length };
  }, [all, q]);

  if (!ix) return null;
  const have = new Set(groups.map((g) => g.letter));
  const filtering = fold(q).trim() !== '';

  const jump = (letter: string) => {
    const el = document.getElementById(`field-gl-${letter}`);
    if (!el) return;
    el.scrollIntoView({ block: 'start' });
    el.focus({ preventScroll: true });
  };
  const toIndex = () => {
    const el = indexRef.current;
    if (!el) return;
    el.scrollIntoView({ block: 'center' });
    el.focus({ preventScroll: true });
  };

  return (
    <Page>
      <PageHeader title="Glossary" lede="Every term the guide defines, A to Z. Each one opens the entry it belongs to." back={{ href: href('field'), label: 'Field' }} />
      <LensNav current="glossary" />

      {all.length === 0 ? (
        <EmptyState
          icon="book"
          title="No terms yet"
          body="Terms appear here as entries are written. Each one will link to the concept that defines it."
          action={<Button href={href('field')}>Open the field map</Button>}
        />
      ) : (
        <>
          <div class="field-gl__tools">
            <TextInput
              label="Filter terms"
              hideLabel
              type="search"
              icon="search"
              placeholder="Filter terms"
              autocomplete="off"
              value={q}
              onInput={setQ}
            />
            <nav class="field-az" aria-label="Jump to a letter" ref={indexRef} tabIndex={-1}>
              {[...(have.has(OTHER) ? [OTHER] : []), ...LETTERS].map((L) => (
                <button
                  key={L}
                  type="button"
                  class="field-az__btn"
                  disabled={!have.has(L)}
                  aria-label={have.has(L) ? `Jump to ${L}` : `${L}, no terms`}
                  onClick={() => jump(L)}
                >
                  {L}
                </button>
              ))}
            </nav>
            <p class="field-gl__count" role="status">
              {filtering ? `${shown} of ${plural(all.length, 'term')} match` : plural(all.length, 'term')}
            </p>
          </div>

          {groups.length === 0 ? (
            <EmptyState
              icon="search"
              title="No term matches that"
              body={`Nothing in the glossary contains “${q.trim()}”. Try fewer letters, or search the whole guide for it.`}
              action={
                <Cluster>
                  <Button onClick={() => setQ('')}>Clear the filter</Button>
                  <Button variant="quiet" icon="search" onClick={() => openSearch()}>
                    Search the guide
                  </Button>
                </Cluster>
              }
            />
          ) : (
            <div class="field-gl">
              {groups.map((g, i) => (
                <section class="field-gl__group" key={g.letter} aria-labelledby={`field-gl-${g.letter}`}>
                  <div class="field-gl__head">
                    <h2 class="field-gl__letter" id={`field-gl-${g.letter}`} tabIndex={-1}>
                      {g.letter}
                    </h2>
                    <span class="field-gl__n">{g.entries.length}</span>
                    {i > 0 ? (
                      <Button variant="quiet" size="sm" onClick={toIndex}>
                        A to Z
                      </Button>
                    ) : null}
                  </div>
                  <TermList link terms={g.entries} class="ui-split" />
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </Page>
  );
}
