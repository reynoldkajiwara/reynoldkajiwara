/** Placeholders for lessons and teach-backs (focus mode). Replace this file; keep the export names. */
import { content } from '../../lib/content';
import { href, route } from '../../lib/router';
import { Button, EmptyState, Page, PageHeader, useFocusBar } from '../../ui';

function Soon({ kind, what }: { kind: string; what: string }) {
  const c = content.value?.conceptById[route.value.id ?? ''];
  useFocusBar({ label: c ? `${kind}: ${c.title}` : kind, progress: { done: 1, total: 5 } });
  return (
    <Page>
      <PageHeader eyebrow={kind} title={c?.title ?? 'Entry not found'} lede={c?.gist} />
      <EmptyState
        title={`The ${kind.toLowerCase()} is being built`}
        body={what}
        action={c ? <Button href={href('c', c.id)}>Read the entry</Button> : <Button href={href('field')}>Go to Field</Button>}
      />
    </Page>
  );
}

export function Lesson() {
  return <Soon kind="Lesson" what="First guess, read, say it, check, then teach it back. About four minutes." />;
}

export function TeachBack() {
  return <Soon kind="Teach-back" what="Explain the idea in your own words, typed or spoken, then compare with what a complete answer contains." />;
}
