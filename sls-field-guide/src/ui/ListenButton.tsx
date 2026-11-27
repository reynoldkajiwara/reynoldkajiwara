import { useEffect, useRef, useState } from 'preact/hooks';
import '../styles/ui-assist.css';
import { can, speak, speaking, stopSpeaking } from '../lib/platform';
import { Button } from './controls';

export interface ListenButtonProps {
  /** What to read aloud: one passage, or several read in order. */
  text: string | string[];
  /** The resting label. Default "Listen". */
  label?: string;
}

/**
 * Reads text aloud when the host can. Renders nothing otherwise.
 * One reading plays at a time across the page: starting here stops any other, and the button shows
 * "Stop" only while its own reading is playing.
 */
export function ListenButton({ text, label = 'Listen' }: ListenButtonProps) {
  const [mine, setMine] = useState(false);
  const turn = useRef(0);
  const live = useRef(false);
  const playing = mine && speaking.value;
  live.current = playing;

  // Leaving the page stops a reading this button started.
  useEffect(
    () => () => {
      if (live.current) stopSpeaking();
    },
    [],
  );

  if (!can.value.speak) return null;

  const toggle = () => {
    if (playing) {
      stopSpeaking();
      setMine(false);
      return;
    }
    const t = ++turn.current;
    setMine(true);
    // Called straight from the click: the host only reads aloud in answer to one.
    void speak(text).then(() => {
      if (turn.current === t) setMine(false);
    });
  };

  return (
    <Button variant="quiet" size="sm" icon={playing ? 'stop' : 'speaker'} class={playing ? 'ui-listen is-on' : 'ui-listen'} onClick={toggle}>
      {playing ? 'Stop' : label}
    </Button>
  );
}
