/**
 * Lesson (learn-<id>): first guess, read, say it, check, teach it back, then what happens next.
 * The first guess is never recorded. The two check questions are, and they start the review schedule.
 */
import type { ComponentChildren, Ref } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ContentIndex } from '../../lib/contract';
import { dayNumber, untilLabel } from '../../lib/dates';
import { todayPlan } from '../../lib/plan';
import { nextInFollowedTrack } from '../../lib/tracks';
import { href } from '../../lib/router';
import { gradeFor } from '../../lib/srs';
import { requestPersistentStorage } from '../../lib/install';
import { logLesson, markLearned, markSeen, recordAnswer, state } from '../../lib/store';
import type { Concept, Item } from '../../lib/types';
import type { IconName, ItemResult } from '../../ui';
import {
  Button, Callout, Cluster, ConceptLink, EmptyState, ExampleBlock, Highlight, Icon, ItemPlayer, ListenButton,
  Page, PageHeader, Prose, SayIt, StrandMark, Tag, useFocusBar,
} from '../../ui';
import { TeachPanel } from './teach-panel';

const STEPS = ['First guess', 'Read', 'Say it', 'Check', 'Teach it back'] as const;
const FINISHED = STEPS.length;
/** A tab left open is not study time. */
const MAX_LESSON_SECS = 900;

interface CheckResult {
  id: string;
  correct: boolean | 'partial';
  secs: number;
  /** The question could not be shown; nothing was recorded for it. */
  skipped?: boolean;
}

const autoMarked = (i: Item) => i.type !== 'recall';

/**
 * The easiest auto-marked question is the first guess; one more auto-marked and one recall are the check.
 * Items that tell this concept apart from another (`contrasts`) are kept for review, once both are learned.
 */
export function lessonItems(items: Item[]): { first: Item | null; check: Item[] } {
  const own = items.filter((i) => !i.contrasts?.length);
  const byEase = [...(own.length ? own : items)].sort((a, b) => a.difficulty - b.difficulty);
  const first = byEase.find(autoMarked) ?? byEase[0] ?? null;
  const rest = byEase.filter((i) => i !== first);
  const check: Item[] = [];
  const auto = rest.find(autoMarked);
  const recall = rest.find((i) => i.type === 'recall');
  if (auto) check.push(auto);
  if (recall) check.push(recall);
  for (const i of rest) {
    if (check.length >= 2) break;
    if (!check.includes(i)) check.push(i);
  }
  if (!check.length && first) check.push(first);
  return { first, check };
}

function StepHead({ n, title, lede, headRef }: { n: number; title: string; lede?: ComponentChildren; headRef: Ref<HTMLHeadingElement> }) {
  return (
    <header class="learn-step__head">
      <p class="learn-label u-mono">Step {n} of {STEPS.length}</p>
      <h2 class="learn-step__title" tabIndex={-1} ref={headRef}>{title}</h2>
      {lede ? <p class="learn-step__lede">{lede}</p> : null}
    </header>
  );
}

function StepNav({ step, reached, onGo }: { step: number; reached: number; onGo: (n: number) => void }) {
  return (
    <nav class="learn-steps" aria-label="Lesson steps">
      <ol class="learn-steps__list">
        {STEPS.map((label, i) => {
          const current = i === step;
          const done = i < reached && !current;
          return (
            <li key={label} class={`learn-steps__item${current ? ' is-current' : ''}${done ? ' is-done' : ''}`}>
              <button
                type="button"
                class="learn-steps__btn"
                disabled={i > reached}
                aria-current={current ? 'step' : undefined}
                onClick={() => onGo(i)}
              >
                <span class="learn-steps__mark" aria-hidden="true">
                  {done ? <Icon name="check" size={14} /> : i + 1}
                </span>
                <span class="learn-steps__label">
                  <span class="u-visually-hidden">Step {i + 1}{done ? ', done' : ''}: </span>
                  {label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function NextRow({ icon, title, children }: { icon: IconName; title: string; children: ComponentChildren }) {
  return (
    <li class="learn-next__row">
      <span class="learn-next__icon"><Icon name={icon} size={20} /></span>
      <div class="learn-next__body">
        <p class="learn-next__title">{title}</p>
        <p class="learn-next__text">{children}</p>
      </div>
    </li>
  );
}

export function LessonBody({ ix, concept }: { ix: ContentIndex; concept: Concept }) {
  const s = state.value;
  const items = ix.itemsByConcept[concept.id] ?? [];
  const { first, check } = useMemo(() => lessonItems(items), [items]);

  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [results, setResults] = useState<CheckResult[]>([]);
  /** Read once: a note for someone coming back to a lesson they have already finished. */
  const [again] = useState(() => Boolean(state.peek().concepts[concept.id]?.learned));
  const startedAt = useRef(Date.now());
  const logged = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  useFocusBar({ label: `Lesson: ${concept.title}`, progress: { done: Math.min(step, FINISHED), total: STEPS.length } });

  useEffect(() => {
    markSeen(concept.id);
  }, [concept.id]);

  // A new step starts at the top, with focus on its heading.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    root.current?.scrollIntoView({ block: 'start' });
    head.current?.focus({ preventScroll: true });
  }, [step]);

  const goTo = (n: number) => {
    setStep(n);
    setReached((r) => Math.max(r, n));
  };

  const checkDone = results.length >= check.length;

  /** The Check step is complete: the concept is learned and the lesson is logged, once. */
  const completeCheck = (all: CheckResult[]) => {
    if (!logged.current) {
      logged.current = true;
      const elapsed = Math.round((Date.now() - startedAt.current) / 1000);
      // recordAnswer has already logged the seconds spent on the check questions.
      const answering = all.reduce((sum, r) => sum + r.secs, 0);
      markLearned(concept.id);
      logLesson(Math.min(MAX_LESSON_SECS, Math.max(0, elapsed - answering)));
      // Outside Claude, progress lives in this browser's storage: ask once for it to be kept.
      requestPersistentStorage();
    }
    goTo(4);
  };

  const onCheckAnswer = (item: Item, r: ItemResult) => {
    if (results.some((x) => x.id === item.id)) return;
    if (!r.skipped) recordAnswer(item.id, { grade: r.grade ?? gradeFor(r.correct, r.sure), correct: r.correct, sure: r.sure, secs: r.secs });
    const all = [...results, r.skipped ? { id: item.id, correct: false, secs: 0, skipped: true } : { id: item.id, correct: r.correct, secs: r.secs }];
    setResults(all);
    if (all.length >= check.length) completeCheck(all);
  };

  const missing = (concept.prereqs ?? []).filter((id) => ix.conceptById[id] && !s.concepts[id]?.learned);

  const back = (to: number) => (
    <Button variant="quiet" icon="back" onClick={() => goTo(to)}>Back</Button>
  );

  let body: ComponentChildren;

  if (step === 0) {
    body = (
      <section class="learn-step">
        <StepHead
          n={1}
          title="First guess"
          lede="Before you read: what is your guess? Nothing here is marked or kept. A guess first helps the reading stick."
          headRef={head}
        />
        {missing.length ? (
          <Callout kind="note" title="Builds on">
            <p>
              This idea builds on{' '}
              {missing.map((id, i) => (
                <span key={id}>
                  {i > 0 ? (i === missing.length - 1 ? ' and ' : ', ') : ''}
                  <ConceptLink id={id} />
                </span>
              ))}
              . You can start here anyway.
            </p>
          </Callout>
        ) : null}
        {first ? (
          <>
            <ItemPlayer item={first} mode="pretest" onDone={() => goTo(1)} />
            <div class="learn-step__nav learn-step__nav--skip">
              <Button variant="quiet" iconAfter="forward" onClick={() => goTo(1)}>Skip the guess</Button>
            </div>
          </>
        ) : (
          <EmptyState
            icon="practice"
            title="No first guess for this one"
            body="Questions for this concept have not been written yet. Go straight to the reading."
            action={<Button variant="primary" iconAfter="forward" onClick={() => goTo(1)}>Start reading</Button>}
          />
        )}
      </section>
    );
  } else if (step === 1) {
    body = (
      <section class="learn-step">
        <StepHead n={2} title="Read" headRef={head} />
        <p class="learn-gist"><Highlight>{concept.gist}</Highlight></p>
        <ListenButton text={[concept.gist, ...concept.explain, concept.example]} />
        <Prose paragraphs={concept.explain} size="lg" />
        <ExampleBlock>{concept.example}</ExampleBlock>
        <div class="learn-step__nav">
          <Button variant="primary" size="lg" iconAfter="forward" onClick={() => goTo(2)}>Continue</Button>
          {back(0)}
        </div>
      </section>
    );
  } else if (step === 2) {
    body = (
      <section class="learn-step">
        <StepHead n={3} title="Say it" lede="Try this out loud, then put it in your own voice." headRef={head} />
        <SayIt text={concept.sayIt} action={<ListenButton text={concept.sayIt} />} />
        <div class="learn-why">
          <h3 class="learn-label u-mono">Why it matters</h3>
          <p class="learn-why__text">{concept.whyItMatters}</p>
        </div>
        {(concept.misconceptions ?? []).map((m) => (
          <Callout kind="myth" key={m.myth}>
            <p>{m.myth}</p>
            <p><strong>In fact.</strong> {m.reality}</p>
          </Callout>
        ))}
        <div class="learn-step__nav">
          <Button variant="primary" size="lg" iconAfter="forward" onClick={() => goTo(3)}>Continue to the check</Button>
          {back(1)}
        </div>
      </section>
    );
  } else if (step === 3) {
    const item = check[results.length];
    body = (
      <section class="learn-step">
        <StepHead
          n={4}
          title="Check"
          lede={
            check.length === 0
              ? undefined
              : checkDone
                ? 'Done. These answers are on your review schedule.'
                : `${check.length === 1 ? 'One question' : 'Two questions'}, marked for real. ${check.length === 1 ? 'It starts' : 'They start'} your review schedule.`
          }
          headRef={head}
        />
        {check.length === 0 ? (
          <EmptyState
            icon="practice"
            title="Nothing to check yet"
            body="Questions for this concept have not been written yet. Finishing this step still marks it as learned."
            action={
              <Button variant="primary" iconAfter="forward" onClick={() => completeCheck([])}>
                {logged.current ? 'Continue' : 'Mark as learned'}
              </Button>
            }
          />
        ) : checkDone ? (
          <>
            <ul class="ui-rows learn-results">
              {results.map((r) => (
                <li key={r.id} class="learn-result">
                  <span class="learn-result__prompt">{String(ix.itemById[r.id]?.prompt ?? '').replace(/_{3,}/g, '…')}</span>
                  {r.skipped ? <Tag>not shown</Tag> : r.correct === true ? <Tag tone="right">right</Tag> : r.correct === 'partial' ? <Tag tone="caution">partly</Tag> : <Tag>back sooner</Tag>}
                </li>
              ))}
            </ul>
            <div class="learn-step__nav">
              <Button variant="primary" size="lg" iconAfter="forward" onClick={() => goTo(4)}>Continue</Button>
              {back(2)}
            </div>
          </>
        ) : item ? (
          <>
            <p class="learn-label u-mono">Question {results.length + 1} of {check.length}</p>
            <ItemPlayer item={item} confidenceChecks={s.prefs.confidenceChecks} onDone={(r) => onCheckAnswer(item, r)} />
            <div class="learn-step__nav">{back(2)}</div>
          </>
        ) : null}
      </section>
    );
  } else if (step === 4) {
    body = (
      <section class="learn-step">
        <StepHead n={5} title="Teach it back" lede="Optional, and worth it. Explaining an idea is the surest way to find out what you hold." headRef={head} />
        <TeachPanel
          ix={ix}
          concept={concept}
          prompt
          level={3}
          finish={{ label: 'Finish lesson', onClick: () => goTo(FINISHED) }}
          extra={
            <>
              <Button variant="quiet" onClick={() => goTo(FINISHED)}>Skip for now</Button>
              {back(3)}
            </>
          }
        />
      </section>
    );
  } else {
    const today = dayNumber();
    const dues = results.map((r) => s.cards[r.id]?.due).filter((d): d is number => typeof d === 'number');
    const firstDue = dues.length ? Math.min(...dues) : null;
    // Questions that contrast this concept with another wait for that one too, so they are not counted here.
    const answered = new Set(results.map((r) => r.id));
    const others = items.filter((i) => !i.contrasts?.length && !answered.has(i.id)).length;
    const plan = todayPlan(ix, s);
    // Opened from a study track that includes this concept: its next step comes before the day's plan.
    const inTrack = nextInFollowedTrack(ix, s, concept.id);
    const next = inTrack?.next ?? plan.next.find((c) => c.id !== concept.id) ?? null;
    const room = Math.round(s.prefs.newPerDay) - plan.learnedToday > 0;
    const taught = Boolean(s.concepts[concept.id]?.teachBack);
    const nextButton = next ? (
      <Button variant={room ? 'primary' : 'secondary'} size={room ? 'lg' : 'md'} href={href('learn', next.id)} iconAfter="forward">
        Start the next lesson
      </Button>
    ) : null;
    const todayButton = (
      <Button variant={room && next ? 'secondary' : 'primary'} size={room && next ? 'md' : 'lg'} href={href('today')}>
        Back to Today
      </Button>
    );
    body = (
      <section class="learn-step">
        <header class="learn-step__head">
          <p class="learn-label u-mono">Lesson finished</p>
          <h2 class="learn-step__title" tabIndex={-1} ref={head}>What happens next</h2>
        </header>
        <ul class="ui-rows learn-next">
          {firstDue !== null ? (
            <NextRow icon="calendar" title={`First review ${untilLabel(firstDue, today)}`}>
              {results.length === 1 ? 'The question you answered is' : `The ${results.length} questions you answered are`} on your
              review schedule. Each time you get one right, it comes back after a longer gap.
            </NextRow>
          ) : (
            <NextRow icon="calendar" title="Nothing to review yet">
              This concept has no questions yet. It is marked as learned, and you can reread it any time.
            </NextRow>
          )}
          {others > 0 ? (
            <NextRow icon="shuffle" title={others === 1 ? 'One more question on this concept' : `${others} more questions on this concept`}>
              {others === 1 ? 'It joins' : 'They join'} your daily review from tomorrow.
            </NextRow>
          ) : null}
          {taught ? (
            <NextRow icon="note" title="Your teach-back is saved">
              It is kept with the entry, ready to revise when the idea has settled.
            </NextRow>
          ) : null}
        </ul>
        {next ? (
          <p class="learn-next__up">
            {inTrack
              ? room
                ? `Next in ${inTrack.track.title}: `
                : `That is your new material for today. When you want more, the next in ${inTrack.track.title} is `
              : room
                ? 'Next in your plan: '
                : 'That is your new material for today. When you want more, the next one is '}
            <strong>{next.title}</strong>
            {room ? '' : '.'}
          </p>
        ) : null}
        <Cluster gap={3}>
          {room ? nextButton : todayButton}
          {room ? todayButton : nextButton}
        </Cluster>
      </section>
    );
  }

  return (
    <Page>
      <div class="learn-lesson" ref={root}>
        <PageHeader
          strand={concept.strand}
          eyebrow={
            <span class="learn-eyebrow">
              <StrandMark strand={concept.strand} size="sm" label />
              <span>Lesson, about 4 minutes</span>
            </span>
          }
          title={concept.title}
          lede={again && step === 0 ? 'You have finished this lesson before. A second pass counts as review.' : undefined}
        />
        <StepNav step={step} reached={reached} onGo={goTo} />
        {body}
      </div>
    </Page>
  );
}
