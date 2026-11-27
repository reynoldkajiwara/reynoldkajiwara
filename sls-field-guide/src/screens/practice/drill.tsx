/** Drill: starts the session a drill link names and hands over to the session screen. */
import { useEffect, useState } from 'preact/hooks';
import { content } from '../../lib/content';
import type { ContentIndex } from '../../lib/contract';
import { go, href, route } from '../../lib/router';
import { startFromRoute } from '../../lib/session';
import { STRAND_IDS } from '../../lib/types';
import type { StrandId } from '../../lib/types';
import { Button, EmptyState, Page, PageHeader } from '../../ui';

interface Nothing {
  /** The page title. */
  title: string;
  eyebrow?: string;
  /** Why there is nothing to practise, and what to do instead. */
  heading: string;
  body: string;
  /** A second way on, besides Practice. */
  other?: { label: string; href: string };
}

/** Why a drill id produced no session. */
function explain(ix: ContentIndex | null, id: string): Nothing {
  const mixed = { label: 'Try the mixed quiz', href: href('drill', 'mixed') };
  if (id === 'weak') {
    return {
      title: 'Weak spots',
      heading: 'No weak spots right now',
      body: 'Weak spots are ideas whose answers have been slipping. None are at the moment, so there is nothing to drill here.',
      other: mixed,
    };
  }
  if (id === 'mixed') {
    return {
      title: 'Mixed quiz',
      heading: 'No questions to draw from yet',
      body: 'The mixed quiz needs questions from the field guide, and none have loaded.',
    };
  }
  if (ix && (STRAND_IDS as readonly string[]).includes(id)) {
    const strand = ix.strandById[id as StrandId];
    return {
      title: strand?.title ?? 'Strand drill',
      eyebrow: 'Strand drill',
      heading: 'This strand has no questions yet',
      body: 'Its entries are still being written. Questions appear here as they arrive.',
      other: mixed,
    };
  }
  const concept = ix?.conceptById[id];
  if (concept) {
    return {
      title: concept.title,
      eyebrow: 'Concept drill',
      heading: 'This entry has no questions yet',
      body: 'You can still read it, and explain it in your own words.',
      other: { label: 'Open the entry', href: href('c', concept.id) },
    };
  }
  const pathway = id.startsWith('path-') ? ix?.pathwayById[id.slice('path-'.length)] : undefined;
  if (pathway) {
    return {
      title: pathway.title,
      eyebrow: 'Pathway drill',
      heading: 'This pathway has no questions yet',
      body: 'The ideas it draws on are still being written.',
      other: mixed,
    };
  }
  return {
    title: 'Drill not found',
    heading: 'That link does not match a drill',
    body: 'A drill is named for a strand, a concept or a pathway, and this one matches none of them. It may be an old link.',
    other: mixed,
  };
}

export function Drill() {
  const id = route.value.id ?? '';
  const ix = content.value;
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    if (startFromRoute(id)) go('session', undefined, { replace: true });
    else setEmpty(true);
  }, []);

  const back = { href: href('practice'), label: 'Practice' };
  if (!empty) {
    return (
      <Page>
        <PageHeader title="Starting your drill" lede="Choosing the questions." back={back} />
      </Page>
    );
  }
  const why = explain(ix, id);
  return (
    <Page>
      <PageHeader eyebrow={why.eyebrow} title={why.title} back={back} />
      <EmptyState
        icon="practice"
        title={why.heading}
        body={why.body}
        action={
          <>
            <Button href={href('practice')}>Go to Practice</Button>
            {why.other ? (
              <Button variant="quiet" href={why.other.href}>
                {why.other.label}
              </Button>
            ) : null}
          </>
        }
      />
    </Page>
  );
}
