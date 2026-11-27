import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef } from 'preact/hooks';
import { IconButton } from './controls';

export interface SheetProps {
  open: boolean;
  /** Called on Escape, on a click outside, and on the close button. Set your state to closed here. */
  onClose: () => void;
  /** The dialog's heading and accessible name. */
  title: string;
  /** A line under the title. */
  lede?: string;
  children: ComponentChildren;
  /** Buttons pinned to the bottom edge, primary last. */
  footer?: ComponentChildren;
  /** 'md' (default) about 34rem wide on large screens, 'lg' about 46rem. On phones it is always a bottom sheet. */
  size?: 'md' | 'lg';
}

/**
 * A modal dialog: a bottom sheet on phones, a centered dialog on wide screens.
 * Built on the native <dialog>, so focus is trapped, the page behind is inert, Escape closes it,
 * and focus returns to whatever opened it.
 */
export function Sheet({ open, onClose, title, lede, children, footer, size = 'md' }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      opener.current = document.activeElement;
      try {
        el.showModal();
      } catch {
        el.setAttribute('open', '');
      }
    } else if (!open && el.open) {
      el.close();
      const back = opener.current;
      if (back instanceof HTMLElement && back.isConnected) back.focus();
    }
  }, [open]);

  useEffect(
    () => () => {
      const el = ref.current;
      if (el?.open) el.close();
    },
    [],
  );

  return (
    <dialog
      ref={ref}
      class={`ui-sheet${size === 'lg' ? ' ui-sheet--lg' : ''}`}
      aria-labelledby={`${id}-t`}
      aria-describedby={lede ? `${id}-d` : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        // Wrap Tab at both ends so focus never leaves the sheet, even for a moment.
        if (e.key !== 'Tab') return;
        const els = Array.from(
          ref.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? [],
        ).filter((el) => el.offsetParent !== null);
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        const at = document.activeElement;
        if (e.shiftKey && (at === first || !ref.current?.contains(at))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && at === last) {
          e.preventDefault();
          first.focus();
        }
      }}
      onClick={(e) => {
        // A click on the dialog element itself is a click on the scrim.
        if (e.target === ref.current) onClose();
      }}
    >
      {open ? (
        <div class="ui-sheet__panel">
          <header class="ui-sheet__head">
            <div class="ui-sheet__titles">
              <h2 class="ui-sheet__title" id={`${id}-t`}>
                {title}
              </h2>
              {lede ? (
                <p class="ui-sheet__lede" id={`${id}-d`}>
                  {lede}
                </p>
              ) : null}
            </div>
            <IconButton icon="close" label="Close" onClick={onClose} />
          </header>
          <div class="ui-sheet__body">{children}</div>
          {footer ? <footer class="ui-sheet__foot">{footer}</footer> : null}
        </div>
      ) : null}
    </dialog>
  );
}
