import { useEffect, useRef, useState } from 'preact/hooks';
import '../styles/ui-assist.css';
import { can, dictate } from '../lib/platform';
import { Button } from './controls';

export interface DictateButtonProps {
  /** Called with each finished phrase. Append it to the field's text. */
  onText(text: string): void;
  /** Called with the words heard so far in the current phrase, for a live preview. */
  onPartial?(text: string): void;
}

/**
 * Speak instead of typing, when the host can take dictation. Renders nothing otherwise.
 * The first press starts listening, the second stops it.
 */
export function DictateButton({ onText, onPartial }: DictateButtonProps) {
  const [listening, setListening] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  const handlers = useRef({ onText, onPartial });
  handlers.current = { onText, onPartial };

  useEffect(
    () => () => {
      stop.current?.();
      stop.current = null;
    },
    [],
  );

  if (!can.value.dictate && !listening) return null;

  const toggle = () => {
    if (listening) {
      stop.current?.();
      stop.current = null;
      setListening(false);
      return;
    }
    // Started straight from the click, with nothing awaited first: the host requires it.
    let over = false;
    const end = dictate({
      partial: (t) => handlers.current.onPartial?.(t),
      final: (t) => {
        if (t.trim()) handlers.current.onText(t);
      },
      end: () => {
        over = true;
        stop.current = null;
        setListening(false);
      },
    });
    if (!end || over) return;
    stop.current = end;
    setListening(true);
  };

  return (
    <span class="ui-dictate">
      <Button
        variant={listening ? 'secondary' : 'quiet'}
        size="sm"
        icon={listening ? 'stop' : 'mic'}
        class={listening ? 'ui-dictate__btn is-on' : 'ui-dictate__btn'}
        onClick={toggle}
      >
        {listening ? 'Stop' : 'Dictate'}
      </Button>
      <span class="u-visually-hidden" role="status">
        {listening ? 'Listening. Press Stop when you are done.' : ''}
      </span>
      {listening ? (
        <span class="ui-dictate__state u-mono" aria-hidden="true">
          listening
        </span>
      ) : null}
    </span>
  );
}
