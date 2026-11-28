// flat.js: palette and flat-drawing helpers for the Scale Zoom films (1080 x 1350, portrait).
// Adapted from demo/flat.js of the "Scale Zoom Explainer" style in Lemo-Opuscar by Lemomo (LemoLab),
// https://github.com/lemomo-ai/lemo-opuscar , MIT licence (see engine/LICENSE-MIT.txt).
// Everything is solid fills: each object = one base colour + one shade step. No blur, no gradients, no transparency.
const C = {
  night: '#1D2052', n2: '#252A63', n3: '#30367C', mist: '#9298D4',
  blue: '#4D7CFE', blueD: '#3A5FD9',
  mint: '#3FD8AE', mintD: '#22B38C',
  coral: '#FF6B5E', coralD: '#E14B45',
  sun: '#FFC84A', sunD: '#F2A12F',
  cream: '#FFF4E2', creamD: '#F0DCC0',
  sea: '#2A4FB8', seaD: '#22419C', seaDeep: '#1B347F',
};
const NS = 'http://www.w3.org/2000/svg';
const W = 1080, H = 1350, S0 = [W / 2, H / 2];
let svg, defs, uid = 0;

const r1 = v => Math.round(v * 10) / 10;
function el(tag, a = {}, p) { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; }
function g(p, a = {}) { return el('g', a, p); }
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function clipOf(tag, a) { const id = 'c' + (uid++); const cp = el('clipPath', { id }, defs); el(tag, a, cp); return `url(#${id})`; }
function blobPath(pts) {
  const n = pts.length; let d = `M${r1(pts[0][0])},${r1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${r1(c1[0])},${r1(c1[1])} ${r1(c2[0])},${r1(c2[1])} ${r1(p2[0])},${r1(p2[1])}`;
  }
  return d + 'Z';
}
function polar(cx, cy, n, rf) { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const r = rf(a); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return pts; }
// two-tone shape: shade colour everywhere, base colour on the copy shifted toward the light (upper left)
function shaded(p, tag, a, base, shade, dx, dy) {
  const G = g(p);
  el(tag, { ...a, fill: shade }, G);
  const inner = g(G, { 'clip-path': clipOf(tag, a) });
  el(tag, { ...a, fill: base }, g(inner, { transform: `translate(${-dx},${-dy})` }));
  return G;
}
function sparkle(p, x, y, r, fill) { const k = r * 0.2; el('path', { d: `M${x},${y - r}Q${x + k},${y - k} ${x + r},${y}Q${x + k},${y + k} ${x},${y + r}Q${x - k},${y + k} ${x - r},${y}Q${x - k},${y - k} ${x},${y - r}Z`, fill }, p); }
// glow, flat: two hard-edged rings one and two steps lighter than the ground
function halo(p, x, y, r1_, r2_, c1 = C.n3, c2 = C.n2) { el('circle', { cx: x, cy: y, r: r2_, fill: c2 }, p); el('circle', { cx: x, cy: y, r: r1_, fill: c1 }, p); }
function text(p, x, y, html, a = {}) { const t = el('text', { x, y, ...a }, p); t.innerHTML = html; if (window.__TXT && !a['data-noread']) window.__TXT.push(t); return t; }
const capsule = (G, x1, y1, x2, y2, w, col) => el('line', { x1: r1(x1), y1: r1(y1), x2: r1(x2), y2: r1(y2), stroke: col, 'stroke-width': r1(w), 'stroke-linecap': 'round' }, G);
function tear(G, cx, cy, r, tx, ty, fill) {
  const d = Math.hypot(tx - cx, ty - cy), a = Math.atan2(ty - cy, tx - cx), b = Math.acos(Math.min(0.999, r / d));
  const p1 = [cx + Math.cos(a + b) * r, cy + Math.sin(a + b) * r], p2 = [cx + Math.cos(a - b) * r, cy + Math.sin(a - b) * r];
  const m1 = [(p1[0] + tx) / 2, (p1[1] + ty) / 2], m2 = [(p2[0] + tx) / 2, (p2[1] + ty) / 2], f = r1;
  return el('path', { d: `M${f(tx)},${f(ty)}Q${f(m2[0])},${f(m2[1])} ${f(p2[0])},${f(p2[1])}A${f(r)},${f(r)} 0 1 1 ${f(p1[0])},${f(p1[1])}Q${f(m1[0])},${f(m1[1])} ${f(tx)},${f(ty)}Z`, fill }, G);
}
// a field of dots that never flicker; laid beyond the frame so pull-backs never show an edge
function dotField(p, seed, n, avoid = () => false, cols = [C.mist, C.cream, C.sun], pad = 400) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = -pad + R() * (W + 2 * pad), y = -pad + R() * (H + 2 * pad), k = R();
    if (avoid(x, y)) continue;
    const r = k < 0.7 ? 1.6 + R() * 1.6 : 3 + R() * 2.2;
    el('circle', { cx: r1(x), cy: r1(y), r: r1(r), fill: k < 0.55 ? cols[0] : k < 0.85 ? cols[1] : cols[2] }, p);
  }
}
