/** Placeholders for the Practice area. Replace this file; keep the export names. */
import { href, route } from '../../lib/router';
import { session } from '../../lib/session';
import { Button, EmptyState, Page, PageHeader } from '../../ui';

export function PracticeHub() {
  return (
    <Page>
      <PageHeader title="Practice" lede="The daily review, drills by strand, weak spots, a mixed quiz and teach-backs." />
      <EmptyState title="Ways to practice will be listed here" body="This page is being built. Today already starts the daily review." action={<Button href={href('today')}>Go to Today</Button>} />
    </Page>
  );
}

export function Drill() {
  return (
    <Page>
      <PageHeader eyebrow={route.value.id} title="Drill" lede="A short set of questions on one strand, one concept or your weak spots." back={{ href: href('practice'), label: 'Practice' }} />
      <EmptyState title="The drill is being built" body="It will start a session and move you into it." />
    </Page>
  );
}

export function SessionRunner() {
  const s = session.value;
  return (
    <Page>
      <PageHeader eyebrow={s ? `${s.queue.length} to go` : undefined} title={s?.label ?? 'No session in progress'} />
      <EmptyState
        title="The question player is being built"
        body="Each question will appear here one at a time, with the answer reveal and your progress in the bar above."
        action={<Button href={href('practice')}>Go to Practice</Button>}
      />
    </Page>
  );
}
