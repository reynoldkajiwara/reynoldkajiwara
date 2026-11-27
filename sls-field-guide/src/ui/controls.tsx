import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { Icon, type IconName } from './Icon';

function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

const isExternal = (href: string) => /^https?:\/\//i.test(href);

// ───────────────────────── Button ─────────────────────────

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';

export interface ButtonProps {
  /** primary: the one obvious next action on a screen. secondary: other actions. quiet: low-key actions inside text or rows. danger: destructive. */
  variant?: ButtonVariant;
  /** 'md' is 44px tall. 'sm' is 36px tall with a 44px hit area. 'lg' is 52px, for the main action of a session. */
  size?: 'sm' | 'md' | 'lg';
  /** Renders an <a>. Links to other sites open in a new tab. */
  href?: string;
  /** An icon before the label. */
  icon?: IconName;
  /** An icon after the label (use sparingly: a chevron on "Continue"). */
  iconAfter?: IconName;
  disabled?: boolean;
  /** Stretch to the container's width. */
  block?: boolean;
  type?: 'button' | 'submit';
  onClick?: (e: MouseEvent) => void;
  /** Extra accessible description, e.g. the id of a hint. */
  'aria-describedby'?: string;
  class?: string;
  children: ComponentChildren;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  href,
  icon,
  iconAfter,
  disabled,
  block,
  type = 'button',
  onClick,
  class: cls,
  children,
  ...rest
}: ButtonProps) {
  const className = cx('ui-btn', `ui-btn--${variant}`, size !== 'md' && `ui-btn--${size}`, block && 'ui-btn--block', cls);
  const inner = (
    <>
      {icon ? <Icon name={icon} size={size === 'sm' ? 16 : 18} /> : null}
      <span class="ui-btn__label">{children}</span>
      {iconAfter ? <Icon name={iconAfter} size={size === 'sm' ? 16 : 18} /> : null}
    </>
  );
  if (href && !disabled) {
    const ext = isExternal(href);
    return (
      <a
        class={className}
        href={href}
        target={ext ? '_blank' : undefined}
        rel={ext ? 'noopener' : undefined}
        onClick={onClick}
        aria-describedby={rest['aria-describedby']}
      >
        {inner}
      </a>
    );
  }
  return (
    <button class={className} type={type} disabled={disabled} onClick={onClick} aria-describedby={rest['aria-describedby']}>
      {inner}
    </button>
  );
}

// ───────────────────────── IconButton ─────────────────────────

export interface IconButtonProps {
  icon: IconName;
  /** Required: the accessible name, also shown as the tooltip. */
  label: string;
  variant?: 'quiet' | 'secondary';
  /** For toggles such as a star: sets aria-pressed and the pressed look. */
  pressed?: boolean;
  href?: string;
  disabled?: boolean;
  onClick?: (e: MouseEvent) => void;
  class?: string;
}

export function IconButton({ icon, label, variant = 'quiet', pressed, href, disabled, onClick, class: cls }: IconButtonProps) {
  const className = cx('ui-icon-btn', `ui-icon-btn--${variant}`, cls);
  if (href && !disabled) {
    const ext = isExternal(href);
    return (
      <a class={className} href={href} aria-label={label} title={label} target={ext ? '_blank' : undefined} rel={ext ? 'noopener' : undefined} onClick={onClick}>
        <Icon name={icon} />
      </a>
    );
  }
  return (
    <button class={className} type="button" aria-label={label} title={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
      <Icon name={icon} />
    </button>
  );
}

// ───────────────────────── Chip ─────────────────────────

export interface ChipProps {
  /** Selected state for filter chips. Sets aria-pressed on buttons. */
  selected?: boolean;
  /** Renders a link. */
  href?: string;
  onClick?: (e: MouseEvent) => void;
  icon?: IconName;
  /** Tints the chip with a strand's hue. */
  strand?: string;
  disabled?: boolean;
  children: ComponentChildren;
}

/** A small tappable pill: a filter, a tag you can follow, a suggestion. For labels that do nothing, use Tag. */
export function Chip({ selected, href, onClick, icon, strand, disabled, children }: ChipProps) {
  const className = cx('ui-chip', selected && 'is-selected');
  const inner = (
    <>
      {icon ? <Icon name={icon} size={16} /> : null}
      <span>{children}</span>
    </>
  );
  if (href && !disabled) {
    return (
      <a class={className} href={href} data-strand={strand} aria-current={selected ? 'true' : undefined} onClick={onClick}>
        {inner}
      </a>
    );
  }
  return (
    <button class={className} type="button" data-strand={strand} aria-pressed={onClick ? !!selected : undefined} disabled={disabled} onClick={onClick}>
      {inner}
    </button>
  );
}

// ───────────────────────── Tag ─────────────────────────

export type Tone = 'neutral' | 'accent' | 'highlight' | 'right' | 'wrong' | 'caution';

export interface TagProps {
  tone?: Tone;
  /** Tints the tag with a strand's hue (overrides tone). */
  strand?: string;
  children: ComponentChildren;
}

/** A small label in the mono face. Not interactive. */
export function Tag({ tone = 'neutral', strand, children }: TagProps) {
  return (
    <span class={cx('ui-tag', strand ? 'ui-tag--strand' : `ui-tag--${tone}`)} data-strand={strand}>
      {children}
    </span>
  );
}

// ───────────────────────── Segmented ─────────────────────────

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: IconName;
}

export interface SegmentedProps<T extends string> {
  /** Accessible name for the group. */
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Stretch across the container with equal segments. */
  block?: boolean;
}

/** A switch between a few views or modes. Arrow keys move, like a radio group. */
export function Segmented<T extends string>({ label, options, value, onChange, block }: SegmentedProps<T>) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: KeyboardEvent) => {
    const i = options.findIndex((o) => o.value === value);
    let next = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % options.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + options.length) % options.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = options.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onChange(options[next].value);
    ref.current?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
  };
  return (
    <div class={cx('ui-segmented', block && 'ui-segmented--block')} role="radiogroup" aria-label={label} ref={ref} onKeyDown={move}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          class="ui-segmented__item"
          aria-checked={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          onClick={() => onChange(o.value)}
        >
          {o.icon ? <Icon name={o.icon} size={16} /> : null}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

// ───────────────────────── Toggle ─────────────────────────

export interface ToggleProps {
  label: string;
  /** A line under the label saying what the setting does. */
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** An on/off setting that applies at once. The whole row is the target. */
export function Toggle({ label, hint, checked, onChange, disabled }: ToggleProps) {
  const id = useId();
  return (
    <button
      type="button"
      role="switch"
      class="ui-toggle"
      aria-checked={checked}
      aria-labelledby={`${id}-l`}
      aria-describedby={hint ? `${id}-h` : undefined}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span class="ui-toggle__text">
        <span class="ui-toggle__label" id={`${id}-l`}>
          {label}
        </span>
        {hint ? (
          <span class="ui-toggle__hint" id={`${id}-h`}>
            {hint}
          </span>
        ) : null}
      </span>
      <span class="ui-toggle__track" aria-hidden="true">
        <span class="ui-toggle__thumb" />
      </span>
    </button>
  );
}

// ───────────────────────── InlineConfirm ─────────────────────────

export interface InlineConfirmProps {
  /** The resting button's label, e.g. "Delete note". */
  label: string;
  /** The question shown in place after the first press. Default "Really delete?" */
  question?: string;
  /** Default "Yes, delete". */
  confirmLabel?: string;
  /** Default "No, keep it". */
  cancelLabel?: string;
  icon?: IconName;
  /** Look of the resting button. Default 'quiet'. */
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  disabled?: boolean;
  onConfirm: () => void;
}

/**
 * A button that asks its question in place. window.confirm does nothing in the host, so every
 * destructive action goes through this (or a Sheet, when there is more to explain).
 */
export function InlineConfirm({
  label,
  question = 'Really delete?',
  confirmLabel = 'Yes, delete',
  cancelLabel = 'No, keep it',
  icon,
  variant = 'quiet',
  size = 'md',
  disabled,
  onConfirm,
}: InlineConfirmProps) {
  const [asking, setAsking] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const restore = useRef(false);

  useEffect(() => {
    if (asking) {
      wrap.current?.querySelector<HTMLButtonElement>('[data-cancel]')?.focus();
    } else if (restore.current) {
      restore.current = false;
      wrap.current?.querySelector<HTMLButtonElement>('button')?.focus();
    }
  }, [asking]);

  const cancel = () => {
    restore.current = true;
    setAsking(false);
  };

  if (!asking) {
    return (
      <span class="ui-confirm" ref={wrap}>
        <Button variant={variant} size={size} icon={icon} disabled={disabled} onClick={() => setAsking(true)}>
          {label}
        </Button>
      </span>
    );
  }
  return (
    <span
      class="ui-confirm is-asking"
      ref={wrap}
      role="group"
      aria-label={question}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          cancel();
        }
      }}
    >
      <span class="ui-confirm__q">{question}</span>
      <Button
        variant="danger"
        size={size}
        onClick={() => {
          restore.current = true;
          setAsking(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </Button>
      <button type="button" data-cancel class={cx('ui-btn', 'ui-btn--secondary', size === 'sm' && 'ui-btn--sm')} onClick={cancel}>
        <span class="ui-btn__label">{cancelLabel}</span>
      </button>
    </span>
  );
}
