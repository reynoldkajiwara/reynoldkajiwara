// Caption check for a pathway film: node engine/qa.mjs <film dir> [step seconds]   (run from the Lemo-Opuscar library root, LIB set)
// Steps through the film without drawing a video, and lists every moment where the burned-in caption box overlaps a character's box
// (the film publishes both in window.QA: kit/paper.js records each person's box on screen, the film records its caption box).
// Frames inside a scene change are skipped, since two scenes are composited there.
import path from 'path';
const LIB = process.env.LIB; const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const dir = path.resolve(process.argv[2]), step = +(process.argv[3] || .1);
const { browser, page } = await openDemo(dir, { w: 1080, h: 1920 });
const dur = await page.evaluate(() => window.DUR);
const hits = []; let n = 0;
for (let t = 0; t < dur; t += step) {
  const r = await page.evaluate(t => { window.render(t); return { cap: window.QA.cap, boxes: window.QA.boxes, tr: window.QA.inTransition }; }, t);
  n++; if (!r.cap || r.tr) continue;
  for (const b of r.boxes) {
    const ox = Math.min(r.cap.x1, b.x1) - Math.max(r.cap.x0, b.x0), oy = Math.min(r.cap.y1, b.y1) - Math.max(r.cap.y0, b.y0);
    if (ox > 0 && oy > 0) hits.push(`t=${t.toFixed(2)} caption "${r.cap.text}" overlaps ${b.id} by ${ox | 0}x${oy | 0}px (caption y ${r.cap.y0 | 0}-${r.cap.y1 | 0}, ${b.id} y ${b.y0 | 0}-${b.y1 | 0})`);
  }
}
console.log(`checked ${n} frames, ${hits.length} overlaps`); for (const h of hits) console.log(h);
await browser.close(); closeServer();
