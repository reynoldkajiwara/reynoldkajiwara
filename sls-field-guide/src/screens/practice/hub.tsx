/** Practice: the daily review, the drills, teach-backs still to write, and how sure matches how right. */
import { useState } from 'preact/hooks';
import { content } from '../../lib/content';
import type { ContentIndex } from '../../lib/contract';
import { dayNumber } from '../../lib/dates';
import { calibration, strandProgress, weakSpots } from '../../lib/mastery';
import { todayPlan } from '../../lib/plan';
import { go, href } from '../../lib/router';
import { session, startDaily } from '../../lib/session';
import { state } from '../../lib/store';
import { STRAND_IDS } from '../../lib/types';
import type { Pathway, StrandId, UserState } from '../../lib/types';
import {
  Button, Cluster, ConceptRow, EmptyState, Highlight, Icon, Page, PageHeader, Section, Segmented, Stack, StrandTabs,
} from '../../ui';
import { nameSome, nextReview, nextReviewLabel, plural } from './shared';

type Family = Pathway['family'];
const FAMILIES: { value: Family; label: string }[] = [
  { value: 'teach', label: 'Teach' },
  { value: 'build', label: 'Build' },
  { value: 'serve', label: 'Serve' },
  { value: 'study', label: 'Study' },
];
/** Teach-backs shown at first, and added by each "Show more". */
const TEACH_STEP = 3;
/** With this many pathways or fewer, they are all listed without the family switch. */
const FEW_PATHWAYS = 6;

export function PracticeHub() {
  const ix = content.value;
  const s = state.value;
  const live = session.value;
  if (!ix) {
    return (
      <Page>
        <PageHeader title="Practice" />
      </Page>
    );
  }

  const today = dayNumber();
  const plan = todayPlan(ix, s);
  const due = plan.due.length;
  const learned = ix.concepts.filter((c) => s.concepts[c.id]?.learned);
  const answered = Object.keys(s.cards).some((id) => ix.itemById[id]);
  const fresh = learned.length === 0 && !answered;
  const resuming = Boolean(live && live.queue.length > 0);

  const lede = fresh
    ? 'Short sets of questions that bring each idea back just before it would fade.'
    : due > 0
      ? 'Your daily review is ready. The drills are open whenever you want more.'
      : 'Your review is done for now. The drills are always open.';

  return (
    <Page>
      <PageHeader title="Practice" lede={lede} />

      {resuming && live ? (
        <div class="sess-resume">
          <p class="sess-resume__text">
            <span class="sess-resume__label u-mono">in progress</span>
            <span class="sess-resume__title">{live.label}</span>
            <span class="u-muted">
              {live.done.length} of {live.total} answered
            </span>
          </p>
          <Button variant="primary" href={href('session')} iconAfter="forward">
            Resume
          </Button>
        </div>
      ) : null}

      {fresh ? (
        <Section title="How practice works">
          <Stack gap={4}>
            <div class="sess-intro">
              <p>Each lesson adds a few questions to your daily review.</p>
              <p>A question you get right comes back later each time, so a few minutes a day keeps what you learn.</p>
            </div>
            <Cluster gap={3}>
              {plan.next[0] ? (
                <Button variant={resuming ? 'secondary' : 'primary'} href={href('learn', plan.next[0].id)}>
                  Start the first lesson
                </Button>
              ) : null}
              <Button href={href('drill', 'mixed')} icon="shuffle">
                Try the mixed quiz
              </Button>
            </Cluster>
          </Stack>
        </Section>
      ) : (
        <DailyReview ix={ix} s={s} today={today} due={due} minutes={plan.reviewMinutes} primary={!resuming} />
      )}

      <Section title="Drills" aside="10 questions each">
        <ul class="ui-rows">
          <li>
            <DrillRow
              icon="shuffle"
              title="Mixed quiz"
              sub={fresh ? 'From across the field. It works before you have learned anything.' : 'From across the field, whatever is due or not.'}
              to={href('drill', 'mixed')}
              action="Start mixed quiz"
            />
          </li>
          <WeakRow ix={ix} s={s} today={today} />
        </ul>
      </Section>

      <ByStrand ix={ix} s={s} today={today} />
      <ByPathway ix={ix} s={s} />
      {fresh ? null : <TeachBacks ix={ix} s={s} />}
      {answered ? <Calibration s={s} /> : null}
    </Page>
  );
}

// ─────────────── Daily review ───────────────

function DailyReview({ ix, s, today, due, minutes, primary }: { ix: ContentIndex; s: UserState; today: number; due: number; minutes: number; primary: boolean }) {
  const size = Math.min(due, Math.max(1, s.prefs.minutes * 2));
  const start = () => {
    if (startDaily()) go('session');
  };
  if (due === 0) {
    const next = nextReview(ix, s, today);
    return (
      <Section title="Daily review">
        <div class="sess-review">
          <p class="sess-review__line">Nothing is due today.</p>
          <p class="sess-review__note">
            {next
              ? `The next review is ${nextReviewLabel(next, today)}.`
              : 'Questions join the review as you finish lessons and drills.'}
          </p>
        </div>
      </Section>
    );
  }
  return (
    <Section title="Daily review">
      <div class="sess-review">
        <p class="sess-review__line">
          <span class="sess-review__n">{due}</span>
          <span>
            {due === 1 ? 'question' : 'questions'} due, about {minutes} min
          </span>
        </p>
        {size < due ? (
          <p class="sess-review__note">One review takes the {size} that have waited longest. The rest keep.</p>
        ) : null}
        <div class="sess-review__action">
          <Button variant={primary ? 'primary' : 'secondary'} size="lg" onClick={start}>
            Start review
          </Button>
        </div>
      </div>
    </Section>
  );
}

// ─────────────── Drills ───────────────

function DrillRow({ icon, title, sub, to, action }: { icon: 'shuffle' | 'target'; title: string; sub: string; to: string; action: string }) {
  return (
    <div class="sess-drill">
      <span class="sess-drill__icon" aria-hidden="true">
        <Icon name={icon} size={20} />
      </span>
      <div class="sess-drill__text">
        <h3 class="sess-drill__title">{title}</h3>
        <p class="sess-drill__sub">{sub}</p>
      </div>
      <Button href={to} size="sm">
        {action}
      </Button>
    </div>
  );
}

function WeakRow({ ix, s, today }: { ix: ContentIndex; s: UserState; today: number }) {
  const weak = weakSpots(ix, s, today, 6);
  if (weak.length === 0) return null;
  return (
    <li>
      <DrillRow icon="target" title="Weak spots" sub={nameSome(weak.map((c) => c.title))} to={href('drill', 'weak')} action="Drill weak spots" />
    </li>
  );
}

function ByStrand({ ix, s, today }: { ix: ContentIndex; s: UserState; today: number }) {
  const strands = STRAND_IDS.filter((id) => (ix.conceptsByStrand[id] ?? []).some((c) => (ix.itemsByConcept[c.id] ?? []).length > 0));
  if (strands.length === 0) return null;
  const notes: Partial<Record<StrandId, string>> = {};
  for (const id of strands) {
    const p = strandProgress(ix, s, id, today);
    notes[id] = `${p.learned} of ${p.total} learned`;
  }
  return (
    <Section title="By strand" aside="what you have learned first">
      <StrandTabs layout="index" label="Drill a strand" detail="none" strands={strands} notes={notes} hrefFor={(id) => href('drill', id)} />
    </Section>
  );
}

function ByPathway({ ix, s }: { ix: ContentIndex; s: UserState }) {
  const usable = ix.pathways.filter((p) => p.concepts.some((id) => (ix.itemsByConcept[id] ?? []).length > 0));
  const families = FAMILIES.filter((f) => usable.some((p) => p.family === f.value));
  const [family, setFamily] = useState<Family>(families[0]?.value ?? 'teach');
  if (usable.length === 0) return null;
  const grouped = usable.length > FEW_PATHWAYS && families.length > 1;
  const shown = grouped ? usable.filter((p) => p.family === family) : usable;
  return (
    <Section title="By pathway" aside="the ideas a line of work uses">
      <Stack gap={3}>
        {grouped ? <Segmented<Family> label="Kind of work" options={families} value={family} onChange={setFamily} /> : null}
        <ul class="ui-rows">
          {shown.map((p) => {
            const known = p.concepts.filter((id) => ix.conceptById[id]);
            const got = known.filter((id) => s.concepts[id]?.learned).length;
            return (
              <li key={p.id}>
                <a class="sess-path" href={href('drill', `path-${p.id}`)}>
                  <span class="sess-path__main">
                    <span class="sess-path__title">{p.title}</span>
                    <span class="sess-path__meta u-mono">
                      {got} of {plural(known.length, 'concept')} learned
                    </span>
                  </span>
                  <span class="sess-path__go" aria-hidden="true">
                    <Icon name="chevron-right" size={18} />
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </Stack>
    </Section>
  );
}

// ─────────────── Teach-backs ───────────────

function TeachBacks({ ix, s }: { ix: ContentIndex; s: UserState }) {
  const [shown, setShown] = useState(TEACH_STEP);
  const waiting = ix.concepts
    .filter((c) => s.concepts[c.id]?.learned && !s.concepts[c.id]?.teachBack?.trim())
    .sort((a, b) => (s.concepts[a.id]?.learned ?? 0) - (s.concepts[b.id]?.learned ?? 0));
  const anyLearned = ix.concepts.some((c) => s.concepts[c.id]?.learned);
  if (waiting.length === 0) {
    return (
      <Section title="Teach-backs to write">
        <EmptyState
          icon="note"
          title={anyLearned ? 'Every idea you have learned has a teach-back' : 'Nothing to explain yet'}
          body={
            anyLearned
              ? 'New ones appear here as you finish lessons.'
              : 'After a lesson, the idea appears here so you can explain it in your own words.'
          }
        />
      </Section>
    );
  }
  const rest = waiting.length - shown;
  return (
    <Section title="Teach-backs to write" aside={`${waiting.length} to write`}>
      <Stack gap={3}>
        <p class="sess-note">Explaining an idea in your own words is the surest test of it. A few at a time is plenty.</p>
        <ul class="ui-rows">
          {waiting.slice(0, shown).map((c) => (
            <li key={c.id}>
              <ConceptRow concept={c} showStrand href={href('teach', c.id)} note="explain it" />
            </li>
          ))}
        </ul>
        {rest > 0 ? (
          <div>
            <Button variant="quiet" size="sm" icon="plus" onClick={() => setShown(shown + TEACH_STEP)}>
              Show {Math.min(TEACH_STEP, rest)} more
            </Button>
          </div>
        ) : null}
      </Stack>
    </Section>
  );
}

// ─────────────── Calibration ───────────────

function Calibration({ s }: { s: UserState }) {
  const cal = calibration(s);
  if (cal.sure === null) {
    return (
      <Section title="How sure, how right">
        <p class="sess-note">
          {s.prefs.confidenceChecks ? (
            'After a few more answers, this will show how often you are right when you say you are sure.'
          ) : (
            <>
              This shows how often you are right when you say you are sure. It needs the "How sure are you?" question,
              which is off. You can turn it on in <a href={href('prefs')}>Preferences</a>.
            </>
          )}
        </p>
      </Section>
    );
  }
  const pct = Math.round(cal.sure * 100);
  const meaning =
    cal.sure >= 0.9
      ? 'Your sense of what you know is holding up, so you can lean on it.'
      : cal.sure >= 0.7
        ? 'Mostly a good guide. The sure answers that turn out otherwise are the ones most worth a second look.'
        : 'Some ideas feel more settled than they are yet. That is usual early on, and the review brings those back sooner.';
  return (
    <Section title="How sure, how right" aside={`from ${plural(cal.n, 'answer')}`}>
      <div class="sess-cal">
        <p class="sess-cal__line">
          <Highlight>
            When you say you are sure, you are right {pct}% of the time.
          </Highlight>
        </p>
        <p class="sess-note">{meaning}</p>
        {cal.unsure !== null ? (
          <p class="sess-note">When you are not sure, you are right {Math.round(cal.unsure * 100)}% of the time.</p>
        ) : null}
      </div>
    </Section>
  );
}
