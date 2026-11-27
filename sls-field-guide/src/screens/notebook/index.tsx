/** Placeholders for the Notebook area. Replace this file; keep the export names. */
import { href } from '../../lib/router';
import { EmptyState, Page, PageHeader } from '../../ui';

const UP = { href: href('notebook'), label: 'Notebook' };

function Soon(p: { title: string; lede?: string; what: string; back?: { href: string; label: string } }) {
  return (
    <Page>
      <PageHeader title={p.title} lede={p.lede} back={p.back} />
      <EmptyState title="This page is being built" body={p.what} />
    </Page>
  );
}

export function Notebook() {
  return <Soon title="Notebook" lede="What you have written and kept: notes, starred concepts, your positions, your progress." what="Your field notes, stars, reading shelf, progress and backup will be linked here." />;
}

export function Notes() {
  return <Soon title="Field notes" lede="Notes from talks and readings, tagged to the concepts they touch." back={UP} what="Write a note after a talk and tag it. Tagged notes will also appear on each concept's entry." />;
}

export function Library() {
  return <Soon title="Reading shelf" lede="Where to read next, sorted by how much background each work assumes." back={UP} what="Readings will be listed by strand and level, with links where a work is openly available." />;
}

export function Progress() {
  return <Soon title="Progress" lede="What you know, how well it is holding, and how sure you tend to be." back={UP} what="Strand by strand mastery, your calibration and a backup file will be here." />;
}
