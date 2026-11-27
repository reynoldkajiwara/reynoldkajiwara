/**
 * Ask Claude: a short conversation grounded on one concept, and useAiAction for one-shot calls.
 *
 * Nothing is sent until the person presses a button. Each call has its own AbortController, so Stop
 * and leaving the page both end it. Everything Claude returns is rendered as text nodes, never as markup.
 */
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import '../styles/ui-assist.css';
import { askAbout, isAiError } from '../lib/ai';
import { content } from '../lib/content';
import type { AiError, ChatTurn } from '../lib/contract';
import { can } from '../lib/platform';
import type { Concept } from '../lib/types';
import { Button, Chip } from './controls';
import { AiNote } from './FeedbackCard';
import { Icon } from './Icon';

const FALLBACK: AiError = { kind: 'failed', message: 'That did not work this time. You can try again.' };

function asAiError(e: unknown): AiError & { partial?: string } {
  if (isAiError(e)) return e as AiError & { partial?: string };
  return FALLBACK;
}

// ───────────────────────── useAiAction ─────────────────────────

export type AiActionStatus = 'idle' | 'thinking' | 'done' | 'error';

export interface AiAction<A extends unknown[], T> {
  /** Start the call. Call it from a click. A call already running is stopped first. Resolves with the data, or undefined if it failed or was stopped. */
  run(...args: A): Promise<T | undefined>;
  /** Stop the call in progress. The status goes back to 'idle'. */
  stop(): void;
  /** Forget the last result or error. */
  reset(): void;
  status: AiActionStatus;
  data: T | null;
  error: AiError | null;
}

/**
 * One-shot Claude calls for screens (teach-back feedback, desk feedback, a fresh question, concept
 * suggestions). Give it a function that takes an AbortSignal first:
 *
 *   const fb = useAiAction((signal, text: string) => reviewTeachBack(concept, text, { signal }));
 *   <Button icon="sparkle" onClick={() => fb.run(text)}>Get feedback</Button>
 *   {fb.status === 'thinking' ? <Button onClick={fb.stop}>Stop</Button> : null}
 *   {fb.data ? <FeedbackCard feedback={fb.data} /> : null}
 *   {fb.error ? <p>{fb.error.message}</p> : null}
 *
 * The call is aborted when the component unmounts. It never retries by itself.
 */
export function useAiAction<A extends unknown[], T>(fn: (signal: AbortSignal, ...args: A) => Promise<T>): AiAction<A, T> {
  const [status, setStatus] = useState<AiActionStatus>('idle');
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<AiError | null>(null);
  const ctl = useRef<AbortController | null>(null);
  const latest = useRef(fn);
  latest.current = fn;

  useEffect(
    () => () => {
      ctl.current?.abort();
      ctl.current = null;
    },
    [],
  );

  const run = async (...args: A): Promise<T | undefined> => {
    ctl.current?.abort();
    const mine = new AbortController();
    ctl.current = mine;
    setStatus('thinking');
    setError(null);
    try {
      const out = await latest.current(mine.signal, ...args);
      if (ctl.current !== mine) return undefined;
      ctl.current = null;
      setData(out);
      setStatus('done');
      return out;
    } catch (e) {
      if (ctl.current !== mine) return undefined;
      ctl.current = null;
      const err = asAiError(e);
      if (err.kind === 'stopped' || mine.signal.aborted) {
        setStatus('idle');
      } else {
        setError({ kind: err.kind, message: err.message });
        setStatus('error');
      }
      return undefined;
    }
  };

  const stop = () => {
    if (!ctl.current) return;
    ctl.current.abort();
    ctl.current = null;
    setStatus('idle');
  };

  const reset = () => {
    stop();
    setData(null);
    setError(null);
    setStatus('idle');
  };

  return { run, stop, reset, status, data, error };
}

// ───────────────────────── AskClaude ─────────────────────────

export interface AskClaudeProps {
  /** The concept the conversation is about. Answers are grounded on its entry. */
  concept: Concept;
}

/** Plain paragraphs from plain text. Blank lines and single line breaks both start a new paragraph. */
function Paragraphs({ text }: { text: string }) {
  const paras = text.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  return (
    <>
      {paras.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </>
  );
}

export function AskClaude({ concept }: AskClaudeProps) {
  const id = useId();
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [draft, setDraft] = useState('');
  /** null = idle. Otherwise the answer so far ('' until the first text arrives). */
  const [streaming, setStreaming] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  const ctl = useRef<AbortController | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(
    () => () => {
      ctl.current?.abort();
      ctl.current = null;
    },
    [],
  );

  // A different concept is a different conversation.
  useEffect(() => {
    ctl.current?.abort();
    ctl.current = null;
    setTurns([]);
    setDraft('');
    setStreaming(null);
    setNote(null);
    setSaid('');
  }, [concept.id]);

  const busy = streaming !== null;
  const allowed = can.value.ai;
  // Hidden when Claude is not available. If it went away mid-conversation, what was said stays readable.
  if (!allowed && turns.length === 0 && !note && !busy) return null;

  const firstRelated = (concept.related ?? []).map((r) => content.value?.conceptById[r]).find(Boolean);
  const openers = [
    'Give me another example',
    firstRelated ? `How is this different from ${firstRelated.title}?` : 'What do people often get wrong about this?',
    'Quiz me on this',
  ];

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || busy || !allowed) return;
    const asked: ChatTurn[] = [...turns, { role: 'user', content: text }];
    const mine = new AbortController();
    ctl.current = mine;
    setTurns(asked);
    setDraft('');
    setNote(null);
    setStreaming('');
    setSaid('Thinking…');
    try {
      const answer = await askAbout(concept, asked, {
        signal: mine.signal,
        onText: (soFar) => {
          if (ctl.current === mine) setStreaming(soFar);
        },
      });
      if (ctl.current !== mine) return;
      setTurns([...asked, { role: 'assistant', content: answer }]);
      setSaid('Claude answered.');
    } catch (e) {
      if (ctl.current !== mine) return;
      const err = asAiError(e);
      const partial = typeof err.partial === 'string' ? err.partial.trim() : '';
      if (partial) {
        // Keep what had arrived; it is still an answer the learner may have been reading.
        setTurns([...asked, { role: 'assistant', content: partial }]);
      } else {
        // Nothing came back: take the question off the page and hand it back to edit or resend.
        setTurns(turns);
        setDraft(text);
      }
      setNote(err.message);
      setSaid(err.message);
    } finally {
      if (ctl.current === mine) {
        ctl.current = null;
        setStreaming(null);
      }
    }
  };

  const stop = () => ctl.current?.abort();

  const startOver = () => {
    ctl.current?.abort();
    ctl.current = null;
    setTurns([]);
    setStreaming(null);
    setNote(null);
    setSaid('');
    box.current?.focus();
  };

  return (
    <section class="ui-ask" aria-labelledby={`${id}-t`}>
      <header class="ui-ask__head">
        <h3 class="ui-ask__title" id={`${id}-t`}>
          <Icon name="sparkle" size={18} />
          <span>Ask Claude</span>
        </h3>
        <p class="ui-ask__lede">About {concept.title}. Nothing is sent until you ask.</p>
      </header>

      {turns.length === 0 && !busy && allowed ? (
        <ul class="ui-ask__openers" aria-label="Ways to start">
          {openers.map((o) => (
            <li key={o}>
              <Chip onClick={() => void send(o)}>{o}</Chip>
            </li>
          ))}
        </ul>
      ) : null}

      {turns.length || busy ? (
        <ol class="ui-ask__log">
          {turns.map((t, i) => (
            <li key={i} class={`ui-ask__turn ui-ask__turn--${t.role}`}>
              <span class="ui-ask__who u-mono">{t.role === 'user' ? 'You' : 'Claude'}</span>
              <div class="ui-ask__text">
                <Paragraphs text={t.content} />
              </div>
            </li>
          ))}
          {busy ? (
            <li class="ui-ask__turn ui-ask__turn--assistant" aria-busy="true">
              <span class="ui-ask__who u-mono">Claude</span>
              <div class="ui-ask__text">{streaming ? <Paragraphs text={streaming} /> : <p class="ui-ask__thinking">Thinking…</p>}</div>
            </li>
          ) : null}
        </ol>
      ) : null}

      {note ? <p class="ui-ask__note">{note}</p> : null}

      {allowed ? (
        <form
          class="ui-ask__form"
          onSubmit={(e) => e.preventDefault()}
        >
          <label class="u-visually-hidden" for={`${id}-q`}>
            Your question about {concept.title}
          </label>
          <textarea
            ref={box}
            id={`${id}-q`}
            class="ui-textarea ui-ask__box"
            rows={2}
            placeholder="Ask about this idea"
            value={draft}
            enterkeyhint="send"
            onInput={(e) => setDraft((e.target as HTMLTextAreaElement).value)}
            onKeyDown={(e) => {
              // Enter sends, Shift+Enter starts a new line. Enter that confirms an IME candidate does neither.
              if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
                e.preventDefault();
                void send(draft);
              }
            }}
          />
          <div class="ui-ask__actions">
            {/* Two separate buttons, never one that changes role: a click on Stop must not turn into a
                submit when the answer is cancelled and the form re-renders inside the same click. */}
            {busy ? (
              <Button key="stop" icon="stop" onClick={stop}>
                Stop
              </Button>
            ) : (
              <Button key="ask" variant="primary" disabled={!draft.trim()} onClick={() => void send(draft)}>
                Ask
              </Button>
            )}
            {turns.length && !busy ? (
              <Button variant="quiet" onClick={startOver}>
                Start over
              </Button>
            ) : null}
          </div>
        </form>
      ) : null}

      {turns.some((t) => t.role === 'assistant') || busy ? <AiNote /> : null}

      <p class="u-visually-hidden" role="status">
        {said}
      </p>
    </section>
  );
}
