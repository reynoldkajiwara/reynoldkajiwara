/**
 * Study tracks (tracks) and a study track (track-<id>): ordered, themed sequences of concepts.
 * A track is a route through the ideas, kept apart from the career pathways in the Pathways area.
 * Progress is the learner's own learned state on each concept; a track stores nothing of its own.
 */
import { content } from '../../lib/content';
import { dayNumber } from '../../lib/dates';
import { conceptMastery } from '../../lib/mastery';
import { href, route } from '../../lib/router';
import { state } from '../../lib/store';
import { currentTrack, followingTrack, isLearned, trackFor, trackProgress, type TrackProgress } from '../../lib/tracks';
import type { Track, UserState } from '../../lib/types';
import { Button, Cluster, ConceptRow, EmptyState, Icon, Meter, Page, PageHeader, Section } from '../../ui';
import { LensNav, plural } from './parts';

const TRACKS = { href: href('tracks'), label: 'Study tracks' };

/** "4 of 12 learned", "12 concepts", or "All 12 learned". */
function countLine(p: TrackProgress): string {
  if (p.done) return `All ${p.total} learned`;
  if (p.learned === 0) return plural(p.total, 'concept');
  return `${p.learned} of ${p.total} learned`;
}

/** One small mark per step: filled when learned, ringed for the next one. Decorative; the count says it in words. */
function StepMarks({ p, s }: { p: TrackProgress; s: UserState }) {
  return (
    <span class="field-track-marks" aria-hidden="true">
      {p.concepts.map((c) => (
        <span
          key={c.id}
          class={`field-track-marks__mark${isLearned(s, c.id) ? ' is-learned' : ''}${p.next?.id === c.id ? ' is-next' : ''}`}
        />
      ))}
    </span>
  );
}

/** Opening a lesson from a track: remember the track, so the lesson's end can offer its next step. */
const follow = (id: string) => () => {
  followingTrack.value = id;
};

function TrackRow({ track, p, s }: { track: Track; p: TrackProgress; s: UserState }) {
  return (
    <a class="field-track" href={href('track', track.id)}>
      <span class="field-track__main">
        <span class="field-track__title">{track.title}</span>
        <span class="field-track__sub">{track.description}</span>
        <span class="field-track__meta">
          <StepMarks p={p} s={s} />
          <span class="field-track__count">{countLine(p)}</span>
        </span>
      </span>
      <span class="field-track__go" aria-hidden="true">
        <Icon name="chevron-right" size={18} />
      </span>
    </a>
  );
}

const CAREERS_NOTE = (
  <p class="field-quiet field-tracks__note">
    A study track is an order for learning the ideas. For the jobs that use them, see the{' '}
    <a href={href('pathways')}>career pathways</a>.
  </p>
);

export function Tracks() {
  const ix = content.value;
  if (!ix) return null;
  const s = state.value;
  const tracks = ix.tracks ?? [];
  const current = currentTrack(ix, s);

  return (
    <Page>
      <PageHeader
        title="Study tracks"
        lede="Concepts in a set order, one theme at a time. Follow a track from its first lesson, or pick up where you left off."
        back={{ href: href('field'), label: 'Field' }}
      />
      <LensNav current="tracks" />

      {tracks.length === 0 ? (
        <EmptyState
          icon="flag"
          title="No study tracks yet"
          body="Study tracks will be listed here, each an ordered set of concepts on one theme, such as assessment or pronunciation."
          action={<Button href={href('field')}>Open the field map</Button>}
        />
      ) : (
        <>
          {current && current.progress.next ? (
            <section class="field-track-current" aria-labelledby="field-track-current-h">
              <h2 class="field-track-current__label" id="field-track-current-h">
                Pick up where you left off
              </h2>
              <p class="field-track-current__title">
                <a href={href('track', current.track.id)}>{current.track.title}</a>
              </p>
              <div class="field-progress">
                <Meter
                  value={current.progress.learned}
                  max={current.progress.total}
                  label={`${current.track.title}: concepts learned`}
                  valueText={`${current.progress.learned} of ${current.progress.total}`}
                  size="sm"
                />
                <span class="field-progress__count">{countLine(current.progress)}</span>
              </div>
              <p class="field-strand__next">Next lesson: {current.progress.next.title}</p>
              <Cluster gap={3}>
                <Button
                  variant="primary"
                  href={href('learn', current.progress.next.id)}
                  iconAfter="chevron-right"
                  onClick={follow(current.track.id)}
                >
                  Continue
                </Button>
              </Cluster>
            </section>
          ) : null}

          <Section title="All tracks" aside={plural(tracks.length, 'track')}>
            <ul class="ui-rows">
              {tracks.map((t) => (
                <li key={t.id}>
                  <TrackRow track={t} p={trackProgress(ix, s, t)} s={s} />
                </li>
              ))}
            </ul>
          </Section>
          {CAREERS_NOTE}
        </>
      )}
    </Page>
  );
}

export function TrackPage() {
  const ix = content.value;
  const track = ix ? trackFor(ix, route.value.id) : undefined;
  if (!ix || !track) {
    return (
      <Page>
        <PageHeader
          title="Study track not found"
          lede="This link points to a study track that is not in the guide. Nothing of yours is lost."
          back={TRACKS}
        />
        <Button variant="primary" href={TRACKS.href} icon="back">
          See all study tracks
        </Button>
      </Page>
    );
  }

  const s = state.value;
  const today = dayNumber();
  const p = trackProgress(ix, s, track);
  const next = p.next;

  return (
    <Page>
      <PageHeader
        eyebrow={
          <span class="field-eyebrow">
            <Icon name="flag" size={16} />
            <span>Study track, {plural(p.total, 'concept')}</span>
          </span>
        }
        title={track.title}
        lede={track.description}
        back={TRACKS}
      />

      <div class="field-strand">
        <div class="field-progress">
          <Meter value={p.learned} max={Math.max(1, p.total)} label="Concepts learned in this track" valueText={`${p.learned} of ${p.total}`} />
          <span class="field-progress__count">{p.learned} of {p.total} learned</span>
        </div>

        <div class="field-strand__actions">
          {next ? (
            <>
              <Cluster gap={3}>
                <Button variant="primary" href={href('learn', next.id)} iconAfter="chevron-right" onClick={follow(track.id)}>
                  {p.learned === 0 ? 'Start the track' : 'Continue'}
                </Button>
              </Cluster>
              <p class="field-strand__next">
                {p.learned === 0 ? 'First lesson: ' : 'Next lesson: '}
                <a href={href('c', next.id)}>{next.title}</a>
              </p>
            </>
          ) : (
            <>
              <p class="field-strand__next">Every concept in this track is learned. Their review questions keep coming back on Today.</p>
              <Cluster gap={3}>
                <Button href={TRACKS.href}>Choose another track</Button>
              </Cluster>
            </>
          )}
        </div>
      </div>

      <Section title="The sequence" aside={`${plural(p.total, 'concept')}, in order`}>
        <ol class="ui-rows field-track-steps">
          {p.concepts.map((c, i) => {
            const learned = isLearned(s, c.id);
            const isNext = next?.id === c.id;
            return (
              <li key={c.id} class={`field-track-step${learned ? ' is-learned' : ''}${isNext ? ' is-next' : ''}`}>
                <span class="field-track-step__n" aria-hidden="true">
                  {learned ? <Icon name="check" size={14} /> : i + 1}
                </span>
                <div class="field-track-step__row">
                  <ConceptRow
                    concept={c}
                    mastery={conceptMastery(ix, s, c.id, today)}
                    showStrand
                    note={
                      <>
                        <span class="u-visually-hidden">Step {i + 1}, </span>
                        {learned ? 'learned' : isNext ? 'next up' : <span class="u-visually-hidden">not learned yet</span>}
                      </>
                    }
                  />
                </div>
              </li>
            );
          })}
        </ol>
        <p class="field-quiet field-tracks__note">
          The order puts ideas that others build on first. It is a suggestion, never a lock: any concept opens on its own.
        </p>
      </Section>
      {CAREERS_NOTE}
    </Page>
  );
}
