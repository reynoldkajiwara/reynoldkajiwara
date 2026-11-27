/** Strand: one strand's concepts in learning order, its debates and its reading shelf. */
import { content } from '../../lib/content';
import { dayNumber } from '../../lib/dates';
import { conceptMastery, strandProgress } from '../../lib/mastery';
import { nextInStrand } from '../../lib/plan';
import { href, route } from '../../lib/router';
import { state } from '../../lib/store';
import type { Concept, Reading, StrandId } from '../../lib/types';
import { Button, Cluster, ConceptRow, EmptyState, Icon, Meter, Page, PageHeader, Section, StrandMark, StrandTabs } from '../../ui';
import { GroupTitle, NotFound, RefRow, plural } from './parts';

const SHELVES: { level: Reading['level']; title: string }[] = [
  { level: 'start', title: 'Start here' },
  { level: 'next', title: 'Read next' },
  { level: 'deep', title: 'Go deeper' },
];

export function StrandPage() {
  const ix = content.value;
  const id = route.value.id as StrandId;
  const strand = ix?.strandById[id];
  if (!ix || !strand) {
    return <NotFound title="Strand not found" body="This link points to a strand that is not in the guide. The field map has all nine." />;
  }

  const s = state.value;
  const today = dayNumber();
  const concepts = ix.conceptsByStrand[id] ?? [];
  const progress = strandProgress(ix, s, id, today);
  const next = concepts.length ? nextInStrand(ix, s, id, 1)[0] : undefined;
  const allLearned = concepts.length > 0 && progress.learned >= progress.total;
  const debates = ix.debates.filter((d) => d.strand === id);
  const readings = ix.readingsByStrand[id] ?? [];

  const groups = [
    { title: 'Core', list: concepts.filter((c) => c.tier === 'core') },
    { title: 'Going further', list: concepts.filter((c) => c.tier !== 'core') },
  ].filter((g) => g.list.length);

  /** "Builds on: Interlanguage" when a prerequisite is not learned yet. A hint, never a lock. */
  const noteFor = (c: Concept): string | undefined => {
    if (s.concepts[c.id]?.learned) return undefined;
    const open = (c.prereqs ?? [])
      .filter((p) => !s.concepts[p]?.learned)
      .map((p) => ix.conceptById[p]?.title)
      .filter(Boolean);
    if (open.length) return `Builds on: ${open.join(', ')}`;
    return next && next.id === c.id ? 'next up' : undefined;
  };

  return (
    <Page>
      <PageHeader
        strand={id}
        eyebrow={
          <span class="field-eyebrow">
            <StrandMark strand={id} size="sm" decorative />
            <span>{strand.short}</span>
          </span>
        }
        title={strand.title}
        lede={strand.question}
        back={{ href: href('field'), label: 'Field' }}
      />
      <StrandTabs value={id} hrefFor={(x) => href('strand', x)} />

      <div class="field-strand" data-strand={id}>
        <p class="field-strand__blurb">{strand.blurb}</p>
        {strand.domain ? <p class="field-strand__domain">In the department's terms: second language {strand.domain}</p> : null}

        {concepts.length ? (
          <>
            <div class="field-progress">
              <Meter
                value={progress.learned}
                max={progress.total}
                label="Concepts learned in this strand"
                valueText={`${progress.learned} of ${progress.total}`}
                tone="strand"
                strand={id}
              />
              <span class="field-progress__count">
                {progress.learned} of {progress.total} learned
                {progress.byMastery.solid ? `, ${progress.byMastery.solid} solid` : ''}
              </span>
            </div>

            <div class="field-strand__actions">
              <Cluster gap={3}>
                {allLearned || !next ? (
                  <Button variant="primary" href={href('drill', id)}>
                    Practice this strand
                  </Button>
                ) : (
                  <>
                    <Button variant="primary" href={href('learn', next.id)} iconAfter="chevron-right">
                      {progress.learned === 0 ? 'Start the first lesson' : 'Continue'}
                    </Button>
                    <Button variant="quiet" href={href('drill', id)}>
                      Practice this strand
                    </Button>
                  </>
                )}
              </Cluster>
              <p class="field-strand__next">
                {allLearned || !next ? (
                  'Every concept in this strand is learned. Practice keeps it that way.'
                ) : (
                  <>
                    Next lesson: <a href={href('c', next.id)}>{next.title}</a>
                  </>
                )}
              </p>
            </div>
          </>
        ) : null}
      </div>

      <Section title="Concepts" aside={concepts.length ? `${concepts.length} in this strand` : undefined}>
        {concepts.length ? (
          groups.map((g) => (
            <div class="field-group" key={g.title}>
              <GroupTitle count={g.list.length}>{g.title}</GroupTitle>
              <ul class="ui-rows">
                {g.list.map((c) => (
                  <li key={c.id}>
                    <ConceptRow concept={c} mastery={conceptMastery(ix, s, c.id, today)} note={noteFor(c)} />
                  </li>
                ))}
              </ul>
            </div>
          ))
        ) : (
          <EmptyState
            icon="book"
            title="No entries in this strand yet"
            body="Entries for this strand are still being written. They will be listed here in learning order, core ideas first."
            action={<Button href={href('field')}>See the other strands</Button>}
          />
        )}
      </Section>

      <Section title="Debates" aside={debates.length ? <a href={href('debates')}>All debates</a> : undefined}>
        {debates.length ? (
          <ul class="ui-rows">
            {debates.map((d) => (
              <li key={d.id}>
                <RefRow href={href('debate', d.id)} title={d.question} sub={d.stakes} />
              </li>
            ))}
          </ul>
        ) : (
          <p class="field-quiet">
            No open questions are filed under this strand yet. <a href={href('debates')}>See the debates in other strands</a>.
          </p>
        )}
      </Section>

      <Section title="Reading shelf" aside={readings.length ? plural(readings.length, 'reading') : undefined}>
        {readings.length ? (
          SHELVES.map((shelf) => {
            const list = readings.filter((r) => r.level === shelf.level);
            if (!list.length) return null;
            return (
              <div class="field-group" key={shelf.level}>
                <GroupTitle>{shelf.title}</GroupTitle>
                <ul class="ui-rows">
                  {list.map((r) => (
                    <li key={r.id} class="field-reading">
                      <p class="field-reading__cite">{r.cite}</p>
                      <p class="field-reading__why">{r.why}</p>
                      {r.url ? (
                        <a class="field-reading__link" href={r.url} target="_blank" rel="noopener">
                          <span>Open the text</span>
                          <Icon name="link-out" size={14} />
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        ) : (
          <p class="field-quiet">
            Nothing is shelved for this strand yet. Readings will be sorted into where to start, what to read next and where to go deeper.
          </p>
        )}
      </Section>
    </Page>
  );
}
