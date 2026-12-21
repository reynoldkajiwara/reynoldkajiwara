/** Concept: one entry, set like a dictionary entry. Headword, the gist, the explanation, then the apparatus. */
import { useEffect, useState } from 'preact/hooks';
import { content, slug } from '../../lib/content';
import { dayNumber, untilLabel } from '../../lib/dates';
import { filmFor, filmLeadIn } from '../../lib/films';
import { conceptMastery } from '../../lib/mastery';
import { href, route } from '../../lib/router';
import { markSeen, setNote, state, toggleStar } from '../../lib/store';
import { stepOf, trackConcepts } from '../../lib/tracks';
import type { Concept } from '../../lib/types';
import {
  AskClaude, Button, Callout, Cluster, ConceptLink, ConceptRow, ExampleBlock, FilmPlayer, Highlight, IconButton, ListenButton,
  MasteryMark, Page, PageHeader, PersonChip, Prose, SayIt, Section, SourceList, StrandMark, TermList, TextArea, WatchList,
  strandShort,
} from '../../ui';
import { GroupTitle, NotFound, RefRow, TIER_WORD } from './parts';

export function ConceptPage() {
  const ix = content.value;
  const id = route.value.id ?? '';
  const c = ix?.conceptById[id];
  const [note, setNoteText] = useState(() => state.peek().concepts[id]?.note ?? '');

  useEffect(() => {
    if (c) markSeen(c.id);
  }, [c?.id]);

  if (!ix || !c) {
    return <NotFound title="Entry not found" body="This link points to an entry that is not in the guide. It may have been renamed." />;
  }

  const s = state.value;
  const today = dayNumber();
  const mine = s.concepts[c.id];
  const learned = !!mine?.learned;
  const starred = !!mine?.starred;
  const mastery = conceptMastery(ix, s, c.id, today);
  const film = filmFor(ix, 'concept', c.id);

  const dues = (ix.itemsByConcept[c.id] ?? []).map((i) => s.cards[i.id]?.due).filter((d): d is number => typeof d === 'number');
  const nextDue = dues.length ? Math.min(...dues) : null;
  const reviewLine = !learned
    ? null
    : nextDue == null
      ? 'No review is scheduled yet. A practice round starts the schedule.'
      : nextDue <= today
        ? 'A review is ready today.'
        : `Next review ${untilLabel(nextDue, today)}.`;

  const known = (ids: string[] | undefined): Concept[] => (ids ?? []).map((x) => ix.conceptById[x]).filter((x): x is Concept => !!x);
  const buildsOn = known(c.prereqs);
  const leadsTo = ix.unlocks[c.id] ?? [];
  const related = known(c.related).filter((x) => !buildsOn.includes(x) && !leadsTo.includes(x));
  const openPrereqs = learned ? [] : buildsOn.filter((p) => !s.concepts[p.id]?.learned);

  const debates = ix.debatesByConcept[c.id] ?? [];
  const courses = ix.coursesByConcept[c.id] ?? [];
  const pathways = (c.pathways ?? []).map((p) => ix.pathwayById[p]).filter(Boolean);
  const tracks = ix.tracksByConcept?.[c.id] ?? [];

  const inStrand = ix.conceptsByStrand[c.strand] ?? [];
  const at = inStrand.findIndex((x) => x.id === c.id);
  const prev = at > 0 ? inStrand[at - 1] : undefined;
  const next = at >= 0 && at < inStrand.length - 1 ? inStrand[at + 1] : undefined;

  const rows = (list: Concept[]) => (
    <ul class="ui-rows">
      {list.map((x) => (
        <li key={x.id}>
          <ConceptRow concept={x} mastery={conceptMastery(ix, s, x.id, today)} showStrand={x.strand !== c.strand} />
        </li>
      ))}
    </ul>
  );

  // From 37.5rem up the entry is the reading column and the apparatus sits beside it (field.css).
  // In the source order the side comes right after the entry, so a phone reads it as before.
  return (
    <Page wide>
      <PageHeader
        strand={c.strand}
        eyebrow={
          <span class="field-eyebrow">
            <StrandMark strand={c.strand} size="sm" decorative />
            <span>
              {strandShort(c.strand)}, {TIER_WORD[c.tier]}
            </span>
          </span>
        }
        title={c.title}
        back={{ href: href('strand', c.strand), label: strandShort(c.strand) }}
        actions={
          <IconButton
            icon={starred ? 'star-filled' : 'star'}
            label={starred ? 'Remove star' : 'Star this concept'}
            pressed={starred}
            onClick={() => toggleStar(c.id)}
          />
        }
      />

      <div class="field-concept ui-split">
      <article class="field-entry field-concept__main" data-strand={c.strand}>
        <div class="field-entry__head">
          {c.aka?.length ? (
            <p class="field-entry__aka">
              <span class="field-entry__aka-label">also</span> {c.aka.join(', ')}
            </p>
          ) : null}
          <p class="field-entry__gist">
            <Highlight>{c.gist}</Highlight>
          </p>
          <div class="field-entry__status">
            <MasteryMark mastery={mastery} label />
            {reviewLine ? <span class="field-entry__review">{reviewLine}</span> : null}
          </div>
        </div>

        <div class="field-entry__actions">
          <Cluster gap={3}>
            {learned ? (
              <Button variant="primary" href={href('drill', c.id)}>
                Practice
              </Button>
            ) : (
              <Button variant="primary" href={href('learn', c.id)} iconAfter="chevron-right">
                Start lesson
              </Button>
            )}
            <Button href={href('teach', c.id)}>Teach it back</Button>
            <ListenButton text={[c.title, c.gist, ...c.explain]} />
          </Cluster>
          {openPrereqs.length ? (
            <p class="field-entry__hint">
              Builds on{' '}
              {openPrereqs.map((p, i) => (
                <span key={p.id}>
                  {i > 0 ? ', ' : ''}
                  <ConceptLink id={p.id} />
                </span>
              ))}
              . You can start here all the same.
            </p>
          ) : null}
        </div>

        <Prose paragraphs={c.explain} />

        <ExampleBlock>{c.example}</ExampleBlock>

        <SayIt text={c.sayIt} action={<ListenButton text={c.sayIt} />} />

        <div class="field-entry__part">
          <h2 class="field-entry__label">Why it matters</h2>
          <p class="field-entry__text">{c.whyItMatters}</p>
        </div>

        {c.misconceptions?.map((m, i) => (
          <Callout kind="myth" key={i}>
            <p>{m.myth}</p>
            <p>
              <strong>In fact.</strong> {m.reality}
            </p>
          </Callout>
        ))}

        {c.inClass ? (
          <div class="field-entry__part">
            <h2 class="field-entry__label">In the classroom</h2>
            <p class="field-entry__text">{c.inClass}</p>
          </div>
        ) : null}

        {c.terms?.length ? (
          <div class="field-entry__part">
            <h2 class="field-entry__label">Key terms</h2>
            <TermList terms={c.terms} />
          </div>
        ) : null}

        {c.hawaii ? <Callout kind="hawaii">{c.hawaii}</Callout> : null}
        {c.manoa ? <Callout kind="manoa">{c.manoa}</Callout> : null}

      </article>

      <div class="field-concept__side">
        {film ? (
          <div class="field-film">
            <p class="field-film__intro">{filmLeadIn(film.seconds, 'this idea')}</p>
            <FilmPlayer film={film} />
          </div>
        ) : null}
        {c.people?.length ? (
          <div class="field-entry__part field-concept__people">
            <h2 class="field-entry__label">People</h2>
            <Cluster>
              {c.people.map((name) => (
                <PersonChip key={name} person={name} />
              ))}
            </Cluster>
          </div>
        ) : null}

      {buildsOn.length || leadsTo.length || related.length ? (
        <Section title="Connections">
          {buildsOn.length ? (
            <div class="field-group">
              <GroupTitle>Builds on</GroupTitle>
              {rows(buildsOn)}
            </div>
          ) : null}
          {leadsTo.length ? (
            <div class="field-group">
              <GroupTitle>Leads to</GroupTitle>
              {rows(leadsTo)}
            </div>
          ) : null}
          {related.length ? (
            <div class="field-group">
              <GroupTitle>Related</GroupTitle>
              {rows(related)}
            </div>
          ) : null}
        </Section>
      ) : null}

      {debates.length || courses.length || pathways.length || tracks.length ? (
        <Section title="Where it comes up">
          {debates.length ? (
            <div class="field-group">
              <GroupTitle>Debates</GroupTitle>
              <ul class="ui-rows">
                {debates.map((d) => (
                  <li key={d.id}>
                    <RefRow href={href('debate', d.id)} title={d.question} sub={d.stakes} />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {courses.length ? (
            <div class="field-group">
              <GroupTitle>Courses</GroupTitle>
              <ul class="ui-rows">
                {courses.map((k) => (
                  <li key={k.code}>
                    <RefRow href={href('course', slug(k.code))} kicker={k.code} title={k.title} />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {tracks.length ? (
            <div class="field-group">
              <GroupTitle>Study tracks</GroupTitle>
              <ul class="ui-rows">
                {tracks.map((t) => (
                  <li key={t.id}>
                    <RefRow href={href('track', t.id)} kicker={`Step ${stepOf(ix, t, c.id)} of ${trackConcepts(ix, t).length}`} title={t.title} />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {pathways.length ? (
            <div class="field-group">
              <GroupTitle>Pathways</GroupTitle>
              <ul class="ui-rows">
                {pathways.map((p) => (
                  <li key={p.id}>
                    <RefRow href={href('path', p.id)} title={p.title} sub={p.summary} />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Section>
      ) : null}

      <Section title="Sources">
        <SourceList sources={c.sources} />
      </Section>

      {c.watch?.length ? (
        <Section title="Watch">
          <WatchList videos={c.watch} />
        </Section>
      ) : null}
      </div>

      <div class="field-concept__more">
      <Section title="Your note">
        <div class="field-yours">
          <TextArea
            label="Your note on this entry"
            hideLabel
            hint="For your eyes only. It saves as you type."
            placeholder="What you want to remember, a student this reminds you of, a question to chase."
            value={note}
            onInput={(v) => {
              setNoteText(v);
              setNote(c.id, v);
            }}
            rows={3}
          />
          {mine?.teachBack ? (
            <div class="field-teachback">
              <ExampleBlock label="Your latest teach-back">
                <span class="field-teachback__text">{mine.teachBack}</span>
              </ExampleBlock>
              <Button variant="quiet" size="sm" href={href('teach', c.id)}>
                Teach it back again
              </Button>
            </div>
          ) : null}
        </div>
      </Section>

      <div class="field-ask">
        <AskClaude concept={c} />
      </div>

      {prev || next ? (
        <nav class="field-pager" aria-label={`Neighbors in ${strandShort(c.strand)}`}>
          {prev ? (
            <a class="field-pager__link" href={href('c', prev.id)}>
              <span class="field-pager__dir">Previous</span>
              <span class="field-pager__title">{prev.title}</span>
            </a>
          ) : (
            <span />
          )}
          {next ? (
            <a class="field-pager__link field-pager__link--next" href={href('c', next.id)}>
              <span class="field-pager__dir">Next</span>
              <span class="field-pager__title">{next.title}</span>
            </a>
          ) : null}
        </nav>
      ) : null}
      </div>
      </div>
    </Page>
  );
}
