/** Field: the map of the whole field. Nine strand blocks, one mark per concept. */
import { useMemo, useState } from 'preact/hooks';
import { content } from '../../lib/content';
import { dayNumber } from '../../lib/dates';
import { conceptMastery, overall, strandProgress } from '../../lib/mastery';
import { href } from '../../lib/router';
import { state } from '../../lib/store';
import type { StrandProgress } from '../../lib/contract';
import type { Concept, Mastery, Strand } from '../../lib/types';
import { Button, Cluster, EmptyState, MASTERY_LABEL, MasteryMark, Meter, Page, PageHeader, StrandMark } from '../../ui';
import { LensNav, TIER_WORD, plural } from './parts';

interface Mark {
  concept: Concept;
  mastery: Mastery;
}

const LEGEND: Mastery[] = ['new', 'learning', 'familiar', 'solid'];

export function Field() {
  const ix = content.value;
  const s = state.value;
  const today = dayNumber();

  const blocks = useMemo(() => {
    if (!ix) return [];
    return ix.strands.map((strand) => {
      const concepts = ix.conceptsByStrand[strand.id] ?? [];
      // Core first, each tier in learning order.
      const ordered = [...concepts.filter((c) => c.tier === 'core'), ...concepts.filter((c) => c.tier !== 'core')];
      return {
        strand,
        progress: strandProgress(ix, s, strand.id, today),
        marks: ordered.map((concept) => ({ concept, mastery: conceptMastery(ix, s, concept.id, today) })),
      };
    });
  }, [ix, s, today]);

  if (!ix) return null;
  const all = overall(ix, s, today);

  return (
    <Page wide>
      <PageHeader title="Field" lede="The map of Second Language Studies: nine strands and every concept in them." />
      <LensNav current="field" />

      {all.total === 0 ? (
        <EmptyState
          icon="field"
          title="The map is empty for now"
          body="Concepts appear here as entries are written, one mark each, grouped by strand."
          action={<Button href={href('today')}>Back to today</Button>}
        />
      ) : (
        <>
          <div class="field-summary">
            <p class="field-summary__line">
              {all.learned === 0
                ? `${plural(all.total, 'concept')} across ${plural(ix.strands.length, 'strand')}. Every mark opens an entry, so start anywhere.`
                : `${all.learned} of ${plural(all.total, 'concept')} learned, ${all.byMastery.solid} solid.`}
            </p>
            <div class="field-summary__legend" aria-label="What the marks mean">
              <Cluster gap={4}>
                {LEGEND.map((m) => (
                  <MasteryMark key={m} mastery={m} label />
                ))}
              </Cluster>
            </div>
          </div>

          <div class="field-map ui-split">
            {blocks.map((b) => (
              <StrandBlock key={b.strand.id} strand={b.strand} progress={b.progress} marks={b.marks} />
            ))}
          </div>
        </>
      )}
    </Page>
  );
}

function StrandBlock({ strand, progress, marks }: { strand: Strand; progress: StrandProgress; marks: Mark[] }) {
  const [over, setOver] = useState<Mark | null>(null);
  const core = marks.filter((m) => m.concept.tier === 'core').length;
  const further = marks.length - core;
  const resting = [core ? `${core} core` : '', further ? `${further} going further` : ''].filter(Boolean).join(', ');

  return (
    <section class="field-block" data-strand={strand.id} aria-labelledby={`field-block-${strand.id}`}>
      <h2 class="field-block__title" id={`field-block-${strand.id}`}>
        <a class="field-block__link" href={href('strand', strand.id)}>
          <StrandMark strand={strand.id} decorative />
          <span>{strand.title}</span>
        </a>
      </h2>
      <p class="field-block__question">{strand.question}</p>

      {marks.length === 0 ? (
        <p class="field-block__empty">Entries for this strand are still being written.</p>
      ) : (
        <>
          <div class="field-block__progress">
            <Meter
              value={progress.learned}
              max={progress.total}
              label={`${strand.short}: concepts learned`}
              valueText={`${progress.learned} of ${progress.total}`}
              tone="strand"
              strand={strand.id}
              size="sm"
            />
            <span class="field-block__count">
              {progress.learned} of {progress.total} learned
            </span>
          </div>
          {/* The name of the mark under the pointer or the focus. Each link already carries it as its label. */}
          <p class={`field-block__readout${over ? ' is-on' : ''}`} aria-hidden="true">
            {over ? `${over.concept.title}, ${MASTERY_LABEL[over.mastery].toLowerCase()}` : resting}
          </p>
          <ul class="field-dots">
            {marks.map((m, i) => (
              <li key={m.concept.id} class={i === core && core > 0 ? 'field-dots__item field-dots__item--break' : 'field-dots__item'}>
                <a
                  class="field-dot"
                  href={href('c', m.concept.id)}
                  aria-label={`${m.concept.title}, ${TIER_WORD[m.concept.tier]}, ${MASTERY_LABEL[m.mastery].toLowerCase()}`}
                  onMouseEnter={() => setOver(m)}
                  onMouseLeave={() => setOver((cur) => (cur === m ? null : cur))}
                  onFocus={() => setOver(m)}
                  onBlur={() => setOver((cur) => (cur === m ? null : cur))}
                >
                  <MasteryMark mastery={m.mastery} size={18} />
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
