import { signal } from '@preact/signals';
import { Icon, type IconName } from './Icon';

export type ToastKind = 'info' | 'done' | 'caution';

export interface ToastOptions {
  /** 'info' (default), 'done' for a finished action, 'caution' for something that did not work. */
  kind?: ToastKind;
  /** Milliseconds on screen. Default 4200; cautions stay 7000. */
  duration?: number;
  /** One action, e.g. Undo. The toast closes when it is used. */
  action?: { label: string; onClick: () => void };
}

interface ToastItem extends ToastOptions {
  id: number;
  message: string;
}

const items = signal<ToastItem[]>([]);
let seq = 0;

/** Close a toast early. */
export function dismissToast(id: number): void {
  items.value = items.value.filter((t) => t.id !== id);
}

/**
 * Show a short message at the edge of the screen. Returns its id.
 * Name the thing that happened with the same word as the button that caused it ("Note saved").
 */
export function toast(message: string, opts: ToastOptions = {}): number {
  const id = ++seq;
  // At most three at once; the oldest gives way.
  items.value = [...items.value.slice(-2), { id, message, ...opts }];
  const ms = opts.duration ?? (opts.kind === 'caution' ? 7000 : 4200);
  setTimeout(() => dismissToast(id), ms);
  return id;
}

const ICON: Record<ToastKind, IconName> = { info: 'info', done: 'check', caution: 'warning' };

/** Mounted once by the shell. Screens only call toast(). */
export function ToastHost() {
  return (
    <div class="ui-toasts" role="status" aria-live="polite" aria-atomic="false">
      {items.value.map((t) => {
        const kind = t.kind ?? 'info';
        return (
          <div key={t.id} class={`ui-toast ui-toast--${kind}`}>
            <Icon name={ICON[kind]} size={18} />
            <p class="ui-toast__msg">{t.message}</p>
            {t.action ? (
              <button
                type="button"
                class="ui-toast__action"
                onClick={() => {
                  t.action?.onClick();
                  dismissToast(t.id);
                }}
              >
                {t.action.label}
              </button>
            ) : null}
            <button type="button" class="ui-toast__close" aria-label="Dismiss" onClick={() => dismissToast(t.id)}>
              <Icon name="close" size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
