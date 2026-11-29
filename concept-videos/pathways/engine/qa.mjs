// Caption check for a pathway film: node engine/qa.mjs <film dir> [step seconds]   (run from the Lemo-Opuscar library root, LIB set)
// Steps through the film without drawing a video, and lists:
//   overlaps  every moment where the burned-in caption box overlaps a character's box
//             (the film publishes both in window.QA: kit/paper.js records each person's box on screen, the film records its caption box)
//   echoes    every moment where an on-screen label repeats a word of the caption showing at that moment (films whose labels are
//             drawn with kit/paper.js label/tag record them in QA.labels; older films record none, so they report 0)
//   doubles   every moment where more than one caption is drawn at once (films using drawCaptionsClean report QA.capDrawn)
// Frames inside a scene change are skipped, since two scenes are composited there.
import path from 'path';
const LIB = process.env.LIB; const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const dir = path.resolve(process.argv[2]), step = +(process.argv[3] || .1);
const { browser, page } = await openDemo(dir, { w: 1080, h: 1920 });
const dur = await page.evaluate(() => window.DUR);
const STOP = new Set('the and for with from that this your into than then them they their there what when which while about after before only also more most some such each other over under very just like have will been were are was not but you our out can may must often usually'.split(' '));
const words = s => (s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length >= 4 && !STOP.has(w) || /^\d+$/.test(w));
const stem = w => w.slice(0, 5);
const hits = [], echoes = [], doubles = []; let n = 0;
for (let t = 0; t < dur; t += step) {
  const r = await page.evaluate(t => { window.render(t); const Q = window.QA; return { cap: Q.cap, boxes: Q.boxes, tr: Q.inTransition, labels: Q.labels || [], drawn: Q.capDrawn ?? null }; }, t);
  n++; if (r.tr) continue;
  if (r.drawn !== null && r.drawn > 1) doubles.push(`t=${t.toFixed(2)} ${r.drawn} captions drawn`);
  if (!r.cap) continue;
  for (const b of r.boxes) {
    const ox = Math.min(r.cap.x1, b.x1) - Math.max(r.cap.x0, b.x0), oy = Math.min(r.cap.y1, b.y1) - Math.max(r.cap.y0, b.y0);
    if (ox > 0 && oy > 0) hits.push(`t=${t.toFixed(2)} caption "${r.cap.text}" overlaps ${b.id} by ${ox | 0}x${oy | 0}px (caption y ${r.cap.y0 | 0}-${r.cap.y1 | 0}, ${b.id} y ${b.y0 | 0}-${b.y1 | 0})`);
  }
  const cw = new Set(words(r.cap.text).map(stem));
  for (const L of r.labels) {
    if (L.a < .2 || L.x < -200 || L.x > 1280 || L.y < -100 || L.y > 2020) continue;
    const same = words(L.text).filter(w => cw.has(stem(w)));
    if (same.length) echoes.push(`t=${t.toFixed(2)} label "${L.text}" repeats "${same.join(', ')}" of caption "${r.cap.text}"`);
  }
}
const uniq = a => [...new Set(a.map(s => s.replace(/^t=[\d.]+ /, '')))];
console.log(`checked ${n} frames, ${hits.length} overlaps, ${echoes.length} label echoes, ${doubles.length} double captions`);
for (const h of hits) console.log(h);
if (echoes.length) { console.log('echoes (distinct):'); for (const e of uniq(echoes)) console.log('  ' + e); }
for (const d of doubles) console.log(d);
await browser.close(); closeServer();
