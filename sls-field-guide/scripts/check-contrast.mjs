#!/usr/bin/env node
/**
 * Parses src/styles/tokens.css and asserts:
 *   - the three-block theme shape from docs/hosting-contract.md (every token first on bare :root;
 *     the two dark blocks redefine only existing tokens and are identical to each other);
 *   - WCAG contrast in BOTH themes: text pairs at least 4.5:1, large text and interface marks at least 3:1.
 *
 * Run: node scripts/check-contrast.mjs        (exit code 1 on any failure)
 *      node scripts/check-contrast.mjs -v     (print every ratio)
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../src/styles/tokens.css', import.meta.url));
const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const verbose = process.argv.includes('-v');

/** Read the declarations of the block that starts at the first `{` after `selector`. */
function block(selector, from = 0) {
  const at = css.indexOf(selector, from);
  if (at < 0) throw new Error(`tokens.css: block not found: ${selector}`);
  const open = css.indexOf('{', at);
  const close = css.indexOf('}', open);
  const out = {};
  for (const m of css.slice(open + 1, close).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

const light = block(':root {');
const mediaAt = css.indexOf('@media (prefers-color-scheme: dark)');
if (mediaAt < 0) throw new Error('tokens.css: missing @media (prefers-color-scheme: dark)');
const darkMedia = block(':root:not([data-theme="light"])', mediaAt);
const darkAttr = block(':root[data-theme="dark"]');

const failures = [];
const fail = (msg) => failures.push(msg);

// ── Shape ──
for (const k of Object.keys(darkMedia)) if (!(k in light)) fail(`shape: ${k} is set in the dark media block but not on bare :root`);
for (const k of Object.keys(darkAttr)) if (!(k in light)) fail(`shape: ${k} is set in [data-theme="dark"] but not on bare :root`);
for (const k of new Set([...Object.keys(darkMedia), ...Object.keys(darkAttr)])) {
  if (darkMedia[k] !== darkAttr[k]) fail(`shape: ${k} differs between the two dark blocks (${darkMedia[k]} vs ${darkAttr[k]})`);
}
const isColor = (v) => /^#|^rgb|^hsl|^oklch/.test(v);
for (const [k, v] of Object.entries(light)) {
  if (isColor(v) && !(k in darkAttr)) fail(`shape: color token ${k} has no dark value`);
}

// ── Contrast ──
function parseHex(v, name) {
  const m = /^#([0-9a-f]{6})$/i.exec(v ?? '');
  if (!m) throw new Error(`tokens.css: ${name} must be a 6-digit hex color to be checked (got ${v})`);
  return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
}
function luminance(rgb) {
  const [r, g, b] = rgb.map((u) => (u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const STRANDS = ['learning', 'learner', 'teaching', 'system', 'society', 'multilingual', 'assessment', 'research', 'technology'];
const SURFACES = ['--surface-page', '--surface-raised', '--surface-sunken', '--surface-overlay'];

/** [foreground, background, minimum] */
const pairs = [];
const text = (fg, bg) => pairs.push([fg, bg, 4.5]);
const mark = (fg, bg) => pairs.push([fg, bg, 3]);

for (const bg of SURFACES) {
  text('--ink-strong', bg);
  text('--ink-body', bg);
  text('--ink-muted', bg);
  text('--accent-ink', bg);
  mark('--line-strong', bg);
  mark('--focus', bg);
}
text('--ink-faint', '--surface-page');
text('--ink-faint', '--surface-raised');
text('--ink-faint', '--surface-overlay');
mark('--ink-faint', '--surface-sunken');

text('--on-accent', '--accent');
text('--on-accent', '--accent-hover');
text('--accent-ink', '--accent-wash');
text('--ink-strong', '--accent-wash');
text('--ink-body', '--accent-wash');
mark('--accent', '--surface-page');
mark('--accent', '--surface-raised');

text('--on-hl', '--hl');
text('--ink-body', '--hl-wash');
text('--ink-strong', '--hl-wash');
text('--hl-ink', '--surface-page');
text('--hl-ink', '--surface-raised');
text('--hl-ink', '--hl-wash');

for (const s of ['right', 'wrong', 'caution']) {
  text(`--${s}-ink`, '--surface-page');
  text(`--${s}-ink`, '--surface-raised');
  text(`--${s}-ink`, `--${s}-wash`);
  text('--ink-body', `--${s}-wash`);
  mark(`--${s}-line`, '--surface-page');
  mark(`--${s}-line`, '--surface-raised');
}

for (const s of STRANDS) {
  text(`--strand-${s}-ink`, '--surface-page');
  text(`--strand-${s}-ink`, '--surface-raised');
  text(`--strand-${s}-ink`, '--surface-sunken');
  text(`--strand-${s}-ink`, `--strand-${s}-wash`);
  text('--ink-strong', `--strand-${s}-wash`);
  text('--ink-body', `--strand-${s}-wash`);
  mark(`--strand-${s}`, '--surface-page');
  mark(`--strand-${s}`, '--surface-raised');
}

for (const m of ['new', 'learning', 'familiar', 'solid']) {
  mark(`--mastery-${m}`, '--surface-page');
  mark(`--mastery-${m}`, '--surface-raised');
}

let checked = 0;
for (const [themeName, theme] of [['light', light], ['dark', { ...light, ...darkAttr }]]) {
  for (const [fg, bg, min] of pairs) {
    const r = ratio(parseHex(theme[fg], fg), parseHex(theme[bg], bg));
    checked++;
    const line = `${themeName.padEnd(5)} ${fg} on ${bg}: ${r.toFixed(2)} (needs ${min})`;
    if (r < min) fail(`contrast: ${line}`);
    else if (verbose) console.log(`ok    ${line}`);
  }
}

if (failures.length) {
  for (const f of failures) console.error(`FAIL  ${f}`);
  console.error(`\n${failures.length} problem(s) in src/styles/tokens.css`);
  process.exit(1);
}
console.log(`tokens.css: theme shape ok, ${checked} contrast pairs pass in light and dark.`);
