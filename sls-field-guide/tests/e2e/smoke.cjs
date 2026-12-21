#!/usr/bin/env node
/*
 * Route smoke test. Builds nothing: point it at a built dist folder.
 *
 *   node tests/e2e/smoke.cjs [dist] [--full] [--flows | --no-flows] [--only <route,route>] [--shots <dir>] [--verbose]
 *
 * The route list is built from dist/content.json, so it works for any content set (the fixture or the
 * full guide). By default it visits every plain route plus a sample of id routes (the first and last of
 * each kind). --full visits every id route: every strand, concept (c-, learn-, teach-), debate, person,
 * pathway, desk question, course and study track, plus a drill for every strand, every pathway, 'weak' and 'mixed'.
 * Either way it visits one unknown id per id-route kind, which must show a not-found state.
 * --only picks routes by name from the full list.
 *
 * The sample run checks every route at 390x844 and 1280x800 in both themes, and at the foldable sizes 466x678,
 * 626x890 and 890x626 in light; --full checks 390x844 light
 * and 1280x800 dark. Each setting also opens #welcome and #today for a first-run learner (nothing stored),
 * which must both show Welcome. A real id must never show a not-found h1. The checks: no console
 * errors, page errors, unhandled rejections or failed requests; exactly one non-empty h1; no sideways
 * scroll; visible text in the main region; nothing left under the tab bar at the end of the page; and
 * no raw placeholders ("undefined", "NaN", "[object Object]") in the text. One page per setting is
 * reused and routes are reached by setting location.hash, so thousands of routes take minutes.
 *
 * When content.json has no films (the real guide until films are added), every route must also show no
 * film UI at all.
 *
 * --flows (implied by --full) also runs the interaction flows in ./flows.cjs at phone size: lessons,
 * a mixed quiz, the daily review, search, filters, the field map, and first-render timings.
 *
 * Always (unless --no-films): the film checks in ./films.cjs, against a copy of dist with the fixture films
 * from tests/fixtures/films put in (the player, captions, pausing, the error and offline-free states, the
 * hub and Today, layout at five sizes, and the same films on the artifact page, including missing and
 * blocked film files).
 *
 * Prints a compact summary and exits 1 on any failure.
 */
const fs = require('fs');
const path = require('path');

function loadPlaywright() {
  const tries = ['playwright', '/opt/node-tools/node_modules/playwright'];
  try { tries.push(path.join(require('child_process').execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright')); } catch { /* no npm */ }
  for (const name of tries) {
    try { return require(name); } catch { /* try the next */ }
  }
  console.error('Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium');
  process.exit(2);
}

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : null; };
const bool = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const shots = flag('--shots');
const only = flag('--only');
const verbose = bool('--verbose');
const full = bool('--full');
const noFlows = bool('--no-flows');
const noFilms = bool('--no-films');
const flows = !noFlows && (bool('--flows') || full);
const dist = path.resolve(args[0] || path.join(__dirname, '..', '..', 'dist'));
if (!fs.existsSync(path.join(dist, 'index.html')) || !fs.existsSync(path.join(dist, 'content.json'))) {
  console.error(`No built app in ${dist}. Run "npm run build" first.`);
  process.exit(2);
}

// A static server with Range support, as a real host has (video needs it).
const { serveStatic } = require('./serve.cjs');
const serve = (root) => serveStatic(root, { cacheControl: 'no-store' });

/** Same algorithm as the router's cleanId, for course codes. */
const slug = (s) => String(s).normalize('NFD').replace(/[̀-ͯʻ'’‘`]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const PLAIN = ['today', 'welcome', 'field', 'debates', 'timeline', 'people', 'courses', 'glossary', 'practice',
  'session', 'pathways', 'desk', 'notebook', 'notes', 'library', 'progress', 'prefs', 'about', 'tracks'];
const ID_KINDS = ['strand', 'c', 'learn', 'teach', 'debate', 'person', 'course', 'path', 'ask', 'drill', 'track'];

/** First and last only, unless full. */
const pick = (xs) => (full || only || xs.length <= 2 ? xs : [xs[0], xs[xs.length - 1]]);

function routeList(content) {
  const concepts = content.concepts.map((c) => c.id);
  const strands = [...new Set([...(content.strands || []).map((s) => s.id), ...content.concepts.map((c) => c.strand)])];
  const pathways = content.pathways.map((p) => p.id);
  const withId = [
    ...pick(strands).map((id) => `strand-${id}`),
    ...pick(concepts).map((id) => `c-${id}`),
    // A concept with a Watch list too, so the sample run covers outside links (and that they load nothing).
    ...(() => { const w = content.concepts.find((c) => Array.isArray(c.watch) && c.watch.length > 1); return w && !pick(concepts).includes(w.id) ? [`c-${w.id}`] : []; })(),
    ...pick(concepts).map((id) => `learn-${id}`),
    ...pick(concepts).map((id) => `teach-${id}`),
    ...pick(content.debates.map((d) => d.id)).map((id) => `debate-${id}`),
    ...pick(content.people.map((p) => p.id)).map((id) => `person-${id}`),
    ...pick(content.courses.map((c) => slug(c.code))).map((id) => `course-${id}`),
    ...pick(pathways).map((id) => `path-${id}`),
    ...pick(content.scenarios.map((s) => s.id)).map((id) => `ask-${id}`),
    ...pick((content.tracks || []).map((t) => t.id)).map((id) => `track-${id}`),
    ...pick(strands).map((id) => `drill-${id}`),
    ...pick(pathways).map((id) => `drill-path-${id}`),
    `drill-${concepts[0]}`, 'drill-weak', 'drill-mixed',
  ];
  // The list must really come from the content: an empty or partial content.json is a failure, not a pass.
  if (!concepts.length || !strands.length || !pathways.length || !content.people.length || !content.debates.length || !content.courses.length || !content.scenarios.length) {
    console.error('content.json is missing concepts, strands, pathways, people, debates, courses or scenarios');
    process.exit(1);
  }
  const unknown = ID_KINDS.map((p) => `${p}-no-such-thing-xyz`);
  return [
    ...PLAIN.map((r) => ({ r, kind: 'plain' })),
    ...[...new Set(withId)].map((r) => ({ r, kind: 'id', h1: expectedH1(content, r) })),
    ...unknown.map((r) => ({ r, kind: 'unknown' })),
  ];
}

/** The h1 an id route must show, where the content names it: proves the route reached the right entry. */
function expectedH1(content, r) {
  const cut = r.indexOf('-'); const kind = r.slice(0, cut); const id = r.slice(cut + 1);
  const find = (xs, f = (x) => x.id) => xs.find((x) => f(x) === id);
  if (kind === 'c' || kind === 'learn' || kind === 'teach') return find(content.concepts)?.title;
  if (kind === 'ask') { const q = find(content.scenarios); return q && q.ask && String(q.ask).slice(0, 40); }
  if (kind === 'strand') return find(content.strands || [])?.title;
  if (kind === 'person') return find(content.people)?.name;
  if (kind === 'debate') return find(content.debates)?.question;
  if (kind === 'path') return find(content.pathways)?.title;
  if (kind === 'track') return find(content.tracks || [])?.title;
  if (kind === 'course') { const c = find(content.courses, (x) => slug(x.code)); return c && c.title; }
  return undefined;
}
const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim();

/** A learner who has finished Welcome, so `today` is Today. */
const SEED = (key) => { try { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ v: 1, prefs: { welcomed: true, at: 1 } })); } catch { /* fine */ } };

const NOT_FOUND = /not found|can.?t find|could not find|couldn.?t find|no such|is not in|isn.?t in|not in this|nothing here|no longer|does not exist|doesn.?t exist|not one we have|not here/i;
const NOT_FOUND_H1 = /\bnot found$/i;
const PLACEHOLDER = /\bundefined\b|\bNaN\b|\[object Object\]/;

/** In the page: go to a route by hash and wait until it has settled (hash stable, nothing loading, an h1). */
async function navigate(page, r) {
  return page.evaluate(async (r) => {
    const frame = () => new Promise((res) => requestAnimationFrame(() => res()));
    if (location.hash !== `#${r}`) {
      const changed = new Promise((res) => { addEventListener('hashchange', res, { once: true }); setTimeout(res, 1000); });
      location.hash = r;
      await changed;
    }
    const t0 = performance.now();
    let last = location.hash; let stable = 0;
    while (performance.now() - t0 < 8000) {
      await frame();
      const settled = !document.querySelector('.boot') && !document.querySelector('[aria-busy="true"]') && document.querySelector('h1');
      if (location.hash === last && settled) { if (++stable >= 2) return { ms: Math.round(performance.now() - t0), hash: location.hash }; } else stable = 0;
      last = location.hash;
    }
    return { ms: -1, hash: location.hash };
  }, r);
}

async function measure(page) {
  return page.evaluate(async () => {
    const frame = () => new Promise((res) => requestAnimationFrame(() => res()));
    const de = document.documentElement;
    const h1s = [...document.querySelectorAll('h1')].map((h) => h.textContent.trim());
    const main = document.getElementById('main');
    const text = (main ? main.innerText : document.body.innerText) || '';
    const sw = de.scrollWidth; const cw = de.clientWidth;
    const filmUi = !!document.querySelector('.ui-film, video, .path-row__film, .path-filmed, .today-stretch__film, .field-film') || /\bWatch first\b/.test(text);
    window.scrollTo(0, de.scrollHeight);
    await frame(); await frame();
    const bar = document.querySelector('.shell-tabbar');
    const barShown = bar && getComputedStyle(bar).display !== 'none';
    const barTop = barShown ? bar.getBoundingClientRect().top : null;
    let maxBottom = 0; let last = '';
    if (main && barTop !== null) for (const el of main.querySelectorAll('*')) {
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const interactive = /^(A|BUTTON|INPUT|TEXTAREA|SELECT|IMG|SVG)$/i.test(el.tagName);
      if (!hasText && !interactive) continue;
      const b = el.getBoundingClientRect();
      if (b.width < 2 || b.height < 2) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.position === 'fixed' || el.closest('.u-visually-hidden')) continue;
      // The content of a closed <details> is not shown; Chromium can still report a box for it.
      if (el.closest('details:not([open]) > :not(summary)')) continue;
      if (b.bottom > maxBottom) { maxBottom = b.bottom; last = `${el.tagName}.${String(el.className).slice(0, 30)}: ${(el.textContent || '').trim().slice(0, 30)}`; }
    }
    window.scrollTo(0, 0);
    return { h1s, sw, cw, barTop, maxBottom: Math.round(maxBottom), last, text, filmUi };
  });
}

/** One browser page per setting, with error capture. `errs` collects whatever happens until drained. */
async function openPage(browser, base, { width, height, scheme, key, hash = 'today', state = null, fresh = false }) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, deviceScaleFactor: 1 });
  // Fonts come from another host; the app must be fine without them, and tests must not need the network.
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (q) => q.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  if (fresh) { /* a first-run learner: nothing stored */ } else if (state) await ctx.addInitScript(([k, v]) => { try { if (!sessionStorage.getItem('e2e.seeded')) { localStorage.setItem(k, v); sessionStorage.setItem('e2e.seeded', '1'); } } catch { /* fine */ } }, [key, JSON.stringify(state)]);
  else await ctx.addInitScript(SEED, key);
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(`console: ${m.text().slice(0, 300)}`); });
  page.on('pageerror', (e) => errs.push(`pageerror: ${e.message.slice(0, 300)}`));
  page.on('requestfailed', (q) => errs.push(`request failed: ${q.url()} ${q.failure() ? q.failure().errorText : ''}`));
  page.on('response', (q) => { if (q.status() >= 400) errs.push(`HTTP ${q.status()}: ${q.url()}`); });
  await page.addInitScript(() => window.addEventListener('unhandledrejection', (e) => console.error(`unhandled rejection: ${e.reason && e.reason.message || e.reason}`)));
  await page.goto(`${base}#${hash}`, { waitUntil: 'load' });
  await page.waitForFunction(() => !document.querySelector('.boot') && !document.querySelector('[aria-busy="true"]') && document.querySelector('h1'), null, { timeout: 15000 })
    .catch(() => errs.push('app not rendered after 15s'));
  return { ctx, page, errs };
}

async function checkRoutes(browser, base, key, routes, noFilmsInContent) {
  // The sample run is cheap, so it covers both themes at both sizes; --full keeps to two settings for time.
  const settings = [
    { name: 'phone-light', width: 390, height: 844, scheme: 'light' },
    ...(full ? [] : [
      { name: 'phone-dark', width: 390, height: 844, scheme: 'dark' },
      { name: 'desk-light', width: 1280, height: 800, scheme: 'light' },
      // A book-style foldable, by width range only: closed (a narrow phone), open upright, open on its side.
      { name: 'fold-closed', width: 466, height: 678, scheme: 'light' },
      { name: 'fold-open', width: 626, height: 890, scheme: 'light' },
      { name: 'fold-side', width: 890, height: 626, scheme: 'light' },
    ]),
    { name: 'desk-dark', width: 1280, height: 800, scheme: 'dark' },
  ];
  const failures = [];
  const byKind = new Map();
  const slow = [];
  let welcomeH1 = null;
  for (const s of settings) {
    const t0 = Date.now();
    const { ctx, page, errs } = await openPage(browser, base, { ...s, key });
    if (errs.length) failures.push({ setting: s.name, r: '(boot)', problems: errs.splice(0) });
    // A first-run learner (nothing stored): #welcome and #today must both show Welcome, without errors.
    const fresh = await openPage(browser, base, { ...s, key, hash: 'welcome', fresh: true });
    for (const r of ['welcome', 'today']) {
      const nav = r === 'welcome' ? { ms: 0 } : await navigate(fresh.page, r);
      const m = await measure(fresh.page);
      await fresh.page.waitForTimeout(100);
      const problems = [...fresh.errs.splice(0)];
      if (nav.ms < 0) problems.push('not settled after 8s');
      if (m.h1s.length !== 1 || !m.h1s[0]) problems.push(`h1s ${JSON.stringify(m.h1s).slice(0, 120)}`);
      if (r === 'welcome') welcomeH1 = welcomeH1 || m.h1s[0];
      else if (m.h1s[0] !== welcomeH1 || /^today$/i.test(m.h1s[0] || '')) problems.push(`fresh #today shows ${JSON.stringify(m.h1s[0])}, not Welcome`);
      if (m.sw > m.cw) problems.push(`sideways scroll ${m.sw} > ${m.cw}`);
      if (PLACEHOLDER.test(m.text)) problems.push('placeholder in text');
      const row = byKind.get('first-run') || { n: 0, fail: {} };
      if (s === settings[0]) row.n += 1;
      if (problems.length) { row.fail[s.name] = (row.fail[s.name] || 0) + 1; failures.push({ setting: s.name, r: `${r} (first run)`, problems }); }
      byKind.set('first-run', row);
    }
    await fresh.ctx.close();
    for (const { r, kind, h1 } of routes) {
      const problems = [];
      let nav;
      try { nav = await navigate(page, r); } catch (e) { nav = { ms: -1, hash: '?' }; problems.push(`navigate threw: ${e.message.slice(0, 200)}`); }
      if (nav.ms < 0) problems.push('not settled after 8s (no h1, or still loading)');
      else if (nav.ms > 1500) slow.push(`${s.name} #${r} ${nav.ms}ms`);
      const m = await measure(page);
      await page.waitForTimeout(0);
      problems.push(...errs.splice(0));
      if (m.h1s.length !== 1) problems.push(`h1 count ${m.h1s.length} ${JSON.stringify(m.h1s).slice(0, 120)}`);
      else if (!m.h1s[0]) problems.push('h1 is empty');
      else if (h1 && !norm(m.h1s[0]).includes(norm(h1))) problems.push(`h1 ${JSON.stringify(m.h1s[0]).slice(0, 80)} does not name ${JSON.stringify(h1).slice(0, 80)}`);
      if (m.sw > m.cw) problems.push(`sideways scroll ${m.sw} > ${m.cw}`);
      if (noFilmsInContent && m.filmUi) problems.push('film UI shown, but content.json has no films');
      if (!m.text.trim()) problems.push('main region has no visible text');
      if (m.barTop !== null && m.maxBottom > m.barTop + 0.5) problems.push(`under the tab bar: ${m.maxBottom} > ${m.barTop} (${m.last})`);
      const leak = m.text.match(PLACEHOLDER);
      if (leak) {
        const i = m.text.indexOf(leak[0]);
        problems.push(`placeholder "${leak[0]}" in text: …${m.text.slice(Math.max(0, i - 60), i + 30).replace(/\s+/g, ' ')}…`);
      }
      // Every not-found screen has an h1 ending "not found"; a real id must never show one, an unknown id always must.
      const shownNotFound = NOT_FOUND_H1.test(norm(m.h1s[0]));
      if (kind === 'unknown' && !(shownNotFound && NOT_FOUND.test(m.text))) problems.push(`no not-found state (h1 ${JSON.stringify(m.h1s[0] || '')})`);
      if (kind !== 'unknown' && shownNotFound) problems.push(`real route shows a not-found state (h1 ${JSON.stringify(m.h1s[0])})`);
      if (shots) await page.screenshot({ path: path.join(shots, `${s.name}-${r}.png`), fullPage: s.width < 600 });
      const k = kind === 'plain' ? 'plain' : kind === 'unknown' ? 'unknown' : r.startsWith('drill-path-') ? 'drill' : r.slice(0, r.indexOf('-'));
      const row = byKind.get(k) || { n: 0, fail: {} };
      if (s === settings[0]) row.n += 1;
      if (problems.length) {
        row.fail[s.name] = (row.fail[s.name] || 0) + 1;
        failures.push({ setting: s.name, r, problems });
      }
      byKind.set(k, row);
      if (verbose) console.log(`${s.name} #${r} ${nav.ms}ms ${problems.length ? 'FAIL' : 'ok'} ${JSON.stringify(m.h1s[0] || '').slice(0, 70)}`);
    }
    // Anything that arrives after the last route still counts.
    await page.waitForTimeout(300);
    if (errs.length) failures.push({ setting: s.name, r: '(after last route)', problems: errs.splice(0) });
    console.log(`${s.name}: ${routes.length} routes in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    await ctx.close();
  }
  return { settings, failures, byKind, slow };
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
  console.log(`${full ? 'Full' : 'Sample'} run: ${content.concepts.length} concepts, ${routes.length} routes x ${full ? 2 : 7} settings`);

  const noFilmsInContent = !(Array.isArray(content.films) && content.films.length);
  const { settings, failures, byKind } = await checkRoutes(browser, base, key, routes, noFilmsInContent);
  let flowResult = { checks: 0, failures: [], timings: [] };
  if (flows) flowResult = await require('./flows.cjs').run({ browser, base, key, content, openPage, navigate, slug, PLACEHOLDER, full });
  if (!noFilms) {
    const filmResult = await require('./films.cjs').run({ browser, dist, key, openPage, navigate, measure });
    console.log(`films: ${filmResult.checks} checks, ${filmResult.failures.length} failed`);
    flowResult.checks += filmResult.checks;
    flowResult.failures.push(...filmResult.failures.map((f) => `films: ${f}`));
  }
  await browser.close();
  server.close();

  console.log(`\n${'kind'.padEnd(10)}${'routes'.padStart(7)}  ${settings.map((s) => s.name.padEnd(13)).join('')}`);
  for (const [k, row] of byKind) {
    console.log(`${k.padEnd(10)}${String(row.n).padStart(7)}  ${settings.map((s) => (row.fail[s.name] ? `${row.fail[s.name]} FAIL` : 'ok').padEnd(13)).join('')}`);
  }
  const routeChecks = (routes.length + 2) * settings.length;
  if (flows || !noFilms) {
    console.log(`\nflows and films: ${flowResult.checks} checks, ${flowResult.failures.length} failed`);
    for (const t of flowResult.timings) {
      if (t.note) console.log(`  ${t.name.padEnd(23)} ${String(Math.round(t.ms / 1000)).padStart(5)} s  (${t.note})`);
      else console.log(`  first render ${t.name.padEnd(10)} ${String(t.ms).padStart(5)} ms${t.repeat ? `  (repeat ${t.repeat.join(', ')} ms)` : ''}${t.ms > 1500 ? '  SLOW' : ''}`);
    }
  }
  const all = [...failures.map((f) => `${f.setting} #${f.r}\n    ${f.problems.join('\n    ')}`), ...flowResult.failures.map((f) => `flow ${f}`)];
  if (all.length) {
    console.log(`\n${all.length} of ${routeChecks + flowResult.checks} checks FAILED\n`);
    const cap = verbose ? all.length : 60;
    console.log(all.slice(0, cap).join('\n'));
    if (all.length > cap) console.log(`… and ${all.length - cap} more (use --verbose)`);
    process.exit(1);
  }
  console.log(`\nAll ${routeChecks + flowResult.checks} checks passed (${routes.length} routes x ${settings.length} settings${flowResult.checks ? `, ${flowResult.checks} flow and film checks` : ''}).`);
})().catch((e) => { console.error(e); process.exit(2); });
