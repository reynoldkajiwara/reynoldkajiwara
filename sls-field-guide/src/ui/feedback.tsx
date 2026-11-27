import type { ComponentChildren } from 'preact';
import { deviceStorage, saving } from '../lib/store';
import { Icon, type IconName } from './Icon';

function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);

// ───────────────────────── Meter ─────────────────────────

export interface MeterProps {
  /** Current value, from 0 to `max`. */
  value: number;
  /** Default 1. */
  max?: number;
  /** Accessible name, e.g. "Session progress". */
  label: string;
  /** How a screen reader should say the value, e.g. "4 of 12". Default is a percentage. */
  valueText?: string;
  /** 'accent' (default), 'ink' for neutral counts, 'strand' to take the hue of the nearest data-strand. */
  tone?: 'accent' | 'ink' | 'strand';
  /** 'sm' is a 4px line, 'md' (default) 8px. */
  size?: 'sm' | 'md';
  /** Sets data-strand on the meter, for tone 'strand'. */
  strand?: string;
}

/** A horizontal progress line. For progress with a number in it, use Ring. */
export function Meter({ value, max = 1, label, valueText, tone = 'accent', size = 'md', strand }: MeterProps) {
  const f = clamp01(max > 0 ? value / max : 0);
  return (
    <div
      class={cx('ui-meter', `ui-meter--${tone}`, size === 'sm' && 'ui-meter--sm')}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(f * 100)}
      aria-valuetext={valueText}
      data-strand={strand}
    >
      <div class="ui-meter__fill" style={{ width: `${f * 100}%` }} />
    </div>
  );
}

// ───────────────────────── Ring ─────────────────────────

export interface RingProps {
  /** 0 to 1. */
  value: number;
  /** Accessible name, e.g. "Core concepts learned". */
  label: string;
  /** Diameter in px. Default 72. */
  size?: number;
  /** What sits in the middle. Default is the percentage. */
  children?: ComponentChildren;
  tone?: 'accent' | 'ink' | 'strand';
  strand?: string;
}

/** A progress ring with a number in the middle. One or two per screen at most. */
export function Ring({ value, label, size = 72, children, tone = 'accent', strand }: RingProps) {
  const f = clamp01(value);
  const stroke = size >= 64 ? 6 : 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.round(f * 100);
  return (
    <div
      class={cx('ui-ring', `ui-ring--${tone}`)}
      style={{ width: `${size}px`, height: `${size}px` }}
      role="img"
      aria-label={`${label}: ${pct} percent`}
      data-strand={strand}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" focusable="false">
        <circle class="ui-ring__track" cx={size / 2} cy={size / 2} r={r} fill="none" stroke-width={stroke} />
        {f > 0 ? (
          <circle
            class="ui-ring__fill"
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke-width={stroke}
            stroke-linecap="round"
            stroke-dasharray={`${c * f} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </svg>
      <span class="ui-ring__value" aria-hidden="true" style={{ fontSize: `${Math.max(12, Math.round(size * 0.25))}px` }}>
        {children ?? (
          <>
            {pct}
            <span class="ui-ring__unit">%</span>
          </>
        )}
      </span>
    </div>
  );
}

// ───────────────────────── EmptyState ─────────────────────────

export interface EmptyStateProps {
  /** What will appear here. */
  title: string;
  /** How to start. One or two sentences. */
  body: ComponentChildren;
  /** Usually one Button. */
  action?: ComponentChildren;
  icon?: IconName;
}

/** A blank notebook page that says what will be written on it and how to begin. */
export function EmptyState({ title, body, action, icon }: EmptyStateProps) {
  return (
    <div class="ui-empty">
      {icon ? (
        <span class="ui-empty__icon">
          <Icon name={icon} size={22} />
        </span>
      ) : null}
      <p class="ui-empty__title">{title}</p>
      <p class="ui-empty__body">{body}</p>
      {action ? <div class="ui-empty__action">{action}</div> : null}
    </div>
  );
}

// ───────────────────────── StatLine ─────────────────────────

export interface StatLineProps {
  label: string;
  value: ComponentChildren;
  /** A few words after the value, e.g. "of 64". */
  note?: ComponentChildren;
  /** 'row' (default): label left, value right on one ruled line. 'stack': big value over a small label. */
  layout?: 'row' | 'stack';
}

/** A small label and value pair in the mono face. Put several in a Stack with gap 1, or in a ui-stat-grid. */
export function StatLine({ label, value, note, layout = 'row' }: StatLineProps) {
  return (
    <p class={cx('ui-stat', layout === 'stack' && 'ui-stat--stack')}>
      <span class="ui-stat__label">{label}</span>
      <span class="ui-stat__value">
        {value}
        {note ? <span class="ui-stat__note"> {note}</span> : null}
      </span>
    </p>
  );
}

// ───────────────────────── SaveStatus ─────────────────────────

const SAVE: Record<'device' | 'syncing' | 'account' | 'offline', { icon: IconName; text: string }> = {
  device: { icon: 'device', text: 'Saved on this device' },
  syncing: { icon: 'cloud', text: 'Saving…' },
  account: { icon: 'cloud', text: 'Saved to your Claude account' },
  offline: { icon: 'warning', text: 'Not synced, will retry' },
};

const NOT_KEPT: { icon: IconName; text: string } = { icon: 'warning', text: 'Not saved in this browser' };

export interface SaveStatusProps {
  class?: string;
}

/** Where the learner's progress is being kept, read from store.saving. Quiet; never an alarm. */
export function SaveStatus({ class: cls }: SaveStatusProps) {
  const s = saving.value;
  // "On this device" is only true when the browser lets us write. Say so plainly when it does not.
  const unkept = s === 'device' && !deviceStorage.value;
  const { icon, text } = unkept ? NOT_KEPT : (SAVE[s] ?? SAVE.device);
  return (
    <p class={cx('ui-save', `ui-save--${unkept ? 'offline' : s}`, cls)} role="status">
      <Icon name={icon} size={14} />
      <span>{text}</span>
    </p>
  );
}
