/** Notebook: the learner's side of the field guide, as a contents page. */
import { content } from '../../lib/content';
import type { ContentIndex } from '../../lib/contract';
import { dayNumber, shortDate } from '../../lib/dates';
import { conceptMastery, overall } from '../../lib/mastery';
import { go, href } from '../../lib/router';
import { state } from '../../lib/store';
import type { Concept } from '../../lib/types';
import { Button, ConceptRow, Meter, Page, PageHeader, Section } from '../../ui';
import { EntryRow, Nothing, arrival, excerpt, plural, useMore } from './shared';

interface Written {
  concept: Concept;
  note: string;
  teach: string;
  at: number;
}

interface Position {
  key: string;
  kind: string;
  href: string;
  title: string;
  text: string;
  at: number;
}

export function Notebook() {
  const ix = content.value;
  if (!ix) return <Page><PageHeader title="Notebook" /></Page>;
  return <Contents ix={ix} />;
}

function Contents({ ix }: { ix: ContentIndex }) {
  const s = state.value;
  const today = dayNumber();

  const written: Written[] = [];
  const starred: { concept: Concept; at: number }[] = [];
  for (const [id, cs] of Object.entries(s.concepts)) {
    const concept = ix.conceptById[id];
    if (!concept) continue;
    const note = (cs.note ?? '').trim();
    const teach = (cs.teachBack ?? '').trim();
    if (note || teach) written.push({ concept, note, teach, at: cs.at });
    if (cs.starred) starred.push({ concept, at: cs.at });
  }
  written.sort((a, b) => b.at - a.at);
  starred.sort((a, b) => b.at - a.at);

  const positions: Position[] = [];
  for (const [id, v] of Object.entries(s.stances)) {
    const d = ix.debateById[id];
    if (d && v.text.trim()) positions.push({ key: `d-${id}`, kind: 'Debate, your position', href: href('debate', id), title: d.question, text: v.text, at: v.at });
  }
  for (const [id, v] of Object.entries(s.answers)) {
    const sc = ix.scenarioById[id];
    if (sc && v.text.trim()) positions.push({ key: `a-${id}`, kind: `Desk, a ${sc.who} asks`, href: href('ask', id), title: sc.ask, text: v.text, at: v.at });
  }
  positions.sort((a, b) => b.at - a.at);

  const notes = [...s.notes].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at));
  const all = overall(ix, s, today);
  const startHere = ix.readings.filter((r) => r.level === 'start').length;

  const writtenMore = useMore(written, 4);
  const starredMore = useMore(starred, 5);
  const positionsMore = useMore(positions, 4);

  const writeNote = () => {
    arrival.newNote = true;
    go('notes');
  };

  return (
    <Page>
      <PageHeader
        title="Notebook"
        lede="Your side of the field guide: what you have written, what you have kept, and how it is going."
        actions={<Button variant="primary" icon="plus" onClick={writeNote}>Write a field note</Button>}
      />

      <Section title="Your notes on concepts" aside={written.length ? plural(written.length, 'concept') : undefined}>
        {written.length === 0 ? (
          <Nothing>
            Notes and teach-backs you write on a concept collect here, newest first. Open any entry in{' '}
            <a href={href('field')}>the field</a> and write one in your own words.
          </Nothing>
        ) : (
          <>
            <ul class="ui-rows">
              {writtenMore.shown.map((w) => (
                <li key={w.concept.id}>
                  <ConceptRow
                    concept={w.concept}
                    showStrand
                    note={w.note && w.teach ? 'note and teach-back' : w.note ? 'note' : 'teach-back'}
                  />
                  <div class="note-own">
                    {w.note ? (
                      <p class="note-own__line">
                        <span class="note-own__label">Your note</span>
                        {excerpt(w.note)}
                      </p>
                    ) : null}
                    {w.teach ? (
                      <p class="note-own__line">
                        <span class="note-own__label">Teach-back</span>
                        {excerpt(w.teach)}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
            {writtenMore.button}
          </>
        )}
      </Section>

      <Section
        title="Field notes"
        aside={notes.length ? <a href={href('notes')}>{`All ${plural(notes.length, 'note')}`}</a> : undefined}
      >
        {notes.length === 0 ? (
          <Nothing>
            After a talk, a seminar or a reading, write what you heard and tag the concepts it touched.{' '}
            <a href={href('notes')}>Field notes</a> keeps them in order.
          </Nothing>
        ) : (
          <ul class="ui-rows">
            {notes.slice(0, 3).map((n) => (
              <li key={n.id}>
                <EntryRow
                  href={href('notes')}
                  kind={n.by ? `${shortDate(n.date)}, ${n.by}` : shortDate(n.date)}
                  title={n.title}
                  text={n.body.trim() ? excerpt(n.body, 110) : undefined}
                />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Starred" aside={starred.length ? plural(starred.length, 'concept') : undefined}>
        {starred.length === 0 ? (
          <Nothing>Star a concept on its entry to keep it at hand. Starred concepts are listed here.</Nothing>
        ) : (
          <>
            <ul class="ui-rows">
              {starredMore.shown.map(({ concept }) => (
                <li key={concept.id}>
                  <ConceptRow concept={concept} showStrand mastery={conceptMastery(ix, s, concept.id, today)} />
                </li>
              ))}
            </ul>
            {starredMore.button}
          </>
        )}
      </Section>

      <Section title="Positions and answers" aside={positions.length ? `${positions.length} written` : undefined}>
        {positions.length === 0 ? (
          <Nothing>
            Where you lean on a <a href={href('debates')}>debate</a>, and the answers you practise at{' '}
            <a href={href('desk')}>the advising desk</a>, are kept here once you write them.
          </Nothing>
        ) : (
          <>
            <ul class="ui-rows">
              {positionsMore.shown.map((p) => (
                <li key={p.key}>
                  <EntryRow href={p.href} kind={p.kind} title={p.title} text={excerpt(p.text, 130)} />
                </li>
              ))}
            </ul>
            {positionsMore.button}
          </>
        )}
      </Section>

      <Section title="Library" aside={plural(ix.readings.length, 'reading')}>
        <ul class="ui-rows">
          <li>
            <EntryRow
              href={href('library')}
              title="The reading shelf"
              text={
                ix.readings.length
                  ? `Where to read next, sorted by how much background each work assumes. ${startHere} to start with.`
                  : 'Readings will be shelved here by level and strand.'
              }
            />
          </li>
        </ul>
      </Section>

      <Section title="Progress" aside={`${all.learned} of ${all.total} learned`}>
        <ul class="ui-rows">
          <li>
            <EntryRow
              href={href('progress')}
              title="How it is holding"
              text="Mastery strand by strand, your study rhythm, the reviews ahead and your calibration."
            />
          </li>
        </ul>
        <div class="note-meter">
          <Meter
            value={all.learned}
            max={Math.max(1, all.total)}
            label="Concepts learned"
            valueText={`${all.learned} of ${all.total}`}
            size="sm"
          />
        </div>
      </Section>
    </Page>
  );
}
