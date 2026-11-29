// Word-timed kinetic captions. Timing comes from the offline speech check (vo/words.json); the text shown comes from each line's
// "show" field when it has one (so on-screen spelling such as Hawaiʻi can differ from what the voice engine was given).
// buildChunks(LINES, WORDS, VO, CAP) → chunks; CAP[id] = [[words per chunk...], {wordIndex: accentColour}]
// drawCaptions(g, t, chunks, style) draws the current chunk: it pops in, each word lights as it is spoken, accent words in colour.
// Kept inside the area every Shorts/Reels/TikTok player leaves clear (y 288-1248, x 120-888 on 1080 x 1920).
import { clamp, seg, pop } from './util.js';

const norm = w => w.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
function wordTimes(spoken, asr) {          // one start time per spoken word, even where the speech check split "fixed-term" in two
  const words = spoken.split(/\s+/);
  if (asr.length === words.length) return asr.map(a => a[1]);
  const out = []; let j = 0;
  for (const w of words) {
    const target = norm(w); out.push(asr[Math.min(j, asr.length - 1)][1]); let acc = '';
    while (j < asr.length && acc.length < target.length) acc += norm(asr[j++][0]);
  }
  return out;
}
export function buildChunks(LINES, WORDS, VO, CAP) {
  const CH = [];
  for (const L of LINES) {
    const shown = (L.show || L.text).split(/\s+/), times = wordTimes(L.text, WORDS[L.id]);
    const [sizes, acc] = CAP[L.id];
    if (sizes.reduce((a, b) => a + b, 0) !== shown.length) throw new Error('caption count mismatch in ' + L.id + ': ' + shown.length + ' words');
    let i = 0;
    for (const n of sizes) { const ws = []; for (let k = 0; k < n; k++, i++) ws.push({ w: shown[i], t: VO[L.id] + Math.max(0, times[i]), c: acc[i] || null }); CH.push({ id: L.id, ws, t0: ws[0].t - .08 }); }
  }
  CH.forEach((c, k) => { const n = CH[k + 1], end = c.lineEnd; c.t1 = n ? (n.id === c.id ? n.t0 : Math.min(n.t0, c.ws[c.ws.length - 1].t + 1.1)) : c.ws[c.ws.length - 1].t + 1.2; c.text = c.ws.map(x => x.w).join(' '); });
  return CH;
}
export const SAFE = { x: 504, y: 1190, maxw: 740 };
export function drawCaptions(g, t, CH, style = 'glow', o = {}) {
  const c = CH.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  const X = o.x ?? SAFE.x, Y = o.y ?? SAFE.y, MAXW = o.maxw ?? SAFE.maxw, paper = style === 'paper';
  const grow = o.grow || pop;   // optional easing (t, t0, d) → scale; the default overshoots a little
  const out = 1 - seg(t, c.t1 - .12, c.t1), font = paper ? 'Fraunces' : 'Jost', wt = paper ? 800 : 800;
  let size = o.size ?? (paper ? 88 : 92); g.font = `${wt} ${size}px ${font}`;
  const space = () => g.measureText(' ').width * (paper ? 1.2 : 1.5);
  let widths = c.ws.map(x => g.measureText(x.w).width), total = widths.reduce((a, b) => a + b, 0) + space() * (c.ws.length - 1);
  let lines = [c.ws.map((_, i) => i)];
  if (total > MAXW) {
    let best = 1, bd = 1e9; for (let k = 1; k < c.ws.length; k++) { const a = widths.slice(0, k).reduce((p, q) => p + q, 0), b = widths.slice(k).reduce((p, q) => p + q, 0); if (Math.abs(a - b) < bd) { bd = Math.abs(a - b); best = k; } }
    lines = [lines[0].slice(0, best), lines[0].slice(best)];
    const mw = Math.max(...lines.map(L => L.reduce((a, i) => a + widths[i], 0) + space() * (L.length - 1)));
    if (mw > MAXW) { size = Math.floor(size * MAXW / mw); g.font = `${wt} ${size}px ${font}`; widths = c.ws.map(x => g.measureText(x.w).width); }
  }
  const lh = size * 1.16, y0 = Y - (lines.length - 1) * lh / 2;
  if (paper) {     // a strip of paper tape behind each line, slightly rotated, landing with a small overshoot
    lines.forEach((L, li) => {
      const lw = L.reduce((a, i) => a + widths[i], 0) + space() * (L.length - 1), s = grow(t, c.t0 + li * .05, .3) * out;
      if (s <= 0) return;
      g.save(); g.translate(X, y0 + li * lh); g.rotate((li % 2 ? .012 : -.016) + (c.ws[0].t * 7 % 1 - .5) * .01); g.scale(s, s);
      g.shadowColor = 'rgba(60,35,15,.3)'; g.shadowBlur = 10; g.shadowOffsetY = 5; g.fillStyle = '#FFF9EA';
      const pad = 26, h = size * 1.08; g.beginPath(); g.moveTo(-lw / 2 - pad, -h / 2); for (let k = 0; k <= 6; k++) g.lineTo(-lw / 2 - pad + (k % 2 ? 5 : 0), -h / 2 + h * k / 6);
      g.lineTo(lw / 2 + pad, h / 2); for (let k = 6; k >= 0; k--) g.lineTo(lw / 2 + pad - (k % 2 ? 5 : 0), -h / 2 + h * k / 6); g.closePath(); g.fill(); g.restore();
    });
  }
  lines.forEach((L, li) => {
    const lw = L.reduce((a, i) => a + widths[i], 0) + space() * (L.length - 1);
    let x = X - lw / 2;
    for (const i of L) {
      const wd = c.ws[i], y = y0 + li * lh + (paper ? size * .05 : 0);
      const s = grow(t, c.t0 + i * .03, .24) * (1 + .06 * Math.exp(-Math.pow((t - wd.t - .08) / .12, 2)));
      const said = clamp((t - wd.t + .04) / .09);
      if (s > 0) {
        g.save(); g.translate(x + widths[i] / 2, y); g.scale(s, s); g.globalAlpha = clamp(s) * out; g.textAlign = 'center'; g.textBaseline = 'middle';
        if (paper) {
          g.fillStyle = '#B9AE98'; g.fillText(wd.w, 0, 0);
          g.globalAlpha *= said; g.fillStyle = wd.c || '#2B2238'; g.fillText(wd.w, 0, 0);
        } else {
          g.lineJoin = 'round'; g.lineWidth = size * .16; g.strokeStyle = 'rgba(4,10,34,.82)'; g.strokeText(wd.w, 0, 0);
          g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 18; g.shadowOffsetY = 6; g.fillStyle = '#AEB8CF'; g.fillText(wd.w, 0, 0);
          g.shadowColor = 'transparent'; g.globalAlpha *= said; g.fillStyle = wd.c || '#FFFFFF'; g.fillText(wd.w, 0, 0);
        }
        g.restore();
      }
      x += widths[i] + space();
    }
  });
}

// ───────── clean captions (films from the fifth batch on): one caption at a time, never two on top of each other.
// Each line (its paper strip and its words together) moves as one piece: it fades and rises into place over 0.16 s, and leaves
// as one piece (fade and lift) in the last 0.14 s of its time slot, so it is fully gone before the next caption starts.
// Words are never scaled from zero, so no half-drawn, oversized or crossing letters appear while a caption changes.
// o: {x, y, maxw, size, qa}; if o.qa is given it receives {drawn: number of captions drawn this frame, alpha}.
export function drawCaptionsClean(g, t, CH, o = {}) {
  if (o.qa) { o.qa.drawn = 0; o.qa.alpha = 0; }
  const c = CH.find(c => t >= c.t0 && t < c.t1); if (!c) return null;
  const IN = .16, OUT = .14, X = o.x ?? SAFE.x, Y = o.y ?? SAFE.y, MAXW = o.maxw ?? SAFE.maxw, font = 'Fraunces';
  const ein = clamp((t - c.t0) / IN), aIn = ein * ein * (3 - 2 * ein), eout = clamp((t - (c.t1 - OUT)) / OUT), aOut = 1 - eout * eout * (3 - 2 * eout);
  const alpha = Math.min(aIn, aOut); if (alpha <= .001) return null;
  const dy = (1 - aIn) * 22 - (1 - aOut) * 18;
  let size = o.size ?? 88; g.font = `800 ${size}px ${font}`;
  const space = () => g.measureText(' ').width * 1.2;
  let widths = c.ws.map(x => g.measureText(x.w).width), total = widths.reduce((a, b) => a + b, 0) + space() * (c.ws.length - 1);
  let lines = [c.ws.map((_, i) => i)];
  if (total > MAXW) {
    let best = 1, bd = 1e9; for (let k = 1; k < c.ws.length; k++) { const a = widths.slice(0, k).reduce((p, q) => p + q, 0), b = widths.slice(k).reduce((p, q) => p + q, 0); if (Math.abs(a - b) < bd) { bd = Math.abs(a - b); best = k; } }
    lines = [lines[0].slice(0, best), lines[0].slice(best)];
    const mw = Math.max(...lines.map(L => L.reduce((a, i) => a + widths[i], 0) + space() * (L.length - 1)));
    if (mw > MAXW) { size = Math.floor(size * MAXW / mw); g.font = `800 ${size}px ${font}`; widths = c.ws.map(x => g.measureText(x.w).width); }
  }
  const lh = size * 1.16, y0 = Y - (lines.length - 1) * lh / 2 + dy;
  g.save(); g.globalAlpha = alpha;
  lines.forEach((L, li) => {
    const lw = L.reduce((a, i) => a + widths[i], 0) + space() * (L.length - 1);
    g.save(); g.translate(X, y0 + li * lh); g.rotate((li % 2 ? .012 : -.016) + (c.ws[0].t * 7 % 1 - .5) * .01);
    g.shadowColor = 'rgba(60,35,15,.3)'; g.shadowBlur = 10; g.shadowOffsetY = 5; g.fillStyle = '#FFF9EA';
    const pad = 26, h = size * 1.08; g.beginPath(); g.moveTo(-lw / 2 - pad, -h / 2); for (let k = 0; k <= 6; k++) g.lineTo(-lw / 2 - pad + (k % 2 ? 5 : 0), -h / 2 + h * k / 6);
    g.lineTo(lw / 2 + pad, h / 2); for (let k = 6; k >= 0; k--) g.lineTo(lw / 2 + pad - (k % 2 ? 5 : 0), -h / 2 + h * k / 6); g.closePath(); g.fill();
    g.shadowColor = 'transparent'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let x = -lw / 2;
    for (const i of L) {
      const wd = c.ws[i], said = clamp((t - wd.t + .04) / .09), cx = x + widths[i] / 2, y = size * .05;
      g.globalAlpha = alpha; g.fillStyle = '#B9AE98'; g.fillText(wd.w, cx, y);
      if (said > 0) { g.globalAlpha = alpha * said; g.fillStyle = wd.c || '#2B2238'; g.fillText(wd.w, cx, y); }
      x += widths[i] + space();
    }
    g.restore();
  });
  g.restore();
  if (o.qa) { o.qa.drawn = 1; o.qa.alpha = alpha; }
  return c;
}
