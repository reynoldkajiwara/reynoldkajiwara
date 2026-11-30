#!/usr/bin/env node
/**
 * Wraps the Vite build twice. Run after `vite build`, which leaves dist/app.js (one classic
 * script), dist/app.css and dist/content.json.
 *
 *   dist/index.html  a complete document, for any static host or `npm run preview`
 *   dist/page.html   the claude.ai artifact page: a FRAGMENT (the host supplies doctype, html,
 *                    head and body), with the stylesheet inlined. See docs/hosting-contract.md.
 *
 * Publish page.html with app.js, content.json and the film files (below) beside it.
 *
 * Films: every file content.json's films name is copied from media/films/ to dist/films/ (plus an
 * <id>.srt beside it when there is one). Both pages show films: the plain site from dist/films/, the
 * artifact page from the same files published as supporting files at films/<id>.mp4|.jpg. The artifact
 * needs no .vtt or .srt: its host will not serve .vtt, so the page shows captions from the cues in
 * content.json and never requests a captions file (the plain site does the same; its .vtt is a fallback).
 */
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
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

// ── films: media/films/<file> -> dist/films/<file>, only the files the bundle names ──
const MEDIA_FILMS = join(ROOT, 'media', 'films');
const DIST_FILMS = join(DIST, 'films');
rmSync(DIST_FILMS, { recursive: true, force: true });
const bundledFilms = JSON.parse(readFileSync(join(DIST, 'content.json'), 'utf8')).films ?? [];
let filmBytes = 0;
const filmFiles = new Set();
for (const f of Array.isArray(bundledFilms) ? bundledFilms : []) {
  for (const k of ['src', 'captions', 'poster']) {
    const rel = String(f?.[k] ?? '').split('?')[0];
    if (!/^films\/[a-z0-9][a-z0-9-]*\.(mp4|vtt|jpg)$/.test(rel)) fail(`film ${f?.id}: ${k} "${f?.[k]}" is not a films/ path.`);
    filmFiles.add(rel.slice('films/'.length));
  }
  if (typeof f?.id === 'string' && existsSync(join(MEDIA_FILMS, `${f.id}.srt`))) filmFiles.add(`${f.id}.srt`);
}
for (const name of filmFiles) {
  const from = join(MEDIA_FILMS, name);
  if (!existsSync(from)) fail(`media/films/${name} is named in content/films.json but is not there.`);
  mkdirSync(DIST_FILMS, { recursive: true });
  copyFileSync(from, join(DIST_FILMS, name));
  filmBytes += statSync(from).size;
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

// ── the installable web app: plain site only, never the artifact ──
// Theme colors come from the tokens (page paper, light and dark), so the status bar matches the page.
const tokens = readFileSync(join(ROOT, 'src', 'styles', 'tokens.css'), 'utf8');
const lightBlock = tokens.slice(tokens.indexOf(':root {'), tokens.indexOf('\n@media'));
const darkBlock = tokens.slice(tokens.lastIndexOf(':root[data-theme="dark"]')); // the last one: the first mention is in the header comment
const tokenIn = (block, name) => new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{3,8})`).exec(block)?.[1];
const PAPER_LIGHT = tokenIn(lightBlock, 'surface-page');
const PAPER_DARK = tokenIn(darkBlock, 'surface-page');
if (!PAPER_LIGHT || !PAPER_DARK) fail('could not read --surface-page (light and dark) from src/styles/tokens.css.');

const pwaFiles = ['sw.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/favicon-32.png'];
for (const f of pwaFiles) {
  if (!existsSync(join(DIST, f))) fail(`dist/${f} is missing. It comes from public/ (icons: scripts/make-icons.mjs).`);
}
// The manifest's colors follow the tokens.
const manifest = JSON.parse(readFileSync(join(DIST, 'manifest.webmanifest'), 'utf8'));
manifest.background_color = PAPER_LIGHT;
manifest.theme_color = PAPER_LIGHT;
manifest.name = APP_TITLE;
manifest.short_name = APP_NAME;
writeFileSync(join(DIST, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');

// The service worker's cache is named for this build: the content version plus a hash of the code.
const contentVersion = String(JSON.parse(readFileSync(join(DIST, 'content.json'), 'utf8')).version ?? 'dev').replace(/[^\w.-]/g, '');
const codeHash = createHash('sha256').update(js).update(css).digest('hex').slice(0, 10);
const SW_VERSION = `${contentVersion}-${codeHash}`;
const sw = readFileSync(join(DIST, 'sw.js'), 'utf8');
if (!sw.includes('__AO_VERSION__')) fail('dist/sw.js has no __AO_VERSION__ placeholder to stamp.');
writeFileSync(join(DIST, 'sw.js'), sw.replace(/__AO_VERSION__/g, SW_VERSION));

// Home Screen tags. <meta name="ao-standalone"> is what lets the app register the service worker:
// it is written into index.html only, so the artifact page never registers one (hosting contract).
const pwaHead = [
  `<meta name="ao-standalone" content="${SW_VERSION}">`,
  `<meta name="apple-mobile-web-app-capable" content="yes">`,
  `<meta name="mobile-web-app-capable" content="yes">`,
  `<meta name="apple-mobile-web-app-title" content="${esc(APP_NAME)}">`,
  `<meta name="apple-mobile-web-app-status-bar-style" content="default">`,
  `<meta name="theme-color" media="(prefers-color-scheme: light)" content="${PAPER_LIGHT}">`,
  `<meta name="theme-color" media="(prefers-color-scheme: dark)" content="${PAPER_DARK}">`,
  `<link rel="manifest" href="manifest.webmanifest">`,
  `<link rel="apple-touch-icon" href="icons/icon-180.png">`,
  `<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">`,
].join('\n');

// ── dist/index.html: a complete standalone document ──
const indexHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(APP_TITLE)}</title>
${pwaHead}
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
// The artifact page is not an installable app: no manifest, no service worker, no Home Screen tags.
const pwaLeak = /rel=["']?manifest|serviceWorker|sw\.js|ao-standalone|apple-mobile-web-app|apple-touch-icon/i.exec(pageHtml);
if (pwaLeak) fail(`page.html would contain "${pwaLeak[0]}"; Home Screen and offline support belong to index.html only.`);
if (!pageHtml.startsWith(`<title>${esc(APP_TITLE)}</title>`)) fail('page.html must start with the title.');
if ((pageHtml.match(/<style>/g) ?? []).length !== 1 || (pageHtml.match(/<\/style>/g) ?? []).length !== 1) {
  fail('page.html must contain exactly one style block.');
}

writeFileSync(join(DIST, 'index.html'), indexHtml);
writeFileSync(join(DIST, 'page.html'), pageHtml);

const kb = (f) => `${(statSync(join(DIST, f)).size / 1024).toFixed(1)} KB`;
console.log(
  `build-pages: index.html ${kb('index.html')}, page.html ${kb('page.html')} ` +
    `(with app.js ${kb('app.js')}, content.json ${kb('content.json')}); ${fontStylesheets.length} font stylesheet link(s); sw ${SW_VERSION}; ` +
    `${filmFiles.size ? `${filmFiles.size} film files (${(filmBytes / 1024 / 1024).toFixed(1)} MB) in dist/films` : 'no films'}.`,
);
