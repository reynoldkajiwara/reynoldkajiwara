/**
 * The item player: renders and marks all six practice item types.
 *
 * Flow for auto-marked types (mcq, tf, cloze, match, order):
 *   answer -> (confidence check, when asked for) -> reveal -> Continue -> onDone
 * Flow for recall:
 *   answer in your head or in the box -> Show answer -> self-grade -> onDone
 *
 * All state lives in <Player>, which is keyed by item id, so nothing leaks from one item to the next.
 */
import { Component } from 'preact';
import type { ComponentChildren } from 'preact';
import { useId, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import '../styles/ui-item.css';
import type { Answer, Marked } from '../lib/contract';
import { isoDay } from '../lib/dates';
import { mark, shuffled } from '../lib/grade';
import { isPlayable } from '../lib/sanitize';
import type { ClozeItem, Grade, Item, MatchItem, McqItem, OrderItem, RecallItem, TfItem } from '../lib/types';
import { ConfidenceCheck, shortcutBlocked } from './ConfidenceCheck';
import { Button } from './controls';
import { ExampleBlock, Highlight } from './domain';
import { TextArea } from './fields';
import { Icon } from './Icon';

export interface ItemResult {
  correct: boolean | 'partial';
  /** Present only when the confidence check was asked. */
  sure?: boolean;
  /** Present only for recall items, where the learner grades themselves. */
  grade?: Grade;
  /** Seconds from the item appearing to the answer being given. */
  secs: number;
  /** The item could not be shown and was passed over. Nothing was answered: do not record it. */
  skipped?: true;
}

export interface ItemPlayerProps {
  item: Item;
  /** 'practice' (default) marks the answer. 'pretest' is a first guess: nothing is called wrong and confidence is not asked. */
  mode?: 'practice' | 'pretest';
  /** Ask "How sure are you?" before the reveal (auto-marked types, practice mode only). */
  confidenceChecks?: boolean;
  /** Seed for the order of choices. Default: the item id plus today's date, so a card looks the same all day. */
  seed?: string;
  /** Called once, when the learner continues past the reveal (or grades a recall item). */
  onDone(result: ItemResult): void;
}

type Phase = 'answer' | 'sure' | 'reveal';
type Tone = 'right' | 'partial' | 'wrong' | 'idea';

function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

const KIND: Record<Item['type'], string> = {
  mcq: 'Choose one',
  tf: 'True or false',
  cloze: 'Fill in the blank',
  recall: 'From memory',
  match: 'Match the pairs',
  order: 'Put in order',
};

const LETTERS = 'ABCDEFGH';

/** True when the key was pressed on something that already acts on Enter or Space. */
function onControl(e: KeyboardEvent): boolean {
  return e.target instanceof Element && e.target.closest('button, a[href], summary, input, [role="button"]') !== null;
}

/**
 * A page-level shortcut. The handler returns true when it used the key.
 * Layout effects throughout this file, not passive ones: listeners and focus moves are in place before
 * the next key can arrive, so a fast typist never loses a keystroke between two steps.
 */
function useShortcut(handler: (e: KeyboardEvent) => boolean): void {
  const latest = useRef(handler);
  latest.current = handler;
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (shortcutBlocked(e)) return;
      if (latest.current(e)) e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
}

/** Runs a queued focus move after the next render. */
function useAfterRender(): (fn: () => void) => void {
  const queued = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    const fn = queued.current;
    queued.current = null;
    fn?.();
  });
  return (fn) => {
    queued.current = fn;
  };
}

/** A shuffle of 0..n-1 that is never the authored order (which would give the answer away). */
function shuffledIndexes(n: number, seed: string): number[] {
  const out = shuffled(Array.from({ length: n }, (_, i) => i), seed);
  if (n > 1 && out.every((v, i) => v === i)) out.push(out.shift() as number);
  return out;
}

/** A scenario stem is a situation followed by a question. Returns the two apart when that is clear. */
function splitCase(prompt: string): { situation: string | null; question: string } {
  const m = /^([\s\S]*[.!?]["”’)]?)\s+([A-Z“"][^.!?]*\?)\s*$/.exec(prompt.trim());
  return m ? { situation: m[1], question: m[2] } : { situation: null, question: prompt };
}

function toneOf(marked: Marked, pretest: boolean): Tone {
  if (pretest) return 'idea';
  return marked.correct === true ? 'right' : marked.correct === 'partial' ? 'partial' : 'wrong';
}

const VERDICT: Record<Tone, string> = {
  right: 'Right',
  partial: 'Nearly',
  wrong: 'Not quite',
  idea: 'Here is the idea',
};

/** What a screen reader hears at the reveal. */
function spoken(item: Item, marked: Marked, pretest: boolean): string {
  const head = `${VERDICT[toneOf(marked, pretest)]}.`;
  let rest = '';
  switch (item.type) {
    case 'mcq':
      rest = `The answer is: ${item.choices[item.answer]}.`;
      break;
    case 'tf':
      rest = `The statement is ${item.answer ? 'true' : 'false'}.`;
      break;
    case 'cloze':
      rest = `The answer is ${item.answers[0]}.`;
      break;
    case 'match':
    case 'order': {
      const d = marked.detail ?? [];
      rest = `${d.filter(Boolean).length} of ${d.length} in the right place.`;
      break;
    }
    default:
      break;
  }
  return `${head} ${rest}`.replace(/\.\.$/, '.').trim();
}

// ───────────────────────── Shared pieces ─────────────────────────

/** The mark beside the verdict, drawn like a pen stroke. */
function VerdictMark({ tone }: { tone: Tone }) {
  if (tone === 'idea') return <Icon name="book" size={22} />;
  return (
    <svg class="ui-item__mark" viewBox="0 0 24 24" width="26" height="26" fill="none" aria-hidden="true">
      {tone === 'right' ? <path class="ui-item__stroke" pathLength={1} d="M4.5 13.2l5 5L19.5 6.5" /> : null}
      {tone === 'partial' ? <path class="ui-item__stroke" pathLength={1} d="M3.5 13.5c2.6-4.6 5.8-4.6 8.5-1s5.9 3.6 8.5-1" /> : null}
      {tone === 'wrong' ? (
        <>
          <path class="ui-item__stroke" pathLength={1} d="M6 6l12 12" />
          <path class="ui-item__stroke ui-item__stroke--2" pathLength={1} d="M18 6L6 18" />
        </>
      ) : null}
    </svg>
  );
}

type ChoiceState = 'idle' | 'picked' | 'right' | 'wrong' | 'dim';

function Choice(props: {
  keycap: string;
  text: string;
  state: ChoiceState;
  note?: string;
  noteIcon?: 'check' | 'cross';
  disabled: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      class={cx('ui-choice', props.state !== 'idle' && `is-${props.state}`)}
      disabled={props.disabled}
      aria-keyshortcuts={props.keycap}
      onClick={props.onPick}
    >
      <kbd class="ui-choice__key" aria-hidden="true">
        {props.keycap}
      </kbd>
      <span class="ui-choice__main">
        <span class="ui-choice__text">{props.text}</span>
        {props.note ? (
          <span class="ui-choice__note">
            {props.noteIcon ? <Icon name={props.noteIcon} size={16} /> : null}
            <span>{props.note}</span>
          </span>
        ) : null}
      </span>
    </button>
  );
}

/** How one choice looks in each phase. `mine` = the learner picked it, `key` = it is the right answer. */
function choiceLook(phase: Phase, pretest: boolean, mine: boolean, key: boolean): Pick<Parameters<typeof Choice>[0], 'state' | 'note' | 'noteIcon'> {
  if (phase === 'answer') return { state: 'idle' };
  if (phase === 'sure') return mine ? { state: 'picked', note: 'Your answer' } : { state: 'idle' };
  if (key) {
    const note = pretest ? (mine ? 'The answer, and your guess' : 'The answer') : mine ? 'Your answer' : 'Right answer';
    return { state: 'right', note, noteIcon: 'check' };
  }
  if (mine) return pretest ? { state: 'picked', note: 'Your guess' } : { state: 'wrong', note: 'Your answer', noteIcon: 'cross' };
  return { state: 'dim' };
}

interface BodyProps<T extends Item> {
  item: T;
  seed: string;
  phase: Phase;
  pretest: boolean;
  answer: Answer | null;
  marked: Marked | null;
  commit(answer: Answer, opts?: { gaveUp?: boolean }): void;
  announce(text: string): void;
}

// ───────────────────────── Multiple choice ─────────────────────────

function McqBody({ item, seed, phase, pretest, answer, commit }: BodyProps<McqItem>) {
  const id = useId();
  // The same seed and length give the same permutation as shuffled(item.choices, seed).
  const order = useMemo(() => shuffled(item.choices.map((_, i) => i), seed), [item, seed]);
  const picked = answer?.type === 'mcq' ? answer.choice : -1;
  const open = phase === 'answer';

  useShortcut((e) => {
    if (!open || !/^[1-9]$/.test(e.key)) return false;
    const choice = order[Number(e.key) - 1];
    if (choice === undefined) return false;
    commit({ type: 'mcq', choice });
    return true;
  });

  const parts = item.scenario ? splitCase(item.prompt) : { situation: null, question: item.prompt };
  return (
    <>
      {parts.situation ? <ExampleBlock label="The case">{parts.situation}</ExampleBlock> : null}
      <h2 class="ui-item__prompt" id={id} tabIndex={-1} data-autofocus>
        {parts.question}
      </h2>
      <ol class="ui-item__choices" aria-labelledby={id}>
        {order.map((choice, n) => (
          <li key={choice}>
            <Choice
              keycap={String(n + 1)}
              text={item.choices[choice]}
              disabled={!open}
              onPick={() => commit({ type: 'mcq', choice })}
              {...choiceLook(phase, pretest, picked === choice, choice === item.answer)}
            />
          </li>
        ))}
      </ol>
    </>
  );
}

// ───────────────────────── True or false ─────────────────────────

function TfBody({ item, phase, pretest, answer, commit }: BodyProps<TfItem>) {
  const id = useId();
  const picked = answer?.type === 'tf' ? answer.value : null;
  const open = phase === 'answer';

  useShortcut((e) => {
    const k = e.key.toLowerCase();
    if (!open || (k !== 't' && k !== 'f')) return false;
    commit({ type: 'tf', value: k === 't' });
    return true;
  });

  return (
    <>
      <h2 class="ui-item__prompt" id={id} tabIndex={-1} data-autofocus>
        {item.prompt}
      </h2>
      <ul class="ui-item__choices ui-item__choices--pair" aria-labelledby={id}>
        {[true, false].map((value) => (
          <li key={String(value)}>
            <Choice
              keycap={value ? 'T' : 'F'}
              text={value ? 'True' : 'False'}
              disabled={!open}
              onPick={() => commit({ type: 'tf', value })}
              {...choiceLook(phase, pretest, picked === value, value === item.answer)}
            />
          </li>
        ))}
      </ul>
    </>
  );
}

// ───────────────────────── Cloze ─────────────────────────

function ClozeBody({ item, phase, pretest, answer, marked, commit }: BodyProps<ClozeItem>) {
  const [text, setText] = useState('');
  const open = phase === 'answer';
  const at = item.prompt.indexOf('___');
  const before = at < 0 ? `${item.prompt} ` : item.prompt.slice(0, at);
  const after = at < 0 ? '' : item.prompt.slice(at + 3);
  const given = answer?.type === 'cloze' ? answer.text.trim() : '';
  const right = marked?.correct === true;
  const submit = () => {
    if (text.trim()) commit({ type: 'cloze', text });
  };

  return (
    <>
      <p class="ui-item__prompt ui-item__prompt--cloze">
        {before}
        {phase === 'reveal' ? (
          <span class="ui-item__fill">{item.answers[0]}</span>
        ) : (
          <input
            class="ui-item__blank"
            type="text"
            aria-label="The missing word or phrase"
            value={text}
            size={Math.max(9, Math.min(28, text.length + 2))}
            disabled={!open}
            autocomplete="off"
            autocapitalize="off"
            autocorrect="off"
            spellcheck={false}
            enterkeyhint="done"
            data-autofocus
            onInput={(e) => setText((e.target as HTMLInputElement).value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
          />
        )}
        {after}
      </p>
      {open ? (
        <div class="ui-item__actions ui-item__actions--row">
          <Button variant="primary" disabled={!text.trim()} onClick={submit}>
            Check
          </Button>
          <Button variant="quiet" onClick={() => commit({ type: 'cloze', text: '' }, { gaveUp: true })}>
            Show the answer
          </Button>
        </div>
      ) : null}
      {phase === 'reveal' && given && !right ? (
        <p class={cx('ui-item__yours', !pretest && 'is-wrong')}>
          {pretest ? null : <Icon name="cross" size={16} />}
          <span>
            {pretest ? 'Your guess' : 'You wrote'}: <span class="ui-item__yours-text">{given}</span>
          </span>
        </p>
      ) : null}
      {phase === 'reveal' && given && right && !pretest ? (
        <p class="ui-item__yours is-right">
          <Icon name="check" size={16} />
          <span>
            You wrote: <span class="ui-item__yours-text">{given}</span>
          </span>
        </p>
      ) : null}
    </>
  );
}

// ───────────────────────── Match ─────────────────────────

function MatchBody({ item, seed, phase, pretest, marked, commit }: BodyProps<MatchItem>) {
  const id = useId();
  const board = useRef<HTMLDivElement>(null);
  const after = useAfterRender();
  const rights = useMemo(() => shuffledIndexes(item.pairs.length, `${seed}:r`), [item, seed]);
  /** Left index -> the right entry (by its authored index) paired with it. */
  const [pairs, setPairs] = useState<Record<number, number>>({});
  const [pick, setPick] = useState<{ side: 'l' | 'r'; i: number } | null>(null);
  const open = phase === 'answer';
  const n = item.pairs.length;
  const leftOf = (right: number): number | undefined => {
    for (let l = 0; l < n; l++) if (pairs[l] === right) return l;
    return undefined;
  };
  const all = Object.keys(pairs).length === n;

  const focus = (selector: string) => board.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });

  const tap = (side: 'l' | 'r', i: number) => {
    if (!open) return;
    // Picking half of a pair again undoes the pair.
    const pairedLeft = side === 'l' ? (pairs[i] !== undefined ? i : undefined) : leftOf(i);
    if (pairedLeft !== undefined) {
      const next = { ...pairs };
      delete next[pairedLeft];
      setPairs(next);
      setPick(null);
      return;
    }
    if (!pick || pick.side === side) {
      const on = !(pick && pick.i === i);
      setPick(on ? { side, i } : null);
      // Move on to the other column, so a keyboard user does not have to tab across the rest of this one.
      if (on && !pick) {
        after(() => {
          const others = side === 'l' ? rights.filter((r) => leftOf(r) === undefined).map((r) => `[data-right="${r}"]`) : item.pairs.map((_, l) => l).filter((l) => pairs[l] === undefined).map((l) => `[data-left="${l}"]`);
          if (others[0]) focus(others[0]);
        });
      }
      return;
    }
    const l = side === 'l' ? i : pick.i;
    const r = side === 'r' ? i : pick.i;
    const next = { ...pairs, [l]: r };
    setPairs(next);
    setPick(null);
    after(() => {
      const free = item.pairs.map((_, k) => k).find((k) => next[k] === undefined);
      focus(free === undefined ? '.ui-item__actions button' : `[data-left="${free}"]`);
    });
  };

  const check = () => {
    if (!all) return;
    commit({ type: 'match', pairs: item.pairs.map(([left], l) => [left, item.pairs[pairs[l]][1]] as [string, string]) });
  };

  return (
    <div class="ui-item__stack" ref={board}>
      <h2 class="ui-item__prompt" id={id} tabIndex={-1} data-autofocus>
        {item.prompt}
      </h2>
      {phase === 'reveal' ? (
        <ol class="ui-item__result" aria-label="The right pairs">
          {item.pairs.map(([left, right], l) => {
            const ok = marked?.detail?.[l] === true;
            const chose = item.pairs[pairs[l]]?.[1];
            return (
              <li key={left} class={cx('ui-result', ok ? 'is-right' : !pretest && 'is-wrong')}>
                <span class="ui-result__lead">{left}</span>
                <span class="ui-result__main">
                  <span class="ui-result__text">{right}</span>
                  <span class="ui-result__note">
                    {ok ? <Icon name="check" size={16} /> : pretest ? null : <Icon name="cross" size={16} />}
                    <span>{ok ? (pretest ? 'Your guess, and right' : 'Right') : `${pretest ? 'Your guess' : 'You chose'}: ${chose ?? 'nothing'}`}</span>
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        <>
          <div class="ui-match" role="group" aria-labelledby={id}>
            <ul class="ui-match__col" aria-label="First column">
              {item.pairs.map(([left], l) => {
                const paired = pairs[l] !== undefined;
                const picked = pick?.side === 'l' && pick.i === l;
                return (
                  <li key={left}>
                    <button
                      type="button"
                      class={cx('ui-match__btn', picked && 'is-picked', paired && 'is-paired')}
                      aria-pressed={picked}
                      data-left={l}
                      disabled={!open}
                      onClick={() => tap('l', l)}
                    >
                      <span class="ui-match__tag" aria-hidden="true">
                        {LETTERS[l]}
                      </span>
                      <span class="ui-match__text">{left}</span>
                      {paired ? <span class="u-visually-hidden">, paired with {item.pairs[pairs[l]][1]}. Press to undo.</span> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
            <ul class="ui-match__col" aria-label="Second column">
              {rights.map((r) => {
                const l = leftOf(r);
                const picked = pick?.side === 'r' && pick.i === r;
                return (
                  <li key={r}>
                    <button
                      type="button"
                      class={cx('ui-match__btn', picked && 'is-picked', l !== undefined && 'is-paired')}
                      aria-pressed={picked}
                      data-right={r}
                      disabled={!open}
                      onClick={() => tap('r', r)}
                    >
                      <span class={cx('ui-match__tag', l === undefined && 'is-empty')} aria-hidden="true">
                        {l === undefined ? '' : LETTERS[l]}
                      </span>
                      <span class="ui-match__text">{item.pairs[r][1]}</span>
                      {l !== undefined ? <span class="u-visually-hidden">, paired with {item.pairs[l][0]}. Press to undo.</span> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          {open ? (
            <>
              <p class="ui-item__hint">Pick an entry on the left, then its match on the right. Pick a paired entry to undo it.</p>
              <div class="ui-item__actions">
                <Button variant="primary" disabled={!all} onClick={check}>
                  Check
                </Button>
              </div>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}

// ───────────────────────── Order ─────────────────────────

function OrderBody({ item, seed, phase, pretest, marked, commit, announce }: BodyProps<OrderItem>) {
  const id = useId();
  const list = useRef<HTMLOListElement>(null);
  const after = useAfterRender();
  /** Authored indexes, in the order the learner has them. */
  const [seq, setSeq] = useState<number[]>(() => shuffledIndexes(item.sequence.length, seed));
  const open = phase === 'answer';

  const move = (pos: number, by: -1 | 1) => {
    const to = pos + by;
    if (!open || to < 0 || to >= seq.length) return;
    const next = seq.slice();
    [next[pos], next[to]] = [next[to], next[pos]];
    setSeq(next);
    announce(`Moved to position ${to + 1} of ${seq.length}.`);
    const row = seq[pos];
    after(() => {
      // Keep focus on the entry that moved; at either end the button it used is switched off, so use the other.
      const dirs = by < 0 ? ['up', 'down'] : ['down', 'up'];
      for (const dir of dirs) {
        const btn = list.current?.querySelector<HTMLButtonElement>(`[data-row="${row}"] [data-dir="${dir}"]`);
        if (btn && !btn.disabled) {
          btn.focus({ preventScroll: true });
          return;
        }
      }
    });
  };

  const arrows = (pos: number) => (e: KeyboardEvent) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    move(pos, e.key === 'ArrowUp' ? -1 : 1);
  };

  return (
    <>
      <h2 class="ui-item__prompt" id={id} tabIndex={-1} data-autofocus>
        {item.prompt}
      </h2>
      {phase === 'reveal' ? (
        <ol class="ui-item__result" aria-label="The right order">
          {item.sequence.map((text, pos) => {
            const ok = marked?.detail?.[pos] === true;
            const had = seq.indexOf(pos) + 1;
            return (
              <li key={text} class={cx('ui-result', 'ui-result--num', ok ? 'is-right' : !pretest && 'is-wrong')}>
                <span class="ui-result__lead u-mono">{pos + 1}</span>
                <span class="ui-result__main">
                  <span class="ui-result__text">{text}</span>
                  <span class="ui-result__note">
                    {ok ? <Icon name="check" size={16} /> : pretest ? null : <Icon name="cross" size={16} />}
                    <span>{ok ? (pretest ? 'Where you put it' : 'Right') : `You had this at ${had}`}</span>
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        <>
          <ol class="ui-order" ref={list} aria-labelledby={id}>
            {seq.map((row, pos) => (
              <li key={row} class="ui-order__row" data-row={row}>
                <span class="ui-order__n u-mono" aria-hidden="true">
                  {pos + 1}
                </span>
                <span class="ui-order__text">{item.sequence[row]}</span>
                <span class="ui-order__moves">
                  <button
                    type="button"
                    class="ui-order__move ui-order__move--up"
                    data-dir="up"
                    aria-label={`Move up: ${item.sequence[row]}`}
                    disabled={!open || pos === 0}
                    onClick={() => move(pos, -1)}
                    onKeyDown={arrows(pos)}
                  >
                    <Icon name="chevron-down" size={20} />
                  </button>
                  <button
                    type="button"
                    class="ui-order__move"
                    data-dir="down"
                    aria-label={`Move down: ${item.sequence[row]}`}
                    disabled={!open || pos === seq.length - 1}
                    onClick={() => move(pos, 1)}
                    onKeyDown={arrows(pos)}
                  >
                    <Icon name="chevron-down" size={20} />
                  </button>
                </span>
              </li>
            ))}
          </ol>
          {open ? (
            <>
              <p class="ui-item__hint">Use the buttons to move an entry up or down. The arrow keys work on them too.</p>
              <div class="ui-item__actions">
                <Button variant="primary" onClick={() => commit({ type: 'order', sequence: seq.map((i) => item.sequence[i]) })}>
                  Check
                </Button>
              </div>
            </>
          ) : null}
        </>
      )}
    </>
  );
}

// ───────────────────────── Recall ─────────────────────────

const GRADES: { grade: Grade; label: string }[] = [
  { grade: 'again', label: 'Missed it' },
  { grade: 'hard', label: 'Partly' },
  { grade: 'good', label: 'Got it' },
  { grade: 'easy', label: 'Easy' },
];

function RecallBody(props: {
  item: RecallItem;
  phase: Phase;
  pretest: boolean;
  onShow(): void;
  onGrade(grade: Grade): void;
  onContinue(): void;
}) {
  const { item, phase, pretest } = props;
  const id = useId();
  const [text, setText] = useState('');
  const open = phase === 'answer';

  useShortcut((e) => {
    if (open) {
      if ((e.key === ' ' || e.key === 'Enter') && !onControl(e)) {
        props.onShow();
        return true;
      }
      return false;
    }
    if (pretest) {
      if (e.key === 'Enter' && !onControl(e)) {
        props.onContinue();
        return true;
      }
      return false;
    }
    const g = /^[1-4]$/.test(e.key) ? GRADES[Number(e.key) - 1] : undefined;
    if (!g) return false;
    props.onGrade(g.grade);
    return true;
  });

  return (
    <>
      <h2 class="ui-item__prompt" id={id} tabIndex={-1} data-autofocus>
        {item.prompt}
      </h2>
      {open ? (
        <>
          <TextArea
            label="Your answer"
            aside="optional"
            hint="Say it in your head or type it here. Either works."
            rows={3}
            value={text}
            onInput={setText}
          />
          <div class="ui-item__actions">
            <Button variant="primary" onClick={props.onShow}>
              Show answer
            </Button>
          </div>
        </>
      ) : (
        <>
          {text.trim() ? (
            <div class="ui-item__wrote">
              <p class="ui-item__label u-mono">{pretest ? 'Your guess' : 'You wrote'}</p>
              <p class="ui-item__wrote-text">{text.trim()}</p>
            </div>
          ) : null}
          <section class="ui-item__reveal ui-item__reveal--idea" aria-labelledby={`${id}-m`} tabIndex={-1} data-reveal-focus>
            <h3 class="ui-item__verdict" id={`${id}-m`}>
              <Icon name="book" size={22} />
              <span>{pretest ? 'Here is the idea' : 'Model answer'}</span>
            </h3>
            <p class="ui-item__why ui-item__why--answer">{item.answer}</p>
            {pretest ? (
              <div class="ui-item__points">
                <p class="ui-item__label u-mono">A good answer includes</p>
                <ul class="ui-item__point-list">
                  {item.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <fieldset class="ui-item__points">
                <legend class="ui-item__label u-mono">Tick what your answer had</legend>
                {item.points.map((p) => (
                  <label key={p} class="ui-item__tick">
                    <input type="checkbox" />
                    <span>{p}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {pretest ? (
              <div class="ui-item__actions">
                <Button variant="primary" size="lg" onClick={props.onContinue}>
                  Continue
                </Button>
              </div>
            ) : (
              <div class="ui-grade" role="group" aria-labelledby={`${id}-g`}>
                <p class="ui-grade__q" id={`${id}-g`}>
                  How did it go?
                </p>
                <div class="ui-grade__opts">
                  {GRADES.map((g, n) => (
                    <button key={g.grade} type="button" class="ui-grade__btn" aria-keyshortcuts={String(n + 1)} onClick={() => props.onGrade(g.grade)}>
                      <kbd aria-hidden="true">{n + 1}</kbd>
                      <span>{g.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}

// ───────────────────────── The reveal ─────────────────────────

function Reveal(props: { tone: Tone; why?: string; sureAndWrong: boolean; onContinue(): void }) {
  const id = useId();
  return (
    <section class={`ui-item__reveal ui-item__reveal--${props.tone}`} aria-labelledby={id}>
      <h3 class="ui-item__verdict" id={id}>
        <VerdictMark tone={props.tone} />
        <span>{VERDICT[props.tone]}</span>
      </h3>
      {props.sureAndWrong ? (
        <p class="ui-item__second-look">
          <Highlight>You were sure about this one. Worth a second look.</Highlight>
        </p>
      ) : null}
      {props.why ? <p class="ui-item__why">{props.why}</p> : null}
      <div class="ui-item__actions">
        <Button variant="primary" size="lg" onClick={props.onContinue}>
          Continue
        </Button>
      </div>
    </section>
  );
}

// ───────────────────────── Player ─────────────────────────

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function Player({ item, mode = 'practice', confidenceChecks = false, seed, onDone, announce }: ItemPlayerProps & { announce(text: string): void }) {
  const pretest = mode === 'pretest';
  const theSeed = seed ?? item.id + isoDay();
  const root = useRef<HTMLDivElement>(null);
  const started = useRef(now());
  const secs = useRef(0);
  const finished = useRef(false);
  const [phase, setPhase] = useState<Phase>('answer');
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [marked, setMarked] = useState<Marked | null>(null);
  const [sure, setSure] = useState<boolean | undefined>(undefined);
  const askSure = confidenceChecks && !pretest;

  const stopClock = () => {
    secs.current = Math.max(1, Math.round((now() - started.current) / 1000));
  };

  // A new item: when focus was on something that has just gone (the last Continue button), put it on
  // the question. When focus is somewhere real, such as the page heading after navigation, leave it.
  useLayoutEffect(() => {
    announce('');
    const at = document.activeElement;
    if (at && at !== document.body && at !== document.documentElement) return;
    root.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    if (phase !== 'reveal') return;
    if (marked) announce(spoken(item, marked, pretest));
    const el = root.current;
    const target = el?.querySelector<HTMLElement>('[data-reveal-focus]') ?? el?.querySelector<HTMLElement>('.ui-item__reveal .ui-item__actions button');
    target?.focus({ preventScroll: true });
    el?.querySelector('.ui-item__reveal')?.scrollIntoView({ block: 'nearest' });
  }, [phase]);

  const commit = (a: Answer, opts?: { gaveUp?: boolean }) => {
    if (phase !== 'answer') return;
    stopClock();
    setAnswer(a);
    setMarked(mark(item, a));
    if (askSure && !opts?.gaveUp) {
      setPhase('sure');
      return;
    }
    // Asking "how sure" after "show me the answer" would be silly: that was a plain "not sure".
    if (askSure) setSure(false);
    setPhase('reveal');
  };

  const finish = (result: ItemResult) => {
    if (finished.current) return;
    finished.current = true;
    onDone(result);
  };

  const proceed = () => {
    if (phase !== 'reveal' || !marked) return;
    finish(sure === undefined ? { correct: marked.correct, secs: secs.current } : { correct: marked.correct, sure, secs: secs.current });
  };

  useShortcut((e) => {
    if (item.type === 'recall' || phase !== 'reveal' || e.key !== 'Enter' || onControl(e)) return false;
    proceed();
    return true;
  });

  const body = { seed: theSeed, phase, pretest, answer, marked, commit, announce };
  let content: ComponentChildren;
  switch (item.type) {
    case 'mcq':
      content = <McqBody item={item} {...body} />;
      break;
    case 'tf':
      content = <TfBody item={item} {...body} />;
      break;
    case 'cloze':
      content = <ClozeBody item={item} {...body} />;
      break;
    case 'match':
      content = <MatchBody item={item} {...body} />;
      break;
    case 'order':
      content = <OrderBody item={item} {...body} />;
      break;
    case 'recall':
      content = (
        <RecallBody
          item={item}
          phase={phase}
          pretest={pretest}
          onShow={() => {
            if (phase !== 'answer') return;
            stopClock();
            setPhase('reveal');
            announce(pretest ? 'Here is the idea.' : 'Model answer shown.');
          }}
          onGrade={(grade) => finish({ correct: mark(item, { type: 'recall', self: grade }).correct, grade, secs: secs.current })}
          // A first guess at a recall item is never marked: the result only says that it was seen.
          onContinue={() => finish({ correct: false, secs: secs.current })}
        />
      );
      break;
    default:
      content = null;
  }

  return (
    <div class="ui-item__body" ref={root} data-phase={phase}>
      <p class="ui-item__kind u-mono">{KIND[item.type]}</p>
      {content}
      {phase === 'sure' ? (
        <ConfidenceCheck
          onAnswer={(s) => {
            setSure(s);
            setPhase('reveal');
          }}
        />
      ) : null}
      {phase === 'reveal' && item.type !== 'recall' && marked ? (
        <Reveal
          tone={toneOf(marked, pretest)}
          why={'why' in item ? item.why : undefined}
          sureAndWrong={sure === true && marked.correct === false}
          onContinue={proceed}
        />
      ) : null}
    </div>
  );
}

// ───────────────────────── An item that cannot be shown ─────────────────────────

/** In place of an item that is malformed or failed to render: one line and a way on. Reports a skip, never a wrong answer. */
function Unplayable({ onDone }: { onDone: ItemPlayerProps['onDone'] }) {
  const done = useRef(false);
  const go = () => {
    if (done.current) return;
    done.current = true;
    onDone({ correct: false, skipped: true, secs: 0 });
  };
  return (
    <div class="ui-item__body" data-phase="answer" data-unplayable="">
      <p class="ui-item__prompt">This question could not be shown.</p>
      <div class="ui-item__actions">
        <Button variant="primary" iconAfter="forward" onClick={go} data-autofocus="">
          Continue
        </Button>
      </div>
    </div>
  );
}

/** Belt and braces: an item that passes the shape check but still throws while rendering is passed over, not fatal. */
class ItemGuard extends Component<{ onDone: ItemPlayerProps['onDone']; children: ComponentChildren }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown): void {
    console.error('A practice item could not be shown', error);
  }

  render() {
    return this.state.failed ? <Unplayable onDone={this.props.onDone} /> : this.props.children;
  }
}

/**
 * Renders one practice item, marks it, and reports the result.
 * Keys: 1 to 4 pick a choice or a self-grade, T and F answer true or false, S and N answer the
 * confidence check, Space shows a recall answer, Enter continues.
 */
export function ItemPlayer(props: ItemPlayerProps) {
  const [said, setSaid] = useState('');
  const playable = isPlayable(props.item);
  const id = playable ? props.item.id : '';
  return (
    <div class="ui-item" data-type={playable ? props.item.type : undefined}>
      {playable ? (
        <ItemGuard key={`${id}:${props.mode ?? 'practice'}`} onDone={props.onDone}>
          <Player {...props} announce={setSaid} />
        </ItemGuard>
      ) : (
        <Unplayable onDone={props.onDone} />
      )}
      <p class="u-visually-hidden" role="status" aria-live="polite">
        {said}
      </p>
    </div>
  );
}
