/**
 * Today, Welcome, Prefs, About.
 *
 * Today is a working first draft built on todayPlan(). Welcome, Prefs and About are small but
 * functional placeholders (you can finish onboarding and switch theme) until this area is built out.
 */
import '../../styles/today.css';
import { APP_NAME, APP_TAGLINE } from '../../lib/brand';
import { content } from '../../lib/content';
import { dayNumber, fromDayNumber, shortDate } from '../../lib/dates';
import { conceptMastery, overall, rhythm, strandProgress } from '../../lib/mastery';
import { todayPlan } from '../../lib/plan';
import { go, href } from '../../lib/router';
import { startDaily } from '../../lib/session';
import { setPrefs, state } from '../../lib/store';
import { STRAND_IDS, type Prefs as PrefsState, type StrandId } from '../../lib/types';
import {
  Button, Cluster, EmptyState, Highlight, MasteryMark, Page, PageHeader, RadioCards, Section, Segmented, Stack,
  StatLine, StrandMark, StrandTabs, Toggle, toast,
} from '../../ui';

const DAY_LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAME = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function Today() {
  const ix = content.value;
  if (!ix) return null;
  const s = state.value;
  const now = new Date();
  const today = dayNumber(now);
  const plan = todayPlan(ix, s, now);
  const { week } = rhythm(s, now);
  const all = overall(ix, s, today);
  const next = plan.next[0];
  const due = plan.due.length;
  const stretch = plan.stretch;

  // One obvious next action: the first step that has something to do.
  const lead: 'review' | 'learn' | 'stretch' = due > 0 ? 'review' : next ? 'learn' : 'stretch';

  const lede = plan.doneForToday
    ? 'Today is done. Anything more is extra.'
    : due > 0
      ? `${plural(due, 'question is', 'questions are')} due, about ${plural(Math.max(1, plan.reviewMinutes), 'minute', 'minutes')}.`
      : next
        ? 'Nothing is due. Start with one new idea, about four minutes.'
        : 'Nothing is due and every concept is learned. Try the stretch.';

  const startReview = () => {
    if (startDaily()) go('session');
    else toast('Nothing is due right now.');
  };

  const notes: Partial<Record<StrandId, string>> = {};
  for (const id of STRAND_IDS) {
    const p = strandProgress(ix, s, id, today);
    if (p.total > 0) notes[id] = `${p.learned}/${p.total}`;
  }

  const studied = week.filter(Boolean).length;

  return (
    <Page wide>
      <PageHeader eyebrow={shortDate(now)} title="Today" lede={lede} />

      <div class="today-layout">
      <ol class="today-plan" aria-label="Today's plan">
        <li class="today-step">
          <span class="today-step__n" aria-hidden="true">1</span>
          <div class="today-step__body">
            <div class="today-step__head">
              <h2 class="today-step__title">Review</h2>
              {due > 0 ? (
                <span class="u-mono u-muted">
                  {due} due, about {Math.max(1, plan.reviewMinutes)} min
                </span>
              ) : null}
            </div>
            {due > 0 ? (
              <>
                <p class="today-step__text">Questions from what you have learned, mixed across strands.</p>
                <div class="today-step__action">
                  <Button variant={lead === 'review' ? 'primary' : 'secondary'} onClick={startReview}>
                    Start review
                  </Button>
                </div>
              </>
            ) : (
              <p class="today-step__text u-muted">
                {all.learned > 0
                  ? 'Nothing is due. Questions come back when you are about to forget them.'
                  : 'Nothing to review yet. Questions arrive here after your first lesson.'}
              </p>
            )}
          </div>
        </li>

        <li class="today-step">
          <span class="today-step__n" aria-hidden="true">2</span>
          <div class="today-step__body">
            <div class="today-step__head">
              <h2 class="today-step__title">Learn</h2>
              {plan.learnedToday > 0 ? <span class="u-mono u-muted">{plan.learnedToday} learned today</span> : null}
            </div>
            {next ? (
              <>
                <div class="today-next" data-strand={next.strand}>
                  <p class="today-next__meta">
                    <StrandMark strand={next.strand} size="sm" label />
                    <MasteryMark mastery={conceptMastery(ix, s, next.id, today)} label />
                  </p>
                  <h3 class="today-next__title">{next.title}</h3>
                  <p class="today-next__gist">
                    <Highlight>{next.gist}</Highlight>
                  </p>
                </div>
                <Cluster class="today-step__action">
                  <Button variant={lead === 'learn' ? 'primary' : 'secondary'} href={href('learn', next.id)}>
                    Learn this
                  </Button>
                  <Button variant="quiet" href={href('c', next.id)}>
                    Read the entry
                  </Button>
                </Cluster>
              </>
            ) : (
              <p class="today-step__text u-muted">Every concept in the guide is learned. New ones appear here as the guide grows.</p>
            )}
          </div>
        </li>

        <li class="today-step">
          <span class="today-step__n" aria-hidden="true">3</span>
          <div class="today-step__body">
            <div class="today-step__head">
              <h2 class="today-step__title">Stretch</h2>
              {stretch ? (
                <span class="u-mono u-muted">
                  {stretch.kind === 'debate' ? 'a live debate' : stretch.kind === 'ask' ? 'at the advising desk' : 'a pathway'}
                </span>
              ) : null}
            </div>
            {stretch?.kind === 'debate' ? (
              <>
                <p class="today-step__quote">{stretch.debate.question}</p>
                <p class="today-step__text u-muted">{stretch.debate.stakes}</p>
                <div class="today-step__action">
                  <Button variant={lead === 'stretch' ? 'primary' : 'secondary'} href={href('debate', stretch.debate.id)}>
                    Take a side
                  </Button>
                </div>
              </>
            ) : stretch?.kind === 'ask' ? (
              <>
                <p class="today-step__quote">“{stretch.scenario.ask}”</p>
                <p class="today-step__text u-muted">Asked by a {stretch.scenario.who}.</p>
                <div class="today-step__action">
                  <Button variant={lead === 'stretch' ? 'primary' : 'secondary'} href={href('ask', stretch.scenario.id)}>
                    Practice an answer
                  </Button>
                </div>
              </>
            ) : stretch?.kind === 'path' ? (
              <>
                <p class="today-step__quote">{stretch.pathway.title}</p>
                <p class="today-step__text u-muted">{stretch.pathway.summary}</p>
                <div class="today-step__action">
                  <Button variant={lead === 'stretch' ? 'primary' : 'secondary'} href={href('path', stretch.pathway.id)}>
                    See the pathway
                  </Button>
                </div>
              </>
            ) : (
              <p class="today-step__text u-muted">Debates, desk questions and pathways appear here, one a day.</p>
            )}
          </div>
        </li>
      </ol>

      <div class="today-side">
      <Section title="This week" aside={`Studied ${studied} of the last 7 days`}>
        <ol class="today-week" aria-label="The last seven days">
          {week.map((on, i) => {
            const d = fromDayNumber(today - (6 - i));
            const isToday = i === 6;
            return (
              <li key={i} class={`today-day${on ? ' is-on' : ''}${isToday ? ' is-today' : ''}`}>
                <span class="today-day__mark" aria-hidden="true" />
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
        <Stack gap={1} class="today-stats">
          <StatLine label="Concepts learned" value={all.learned} note={`of ${all.total}`} />
          <StatLine label="Solid" value={all.byMastery.solid} note={`of ${all.total}`} />
        </Stack>
      </Section>

      <Section title="The field" aside={<a href={href('field')}>Open the map</a>}>
        <StrandTabs layout="index" detail="none" hrefFor={(id) => href('strand', id)} notes={notes} />
      </Section>
      </div>
      </div>
    </Page>
  );
}

// ───────────────────────── Placeholders (small but working) ─────────────────────────

export function Welcome() {
  const prefs = state.value.prefs;
  return (
    <Page>
      <PageHeader
        eyebrow={APP_TAGLINE}
        title={<span lang="haw">{APP_NAME}</span>}
        lede="In Hawaiian, aʻo means both to learn and to teach. This is a field guide to Second Language Studies, built for a few minutes a day."
      />
      <Stack gap={5}>
        <RadioCards<PrefsState['minutes']>
          legend="How long do you have on a usual day?"
          hint="You can change this at any time in Preferences."
          compact
          options={[
            { value: 5, label: '5 min' },
            { value: 10, label: '10 min' },
            { value: 20, label: '20 min' },
          ]}
          value={prefs.minutes}
          onChange={(minutes) => setPrefs({ minutes })}
        />
        <div>
          <Button
            variant="primary"
            size="lg"
            onClick={() => {
              setPrefs({ welcomed: true });
              go('today', undefined, { replace: true });
            }}
          >
            Start
          </Button>
        </div>
      </Stack>
    </Page>
  );
}

export function Prefs() {
  const prefs = state.value.prefs;
  return (
    <Page>
      <PageHeader title="Preferences" lede="How the guide looks and how much it asks of you each day." />
      <Section title="Appearance">
        <Stack gap={4}>
          <Segmented<PrefsState['theme']>
            label="Theme"
            options={[
              { value: 'system', label: 'Match device' },
              { value: 'light', label: 'Light', icon: 'sun' },
              { value: 'dark', label: 'Dark', icon: 'moon' },
            ]}
            value={prefs.theme}
            onChange={(theme) => setPrefs({ theme })}
          />
          <Toggle label="Calm mode" hint="Turns off movement, whatever your device setting." checked={prefs.calm} onChange={(calm) => setPrefs({ calm })} />
        </Stack>
      </Section>
      <Section title="More settings">
        <EmptyState
          title="Daily minutes, goals and focus strands will be set here"
          body="This page is being built. Theme and calm mode already work."
        />
      </Section>
    </Page>
  );
}

export function About() {
  return (
    <Page>
      <PageHeader title={`About ${APP_NAME}`} lede="How the content was written and checked, and what to do when you find an error." />
      <EmptyState title="The About page is being built" body="It will say plainly how entries are drafted, how they are fact-checked, and where each one's sources are listed." />
    </Page>
  );
}
