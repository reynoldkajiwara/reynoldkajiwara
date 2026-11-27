/** Placeholders for the Field area. Replace this file; keep the export names. */
import { content } from '../../lib/content';
import { dayNumber } from '../../lib/dates';
import { conceptMastery } from '../../lib/mastery';
import { href, route } from '../../lib/router';
import { state } from '../../lib/store';
import type { StrandId } from '../../lib/types';
import { Button, Cluster, ConceptRow, EmptyState, Highlight, Page, PageHeader, Section, StrandTabs, TermList, strandShort } from '../../ui';

export function Field() {
  return (
    <Page>
      <PageHeader title="Field" lede="The map of Second Language Studies: nine strands and every concept in them." />
      <Section title="Nine strands">
        <StrandTabs layout="index" hrefFor={(id) => href('strand', id)} />
      </Section>
      <Section title="Other ways in">
        <EmptyState title="The timeline, the people, the debates and the glossary will be linked here" body="This page is being built." />
      </Section>
    </Page>
  );
}

export function StrandPage() {
  const ix = content.value;
  const id = route.value.id as StrandId;
  const strand = ix?.strandById[id];
  if (!ix || !strand) {
    return (
      <Page>
        <PageHeader title="Strand not found" back={{ href: href('field'), label: 'Field' }} />
      </Page>
    );
  }
  const s = state.value;
  const today = dayNumber();
  const concepts = ix.conceptsByStrand[id] ?? [];
  return (
    <Page>
      <PageHeader strand={id} eyebrow={strand.short} title={strand.title} lede={strand.question} back={{ href: href('field'), label: 'Field' }} />
      <StrandTabs value={id} hrefFor={(x) => href('strand', x)} />
      <Section title="Concepts" aside={`${concepts.length} in this strand`}>
        {concepts.length ? (
          <ul class="ui-rows">
            {concepts.map((c) => (
              <li key={c.id}>
                <ConceptRow concept={c} mastery={conceptMastery(ix, s, c.id, today)} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No concepts here yet" body="Entries for this strand are still being written." />
        )}
      </Section>
    </Page>
  );
}

export function ConceptPage() {
  const ix = content.value;
  const c = ix?.conceptById[route.value.id ?? ''];
  if (!c) {
    return (
      <Page>
        <PageHeader title="Entry not found" back={{ href: href('field'), label: 'Field' }} />
      </Page>
    );
  }
  return (
    <Page>
      <PageHeader
        strand={c.strand}
        eyebrow={`${strandShort(c.strand)}, ${c.tier}`}
        title={c.title}
        lede={<Highlight>{c.gist}</Highlight>}
        back={{ href: href('strand', c.strand), label: strandShort(c.strand) }}
      />
      <Cluster>
        <Button variant="primary" href={href('learn', c.id)}>
          Learn this
        </Button>
        <Button href={href('drill', c.id)}>Practice it</Button>
      </Cluster>
      <Section title="The entry">
        <EmptyState title="The full dictionary entry will be set here" body="Explanation, example, how to say it to a student, terms, people and sources. This page is being built." />
      </Section>
    </Page>
  );
}

export function Glossary() {
  const ix = content.value;
  return (
    <Page>
      <PageHeader title="Glossary" lede="Every term the guide defines, A to Z." back={{ href: href('field'), label: 'Field' }} />
      {ix ? <TermList link terms={ix.glossary.slice(0, 12)} /> : null}
      <Section title="More to come">
        <EmptyState title="Letter tabs and the full list will be here" body="This page is being built. The first few terms are shown above." />
      </Section>
    </Page>
  );
}
