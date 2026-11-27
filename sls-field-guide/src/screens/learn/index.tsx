/** Learn area (focus mode): the lesson and the teach-back. Screens take no props and read the route. */
import '../../styles/learn.css';
import type { ContentIndex } from '../../lib/contract';
import { content } from '../../lib/content';
import { back, href, route } from '../../lib/router';
import type { Concept } from '../../lib/types';
import { Button, Cluster, Page, PageHeader, StrandMark, useFocusBar } from '../../ui';
import { LessonBody } from './lesson';
import { TeachPanel } from './teach-panel';

function NotFound({ kind }: { kind: 'Lesson' | 'Teach-back' }) {
  useFocusBar({ label: kind });
  return (
    <Page>
      <PageHeader
        eyebrow={kind}
        title="Concept not found"
        lede="This link points to a concept that is not in the guide. It may have been renamed. Nothing of yours is lost."
      />
      <Cluster gap={3}>
        <Button variant="primary" href={href('field')}>Browse the field</Button>
        <Button href={href('today')}>Back to Today</Button>
      </Cluster>
    </Page>
  );
}

function TeachBackBody({ ix, concept }: { ix: ContentIndex; concept: Concept }) {
  useFocusBar({ label: `Teach-back: ${concept.title}` });
  return (
    <Page>
      <div class="learn-lesson">
        <PageHeader
          strand={concept.strand}
          eyebrow={
            <span class="learn-eyebrow">
              <StrandMark strand={concept.strand} size="sm" label />
              <span>Teach-back</span>
            </span>
          }
          title={concept.title}
          lede={`Explain ${concept.title} to a student who has never heard of it.`}
        />
        <div class="learn-step">
          <TeachPanel
            ix={ix}
            concept={concept}
            level={2}
            saveButton
            finish={{ label: 'Save and close', onClick: () => back('field') }}
          />
        </div>
      </div>
    </Page>
  );
}

export function Lesson() {
  const ix = content.value;
  const concept = ix?.conceptById[route.value.id ?? ''];
  if (!ix || !concept) return <NotFound kind="Lesson" />;
  return <LessonBody ix={ix} concept={concept} />;
}

export function TeachBack() {
  const ix = content.value;
  const concept = ix?.conceptById[route.value.id ?? ''];
  if (!ix || !concept) return <NotFound kind="Teach-back" />;
  return <TeachBackBody ix={ix} concept={concept} />;
}
