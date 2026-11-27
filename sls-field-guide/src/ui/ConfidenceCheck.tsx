import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import '../styles/ui-item.css';

/**
 * True when a page-level shortcut should stand down: the key carries a modifier, the person is
 * typing in a field, or a dialog (a sheet, the search palette) is open over the page.
 */
export function shortcutBlocked(e: KeyboardEvent): boolean {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return true;
  const t = e.target;
  if (t instanceof HTMLInputElement) {
    // A checkbox or radio is not somewhere to type, so shortcuts still work from it.
    if (!/^(checkbox|radio|button|submit|reset|range)$/.test(t.type)) return true;
  } else if (t instanceof HTMLElement && (t.isContentEditable || /^(TEXTAREA|SELECT)$/.test(t.tagName))) {
    return true;
  }
  // An open dialog owns the keyboard.
  return typeof document !== 'undefined' && document.querySelector('dialog[open]') !== null;
}

export interface ConfidenceCheckProps {
  /** Called once with the learner's answer. */
  onAnswer(sure: boolean): void;
  /** Move focus to the question when it appears. Default true. */
  autoFocus?: boolean;
}

/**
 * "How sure are you?", asked after an answer is chosen and before anything is revealed.
 * Keys S and N answer it. Focus lands on the question, not on either button, so a stray Enter
 * cannot answer for the learner.
 */
export function ConfidenceCheck({ onAnswer, autoFocus = true }: ConfidenceCheckProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const answered = useRef(false);

  const give = (sure: boolean) => {
    if (answered.current) return;
    answered.current = true;
    onAnswer(sure);
  };

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    if (autoFocus) el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest' });
  }, []);

  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (shortcutBlocked(e)) return;
      const k = e.key.toLowerCase();
      if (k !== 's' && k !== 'n') return;
      e.preventDefault();
      give(k === 's');
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  return (
    <div class="ui-sure" role="group" aria-labelledby={id} tabIndex={-1} ref={root}>
      <p class="ui-sure__q" id={id}>
        How sure are you?
      </p>
      <div class="ui-sure__opts">
        <button type="button" class="ui-sure__btn" aria-keyshortcuts="S" onClick={() => give(true)}>
          <span>Sure</span>
          <kbd aria-hidden="true">S</kbd>
        </button>
        <button type="button" class="ui-sure__btn" aria-keyshortcuts="N" onClick={() => give(false)}>
          <span>Not sure</span>
          <kbd aria-hidden="true">N</kbd>
        </button>
      </div>
    </div>
  );
}
