/** Placeholders for the Pathways area. Replace this file; keep the export names. */
import { content } from '../../lib/content';
import { href, route } from '../../lib/router';
import { EmptyState, Page, PageHeader } from '../../ui';

const UP = { href: href('pathways'), label: 'Pathways' };

function Soon(p: { title: string; lede?: string; what: string; back?: { href: string; label: string }; eyebrow?: string }) {
  return (
    <Page>
      <PageHeader eyebrow={p.eyebrow} title={p.title} lede={p.lede} back={p.back} />
      <EmptyState title="This page is being built" body={p.what} />
    </Page>
  );
}

export function Pathways() {
  return <Soon title="Pathways" lede="What people do with Second Language Studies, and the first steps toward each kind of work." what="Career pathways, the advising desk and courses mapped to concepts will be linked here." />;
}

export function PathwayPage() {
  const p = content.value?.pathwayById[route.value.id ?? ''];
  return <Soon eyebrow="Pathway" title={p?.title ?? 'Pathway not found'} lede={p?.summary} back={UP} what="What the work is like, what it takes to get in, honest limits and first steps." />;
}

export function Desk() {
  return <Soon title="The advising desk" lede="Questions people bring to an advisor, with what a strong answer covers." back={UP} what="Each question will be listed by who is asking." />;
}

export function AskPage() {
  const q = content.value?.scenarioById[route.value.id ?? ''];
  return <Soon eyebrow={q ? `Asked by a ${q.who}` : undefined} title={q ? `“${q.ask}”` : 'Question not found'} lede={q?.underneath} back={{ href: href('desk'), label: 'The advising desk' }} what="A place to practice your answer, then compare it with the points a strong answer covers." />;
}

export function Courses() {
  return <Soon title="Courses" lede="Department courses mapped to the concepts a student is likely to meet in them." back={UP} what="Each course will link to its public catalog page. The guide never states policy." />;
}

export function CoursePage() {
  const c = content.value?.courseBySlug[route.value.id ?? ''];
  return <Soon eyebrow={c?.code} title={c?.title ?? 'Course not found'} lede={c?.about} back={{ href: href('courses'), label: 'Courses' }} what="The concepts behind this course will be listed here, with a link to the catalog." />;
}
