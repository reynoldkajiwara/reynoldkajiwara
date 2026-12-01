/** The advising desk: the questions, grouped by who is asking, and one question to practice. */
import { signal } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import { reviewDeskAnswer } from '../../lib/ai';
import { content } from '../../lib/content';
import type { ContentIndex } from '../../lib/contract';
import { shortDate } from '../../lib/dates';
import { can } from '../../lib/platform';
import { href, route } from '../../lib/router';
import { setDeskAnswer, state } from '../../lib/store';
import type { DeskScenario } from '../../lib/types';
import {
  AudienceNote, Button, Callout, Chip, Cluster, DictateButton, EmptyState, FeedbackCard, Highlight, Icon, Page, PageHeader,
  Section, Segmented, Stack, TextArea, toast, useAiAction,
} from '../../ui';
import {
  ASKERS, CheckedNote, ConceptList, LinkRows, NotFound, OTHER_ASKER, OfficialSources, PathwayRow, Row, UP, askerOf, conceptsOf,
  isPracticed, plural,
} from './shared';

const DESK = { href: href('desk'), label: 'The advising desk' };

/** Every question in the order the desk shows them: by asker, then as authored. */
function deskOrder(ix: ContentIndex): DeskScenario[] {
  return [...ASKERS, OTHER_ASKER].flatMap((a) => ix.scenarios.filter((q) => askerOf(q.who).kind === a.kind));
}

type Show = 'all' | 'todo' | 'done';

/** Filters last used, kept while the app is open so coming back from a question lands where you were. */
const whoFilter = signal<string>('all');
const showFilter = signal<Show>('all');

function Tick({ on }: { on: boolean }) {
  return (
    <span class={on ? 'path-tick is-on' : 'path-tick'}>
      {on ? <Icon name="check" size={12} /> : null}
      <span class="u-visually-hidden">{on ? 'Practiced.' : 'Not yet practiced.'}</span>
    </span>
  );
}

export function Desk() {
  const ix = content.value;
  const s = state.value;
  if (!ix) return <Page><PageHeader title="The advising desk" back={UP} /></Page>;

  const all = deskOrder(ix);
  const groups = [...ASKERS, OTHER_ASKER]
    .map((a) => ({ ...a, questions: all.filter((q) => askerOf(q.who).kind === a.kind) }))
    .filter((g) => g.questions.length);
  const who = groups.some((g) => g.kind === whoFilter.value) ? whoFilter.value : 'all';
  const show = showFilter.value;
  const practiced = all.filter((q) => isPracticed(s, q.id)).length;
  const next = all.find((q) => !isPracticed(s, q.id));

  const keep = (q: DeskScenario) => show === 'all' || (show === 'done') === isPracticed(s, q.id);
  const shown = groups
    .filter((g) => who === 'all' || g.kind === who)
    .map((g) => ({ ...g, visible: g.questions.filter(keep) }))
    .filter((g) => g.visible.length);

  return (
    <Page>
      <PageHeader
        title="The advising desk"
        lede="Questions people bring to an advisor, in their words. Write what you would say, then compare it with what a strong answer covers."
        back={UP}
        actions={
          next ? (
            <Button variant="primary" href={href('ask', next.id)}>
              {practiced ? 'Try the next question' : 'Try a question'}
            </Button>
          ) : undefined
        }
      />

      <AudienceNote class="path-audience" />

      {all.length === 0 ? (
        <EmptyState
          icon="note"
          title="No questions yet"
          body="Questions from students, parents, colleagues and employers will be listed here, each with a place to practice your answer."
          action={<Button href={UP.href}>Back to pathways</Button>}
        />
      ) : (
        <>
          <div class="path-filters">
            <div class="path-filters__top">
              <Segmented<Show>
                label="Show"
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'todo', label: 'To practice' },
                  { value: 'done', label: 'Practiced' },
                ]}
                value={show}
                onChange={(v) => {
                  showFilter.value = v;
                }}
              />
              <p class="path-filters__count">
                {practiced} of {all.length} practiced
              </p>
            </div>
            {groups.length > 1 ? (
              <div class="path-filters__who" role="group" aria-label="Who is asking">
                <Chip selected={who === 'all'} onClick={() => { whoFilter.value = 'all'; }}>
                  Everyone
                </Chip>
                {groups.map((g) => (
                  <Chip key={g.kind} selected={who === g.kind} onClick={() => { whoFilter.value = who === g.kind ? 'all' : g.kind; }}>
                    {g.label} <span class="path-n">{g.questions.length}</span>
                  </Chip>
                ))}
              </div>
            ) : null}
          </div>

          {shown.length === 0 ? (
            <EmptyState
              icon={show === 'done' ? 'note' : 'check'}
              title={show === 'done' ? 'No practiced questions here yet' : 'Nothing left to practice here'}
              body={
                show === 'done'
                  ? 'A question moves here once you have written an answer to it. Any question is a fine place to start.'
                  : 'You have written an answer to every question in this view. Open one to revise it, or show them all.'
              }
              action={
                <Button onClick={() => { showFilter.value = 'all'; whoFilter.value = 'all'; }}>
                  Show all questions
                </Button>
              }
            />
          ) : (
            shown.map((g) => (
              <Section
                key={g.kind}
                title={g.label}
                aside={`${g.questions.filter((q) => isPracticed(s, q.id)).length} of ${g.questions.length} practiced`}
              >
                <ul class="ui-rows">
                  {g.visible.map((q) => {
                    const done = isPracticed(s, q.id);
                    const at = s.answers[q.id]?.at;
                    return (
                      <li key={q.id}>
                        <Row
                          href={href('ask', q.id)}
                          lead={<Tick on={done} />}
                          quote
                          title={`“${q.ask}”`}
                          meta={done && at ? <span class="path-row__note">practiced {shortDate(new Date(at))}</span> : undefined}
                        />
                      </li>
                    );
                  })}
                </ul>
              </Section>
            ))
          )}
        </>
      )}

      <Section title="Official pages">
        <OfficialSources lead="The desk is practice in how to answer." />
      </Section>
    </Page>
  );
}

export function AskPage() {
  const ix = content.value;
  const q = ix?.scenarioById[route.value.id ?? ''];
  if (!ix || !q) return <NotFound title="Question not found" back={DESK} action="See all questions" />;
  return <Ask ix={ix} q={q} />;
}

function Ask({ ix, q }: { ix: ContentIndex; q: DeskScenario }) {
  const s = state.value;
  const saved = s.answers[q.id];
  const savedText = saved?.text ?? '';
  const [text, setText] = useState(savedText);
  const [compared, setCompared] = useState(false);
  const [ticks, setTicks] = useState<boolean[]>(() => q.points.map(() => false));
  const compareRef = useRef<HTMLParagraphElement>(null);
  const fb = useAiAction((signal: AbortSignal, answer: string) => reviewDeskAnswer(q, answer, { signal }));

  // A draft is never lost: it is saved when the learner leaves the page or the tab goes to the background.
  const latest = useRef({ text, savedText });
  latest.current = { text, savedText };
  useEffect(() => {
    const keepDraft = () => {
      const now = latest.current;
      if (now.text.trim() && now.text !== now.savedText) setDeskAnswer(q.id, now.text);
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') keepDraft();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      keepDraft();
    };
  }, [q.id]);

  useEffect(() => {
    if (compared) compareRef.current?.focus();
  }, [compared]);

  const written = Boolean(text.trim());
  const dirty = text !== savedText;
  const save = () => {
    setDeskAnswer(q.id, text);
    toast(written ? 'Answer saved' : 'Answer cleared', { kind: 'done' });
  };
  const compare = () => {
    if (dirty && written) save();
    setCompared(true);
  };

  const status = dirty
    ? written
      ? 'Edited, not saved yet'
      : ''
    : savedText.trim() && saved
      ? `Saved ${shortDate(new Date(saved.at))}`
      : '';

  const order = deskOrder(ix);
  const nextQ = order[(order.findIndex((x) => x.id === q.id) + 1) % order.length];
  const concepts = conceptsOf(ix, q.concepts);
  const pathways = (q.pathways ?? []).map((id) => ix.pathwayById[id]).filter(Boolean);
  const links = (q.links ?? []).filter((l) => l.url && l.label);
  const ticked = ticks.filter(Boolean).length;

  return (
    <Page>
      <PageHeader
        eyebrow={`${askerOf(q.who).one} asks`}
        title={<span class="path-ask">{`“${q.ask}”`}</span>}
        back={DESK}
      />

      <Section title="Your answer">
        <Stack gap={4}>
          <AudienceNote />
          <details class="path-reveal">
            <summary class="path-reveal__summary">
              <Icon name="chevron-right" size={18} class="path-reveal__chev" />
              <span>What is really being asked</span>
            </summary>
            <p class="path-reveal__text">
              <Highlight>{q.underneath}</Highlight>
            </p>
          </details>

          <TextArea
            label="What you would say"
            hint="A few sentences, as you would say them across the desk."
            rows={5}
            count
            value={text}
            onInput={setText}
            aside={<DictateButton onText={(t) => setText((cur) => (cur.trim() ? `${cur.trimEnd()} ` : '') + t)} />}
          />

          <Cluster>
            {compared ? null : (
              <Button variant="primary" onClick={compare}>
                Compare
              </Button>
            )}
            {dirty && (written || savedText) ? <Button onClick={save}>{written ? 'Save answer' : 'Clear saved answer'}</Button> : null}
            <span class="path-status" role="status">
              {status}
            </span>
          </Cluster>
        </Stack>
      </Section>

      {compared ? (
        <Section title="What a strong answer covers" aside={`${ticked} of ${q.points.length} ticked`}>
          <Stack gap={5}>
            <div>
              <p class="path-lead" tabIndex={-1} ref={compareRef}>
                {written ? 'Tick what your answer covered. The rest is what to add next time.' : 'Read these, then try an answer of your own above.'}
              </p>
              <ul class="path-checks" role="list">
                {q.points.map((point, i) => (
                  <li key={point}>
                    <label class="path-check">
                      <input
                        type="checkbox"
                        checked={ticks[i]}
                        onChange={(e) => {
                          const on = (e.currentTarget as HTMLInputElement).checked;
                          setTicks((cur) => cur.map((v, j) => (j === i ? on : v)));
                        }}
                      />
                      <span>{point}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            <Callout kind="caution" title="The tempting answer to avoid">
              {q.avoid}
            </Callout>

            {can.value.ai ? (
              <div class="path-ai">
                {fb.status === 'thinking' ? (
                  <Cluster>
                    <span class="path-status">Thinking…</span>
                    <Button icon="stop" onClick={fb.stop}>
                      Stop
                    </Button>
                  </Cluster>
                ) : written ? (
                  <Cluster>
                    <Button icon="sparkle" onClick={() => void fb.run(text)}>
                      {fb.data ? 'Get feedback again' : 'Get feedback'}
                    </Button>
                  </Cluster>
                ) : (
                  <p class="path-status">Write an answer above and Claude can give feedback on it.</p>
                )}
                <p class="u-visually-hidden" role="status">
                  {fb.status === 'thinking' ? 'Claude is reading your answer.' : fb.data ? 'Feedback from Claude is ready below.' : ''}
                </p>
                {fb.error ? <p class="path-ai__error" role="status">{fb.error.message}</p> : null}
                {fb.data ? <FeedbackCard feedback={fb.data} /> : null}
              </div>
            ) : null}
          </Stack>
        </Section>
      ) : null}

      {links.length ? (
        <Section title="Where to check">
          <Stack gap={3}>
            <LinkRows links={links} />
            <CheckedNote checked={q.checked} />
          </Stack>
        </Section>
      ) : null}

      {concepts.length ? (
        <Section title="Ideas behind a good answer">
          <ConceptList concepts={concepts} />
        </Section>
      ) : null}

      {pathways.length ? (
        <Section title="Pathways it touches">
          <ul class="ui-rows">
            {pathways.map((p) => (
              <li key={p.id}>
                <PathwayRow pathway={p} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {nextQ && nextQ.id !== q.id ? (
        <Section title="Next at the desk" aside={<a href={DESK.href}>{plural(order.length, 'question', 'questions')}</a>}>
          <ul class="ui-rows">
            <li>
              <Row
                href={href('ask', nextQ.id)}
                lead={<Tick on={isPracticed(s, nextQ.id)} />}
                quote
                title={`“${nextQ.ask}”`}
                meta={<span class="path-row__note">{askerOf(nextQ.who).one} asks</span>}
              />
            </li>
          </ul>
        </Section>
      ) : null}
    </Page>
  );
}
