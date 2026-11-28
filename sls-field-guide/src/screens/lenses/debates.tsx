/** Debates: the list grouped by strand, and one debate with its positions and the learner's own view. */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ContentIndex } from '../../lib/contract';
import { content } from '../../lib/content';
import { shortDate } from '../../lib/dates';
import { href, route } from '../../lib/router';
import { setStance, state } from '../../lib/store';
import { STRAND_IDS } from '../../lib/types';
import type { Debate, StrandId } from '../../lib/types';
import {
  Button, Cluster, DictateButton, EmptyState, Page, PageHeader, PersonChip, Prose, RadioCards, Section,
  SourceList, Stack, StrandMark, StrandTabs, TextArea, strandShort, toast,
} from '../../ui';
import { ConceptRows, DEBATES, DebateRow, FIELD, NotFound, conceptsOf, hasStance, own, plural } from './shared';

// ───────────────────────── The list ─────────────────────────

export function Debates() {
  const [filter, setFilter] = useState<StrandId | null>(null);
  const ix = content.value;
  if (!ix) return null;

  const groups = STRAND_IDS.map((id) => ({ id, strand: ix.strandById[id], debates: ix.debates.filter((d) => d.strand === id) }))
    .filter((g) => g.strand && g.debates.length > 0);
  const total = ix.debates.length;
  const written = ix.debates.filter((d) => hasStance(d.id)).length;
  const notes: Partial<Record<StrandId, number>> = {};
  for (const g of groups) notes[g.id] = g.debates.length;
  const shown = filter ? groups.filter((g) => g.id === filter) : groups;

  return (
    <Page>
      <PageHeader
        eyebrow={total > 0 ? `${plural(total, 'debate')}${written > 0 ? `, ${written} with your position` : ''}` : undefined}
        title="Debates"
        lede="The field’s live questions, with the strongest case for each side and room for your own view."
        back={FIELD}
      />
      {total === 0 ? (
        <EmptyState
          icon="flag"
          title="No debates yet"
          body="Each debate will appear here with its question, the positions people hold and where the evidence stands. Until then, the concepts are the place to start."
          action={<Button href={FIELD.href}>Browse the field</Button>}
        />
      ) : (
        <>
          {groups.length > 1 ? (
            <StrandTabs
              label="Debates by strand"
              value={filter}
              onChange={setFilter}
              allLabel="All"
              notes={notes}
              strands={groups.map((g) => g.id)}
            />
          ) : null}
          <div class="lens-groups">
            {shown.map((g) => (
              <Section
                key={g.id}
                title={
                  <span class="lens-group-title">
                    <StrandMark strand={g.id} decorative />
                    <span>{g.strand.title}</span>
                  </span>
                }
                aside={plural(g.debates.length, 'debate')}
              >
                <ul class="ui-rows ui-split">
                  {g.debates.map((d) => (
                    <li key={d.id}>
                      <DebateRow debate={d} />
                    </li>
                  ))}
                </ul>
              </Section>
            ))}
          </div>
        </>
      )}
    </Page>
  );
}

// ───────────────────────── One debate ─────────────────────────

export function DebatePage() {
  const ix = content.value;
  const d = ix ? own(ix.debateById, route.value.id) : undefined;
  if (!ix || !d) {
    return (
      <NotFound
        title="Debate not found"
        body="This link points to a debate that is not in the guide. It may have been renamed."
        back={DEBATES}
      />
    );
  }
  return <DebateView ix={ix} d={d} />;
}

const LETTERS = ['A', 'B', 'C', 'D'];

function DebateView({ ix, d }: { ix: ContentIndex; d: Debate }) {
  const saved = own(state.value.stances, d.id);
  const savedText = saved?.text ?? '';
  const [text, setText] = useState(savedText);
  /** Chosen this visit only: 'p0', 'p1', … or 'unsure'. The store keeps the written position, not the lean. */
  const [lean, setLean] = useState<string | null>(null);

  // A draft is never lost: it is saved when the learner leaves the page or the tab goes to the background.
  const latest = useRef({ text, savedText });
  latest.current = { text, savedText };
  useEffect(() => {
    const keepDraft = () => {
      const now = latest.current;
      if (now.text.trim() && now.text !== now.savedText) setStance(d.id, now.text);
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') keepDraft();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      keepDraft();
    };
  }, [d.id]);

  const written = Boolean(text.trim());
  const dirty = text !== savedText;
  const save = () => {
    setStance(d.id, text);
    toast(written ? 'Position saved' : 'Position cleared', { kind: 'done' });
  };
  const status = dirty
    ? written
      ? 'Edited, not saved yet'
      : ''
    : savedText.trim() && saved
      ? `Saved ${shortDate(new Date(saved.at))}`
      : '';

  // Someone who has already written a position has been here before: show them where it stands.
  const revealed = lean !== null || Boolean(savedText.trim());
  const leanIndex = lean && lean !== 'unsure' ? Number(lean.slice(1)) : -1;
  const leanLine =
    lean === 'unsure'
      ? 'Not sure yet is a fair place to stand. Here is how the evidence looks today.'
      : leanIndex >= 0 && d.positions[leanIndex]
        ? `You lean toward “${d.positions[leanIndex].label}”. Here is how the evidence looks today.`
        : '';

  const options = [
    ...d.positions.map((p, i) => ({ value: `p${i}`, label: p.label })),
    { value: 'unsure', label: 'Not sure yet' },
  ];
  const concepts = conceptsOf(ix, d.concepts);
  const at = ix.debates.findIndex((x) => x.id === d.id);
  const next = ix.debates.length > 1 ? ix.debates[(at + 1) % ix.debates.length] : null;

  return (
    <Page wide>
      <PageHeader strand={d.strand} eyebrow={`${strandShort(d.strand)} debate`} title={d.question} lede={d.stakes} back={DEBATES} />

      <Section title="The positions" aside={plural(d.positions.length, 'position')}>
        <div class="lens-positions-wrap">
          <ol class="lens-positions" data-count={d.positions.length} data-strand={d.strand}>
            {d.positions.map((p, i) => (
              <li class="lens-position" key={p.label}>
                <p class="lens-position__n">{`Position ${LETTERS[i] ?? i + 1}`}</p>
                <h3 class="lens-position__label">{p.label}</h3>
                <p class="lens-position__claim">{p.claim}</p>
                <p class="lens-label">Best evidence</p>
                <p class="lens-position__text">{p.evidence}</p>
                {p.voices && p.voices.length > 0 ? (
                  <>
                    <p class="lens-label">Voices</p>
                    <Cluster>
                      {p.voices.map((name) => (
                        <PersonChip key={name} person={name} />
                      ))}
                    </Cluster>
                  </>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section title="Where do you lean?">
        <Stack gap={5}>
          <div class="lens-lean">
            <RadioCards<string>
              legend="Where do you lean?"
              hideLegend
              hint="Optional. Choosing one shows where the evidence stands today."
              options={options}
              columns={options.length === 3 ? 3 : 2}
              value={lean}
              onChange={setLean}
            />
          </div>
          <div aria-live="polite">
            {revealed ? (
              <div class="lens-stands">
                <h3 class="lens-stands__title">Where it stands</h3>
                {leanLine ? <p class="lens-stands__lean">{leanLine}</p> : null}
                <Prose paragraphs={[d.whereItStands]} />
              </div>
            ) : null}
          </div>
        </Stack>
      </Section>

      <Section title="Your position">
        <Stack gap={4}>
          <p class="lens-reflect">{d.reflect}</p>
          <div class="lens-measure">
            <TextArea
              label="In your own words"
              hint="A few sentences is plenty. You can come back and change it."
              rows={5}
              count
              value={text}
              onInput={setText}
              aside={<DictateButton onText={(t) => setText((cur) => (cur.trim() ? `${cur.trimEnd()} ` : '') + t)} />}
            />
          </div>
          <Cluster gap={3}>
            <Button variant="primary" onClick={save}>
              Save position
            </Button>
            <span class="lens-status" role="status">
              {status}
            </span>
          </Cluster>
        </Stack>
      </Section>

      {concepts.length > 0 ? (
        <Section title="Related concepts">
          <div class="lens-column">
            <ConceptRows ix={ix} concepts={concepts} />
          </div>
        </Section>
      ) : null}

      {d.sources.length > 0 ? (
        <Section title="Sources">
          <SourceList sources={d.sources} />
        </Section>
      ) : null}

      {next ? (
        <nav class="lens-next" aria-label="More debates">
          <Button variant="quiet" href={href('debate', next.id)} iconAfter="forward">
            Next debate
          </Button>
          <span class="lens-next__what">{next.question}</span>
        </nav>
      ) : null}
    </Page>
  );
}
