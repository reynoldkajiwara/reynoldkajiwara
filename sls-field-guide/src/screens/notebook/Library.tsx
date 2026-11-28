/** Library: the reading shelf, by level, filtered by strand. */
import { useState } from 'preact/hooks';
import { content } from '../../lib/content';
import type { ContentIndex } from '../../lib/contract';
import { STRAND_IDS } from '../../lib/types';
import type { Reading, StrandId } from '../../lib/types';
import { Button, EmptyState, Page, PageHeader, Section, StrandMark, StrandTabs, strandShort } from '../../ui';
import { UP, plural } from './shared';

const LEVELS: { id: Reading['level']; title: string; what: string }[] = [
  { id: 'start', title: 'Start here', what: 'Readable with no background.' },
  { id: 'next', title: 'Next', what: 'Once the basics are in place.' },
  { id: 'deep', title: 'Deep', what: 'Specialist reading, for when a question will not let go.' },
];

export function Library() {
  const ix = content.value;
  if (!ix) return <Page><PageHeader title="Reading shelf" back={UP} /></Page>;
  return <Shelf ix={ix} />;
}

function Shelf({ ix }: { ix: ContentIndex }) {
  const [strand, setStrand] = useState<StrandId | null>(null);
  const counts: Partial<Record<StrandId, number>> = {};
  for (const id of STRAND_IDS) counts[id] = ix.readingsByStrand[id]?.length ?? 0;

  const rank = (id: StrandId) => STRAND_IDS.indexOf(id);
  const pool = (strand ? ix.readings.filter((r) => r.strand === strand) : [...ix.readings]).sort(
    (a, b) => rank(a.strand) - rank(b.strand) || a.cite.localeCompare(b.cite),
  );

  return (
    <Page>
      <PageHeader
        title="Reading shelf"
        lede="Where to read next, sorted by how much background each work assumes."
        back={UP}
      />

      {ix.readings.length === 0 ? (
        <EmptyState
          icon="book"
          title="The shelf is empty for now"
          body="Readings will be shelved here by level and strand, each with a line on why it is worth your time."
        />
      ) : (
        <>
          <div class="note-shelf-filter">
            <StrandTabs label="Filter by strand" value={strand} onChange={setStrand} allLabel="All" notes={counts} />
            <p class="note-shelf-filter__count" role="status">
              {strand
                ? `${plural(pool.length, 'reading')} in ${strandShort(strand)}`
                : `${plural(pool.length, 'reading')} across the field`}
            </p>
          </div>

          {pool.length === 0 && strand ? (
            <EmptyState
              icon="book"
              title={`Nothing shelved under ${strandShort(strand)} yet`}
              body="Readings for this strand will appear here as the guide grows. The other strands have some now."
              action={<Button onClick={() => setStrand(null)}>Show all strands</Button>}
            />
          ) : (
            LEVELS.map((level) => {
              const list = pool.filter((r) => r.level === level.id);
              if (list.length === 0) return null;
              return (
                <Section key={level.id} title={level.title} aside={plural(list.length, 'reading')}>
                  <p class="note-shelf__what">{level.what}</p>
                  <ul class="ui-rows ui-split">
                    {list.map((r) => (
                      <li key={r.id} class="note-reading">
                        <p class="note-reading__cite">{r.cite}</p>
                        <p class="note-reading__why">{r.why}</p>
                        <div class="note-reading__foot">
                          {strand ? null : <StrandMark strand={r.strand} size="sm" label />}
                          {r.url ? (
                            <Button variant="quiet" size="sm" href={r.url} iconAfter="link-out">
                              Read it online
                            </Button>
                          ) : (
                            <span class="note-reading__where">In print or through a library</span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </Section>
              );
            })
          )}
        </>
      )}
    </Page>
  );
}
