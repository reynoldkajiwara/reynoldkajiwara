#!/usr/bin/env node
/*
 * Route smoke test. Builds nothing: point it at a built dist folder.
 *
 *   node tests/e2e/smoke.cjs [dist] [--shots <dir>] [--only <route,route>] [--verbose]
 *
 * For every route in src/lib/contract.ts (ids taken from dist/content.json), at 390x844 and 1280x800,
 * in light and dark, it checks: no console errors or unhandled rejections, exactly one h1, no sideways
 * scroll, nothing left under the tab bar at the end of the page. Unknown ids for every id route must
 * show a not-found state. Prints a pass/fail table and exits 1 on any failure.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

function loadPlaywright() {
  for (const name of ['playwright', '/opt/node-tools/node_modules/playwright']) {
    try { return require(name); } catch { /* try the next */ }
  }
  console.error('Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium');
  process.exit(2);
}

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : null; };
const shots = flag('--shots');
const only = flag('--only');
const verbose = args.includes('--verbose') ? (args.splice(args.indexOf('--verbose'), 1), true) : false;
const dist = path.resolve(args[0] || path.join(__dirname, '..', '..', 'dist'));
if (!fs.existsSync(path.join(dist, 'index.html')) || !fs.existsSync(path.join(dist, 'content.json'))) {
  console.error(`No built app in ${dist}. Run "npm run build" first.`);
  process.exit(2);
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
function serve(root) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(root, p);
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      fs.createReadStream(file).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve(server));
  });
}

/** Same algorithm as the router's cleanId, for course codes. */
const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯʻ'’‘`]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

function routeList(content) {
  const concept = content.concepts[0];
  const pathway = content.pathways[0];
  const plain = ['today', 'welcome', 'field', 'debates', 'timeline', 'people', 'courses', 'glossary', 'practice',
    'session', 'pathways', 'desk', 'notebook', 'notes', 'library', 'progress', 'prefs', 'about'];
  const withId = [
    `strand-${concept.strand}`, `c-${concept.id}`, `learn-${concept.id}`, `teach-${concept.id}`,
    `debate-${content.debates[0].id}`, `person-${content.people[0].id}`, `course-${slug(content.courses[0].code)}`,
    `path-${pathway.id}`, `ask-${content.scenarios[0].id}`,
    `drill-${concept.strand}`, `drill-${concept.id}`, 'drill-weak', 'drill-mixed', `drill-path-${pathway.id}`,
  ];
  const unknown = ['strand', 'c', 'learn', 'teach', 'debate', 'person', 'course', 'path', 'ask', 'drill']
    .map((p) => `${p}-no-such-thing-xyz`);
  return [
    ...plain.map((r) => ({ r, kind: 'plain' })),
    ...withId.map((r) => ({ r, kind: 'id' })),
    ...unknown.map((r) => ({ r, kind: 'unknown' })),
  ];
}

/** A learner who has finished Welcome, so `today` is Today. The `welcome` route is tested fresh. */
const SEED = (key) => { try { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ v: 1, prefs: { welcomed: true, at: Date.now() } })); } catch { /* fine */ } };

const NOT_FOUND = /not found|can.?t find|could not find|couldn.?t find|no such|is not in|isn.?t in|not in this|nothing here|no longer|does not exist|doesn.?t exist|not one we have|not here/i;

async function measure(page) {
  return page.evaluate(async () => {
    const de = document.documentElement;
    const h1s = [...document.querySelectorAll('h1')].map((h) => h.textContent.trim());
    window.scrollTo(0, de.scrollHeight);
    await new Promise((r) => setTimeout(r, 120));
    const bar = document.querySelector('.shell-tabbar');
    const barShown = bar && getComputedStyle(bar).display !== 'none';
    const barTop = barShown ? bar.getBoundingClientRect().top : null;
    let maxBottom = 0; let last = '';
    const main = document.getElementById('main');
    if (main) for (const el of main.querySelectorAll('*')) {
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const interactive = /^(A|BUTTON|INPUT|TEXTAREA|SELECT|IMG|SVG)$/i.test(el.tagName);
      if (!hasText && !interactive) continue;
      const b = el.getBoundingClientRect();
      if (b.width < 2 || b.height < 2) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.position === 'fixed' || el.closest('.u-visually-hidden')) continue;
      if (b.bottom > maxBottom) { maxBottom = b.bottom; last = `${el.tagName}.${String(el.className).slice(0, 30)}: ${(el.textContent || '').trim().slice(0, 30)}`; }
    }
    const out = { h1s, sw: de.scrollWidth, cw: de.clientWidth, barTop, maxBottom: Math.round(maxBottom), last, text: (main ? main.innerText : document.body.innerText).slice(0, 600) };
    window.scrollTo(0, 0);
    return out;
  });
}

(async () => {
  const { chromium } = loadPlaywright();
  const content = JSON.parse(fs.readFileSync(path.join(dist, 'content.json'), 'utf8'));
  const appJs = fs.readFileSync(path.join(dist, 'app.js'), 'utf8');
  const key = (appJs.match(/["'`]([a-z]+\.state\.v\d+)["'`]/) || [])[1] || 'ao.state.v1';
  let routes = routeList(content);
  if (only) { const want = new Set(only.split(',')); routes = routes.filter((x) => want.has(x.r)); }
  if (shots) fs.mkdirSync(shots, { recursive: true });

  const server = await serve(dist);
  const base = `http://127.0.0.1:${server.address().port}/index.html`;
  const browser = await chromium.launch();
  const sizes = [[390, 844, 'phone'], [1280, 800, 'desk']];
  const schemes = ['light', 'dark'];
  const cols = sizes.flatMap(([, , n]) => schemes.map((s) => `${n}-${s}`));
  const table = new Map(routes.map((x) => [x.r, {}]));
  const failures = [];

  for (const [vw, vh, vn] of sizes) for (const scheme of schemes) {
    const col = `${vn}-${scheme}`;
    for (const { r, kind } of routes) {
      const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, colorScheme: scheme, deviceScaleFactor: 1 });
      // Fonts come from another host; the app must be fine without them, and tests must not need the network.
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (q) => q.fulfill({ status: 200, contentType: 'text/css', body: '' }));
      if (r !== 'welcome') await ctx.addInitScript(SEED, key);
      const page = await ctx.newPage();
      const errs = [];
      page.on('console', (m) => { if (m.type() === 'error') errs.push(`console: ${m.text()}`); });
      page.on('pageerror', (e) => errs.push(`pageerror: ${e.message}`));
      page.on('requestfailed', (q) => errs.push(`request failed: ${q.url()}`));
      await page.addInitScript(() => window.addEventListener('unhandledrejection', (e) => console.error(`unhandled rejection: ${e.reason && e.reason.message || e.reason}`)));
      await page.goto(`${base}#${r}`, { waitUntil: 'load' });
      await page.waitForFunction(() => !document.querySelector('.boot') && !document.querySelector('[aria-busy="true"]') && document.querySelector('h1'), null, { timeout: 8000 })
        .catch(() => errs.push('not rendered after 8s'));
      await page.waitForTimeout(200);
      const m = await measure(page);
      const problems = [...errs];
      if (m.h1s.length !== 1) problems.push(`h1 count ${m.h1s.length} ${JSON.stringify(m.h1s)}`);
      if (m.sw > m.cw) problems.push(`sideways scroll ${m.sw} > ${m.cw}`);
      if (m.barTop !== null && m.maxBottom > m.barTop + 0.5) problems.push(`under the tab bar: ${m.maxBottom} > ${m.barTop} (${m.last})`);
      if (kind === 'unknown' && !NOT_FOUND.test(m.text)) problems.push(`no not-found state (h1 ${JSON.stringify(m.h1s[0] || '')})`);
      if (shots) await page.screenshot({ path: path.join(shots, `${col}-${r}.png`), fullPage: vn === 'phone' });
      table.get(r)[col] = problems.length ? 'FAIL' : 'ok';
      if (problems.length) failures.push(`${col} #${r}\n    ${problems.join('\n    ')}`);
      if (verbose) console.log(`${col} #${r}: ${JSON.stringify(m.h1s[0] || '')}`);
      await ctx.close();
    }
  }
  await browser.close();
  server.close();

  const w = Math.max(...routes.map((x) => x.r.length)) + 2;
  console.log(`${'route'.padEnd(w)}${cols.map((c) => c.padEnd(13)).join('')}`);
  for (const { r } of routes) console.log(`${('#' + r).padEnd(w)}${cols.map((c) => String(table.get(r)[c]).padEnd(13)).join('')}`);
  const total = routes.length * cols.length;
  if (failures.length) {
    console.log(`\n${failures.length} of ${total} checks FAILED\n`);
    console.log(failures.join('\n'));
    process.exit(1);
  }
  console.log(`\nAll ${total} checks passed (${routes.length} routes, ${cols.length} settings).`);
})().catch((e) => { console.error(e); process.exit(2); });
