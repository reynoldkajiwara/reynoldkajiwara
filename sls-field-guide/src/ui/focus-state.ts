/**
 * Focus mode: on the session, learn and teach routes the shell hides navigation and shows a slim
 * top bar with a close button and a progress slot. A screen fills the slot with useFocusBar().
 * With nothing set, the bar shows the running practice session's progress (from lib/session), if any.
 */
import { signal } from '@preact/signals';
import { useEffect } from 'preact/hooks';

export interface FocusBarState {
  /** Short name of what is in progress, e.g. "Daily review" or the concept's title. */
  label?: string;
  /** Steps done and steps in all. Omit for no meter. */
  progress?: { done: number; total: number };
  /** Called by the close button instead of the default (end the session, go back to where you were). */
  onClose?: () => void;
}

export const focusBar = signal<FocusBarState | null>(null);

/** Set the focus bar while the calling component is mounted. Pass plain values; it updates when they change. */
export function useFocusBar(state: FocusBarState): void {
  const done = state.progress?.done;
  const total = state.progress?.total;
  useEffect(() => {
    focusBar.value = state;
  }, [state.label, done, total, state.onClose]);
  useEffect(
    () => () => {
      focusBar.value = null;
    },
    [],
  );
}
