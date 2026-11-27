/**
 * The teach-back interaction: write (or say) the idea in your own words, then compare with what a
 * complete answer contains. Used by the Teach-back screen and, inline, by the last step of a lesson.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useMemo, useRef, useState } from 'preact/hooks';
import { reviewTeachBack } from '../../lib/ai';
import type { ContentIndex } from '../../lib/contract';
import { can } from '../../lib/platform';
import { href } from '../../lib/router';
import { setTeachBack, state } from '../../lib/store';
import type { Concept } from '../../lib/types';
import {
  Button, Cluster, DictateButton, FeedbackCard, ListenButton, SayIt, TextArea, toast, useAiAction,
} from '../../ui';

/** What a complete answer contains: the gist, then the points of the concept's recall question. */
export function completeAnswer(ix: ContentIndex, concept: Concept): { text: string; gist: boolean }[] {
  const recall = (ix.itemsByConcept[concept.id] ?? []).find((i) => i.type === 'recall');
  const points = recall && recall.type === 'recall' ? recall.points : [];
  const seen = new Set<string>([concept.gist]);
  const out = [{ text: concept.gist, gist: true }];
  for (const p of points) {
    if (seen.has(p)) continue;
    seen.add(p);
    out.push({ text: p, gist: false });
  }
  return out;
}

export interface TeachPanelProps {
  ix: ContentIndex;
  concept: Concept;
  /** Show the prompt line above the field (the lesson does; the screen puts it in its header). */
  prompt?: boolean;
  /** Heading level for "Compare", so it sits under the right parent. */
  level: 2 | 3;
  /** The action that ends this piece of work once the learner has compared. The text is saved first. */
  finish: { label: string; onClick: () => void };
  /** Quiet actions set after the main ones, e.g. the lesson's "Skip for now" and "Back". */
  extra?: ComponentChildren;
  /** Offer an explicit save button (the screen does; the lesson saves on finishing). */
  saveButton?: boolean;
}

export function TeachPanel({ ix, concept, prompt, level, finish, extra, saveButton }: TeachPanelProps) {
  const id = useId();
  const saved = state.value.concepts[concept.id]?.teachBack ?? '';
  const [text, setText] = useState(saved);
  const [hearing, setHearing] = useState('');
  const [compared, setCompared] = useState(false);
  const points = useMemo(() => completeAnswer(ix, concept), [ix, concept]);
  const [ticked, setTicked] = useState<boolean[]>(() => points.map(() => false));
  const compareHead = useRef<HTMLHeadingElement>(null);
  const latest = useRef(text);
  latest.current = text;

  const fb = useAiAction((signal, mine: string) => reviewTeachBack(concept, mine, { signal }));

  // Saving is the default on leaving. An empty field never wipes an earlier teach-back by accident:
  // only the save button can clear it.
  useEffect(() => {
    const keep = () => {
      const mine = latest.current.trim();
      if (mine) setTeachBack(concept.id, mine);
    };
    window.addEventListener('pagehide', keep);
    return () => {
      window.removeEventListener('pagehide', keep);
      keep();
    };
  }, [concept.id]);

  useEffect(() => {
    if (compared) compareHead.current?.focus();
  }, [compared]);

  const mine = text.trim();
  const dirty = mine !== saved.trim();
  const ai = can.value.ai;
  const count = ticked.filter(Boolean).length;
  const H = level === 2 ? 'h2' : 'h3';

  const save = () => {
    setTeachBack(concept.id, mine);
    toast(mine ? 'Teach-back saved' : 'Teach-back cleared', { kind: 'done' });
  };

  const done = () => {
    if (mine) setTeachBack(concept.id, mine);
    finish.onClick();
  };

  const feedback = ai ? (
    fb.status === 'thinking' ? (
      <Cluster>
        <span class="learn-thinking" role="status">Thinking…</span>
        <Button icon="stop" onClick={fb.stop}>Stop</Button>
      </Cluster>
    ) : (
      <Button icon="sparkle" disabled={!mine} onClick={() => void fb.run(mine)}>
        Get feedback
      </Button>
    )
  ) : null;

  return (
    <div class="learn-teach">
      {prompt ? (
        <p class="learn-teach__prompt">Explain {concept.title} to a student who has never heard of it.</p>
      ) : null}

      <div class="learn-teach__field">
        <TextArea
          label="In your own words"
          hint="Two or three sentences, the way you would say it across a desk. The entry stays closed while you write."
          rows={5}
          count
          value={text}
          onInput={setText}
          aside={
            <DictateButton
              onPartial={setHearing}
              onText={(t) => {
                setHearing('');
                setText((was) => (was.trim() ? `${was.trimEnd()} ${t}` : t));
              }}
            />
          }
        />
        {hearing ? <p class="learn-teach__hearing">{hearing}</p> : null}
      </div>

      <Cluster gap={3}>
        {compared ? (
          <Button variant="primary" size="lg" onClick={done}>{finish.label}</Button>
        ) : (
          <Button variant="primary" size="lg" onClick={() => setCompared(true)}>Compare</Button>
        )}
        {feedback}
        {saveButton ? <Button disabled={!dirty} onClick={save}>Save teach-back</Button> : null}
        {extra}
      </Cluster>

      {fb.error ? <p class="learn-teach__error" role="status">{fb.error.message}</p> : null}
      {fb.data ? <FeedbackCard feedback={fb.data} /> : null}

      {compared ? (
        <section class="learn-compare" aria-labelledby={`${id}-cmp`}>
          <H class="learn-compare__title" id={`${id}-cmp`} tabIndex={-1} ref={compareHead}>
            Compare
          </H>
          <fieldset class="learn-checks">
            <legend class="learn-checks__legend">
              <span class="learn-label u-mono">A complete answer contains</span>
              <span class="learn-label u-mono" aria-live="polite">{count} of {points.length} ticked</span>
            </legend>
            {points.map((p, i) => (
              <label key={p.text} class="learn-check">
                <input
                  type="checkbox"
                  checked={ticked[i] ?? false}
                  onChange={(e) => {
                    const on = (e.currentTarget as HTMLInputElement).checked;
                    setTicked((was) => points.map((_, n) => (n === i ? on : was[n] ?? false)));
                  }}
                />
                <span class="learn-check__text">
                  {p.gist ? <span class="learn-check__kind u-mono">The gist</span> : null}
                  {p.text}
                </span>
              </label>
            ))}
          </fieldset>
          <p class="learn-compare__note">Tick what your own words covered. The ticks are only for you and are not kept.</p>
          <SayIt text={concept.sayIt} label="One way to say it" action={<ListenButton text={concept.sayIt} />} />
          <p class="learn-compare__more">
            <a href={href('c', concept.id)}>Read the full entry</a>
          </p>
        </section>
      ) : null}
    </div>
  );
}
