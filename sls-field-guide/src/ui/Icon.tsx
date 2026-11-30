/**
 * One icon component, one geometric set. 24 by 24 grid, 1.75 stroke, round caps and joins,
 * drawn with currentColor. Decorative by default (aria-hidden); pass `label` to give it a name.
 */

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

const rect = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;

const STAR = 'M12 3.6l2.55 5.3 5.85.8-4.25 4.05 1.02 5.8L12 16.8l-5.17 2.75 1.02-5.8L3.6 9.7l5.85-.8z';

/** Each icon: stroked path data, optionally filled path data. */
const ICONS = {
  // The five places
  today: { s: 'M3 18h18M7.5 18a4.5 4.5 0 0 1 9 0M12 7.5v2.3M5.3 11.3l1.6 1.6M18.7 11.3l-1.6 1.6' },
  field: { s: 'M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5zM9 4.5v13M15 6.5v13' },
  practice: { s: `${rect(8, 3.5, 12, 13.5, 2)}M5.5 8A2 2 0 0 0 4 10v8.5a2 2 0 0 0 2 2h7.5a2 2 0 0 0 1.9-1.4` },
  pathways: { s: 'M12 3.5V21M12 5h5.5l2 2.5-2 2.5H12M12 12H6.5l-2 2.5 2 2.5H12' },
  notebook: { s: `${rect(6.5, 3.5, 12.5, 17, 2)}M4 8h3.5M4 12h3.5M4 16h3.5M11.5 8.5h4` },

  // Moving about
  search: { s: `${circle(11, 11, 6.5)}M16 16l4.5 4.5` },
  close: { s: 'M6 6l12 12M18 6 6 18' },
  back: { s: 'M19.5 12h-15M10.5 6l-6 6 6 6' },
  forward: { s: 'M4.5 12h15M13.5 6l6 6-6 6' },
  'chevron-down': { s: 'M6 9.5l6 6 6-6' },
  'chevron-right': { s: 'M9.5 6l6 6-6 6' },
  'link-out': { s: 'M14 4.5h5.5V10M19.5 4.5 11 13M17.5 14v4.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1H10' },
  more: { f: `${circle(5.5, 12, 1.5)}${circle(12, 12, 1.5)}${circle(18.5, 12, 1.5)}` },

  // Marks
  check: { s: 'M5 12.5l4.5 4.5L19 7.5' },
  cross: { s: 'M7 7l10 10M17 7 7 17' },
  star: { s: STAR },
  'star-filled': { s: STAR, f: STAR },
  flag: { s: 'M6 21V4M6 4.5h11.5l-2.5 4 2.5 4H6' },
  target: { s: `${circle(12, 12, 8.5)}${circle(12, 12, 4.5)}`, f: circle(12, 12, 1.2) },
  info: { s: `${circle(12, 12, 8.5)}M12 11v5.5`, f: circle(12, 7.8, 1) },
  warning: { s: 'M12 4.5 20.5 19h-17zM12 10v4.5', f: circle(12, 16.6, 1) },

  // Things
  note: { s: 'M6.5 3.5h8l4 4v13h-12zM14.5 3.5v4h4M9.5 12h6M9.5 16h6' },
  book: { s: 'M12 6.5c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13' },
  clock: { s: `${circle(12, 12, 8.5)}M12 7.5V12l3 2` },
  calendar: { s: `${rect(4, 5.5, 16, 14.5, 2)}M4 10h16M8.5 3.5v4M15.5 3.5v4` },
  sliders: { s: `M4 7.5h8M18 7.5h2M4 16.5h2M12 16.5h8${circle(15, 7.5, 2.2)}${circle(9, 16.5, 2.2)}` },
  cloud: { s: 'M7.2 18.5a4.2 4.2 0 0 1-.7-8.35A5.8 5.8 0 0 1 17.8 11a3.75 3.75 0 0 1 .2 7.5z' },
  device: { s: `${rect(7, 3.5, 10, 17, 2)}M11 17.5h2` },
  place: { s: `M12 21c4-4.2 6-7.4 6-10.2A6 6 0 0 0 6 10.8C6 13.6 8 16.8 12 21z${circle(12, 10.5, 2)}` },

  // Sound and Claude
  mic: { s: `${rect(9, 3.5, 6, 10.5, 3)}M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21` },
  stop: { s: rect(6.5, 6.5, 11, 11, 1.5), f: rect(6.5, 6.5, 11, 11, 1.5) },
  speaker: { s: 'M4 9.5h3l5-4v13l-5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11' },
  sparkle: { s: 'M12 3.5c.7 4.7 3.3 7.3 8 8-4.7.7-7.3 3.3-8 8-.7-4.7-3.3-7.3-8-8 4.7-.7 7.3-3.3 8-8z' },

  // Actions
  shuffle: { s: 'M4 7h2.5c5 0 5.5 10 10.5 10H20M4 17h2.5c1.5 0 2.6-.9 3.5-2.200M13.5 9.200C14.4 7.9 15.5 7 17 7h3M17.5 4.5 20 7l-2.5 2.500M17.5 14.5 20 17l-2.5 2.5' },
  plus: { s: 'M12 5v14M5 12h14' },
  trash: { s: 'M4.5 7h15M9.5 7V4.500h5V7M6.5 7l1 13h9l1-13M10 11v5.500M14 11v5.5' },
  download: { s: 'M12 4v11M7.5 10.5 12 15l4.5-4.500M5 19.500h14' },
  upload: { s: 'M12 15V4M7.5 8.5 12 4l4.5 4.500M5 19.500h14' },
  sun: { s: `${circle(12, 12, 4)}M12 2.800v2M12 19.200v2M2.8 12h2M19.2 12h2M5.5 5.500l1.4 1.400M17.1 17.100l1.4 1.400M5.5 18.500l1.4-1.400M17.1 6.900l1.4-1.4` },
  moon: { s: 'M20 14.200A8.3 8.3 0 1 1 9.8 4a6.8 6.8 0 0 0 10.2 10.200z' },

  // Films
  play: { s: 'M8 5.5v13l10.5-6.5z', f: 'M8 5.5v13l10.5-6.5z' },
  pause: { s: 'M8.5 5.5v13M15.5 5.5v13' },
  'speaker-off': { s: 'M4 9.5h3l5-4v13l-5-4H4zM15.5 9.5l5 5M20.5 9.5l-5 5' },
  captions: { s: `${rect(3.5, 5.5, 17, 13, 2)}M10.5 10.2a2.2 2.2 0 1 0 0 3.6M17 10.2a2.2 2.2 0 1 0 0 3.6` },
  expand: { s: 'M4.5 9.5v-5h5M19.5 9.5v-5h-5M4.5 14.5v5h5M19.5 14.5v5h-5' },
  film: { s: `${rect(4.5, 3.5, 15, 17, 2)}M8 3.5v17M16 3.5v17M4.5 8h3.5M4.5 12h3.5M4.5 16h3.5M16 8h3.5M16 12h3.5M16 16h3.5` },
} as const;

export type IconName = keyof typeof ICONS;

export const ICON_NAMES = Object.keys(ICONS) as IconName[];

export interface IconProps {
  name: IconName;
  /** Pixel size of the square. Default 20. */
  size?: number;
  /** Accessible name. Omit for decorative icons (the usual case: the control carries the label). */
  label?: string;
  class?: string;
}

export function Icon({ name, size = 20, label, class: cls }: IconProps) {
  const icon = ICONS[name] as { s?: string; f?: string };
  return (
    <svg
      class={cls ? `ui-icon ${cls}` : 'ui-icon'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
      focusable="false"
    >
      {icon.f ? <path d={icon.f} fill="currentColor" stroke="none" /> : null}
      {icon.s ? <path d={icon.s} /> : null}
    </svg>
  );
}
