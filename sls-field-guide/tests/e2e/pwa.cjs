#!/usr/bin/env node
/*
 * The plain site as a Home Screen app. Builds nothing: point it at a built dist folder.
 *
 *   node tests/e2e/pwa.cjs [dist]        (npm run e2e:pwa)
 *
 * Serves dist over http://localhost (a secure context, so the service worker may register) and checks:
 *   1. manifest.webmanifest parses and has the required fields; every icon it names, the apple-touch-icon
 *      and the favicon return a PNG.
 *   2. The service worker registers from dist/index.html and activates, and then controls the page.
 *   3. After one online load, with the browser offline, a reload still renders Today, a concept page and
 *      a lesson with their content.
 *   4. A new build (a changed sw.js) shows "A new version is ready" with a Reload action, and Reload
 *      brings up the new worker.
 *   5. dist/page.html (the claude.ai artifact) has no manifest link and no service worker registration,
 *      and opened as a page it registers none.
 *
 * Prints one line per check and exits 1 on any failure.
 */
const http = require('http');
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

const dist = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'dist'));
for (const f of ['index.html', 'page.html', 'sw.js', 'manifest.webmanifest', 'content.json']) {
  if (!fs.existsSync(path.join(dist, f))) { console.error(`No ${f} in ${dist}. Run "npm run build" first.`); process.exit(2); }
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png',
};
/** Set to a string to serve a changed sw.js (a "new build"). */
let swSuffix = '';
/** The artifact page, wrapped the way the host wraps it (doctype, head, body), served at /artifact.html. */
const artifactDoc = () => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body>${fs.readFileSync(path.join(dist, 'page.html'), 'utf8')}</body></html>`;

function serve(root) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      if (p === '/artifact.html') { res.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-cache' }); return res.end(artifactDoc()); }
      const file = path.join(root, p);
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
      if (p === '/sw.js' && swSuffix) return res.end(fs.readFileSync(file, 'utf8') + swSuffix);
      fs.createReadStream(file).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve(server));
  });
}

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`); };
const isPng = (buf) => buf && buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));

(async () => {
  const { chromium } = loadPlaywright();
  const content = JSON.parse(fs.readFileSync(path.join(dist, 'content.json'), 'utf8'));
  const appJs = fs.readFileSync(path.join(dist, 'app.js'), 'utf8');
  const key = (appJs.match(/["'`]([a-z]+\.state\.v\d+)["'`]/) || [])[1] || 'ao.state.v1';
  const concept = content.concepts[0];

  const server = await serve(dist);
  const origin = `http://localhost:${server.address().port}`;
  const base = `${origin}/index.html`;
  const browser = await chromium.launch();

  // ── 1. the manifest and the icons ──
  const ctx = await browser.newContext({ viewport: { width: 626, height: 890 }, colorScheme: 'light' });
  // Fonts come from another host; keep the test off the network (the worker caches whatever this answers).
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (q) => q.fulfill({ status: 200, contentType: 'text/css', body: '/* test */', headers: { 'access-control-allow-origin': '*' } }));
  await ctx.addInitScript((k) => { try { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ v: 1, prefs: { welcomed: true, at: 1 } })); } catch { /* fine */ } }, key);
  const req = ctx.request;
  const indexHtml = await (await req.get(base)).text();
  const href = (re) => (indexHtml.match(re) || [])[1];
  const manifestHref = href(/<link rel="manifest" href="([^"]+)"/);
  check('index.html links the manifest', manifestHref);
  const manifestUrl = new URL(manifestHref || 'manifest.webmanifest', base).href;
  let manifest = null;
  try { manifest = JSON.parse(await (await req.get(manifestUrl)).text()); } catch (e) { /* reported below */ }
  check('manifest parses', manifest);
  if (manifest) {
    const want = { name: 'Aʻo Field Guide', short_name: 'Aʻo', start_url: './#today', scope: './', display: 'standalone' };
    for (const [k, v] of Object.entries(want)) check(`manifest ${k} is ${JSON.stringify(v)}`, manifest[k] === v, manifest[k] !== v ? `got ${JSON.stringify(manifest[k])}` : '');
    check('manifest has theme and background colors', /^#[0-9a-f]{6}$/i.test(manifest.theme_color || '') && /^#[0-9a-f]{6}$/i.test(manifest.background_color || ''));
    const icons = manifest.icons || [];
    const has = (size, purpose) => icons.some((i) => i.sizes === size && (i.purpose || 'any').split(/\s+/).includes(purpose));
    check('manifest icons: 192, 512 and a maskable 512', has('192x192', 'any') && has('512x512', 'any') && has('512x512', 'maskable'));
    const urls = [...icons.map((i) => new URL(i.src, manifestUrl).href)];
    const touch = href(/<link rel="apple-touch-icon" href="([^"]+)"/);
    const fav = href(/<link rel="icon"[^>]*href="([^"]+)"/);
    check('index.html has an apple-touch-icon and a favicon', touch && fav);
    if (touch) urls.push(new URL(touch, base).href);
    if (fav) urls.push(new URL(fav, base).href);
    for (const u of urls) {
      const r = await req.get(u);
      const body = await r.body();
      check(`icon ${u.replace(origin, '')} is an image`, r.ok() && /^image\//.test(r.headers()['content-type'] || '') && isPng(body), `${r.status()} ${body.length} bytes`);
    }
  }
  for (const [name, re] of [
    ['apple-mobile-web-app-capable yes', /<meta name="apple-mobile-web-app-capable" content="yes">/],
    ['mobile-web-app-capable yes', /<meta name="mobile-web-app-capable" content="yes">/],
    ['apple-mobile-web-app-title Aʻo', /<meta name="apple-mobile-web-app-title" content="Aʻo">/],
    ['status bar style default', /<meta name="apple-mobile-web-app-status-bar-style" content="default">/],
    ['theme-color light and dark', /theme-color" media="\(prefers-color-scheme: light\)"[\s\S]*theme-color" media="\(prefers-color-scheme: dark\)"/],
    ['viewport-fit=cover', /viewport-fit=cover/],
  ]) check(`index.html: ${name}`, re.test(indexHtml));

  // ── 2. the service worker registers and activates ──
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(`pageerror: ${e.message.slice(0, 200)}`));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(`console: ${m.text().slice(0, 200)}`); });
  await page.goto(`${base}#today`, { waitUntil: 'load' });
  const sw = await page.evaluate(async () => {
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 15000))]);
    if (!reg) return { state: 'none' };
    const w = reg.active;
    if (w && w.state !== 'activated') await new Promise((r) => { w.addEventListener('statechange', () => w.state === 'activated' && r()); setTimeout(r, 10000); });
    return { state: reg.active && reg.active.state, scope: reg.scope, script: reg.active && reg.active.scriptURL };
  });
  check('service worker registers and activates', sw.state === 'activated', `${sw.state} ${sw.script || ''}`.replace(origin, ''));
  const swCaches = await page.evaluate(async () => caches.keys());
  check('the shell is precached under a versioned cache name', swCaches.some((k) => /^ao-shell-[\w.-]+-[0-9a-f]{10}$/.test(k)), swCaches.join(', '));

  // One full online load of each page, now under the worker.
  const routes = [
    { r: 'today', h1: 'Today' },
    { r: `c-${concept.id}`, h1: concept.title },
    { r: `learn-${concept.id}`, h1: concept.title },
  ];
  const settle = () => page.waitForFunction(() => !document.querySelector('.boot') && !document.querySelector('[aria-busy="true"]') && document.querySelector('h1'), null, { timeout: 15000 }).then(() => true, () => false);
  await page.reload({ waitUntil: 'load' });
  check('the page is controlled by the worker after a reload', await page.evaluate(() => !!navigator.serviceWorker.controller));
  for (const { r } of routes) { await page.goto(`${base}#${r}`); await settle(); }
  check('no errors while online', errs.length === 0, errs.slice(0, 3).join(' | '));

  // ── 3. offline: reload each page from the cache ──
  await ctx.setOffline(true);
  for (const { r, h1 } of routes) {
    await page.goto(`${base}#${r}`, { waitUntil: 'load' }).catch(() => undefined);
    await page.reload({ waitUntil: 'load' }).catch(() => undefined);
    const ok = await settle();
    const got = ok ? await page.evaluate(() => ({ h1: document.querySelector('h1').textContent.trim(), text: (document.getElementById('main') || document.body).innerText.trim().length })) : { h1: '(nothing rendered)', text: 0 };
    check(`offline reload renders #${r}`, ok && got.h1.includes(h1) && got.text > 200, `h1 ${JSON.stringify(got.h1).slice(0, 60)}, ${got.text} chars`);
  }
  // A question in the lesson, offline: the lesson's steps have content, not only a heading.
  check('offline lesson has its steps', await page.evaluate(() => document.querySelectorAll('#main button, #main a').length > 2));
  await ctx.setOffline(false);

  // ── 4. a new version: the quiet toast and its Reload ──
  swSuffix = `\n// e2e: a new build ${Date.now()}\n`;
  await page.goto(`${base}#today`, { waitUntil: 'load' });
  await settle();
  const before = await page.evaluate(() => navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL);
  await page.evaluate(async () => { const reg = await navigator.serviceWorker.getRegistration(); await reg.update(); });
  const toast = await page.waitForFunction(() => /A new version is ready/.test((document.querySelector('.ui-toasts') || {}).innerText || ''), null, { timeout: 15000 }).then(() => true, () => false);
  check('a new version shows "A new version is ready"', toast);
  const reloadBtn = page.locator('.ui-toasts button', { hasText: 'Reload' });
  check('the toast offers Reload', toast && (await reloadBtn.count()) === 1);
  if (toast && (await reloadBtn.count())) {
    await Promise.all([page.waitForEvent('load', { timeout: 15000 }).catch(() => null), reloadBtn.click()]);
    await settle();
    const after = await page.evaluate(async () => { const reg = await navigator.serviceWorker.getRegistration(); return { waiting: !!reg.waiting, active: reg.active && reg.active.state, controlled: !!navigator.serviceWorker.controller }; });
    check('Reload brings up the new worker', !after.waiting && after.active === 'activated' && after.controlled && before, JSON.stringify(after));
  }
  await ctx.close();

  // ── 5. the artifact page stays an artifact page ──
  const pageHtml = fs.readFileSync(path.join(dist, 'page.html'), 'utf8');
  check('page.html has no manifest link', !/rel=["']?manifest/i.test(pageHtml));
  check('page.html has no service worker registration or Home Screen tags', !/serviceWorker|sw\.js|ao-standalone|apple-mobile-web-app|apple-touch-icon/i.test(pageHtml));
  const actx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await actx.route(/fonts\.(googleapis|gstatic)\.com/, (q) => q.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  const apage = await actx.newPage();
  await apage.goto(`${origin}/artifact.html#today`, { waitUntil: 'load' });
  await apage.waitForFunction(() => document.querySelector('h1'), null, { timeout: 15000 }).catch(() => undefined);
  await apage.waitForTimeout(1500);
  const regs = await apage.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length);
  check('the artifact page, opened, registers no service worker', regs === 0, `${regs} registration(s)`);
  await actx.close();

  await browser.close();
  server.close();
  const failed = results.filter((r) => !r.ok);
  console.log(failed.length ? `\n${failed.length} of ${results.length} PWA checks FAILED` : `\nAll ${results.length} PWA checks passed.`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
