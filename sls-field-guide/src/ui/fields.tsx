import type { ComponentChildren } from 'preact';
import { useEffect, useId, useLayoutEffect, useRef } from 'preact/hooks';
import { Icon, type IconName } from './Icon';

function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

interface FieldBase {
  /** Visible label. Always give one; use hideLabel to hide it visually. */
  label: string;
  hideLabel?: boolean;
  /** A line under the label: what to write, how it will be used. */
  hint?: string;
  /** A problem with the current value, said plainly with the way to fix it. */
  error?: string;
  /** A stable id. Generated when omitted; pass one when something else must point at the field. */
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  /** BCP 47 tag when the text is expected in another language. */
  lang?: string;
}

function FieldFrame(props: {
  id: string;
  label: string;
  hideLabel?: boolean;
  hint?: string;
  error?: string;
  aside?: ComponentChildren;
  children: ComponentChildren;
}) {
  return (
    <div class={cx('ui-field', props.error && 'has-error')}>
      <div class={cx('ui-field__head', props.hideLabel && !props.aside && 'u-visually-hidden')}>
        <label class={cx('ui-field__label', props.hideLabel && 'u-visually-hidden')} for={props.id}>
          {props.label}
        </label>
        {props.aside ? <span class="ui-field__aside">{props.aside}</span> : null}
      </div>
      {props.hint ? (
        <p class="ui-field__hint" id={`${props.id}-hint`}>
          {props.hint}
        </p>
      ) : null}
      {props.children}
      {props.error ? (
        <p class="ui-field__error" id={`${props.id}-error`} role="alert">
          <Icon name="warning" size={16} />
          <span>{props.error}</span>
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (id: string, hint?: string, error?: string) =>
  [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;

// ───────────────────────── TextInput ─────────────────────────

export interface TextInputProps extends FieldBase {
  value: string;
  onInput: (value: string) => void;
  type?: 'text' | 'search' | 'date' | 'number' | 'url';
  /** An icon inside the field, at the start. */
  icon?: IconName;
  autocomplete?: string;
  /** Called on Enter. */
  onEnter?: () => void;
  /** Right-aligned note in the label row, e.g. "optional". */
  aside?: ComponentChildren;
}

export function TextInput({
  label, hideLabel, hint, error, id, placeholder, disabled, lang, value, onInput, type = 'text', icon, autocomplete = 'off', onEnter, aside,
}: TextInputProps) {
  const auto = useId();
  const fid = id ?? `f${auto}`;
  return (
    <FieldFrame id={fid} label={label} hideLabel={hideLabel} hint={hint} error={error} aside={aside}>
      <div class={cx('ui-input', icon && 'ui-input--icon')}>
        {icon ? <Icon name={icon} size={18} /> : null}
        <input
          id={fid}
          class="ui-input__control"
          type={type as 'text'}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          lang={lang}
          autocomplete={autocomplete}
          spellcheck={type === 'text'}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy(fid, hint, error)}
          onInput={(e) => onInput((e.currentTarget as HTMLInputElement).value)}
          onKeyDown={onEnter ? (e) => { if (e.key === 'Enter') { e.preventDefault(); onEnter(); } } : undefined}
        />
      </div>
    </FieldFrame>
  );
}

// ───────────────────────── TextArea ─────────────────────────

export interface TextAreaProps extends FieldBase {
  value: string;
  onInput: (value: string) => void;
  /** Rows shown when empty. The field grows with its text. Default 3. */
  rows?: number;
  /** Shows a quiet word count in the label row. */
  count?: boolean;
  /** Set the text in the reading face (for teach-backs, notes, stances). Default true. */
  reading?: boolean;
  /** Right-aligned content in the label row, e.g. a dictate button. */
  aside?: ComponentChildren;
}

/** A text area that grows with its content. Never scrolls inside itself until it is very tall. */
export function TextArea({
  label, hideLabel, hint, error, id, placeholder, disabled, lang, value, onInput, rows = 3, count, reading = true, aside,
}: TextAreaProps) {
  const auto = useId();
  const fid = id ?? `f${auto}`;
  const ref = useRef<HTMLTextAreaElement>(null);

  const fit = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  };
  useLayoutEffect(fit, [value]);
  useEffect(() => {
    // Fonts and width can change after first layout.
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let w = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== w) {
        w = el.clientWidth;
        fit();
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const words = count ? (value.trim() ? value.trim().split(/\s+/).length : 0) : 0;
  const side = count || aside ? (
    <>
      {count ? <span class="u-mono">{words === 1 ? '1 word' : `${words} words`}</span> : null}
      {aside}
    </>
  ) : undefined;

  return (
    <FieldFrame id={fid} label={label} hideLabel={hideLabel} hint={hint} error={error} aside={side}>
      <textarea
        id={fid}
        ref={ref}
        class={cx('ui-textarea', reading && 'ui-textarea--read')}
        rows={rows}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        lang={lang}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy(fid, hint, error)}
        onInput={(e) => onInput((e.currentTarget as HTMLTextAreaElement).value)}
      />
    </FieldFrame>
  );
}

// ───────────────────────── RadioCards ─────────────────────────

export interface RadioCardOption<T extends string | number> {
  value: T;
  label: string;
  /** A second line saying what choosing this means. */
  hint?: string;
  icon?: IconName;
  /** Tints the card's mark with a strand hue. */
  strand?: string;
}

interface RadioCardsBase<T extends string | number> {
  /** The question, rendered as the group's legend. */
  legend: string;
  hideLegend?: boolean;
  hint?: string;
  options: RadioCardOption<T>[];
  /** Columns on wide containers. Phones always get one column (two when `compact`). Default 1. */
  columns?: 1 | 2 | 3;
  /** Short options (such as 5, 10, 20 minutes): smaller cards, side by side even on phones. */
  compact?: boolean;
}

export interface RadioCardsSingleProps<T extends string | number> extends RadioCardsBase<T> {
  multiple?: false;
  value: T | null;
  onChange: (value: T) => void;
}

export interface RadioCardsMultiProps<T extends string | number> extends RadioCardsBase<T> {
  /** Choose any number: renders checkboxes. */
  multiple: true;
  value: T[];
  onChange: (value: T[]) => void;
}

export type RadioCardsProps<T extends string | number> = RadioCardsSingleProps<T> | RadioCardsMultiProps<T>;

/** Large tappable options. One choice by default; `multiple` for any number. Used in onboarding and preferences. */
export function RadioCards<T extends string | number>(props: RadioCardsProps<T>) {
  const name = useId();
  const { legend, hideLegend, hint, options, columns = 1, compact } = props;
  const isOn = (v: T) => (props.multiple ? props.value.includes(v) : props.value === v);
  const pick = (v: T) => {
    if (props.multiple) {
      props.onChange(props.value.includes(v) ? props.value.filter((x) => x !== v) : [...props.value, v]);
    } else {
      props.onChange(v);
    }
  };
  return (
    <fieldset class={cx('ui-cards', compact && 'ui-cards--compact')} style={{ '--cols': String(columns) }}>
      <legend class={cx('ui-cards__legend', hideLegend && 'u-visually-hidden')}>{legend}</legend>
      {hint ? <p class="ui-cards__hint">{hint}</p> : null}
      <div class="ui-cards__grid">
        {options.map((o) => (
          <label key={String(o.value)} class={cx('ui-card', isOn(o.value) && 'is-on')} data-strand={o.strand}>
            <input
              class="ui-card__input"
              type={props.multiple ? 'checkbox' : 'radio'}
              name={name}
              checked={isOn(o.value)}
              onChange={() => pick(o.value)}
            />
            <span class={cx('ui-card__mark', props.multiple && 'ui-card__mark--check')} aria-hidden="true">
              <Icon name="check" size={14} />
            </span>
            <span class="ui-card__text">
              <span class="ui-card__label">
                {o.icon ? <Icon name={o.icon} size={18} /> : null}
                {o.label}
              </span>
              {o.hint ? <span class="ui-card__hint">{o.hint}</span> : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
