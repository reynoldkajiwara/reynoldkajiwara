#!/usr/bin/env node
/**
 * Wraps the Vite build twice. Run after `vite build`, which leaves dist/app.js (one classic
 * script), dist/app.css and dist/content.json.
 *
 *   dist/index.html  a complete document, for any static host or `npm run preview`
 *   dist/page.html   the claude.ai artifact page: a FRAGMENT (the host supplies doctype, html,
 *                    head and body), with the stylesheet inlined. See docs/hosting-contract.md.
 *
 * Publish page.html with app.js and content.json beside it.
 */
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

function fail(message) {
  console.error(`build-pages: ${message}`);
  process.exit(1);
}

for (const f of ['app.js', 'app.css', 'content.json']) {
  if (!existsSync(join(DIST, f))) fail(`dist/${f} is missing. Run "vite build" first (npm run build does both).`);
}

const js = readFileSync(join(DIST, 'app.js'), 'utf8');
const css = readFileSync(join(DIST, 'app.css'), 'utf8');

// The page loads app.js as a classic script, so it must not be a module.
if (/^\s*(?:import|export)\s/m.test(js) || /\bimport\s*\(/.test(js) || /\bimport\.meta\b/.test(js)) {
  fail('dist/app.js contains module syntax. vite.config.ts must build one classic IIFE script.');
}
try {
  const content = JSON.parse(readFileSync(join(DIST, 'content.json'), 'utf8'));
  if (!Array.isArray(content.concepts) || content.concepts.length === 0) throw new Error('no concepts');
} catch (e) {
  fail(`dist/content.json is not a content bundle (${e.message}).`);
}

// ── names: one source of truth, src/lib/brand.ts ──
const brand = readFileSync(join(ROOT, 'src', 'lib', 'brand.ts'), 'utf8');
const constant = (name, fallback) => new RegExp(`${name}\\s*=\\s*'([^']+)'`).exec(brand)?.[1] ?? fallback;
const APP_NAME = constant('APP_NAME', 'Aʻo');
const APP_TITLE = constant('APP_TITLE', 'Aʻo Field Guide');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ── fonts: whatever Google Fonts tags the project's index.html carries ──
const sourceHtml = readFileSync(join(ROOT, 'index.html'), 'utf8');
const fontLinks = (sourceHtml.match(/<link\b[^>]*>/gis) ?? [])
  .filter((tag) => /fonts\.(?:googleapis|gstatic)\.com/i.test(tag))
  .map((tag) => tag.replace(/\s+/g, ' ').replace(/\s*\/?>$/, '>'));
const fontStylesheets = fontLinks.filter((tag) => /rel=["']?stylesheet/i.test(tag));
if (fontStylesheets.length === 0) {
  console.warn('build-pages: index.html has no Google Fonts stylesheet link, so the pages will use fallback fonts.');
}

// ── the first frame: what shows before the script has run, and in a thumbnail ──
// Preact replaces these nodes when the app renders. Colors come from the app's tokens on body.
const shell =
  `<div class="boot" role="status">` +
  `<p class="boot-name" lang="haw">${esc(APP_NAME)}</p>` +
  `<p class="boot-note">Opening your field guide…</p>` +
  `</div>`;
// Layout only, and only when the app's stylesheet does not style the shell itself.
const shellCss = /\.boot\b/.test(css)
  ? ''
  : '\n.boot{padding-block:18vh 0;padding-left:max(16px,env(safe-area-inset-left,0px));' +
    'padding-right:max(16px,env(safe-area-inset-right,0px));text-align:center}' +
    '.boot-name{margin:0;font-size:2rem;line-height:1.2}.boot-note{margin:.5rem 0 0}';

// ── dist/index.html: a complete standalone document ──
const indexHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(APP_TITLE)}</title>
${fontLinks.join('\n')}
<link rel="stylesheet" href="app.css">${shellCss ? `\n<style>${shellCss}\n</style>` : ''}
<script defer src="app.js"></script>
</head>
<body>
<div id="app">${shell}</div>
</body>
</html>
`;

// ── dist/page.html: the artifact fragment ──
// Order is part of the hosting contract: title, viewport-fit meta, font link, style, markup, script.
const inlineCss = (css + shellCss).replace(/<\/(style)/gi, '<\\/$1');
const pageHtml = `<title>${esc(APP_TITLE)}</title>
<meta name="claude:viewport-fit-sides" content="cover">
${fontStylesheets.join('\n')}
<style>
${inlineCss}
</style>
<div id="app">${shell}</div>
<script src="app.js"></script>
`;

// The fragment must stay a fragment, whatever the stylesheet or shell turn into later.
const forbidden = /<!doctype|<html[\s>]|<head[\s>]|<body[\s>]|<\/html>|<\/head>|<\/body>/i.exec(pageHtml);
if (forbidden) fail(`page.html would contain "${forbidden[0]}", which the artifact host does not allow in a page.`);
if (!pageHtml.startsWith(`<title>${esc(APP_TITLE)}</title>`)) fail('page.html must start with the title.');
if ((pageHtml.match(/<style>/g) ?? []).length !== 1 || (pageHtml.match(/<\/style>/g) ?? []).length !== 1) {
  fail('page.html must contain exactly one style block.');
}

writeFileSync(join(DIST, 'index.html'), indexHtml);
writeFileSync(join(DIST, 'page.html'), pageHtml);

const kb = (f) => `${(statSync(join(DIST, f)).size / 1024).toFixed(1)} KB`;
console.log(
  `build-pages: index.html ${kb('index.html')}, page.html ${kb('page.html')} ` +
    `(with app.js ${kb('app.js')}, content.json ${kb('content.json')}); ${fontStylesheets.length} font stylesheet link(s).`,
);
