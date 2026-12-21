#!/usr/bin/env node
/*
 * Malformed-content suite. Builds nothing: point it at a built dist folder.
 *
 *   node tests/e2e/mutations.cjs [dist] [--verbose]
 *
 * Copies dist to a temporary folder, then for each mutation rewrites content.json there with one
 * thing broken (a debate with no positions, a person with no name, content.json that is not JSON,
 * and so on), serves it, and opens the app at phone size. For each mutation:
 *   - the app boots;
 *   - the affected route shows one of the allowed states: the entry without the bad part, a
 *     not-found state, "This page hit a problem", or (where nothing usable is left) the load error
 *     with "Try again". Never a blank main region, never an uncaught error;
 *   - after the affected route, #today and #field still work without a reload.
 * Plus one deliberate render throw (window.__AO_TEST_THROW__, see src/app.tsx) on #about and on a
 * focus-mode route, which must show the boundary's state, keep the close control working, and
 * recover on the next route.
 *
 * Prints one line per mutation and exits 1 on any failure.
 */
const http = require('http');
const fs = require('fs');
const os = require('os');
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
const verbose = args.includes('--verbose');
const dist = path.resolve(args.find((a) => !a.startsWith('--')) || path.join(__dirname, '..', '..', 'dist'));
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

const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const NOT_FOUND_H1 = /\bnot found$/i;
const PROBLEM_H1 = 'This page hit a problem';
const LOAD_ERROR_H1 = 'The field guide did not load';

/** In the page: go to a route by hash and wait until it has settled (nothing loading, an h1). */
async function navigate(page, r) {
  return page.evaluate(async (r) => {
    const frame = () => new Promise((res) => requestAnimationFrame(() => res()));
    if (location.hash !== `#${r}`) {
      const changed = new Promise((res) => { addEventListener('hashchange', res, { once: true }); setTimeout(res, 1000); });
      location.hash = r;
      await changed;
    }
    const t0 = performance.now();
    let stable = 0;
    while (performance.now() - t0 < 8000) {
      await frame();
      const settled = !document.querySelector('.boot') && !document.querySelector('[aria-busy="true"]') && document.querySelector('h1');
      if (settled) { if (++stable >= 3) return true; } else stable = 0;
    }
    return false;
  }, r);
}

/** What the main region shows now. */
async function look(page) {
  return page.evaluate(() => {
    const main = document.getElementById('main');
    const h1s = [...document.querySelectorAll('h1')].map((h) => h.textContent.trim());
    const buttons = [...(main ? main.querySelectorAll('button, a') : [])].map((b) => b.textContent.trim());
    return { h1s, text: main ? main.innerText.trim() : '', buttons, close: !!document.querySelector('.shell-focusbar button') };
  });
}

function stateOf(m) {
  const h1 = norm(m.h1s[0]);
  if (h1 === PROBLEM_H1) return 'problem';
  if (h1 === LOAD_ERROR_H1) return 'loaderror';
  if (NOT_FOUND_H1.test(h1)) return 'notfound';
  return 'entry';
}

const clone = (x) => JSON.parse(JSON.stringify(x));

/**
 * Each mutation: what to break, which routes it affects, and which states those routes may show.
 * `h1` (optional) is text the entry's heading must contain when the entry is shown.
 */
function mutations(base) {
  const debate = base.debates[0];
  const person = base.people[0];
  const item = base.items.find((i) => i.type === 'mcq') || base.items[0];
  const itemConcept = item.concept;
  const titleOf = (id) => (base.concepts.find((c) => c.id === id) || {}).title;
  const c1 = base.concepts[1];
  const c2 = base.concepts[2];
  const c3 = base.concepts[3];
  const c4 = base.concepts[4];
  const ENTRY_OR_GONE = ['entry', 'notfound', 'problem'];
  return [
    {
      name: 'debate with positions null',
      mutate: (c) => { c.debates[0].positions = null; },
      routes: [{ r: `debate-${debate.id}`, allow: ['notfound', 'problem'] }, { r: 'debates', allow: ['entry'] }],
    },
    {
      name: 'person with no name',
      mutate: (c) => { delete c.people[0].name; },
      routes: [{ r: `person-${person.id}`, allow: ['notfound', 'problem'] }, { r: 'people', allow: ['entry'] }],
    },
    {
      name: 'item with an unknown type',
      mutate: (c) => { c.items.find((i) => i.id === item.id).type = 'essay'; },
      routes: [
        { r: `learn-${itemConcept}`, allow: ENTRY_OR_GONE, h1: titleOf(itemConcept) },
        { r: `drill-${itemConcept}`, allow: ENTRY_OR_GONE },
        { r: `c-${itemConcept}`, allow: ['entry'], h1: titleOf(itemConcept) },
      ],
    },
    {
      name: 'concept with explain as a string',
      mutate: (c) => { c.concepts[1].explain = 'One paragraph, not a list.'; },
      routes: [{ r: `c-${c1.id}`, allow: ['entry'], h1: c1.title }, { r: `learn-${c1.id}`, allow: ['entry'], h1: c1.title }, { r: `teach-${c1.id}`, allow: ['entry'] }],
    },
    {
      name: 'concept with no title',
      mutate: (c) => { delete c.concepts[2].title; },
      routes: [{ r: `c-${c2.id}`, allow: ['notfound', 'problem'] }, { r: `strand-${c2.strand}`, allow: ['entry'] }, { r: 'glossary', allow: ['entry'] }],
    },
    {
      name: 'strands set to null',
      mutate: (c) => { c.strands = null; },
      routes: [{ r: 'field', allow: ['loaderror'] }],
      after: ['loaderror'],
    },
    {
      name: 'pathways set to a number',
      mutate: (c) => { c.pathways = 5; },
      routes: [{ r: 'pathways', allow: ['entry'] }, { r: `path-${base.pathways[0].id}`, allow: ['notfound', 'problem'] }, { r: 'desk', allow: ['entry'] }],
    },
    {
      name: 'concept sources containing null',
      mutate: (c) => { c.concepts[3].sources = [null, ...(c.concepts[3].sources || []), null]; },
      routes: [{ r: `c-${c3.id}`, allow: ['entry'], h1: c3.title }],
    },
    {
      name: 'timeline event with year as a string',
      mutate: (c) => { c.timeline[0].year = String(c.timeline[0].year); c.timeline[1].year = 'long ago'; },
      routes: [{ r: 'timeline', allow: ['entry'] }],
    },
    {
      name: 'items referencing a missing concept',
      mutate: (c) => { for (const it of c.items.slice(0, 20)) it.concept = 'no-such-concept'; },
      routes: [{ r: 'drill-mixed', allow: ENTRY_OR_GONE }, { r: 'practice', allow: ['entry'] }, { r: `c-${base.items[0].concept}`, allow: ['entry'] }],
    },
    {
      name: 'an entire record replaced by null',
      mutate: (c) => { c.concepts[4] = null; c.people[1] = null; c.debates[debate === c.debates[0] && c.debates.length > 1 ? 1 : 0] = null; },
      routes: [{ r: `c-${c4.id}`, allow: ['notfound', 'problem'] }, { r: 'field', allow: ['entry'] }, { r: 'people', allow: ['entry'] }, { r: 'debates', allow: ['entry'] }],
    },
    {
      name: 'content.json that is not JSON',
      raw: '{"strands": [ this is not json',
      routes: [{ r: 'today', allow: ['loaderror'], button: 'Try again' }],
      after: ['loaderror'],
    },
    {
      name: 'concept watch links with bad shapes, hosts and schemes',
      mutate: (c) => {
        c.concepts[1].watch = [
          null, 'a string', { title: 'No address', by: 'Someone' },
          { title: 'Plain http', url: 'http://www.youtube.com/watch?v=x', by: 'Someone' },
          { title: 'Script', url: 'javascript:alert(1)', by: 'Someone' },
          { title: 'Other host', url: 'https://example.com/video', by: 'Someone' },
          { title: 'Look-alike host', url: 'https://youtube.com.example.com/watch?v=x', by: 'Someone' },
          { title: 'Kept', url: 'https://www.youtube.com/watch?v=kept', by: 'Someone', minutes: 'ten' },
        ];
        c.concepts[2].watch = 'not a list';
      },
      routes: [
        { r: `c-${c1.id}`, allow: ['entry'], h1: c1.title },
        { r: `c-${c2.id}`, allow: ['entry'], h1: c2.title },
      ],
    },
    {
      name: 'study tracks with bad shapes and unknown concepts',
      mutate: (c) => {
        const t = (c.tracks || [])[0];
        c.tracks = [null, { id: 'no-title', concepts: [c1.id] }, { id: 'gone', title: 'Gone', concepts: ['no-such-concept'] }, ...(t ? [{ ...t, concepts: ['no-such-concept', ...t.concepts, t.concepts[0]], description: 7 }] : [])];
      },
      routes: [
        ...(base.tracks && base.tracks[0] ? [{ r: `track-${base.tracks[0].id}`, allow: ['entry'], h1: base.tracks[0].title }] : []),
        { r: 'tracks', allow: ['entry'] },
        { r: 'track-gone', allow: ['notfound'] },
        { r: `c-${c1.id}`, allow: ['entry'], h1: c1.title },
      ],
    },
    {
      name: 'study tracks set to a number',
      mutate: (c) => { c.tracks = 5; },
      routes: [{ r: 'tracks', allow: ['entry'] }, { r: 'today', allow: ['entry'] }, { r: `c-${c1.id}`, allow: ['entry'], h1: c1.title }],
    },
    {
      name: 'films set to a number',
      mutate: (c) => { c.films = 5; },
      routes: [{ r: `path-${base.pathways[0].id}`, allow: ['entry'], h1: base.pathways[0].title }, { r: 'pathways', allow: ['entry'] }],
    },
    {
      name: 'films with bad refs, paths and shapes',
      mutate: (c) => {
        const p = base.pathways[0].id;
        c.films = [
          null, 'film', { id: 'x' },
          { id: 'gone', kind: 'pathway', ref: 'no-such-pathway', title: 'Gone', seconds: 40, src: 'films/gone.mp4', captions: 'films/gone.vtt', poster: 'films/gone.jpg' },
          { id: 'evil', kind: 'pathway', ref: p, title: 'Evil', seconds: 40, src: 'javascript:alert(1)', captions: 'films/e.vtt', poster: 'films/e.jpg' },
          { id: 'wrong-kind', kind: 'concept', ref: p, title: 'Wrong kind', seconds: 40, src: 'films/w.mp4', captions: 'films/w.vtt', poster: 'films/w.jpg' },
          { id: 'course-gone', kind: 'course', ref: 'sls-999', title: 'No such course', seconds: 40, src: 'films/cg.mp4', captions: 'films/cg.vtt', poster: 'films/cg.jpg' },
          { id: 'course-by-code', kind: 'course', ref: base.courses[0].code, title: 'Ref by code', seconds: 40, src: 'films/cc.mp4', captions: 'films/cc.vtt', poster: 'films/cc.jpg' },
        ];
      },
      routes: [{ r: `path-${base.pathways[0].id}`, allow: ['entry'], h1: base.pathways[0].title }, { r: 'pathways', allow: ['entry'] }, { r: `c-${c4.id}`, allow: ['entry'], h1: c4.title }, { r: 'courses', allow: ['entry'] }],
    },
  ];
}

const SEED = (key) => { try { if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ v: 1, prefs: { welcomed: true, at: 1 } })); } catch { /* fine */ } };

async function open(browser, url, key, init) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (q) => q.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await ctx.addInitScript(SEED, key);
  if (init) await ctx.addInitScript(init.fn, init.arg);
  const page = await ctx.newPage();
  const log = { errors: [], pageerrors: [], warns: [] };
  page.on('console', (m) => {
    if (m.type() === 'error') log.errors.push(m.text().slice(0, 200));
    if (m.type() === 'warning') log.warns.push(m.text().slice(0, 200));
  });
  page.on('pageerror', (e) => log.pageerrors.push(e.message.slice(0, 200)));
  await page.goto(url, { waitUntil: 'load' });
  return { ctx, page, log };
}

/** Visit one route and check what it shows. Returns problems found. */
async function check(page, log, { r, allow, h1, button }) {
  const problems = [];
  const settled = await navigate(page, r);
  const m = await look(page);
  const st = stateOf(m);
  if (!settled) problems.push(`#${r}: did not settle (no h1, or still loading)`);
  if (m.h1s.length !== 1 || !m.h1s[0]) problems.push(`#${r}: h1s ${JSON.stringify(m.h1s).slice(0, 120)}`);
  if (!m.text) problems.push(`#${r}: main region is blank`);
  if (!allow.includes(st)) problems.push(`#${r}: shows ${st} (${JSON.stringify(m.h1s[0] || '')}), expected ${allow.join(' or ')}`);
  if (st === 'entry' && h1 && !norm(m.h1s[0]).includes(norm(h1))) problems.push(`#${r}: h1 ${JSON.stringify(m.h1s[0])} does not name ${JSON.stringify(h1)}`);
  if (button && !m.buttons.includes(button)) problems.push(`#${r}: no "${button}" button`);
  if (st === 'problem') {
    for (const b of ['Try again', 'Go to Today']) if (!m.buttons.includes(b)) problems.push(`#${r}: problem state has no "${b}"`);
  }
  if (log.pageerrors.length) problems.push(`#${r}: uncaught ${log.pageerrors.splice(0).join(' | ')}`);
  // A console error is only expected where a screen failed (the boundary logs it) or loading failed.
  const errs = log.errors.splice(0);
  if (errs.length && st !== 'problem' && st !== 'loaderror') problems.push(`#${r}: console errors ${errs.join(' | ')}`);
  return { problems, state: st, h1: m.h1s[0] };
}

(async () => {
  const { chromium } = loadPlaywright();
  const base = JSON.parse(fs.readFileSync(path.join(dist, 'content.json'), 'utf8'));
  const appJs = fs.readFileSync(path.join(dist, 'app.js'), 'utf8');
  const key = (appJs.match(/["'`]([a-z]+\.state\.v\d+)["'`]/) || [])[1] || 'ao.state.v1';

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ao-mutations-'));
  fs.cpSync(dist, tmp, { recursive: true });
  const server = await serve(tmp);
  const url = `http://127.0.0.1:${server.address().port}/index.html`;
  const browser = await chromium.launch();
  const failures = [];
  let checks = 0;
  const t0 = Date.now();

  for (const mu of mutations(base)) {
    const body = mu.raw !== undefined ? mu.raw : (() => { const c = clone(base); mu.mutate(c); return JSON.stringify(c); })();
    fs.writeFileSync(path.join(tmp, 'content.json'), body);
    const first = mu.routes[0].r;
    const { ctx, page, log } = await open(browser, `${url}#${first}`, key);
    const problems = [];
    const seen = [];
    for (const route of mu.routes) {
      const res = await check(page, log, route);
      checks++;
      problems.push(...res.problems);
      seen.push(`#${route.r} ${res.state}`);
    }
    // After the affected routes, the places still work without a reload.
    for (const r of ['today', 'field']) {
      const res = await check(page, log, { r, allow: mu.after || ['entry'] });
      checks++;
      problems.push(...res.problems);
      seen.push(`#${r} ${res.state}`);
    }
    if (mu.raw === undefined && !mu.after && !log.warns.some((w) => /^content\.json: \d+ records left out/.test(w))) {
      problems.push('no console.warn summary of what was left out');
    }
    if (log.warns.filter((w) => /^content\.json:/.test(w)).length > 1) problems.push('the summary was logged more than once');
    await ctx.close();
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${mu.name}${verbose || problems.length ? `  (${seen.join(', ')})` : ''}`);
    if (problems.length) failures.push(`${mu.name}\n    ${problems.join('\n    ')}`);
  }

  // The boundary on its own: a deliberate render throw, independent of sanitizing.
  fs.writeFileSync(path.join(tmp, 'content.json'), JSON.stringify(base));
  const throwing = [
    { name: 'render throw on #about (boundary)', flag: true, r: 'about' },
    { name: 'render throw in focus mode (boundary)', flag: `#learn-${base.concepts[0].id}`, r: `learn-${base.concepts[0].id}`, focus: true },
  ];
  for (const t of throwing) {
    const { ctx, page, log } = await open(browser, `${url}#today`, key, { fn: (v) => { window.__AO_TEST_THROW__ = v; }, arg: t.flag });
    const problems = [];
    await navigate(page, 'today');
    log.errors.splice(0);
    const res = await check(page, log, { r: t.r, allow: ['problem'] });
    checks++;
    problems.push(...res.problems);
    if (t.focus) {
      const m = await look(page);
      if (!m.close) problems.push('focus mode: no close control');
      else {
        await page.click('.shell-focusbar button');
        await page.waitForTimeout(300);
        const after = await look(page);
        if (stateOf(after) === 'problem' || (await page.evaluate(() => location.hash)) === `#${t.r}`) problems.push('focus mode: close did not leave the failed screen');
      }
    } else {
      // "Try again" re-renders; the flag is still set, so the same state comes back, calmly.
      await page.getByRole('button', { name: 'Try again' }).click();
      await page.waitForTimeout(200);
      if (stateOf(await look(page)) !== 'problem') problems.push('Try again did not re-render the screen');
      if (log.pageerrors.length) problems.push(`uncaught after Try again: ${log.pageerrors.splice(0).join(' | ')}`);
      log.errors.splice(0);
      // "Go to Today" leaves for Today.
      await page.getByRole('button', { name: 'Go to Today' }).click();
      await page.waitForTimeout(300);
      if ((await page.evaluate(() => location.hash)) !== '#today') problems.push('Go to Today did not go to Today');
    }
    for (const r of ['today', 'field']) {
      const res2 = await check(page, log, { r, allow: ['entry'] });
      checks++;
      problems.push(...res2.problems);
    }
    // And the route that threw is calm again once the flag is gone.
    await page.evaluate(() => { delete window.__AO_TEST_THROW__; });
    const res3 = await check(page, log, { r: t.r, allow: ['entry'] });
    checks++;
    problems.push(...res3.problems);
    await ctx.close();
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${t.name}`);
    if (problems.length) failures.push(`${t.name}\n    ${problems.join('\n    ')}`);
  }

  // A render throw logs once with console.error (checked on a fresh page, counting every error).
  {
    const { ctx, page, log } = await open(browser, `${url}#about`, key, { fn: () => { window.__AO_TEST_THROW__ = true; }, arg: null });
    await navigate(page, 'about');
    await page.waitForTimeout(300);
    const n = log.errors.filter((e) => /screen could not be shown/i.test(e)).length;
    checks++;
    if (n !== 1) failures.push(`boundary logging\n    expected one console.error, saw ${n}: ${log.errors.join(' | ')}`);
    console.log(`${n === 1 ? 'ok  ' : 'FAIL'} boundary logs the error once`);
    await ctx.close();
  }

  await browser.close();
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  if (failures.length) {
    console.log(`\n${failures.length} FAILED of ${checks} checks (${((Date.now() - t0) / 1000).toFixed(1)}s)\n${failures.join('\n')}`);
    process.exit(1);
  }
  console.log(`\nAll ${checks} mutation checks passed in ${((Date.now() - t0) / 1000).toFixed(1)}s.`);
})().catch((e) => { console.error(e); process.exit(2); });
