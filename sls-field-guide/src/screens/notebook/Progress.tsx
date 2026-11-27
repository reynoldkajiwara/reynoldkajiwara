/** Progress: what is learned, how it is holding, the rhythm of study and what is coming up. */
import { content } from '../../lib/content';
import type { ContentIndex, StrandProgress } from '../../lib/contract';
import { dayNumber, fromDayNumber, isoDay, shortDate } from '../../lib/dates';
import { calibration, conceptMastery, overall, strandProgress, weakSpots } from '../../lib/mastery';
import { href } from '../../lib/router';
import { state } from '../../lib/store';
import type { Mastery, UserState } from '../../lib/types';
import {
  Button, ConceptRow, EmptyState, MASTERY_LABEL, Meter, Page, PageHeader, Ring, Section, StatLine, StrandMark,
} from '../../ui';
import { Nothing, UP, plural } from './shared';

/** Left to right in every bar, most settled first. */
const ORDER: Mastery[] = ['solid', 'familiar', 'learning', 'new'];
const WEEKS = 12;
const AHEAD = 14;
const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function mixText(by: Record<Mastery, number>): string {
  const parts = ORDER.filter((m) => by[m] > 0).map((m) => `${by[m]} ${MASTERY_LABEL[m].toLowerCase()}`);
  return parts.join(', ');
}

/** A stacked bar of the four mastery states. Decorative: the words beside it carry the same numbers. */
function MixBar({ by, total }: { by: Record<Mastery, number>; total: number }) {
  return (
    <span class={`note-bar${total === 0 ? ' is-empty' : ''}`} aria-hidden="true">
      {ORDER.map((m) => (by[m] > 0 ? <span key={m} class={`note-seg note-seg--${m}`} style={{ flexGrow: by[m] }} /> : null))}
    </span>
  );
}

export function Progress() {
  const ix = content.value;
  if (!ix) return <Page><PageHeader title="Progress" back={UP} /></Page>;
  const s = state.value;
  const started =
    Object.keys(s.cards).length > 0 ||
    Object.values(s.days).some((d) => d.n > 0 || d.lessons > 0) ||
    Object.values(s.concepts).some((c) => c.seen || c.learned);

  return (
    <Page>
      <PageHeader
        title="Progress"
        lede="What you know, how well it is holding, and how sure you tend to be."
        back={UP}
      />
      {started ? (
        <Charts ix={ix} s={s} />
      ) : (
        <EmptyState
          icon="target"
          title="Nothing to chart yet"
          body="Finish a first lesson and this page fills in: what you have learned strand by strand, the days you studied, and the reviews coming up."
          action={<Button variant="primary" href={href('today')}>See today's plan</Button>}
        />
      )}
    </Page>
  );
}

function Charts({ ix, s }: { ix: ContentIndex; s: UserState }) {
  const now = new Date();
  const today = dayNumber(now);
  const all = overall(ix, s, today);
  const weak = weakSpots(ix, s, today, 6);

  return (
    <>
      <Section title="Overall" aside={`${all.learned} of ${all.total} learned`}>
        <div class="note-overall">
          <Ring value={all.total ? all.learned / all.total : 0} label="Concepts learned" size={96} />
          <div class="note-overall__main">
            <p class="note-overall__line">
              <strong>{all.learned}</strong> of {plural(all.total, 'concept')} learned
            </p>
            <MixBar by={all.byMastery} total={all.total} />
            <ul class="note-key" aria-label="Concepts by mastery">
              {ORDER.map((m) => (
                <li key={m} class="note-key__item">
                  <span class={`note-seg note-seg--${m} note-key__swatch`} aria-hidden="true" />
                  <span>{MASTERY_LABEL[m]}</span>
                  <span class="note-key__n">{all.byMastery[m]}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section title="By strand" aside={plural(ix.strands.length, 'strand')}>
        <ul class="ui-rows">
          {ix.strands.map((st) => {
            const p: StrandProgress = strandProgress(ix, s, st.id, today);
            return (
              <li key={st.id} class="note-strand" data-strand={st.id}>
                <a class="note-strand__name" href={href('strand', st.id)}>
                  <StrandMark strand={st.id} size="sm" decorative />
                  <span>{st.short}</span>
                </a>
                <div class="note-strand__chart">
                  <MixBar by={p.byMastery} total={p.total} />
                  <p class="note-strand__text">
                    {p.total === 0
                      ? 'No concepts in this strand yet'
                      : `${p.learned} of ${p.total} learned: ${mixText(p.byMastery)}`}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      <Rhythm s={s} now={now} today={today} />
      <Ahead ix={ix} s={s} today={today} />
      <Calibration s={s} />

      <Section title="Weak spots" aside={weak.length ? <a href={href('drill', 'weak')}>Drill these</a> : undefined}>
        {weak.length === 0 ? (
          <Nothing>Nothing is slipping right now. Concepts that need another pass in review will be listed here.</Nothing>
        ) : (
          <ul class="ui-rows">
            {weak.map((c) => (
              <li key={c.id}>
                <ConceptRow concept={c} showStrand mastery={conceptMastery(ix, s, c.id, today)} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}

// ───────────────────────── Rhythm ─────────────────────────

function Rhythm({ s, now, today }: { s: UserState; now: Date; today: number }) {
  const start = today - now.getDay() - 7 * (WEEKS - 1);
  const cells: { n: number; on: boolean; future: boolean }[] = [];
  const months: string[] = [];
  let studied = 0;
  let latest = -1;
  let lastMonth = -1;
  for (let w = 0; w < WEEKS; w++) {
    const first = fromDayNumber(start + w * 7);
    months.push(first.getMonth() !== lastMonth ? MONTHS[first.getMonth()] ?? '' : '');
    lastMonth = first.getMonth();
    for (let d = 0; d < 7; d++) {
      const n = start + w * 7 + d;
      const log = n <= today ? s.days[isoDay(fromDayNumber(n))] : undefined;
      const on = !!log && (log.n > 0 || log.lessons > 0);
      if (on) {
        studied += 1;
        latest = n;
      }
      cells.push({ n, on, future: n > today });
    }
  }
  const summary =
    studied === 0
      ? `No study days in the last ${WEEKS} weeks. A day is marked as soon as you answer a question or finish a lesson.`
      : `You studied on ${plural(studied, 'day')} in the last ${WEEKS} weeks, most recently ${latest === today ? 'today' : shortDate(fromDayNumber(latest))}.`;

  let questions = 0;
  let secs = 0;
  let lessons = 0;
  let days = 0;
  for (const d of Object.values(s.days)) {
    questions += d.n;
    secs += d.secs;
    lessons += d.lessons;
    if (d.n > 0 || d.lessons > 0) days += 1;
  }

  return (
    <Section title="Rhythm" aside={`Last ${WEEKS} weeks`}>
      <div class="note-rhythm">
        <div class="note-cal" role="img" aria-label={summary}>
          <div class="note-cal__months" aria-hidden="true">
            {months.map((m, i) => <span key={i}>{m}</span>)}
          </div>
          <div class="note-cal__days" aria-hidden="true">
            {DAY_LETTERS.map((l, i) => <span key={i}>{i % 2 === 1 ? l : ''}</span>)}
          </div>
          <div class="note-cal__grid" aria-hidden="true">
            {cells.map((c) => (
              <span
                key={c.n}
                class={`note-cal__cell${c.on ? ' is-on' : ''}${c.future ? ' is-future' : ''}${c.n === today ? ' is-today' : ''}`}
              />
            ))}
          </div>
        </div>
        <div class="note-rhythm__side">
          <p class="note-caption">{summary}</p>
          <p class="note-cal__key" aria-hidden="true">
            <span class="note-cal__cell is-on" /> studied
            <span class="note-cal__cell" /> rest day
            <span class="note-cal__cell is-today" /> today
          </p>
        </div>
      </div>
      <div class="ui-stat-grid note-totals">
        <StatLine layout="stack" label="questions answered" value={questions} />
        <StatLine layout="stack" label="minutes of study" value={Math.round(secs / 60)} />
        <StatLine layout="stack" label={lessons === 1 ? 'lesson finished' : 'lessons finished'} value={lessons} />
        <StatLine layout="stack" label={days === 1 ? 'day studied in all' : 'days studied in all'} value={days} />
      </div>
    </Section>
  );
}

// ───────────────────────── Reviews ahead ─────────────────────────

function Ahead({ ix, s, today }: { ix: ContentIndex; s: UserState; today: number }) {
  const counts: number[] = Array.from({ length: AHEAD }, () => 0);
  let scheduled = 0;
  for (const [id, card] of Object.entries(s.cards)) {
    if (!ix.itemById[id]) continue;
    scheduled += 1;
    const off = Math.max(0, card.due - today);
    if (off < AHEAD) counts[off] = (counts[off] ?? 0) + 1;
  }
  const max = Math.max(1, ...counts);
  const total = counts.reduce((a, b) => a + b, 0);
  const dueNow = counts[0] ?? 0;
  const days = counts.map((count, off) => {
    const date = fromDayNumber(today + off);
    return { off, count, date, letter: DAY_LETTERS[date.getDay()] ?? '', dom: date.getDate() };
  });
  let busiest = days[0];
  for (const d of days) if (busiest && d.count > busiest.count) busiest = d;

  if (scheduled === 0) {
    return (
      <Section title="Reviews ahead">
        <Nothing>Nothing is scheduled yet. Each question you answer comes back for review, and the next two weeks are drawn here.</Nothing>
      </Section>
    );
  }

  const summary =
    total === 0
      ? `Nothing falls due in the next ${AHEAD} days. Your ${plural(scheduled, 'card')} are all further out.`
      : `${dueNow > 0 ? `${dueNow} due today` : 'Nothing due today'}, ${total} in the next ${AHEAD} days.${
          busiest && busiest.off > 0 && busiest.count > dueNow ? ` The fullest day is ${shortDate(busiest.date)}, with ${busiest.count}.` : ''
        }`;

  return (
    <Section title="Reviews ahead" aside={`Next ${AHEAD} days`}>
      <p class="note-caption">{summary}</p>
      <div class="note-ahead" aria-hidden="true">
        {days.map((d) => (
          <div key={d.off} class={`note-ahead__col${d.off === 0 ? ' is-today' : ''}`}>
            <span class="note-ahead__track">
              <span class="note-ahead__n">{d.count > 0 ? d.count : ''}</span>
              <span class={`note-ahead__bar${d.count === 0 ? ' is-zero' : ''}`} style={{ height: `${(d.count / max) * 100}%` }} />
            </span>
            <span class="note-ahead__day">{d.letter}</span>
            <span class="note-ahead__date">{d.dom}</span>
          </div>
        ))}
      </div>
      <ol class="u-visually-hidden">
        {days.map((d) => (
          <li key={d.off}>{`${d.off === 0 ? 'Today' : shortDate(d.date)}: ${d.count} due`}</li>
        ))}
      </ol>
      {dueNow > 0 ? (
        <div class="note-ahead__action">
          <Button variant="primary" href={href('practice')}>Go to practice</Button>
        </div>
      ) : null}
    </Section>
  );
}

// ───────────────────────── Calibration ─────────────────────────

function Calibration({ s }: { s: UserState }) {
  const cal = calibration(s);
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const has = cal.sure !== null || cal.unsure !== null;
  return (
    <Section title="Calibration" aside={cal.n ? plural(cal.n, 'checked answer') : undefined}>
      {has ? (
        <div class="note-calib">
          {cal.sure !== null ? (
            <div class="note-calib__row">
              <p class="note-calib__line">
                When you say you are sure, you are right <strong>{pct(cal.sure)}</strong> of the time.
              </p>
              <Meter value={cal.sure} label="Right when sure" valueText={pct(cal.sure)} />
            </div>
          ) : null}
          {cal.unsure !== null ? (
            <div class="note-calib__row">
              <p class="note-calib__line">
                When you say you are not sure, you are right <strong>{pct(cal.unsure)}</strong> of the time.
              </p>
              <Meter value={cal.unsure} label="Right when not sure" valueText={pct(cal.unsure)} tone="ink" />
            </div>
          ) : null}
          <p class="note-caption">
            Good calibration is a high first number and a clearly lower second one: it means you can tell what you know from what you are guessing.
          </p>
        </div>
      ) : (
        <Nothing>
          {s.prefs.confidenceChecks
            ? 'After a few more answers with "How sure are you?", this shows how often sure turns out to be right.'
            : (
              <>
                The confidence check is off, so there is nothing to compare yet. You can turn it on in{' '}
                <a href={href('prefs')}>Preferences</a>.
              </>
            )}
        </Nothing>
      )}
    </Section>
  );
}
