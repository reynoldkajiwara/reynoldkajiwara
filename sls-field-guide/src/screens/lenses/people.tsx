/** People: an index by family name with a filter box and a Mānoa filter, and one person's page. */
import { useMemo, useState } from 'preact/hooks';
import type { ContentIndex } from '../../lib/contract';
import { content } from '../../lib/content';
import { href, route } from '../../lib/router';
import type { Person } from '../../lib/types';
import {
  Button, Callout, EmptyState, Icon, Page, PageHeader, Section, Segmented, Tag, TextInput,
} from '../../ui';
import { ConceptRows, DebateRow, FIELD, NotFound, PEOPLE, conceptsOf, fold, own, plural } from './shared';

const PARTICLES = new Set(['van', 'von', 'de', 'der', 'den', 'del', 'della', 'di', 'da', 'dos', 'du', 'la', 'le', 'ten', 'ter']);
const SUFFIX = /^(jr|sr|ii|iii|iv)\.?$/i;

/** The family name as a reference list would file it: the last word, with any particle before it ("van Lier"). */
export function familyName(name: string): string {
  const parts = name.trim().split(/\s+/);
  while (parts.length > 1 && SUFFIX.test(parts[parts.length - 1])) parts.pop();
  let i = parts.length - 1;
  while (i > 1 && PARTICLES.has(parts[i - 1])) i--;
  return parts.slice(i).join(' ');
}

const hasManoa = (p: Person) => Boolean(p.manoa || p.manoaAlum);

function ManoaTags({ person }: { person: Person }) {
  return (
    <>
      {person.manoa ? <Tag>Mānoa faculty</Tag> : null}
      {person.manoaAlum ? <Tag>Mānoa graduate</Tag> : null}
    </>
  );
}

interface Entry {
  person: Person;
  letter: string;
  sort: string;
  hay: string;
}

function buildEntries(ix: ContentIndex): Entry[] {
  return ix.people
    .map((person) => {
      const family = fold(familyName(person.name));
      const first = family.charAt(0).toUpperCase();
      return {
        person,
        letter: first >= 'A' && first <= 'Z' ? first : '#',
        sort: `${family} ${fold(person.name)}`,
        hay: fold(
          [person.name, person.knownFor, person.manoaNote ?? '', ...conceptsOf(ix, person.concepts).map((c) => c.title)].join(' '),
        ),
      };
    })
    .sort((a, b) => a.sort.localeCompare(b.sort, 'en'));
}

// ───────────────────────── The list ─────────────────────────

function PersonRow({ person }: { person: Person }) {
  const n = person.concepts.length;
  return (
    <a class="lens-row" href={href('person', person.id)}>
      <span class="lens-row__main">
        <span class="lens-row__head">
          <span class="lens-row__title">{person.name}</span>
          {person.years ? <span class="lens-row__years">{person.years}</span> : null}
        </span>
        <span class="lens-row__text">{person.knownFor}</span>
        {n > 0 || hasManoa(person) ? (
          <span class="lens-row__meta">
            {n > 0 ? <span>{plural(n, 'concept')}</span> : null}
            <ManoaTags person={person} />
          </span>
        ) : null}
      </span>
      <Icon name="chevron-right" size={18} class="lens-row__go" />
    </a>
  );
}

export function People() {
  const [query, setQuery] = useState('');
  const [who, setWho] = useState<'all' | 'manoa'>('all');
  const ix = content.value;
  const entries = useMemo(() => (ix ? buildEntries(ix) : []), [ix]);
  if (!ix) return null;

  const total = entries.length;
  const q = fold(query).trim().split(/\s+/).filter(Boolean);
  const shown = entries.filter((e) => (who === 'all' || hasManoa(e.person)) && q.every((word) => e.hay.includes(word)));
  const filtering = q.length > 0 || who === 'manoa';

  // With nothing typed the list is an index under letter headings; a typed filter gives one short list.
  const groups: { letter: string; entries: Entry[] }[] = [];
  if (q.length === 0) {
    for (const e of shown) {
      const last = groups[groups.length - 1];
      if (last && last.letter === e.letter) last.entries.push(e);
      else groups.push({ letter: e.letter, entries: [e] });
    }
  }

  const clear = () => {
    setQuery('');
    setWho('all');
  };
  const count = filtering ? `${shown.length} of ${plural(total, 'person', 'people')}` : plural(total, 'person', 'people');

  return (
    <Page>
      <PageHeader title="People" lede="The scholars whose names you will hear, and what each is known for." back={FIELD} />
      {total === 0 ? (
        <EmptyState
          icon="book"
          title="No people yet"
          body="Scholars will be listed here by family name, each with their ideas and any connection to Mānoa. Until then, the concepts name the people behind them."
          action={<Button href={FIELD.href}>Browse the field</Button>}
        />
      ) : (
        <>
          <div class="lens-tools">
            <div class="lens-tools__find">
              <TextInput
                label="Find a person"
                type="search"
                icon="search"
                placeholder="A name or an idea"
                autocomplete="off"
                value={query}
                onInput={setQuery}
              />
            </div>
            <div class="lens-tools__who">
              <Segmented
                label="Who to show"
                options={[
                  { value: 'all', label: 'Everyone' },
                  { value: 'manoa', label: 'Mānoa' },
                ]}
                value={who}
                onChange={setWho}
              />
            </div>
          </div>
          <p class="lens-count" role="status">
            {count}
            {who === 'manoa' ? ', on the Mānoa faculty or with a graduate degree from the department' : ''}
          </p>

          {shown.length === 0 ? (
            <EmptyState
              icon="search"
              title={query.trim() ? `No one matches “${query.trim()}”` : 'No one with a Mānoa connection is listed yet'}
              body={
                query.trim()
                  ? 'Try a family name, or a word from an idea such as “input”. Clearing the filter brings everyone back.'
                  : 'People who taught at Mānoa or earned a graduate degree in the department will show here as the guide grows.'
              }
              action={<Button onClick={clear}>Show everyone</Button>}
            />
          ) : q.length > 0 ? (
            <ul class="ui-rows ui-split">
              {shown.map((e) => (
                <li key={e.person.id}>
                  <PersonRow person={e.person} />
                </li>
              ))}
            </ul>
          ) : (
            <div class="lens-index">
              {groups.map((g) => (
                <section class="lens-letter" key={g.letter} aria-label={g.letter === '#' ? 'Other names' : g.letter}>
                  <div class="lens-sticky">
                    <h2 class="lens-sticky__title">{g.letter}</h2>
                    <span class="lens-sticky__note">{plural(g.entries.length, 'person', 'people')}</span>
                  </div>
                  <ul class="lens-rows ui-split">
                    {g.entries.map((e) => (
                      <li key={e.person.id}>
                        <PersonRow person={e.person} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </Page>
  );
}

// ───────────────────────── One person ─────────────────────────

export function PersonPage() {
  const ix = content.value;
  const p = ix ? own(ix.personById, route.value.id) : undefined;
  if (!ix || !p) {
    return (
      <NotFound
        title="Person not found"
        body="This link points to someone who is not in the guide. The name may be spelled another way in the list."
        back={PEOPLE}
      />
    );
  }

  const concepts = conceptsOf(ix, p.concepts);
  const debates = ix.debates.filter((d) => d.positions.some((pos) => pos.voices?.includes(p.name)));
  const eyebrow = [p.years, p.manoa ? 'Mānoa faculty' : '', p.manoaAlum ? 'Mānoa graduate' : ''].filter(Boolean).join(', ');

  return (
    <Page>
      <PageHeader eyebrow={eyebrow || undefined} title={p.name} lede={p.knownFor} back={PEOPLE} />

      {p.manoaNote ? (
        <div class="lens-manoa">
          <Callout kind="hawaii" title={p.manoa ? 'At Mānoa' : 'Studied at Mānoa'}>
            {p.manoaNote}
          </Callout>
        </div>
      ) : null}

      <Section title="Their ideas" aside={concepts.length > 0 ? plural(concepts.length, 'concept') : undefined}>
        {concepts.length > 0 ? (
          <ConceptRows ix={ix} concepts={concepts} />
        ) : (
          <EmptyState
            icon="field"
            title="No concepts linked yet"
            body={`Entries that draw on ${p.name}’s work will be listed here as the guide grows.`}
            action={<Button href={FIELD.href}>Browse the field</Button>}
          />
        )}
      </Section>

      {debates.length > 0 ? (
        <Section title="In the debates" aside={plural(debates.length, 'debate')}>
          <ul class="ui-rows">
            {debates.map((d) => (
              <li key={d.id}>
                <DebateRow debate={d} showStrand />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </Page>
  );
}
