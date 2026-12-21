/** Today: the plan for the day from todayPlan(), set like the numbered senses of a dictionary entry. */
import type { ComponentChildren } from 'preact';
import type { ContentIndex, TodayPlan } from '../../lib/contract';
import { content } from '../../lib/content';
import { dayNumber, fromDayNumber, isoDay, shortDate, untilLabel } from '../../lib/dates';
import { overall, rhythm, strandProgress } from '../../lib/mastery';
import { nextInStrand, todayPlan } from '../../lib/plan';
import { go, href } from '../../lib/router';
import { session, startDaily } from '../../lib/session';
import { dismissInstallHint, installHint } from '../../lib/install';
import { filmFor, filmLength } from '../../lib/films';
import { state } from '../../lib/store';
import { currentTrack, followingTrack } from '../../lib/tracks';
import type { Concept, UserState } from '../../lib/types';
import {
  Button, Cluster, ConceptRow, EmptyState, Icon, IconButton, Meter, Page, PageHeader, SaveStatus, Section, StrandMark, toast,
} from '../../ui';
import { plural } from './shared';

const DAY_LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAME = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const LESSON_MINUTES = 4;

export function Today() {
  const ix = content.value;
  if (!ix) return null;
  const s = state.value;
  const now = new Date();
  const today = dayNumber(now);
  const plan = todayPlan(ix, s, now);
  const { week } = rhythm(s, now);
  const all = overall(ix, s, today);
  const due = plan.due.length;
  const next = plan.next[0];
  const minutes = Math.max(1, plan.reviewMinutes);

  const learnOpen = !!next && plan.learnedToday < s.prefs.newPerDay;
  // One obvious next action: the first step with something left to do. Neither means the day is done.
  const lead: 'review' | 'learn' | null = due > 0 ? 'review' : learnOpen ? 'learn' : null;
  const fresh = all.learned === 0 && Object.keys(s.cards).length === 0;
  const dayLog = s.days[isoDay(now)];
  const studiedToday = !!dayLog && (dayLog.n > 0 || dayLog.lessons > 0);

  // When the next review falls, for the "nothing due" line.
  let nextDue: number | null = null;
  let hasCards = false;
  for (const id of Object.keys(s.cards)) {
    if (!ix.itemById[id]) continue;
    hasCards = true;
    const d = s.cards[id].due;
    if (d > today && (nextDue === null || d < nextDue)) nextDue = d;
  }

  // The one or two concepts after the next one.
  const after: Concept[] = [];
  if (next) {
    for (const c of [...plan.next.slice(1), ...nextInStrand(ix, s, next.strand, 4)]) {
      if (after.length < 2 && c.id !== next.id && !after.some((x) => x.id === c.id)) after.push(c);
    }
  }

  const live = session.value;
  const resuming = !!live && live.kind === 'daily' && live.queue.length > 0;
  const startReview = () => {
    if (resuming || startDaily()) go('session');
    else toast('Nothing is due right now.');
  };

  const lede = fresh
    ? next
      ? `Your first idea is ready. It takes about ${LESSON_MINUTES} minutes.`
      : undefined
    : lead === 'review'
      ? `${plural(due, 'question is', 'questions are')} due, about ${plural(minutes, 'minute', 'minutes')}.${learnOpen ? ' Then one new idea.' : ''}`
      : lead === 'learn'
        ? `Nothing is due. One new idea is next, about ${LESSON_MINUTES} minutes.`
        : 'Today’s study is done. Anything more is extra.';

  const studied = week.filter(Boolean).length;

  return (
    <Page wide>
      <PageHeader eyebrow={shortDate(now)} title="Today" lede={lede} />

      {installHint.value ? <InstallHint /> : null}

      <div class="today-layout ui-split">
        <div class="today-main">
          {fresh ? (
            next ? (
              <section class="today-start" aria-labelledby="today-start-h">
                <h2 class="today-start__label" id="today-start-h">
                  Start here
                </h2>
                <NextConcept ix={ix} concept={next} />
                <Cluster class="today-step__action">
                  <Button variant="primary" size="lg" href={href('learn', next.id)}>
                    Start lesson
                  </Button>
                  <Button variant="quiet" href={href('field')}>
                    Look around the field first
                  </Button>
                </Cluster>
                <p class="today-start__note">
                  A lesson is a first guess, a short read and a few questions. After it, review questions start arriving
                  here, a few at a time.
                </p>
              </section>
            ) : (
              <EmptyState
                icon="book"
                title="No concepts in this copy yet"
                body="Lessons appear here once the guide has content. The map shows what is planned."
                action={<Button href={href('field')}>Open the field</Button>}
              />
            )
          ) : (
            <>
              {lead === null ? <DoneForToday next={next} studiedToday={studiedToday} /> : null}

              <ol class="today-plan" aria-label="Today's plan">
                <Step
                  n={1}
                  title="Review"
                  current={lead === 'review'}
                  done={due === 0 && !!dayLog && dayLog.n > 0}
                  aside={due > 0 ? `${due} due, about ${minutes} min` : undefined}
                >
                  {due > 0 ? (
                    <>
                      <p class="today-step__text">Questions from what you have learned, mixed across strands.</p>
                      <div class="today-step__action">
                        <Button variant={lead === 'review' ? 'primary' : 'secondary'} onClick={startReview}>
                          {resuming ? 'Continue review' : 'Start review'}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p class="today-step__text u-muted">
                      {nextDue !== null
                        ? `Nothing due. Your next review is ${untilLabel(nextDue, today)}.`
                        : hasCards
                          ? 'Nothing due.'
                          : 'Nothing to review yet. Questions arrive here after your first lesson.'}
                    </p>
                  )}
                </Step>

                <Step
                  n={2}
                  title="Learn"
                  current={lead === 'learn'}
                  done={!learnOpen && plan.learnedToday > 0}
                  aside={plan.learnedToday > 0 ? `${plan.learnedToday} learned today` : undefined}
                >
                  {next && learnOpen ? (
                    <>
                      <NextConcept ix={ix} concept={next} />
                      <Cluster class="today-step__action">
                        <Button variant={lead === 'learn' ? 'primary' : 'secondary'} href={href('learn', next.id)}>
                          Start lesson
                        </Button>
                        <Button variant="quiet" href={href('c', next.id)}>
                          Read the entry
                        </Button>
                      </Cluster>
                      {after.length > 0 ? (
                        <div class="today-after">
                          <p class="today-after__label">After that</p>
                          <ul class="ui-rows">
                            {after.map((c) => (
                              <li key={c.id}>
                                <ConceptRow concept={c} showStrand />
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </>
                  ) : next ? (
                    <>
                      <p class="today-step__text u-muted">
                        {plan.learnedToday > 0
                          ? 'That is today’s new material. Sleep does part of the work from here.'
                          : 'No new material is planned for today.'}
                      </p>
                      {lead !== null ? (
                        <div class="today-after">
                          <p class="today-after__label">One more, if you like</p>
                          <ul class="ui-rows">
                            <li>
                              <ConceptRow concept={next} showStrand href={href('learn', next.id)} note={`lesson, about ${LESSON_MINUTES} min`} />
                            </li>
                          </ul>
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <p class="today-step__text u-muted">
                      Every concept in the guide is learned. New ones appear here as the guide grows.
                    </p>
                  )}
                </Step>

                <Step n={3} title="Stretch" aside={stretchKind(plan.stretch)}>
                  <Stretch stretch={plan.stretch} s={s} />
                </Step>
              </ol>
            </>
          )}
        </div>

        <div class="today-side">
          <Section title="This week">
            <ol class="today-week" aria-label="The last seven days">
              {week.map((on, i) => {
                const d = fromDayNumber(today - (6 - i));
                const isToday = i === 6;
                return (
                  <li key={i} class={`today-day${on ? ' is-on' : ''}${isToday ? ' is-today' : ''}`}>
                    <span class="today-day__mark" aria-hidden="true">
                      {on ? <Icon name="check" size={14} /> : null}
                    </span>
                    <span class="today-day__letter u-mono" aria-hidden="true">
                      {DAY_LETTER[d.getDay()]}
                    </span>
                    <span class="u-visually-hidden">
                      {DAY_NAME[d.getDay()]}
                      {isToday ? ' (today)' : ''}: {on ? 'studied' : 'no study'}
                    </span>
                  </li>
                );
              })}
            </ol>
            <p class="today-week__line">
              {studied > 0
                ? `You studied on ${studied} of the last 7 days.`
                : 'A day is marked when you finish a lesson or answer a review question.'}
            </p>
          </Section>

          <TracksOnToday ix={ix} s={s} />

          <Section title="The field at a glance" aside={`${all.learned} of ${all.total} learned`}>
            <ul class="today-strands">
              {ix.strands.map((st) => {
                const p = strandProgress(ix, s, st.id, today);
                return (
                  <li key={st.id}>
                    <a class="today-strand" href={href('strand', st.id)} data-strand={st.id}>
                      <span class="today-strand__head">
                        <StrandMark strand={st.id} size="sm" decorative />
                        <span class="today-strand__name">{st.short}</span>
                        <span class="today-strand__count u-mono">{p.total > 0 ? `${p.learned}/${p.total}` : 'none yet'}</span>
                      </span>
                      <Meter
                        value={p.learned}
                        max={Math.max(1, p.total)}
                        label={`${st.short}, concepts learned`}
                        valueText={`${p.learned} of ${p.total}`}
                        tone="strand"
                        strand={st.id}
                        size="sm"
                      />
                    </a>
                  </li>
                );
              })}
            </ul>
            <p class="today-strands__more">
              <a href={href('progress')}>See your progress</a>
            </p>
          </Section>
        </div>
      </div>

      <footer class="today-foot">
        <SaveStatus class="today-foot__status" />
        <nav class="today-foot__links" aria-label="Settings and about">
          <a href={href('prefs')}>Preferences</a>
          <a href={href('about')}>About this guide</a>
        </nav>
      </footer>
    </Page>
  );
}

// ───────────────────────── Parts ─────────────────────────

/** Safari on an iPhone, the plain site, not yet on the Home Screen: one quiet line, until dismissed. */
function InstallHint() {
  return (
    <p class="today-install">
      <Icon name="info" size={18} />
      <span class="today-install__text">Add this to your Home Screen: tap Share, then Add to Home Screen.</span>
      <IconButton icon="close" label="Dismiss" onClick={dismissInstallHint} />
    </p>
  );
}

function Step(props: {
  n: number;
  title: string;
  aside?: string;
  current?: boolean;
  done?: boolean;
  children: ComponentChildren;
}) {
  const { n, title, aside, current, done, children } = props;
  return (
    <li class={`today-step${current ? ' is-current' : ''}${done ? ' is-done' : ''}`}>
      <span class="today-step__n" aria-hidden="true">
        {n}
      </span>
      <div class="today-step__body">
        <div class="today-step__head">
          <h2 class="today-step__title">{title}</h2>
          <span class="today-step__aside">
            {aside ? <span class="u-mono u-muted">{aside}</span> : null}
            {done ? (
              <span class="today-step__done">
                <Icon name="check" size={14} />
                done
              </span>
            ) : null}
          </span>
        </div>
        {children}
      </div>
    </li>
  );
}

/** The next concept: its strand, its title, and the strand's question as context. No gist: the lesson opens with a first guess. */
function NextConcept({ ix, concept }: { ix: ContentIndex; concept: Concept }) {
  const strand = ix.strandById[concept.strand];
  return (
    <div class="today-next" data-strand={concept.strand}>
      <p class="today-next__meta">
        <StrandMark strand={concept.strand} size="sm" label />
        <span class="u-mono u-muted">about {LESSON_MINUTES} min</span>
      </p>
      <h3 class="today-next__title">{concept.title}</h3>
      {strand ? <p class="today-next__question">Part of the question: {strand.question}</p> : null}
    </div>
  );
}

function stretchKind(stretch: TodayPlan['stretch']): string | undefined {
  if (!stretch) return undefined;
  return stretch.kind === 'debate' ? 'a live debate' : stretch.kind === 'ask' ? 'at the advising desk' : 'a pathway';
}

const article = (word: string) => (/^[aeiou]/i.test(word) ? 'an' : 'a');

function Stretch({ stretch, s }: { stretch: TodayPlan['stretch']; s: UserState }) {
  if (!stretch) {
    return <p class="today-step__text u-muted">Debates, desk questions and pathways appear here, one a day.</p>;
  }
  if (stretch.kind === 'debate') {
    const written = !!s.stances[stretch.debate.id]?.text.trim();
    return (
      <div class="today-stretch" data-strand={stretch.debate.strand}>
        <p class="today-stretch__quote">{stretch.debate.question}</p>
        <p class="today-stretch__text">{stretch.debate.stakes}</p>
        {written ? <p class="today-stretch__text u-muted">You have written a position on this one.</p> : null}
        <div class="today-step__action">
          <Button href={href('debate', stretch.debate.id)} iconAfter="chevron-right">
            {written ? 'Open the debate again' : 'Weigh both sides'}
          </Button>
        </div>
      </div>
    );
  }
  if (stretch.kind === 'ask') {
    const written = !!s.answers[stretch.scenario.id]?.text.trim();
    return (
      <div class="today-stretch">
        <p class="today-stretch__quote">“{stretch.scenario.ask}”</p>
        <p class="today-stretch__text">
          Asked by {article(stretch.scenario.who)} {stretch.scenario.who}.
          {written ? ' You have practiced an answer to this one.' : ' How would you answer?'}
        </p>
        <div class="today-step__action">
          <Button href={href('ask', stretch.scenario.id)} iconAfter="chevron-right">
            {written ? 'Open your answer' : 'Practice an answer'}
          </Button>
        </div>
      </div>
    );
  }
  const film = filmFor(content.value, 'pathway', stretch.pathway.id);
  return (
    <div class="today-stretch" data-strand={stretch.pathway.draws[0]}>
      <p class="today-stretch__quote">{stretch.pathway.title}</p>
      <p class="today-stretch__text">{stretch.pathway.summary}</p>
      {film ? (
        <p class="today-stretch__text today-stretch__film">
          <Icon name="film" size={14} />
          <span>Includes a short film, {filmLength(film.seconds)}.</span>
        </p>
      ) : null}
      <div class="today-step__action">
        <Button href={href('path', stretch.pathway.id)} iconAfter="chevron-right">
          See the pathway
        </Button>
      </div>
    </div>
  );
}

/**
 * Study tracks, quietly in the side column: the track under way with its next lesson, or one line on what
 * a track is and a link to the list. Never the day's main action, so its button is secondary.
 */
function TracksOnToday({ ix, s }: { ix: ContentIndex; s: UserState }) {
  const tracks = ix.tracks ?? [];
  if (!tracks.length) return null;
  const cur = currentTrack(ix, s);
  const next = cur?.progress.next;
  return (
    <Section title="Study tracks" aside={<a href={href('tracks')}>{`All ${tracks.length}`}</a>}>
      {cur && next ? (
        <div class="today-track">
          <p class="today-track__title">
            <a href={href('track', cur.track.id)}>{cur.track.title}</a>
          </p>
          <Meter
            value={cur.progress.learned}
            max={cur.progress.total}
            label={`${cur.track.title}: concepts learned`}
            valueText={`${cur.progress.learned} of ${cur.progress.total}`}
            size="sm"
          />
          <p class="today-week__line">
            {cur.progress.learned} of {cur.progress.total} learned. Next: {next.title}.
          </p>
          <div class="today-track__action">
            <Button
              href={href('learn', next.id)}
              iconAfter="chevron-right"
              onClick={() => {
                followingTrack.value = cur.track.id;
              }}
            >
              Continue the track
            </Button>
          </div>
        </div>
      ) : (
        <>
          <p class="today-week__line">Concepts in a set order, one theme at a time, from assessment to pronunciation.</p>
          <p class="today-strands__more">
            <a href={href('tracks')}>Browse study tracks</a>
          </p>
        </>
      )}
    </Section>
  );
}

/** The calm finished state, with three optional ways to keep going. */
function DoneForToday({ next, studiedToday }: { next: Concept | undefined; studiedToday: boolean }) {
  const more: { title: string; sub: string; to: string }[] = [
    next
      ? { title: 'Another concept', sub: next.title, to: href('learn', next.id) }
      : { title: 'Walk the field', sub: 'Every strand and its concepts, on one map.', to: href('field') },
    { title: 'A mixed quiz', sub: 'A sample of questions from across the strands.', to: href('drill', 'mixed') },
    { title: 'Something to read', sub: 'Readings for each strand, the approachable ones first.', to: href('library') },
  ];
  return (
    <section class="today-done" aria-labelledby="today-done-h">
      <h2 class="today-done__title" id="today-done-h">
        <Icon name="check" size={20} />
        {studiedToday ? 'Done for today' : 'Nothing is waiting today'}
      </h2>
      <p class="today-done__text">
        Reviews are clear and there is no new material left in today’s plan. The gaps between sessions are part of how
        this works.
      </p>
      <p class="today-after__label">Three ways to keep going, all optional</p>
      <ul class="ui-rows">
        {more.map((m) => (
          <li key={m.title}>
            <a class="today-more" href={m.to}>
              <span class="today-more__body">
                <span class="today-more__title">{m.title}</span>
                <span class="today-more__sub">{m.sub}</span>
              </span>
              <Icon name="chevron-right" size={16} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
