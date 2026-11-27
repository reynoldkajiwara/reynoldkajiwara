/** Placeholders for debates, the timeline and people. Replace this file; keep the export names. */
import { content } from '../../lib/content';
import { href, route } from '../../lib/router';
import { EmptyState, Page, PageHeader } from '../../ui';

const FIELD = { href: href('field'), label: 'Field' };

function Soon(p: { title: string; lede?: string; what: string; back?: { href: string; label: string }; eyebrow?: string }) {
  return (
    <Page>
      <PageHeader eyebrow={p.eyebrow} title={p.title} lede={p.lede} back={p.back ?? FIELD} />
      <EmptyState title="This page is being built" body={p.what} />
    </Page>
  );
}

export function Debates() {
  return <Soon title="Debates" lede="The field's live questions, with the evidence on each side." what="Each debate will be listed with its stakes and where the evidence stands today." />;
}

export function DebatePage() {
  const d = content.value?.debateById[route.value.id ?? ''];
  return <Soon eyebrow="Debate" title={d?.question ?? 'Debate not found'} lede={d?.stakes} back={{ href: href('debates'), label: 'Debates' }} what="The positions, the strongest evidence for each, and a place to write your own view." />;
}

export function Timeline() {
  return <Soon title="Timeline" lede="How the field got here, decade by decade." what="Events will be set along a line, grouped by decade and marked by strand." />;
}

export function People() {
  return <Soon title="People" lede="The scholars whose names you will hear, and what each is known for." what="Each person will be listed with their ideas and any connection to Mānoa." />;
}

export function PersonPage() {
  const p = content.value?.personById[route.value.id ?? ''];
  return <Soon eyebrow={p?.years} title={p?.name ?? 'Person not found'} lede={p?.knownFor} back={{ href: href('people'), label: 'People' }} what="Their concepts and their place in the field will be shown here." />;
}
