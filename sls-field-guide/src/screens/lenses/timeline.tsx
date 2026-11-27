/** Timeline: the field decade by decade, filtered by strand, with decade headers that stay in view. */
import { useRef, useState } from 'preact/hooks';
import { content } from '../../lib/content';
import { href } from '../../lib/router';
import { STRAND_IDS } from '../../lib/types';
import type { StrandId } from '../../lib/types';
import { Button, Chip, EmptyState, Page, PageHeader, StrandMark, StrandTabs } from '../../ui';
import { FIELD, conceptsOf, plural } from './shared';

export function Timeline() {
  const [filter, setFilter] = useState<StrandId | null>(null);
  const heads = useRef(new Map<number, HTMLElement>());
  const ix = content.value;
  if (!ix) return null;

  const notes: Partial<Record<StrandId, number>> = {};
  for (const e of ix.timeline) notes[e.strand] = (notes[e.strand] ?? 0) + 1;
  const strands = STRAND_IDS.filter((id) => notes[id]);
  const active = filter && notes[filter] ? filter : null;

  const decades = ix.timelineByDecade
    .map((d) => ({
      decade: d.decade,
      events: (active ? d.events.filter((e) => e.strand === active) : d.events).slice().sort((a, b) => a.year - b.year),
    }))
    .filter((d) => d.events.length > 0)
    .sort((a, b) => a.decade - b.decade);

  const years = ix.timeline.map((e) => e.year);
  const total = ix.timeline.length;

  const jump = (decade: number) => {
    const el = heads.current.get(decade);
    if (!el) return;
    el.scrollIntoView({ block: 'start' });
    el.focus({ preventScroll: true });
  };

  return (
    <Page>
      <PageHeader
        eyebrow={total > 0 ? `${plural(total, 'event')}, ${Math.min(...years)}–${Math.max(...years)}` : undefined}
        title="Timeline"
        lede="How the field got here, decade by decade."
        back={FIELD}
      />
      {total === 0 ? (
        <EmptyState
          icon="clock"
          title="No events yet"
          body="The turning points of the field will be set out here by decade, each linked to the concepts it shaped. Until then, the concepts are the place to start."
          action={<Button href={FIELD.href}>Browse the field</Button>}
        />
      ) : (
        <>
          {strands.length > 1 ? (
            <StrandTabs label="Events by strand" value={active} onChange={setFilter} allLabel="All" notes={notes} strands={strands} />
          ) : null}

          {decades.length > 3 ? (
            <nav class="lens-jump" aria-label="Jump to a decade">
              <span class="lens-jump__label">Jump to</span>
              {decades.map((d) => (
                <Button key={d.decade} variant="quiet" size="sm" onClick={() => jump(d.decade)}>
                  {`${d.decade}s`}
                </Button>
              ))}
            </nav>
          ) : null}

          <div class="lens-timeline">
            {decades.map((d) => (
              <section class="lens-decade" key={d.decade} aria-label={`${d.decade}s`}>
                <div class="lens-sticky">
                  <h2
                    class="lens-sticky__title"
                    tabIndex={-1}
                    ref={(el) => {
                      if (el) heads.current.set(d.decade, el);
                      else heads.current.delete(d.decade);
                    }}
                  >
                    {`${d.decade}s`}
                  </h2>
                  <span class="lens-sticky__note">{plural(d.events.length, 'event')}</span>
                </div>
                <ol class="lens-events">
                  {d.events.map((e) => {
                    const concepts = conceptsOf(ix, e.concepts);
                    return (
                      <li class="lens-event" key={e.id} data-strand={e.strand}>
                        <span class="lens-event__year">{e.year}</span>
                        <div class="lens-event__body">
                          <h3 class="lens-event__title">{e.title}</h3>
                          <p class="lens-event__detail">{e.detail}</p>
                          <div class="lens-event__meta">
                            <StrandMark strand={e.strand} size="sm" label />
                          </div>
                          {concepts.length > 0 ? (
                            <div class="lens-event__links">
                              {concepts.map((c) => (
                                <Chip key={c.id} href={href('c', c.id)}>
                                  {c.title}
                                </Chip>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        </>
      )}
    </Page>
  );
}
