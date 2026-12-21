#!/usr/bin/env node
/**
 * Draws the Home Screen icons into public/icons/ from one SVG, rendered by Playwright's Chromium
 * (no image library). Run it again only when the design changes; the PNGs are committed.
 *
 *   NODE_PATH=$(npm root -g) node scripts/make-icons.mjs
 *
 * The design: the wordmark "Aʻo" (with a real ʻokina, U+02BB) in the reading face, Gentium Book Plus,
 * in page-paper color on the Mānoa green accent, with the ʻilima-gold highlighter stroke under it.
 * Colors are the light theme tokens in src/styles/tokens.css, read from that file.
 *
 *   icon-180.png           apple-touch-icon (iOS rounds the corners itself, so it is full bleed)
 *   icon-192.png, -512     manifest icons, purpose "any" (rounded square)
 *   icon-512-maskable.png  manifest icon, purpose "maskable" (the mark kept inside the central safe circle)
 *   favicon-32.png         browser tab
 */
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'icons');
const require = createRequire(import.meta.url);

function loadPlaywright() {
  const tries = ['playwright'];
  try {
    tries.push(join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright'));
  } catch {
    /* no npm */
  }
  for (const name of tries) {
    try {
      return require(name);
    } catch {
      /* try the next */
    }
  }
  console.error('make-icons: Playwright is not installed (npm i -g playwright && npx playwright install chromium).');
  process.exit(2);
}

const tokens = readFileSync(join(ROOT, 'src', 'styles', 'tokens.css'), 'utf8');
const light = tokens.slice(tokens.indexOf(':root {'), tokens.indexOf('\n@media'));
const token = (name) => {
  const m = new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{3,8})`).exec(light);
  if (!m) throw new Error(`make-icons: no light value for --${name} in tokens.css`);
  return m[1];
};
const ACCENT = token('accent');
const PAPER = token('surface-page');
const GOLD = token('hl');

/**
 * One icon as SVG on a 100-unit square. `inset` shrinks the mark toward the center (maskable),
 * `radius` rounds the tile (0 for full bleed).
 */
function svg({ inset = 0, radius = 0 }) {
  const s = 1 - inset * 2;
  const t = (v) => 50 + (v - 50) * s; // scale a coordinate toward the center
  const size = 46 * s;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
  <rect width="100" height="100" rx="${radius}" fill="${ACCENT}"/>
  <rect x="${t(21)}" y="${t(66)}" width="${58 * s}" height="${9 * s}" rx="${4.5 * s}" fill="${GOLD}" transform="rotate(-2 50 ${t(70)})"/>
  <text x="50" y="${t(61)}" text-anchor="middle" font-family="'Gentium Book Plus', 'Gentium Plus', 'Charis SIL', Georgia, 'DejaVu Serif', serif"
    font-weight="700" font-size="${size}" fill="${PAPER}" letter-spacing="-0.5">Aʻo</text>
</svg>`;
}

const ICONS = [
  { file: 'icon-180.png', px: 180, inset: 0, radius: 0 },
  { file: 'icon-192.png', px: 192, inset: 0, radius: 22 },
  { file: 'icon-512.png', px: 512, inset: 0, radius: 22 },
  { file: 'icon-512-maskable.png', px: 512, inset: 0.14, radius: 0 },
  { file: 'favicon-32.png', px: 32, inset: -0.08, radius: 18 },
];

const { chromium } = loadPlaywright();
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const icon of ICONS) {
  await page.setViewportSize({ width: icon.px, height: icon.px });
  await page.setContent(
    `<!doctype html><html><head>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gentium+Book+Plus:wght@700&display=block">
<style>html,body{margin:0;width:100%;height:100%;background:transparent}svg{display:block}</style></head>
<body>${svg(icon)}</body></html>`,
    { waitUntil: 'networkidle' },
  );
  const face = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.fonts.check('700 40px "Gentium Book Plus"', 'Aʻo') ? 'Gentium Book Plus' : 'fallback serif';
  });
  await page.screenshot({ path: join(OUT, icon.file), omitBackground: icon.radius > 0 });
  console.log(`make-icons: ${icon.file} (${icon.px}px, ${face})`);
}
await browser.close();
