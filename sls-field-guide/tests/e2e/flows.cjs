/*
 * Interaction flows for the smoke test, at phone size (390x844, light), against whatever content the
 * dist holds. Called from smoke.cjs with --flows or --full; not run on its own.
 *
 *   lessons      three concepts from different strands: guess, read, say it, check, skip the teach-back, finish
 *   quiz         the 10-question mixed quiz to its summary
 *   review       the daily review after seeding 40 learned concepts whose cards are due
 *   search       global search for a few terms: results appear and Enter navigates
 *   glossary     the filter narrows the list and can empty it
 *   people       the Mānoa filter narrows the list
 *   timeline     a strand filter shows only that strand's events
 *   field        every concept has a mark on the map, each a link with an accessible name
 *   timings      first render of the field map, the glossary and the people list
 *   items        (--full only) every practice item, through a drill of every concept, answered correctly
 *                from the content: each must render, take the answer, and be marked right
 */
const PHONE = { width: 390, height: 844, scheme: 'light' };
const SLOW_MS = 1500;

/** Local day number, as src/lib/dates.ts dayNumber(). */
function dayNumber(d = new Date()) {
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
}

async function run({ browser, base, key, content, openPage, navigate, PLACEHOLDER, full = false }) {
  const failures = [];
  const timings = [];
  let checks = 0;
  const check = (ok, what) => { checks += 1; if (!ok) failures.push(what); return ok; };

  const itemsByConcept = new Map();
  for (const it of content.items) {
    if (!itemsByConcept.has(it.concept)) itemsByConcept.set(it.concept, []);
    itemsByConcept.get(it.concept).push(it);
  }

  /** Main-region text, checked for leaked placeholders. */
  async function leakCheck(page, where) {
    const text = await page.evaluate(() => (document.getElementById('main') || document.body).innerText || '');
    const m = text.match(PLACEHOLDER);
    let ctx = '';
    if (m) { const i = text.indexOf(m[0]); ctx = text.slice(Math.max(0, i - 60), i + 30).replace(/\s+/g, ' '); }
    check(!m, `${where}: placeholder "${m && m[0]}" in text: …${ctx}…`);
  }

  function errCheck(errs, where) {
    const e = errs.splice(0);
    check(e.length === 0, `${where}: ${e.join(' | ')}`);
  }

  const main = (page) => page.locator('#main');
  const btn = (page, name) => main(page).getByRole('button', { name, exact: true });

  /**
   * Answer whatever item the player shows, whatever its type, through its controls, until it calls onDone
   * (the reveal's Continue or a self-grade). Returns a short trace, or throws if the item gets stuck.
   */
  async function answerItem(page, where) {
    const trace = [];
    for (let step = 0; step < 24; step += 1) {
      const item = main(page).locator('.ui-item').last();
      await item.waitFor({ state: 'visible', timeout: 4000 });
      const type = await item.getAttribute('data-type');
      const has = async (sel) => (await item.locator(sel).count()) > 0 && item.locator(sel).first().isVisible();
      if (await has('.ui-sure__btn')) { await item.locator('.ui-sure__btn').first().click(); trace.push('sure'); continue; }
      if (await has('.ui-grade__btn')) { await item.locator('.ui-grade__btn').nth(2).click(); trace.push('grade'); return trace; }
      const cont = item.locator('.ui-item__reveal .ui-item__actions button');
      if ((await cont.count()) > 0 && (await cont.first().isVisible())) {
        await leakCheck(page, `${where} reveal (${type})`);
        await cont.first().click(); trace.push('continue'); return trace;
      }
      if (type === 'mcq' || type === 'tf') {
        await item.locator('.ui-choice:not([disabled])').first().click(); trace.push('choose'); continue;
      }
      if (type === 'cloze') {
        const blank = item.locator('input.ui-item__blank');
        if ((await blank.count()) && (await blank.isVisible())) {
          await blank.fill('a guess');
          await item.getByRole('button', { name: 'Check', exact: true }).click(); trace.push('cloze'); continue;
        }
      }
      if (type === 'recall') {
        const show = item.getByRole('button', { name: 'Show answer', exact: true });
        if ((await show.count()) && (await show.isVisible())) {
          const box = item.locator('textarea');
          if (await box.count()) await box.first().fill('An answer in my own words.');
          await show.click(); trace.push('show'); continue;
        }
      }
      if (type === 'match') {
        const left = item.locator('.ui-match__col').first().locator('.ui-match__btn:not(.is-paired)');
        const right = item.locator('.ui-match__col').nth(1).locator('.ui-match__btn:not(.is-paired)');
        if ((await left.count()) && (await right.count())) {
          await left.first().click(); await right.first().click(); trace.push('pair'); continue;
        }
      }
      if (type === 'match' || type === 'order') {
        const c = item.getByRole('button', { name: 'Check', exact: true });
        if ((await c.count()) && (await c.isEnabled())) { await c.click(); trace.push('check'); continue; }
      }
      await page.waitForTimeout(150);
      trace.push(`wait(${type})`);
    }
    throw new Error(`${where}: item did not finish: ${trace.join(',')}`);
  }

  const itemById = new Map(content.items.map((i) => [i.id, i]));
  const SESSION_KEY = 'ao.session.v1';

  /** The item the session runner shows now, read from the session's sessionStorage mirror. */
  const currentItemId = (page) => page.evaluate((k) => { try { return JSON.parse(sessionStorage.getItem(k) || 'null')?.queue?.[0] ?? null; } catch { return null; } }, SESSION_KEY);

  /** Answer an item correctly through its controls, from the content. Returns the verdict shown. */
  async function answerRight(page, it, where) {
    const item = main(page).locator('.ui-item').last();
    await item.waitFor({ state: 'visible', timeout: 4000 });
    const type = await item.getAttribute('data-type');
    if (type !== it.type) throw new Error(`${where}: player shows ${type} for a ${it.type} item`);
    const prompt = (await item.locator('.ui-item__prompt').first().innerText()).trim();
    if (!prompt) throw new Error(`${where}: empty prompt`);
    if (PLACEHOLDER.test(prompt)) throw new Error(`${where}: placeholder in prompt "${prompt.slice(0, 80)}"`);
    if (it.type === 'mcq' || it.type === 'tf') {
      const want = it.type === 'mcq' ? it.choices[it.answer] : it.answer ? 'True' : 'False';
      const texts = (await item.locator('.ui-choice__text').allInnerTexts()).map((t) => t.trim());
      if (it.type === 'mcq' && texts.length !== it.choices.length) throw new Error(`${where}: ${texts.length} choices shown of ${it.choices.length}`);
      const at = texts.indexOf(String(want).trim());
      if (at < 0) throw new Error(`${where}: right choice not shown`);
      await item.locator('.ui-choice').nth(at).click();
    } else if (it.type === 'cloze') {
      await item.locator('input.ui-item__blank').fill(it.answers[0]);
      await item.getByRole('button', { name: 'Check', exact: true }).click();
    } else if (it.type === 'match') {
      for (let l = 0; l < it.pairs.length; l += 1) {
        await item.locator(`[data-left="${l}"]`).click();
        await item.locator(`[data-right="${l}"]`).click();
      }
      await item.getByRole('button', { name: 'Check', exact: true }).click();
    } else if (it.type === 'order') {
      for (let p = 0; p < it.sequence.length; p += 1) {
        for (let guard = 0; guard < it.sequence.length; guard += 1) {
          const rows = await item.locator('.ui-order__row').evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-row'))));
          const pos = rows.indexOf(p);
          if (pos < 0) throw new Error(`${where}: order row ${p} missing`);
          if (pos === p) break;
          await item.locator(`[data-row="${p}"] [data-dir="up"]`).click();
        }
      }
      await item.getByRole('button', { name: 'Check', exact: true }).click();
    } else if (it.type === 'recall') {
      await item.getByRole('button', { name: 'Show answer', exact: true }).click();
    }
    if (await item.locator('.ui-sure__btn').count()) await item.locator('.ui-sure__btn').first().click();
    if (it.type === 'recall') {
      await item.locator('.ui-grade__btn').first().waitFor({ timeout: 3000 });
      const shown = (await item.locator('.ui-item__reveal').innerText());
      if (PLACEHOLDER.test(shown)) throw new Error(`${where}: placeholder in the model answer`);
      await item.locator('.ui-grade__btn').nth(2).click();
      return 'graded';
    }
    const verdict = (await item.locator('.ui-item__verdict').innerText({ timeout: 3000 })).trim();
    const reveal = await item.locator('.ui-item__reveal').innerText();
    if (PLACEHOLDER.test(reveal)) throw new Error(`${where}: placeholder in the reveal`);
    await item.locator('.ui-item__reveal .ui-item__actions button').first().click();
    return verdict;
  }

  async function h1(page) { return (await page.locator('h1').allInnerTexts()).map((t) => t.trim()); }

  // ── Lessons ────────────────────────────────────────────────
  {
    const { ctx, page, errs } = await openPage(browser, base, { ...PHONE, key });
    const strands = [...new Set(content.concepts.map((c) => c.strand))];
    const picks = [0, Math.floor(strands.length / 2), strands.length - 1].map((i) => strands[i])
      .map((st) => content.concepts.find((c) => c.strand === st && (itemsByConcept.get(c.id) || []).length >= 3) || content.concepts.find((c) => c.strand === st));
    for (const concept of picks.filter(Boolean)) {
      const where = `lesson ${concept.id}`;
      try {
        await navigate(page, `learn-${concept.id}`);
        check((await h1(page))[0] === concept.title.trim(), `${where}: h1 is not the concept title`);
        // Step 1: answer the first guess when there is one, else skip.
        if ((await main(page).locator('.ui-item').count()) > 0) await answerItem(page, `${where} guess`);
        else await btn(page, 'Start reading').click();
        await main(page).locator('.learn-step__title', { hasText: 'Read' }).waitFor({ timeout: 3000 });
        await leakCheck(page, `${where} read`);
        await btn(page, 'Continue').click();
        await main(page).locator('.learn-step__title', { hasText: 'Say it' }).waitFor({ timeout: 3000 });
        await leakCheck(page, `${where} say it`);
        await btn(page, 'Continue to the check').click();
        await main(page).locator('.learn-step__title', { hasText: 'Check' }).waitFor({ timeout: 3000 });
        let answered = 0;
        for (let i = 0; i < 4; i += 1) {
          if (await main(page).locator('.learn-step__title', { hasText: 'Teach it back' }).count()) break;
          if ((await main(page).locator('.ui-item').count()) === 0) { await btn(page, 'Mark as learned').click(); break; }
          await answerItem(page, `${where} check ${i + 1}`);
          answered += 1;
        }
        await main(page).locator('.learn-step__title', { hasText: 'Teach it back' }).waitFor({ timeout: 3000 });
        check(answered >= Math.min(2, (itemsByConcept.get(concept.id) || []).length - 1), `${where}: only ${answered} check questions`);
        await btn(page, 'Skip for now').click();
        await main(page).locator('.learn-step__title', { hasText: 'What happens next' }).waitFor({ timeout: 3000 });
        const text = await main(page).innerText();
        check(/Lesson finished/.test(text), `${where}: finish screen missing "Lesson finished"`);
        check(answered === 0 || /First review/.test(text), `${where}: finish screen does not name the first review`);
        await leakCheck(page, `${where} finish`);
        // Local storage is written on a short debounce.
        const learned = await page.waitForFunction(([k, id]) => Boolean(JSON.parse(localStorage.getItem(k) || '{}').concepts?.[id]?.learned), [key, concept.id], { timeout: 3000 }).then(() => true, () => false);
        check(learned, `${where}: concept not marked learned`);
        const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        check(sw <= 0, `${where}: sideways scroll by ${sw}px`);
      } catch (e) {
        check(false, `${where}: ${e.message.split('\n')[0]}`);
      }
      errCheck(errs, where);
    }
    await ctx.close();
  }

  // ── Mixed quiz ─────────────────────────────────────────────
  {
    const where = 'mixed quiz';
    const { ctx, page, errs } = await openPage(browser, base, { ...PHONE, key });
    try {
      await navigate(page, 'drill-mixed');
      check(page.url().endsWith('#session'), `${where}: drill-mixed did not open the session (${page.url().split('#')[1]})`);
      const eyebrow = await main(page).locator('.u-visually-hidden').first().innerText();
      check(/of 10\b/.test(eyebrow), `${where}: expected 10 questions, header says "${eyebrow.trim()}"`);
      let n = 0;
      const types = new Set();
      while (n < 30 && (await main(page).locator('.ui-item').count()) > 0) {
        types.add(await main(page).locator('.ui-item').last().getAttribute('data-type'));
        await answerItem(page, `${where} q${n + 1}`);
        n += 1;
        await page.waitForTimeout(30);
      }
      const title = (await h1(page))[0];
      check(title === 'Quiz finished', `${where}: after ${n} answers h1 is "${title}"`);
      check(n >= 10, `${where}: only ${n} answers before the summary`);
      check(/of 10/.test(await main(page).innerText()), `${where}: summary does not count 10 questions`);
      await leakCheck(page, `${where} summary`);
    } catch (e) { check(false, `${where}: ${e.message.split('\n')[0]}`); }
    errCheck(errs, where);
    await ctx.close();
  }

  // ── Daily review with 40 learned concepts due ──────────────
  {
    const where = 'daily review';
    const today = dayNumber();
    const now = Date.now();
    // 40 learned concepts, spread across the guide (every one when the content has fewer).
    const withItems = content.concepts.filter((c) => (itemsByConcept.get(c.id) || []).length);
    const stride = Math.max(1, Math.floor(withItems.length / 40));
    const learned = withItems.filter((_, i) => i % stride === 0).slice(0, 40);
    const state = { v: 1, prefs: { welcomed: true, at: 1 }, cards: {}, concepts: {}, days: {} };
    for (const [i, c] of learned.entries()) {
      state.concepts[c.id] = { seen: now - 864e6, learned: now - 864e6, at: now - 864e6 };
      for (const it of itemsByConcept.get(c.id).slice(0, 2)) {
        state.cards[it.id] = { stability: 2 + (i % 5), difficulty: 5, due: today - 1 - (i % 4), last: today - 6, reps: 2, lapses: i % 3 === 0 ? 1 : 0, at: now - 5e8 };
      }
    }
    const dueCount = Object.keys(state.cards).length;
    const { ctx, page, errs } = await openPage(browser, base, { ...PHONE, key, state, hash: 'today' });
    try {
      check(learned.length === Math.min(40, withItems.length), `${where}: seeded ${learned.length} concepts`);
      await leakCheck(page, `${where} today`);
      await navigate(page, 'practice');
      const start = main(page).getByRole('button', { name: /review/i }).first();
      await start.click();
      await page.waitForFunction(() => location.hash === '#session', null, { timeout: 4000 });
      const eyebrow = await main(page).locator('.u-visually-hidden').first().innerText();
      const total = Number((eyebrow.match(/of (\d+)/) || [])[1] || 0);
      check(total > 0, `${where}: empty session for ${dueCount} due cards`);
      let n = 0;
      const asked = new Set();
      while (n < 120 && (await main(page).locator('.ui-item').count()) > 0) {
        const id = await currentItemId(page);
        if (id) asked.add(id);
        await answerItem(page, `${where} q${n + 1}`);
        n += 1;
      }
      const title = (await h1(page))[0];
      check(title === 'Review finished', `${where}: after ${n} answers h1 is "${title}"`);
      check(asked.size === total, `${where}: ${asked.size} distinct items asked, session said ${total}`);
      check([...asked].every((id) => state.cards[id] || learned.some((c) => c.id === itemById.get(id)?.concept)), `${where}: asked an item from a concept that is not learned`);
      await leakCheck(page, `${where} summary`);
      // Every item asked is now reviewed today (local storage is written on a short debounce).
      await page.waitForTimeout(1000);
      const notReviewed = await page.evaluate(([k, t, ids]) => {
        const cards = JSON.parse(localStorage.getItem(k) || '{}').cards || {};
        return ids.filter((id) => !cards[id] || cards[id].last !== t);
      }, [key, today, [...asked]]);
      check(notReviewed.length === 0, `${where}: ${notReviewed.length} answered items not rescheduled (${notReviewed.slice(0, 3).join(', ')})`);
    } catch (e) { check(false, `${where}: ${e.message.split('\n')[0]}`); }
    errCheck(errs, where);
    await ctx.close();
  }

  // ── Search, glossary, people, timeline, field map ──────────
  {
    const { ctx, page, errs } = await openPage(browser, base, { ...PHONE, key });
    for (const q of ['hawaii', 'manoa', 'krashen', 'validity']) {
      const where = `search "${q}"`;
      try {
        await navigate(page, 'field');
        await page.keyboard.press('/');
        const input = page.locator('.ui-search__input');
        await input.waitFor({ state: 'visible', timeout: 3000 });
        await input.fill(q);
        await page.locator('.ui-search__hit').first().waitFor({ timeout: 3000 });
        const hits = await page.locator('.ui-search__hit').count();
        check(hits > 0, `${where}: no results`);
        const first = await page.locator('.ui-search__hit').first().getAttribute('href');
        const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        check(sw <= 0, `${where}: sideways scroll by ${sw}px with the palette open`);
        const panelLeak = await page.locator('.ui-search').innerText();
        check(!PLACEHOLDER.test(panelLeak), `${where}: placeholder in results`);
        await input.press('Enter');
        await page.waitForFunction(() => location.hash !== '#field', null, { timeout: 3000 });
        const r = await navigate(page, page.url().split('#')[1]);
        check(r.ms >= 0, `${where}: destination did not settle`);
        check(!(await page.locator('.ui-search__input').isVisible().catch(() => false)), `${where}: palette still open after Enter`);
        check(!first || page.url().endsWith(first), `${where}: Enter went to ${page.url().split('#')[1]}, first hit is ${first}`);
        check((await h1(page)).length === 1, `${where}: destination has ${(await h1(page)).length} h1`);
      } catch (e) { check(false, `${where}: ${e.message.split('\n')[0]}`); }
      errCheck(errs, where);
    }

    // Glossary filter.
    try {
      await navigate(page, 'glossary');
      const count = page.locator('.field-gl__count');
      const before = await count.innerText();
      const input = main(page).getByPlaceholder('Filter terms');
      await input.fill('input');
      await page.waitForFunction((b) => document.querySelector('.field-gl__count')?.textContent !== b, before, { timeout: 3000 });
      const after = await count.innerText();
      const shown = Number((after.match(/^(\d+)/) || [])[1]);
      check(shown > 0 && /match/.test(after), `glossary filter "input": count reads "${after}"`);
      const rows = await main(page).locator('.field-gl__group').count();
      check(rows > 0, 'glossary filter "input": no groups shown');
      await input.fill('zzqqxx');
      await page.waitForTimeout(100);
      check((await main(page).locator('.field-gl__group').count()) === 0, 'glossary filter "zzqqxx": groups still shown');
      check(/no/i.test(await main(page).innerText()), 'glossary filter "zzqqxx": no empty state');
      await input.fill('');
      await page.waitForTimeout(100);
      check((await count.innerText()) === before, 'glossary filter cleared: count not restored');
    } catch (e) { check(false, `glossary filter: ${e.message.split('\n')[0]}`); }
    errCheck(errs, 'glossary filter');

    // People, Mānoa.
    try {
      await navigate(page, 'people');
      const all = await main(page).locator('a.lens-row').count();
      check(all === content.people.length, `people: ${all} rows for ${content.people.length} people`);
      await main(page).getByRole('radio', { name: 'Mānoa' }).click();
      await page.waitForTimeout(100);
      const manoa = await main(page).locator('a.lens-row').count();
      const status = await main(page).locator('.lens-count').innerText();
      check(manoa > 0 && manoa < all, `people Mānoa filter: ${manoa} of ${all} shown`);
      check(/Mānoa/.test(status), `people Mānoa filter: status reads "${status}"`);
      await leakCheck(page, 'people Mānoa');
      await main(page).getByRole('radio', { name: 'Everyone' }).click();
      await page.waitForTimeout(100);
      check((await main(page).locator('a.lens-row').count()) === all, 'people: Everyone does not restore the list');
    } catch (e) { check(false, `people Mānoa filter: ${e.message.split('\n')[0]}`); }
    errCheck(errs, 'people filter');

    // Timeline strand filter.
    try {
      await navigate(page, 'timeline');
      const all = await main(page).locator('.lens-event').count();
      check(all === content.timeline.length, `timeline: ${all} events for ${content.timeline.length}`);
      const tabs = main(page).getByRole('group', { name: 'Events by strand' }).locator('button[aria-pressed]:not(.ui-strandtabs__tab--all)');
      const nTabs = await tabs.count();
      check(nTabs > 1, `timeline: ${nTabs} strand filter buttons`);
      let tested = 0;
      for (let i = 0; i < nTabs && tested < 3; i += 1) {
        const t = tabs.nth(i);
        await t.click();
        await page.waitForTimeout(80);
        const pressed = await t.getAttribute('aria-pressed');
        const strands = await main(page).locator('.lens-event').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('data-strand')))]);
        const n = await main(page).locator('.lens-event').count();
        if (pressed !== 'true') continue;
        tested += 1;
        check(n > 0 && n <= all && strands.length === 1, `timeline filter ${i}: ${n} events from strands ${strands.join(',')}`);
        await t.click();
        await page.waitForTimeout(80);
      }
      check(tested > 0, 'timeline: no strand filter could be turned on');
      check((await main(page).locator('.lens-event').count()) === all, 'timeline: clearing the filter does not restore every event');
    } catch (e) { check(false, `timeline filter: ${e.message.split('\n')[0]}`); }
    errCheck(errs, 'timeline filter');

    // Field map.
    try {
      await navigate(page, 'field');
      // Every mark (one list item per concept) must be exactly one link with a name.
      const marks = await main(page).locator('.field-dots > li').evaluateAll((els) => els.map((li) => {
        const a = li.querySelector('a');
        return { tag: a && li.querySelectorAll('a').length === 1 ? 'A' : 'none', href: a && a.getAttribute('href'), name: a ? (a.getAttribute('aria-label') || a.textContent || '').trim() : '' };
      }));
      const links = marks.filter((m) => m.tag === 'A');
      check(links.length === marks.length, `field map: ${marks.length - links.length} marks are not links`);
      check(links.every((m) => m.href && m.href.startsWith('#c-')), 'field map: a mark does not link to an entry');
      check(links.every((m) => m.name.length > 3), `field map: ${links.filter((m) => m.name.length <= 3).length} marks without an accessible name`);
      const ids = new Set(links.map((m) => m.href.slice(3)));
      const missing = content.concepts.filter((c) => !ids.has(c.id)).map((c) => c.id);
      check(missing.length === 0, `field map: ${missing.length} concepts have no mark (${missing.slice(0, 5).join(', ')})`);
      check(links.length === content.concepts.length, `field map: ${links.length} marks for ${content.concepts.length} concepts`);
      // Accessible names as the accessibility tree sees them, for a sample.
      for (const i of [0, Math.floor(links.length / 2), links.length - 1]) {
        const name = await main(page).locator('.field-dots a').nth(i).evaluate((a) => a.getAttribute('aria-label'));
        const viaRole = await main(page).getByRole('link', { name, exact: true }).count();
        check(viaRole >= 1, `field map: mark ${i} not found by role and name "${name}"`);
      }
    } catch (e) { check(false, `field map: ${e.message.split('\n')[0]}`); }
    errCheck(errs, 'field map');
    await ctx.close();
  }

  // ── First-render timings ───────────────────────────────────
  const READY = {
    field: ['.field-dots a', content.concepts.length],
    glossary: ['.field-gl__group', 1],
    people: ['a.lens-row', Math.min(content.people.length, 1)],
  };
  for (const [r, [sel, want]] of Object.entries(READY)) {
    // A fresh page each time, so this is the first render of the screen, not a repeat.
    const { ctx, page, errs } = await openPage(browser, base, { ...PHONE, key, hash: 'about' });
    const times = [];
    for (let k = 0; k < 3; k += 1) {
      const ms = await page.evaluate(async ([r, sel, want]) => {
        const frame = () => new Promise((res) => requestAnimationFrame(() => res()));
        const t0 = performance.now();
        location.hash = r;
        while (performance.now() - t0 < 10000) {
          await frame();
          if (document.querySelectorAll(`#main ${sel}`).length >= want) { await frame(); return Math.round(performance.now() - t0); }
        }
        return -1;
      }, [r, sel, want]);
      times.push(ms);
      await navigate(page, 'about');
    }
    timings.push({ name: r, ms: times[0], repeat: times.slice(1) });
    check(times[0] >= 0, `timing ${r}: never rendered`);
    check(times[0] <= SLOW_MS, `timing ${r}: first render ${times[0]}ms > ${SLOW_MS}ms`);
    errCheck(errs, `timing ${r}`);
    await ctx.close();
  }

  // ── Every item, answered right ─────────────────────────────
  if (full) {
    const t0 = Date.now();
    const { ctx, page, errs } = await openPage(browser, base, { ...PHONE, key });
    const seen = new Set();
    for (const concept of content.concepts) {
      const where = `items of ${concept.id}`;
      const want = (itemsByConcept.get(concept.id) || []).length;
      try {
        await navigate(page, `drill-${concept.id}`);
        let n = 0;
        while (n < want + 2 && (await main(page).locator('.ui-item').count()) > 0) {
          const id = await currentItemId(page);
          const it = itemById.get(id);
          if (!it) throw new Error(`session shows unknown item ${id}`);
          const verdict = await answerRight(page, it, `item ${id} (${it.type})`);
          seen.add(id);
          check(verdict === 'Right' || verdict === 'graded', `item ${id} (${it.type}): the right answer is marked "${verdict}"`);
          n += 1;
        }
        const title = (await h1(page))[0];
        check(title === 'Drill finished', `${where}: after ${n} of ${want} items h1 is "${title}"`);
      } catch (e) { check(false, `${where}: ${e.message.split('\n')[0]}`); }
      errCheck(errs, where);
    }
    check(seen.size === content.items.length, `items: ${seen.size} of ${content.items.length} items played`);
    timings.push({ name: 'items', ms: Date.now() - t0, note: 'all items, wall time' });
    await ctx.close();
  }

  return { checks, failures, timings };
}

module.exports = { run };
