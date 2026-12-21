# src/ui: the shared component library

Everything a screen needs to look and behave like the rest of Aʻo. Import from `'../../ui'`
(the index re-exports every component and type). No default exports.

See it all rendered: `npx vite`, then open `/src/ui/gallery/index.html`
(add `?theme=dark` or `?theme=light` to force a theme). The gallery is development only and is not in the build.

Contents: [The idea](#the-idea), [Rules for screens](#rules-for-screens), [Page skeleton](#page-skeleton),
[Focus mode](#focus-mode), [Stylesheets](#stylesheets-and-class-prefixes), [Tokens](#tokens),
[Strand scoping](#strand-scoping), [Components](#components), [Copy rules](#copy-rules), [Seams](#seams-for-later-files)

## The idea

The look comes from the dictionary and the linguist's field notebook.

- **Paper on a desk.** The page is cool paper (`--surface-page`). Navigation sits on the darker desk
  (`--surface-sunken`). Whatever is current is a tab cut from the page's own paper, so it joins the page.
- **Three faces, three jobs.** Gentium Book Plus (`--font-read`) for headwords and anything meant to be read.
  Atkinson Hyperlegible Next (`--font-ui`) for controls and interface text. Atkinson Hyperlegible Mono
  (`--font-mono`) for labels, counts and codes. Mono labels are set in sentence case or lower case, never all caps.
- **Mānoa green is the only accent.** It marks the one obvious next action (`Button variant="primary"`) and links.
- **The highlighter is rare.** ʻIlima gold (`Highlight`) goes on one phrase per screen: the gist. Also the `hawaii` callout.
- **Ruled lines, not cards.** Lists are rows separated by hairlines (`ui-rows`). Boxes are for controls and for
  blocks that really are separate objects (a field note, a sheet). Do not wrap sections in rounded shadowed cards.
- **Left-hung.** Pages hang from the left margin. Nothing is centered except focus mode's single column.
- **Strands have a shape and a hue.** Never rely on the hue alone: use `StrandMark`.
- **Quiet motion.** Presses and tab changes only. The one considered moment is the answer reveal (`--dur-reveal`).

## Rules for screens

1. A screen component takes **no props**. Read the route yourself: `route.value.id`. The shell remounts the
   screen whenever the route changes (it is keyed by route), so local state never leaks between entries.
2. Every screen renders exactly one `<h1>`, through `PageHeader`. After navigation the shell scrolls to the top
   and moves focus to that `h1`.
3. Wrap the screen in `<Page>`. It carries the 16px gutters the host requires. Never add your own side padding
   to a full-width wrapper, and never use a `padding` shorthand that would zero the sides.
4. No literal colors in CSS. Use tokens. No `alert`, `confirm`, `prompt`, `window.print`, `<a download>`, `mailto:`.
   Confirm with `InlineConfirm` or a `Sheet`. Tell the learner things with `toast()`.
5. Flex and grid children that hold text need `min-width: 0`. Wide tables go in `<div class="u-scroll-x">`.
6. Text from Claude, from the cloud store or from files is rendered as text, never as markup.
7. Touch targets are 44px (`--tap`). The components already are. If you build your own control, match it.
8. Links to other sites: `<a href="https://…" target="_blank" rel="noopener">`. `Button` and `IconButton` do this
   for you when `href` starts with `http`.
9. Non-English text gets a `lang` attribute (`lang="haw"` for Hawaiian).

## Page skeleton

```tsx
import '../../styles/field.css';            // your area's stylesheet, if you need one
import { content } from '../../lib/content';
import { href, route } from '../../lib/router';
import { Page, PageHeader, Section, ConceptRow } from '../../ui';

export function StrandPage() {
  const ix = content.value;                 // the shell only renders screens once content is ready
  const strand = ix?.strandById[route.value.id as StrandId];
  if (!ix || !strand) return <Page><PageHeader title="Strand not found" back={{ href: href('field'), label: 'Field' }} /></Page>;
  return (
    <Page>
      <PageHeader
        strand={strand.id}
        eyebrow={strand.short}
        title={strand.title}
        lede={strand.question}
        back={{ href: href('field'), label: 'Field' }}
      />
      <Section title="Concepts" aside="4 in this strand">
        <ul class="ui-rows">
          {ix.conceptsByStrand[strand.id].map((c) => <li key={c.id}><ConceptRow concept={c} /></li>)}
        </ul>
      </Section>
      <Section title="Read next">…</Section>
    </Page>
  );
}
```

`PageHeader`, then `Section`s, inside `Page`. `Section`s space themselves (3rem apart). Inside a section use
`Stack` for vertical rhythm and `Cluster` for rows of buttons or chips. Use `<Page wide>` for maps, tables and
two-column pages; the standard column is 44rem and the reading measure inside it is 34rem (`--w-measure`).

The shell shows three chrome modes, chosen from the route:

| Mode | Routes | Chrome |
| --- | --- | --- |
| full | everything else | bottom tab bar under 60rem wide; left rail from 60rem up |
| focus | `session`, `learn-*`, `teach-*` | no navigation; slim top bar with close and progress |
| bare | `welcome`, and `today` until `prefs.welcomed` | nothing but the page |

On phones the fixed tab bar is `--h-tabbar` tall; the shell already pads the main column so nothing hides under it.

## Focus mode

On `session`, `learn-*` and `teach-*` the shell hides navigation and shows a sticky top bar: a close button, a
label and a progress meter. Fill it from your screen with `useFocusBar`:

```tsx
import { useFocusBar } from '../../ui';

useFocusBar({
  label: 'Lesson: The Noticing Hypothesis',
  progress: { done: step, total: 5 },
  onClose: () => go('c', concept.id),      // optional
});
```

```ts
export interface FocusBarState {
  /** Short name of what is in progress, e.g. "Daily review" or the concept's title. */
  label?: string;
  /** Steps done and steps in all. Omit for no meter. */
  progress?: { done: number; total: number };
  /** Called by the close button instead of the default (end the session, go back to where you were). */
  onClose?: () => void;
}
```

Defaults when you set nothing: on `session` the bar reads `session.value` from `lib/session` (label, done of
total). The close button calls `back('practice')` on `session` and `back('field')` on `learn` and `teach`; it does
not end the session, so pass `onClose` if leaving should do more. The bar is `--h-focusbar` tall and sticky at the
top, so a sticky element of your own needs `top: calc(env(safe-area-inset-top, 0px) + var(--h-focusbar))`.
In focus and bare modes the page column is centered.

## Stylesheets and class prefixes

- `src/styles/tokens.css` every token, three theme blocks. `base.css` reset, type, links, focus, `.ui-page`, utilities.
  `shell.css` the chrome (`shell-`). `ui-core.css`, `ui-feedback.css`, `ui-domain.css` the components (`ui-`).
  These are imported once, in `src/main.tsx`.
- **Your area:** create `src/styles/<area>.css` and import it at the top of `src/screens/<area>/index.tsx`
  (`import '../../styles/field.css';`). Prefix every class with your area: `today-`, `field-`, `learn-`, `sess-`
  (practice), `lens-`, `path-`, `note-` (notebook). `src/styles/today.css` is a worked example.
- Never style a `ui-` class from an area sheet. If a component cannot do what you need, wrap it in your own
  element, or note the gap for the design lead.
- Class naming inside a prefix is `block__part` and `block--variant`; states are `is-on`, `is-current`, `has-error`.
- Utilities (in `base.css`, deliberately few): `u-visually-hidden`, `u-read` (reading face), `u-mono` (mono, 12px,
  tabular numbers), `u-muted`, `u-nowrap`, `u-scroll-x` (a horizontally scrolling container).
- `ui-rows`: `<ul class="ui-rows"><li>…</li></ul>` puts a hairline above, between and below rows.
- `ui-stat-grid`: a responsive grid for `StatLine layout="stack"`.

## Tokens

All defined in `src/styles/tokens.css`, light on bare `:root`, dark in the two dark blocks. After changing a color,
run `node scripts/check-contrast.mjs` (it checks the three-block shape and every text and mark pairing in both themes, 278 checks in all).

| Group | Names |
| --- | --- |
| Surfaces | `--surface-page` `--surface-raised` `--surface-sunken` `--surface-overlay` `--scrim` |
| Ink | `--ink-strong` (headings) `--ink-body` (text) `--ink-muted` (secondary) `--ink-faint` (labels, placeholders) |
| Lines | `--line` (hairlines) `--line-strong` (field borders, marks; 3:1) |
| Accent | `--accent` (fills) `--accent-hover` `--accent-ink` (as text) `--accent-wash` `--on-accent` `--focus` |
| Highlighter | `--hl` (the stroke) `--hl-wash` `--hl-ink` (gold as text) `--on-hl` (text on the stroke) |
| Semantic | `--right-ink` `--right-wash` `--right-line`, and the same for `--wrong-*` and `--caution-*`. For marking answers and warnings only, never as decoration. |
| Strands | `--strand-<id>` (hue, for marks and bars) `--strand-<id>-ink` (text) `--strand-<id>-wash` (tint), for `learning` `learner` `teaching` `system` `society` `multilingual` `assessment` `research` `technology` |
| Mastery | `--mastery-new` `--mastery-learning` `--mastery-familiar` `--mastery-solid` |
| Shadows | `--shadow-1` (raised) `--shadow-2` (toasts, popovers) `--shadow-3` (sheets) |
| Type families | `--font-read` `--font-ui` `--font-mono` |
| Type scale | `--text-xs` 12 `--text-sm` 14 `--text-base` 16 `--text-read` 19 `--text-lg` 21 `--text-xl` 26 `--text-2xl` 32 `--text-3xl` 40 `--text-display` (fluid 34 to 52, page titles) |
| Weights | `--weight-regular` 400 `--weight-medium` 500 `--weight-semibold` 600 `--weight-bold` 700 |
| Line heights | `--leading-tight` 1.08 `--leading-snug` 1.3 `--leading-ui` 1.45 `--leading-read` 1.62 |
| Tracking | `--tracking-display` `--tracking-label` |
| Spacing | `--sp-1` 4px `--sp-2` 8 `--sp-3` 12 `--sp-4` 16 `--sp-5` 24 `--sp-6` 32 `--sp-7` 48 `--sp-8` 64 `--sp-9` 96 |
| Radii | `--radius-xs` 2 `--radius-sm` 4 `--radius-md` 7 (controls) `--radius-lg` 14 (sheets) `--radius-tab` 11 `--radius-pill` |
| Sizes | `--tap` 44px `--rule` 1px `--rule-strong` 2px |
| Z layers | `--z-base` `--z-sticky` `--z-nav` `--z-scrim` `--z-sheet` `--z-toast` |
| Motion | `--dur-1` 90ms `--dur-2` 170ms `--dur-3` 280ms `--dur-reveal` 440ms `--ease-out` `--ease-in-out` |
| Layout | `--w-measure` 34rem `--w-page` 44rem `--w-wide` 64rem `--w-rail` `--h-tabbar` `--h-focusbar` |

Text pairs that are safe (4.5:1 or better in both themes): any `--ink-*` except faint on any surface;
`--ink-faint` on page, raised and overlay; `--accent-ink` on any surface and on `--accent-wash`;
`--on-accent` on `--accent`; `--on-hl` on `--hl`; each `--<semantic>-ink` on page, raised and its own wash;
each `--strand-<id>-ink` on page, raised, sunken and its own wash; `--ink-strong` and `--ink-body` on every wash.
`--strand-<id>` (the hue itself) is for marks and bars (3:1), not for text.

Motion is switched off by `prefers-reduced-motion` and by the `.calm` class the shell puts on `<html>` from
`prefs.calm`. Both are handled globally in `base.css`; use the duration tokens and you get it for free. Nothing
may wait at `opacity: 0` for an observer: everything readable is visible in the first frame.

## Strand scoping

Put `data-strand="<id>"` on any element and three variables are set inside it:
`--s` (hue), `--s-ink` (text), `--s-wash` (tint).

```css
.field-strand-card { border-left: 3px solid var(--s); background: var(--s-wash); }
.field-strand-card__name { color: var(--s-ink); }
```

`PageHeader`, `Chip`, `Tag`, `Meter`, `Ring` and `RadioCards` options take a `strand` prop that does this.

## Components

### Icon

```ts
export interface IconProps {
  name: IconName;
  /** Pixel size of the square. Default 20. */
  size?: number;
  /** Accessible name. Omit for decorative icons (the usual case: the control carries the label). */
  label?: string;
  class?: string;
}
```

```tsx
<Icon name="sparkle" size={16} />
```

Names: `today` `field` `practice` `pathways` `notebook` `search` `close` `back` `forward` `chevron-down`
`chevron-right` `link-out` `more` `check` `cross` `star` `star-filled` `flag` `target` `info` `warning` `note`
`book` `clock` `calendar` `sliders` `cloud` `device` `place` `mic` `stop` `speaker` `sparkle` `shuffle` `plus`
`trash` `download` `upload` `sun` `moon` `play` `pause` `speaker-off` `captions` `expand` `film`. `ICON_NAMES` lists them at run time. `sparkle` is reserved for Claude
features. Icons take `currentColor`. No emoji anywhere.

### Page

```ts
export interface PageProps {
  /** Use the wide column (maps, tables, two-column pages). Default is the standard page column. */
  wide?: boolean;
  class?: string;
  children: ComponentChildren;
}
```

```tsx
<Page wide>…</Page>
```

Every screen's outer element.

### PageHeader

```ts
export interface PageHeaderProps {
  /** A short line above the title in the mono face: a date, a strand name, a count. Optional; leave it out when it would only repeat the title. */
  eyebrow?: ComponentChildren;
  /** The page's h1. The shell moves focus here after navigation. */
  title: ComponentChildren;
  /** One or two sentences under the title, in the reading face. */
  lede?: ComponentChildren;
  /** A link back to the parent page. */
  back?: { href: string; label: string };
  /** Buttons that act on the whole page. */
  actions?: ComponentChildren;
  /** Tints the eyebrow and the rule with a strand's hue. */
  strand?: string;
}
```

```tsx
<PageHeader eyebrow="Fri, Nov 27" title="Today" lede="12 questions are due, about 6 minutes." />
<PageHeader title="Field notes" back={{ href: href('notebook'), label: 'Notebook' }} actions={<Button icon="plus">New note</Button>} />
```

Once per screen, first thing inside `Page`. `back.label` is the name of the parent page ("Field"), not "Back".

### Section

```ts
export interface SectionProps {
  /** The section's h2. */
  title: ComponentChildren;
  /** A small note set beside the title: a count, a link to see all. */
  aside?: ComponentChildren;
  children: ComponentChildren;
  class?: string;
  /** An id, so a button on the page can move to the section. Never a route. */
  id?: string;
}
```

```tsx
<Section title="Weak spots" aside={<a href={href('drill', 'weak')}>Drill these</a>}>…</Section>
```

Each titled part of a page. Do not nest sections; use `h3` inside one if you must.

### Prose

```ts
export interface ProseProps {
  /** One string per paragraph. Rendered as text, never as markup. */
  paragraphs: string[];
  /** 'lg' for a lesson's reading step, 'md' (default) elsewhere. */
  size?: 'md' | 'lg';
  /** BCP 47 tag when the text is not English, e.g. "haw". */
  lang?: string;
  class?: string;
}
```

```tsx
<Prose paragraphs={concept.explain} />
```

Any running text from content: `explain`, `work`, `whereItStands`. Sets the reading face at the reading measure.

### Stack, Cluster

```ts
export type Gap = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface StackProps {
  /** Spacing step between children: --sp-1 to --sp-7. Default 4 (1rem). */
  gap?: Gap;
  class?: string;
  children: ComponentChildren;
}

export interface ClusterProps {
  /** Spacing step between children. Default 2 (0.5rem). */
  gap?: Gap;
  /** Vertical alignment. Default 'center'. */
  align?: 'start' | 'center' | 'baseline' | 'end';
  /** Push the two ends apart. */
  spread?: boolean;
  class?: string;
  children: ComponentChildren;
}
```

```tsx
<Stack gap={5}>
  <SayIt text={c.sayIt} />
  <Cluster><Button variant="primary">Check</Button><Button variant="quiet">Skip for now</Button></Cluster>
</Stack>
```

`Stack` for a column with even gaps, `Cluster` for a row that wraps.

### Button

```ts
export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';

export interface ButtonProps {
  /** primary: the one obvious next action on a screen. secondary: other actions. quiet: low-key actions inside text or rows. danger: destructive. */
  variant?: ButtonVariant;            // default 'secondary'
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
```

```tsx
<Button variant="primary" href={href('learn', c.id)}>Learn this</Button>
<Button icon="shuffle" onClick={start}>Mixed quiz</Button>
```

One `primary` per screen. Labels say what happens ("Start review", "Save note"), in sentence case.

### IconButton

```ts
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
```

```tsx
<IconButton icon={starred ? 'star-filled' : 'star'} label={starred ? 'Remove star' : 'Star this concept'} pressed={starred} onClick={() => toggleStar(c.id)} />
```

For actions whose icon is unmistakable (close, star, more). Otherwise use a `Button` with words.

### Chip

```ts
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
```

```tsx
<Chip selected={tier === 'core'} onClick={() => setTier('core')}>Core</Chip>
```

A small tappable pill: a filter, a concept tag you can follow, a suggestion.

### Tag

```ts
export type Tone = 'neutral' | 'accent' | 'highlight' | 'right' | 'wrong' | 'caution';

export interface TagProps {
  tone?: Tone;
  /** Tints the tag with a strand's hue (overrides tone). */
  strand?: string;
  children: ComponentChildren;
}
```

```tsx
<Tag tone="right">right</Tag> <Tag strand={c.strand}>{strandShort(c.strand)}</Tag>
```

A small mono label that does nothing when pressed. If it can be pressed, it is a `Chip`.

### Segmented

```ts
export interface SegmentedOption<T extends string> { value: T; label: string; icon?: IconName; }

export interface SegmentedProps<T extends string> {
  /** Accessible name for the group. */
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Stretch across the container with equal segments. */
  block?: boolean;
}
```

```tsx
<Segmented label="View" options={[{ value: 'map', label: 'Map' }, { value: 'list', label: 'List' }]} value={view} onChange={setView} />
```

A switch between two to four views or modes of the same thing. Arrow keys move. For the nine strands use `StrandTabs`.

### Toggle

```ts
export interface ToggleProps {
  label: string;
  /** A line under the label saying what the setting does. */
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}
```

```tsx
<Toggle label="Ask how sure I am" hint="Before each answer is revealed." checked={prefs.confidenceChecks} onChange={(v) => setPrefs({ confidenceChecks: v })} />
```

An on/off setting that takes effect at once. The whole row is the target.

### InlineConfirm

```ts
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
```

```tsx
<InlineConfirm label="Delete note" icon="trash" onConfirm={() => { deleteFieldNote(n.id); toast('Note deleted', { kind: 'done' }); }} />
```

Every destructive action. The button turns into "Really delete? Yes, delete / No, keep it" in place; focus goes to
No; Escape cancels. For something that needs explaining first (reset everything), use a `Sheet`.

### TextInput

```ts
export interface TextInputProps {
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
```

```tsx
<TextInput label="Title" hint="The talk or reading this note is about." value={title} onInput={setTitle} />
```

### TextArea

```ts
export interface TextAreaProps {
  label: string; hideLabel?: boolean; hint?: string; error?: string; id?: string;
  placeholder?: string; disabled?: boolean; lang?: string;      // as TextInput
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
```

```tsx
<TextArea label="In your own words" hint="Explain it as you would to a student." count value={text} onInput={setText} aside={<DictateButton … />} />
```

Grows with its content (up to 70% of the screen, then scrolls). Ids are stable across renders.

### RadioCards

```ts
export interface RadioCardOption<T extends string | number> {
  value: T;
  label: string;
  /** A second line saying what choosing this means. */
  hint?: string;
  icon?: IconName;
  /** Tints the card's mark with a strand hue. */
  strand?: string;
}

// Shared:
//   legend: string            the question, rendered as the group's legend
//   hideLegend?: boolean
//   hint?: string
//   options: RadioCardOption<T>[]
//   columns?: 1 | 2 | 3       columns on wide containers; phones get one (default 1)
//   compact?: boolean         short options (5, 10, 20 minutes): smaller cards, side by side even on phones

export interface RadioCardsSingleProps<T> { multiple?: false; value: T | null; onChange: (value: T) => void; }
export interface RadioCardsMultiProps<T>  { multiple: true;   value: T[];      onChange: (value: T[]) => void; }
```

```tsx
<RadioCards<5 | 10 | 20> legend="How long do you have on a usual day?" compact
  options={[{ value: 5, label: '5 min' }, { value: 10, label: '10 min' }, { value: 20, label: '20 min' }]}
  value={prefs.minutes} onChange={(minutes) => setPrefs({ minutes })} />

<RadioCards<Goal> legend="What do you want from this?" multiple columns={2}
  options={[{ value: 'explain', label: 'Explain ideas to students', hint: 'Two plain sentences for any core idea.' }, …]}
  value={prefs.goals} onChange={(goals) => setPrefs({ goals })} />
```

Large tappable options for onboarding and preferences. Real radio or checkbox inputs underneath, so the keyboard
works as expected. Not for answer choices in questions: those belong to the item player.

### Meter

```ts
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
```

```tsx
<Meter value={p.learned} max={p.total} label="Teaching" valueText={`${p.learned} of ${p.total}`} tone="strand" strand="teaching" size="sm" />
```

### Ring

```ts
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
```

```tsx
<Ring value={all.score} label="The field so far" />
<Ring value={0.25} label="Society" tone="strand" strand="society" size={56}>4/16</Ring>
```

Progress with a number in it. One or two per screen at most; for rows of progress use `Meter`.

### EmptyState

```ts
export interface EmptyStateProps {
  /** What will appear here. */
  title: string;
  /** How to start. One or two sentences. */
  body: ComponentChildren;
  /** Usually one Button. */
  action?: ComponentChildren;
  icon?: IconName;
}
```

```tsx
<EmptyState icon="note" title="No field notes yet" body="After a talk or a reading, write what you heard and tag the concepts it touched." action={<Button variant="primary" icon="plus">Write a note</Button>} />
```

Whenever a list or panel has nothing in it yet. Say what will appear and how to start. Never scold.

### StatLine

```ts
export interface StatLineProps {
  label: string;
  value: ComponentChildren;
  /** A few words after the value, e.g. "of 64". */
  note?: ComponentChildren;
  /** 'row' (default): label left, value right on one ruled line. 'stack': big value over a small label. */
  layout?: 'row' | 'stack';
}
```

```tsx
<Stack gap={1}>
  <StatLine label="Questions answered" value={128} />
  <StatLine label="Sure and right" value="82%" note="of 61" />
</Stack>
<div class="ui-stat-grid"><StatLine layout="stack" label="due today" value={12} /></div>
```

### SaveStatus

```ts
export interface SaveStatusProps { class?: string; }
```

```tsx
<SaveStatus />
```

Reads `store.saving` and says "Saved on this device", "Saving…", "Saved to your Claude account" or "Not synced,
will retry". When the browser refuses local storage and there is no account store (`store.deviceStorage` is
false), it says "Not saved in this browser" instead of claiming the device. The shell already shows it (rail,
phone masthead). Use it again on the backup page.

### Sheet

```ts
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
```

```tsx
const [open, setOpen] = useState(false);
<Button onClick={() => setOpen(true)}>Reset all progress</Button>
<Sheet open={open} onClose={() => setOpen(false)} title="Reset all progress" lede="This clears every card, note and setting on this device."
  footer={<><Button onClick={() => setOpen(false)}>Keep everything</Button><Button variant="danger" onClick={reset}>Reset</Button></>}>
  <Prose paragraphs={['Save a backup first if you might want this back.']} />
</Sheet>
```

A modal on the native `<dialog>`: focus is trapped, the page behind is inert, Escape and a click on the scrim call
`onClose`, focus returns to whatever opened it. Children mount only while open. Render it anywhere in your screen.

### toast, ToastHost

```ts
export type ToastKind = 'info' | 'done' | 'caution';

export interface ToastOptions {
  /** 'info' (default), 'done' for a finished action, 'caution' for something that did not work. */
  kind?: ToastKind;
  /** Milliseconds on screen. Default 4200; cautions stay 7000. */
  duration?: number;
  /** One action, e.g. Undo. The toast closes when it is used. */
  action?: { label: string; onClick: () => void };
}

export function toast(message: string, opts?: ToastOptions): number;   // returns an id
export function dismissToast(id: number): void;
```

```tsx
toast('Note saved', { kind: 'done' });
toast('The backup file could not be read. Choose a file saved from this app.', { kind: 'caution' });
```

The shell mounts `<ToastHost />` once; screens only call `toast()`. Use the same word as the button that caused it
("Save note" then "Note saved"). At most three show at once.

### StrandMark

```ts
export interface StrandMarkProps {
  strand: StrandId;
  /** 'sm': a bare 14px glyph for rows and inline text. 'md' (default): a 24px tile. 'lg': a 40px tile for headers. */
  size?: 'sm' | 'md' | 'lg';
  /** Show the strand's short name beside the mark. */
  label?: boolean;
  /** Hide from screen readers (when the strand is already named in nearby text). */
  decorative?: boolean;
}
```

```tsx
<StrandMark strand={c.strand} size="sm" label />
```

Wherever a strand is shown. Each strand has its own shape, so it reads without color: learning rising bars,
learner a disc, teaching a triangle, system square brackets around a dot, society three discs, multilingual two
overlapping rings, assessment a checked box, research a ring around a point, technology angle brackets.
Helpers: `strandShort(id)` ("Learning") and `strandTitle(id)` ("How languages are learned").

### StrandTabs

```ts
export interface StrandTabsProps {
  /** Accessible name. Default "Strands". */
  label?: string;
  /**
   * 'strip' (default): tabs in a row along the top edge of what they control; scrolls sideways on phones.
   * 'index': the nine strands stacked as a thumb index down the page edge, each with its title and question.
   */
  layout?: 'strip' | 'index';
  /** The selected strand, or null for none. */
  value?: StrandId | null;
  /** Navigation: each tab is a link. Give this OR onChange. */
  hrefFor?: (strand: StrandId) => string;
  /** Filter: each tab is a toggle button. Called with null when the selected tab is pressed again or "All" is chosen. */
  onChange?: (strand: StrandId | null) => void;
  /** Filter strips only: adds a first tab with this label that clears the filter, e.g. "All". */
  allLabel?: string;
  /** A short note per strand in the mono face: a count, "4 of 12". */
  notes?: Partial<Record<StrandId, ComponentChildren>>;
  /** Which strands, in what order. Default: all nine in the field's order. */
  strands?: readonly StrandId[];
  /** Index layout only: the line under each title. Default 'question'. */
  detail?: 'question' | 'blurb' | 'none';
}
```

```tsx
// Navigation between strand pages (the current one stands taller and joins the page)
<StrandTabs value={strand.id} hrefFor={(id) => href('strand', id)} />

// A filter over a list
<StrandTabs value={filter} onChange={setFilter} allLabel="All" notes={counts} />

// The map: the thumb index
<StrandTabs layout="index" hrefFor={(id) => href('strand', id)} notes={{ learning: '2/12' }} />
```

The signature element. Use the strip directly above the content it switches or filters; use the index as the map
of the field. Do not rebuild strand navigation any other way.

### MasteryMark

```ts
export interface MasteryMarkProps {
  mastery: Mastery;          // 'new' | 'learning' | 'familiar' | 'solid'
  /** Show the word beside the mark. */
  label?: boolean;
  /** Pixel size of the mark. Default 16. */
  size?: number;
}
```

```tsx
<MasteryMark mastery={conceptMastery(ix, s, c.id, today)} label />
```

Four states told apart by form: dashed outline (new), half-filled (learning), three-quarter (familiar), full disc
with a check (solid). `MASTERY_LABEL` maps each state to its word.

### ConceptRow

```ts
export interface ConceptRowProps {
  concept: Concept;
  /** From conceptMastery(). Omit to show no mastery mark. */
  mastery?: Mastery;
  /** Show the strand's mark and short name. Leave off inside a single strand's page. */
  showStrand?: boolean;
  /** Where the row goes. Default: the concept's entry (#c-<id>). */
  href?: string;
  /** A few words at the end of the meta line, e.g. "due today". */
  note?: ComponentChildren;
}
```

```tsx
<ul class="ui-rows">
  {concepts.map((c) => <li key={c.id}><ConceptRow concept={c} mastery={conceptMastery(ix, s, c.id, today)} showStrand /></li>)}
</ul>
```

The standard way a concept appears in any list, anywhere. The whole row is one link.

### ConceptLink

```ts
export interface ConceptLinkProps {
  /** Concept id. */
  id: string;
  /** Link text. Default: the concept's title. */
  children?: ComponentChildren;
}
```

```tsx
See also <ConceptLink id="interaction-hypothesis" />.
```

A concept named inside a sentence. Unknown ids render as plain text.

### PersonChip

```ts
export interface PersonChipProps {
  /** A Person, or a full name as concepts and debates list them. Names without an entry render as plain text chips. */
  person: Person | string;
}
```

```tsx
<Cluster>{c.people?.map((name) => <PersonChip key={name} person={name} />)}</Cluster>
```

### SourceList

```ts
export interface SourceListProps { sources: Source[]; }
```

```tsx
<Section title="Sources"><SourceList sources={c.sources} /></Section>
```

Set like a reference list, with a link out when a source has a stable URL. Every concept and debate shows its sources.

### TermList

```ts
export interface TermListProps {
  terms: { term: string; def: string; concept?: string }[];
  /** Link each term to the concept that defines it (when `concept` is present). */
  link?: boolean;
}
```

```tsx
<TermList terms={c.terms ?? []} />
<TermList link terms={ix.glossary} />
```

Run-in dictionary entries: bold headword, definition following on.

### Highlight

```ts
export interface HighlightProps { children: ComponentChildren; }
```

```tsx
<p class="u-read"><Highlight>{c.gist}</Highlight></p>
```

The highlighter stroke. One per screen, on the gist or the single phrase that matters. Not for emphasis in general.

### ExampleBlock

```ts
export interface ExampleBlockProps {
  /** Default "Example". */
  label?: string;
  /** The example text, or richer content. */
  children: ComponentChildren;
}
```

```tsx
<ExampleBlock>{c.example}</ExampleBlock>
```

A concrete case set as a field note on ruled paper. For `example` fields and for the learner's own field notes shown in passing.

### SayIt

```ts
export interface SayItProps {
  /** Words to say out loud. Quotation marks are added. */
  text: string;
  /** Default "Say it to a student". */
  label?: string;
  /** A control beside the label, e.g. a listen button. */
  action?: ComponentChildren;
}
```

```tsx
<SayIt text={c.sayIt} action={<ListenButton text={c.sayIt} />} />
```

### Callout

```ts
export type CalloutKind = 'note' | 'hawaii' | 'manoa' | 'myth' | 'caution';

export interface CalloutProps {
  /** note: an aside. hawaii: a genuine local connection. manoa: a link to the university's faculty, department or research. myth: a wrong belief and its correction. caution: a limit or risk. */
  kind: CalloutKind;
  /** Default depends on kind: "Note", "In Hawaiʻi", "At Mānoa", "Common myth", "Take care". */
  title?: string;
  children: ComponentChildren;
}
```

```tsx
{c.hawaii ? <Callout kind="hawaii">{c.hawaii}</Callout> : null}
{c.manoa ? <Callout kind="manoa">{c.manoa}</Callout> : null}
<Callout kind="myth"><p>{m.myth}</p><p><strong>In fact.</strong> {m.reality}</p></Callout>
```

A string child becomes a paragraph. `hawaii` only when content has a real `hawaii` field, `manoa` only for a real `manoa` field (or the Mānoa note on a person's page). Both use the same colors; `manoa` has the book icon.

### AudienceNote

```tsx
<AudienceNote />            // or <AudienceNote class="today-welcome__audience" /> for spacing from an area sheet
```

One small muted line with an info icon: "This is an advisor's study tool. If you are a student with a question about your
own plan, contact Second Language Studies (SLS) advising. Nothing you type here is sent to the department." The link goes
to the department's Contact Us page (`SLS_ADVISING` in `src/lib/official.ts`) in a new tab. Used on Welcome, the desk and
a desk question, where a student could take the guide for a way to ask the department something.

## Copy rules

They apply to every word a person reads, including labels, toasts and empty states.

- Plain and direct. Short sentences. Sentence case everywhere, including buttons and headings.
- **Never an em dash.** Use a comma, a period or parentheses. En dashes are fine in number ranges.
- No exclamation marks. No emoji. No arrows in button or link text (use `iconAfter`).
- Hawaiian orthography is always correct: Hawaiʻi (ʻokina is U+02BB), Mānoa, ʻŌlelo Hawaiʻi. "Hawaiian" takes no ʻokina.
- American spelling. Spell out "Second Language Studies" before using "SLS".
- A button says what it does ("Start review"), and the toast uses the same word ("Review finished").
- Errors say what happened and how to fix it. They do not apologize and are never vague.
- Empty states say what will appear and how to start.
- No guilt: no broken streaks, no red badges, no "you missed". Counts are information.
- Lists of small facts are joined with commas ("12 due, about 6 min"), not middle dots.

## Seams for later files

These are owned by another engineer and do not exist yet: `ItemPlayer.tsx`, `ConfidenceCheck.tsx`, `AskClaude.tsx`,
`FeedbackCard.tsx`, `ListenButton.tsx`, `DictateButton.tsx`, `SearchPalette.tsx`. What is ready for them:

- **Search.** `src/ui/search-state.ts` exports `searchOpen` (a signal), `openSearch()` and `closeSearch()`. The
  shell's search button, `/` and Cmd/Ctrl+K call `openSearch()`; Escape calls `closeSearch()`. Until the palette
  exists nothing listens. `SearchPalette` should render when `searchOpen.value` is true, and is mounted in
  `src/app.tsx` at the comment marked `SEAM`.
- **Listen and dictate.** `SayIt` has an `action` slot and `TextArea` an `aside` slot for these buttons. Icons
  `speaker`, `stop` and `mic` exist.
- **Claude features.** Use the `sparkle` icon and nothing else to mark them. `Callout`, `Tag` (tones `right`,
  `wrong`, `caution`) and the semantic tokens are what a feedback card should be built from.
- **Item player.** Semantic tokens (`--right-*`, `--wrong-*`) mark answers. `--dur-reveal` and `--ease-out` are
  set aside for the answer reveal, the app's one considered motion. `useFocusBar` reports progress to the shell.
- Add new shared components to `src/ui/index.ts`, style them in a `ui-` stylesheet under `src/styles`, import that
  sheet in `src/main.tsx`, and add them to this file and to the gallery.

## Learning components

The interactive pieces every learning screen shares. All exported from `'../../ui'`. Each one imports its own
stylesheet (`ui-item.css`, `ui-assist.css`, `ui-search.css`), so there is nothing to add to `main.tsx`.
These replace the first four seams listed above: the files now exist.

### ItemPlayer

```ts
export interface ItemResult {
  correct: boolean | 'partial';
  /** Present only when the confidence check was asked. */
  sure?: boolean;
  /** Present only for recall items, where the learner grades themselves. */
  grade?: Grade;
  /** Seconds from the item appearing to the answer being given. */
  secs: number;
}

export interface ItemPlayerProps {
  item: Item;
  /** 'practice' (default) marks the answer. 'pretest' is a first guess: nothing is called wrong and confidence is not asked. */
  mode?: 'practice' | 'pretest';
  /** Ask "How sure are you?" before the reveal (auto-marked types, practice mode only). */
  confidenceChecks?: boolean;
  /** Seed for the order of choices. Default: the item id plus today's date, so a card looks the same all day. */
  seed?: string;
  /** Called once, when the learner continues past the reveal (or grades a recall item). */
  onDone(result: ItemResult): void;
}
```

```tsx
// In a session: the result goes straight to the session.
const item = current();
{item ? (
  <ItemPlayer item={item} confidenceChecks={state.value.prefs.confidenceChecks} onDone={(r) => answer(r)} />
) : null}

// A lesson's first guess: nothing is marked, nothing is scheduled.
<ItemPlayer item={first} mode="pretest" onDone={() => setStep('read')} />
```

Renders and marks all six item types with `lib/grade`. You give it an item and it does the rest: the question,
the answer controls, the optional confidence check, the reveal and Continue.

- **Flow.** Auto-marked types (mcq, tf, cloze, match, order): answer, then the confidence check if asked for,
  then the reveal (icon, word and color; the right answer; the item's `why`), then Continue. Recall: an optional
  text box, Show answer, the model answer with its points to tick, then four self-grade buttons that finish the
  item. `onDone` fires once, on Continue or on the self-grade.
- **Keys.** 1 to 4 pick a choice or a self-grade, T and F answer true or false, S and N answer the confidence
  check, Space (or Enter) shows a recall answer, Enter continues. Shortcuts stand down while the learner is
  typing, when a modifier key is held, and while a dialog (a `Sheet`, the search palette) is open.
- **State.** Everything resets when `item.id` changes; you do not need a `key`. The result's `secs` is the time
  from the item appearing to the answer, at least 1.
- **Results.** `sure` is only present when the check was asked. Pressing "Show the answer" on a cloze item counts
  as not sure and is not asked. Recall results carry `grade` (again, hard, good, easy from "Missed it", "Partly",
  "Got it", "Easy"). Pass the result to `session.answer()` as it is.
- **Pretest.** The verdict reads "Here is the idea", a wrong pick is labeled "Your guess", and no wrong styling
  appears anywhere. A pretest recall item ends with Continue and reports `correct: false` with no grade; that
  only means "seen". Do not schedule from pretest results.
- **Width.** The player keeps to the reading measure. Put it straight inside `Page`; give it nothing to its side.
- **Focus.** A new item takes focus on its question (the blank, for cloze) when focus would otherwise be lost.
  The reveal moves focus to Continue; the result is announced in a polite live region.
- Scenario multiple choice shows the situation apart as "The case" when the stem ends in a separate question.
- The reveal is the app's one considered motion: a wash drawn across the right answer, the verdict written with a
  pen stroke, the explanation settling under it. It is instant with reduced motion and with `prefs.calm`.

### ConfidenceCheck

```ts
export interface ConfidenceCheckProps {
  /** Called once with the learner's answer. */
  onAnswer(sure: boolean): void;
  /** Move focus to the question when it appears. Default true. */
  autoFocus?: boolean;
}
```

```tsx
<ConfidenceCheck onAnswer={(sure) => reveal(sure)} />
```

"How sure are you?" with "Sure" and "Not sure" (keys S and N). `ItemPlayer` already shows it when
`confidenceChecks` is set; use it directly only for something the player does not cover. Ask it after the answer
is chosen and before anything is revealed. Focus lands on the question, not on a button, so a stray Enter cannot
answer for the learner.

### ListenButton

```ts
export interface ListenButtonProps {
  /** What to read aloud: one passage, or several read in order. */
  text: string | string[];
  /** The resting label. Default "Listen". */
  label?: string;
}
```

```tsx
<SayIt text={c.sayIt} action={<ListenButton text={c.sayIt} />} />
<ListenButton text={[c.gist, ...c.explain]} label="Listen to the entry" />
```

Renders nothing unless the host can read aloud (`can.speak`). One reading plays at a time across the page; the
button says "Stop" only while its own reading plays, and leaving the page stops it.

### DictateButton

```ts
export interface DictateButtonProps {
  /** Called with each finished phrase. Append it to the field's text. */
  onText(text: string): void;
  /** Called with the words heard so far in the current phrase, for a live preview. */
  onPartial?(text: string): void;
}
```

```tsx
<TextArea label="In your own words" value={text} onInput={setText}
  aside={<DictateButton onText={(t) => setText((text ? `${text} ` : '') + t)} />} />
```

Renders nothing unless the host can take dictation (`can.dictate`). The first press starts listening and the
second stops it. Phrases arrive one at a time through `onText`; you decide how to join them to what is there.

### FeedbackCard, AiNote

```ts
export interface FeedbackCardProps { feedback: TeachBackFeedback; }
```

```tsx
{fb.data ? <FeedbackCard feedback={fb.data} /> : null}
<AiNote />
```

`FeedbackCard` shows Claude's feedback on a teach-back or a desk answer: the level in words ("Not yet", "Partly
there", "Solid", "You could teach this") with a four-step scale, what you got, what to add, one correction if
there is one, and the next step. It ends with `AiNote`. `AiNote` is the standard line under anything Claude
wrote: "From Claude. It can be wrong; the sources on the entry are the authority." Use it under a fresh question
or concept suggestions too. It takes no props.

### AskClaude

```ts
export interface AskClaudeProps {
  /** The concept the conversation is about. Answers are grounded on its entry. */
  concept: Concept;
}
```

```tsx
<Section title="Go further"><AskClaude concept={concept} /></Section>
```

A short conversation about one concept, through `ai.askAbout`. Renders nothing unless Claude is available
(`can.ai`). Three openers, a text box (Enter sends, Shift+Enter makes a new line), the answer streaming in as
plain paragraphs, "Thinking…" until text arrives, Stop while it is generating, and a calm line when something
goes wrong. Nothing is sent until the learner presses an opener or Ask. The conversation lives in the component
only: it is gone when the page changes. The panel has its own heading ("Ask Claude"), so it does not need a
`Section` title that repeats it.

### useAiAction

```ts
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

export function useAiAction<A extends unknown[], T>(fn: (signal: AbortSignal, ...args: A) => Promise<T>): AiAction<A, T>;
```

```tsx
const fb = useAiAction((signal, text: string) => reviewTeachBack(concept, text, { signal }));

{can.value.ai ? (
  fb.status === 'thinking'
    ? <Cluster><span>Thinking…</span><Button icon="stop" onClick={fb.stop}>Stop</Button></Cluster>
    : <Button icon="sparkle" onClick={() => void fb.run(text)}>Get feedback</Button>
) : null}
{fb.error ? <p>{fb.error.message}</p> : null}
{fb.data ? <FeedbackCard feedback={fb.data} /> : null}
```

For one-shot Claude calls: teach-back feedback, desk feedback, a fresh question, concept suggestions. Your
function receives an `AbortSignal` first; pass it on as `{ signal }`. The call is aborted when the component
unmounts, never retries by itself, and a stop is not an error (`status` returns to `'idle'`). Only call `run`
from a click, and hide the control when `can.value.ai` is false.

### FilmPlayer

```ts
export interface FilmPlayerProps {
  film: Film;        // from filmFor(ix, 'pathway' | 'concept' | 'course', id) in lib/films.ts (a course id is its slug, 'sls-302')
  class?: string;
}
```

```tsx
const film = filmFor(ix, 'pathway', p.id);   // undefined when there is none; shown on both pages
{film ? <FilmPlayer film={film} /> : null}
```

A vertical (9:16) explainer film, poster first, with a play button named "Play the film: <title>, <length>".
Nothing loads before the press (`preload="none"`, no `src`); the press loads and plays it inline
(`playsinline`). Once started it shows its own controls along the bottom of the frame, not the browser's:
Play/Pause, a "Position in the film" slider (spoken as "0:12 of 0:45") and Mute (`aria-pressed`). Under the
frame: title, length, a Captions toggle (`aria-pressed`, on by default) and "Watch full screen". It pauses
when the page is left or the tab is hidden. Missing file or unsupported: "This film did not load." with Try
again. Offline: "This film needs a connection." A poster that does not load shows the title instead. The same
holds on the artifact page, where the film files are supporting files beside the page and the host may
block media.

Captions, on both pages, are drawn by the player: a text overlay just above its controls, inside the frame,
showing the cue active at the video's time (`captionAt(film.cues, t)` in `lib/films.ts`, followed on
`timeupdate`, `seeked` and every animation frame while playing). It is `aria-hidden`, since the narration is
the sound itself. The cues come from the bundle (`film.cues`), so no captions file is requested on either
page (the artifact host will not serve .vtt files). The same cues also go into a text track (`attachCues`,
`addTextTrack` + `VTTCue`) that is kept `hidden` while the overlay draws and `disabled` when captions are off;
it is switched to `showing` only while the browser presents the video element itself (picture in picture, or a
full screen the browser opened on the `<video>`), where the overlay cannot be seen. So captions are never drawn
twice. Only a plain-site film with no cues in the bundle falls back to `<track src=film.captions default>`
drawn by the browser.

Full screen is the player's own, so the captions and controls come with it. "Watch full screen" uses the
Fullscreen API on the frame (never the bare `<video>`) where `document.fullscreenEnabled` and
`requestFullscreen` allow it (`fullscreenRoute` in `lib/films.ts`); otherwise, and if that request is refused
(iPhone Safari has no element full screen; an iframe without `allow="fullscreen"` reports it disabled), the
frame is fixed over the viewport (`100dvh`, black, the film `object-fit: contain`, bars clear of the safe-area
insets), above the tab bar, with the page's scroll locked. Either way the frame becomes a `dialog`, focus moves
to its "Close full screen" button, Tab stays inside, a Captions toggle is there too, Escape closes (the browser
handles it on the API route), and closing restores scroll, layout (a spacer holds the frame's place) and focus
on "Watch full screen". The video carries `controlsList="nofullscreen"` and no native controls, so on an
iPhone there is no button that opens the system player (which would not show the overlay). Never autoplays;
the mute choice lasts while the app is open. The frame is at most `--film-max-h` tall (default `50vh`); set
that on a wrapper to change it. Styles in `ui-film.css`, imported by the component.

### SearchPalette

```tsx
<SearchPalette />   // mounted once, in src/app.tsx
openSearch();       // from anywhere
```

Search over everything through `lib/search`. The shell already mounts it and wires `/`, Cmd/Ctrl+K and the
search buttons; a screen only ever calls `openSearch()`. Results are grouped by kind with the strand mark where
there is one. Arrow keys move, Enter goes, Escape or a click outside closes. The query starts empty each time.
