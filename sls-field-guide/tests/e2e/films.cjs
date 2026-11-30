/*
 * Film checks, run from smoke.cjs (and its --full run). Builds nothing and needs no real film.
 *
 * makeFilmSite(dist) copies dist to a temporary folder and puts the fixture films in
 * (tests/fixtures/films: a 2-second 270 x 480 H.264 + AAC clip, its poster and captions, and films.json),
 * the way a build with films would. It is served with Range support. Then, at phone size unless noted:
 *
 *   pathway page  the poster card sits after the summary and before "The work", nothing is loaded before
 *                 the press, the play button is named for the film, Enter on it plays (the time advances),
 *                 the player's own controls (no native ones), one English captions track built from the
 *                 bundle's cues (no <track>, no .vtt request), the video fetched with Range requests (206);
 *                 then captionAndFullScreenChecks: the overlay shows the active cue at 0.5s and 1.5s while
 *                 the track stays hidden (never both), the toggle hides and shows it, picture in picture
 *                 hands over to the native track and back, and full screen by the Fullscreen API and by the
 *                 page route (the API taken away, as on an iPhone): the frame fills the viewport, the caption
 *                 and controls are on screen and apart, nothing of the page shows over it, focus on Close and
 *                 kept inside, the toggle works there, Escape or Close gives back the same scroll, layout and
 *                 focus; then a hidden tab pauses it, leaving the page pauses it
 *   missing file  the "did not load" line and Try again, no broken player, no uncaught error
 *   others        the hub's "Watch first" list and the film marker, a concept film, a pathway without one,
 *                 a course film (the card before the ideas, "A 2-second look at this course", the marker in
 *                 the course list, playback) and a course without one, Today's stretch card ("Includes a short film")
 *   artifact page the same films from supporting files beside page.html, asked for by bare path (the host
 *                 here answers 404 to films/ requests with a query string, and to every .vtt request):
 *                 poster, playback, captions built from content.json's cues (no <track>, no .vtt request
 *                 at all) and the same captionAndFullScreenChecks, then inside an iframe that does not allow
 *                 full screen (as the host's): the page route fills the iframe with the caption on screen;
 *                 the hub, a concept film, a course film (poster, bare path, playback) and a course without
 *                 one; a film whose files were
 *                 not published and a host that blocks media both show the placeholder and "This film did
 *                 not load." with the page whole
 *   layout        the pathway page with a film at 390x844, 466x678, 626x890, 890x626 and 1280x800: no sideways
 *                 scroll, the play button on screen and not under the tab bar, the card within the viewport's
 *                 height, beside the text from 600px wide
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { serveStatic } = require('./serve.cjs');
// The build's own WebVTT reader, so the fixture films carry cues the way content.json does.
const { parseVtt, slug } = require('../../scripts/content-lib.mjs');

const FIXTURE = path.join(__dirname, '..', 'fixtures', 'films');
const PATH_FILM = 'teach-abroad-programs';
const MISSING = 'efl-career-abroad';

/** A copy of dist with the fixture films in it. `films` overrides the fixture list. */
function makeFilmSite(dist, films = null) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ao-film-site-'));
  fs.cpSync(dist, root, { recursive: true });
  fs.mkdirSync(path.join(root, 'films'), { recursive: true });
  for (const f of fs.readdirSync(FIXTURE)) if (/\.(mp4|vtt|jpg)$/.test(f)) fs.copyFileSync(path.join(FIXTURE, f), path.join(root, 'films', f));
  // The pathway used for the missing-files case may have a real film by now: take its files out of the copy.
  for (const f of fs.readdirSync(path.join(root, 'films'))) if (f.startsWith(`${MISSING}.`)) fs.rmSync(path.join(root, 'films', f));
  const content = JSON.parse(fs.readFileSync(path.join(root, 'content.json'), 'utf8'));
  const list = films || JSON.parse(fs.readFileSync(path.join(FIXTURE, 'films.json'), 'utf8'));
  for (const f of list) {
    const known = f.kind === 'pathway' ? content.pathways.some((p) => p.id === f.ref)
      : f.kind === 'course' ? content.courses.some((c) => slug(c.code) === f.ref)
        : content.concepts.some((c) => c.id === f.ref);
    if (!known) throw new Error(`fixture film ${f.id}: ${f.kind} "${f.ref}" is not in ${dist}/content.json`);
  }
  // As bundleFilms does: each film whose captions file is there carries its cues.
  content.films = list.map((f) => {
    const vtt = path.join(FIXTURE, path.basename(String(f.captions).split('?')[0]));
    return f.cues || !fs.existsSync(vtt) ? f : { ...f, cues: parseVtt(fs.readFileSync(vtt, 'utf8')) };
  });
  fs.writeFileSync(path.join(root, 'content.json'), JSON.stringify(content));
  return { root, content, films: content.films };
}

/** The artifact page, wrapped the way the host wraps it, at /artifact.html. */
function artifactRoute(root) {
  return (req, res, p) => {
    if (p !== '/artifact.html') return false;
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body>${fs.readFileSync(path.join(root, 'page.html'), 'utf8')}</body></html>`;
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(html);
    return true;
  };
}

/**
 * The iframe a claude.ai-like host puts the artifact page in: from another origin (open the host at
 * localhost, the page comes from 127.0.0.1), with no allow="fullscreen", below a bar of the host's own.
 */
function hostRoute(root) {
  const page = artifactRoute(root);
  return (req, res, p) => {
    if (p === '/host.html') {
      const hash = new URL(req.url, 'http://x').searchParams.get('r') || '';
      const framePath = `http://127.0.0.1:${req.socket.localPort}/artifact.html`;
      const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;height:100%;background:#eee}header{height:56px}iframe{display:block;width:100%;height:calc(100% - 56px);border:0}</style></head><body><header>host</header><iframe id="art" title="artifact" sandbox="allow-scripts allow-same-origin" src="${framePath}${hash ? `#${hash}` : ''}"></iframe></body></html>`;
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(html);
      return true;
    }
    return page(req, res, p);
  };
}

const CUE_1 = 'A test clip for the film player.';
const CUE_2 = 'Captions are on by default.';

/**
 * In the page: pause the film, put it at `t` seconds, and report what the player shows. Works in any frame.
 * `cc` is the overlay's text ('' when none), `mode` the hidden text track's mode, rects for the full-screen checks.
 */
const filmState = (page, t) => page.evaluate(async (t) => {
  const v = document.querySelector('#main .ui-film video');
  if (t !== null) {
    v.pause();
    if (Math.abs(v.currentTime - t) > 0.01) {
      const done = new Promise((r) => { v.addEventListener('seeked', r, { once: true }); setTimeout(r, 2000); });
      v.currentTime = t;
      await done;
    }
  }
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const q = (sel) => document.querySelector(`#main .ui-film ${sel}`);
  const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
  const cc = q('.ui-film__cc');
  const tracks = [...v.textTracks];
  const frame = q('.ui-film__frame');
  const vis = (el) => !!el && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none' && el.getClientRects().length > 0;
  return {
    t: v.currentTime,
    cc: cc ? cc.textContent : '', ccVisible: vis(cc), ccHidden: cc ? cc.getAttribute('aria-hidden') : null,
    modes: tracks.map((x) => x.mode), trackEls: v.querySelectorAll('track').length,
    pressed: q('.ui-film__tools .ui-film__tool').getAttribute('aria-pressed'),
    full: frame.className, role: frame.getAttribute('role'),
    vw: innerWidth, vh: innerHeight, scrollY, htmlOverflow: document.documentElement.style.overflow, bodyOverflow: document.body.style.overflow,
    frame: rect(frame), video: rect(v), ccRect: rect(cc && cc.firstElementChild), bar: rect(q('.ui-film__bar')), top: rect(q('.ui-film__top')),
    close: rect(q('.ui-film__top [aria-label="Close full screen"]')),
    // What a tap at the caption and at the bottom of the screen lands on: the player, not the page's tab bar.
    hitCc: (() => { const b = cc && cc.firstElementChild && cc.firstElementChild.getBoundingClientRect(); if (!b) return null; const h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!h && frame.contains(h); })(),
    hitBottom: (() => { const h = document.elementFromPoint(innerWidth / 2, innerHeight - 4); return !!h && frame.contains(h); })(),
    active: document.activeElement && (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.trim() || document.activeElement.tagName).slice(0, 40),
    activeInFrame: frame.contains(document.activeElement),
    fsEl: document.fullscreenElement ? document.fullscreenElement.className : null,
  };
}, t);

/** Inside the viewport (1px slack). */
const within = (r, s) => !!r && r.l >= -1 && r.t >= -1 && r.r <= s.vw + 1 && r.b <= s.vh + 1;
const overlaps = (a, b) => !!a && !!b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

/**
 * The player's own captions and full screen, on a page where the film at #main is already playing:
 * the overlay follows the cues, the toggle, the swap to the native track in picture in picture, and both
 * full-screen routes (the Fullscreen API on the frame, and the page route an iPhone gets, emulated by
 * taking the API away). Returns nothing; reports through check().
 */
async function captionAndFullScreenChecks(page, where, check) {
  // The overlay shows the active cue; the text track behind it is never showing at the same time.
  const a = await filmState(page, 0.5);
  check(a.cc === CUE_1 && a.ccVisible && a.ccHidden === 'true', `${where}: at 0.5s the overlay shows ${JSON.stringify(a.cc)} (visible ${a.ccVisible}, aria-hidden ${a.ccHidden})`);
  check(a.modes.length === 1 && a.modes[0] === 'hidden', `${where}: the captions track is ${JSON.stringify(a.modes)} under the overlay, not one hidden track`);
  const b = await filmState(page, 1.5);
  check(b.cc === CUE_2 && b.modes[0] !== 'showing', `${where}: at 1.5s the overlay shows ${JSON.stringify(b.cc)} (track ${b.modes})`);

  // The toggle hides and shows the overlay; off is off everywhere.
  const cc = page.locator('#main .ui-film__tools .ui-film__tool', { hasText: 'Captions' });
  await cc.click();
  const off = await filmState(page, 0.5);
  check(off.pressed === 'false' && off.cc === '' && off.modes[0] === 'disabled', `${where}: captions off: pressed ${off.pressed}, overlay ${JSON.stringify(off.cc)}, track ${off.modes}`);
  await cc.click();
  const on = await filmState(page, 0.5);
  check(on.pressed === 'true' && on.cc === CUE_1 && on.modes[0] === 'hidden', `${where}: captions on again: pressed ${on.pressed}, overlay ${JSON.stringify(on.cc)}, track ${on.modes}`);

  // Where the browser presents the video itself (picture in picture here), its own track takes over, and back.
  await page.evaluate(() => document.querySelector('#main .ui-film video').dispatchEvent(new Event('enterpictureinpicture')));
  const pip = await filmState(page, null);
  await page.evaluate(() => document.querySelector('#main .ui-film video').dispatchEvent(new Event('leavepictureinpicture')));
  const back = await filmState(page, null);
  check(pip.modes[0] === 'showing' && pip.cc === '' && back.modes[0] === 'hidden' && back.cc === CUE_1, `${where}: native presentation: track ${pip.modes} overlay ${JSON.stringify(pip.cc)}, after: track ${back.modes} overlay ${JSON.stringify(back.cc)}`);

  for (const route of ['element', 'page']) {
    const w = `${where}, full screen by ${route === 'page' ? 'the page route (no Fullscreen API, as on an iPhone)' : 'the Fullscreen API'}`;
    if (route === 'page') {
      await page.evaluate(() => {
        for (const k of ['requestFullscreen', 'webkitRequestFullscreen', 'webkitRequestFullScreen']) { delete Element.prototype[k]; delete HTMLElement.prototype[k]; }
        for (const k of ['fullscreenEnabled', 'webkitFullscreenEnabled']) Object.defineProperty(document, k, { configurable: true, get: () => undefined });
      });
    }
    // Scroll the page a little, so closing must give the same place back.
    await page.evaluate(() => { const f = document.querySelector('#main .ui-film'); f.scrollIntoView({ block: 'center' }); scrollBy(0, 37); });
    const before = await filmState(page, 0.5);
    const fullBtn = page.locator('#main .ui-film__tools .ui-film__tool', { hasText: 'Watch full screen' });
    await fullBtn.click();
    const opened = await page.waitForFunction((cls) => !!document.querySelector(`#main .ui-film__frame--${cls}`), route, { timeout: 4000 }).then(() => true, () => false);
    check(opened, `${w}: the player did not go full screen this way`);
    if (!opened) {
      if (route === 'element') await page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => undefined);
      continue;
    }
    const f = await filmState(page, 0.5);
    check(f.frame.l <= 1 && f.frame.t <= 1 && Math.abs(f.frame.w - f.vw) <= 1 && Math.abs(f.frame.h - f.vh) <= 1, `${w}: the frame does not fill the ${f.vw}x${f.vh} viewport (${JSON.stringify(f.frame)})`);
    // The video box fills the screen (the film letterboxed inside it), whatever the file's own size.
    check(within(f.video, f) && Math.abs(f.video.w - f.vw) <= 1 && Math.abs(f.video.h - f.vh) <= 1, `${w}: the video does not fill the ${f.vw}x${f.vh} viewport (${JSON.stringify(f.video)})`);
    check(f.cc === CUE_1 && f.ccVisible && within(f.ccRect, f) && f.hitCc, `${w}: the caption is not on screen in full screen (${JSON.stringify({ cc: f.cc, vis: f.ccVisible, r: f.ccRect, hit: f.hitCc })})`);
    check(f.modes[0] === 'hidden', `${w}: the native track is ${f.modes} beside the overlay (would draw twice)`);
    check(within(f.close, f) && within(f.bar, f) && within(f.top, f), `${w}: controls off screen (close ${JSON.stringify(f.close)}, bar ${JSON.stringify(f.bar)})`);
    check(!overlaps(f.ccRect, f.bar) && !overlaps(f.ccRect, f.top), `${w}: the caption overlaps the controls (cc ${JSON.stringify(f.ccRect)}, bar ${JSON.stringify(f.bar)}, top ${JSON.stringify(f.top)})`);
    check(f.hitBottom, `${w}: the page's tab bar or content shows over the full-screen player`);
    check(f.role === 'dialog' && f.active === 'Close full screen', `${w}: role ${f.role}, focus on ${JSON.stringify(f.active)}`);
    if (route === 'page') check(f.htmlOverflow === 'hidden' && f.bodyOverflow === 'hidden', `${w}: the page behind still scrolls (${f.htmlOverflow}/${f.bodyOverflow})`);
    else check(/ui-film__frame/.test(f.fsEl || ''), `${w}: the full-screen element is ${JSON.stringify(f.fsEl)}, not the player's frame`);
    // The caption toggle inside full screen.
    await page.locator('#main .ui-film__top .ui-film__chip', { hasText: 'Captions' }).click();
    const fOff = await filmState(page, null);
    await page.locator('#main .ui-film__top .ui-film__chip', { hasText: 'Captions' }).click();
    const fOn = await filmState(page, null);
    check(fOff.cc === '' && fOff.pressed === 'false' && fOn.cc === CUE_1 && fOn.modes[0] === 'hidden', `${w}: the captions toggle in full screen: off ${JSON.stringify(fOff.cc)}, on ${JSON.stringify(fOn.cc)} (${fOn.modes})`);
    // Tab stays in the player.
    let escaped = false;
    for (let i = 0; i < 8; i += 1) { await page.keyboard.press('Tab'); if (!(await page.evaluate(() => !!document.activeElement.closest('.ui-film__frame--full')))) escaped = true; }
    check(!escaped, `${w}: Tab leaves the full-screen player`);
    // Close: Escape on the page route, the Close button on the API route (the browser owns Escape there).
    if (route === 'page') await page.keyboard.press('Escape');
    else await page.locator('#main .ui-film__top [aria-label="Close full screen"]').click();
    const closed = await page.waitForFunction(() => !document.querySelector('#main .ui-film__frame--full') && !document.fullscreenElement, null, { timeout: 4000 }).then(() => true, () => false);
    const after = await filmState(page, 0.5);
    check(closed, `${w}: did not close (${after.full}, fullscreen element ${after.fsEl})`);
    check(Math.abs(after.scrollY - before.scrollY) <= 1 && after.htmlOverflow === before.htmlOverflow && after.bodyOverflow === before.bodyOverflow, `${w}: closing did not restore scroll (${before.scrollY} -> ${after.scrollY}) or overflow (${after.htmlOverflow}/${after.bodyOverflow})`);
    check(['l', 't', 'w', 'h'].every((k) => Math.abs(after.frame[k] - before.frame[k]) <= 1), `${w}: closing did not restore the layout (${JSON.stringify(before.frame)} -> ${JSON.stringify(after.frame)})`);
    check(after.active === 'Watch full screen' && after.role === null && after.cc === CUE_1, `${w}: after closing: focus ${JSON.stringify(after.active)}, role ${after.role}, overlay ${JSON.stringify(after.cc)}`);
  }
}

/** Local day number, as src/lib/dates.ts dayNumber(). */
const dayNumber = (d) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);

async function run({ browser, dist, key, openPage, navigate, measure }) {
  const failures = [];
  let checks = 0;
  const check = (ok, what) => { checks += 1; if (!ok) failures.push(what); return ok; };
  const site = makeFilmSite(dist);
  const log = [];
  const server = await serveStatic(site.root, { cacheControl: 'no-store', extra: artifactRoute(site.root), log });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const base = `${origin}/index.html`;
  const film = site.films.find((f) => f.id === PATH_FILM);
  const pathway = site.content.pathways.find((p) => p.id === PATH_FILM);
  const concept = site.films.find((f) => f.kind === 'concept');
  const filmless = site.content.pathways.find((p) => !site.films.some((f) => f.ref === p.id));
  // Course films are named by the course's slug, the id in its route (#course-sls-302).
  const courseFilm = site.films.find((f) => f.kind === 'course');
  const filmlessCourse = site.content.courses.map((c) => slug(c.code)).find((id) => !site.films.some((f) => f.kind === 'course' && f.ref === id));
  const PHONE = { width: 390, height: 844, scheme: 'light' };
  /** Errors other than the missing film's own 404s and aborted media fetches when a film is left. */
  // missing: the 404s are expected, and so is the console line Chromium writes for each (it names no URL).
  const realErrors = (errs, missing = false) => errs.splice(0).filter((e) => !e.includes(`/films/${MISSING}.`) && !(/request failed: .*\/films\/.*ERR_ABORTED/.test(e)) && !(missing && /^console: Failed to load resource: .*404/.test(e)));
  const errCheck = (errs, where, missing = false) => { const e = realErrors(errs, missing); check(e.length === 0, `${where}: ${e.join(' | ')}`); };
  const fail = (where, e) => check(false, `${where}: ${String(e && e.message || e).split('\n')[0]}`);
  const vid = (page) => page.locator('#main .ui-film video');

  /** Wait in the page until the film's time has moved (or it played to its end). */
  const advanced = (page, timeout = 8000) => page.waitForFunction(() => {
    const v = document.querySelector('#main .ui-film video');
    return v && (v.currentTime > 0.25 || v.ended);
  }, null, { timeout }).then(() => true, () => false);

  // ── the pathway page: card, keyboard, playback, captions, Range, pausing ──
  {
    const { ctx, page, errs } = await openPage(browser, base, { ...PHONE, key, hash: `path-${PATH_FILM}` });
    const where = `#path-${PATH_FILM}`;
    try {
      await navigate(page, `path-${PATH_FILM}`);
      const card = await page.evaluate(() => {
        const fig = document.querySelector('#main .ui-film');
        const work = [...document.querySelectorAll('#main h2')].find((h) => h.textContent.trim() === 'The work');
        const header = document.querySelector('#main .ui-page-header');
        const img = fig && fig.querySelector('img.ui-film__poster');
        const v = fig && fig.querySelector('video');
        const intro = document.querySelector('#main .path-filmed__intro');
        return {
          n: document.querySelectorAll('#main .ui-film').length,
          afterHeader: !!(fig && header && header.compareDocumentPosition(fig) & Node.DOCUMENT_POSITION_FOLLOWING),
          beforeWork: !!(fig && work && fig.compareDocumentPosition(work) & Node.DOCUMENT_POSITION_FOLLOWING),
          poster: !!(img && img.complete && img.naturalWidth > 0),
          src: v && v.getAttribute('src'), preload: v && v.preload, autoplay: v && v.autoplay, controls: v && v.controls,
          intro: intro && intro.textContent.trim(),
          meta: fig && fig.querySelector('.ui-film__meta').textContent.trim(),
        };
      });
      check(card.n === 1, `${where}: ${card.n} film cards`);
      check(card.afterHeader && card.beforeWork, `${where}: the film is not between the summary and "The work"`);
      check(card.poster, `${where}: the poster did not load`);
      check(card.src === null && card.preload === 'none' && !card.autoplay && !card.controls, `${where}: the film loads or plays before the press (${JSON.stringify(card)})`);
      check(card.intro === `A ${film.seconds}-second look at this path`, `${where}: lead-in reads ${JSON.stringify(card.intro)}`);
      check(/^2 seconds, test clip$/.test(card.meta || ''), `${where}: length line reads ${JSON.stringify(card.meta)}`);
      check(!log.some((r) => r.path.endsWith('.mp4') || r.path.endsWith('.vtt')), `${where}: the film or captions were fetched before the press`);
      const play = page.getByRole('button', { name: `Play the film: ${film.title}, 2 seconds`, exact: true });
      check((await play.count()) === 1, `${where}: no play button named for the film`);

      // Keyboard: Tab to the play button, see the focus ring, press Enter.
      let focused = false;
      for (let i = 0; i < 80 && !focused; i += 1) {
        await page.keyboard.press('Tab');
        focused = await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('ui-film__start'));
      }
      check(focused, `${where}: Tab never reaches the play button`);
      if (focused) {
        const ring = await page.evaluate(() => { const b = document.activeElement; const cs = getComputedStyle(b); return { fv: b.matches(':focus-visible'), style: cs.outlineStyle, width: parseFloat(cs.outlineWidth) }; });
        check(ring.fv && ring.style !== 'none' && ring.width >= 2, `${where}: no visible focus on the play button (${JSON.stringify(ring)})`);
        await page.keyboard.press('Enter');
      } else await play.click();
      check(await advanced(page), `${where}: the film did not play after Enter`);
      const after = await page.evaluate(() => {
        const v = document.querySelector('#main .ui-film video');
        const bar = document.querySelector('#main .ui-film__bar');
        const tt = v.textTracks[0];
        return {
          src: v.getAttribute('src'), controls: v.controls, playsInline: v.playsInline, muted: v.muted,
          trackEls: v.querySelectorAll('track').length, n: v.textTracks.length,
          track: tt ? { kind: tt.kind, language: tt.language, label: tt.label, cues: tt.cues ? tt.cues.length : 0 } : null,
          bar: bar ? [...bar.querySelectorAll('button, input')].map((x) => x.getAttribute('aria-label')) : null,
        };
      });
      // Our own controls, never the browser's (whose full-screen button would lose the captions on an iPhone).
      check(!after.controls && after.playsInline && !after.muted, `${where}: once playing: ${JSON.stringify(after)}`);
      check(JSON.stringify(after.bar) === JSON.stringify(['Pause', 'Position in the film', 'Mute']) || JSON.stringify(after.bar) === JSON.stringify(['Play', 'Position in the film', 'Mute']), `${where}: the player's controls are ${JSON.stringify(after.bar)}`);
      // The plain site draws captions from the bundle's cues too: no <track>, no captions file.
      check(after.trackEls === 0 && after.n === 1 && after.track && after.track.kind === 'captions' && after.track.language === 'en' && after.track.cues === 2, `${where}: not one English captions track built from the cues (${JSON.stringify(after)})`);
      const mp4 = log.filter((r) => r.path === `/films/${PATH_FILM}.mp4`);
      check(mp4.length > 0 && mp4.every((r) => r.range && r.status === 206), `${where}: the film was not fetched with Range requests (${JSON.stringify(mp4.slice(0, 3))})`);

      // The player's own captions, the toggle, and full screen by both routes.
      await captionAndFullScreenChecks(page, where, check);
      check(!log.some((r) => r.path.endsWith('.vtt')), `${where}: a captions file was fetched though the cues are in the bundle`);

      // A hidden tab pauses the film.
      const replay = () => page.evaluate(async () => {
        const v = document.querySelector('#main .ui-film video');
        v.currentTime = 0; v.loop = true;
        try { await v.play(); } catch (e) { return `play() rejected: ${e.name}`; }
        return v.paused ? 'still paused' : 'playing';
      });
      const r1 = await replay();
      check(r1 === 'playing', `${where}: could not play again (${r1})`);
      const hidden = await page.evaluate(async () => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
        await new Promise((r) => setTimeout(r, 100));
        const v = document.querySelector('#main .ui-film video');
        const paused = v.paused;
        delete document.hidden;
        return paused;
      });
      check(hidden, `${where}: a hidden tab does not pause the film`);

      // Leaving the page pauses it.
      const r2 = await replay();
      check(r2 === 'playing', `${where}: could not play again before leaving (${r2})`);
      await page.evaluate(() => { window.__aoFilm = document.querySelector('#main .ui-film video'); });
      await navigate(page, 'pathways');
      const left = await page.evaluate(() => ({ paused: window.__aoFilm.paused, attached: document.contains(window.__aoFilm), cards: document.querySelectorAll('#main .ui-film').length }));
      check(left.paused && !left.attached && left.cards === 0, `${where}: leaving the page: ${JSON.stringify(left)}`);

      // The hub: "Watch first" lists the films' pathways, and their rows carry the film marker.
      const hub = await page.evaluate(() => {
        const h2 = [...document.querySelectorAll('#main h2')].map((h) => h.textContent.trim());
        const sec = [...document.querySelectorAll('#main section')].find((s) => /Watch first/.test(s.querySelector('h2')?.textContent || ''));
        return { first: h2[0], links: sec ? [...sec.querySelectorAll('a')].map((a) => a.getAttribute('href')) : [], marks: [...document.querySelectorAll('#main .path-row__film')].map((m) => m.textContent.trim()) };
      });
      check(hub.first === 'Watch first', `#pathways: the first section is ${JSON.stringify(hub.first)}, not "Watch first"`);
      const filmedPaths = site.films.filter((f) => f.kind === 'pathway').map((f) => `#path-${f.ref}`);
      check(filmedPaths.every((h) => hub.links.includes(h)) && hub.links.length === filmedPaths.length, `#pathways: "Watch first" links ${hub.links.join(', ')}`);
      check(hub.marks.includes('Film, 2 seconds'), `#pathways: no "Film, 2 seconds" marker (${hub.marks.join(' | ')})`);

      // A concept film, and a pathway without one.
      await navigate(page, `c-${concept.ref}`);
      const c = await page.evaluate(() => ({ n: document.querySelectorAll('#main .ui-film').length, intro: (document.querySelector('#main .field-film__intro') || {}).textContent }));
      check(c.n === 1 && c.intro === 'A 2-second look at this idea', `#c-${concept.ref}: concept film ${JSON.stringify(c)}`);
      await navigate(page, `path-${filmless.id}`);
      const none = await page.evaluate(() => document.querySelectorAll('#main .ui-film, #main .path-filmed').length);
      check(none === 0, `#path-${filmless.id}: film UI on a pathway without a film`);

      // A course film: the marker in the course list, the card after the header and before the ideas, playback.
      await navigate(page, 'courses');
      const list = await page.evaluate((href) => {
        const row = [...document.querySelectorAll('#main a')].find((a) => a.getAttribute('href') === href);
        return { marks: [...document.querySelectorAll('#main .path-row__film')].map((m) => m.textContent.trim()), inRow: !!(row && row.querySelector('.path-row__film')) };
      }, `#course-${courseFilm.ref}`);
      check(list.inRow && list.marks.length === site.films.filter((f) => f.kind === 'course').length, `#courses: the film marker ${JSON.stringify(list)}`);
      await navigate(page, `course-${courseFilm.ref}`);
      const cc = await page.evaluate(() => {
        const fig = document.querySelector('#main .ui-film');
        const ideas = [...document.querySelectorAll('#main h2')].find((h) => /Ideas a student is likely to meet/.test(h.textContent));
        const header = document.querySelector('#main .ui-page-header');
        const v = fig && fig.querySelector('video');
        return {
          n: document.querySelectorAll('#main .ui-film').length,
          intro: (document.querySelector('#main .path-filmed__intro') || {}).textContent,
          afterHeader: !!(fig && header && header.compareDocumentPosition(fig) & Node.DOCUMENT_POSITION_FOLLOWING),
          beforeIdeas: !!(fig && ideas && fig.compareDocumentPosition(ideas) & Node.DOCUMENT_POSITION_FOLLOWING),
          src: v && v.getAttribute('src'), preload: v && v.preload,
        };
      });
      check(cc.n === 1 && cc.intro === 'A 2-second look at this course' && cc.afterHeader && cc.beforeIdeas, `#course-${courseFilm.ref}: course film ${JSON.stringify(cc)}`);
      check(cc.src === null && cc.preload === 'none', `#course-${courseFilm.ref}: the film loads before the press (${JSON.stringify(cc)})`);
      await page.getByRole('button', { name: `Play the film: ${courseFilm.title}, 2 seconds`, exact: true }).click();
      check(await advanced(page), `#course-${courseFilm.ref}: the course film did not play`);
      await navigate(page, `course-${filmlessCourse}`);
      const noneC = await page.evaluate(() => ({ ui: document.querySelectorAll('#main .ui-film, #main .path-filmed').length, h2: [...document.querySelectorAll('#main h2')].map((h) => h.textContent.trim()) }));
      check(noneC.ui === 0 && noneC.h2.some((t) => /Ideas a student/.test(t)), `#course-${filmlessCourse}: a course without a film ${JSON.stringify(noneC)}`);
    } catch (e) { fail(where, e); }
    errCheck(errs, where);
    await ctx.close();
  }

  // ── a film whose files are missing ──
  {
    const where = `#path-${MISSING}`;
    const { ctx, page, errs } = await openPage(browser, base, { ...PHONE, key, hash: `path-${MISSING}` });
    try {
      await navigate(page, `path-${MISSING}`);
      await page.waitForTimeout(300);
      const placeholder = await page.evaluate(() => (document.querySelector('#main .ui-film__placeholder') || {}).textContent);
      check(placeholder === 'A film whose files are missing', `${where}: a missing poster shows ${JSON.stringify(placeholder)}, not the title`);
      await page.locator('#main .ui-film__start').click();
      const msg = page.locator('#main .ui-film__msg');
      const shown = await msg.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false);
      check(shown, `${where}: no error state after play`);
      if (shown) {
        const st = await page.evaluate(() => {
          const v = document.querySelector('#main .ui-film video');
          return { text: document.querySelector('#main .ui-film__msg-text').textContent, videoHidden: getComputedStyle(v).visibility === 'hidden', controls: v.controls };
        });
        check(st.text === 'This film did not load.' && st.videoHidden && !st.controls, `${where}: error state ${JSON.stringify(st)}`);
        const again = page.getByRole('button', { name: 'Try again', exact: true });
        check((await again.count()) === 1, `${where}: no Try again`);
        await again.click();
        const back = await msg.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false);
        check(back, `${where}: Try again on a missing film does not settle back to the message`);
      }
      const text = await page.evaluate(() => document.getElementById('main').innerText);
      check(/The work/.test(text) && /First steps/.test(text), `${where}: the page text is not complete beside a failed film`);
      const other404 = log.filter((q) => q.status === 404 && !q.path.startsWith(`/films/${MISSING}.`));
      check(other404.length === 0, `${where}: unexpected 404s ${other404.map((q) => q.path).join(', ')}`);
    } catch (e) { fail(where, e); }
    errCheck(errs, where, true);
    await ctx.close();
  }

  // ── Today: a stretch pathway with a film says so ──
  {
    const where = '#today stretch';
    // A day whose stretch is a pathway (kinds rotate by day number), every pathway with a film, one concept learned.
    let day = new Date(); day.setHours(12, 0, 0, 0);
    while (((dayNumber(day) % 3) + 3) % 3 !== 2) day = new Date(day.getTime() + 86400000);
    const all = site.content.pathways.map((p) => ({ ...film, id: p.id, ref: p.id }));
    const learnedAt = day.getTime() - 86400000;
    const state = { v: 1, prefs: { welcomed: true, at: 1 }, concepts: { [site.content.concepts[0].id]: { seen: learnedAt, learned: learnedAt, at: learnedAt } } };
    // Its own site (a service worker would answer content.json from its cache, past any test route).
    const todaySite = makeFilmSite(dist, all);
    const todayServer = await serveStatic(todaySite.root, { cacheControl: 'no-store' });
    const todayBase = `http://127.0.0.1:${todayServer.address().port}/index.html`;
    const { ctx, page, errs } = await openPage(browser, todayBase, { ...PHONE, key, hash: 'about', state });
    try {
      await page.clock.setFixedTime(day);
      await page.goto(`${todayBase}#today`, { waitUntil: 'load' });
      await navigate(page, 'today');
      const st = await page.evaluate(() => ({ text: (document.querySelector('#main .today-stretch') || {}).innerText || '', film: (document.querySelector('#main .today-stretch__film') || {}).textContent || '' }));
      check(st.text && st.film.trim() === 'Includes a short film, 2 seconds.', `${where}: stretch card ${JSON.stringify(st).slice(0, 200)}`);
    } catch (e) { fail(where, e); }
    errCheck(errs, where);
    await ctx.close();
    todayServer.close();
    fs.rmSync(todaySite.root, { recursive: true, force: true });
  }

  // ── layout: the pathway page with a film at five sizes ──
  for (const size of [
    { name: 'phone', width: 390, height: 844 }, { name: 'fold-closed', width: 466, height: 678 },
    { name: 'fold-open', width: 626, height: 890 }, { name: 'fold-side', width: 890, height: 626 },
    { name: 'desk', width: 1280, height: 800 },
  ]) {
    for (const scheme of size.name === 'phone' || size.name === 'desk' ? ['light', 'dark'] : ['light']) {
      const where = `layout ${size.name} ${scheme} ${size.width}x${size.height}`;
      const { ctx, page, errs } = await openPage(browser, base, { width: size.width, height: size.height, scheme, key, hash: `path-${PATH_FILM}` });
      try {
        await navigate(page, `path-${PATH_FILM}`);
        const m = await measure(page);
        check(m.sw <= m.cw, `${where}: sideways scroll ${m.sw} > ${m.cw}`);
        check(m.barTop === null || m.maxBottom <= m.barTop + 0.5, `${where}: under the tab bar: ${m.maxBottom} > ${m.barTop} (${m.last})`);
        const geo = await page.evaluate(() => {
          const fig = document.querySelector('#main .ui-film');
          const btn = fig.querySelector('.ui-film__start');
          btn.scrollIntoView({ block: 'center' });
          const b = btn.getBoundingClientRect();
          const f = fig.getBoundingClientRect();
          const text = document.querySelector('#main .path-filmed__text').getBoundingClientRect();
          const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
          const bar = document.querySelector('.shell-tabbar');
          const barTop = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().top : innerHeight;
          return {
            reachable: !!hit && btn.contains(hit), onScreen: b.top >= 0 && b.bottom <= barTop + 0.5,
            cardH: f.height, vh: innerHeight, vw: innerWidth, figLeft: f.left, figRight: f.right, figTop: f.top,
            textLeft: text.left, textRight: text.right, textTop: text.top, textBottom: text.bottom,
          };
        });
        check(geo.reachable && geo.onScreen, `${where}: the play button is not reachable (${JSON.stringify(geo)})`);
        if (size.width >= 600) {
          // Beside the text: the whole card fits on screen.
          check(geo.cardH <= geo.vh - 64, `${where}: the film card is ${Math.round(geo.cardH)}px tall in a ${geo.vh}px viewport`);
          check(geo.figLeft >= geo.textRight - 1 && geo.figTop < geo.textBottom, `${where}: the film is not beside the text (${JSON.stringify(geo)})`);
        } else {
          // Above the text on a phone: the card takes no more than about two thirds of the screen.
          check(geo.cardH <= geo.vh * 0.72, `${where}: the film card is ${Math.round(geo.cardH)}px tall in a ${geo.vh}px viewport`);
          const mid = (geo.figLeft + geo.figRight) / 2;
          check(Math.abs(mid - geo.vw / 2) < 24 && geo.figTop < geo.textTop, `${where}: the film is not a centered card above the text (${JSON.stringify(geo)})`);
        }
      } catch (e) { fail(where, e); }
      errCheck(errs, where);
      await ctx.close();
    }
  }

  // ── the artifact page: films shown from supporting files beside the page, by bare path ──
  // Its own copy, with ?v= stamps on every path as a real build writes them, served by a host that
  // answers 404 to any films/ request carrying a query string: the page must ask for the bare paths.
  {
    const stamp = (x) => `${x}?v=0123456789`;
    const list = JSON.parse(fs.readFileSync(path.join(FIXTURE, 'films.json'), 'utf8')).map((f) => ({ ...f, src: stamp(f.src), captions: stamp(f.captions), poster: stamp(f.poster) }));
    const aSite = makeFilmSite(dist, list);
    const alog = [];
    const queried = [];
    const vttAsked = [];
    const page404 = hostRoute(aSite.root);
    const aServer = await serveStatic(aSite.root, {
      cacheControl: 'no-store', log: alog,
      extra: (req, res, p) => {
        // Like the claude.ai host: it will not serve captions files at all.
        if (p.endsWith('.vtt')) { vttAsked.push(req.url); res.writeHead(404); res.end('no .vtt here'); return true; }
        if (p.startsWith('/films/') && req.url.includes('?')) { queried.push(req.url); res.writeHead(404); res.end('no query strings here'); return true; }
        return page404(req, res, p);
      },
    });
    const aUrl = `http://127.0.0.1:${aServer.address().port}/artifact.html`;

    // Playback, the hub, a concept film and Today.
    {
      const where = 'artifact page';
      const { ctx, page, errs } = await openPage(browser, aUrl, { ...PHONE, key, hash: `path-${PATH_FILM}` });
      const vttSeen = [];
      ctx.on('request', (q) => { if (/\.vtt(?:[?#]|$)/.test(q.url())) vttSeen.push(q.url()); });
      try {
        const marker = await page.evaluate(() => !!document.querySelector('meta[name="ao-standalone"]'));
        check(!marker, `${where}: the page carries the plain-site marker`);
        await navigate(page, `path-${PATH_FILM}`);
        const card = await page.evaluate(() => {
          const fig = document.querySelector('#main .ui-film');
          const img = fig && fig.querySelector('img.ui-film__poster');
          const v = fig && fig.querySelector('video');
          return { n: document.querySelectorAll('#main .ui-film').length, poster: !!(img && img.complete && img.naturalWidth > 0), posterSrc: img && img.getAttribute('src'), src: v && v.getAttribute('src'), preload: v && v.preload };
        });
        check(card.n === 1, `${where} #path-${PATH_FILM}: ${card.n} film cards`);
        check(card.poster && card.posterSrc === `films/${PATH_FILM}.jpg`, `${where} #path-${PATH_FILM}: poster ${JSON.stringify(card)}`);
        check(card.src === null && card.preload === 'none', `${where} #path-${PATH_FILM}: the film loads before the press (${JSON.stringify(card)})`);
        await page.getByRole('button', { name: `Play the film: ${film.title}, 2 seconds`, exact: true }).click();
        check(await advanced(page), `${where} #path-${PATH_FILM}: the film did not play`);
        const after = await page.evaluate(() => {
          const v = document.querySelector('#main .ui-film video');
          const tt = [...v.textTracks];
          const t = tt[0];
          return {
            src: v.getAttribute('src'), trackEls: v.querySelectorAll('track').length, n: tt.length, controls: v.controls,
            kind: t && t.kind, label: t && t.label, language: t && t.language,
            cues: t && t.cues ? [...t.cues].map((c) => c.text) : null,
          };
        });
        check(after.src === `films/${PATH_FILM}.mp4`, `${where}: film path ${JSON.stringify(after.src)}`);
        check(after.trackEls === 0 && after.n === 1 && after.kind === 'captions' && after.language === 'en' && after.label === 'English' && !after.controls, `${where}: not one English captions track built in the page (${JSON.stringify(after)})`);
        check(JSON.stringify(after.cues) === JSON.stringify([CUE_1, CUE_2]), `${where}: the track does not carry the bundle's cues (${JSON.stringify(after.cues)})`);

        // The overlay, the toggle, and full screen by both routes, as on the plain site.
        await captionAndFullScreenChecks(page, where, check);
        const mp4 = alog.filter((r) => r.path === `/films/${PATH_FILM}.mp4`);
        check(mp4.length > 0 && mp4.every((r) => r.status === 206), `${where}: the film was not served (${JSON.stringify(mp4.slice(0, 3))})`);

        await navigate(page, 'pathways');
        const hub = await page.evaluate(() => ({ first: (document.querySelector('#main h2') || {}).textContent, marks: [...document.querySelectorAll('#main .path-row__film')].map((m) => m.textContent.trim()) }));
        check(hub.first && hub.first.trim() === 'Watch first' && hub.marks.includes('Film, 2 seconds'), `${where} #pathways: ${JSON.stringify(hub)}`);
        await navigate(page, `c-${concept.ref}`);
        const c = await page.evaluate(() => document.querySelectorAll('#main .ui-film').length);
        check(c === 1, `${where} #c-${concept.ref}: ${c} film cards`);
        // A course film, by bare path beside the page, and a course without one.
        await navigate(page, `course-${courseFilm.ref}`);
        const ac = await page.evaluate(() => {
          const img = document.querySelector('#main .ui-film img.ui-film__poster');
          return { n: document.querySelectorAll('#main .ui-film').length, intro: (document.querySelector('#main .path-filmed__intro') || {}).textContent, poster: !!(img && img.complete && img.naturalWidth > 0), posterSrc: img && img.getAttribute('src') };
        });
        check(ac.n === 1 && ac.intro === 'A 2-second look at this course' && ac.poster && ac.posterSrc === courseFilm.poster.split('?')[0], `${where} #course-${courseFilm.ref}: ${JSON.stringify(ac)}`);
        await page.getByRole('button', { name: `Play the film: ${courseFilm.title}, 2 seconds`, exact: true }).click();
        check(await advanced(page), `${where} #course-${courseFilm.ref}: the course film did not play`);
        const acSrc = await page.evaluate(() => document.querySelector('#main .ui-film video').getAttribute('src'));
        check(acSrc === courseFilm.src.split('?')[0], `${where} #course-${courseFilm.ref}: film path ${JSON.stringify(acSrc)}`);
        await navigate(page, `course-${filmlessCourse}`);
        const acNone = await page.evaluate(() => document.querySelectorAll('#main .ui-film, #main .path-filmed').length);
        check(acNone === 0, `${where} #course-${filmlessCourse}: film UI on a course without a film`);
        for (const r of [`path-${filmless.id}`, 'today']) {
          await navigate(page, r);
          const m = await measure(page);
          check(m.h1s.length === 1 && m.sw <= m.cw, `${where} #${r}: h1s ${JSON.stringify(m.h1s)}, scroll ${m.sw} > ${m.cw}`);
        }
        check(queried.length === 0, `${where}: asked for films with a query string: ${queried.join(', ')}`);
        check(vttAsked.length === 0 && vttSeen.length === 0, `${where}: asked for a captions file: ${[...vttAsked, ...vttSeen].join(', ')}`);
      } catch (e) { fail(where, e); }
      errCheck(errs, where);
      await ctx.close();
    }

    // Inside an iframe like the claude.ai host's, which does not allow the Fullscreen API: the page route
    // fills the iframe, with the caption on screen, and Escape gives the page back.
    {
      const where = 'artifact page in a host iframe';
      const ctx = await browser.newContext({ viewport: { width: PHONE.width, height: PHONE.height }, colorScheme: 'light', deviceScaleFactor: 1 });
      await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (q) => q.fulfill({ status: 200, contentType: 'text/css', body: '' }));
      await ctx.addInitScript((k) => { try { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ v: 1, prefs: { welcomed: true, at: 1 } })); } catch { /* fine */ } }, key);
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(`pageerror: ${e.message.slice(0, 300)}`));
      page.on('console', (m) => { if (m.type() === 'error') errs.push(`console: ${m.text().slice(0, 300)}`); });
      try {
        await page.goto(`${aUrl.replace('127.0.0.1', 'localhost').replace('/artifact.html', '/host.html')}?r=path-${PATH_FILM}`, { waitUntil: 'load' });
        const art = page.frameLocator('#art');
        await art.locator('#main .ui-film__start').waitFor({ timeout: 15000 });
        const fr = page.frames().find((x) => /\/artifact\.html/.test(x.url()));
        const allowed = await fr.evaluate(() => document.fullscreenEnabled);
        check(allowed === false, `${where}: the test iframe allows full screen (${allowed}), so it is not like the host`);
        await art.locator('#main .ui-film__start').click();
        const moved = await fr.waitForFunction(() => { const v = document.querySelector('#main .ui-film video'); return v && (v.currentTime > 0.25 || v.ended); }, null, { timeout: 8000 }).then(() => true, () => false);
        check(moved, `${where}: the film did not play`);
        await art.locator('#main .ui-film__tools .ui-film__tool', { hasText: 'Watch full screen' }).click();
        const opened = await fr.waitForFunction(() => !!document.querySelector('#main .ui-film__frame--page'), null, { timeout: 4000 }).then(() => true, () => false);
        check(opened, `${where}: the page route did not open`);
        const f = await filmState(fr, 0.5);
        check(f.frame && Math.abs(f.frame.w - f.vw) <= 1 && Math.abs(f.frame.h - f.vh) <= 1 && f.frame.t <= 1, `${where}: the player does not fill the iframe (${JSON.stringify(f.frame)} in ${f.vw}x${f.vh})`);
        check(f.cc === CUE_1 && within(f.ccRect, f) && f.hitCc && f.modes[0] === 'hidden' && within(f.close, f), `${where}: caption ${JSON.stringify(f.cc)} at ${JSON.stringify(f.ccRect)}, track ${f.modes}, close ${JSON.stringify(f.close)}`);
        await page.keyboard.press('Escape');
        const closed = await fr.waitForFunction(() => !document.querySelector('#main .ui-film__frame--full'), null, { timeout: 4000 }).then(() => true, () => false);
        check(closed, `${where}: Escape did not close it`);
      } catch (e) { fail(where, e); }
      const other = errs.filter((e) => !/request failed: .*\/films\/.*ERR_ABORTED/.test(e));
      check(other.length === 0, `${where}: ${other.join(' | ')}`);
      await ctx.close();
    }

    // A film whose files were not published: placeholder, then "did not load", and the page stays whole.
    {
      const where = `artifact page #path-${MISSING}`;
      const { ctx, page, errs } = await openPage(browser, aUrl, { ...PHONE, key, hash: `path-${MISSING}` });
      try {
        await navigate(page, `path-${MISSING}`);
        await page.waitForTimeout(300);
        const placeholder = await page.evaluate(() => (document.querySelector('#main .ui-film__placeholder') || {}).textContent);
        check(placeholder === 'A film whose files are missing', `${where}: a missing poster shows ${JSON.stringify(placeholder)}`);
        await page.locator('#main .ui-film__start').click();
        const shown = await page.locator('#main .ui-film__msg').waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false);
        const text = await page.evaluate(() => ({ msg: (document.querySelector('#main .ui-film__msg-text') || {}).textContent, main: document.getElementById('main').innerText }));
        check(shown && text.msg === 'This film did not load.', `${where}: error state ${JSON.stringify(text.msg)}`);
        check(/The work/.test(text.main) && /First steps/.test(text.main), `${where}: the page text is not complete beside a failed film`);
      } catch (e) { fail(where, e); }
      errCheck(errs, where, true);
      await ctx.close();
    }

    // A host that blocks media: every films/ request fails. Placeholder and "did not load", no page error.
    {
      const where = 'artifact page, media blocked';
      const { ctx, page, errs } = await openPage(browser, aUrl, { ...PHONE, key, hash: `path-${PATH_FILM}` });
      await ctx.route(/\/films\//, (q) => q.abort('blockedbyclient'));
      try {
        // The page opened before the block was in place: load it again under the block.
        await page.reload({ waitUntil: 'load' });
        await navigate(page, `path-${PATH_FILM}`);
        await page.waitForTimeout(300);
        const placeholder = await page.evaluate(() => (document.querySelector('#main .ui-film__placeholder') || {}).textContent);
        check(placeholder === film.title, `${where}: a blocked poster shows ${JSON.stringify(placeholder)}, not the title`);
        await page.locator('#main .ui-film__start').click();
        const shown = await page.locator('#main .ui-film__msg').waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false);
        const st = await page.evaluate(() => ({ msg: (document.querySelector('#main .ui-film__msg-text') || {}).textContent, h1: document.querySelectorAll('h1').length, main: document.getElementById('main').innerText }));
        check(shown && st.msg === 'This film did not load.', `${where}: error state ${JSON.stringify(st.msg)}`);
        check(st.h1 === 1 && /The work/.test(st.main), `${where}: the page is not whole (${st.h1} h1)`);
        await navigate(page, 'pathways');
        const m = await measure(page);
        check(m.h1s.length === 1, `${where} #pathways: h1s ${JSON.stringify(m.h1s)}`);
      } catch (e) { fail(where, e); }
      // The blocked requests and Chromium's console lines for them are expected; nothing else is.
      const other = errs.splice(0).filter((e) => !/\/films\/.*ERR_BLOCKED_BY_CLIENT/.test(e) && !/^console: Failed to load resource: net::ERR_BLOCKED_BY_CLIENT/.test(e));
      check(other.length === 0, `${where}: ${other.join(' | ')}`);
      await ctx.close();
    }

    aServer.close();
    fs.rmSync(aSite.root, { recursive: true, force: true });
  }

  server.close();
  fs.rmSync(site.root, { recursive: true, force: true });
  return { checks, failures };
}

module.exports = { run, makeFilmSite, artifactRoute, hostRoute, filmState, PATH_FILM, CUE_1 };
