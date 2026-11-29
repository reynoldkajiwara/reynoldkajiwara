// Cut-paper toolkit for the pathway films made after the first two (shared, so each film's file holds only its scenes).
// It fixes the three weak spots seen in the first films:
//   1. an empty bottom third: films anchor the floor low (FY about 1480) and fill the space below with near layers
//      (desk fronts, rugs, plants, book stacks: see `foreground`).
//   2. captions crossing a character: every person drawn through `person()` records its box on screen, the film puts captions
//      in a slot clear of the cast, and `window.QA` exposes both boxes so engine/qa.mjs can check every frame.
//   3. faint paper: a stronger fibre-and-mottle texture on every ground and large shape (`tex`), plus a light grain that
//      changes on twos over the whole frame (`grain`).
// Use:  import * as P from './kit/paper.js';  P.init(W, H, FY);  per frame: P.frameStart(t); for each canvas: P.use(ctx); ...
import { clamp, lerp, eio, eo, ei, h1, rng } from './util.js';
import { drawPerson, CAST } from './cast.js';
import { layer, makeCanvas, smear } from './camera.js';

let W = 1080, H = 1920, FY = 1480;
export let g = null;           // the context being drawn into (scenes render offscreen for transitions)
export let BOIL = 0;           // changes 12 times a second: cut shapes shift a hair, like stop motion
export const QA = { boxes: [], cap: null, labels: [] };
let FIB = null, GRAIN = null, PATS = new Map();

// ───────── textures (made once, seeded, so every render is identical)
function valueNoise(N, cells, R) {
  const grid = []; for (let i = 0; i <= cells; i++) { grid.push([]); for (let j = 0; j <= cells; j++) grid[i].push(R()); }
  for (let i = 0; i <= cells; i++) grid[i][cells] = grid[i][0]; for (let j = 0; j <= cells; j++) grid[cells][j] = grid[0][j];
  const out = new Float32Array(N * N), s = c => c * c * (3 - 2 * c);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const fx = x / N * cells, fy = y / N * cells, i = Math.floor(fx), j = Math.floor(fy), u = s(fx - i), v = s(fy - j);
    out[y * N + x] = lerp(lerp(grid[j][i], grid[j][i + 1], u), lerp(grid[j + 1][i], grid[j + 1][i + 1], u), v);
  }
  return out;
}
function fibreTexture(N = 512, seed = 91) {
  const c = makeCanvas(N, N), x = c.getContext('2d'), R = rng(seed);
  const m1 = valueNoise(N, 6, R), m2 = valueNoise(N, 24, R), im = x.createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    const v = 214 + (m1[i] - .5) * 46 + (m2[i] - .5) * 22 + (R() - .5) * 26 - (R() < .012 ? 70 * R() : 0);
    im.data[i * 4] = v; im.data[i * 4 + 1] = v * .975; im.data[i * 4 + 2] = v * .92; im.data[i * 4 + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  // fibres: short curved strokes, light and dark, drawn wrapped so the tile repeats without seams
  x.lineCap = 'round';
  for (let k = 0; k < 900; k++) {
    const px = R() * N, py = R() * N, a = R() * 6.28, L = 6 + R() * 22, dark = R() < .55;
    x.strokeStyle = dark ? `rgba(120,95,60,${.08 + R() * .14})` : `rgba(255,252,240,${.18 + R() * .3})`; x.lineWidth = .6 + R() * 1.2;
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
      const sx = px + ox, sy = py + oy; if (sx < -30 || sx > N + 30 || sy < -30 || sy > N + 30) continue;
      x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + Math.cos(a + .6) * L * .5, sy + Math.sin(a + .6) * L * .5, sx + Math.cos(a) * L, sy + Math.sin(a) * L); x.stroke();
    }
  }
  return c;
}
function grainTexture(N = 256, seed = 7) {
  const c = makeCanvas(N, N), x = c.getContext('2d'), R = rng(seed), im = x.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { const v = 228 + (R() - .5) * 52; im.data[i * 4] = v; im.data[i * 4 + 1] = v * .98; im.data[i * 4 + 2] = v * .94; im.data[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); return c;
}
export function init(w, h, fy) { W = w; H = h; FY = fy; FIB = fibreTexture(); GRAIN = grainTexture(); }
export function use(ctx) { g = ctx; }
export function frameStart(t) { BOIL = Math.floor(t * 12); QA.boxes = []; QA.cap = null; QA.labels = []; }
const pat = (src) => { let m = PATS.get(g); if (!m) { m = new Map(); PATS.set(g, m); } if (!m.has(src)) m.set(src, g.createPattern(src, 'repeat')); return m.get(src); };
export const jit = (k, a = 1) => (h1(k * 13.1 + BOIL * 7.7) - .5) * a;

// texture laid over a region (in the current transform): multiply keeps the colour, adds fibres and mottling
export function tex(x, y, w, h, a = .5, path = null) {
  g.save(); if (path) g.clip(path); g.globalCompositeOperation = 'multiply'; g.globalAlpha = a; g.fillStyle = pat(FIB); g.fillRect(x, y, w, h); g.restore();
}
export function shadowOn(d = 1) { g.shadowColor = 'rgba(70,40,18,.32)'; g.shadowBlur = 10 * d; g.shadowOffsetX = 3 * d; g.shadowOffsetY = 6 * d; }
// a cut-paper rounded rectangle with its shadow; textured when big enough to read
export function cut(x, y, w, h, r, col, k = 0, d = 1, rot = 0, ta = .32) {
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot + jit(k, .008)); shadowOn(d); g.fillStyle = col; const p = new Path2D(); p.roundRect(-w / 2, -h / 2, w, h, r); g.fill(p);
  g.shadowColor = 'transparent'; if (ta > 0 && w * h > 9000) tex(-w / 2, -h / 2, w, h, ta, p); g.restore();
}
export function cutPath(p, col, d = 1, ta = .3) { g.save(); shadowOn(d); g.fillStyle = col; g.fill(p); g.shadowColor = 'transparent'; if (ta > 0) tex(-4000, -4000, 8000, 8000, ta, p); g.restore(); }
export function blob(x, y, rx, ry, col, k = 0, d = 1, ta = .3) {
  g.save(); g.translate(x, y); shadowOn(d); g.fillStyle = col; const p = new Path2D();
  for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.2832, r = 1 + .06 * Math.sin(a * 3 + k) + jit(k + i, .02); i ? p.lineTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r) : p.moveTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r); }
  p.closePath(); g.fill(p); g.shadowColor = 'transparent'; if (ta > 0 && rx * ry > 2500) tex(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4, ta, p); g.restore();
}
// the paper ground of a layer: flat colour plus the fibre texture, moving with the layer
export function ground(cam, col, depth = 1, a = .55) {
  layer(g, cam, W, FY, depth); g.fillStyle = col; g.fillRect(-5000, -5000, 10000, 10000); tex(-5000, -5000, 10000, 10000, a);
}
// a flat band (wall, floor) with texture
export function band(x, y, w, h, col, a = .45) { g.fillStyle = col; g.fillRect(x, y, w, h); tex(x, y, w, h, a); }
export function label(text, x, y, size, col = '#2B2238', rot = 0, s = 1, weight = 800, font = 'Fraunces') {
  if (s <= .001) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.font = `${weight} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(text, 0, 0);
  const m = g.getTransform(); QA.labels.push({ text, x: m.e, y: m.f, h: size * Math.hypot(m.b, m.d), a: g.globalAlpha }); g.restore();
}
// a paper tag with a word on it (width from the text)
export function tag(text, x, y, size, bg, ink = '#2B2238', rot = 0, s = 1, k = 0) {
  if (s <= .001) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.font = `800 ${size}px Fraunces`; const w = g.measureText(text).width + size * 1.1;
  cut(-w / 2, -size * .78, w, size * 1.56, 8, bg, k); label(text, 0, size * .04, size, ink); g.restore();
}
export function tape(x, y, w, rot, s = 1) { if (s <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = 'rgba(255,246,214,.78)'; g.fillRect(-w / 2, -16, w, 32); g.restore(); }
export function pin(x, y, col = '#E2553E') { g.save(); shadowOn(.6); g.fillStyle = col; g.beginPath(); g.arc(x, y, 13, 0, 6.3); g.fill(); g.restore(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x - 4, y - 4, 4, 0, 6.3); g.fill(); }
export function pencil(x, y, rot, s = 1, col = '#F0B23A') {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); shadowOn(.6); g.fillStyle = col; g.fillRect(-90, -11, 150, 22); g.restore();
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = '#F6D7A8'; g.beginPath(); g.moveTo(60, -11); g.lineTo(92, 0); g.lineTo(60, 11); g.fill(); g.fillStyle = '#2B2238'; g.beginPath(); g.moveTo(82, -4); g.lineTo(92, 0); g.lineTo(82, 4); g.fill(); g.fillStyle = '#F2A99E'; g.fillRect(-104, -11, 16, 22); g.restore();
}
// a sheet of lined paper (writing, a worksheet); lines: how many text lines, filled 0..1 (written so far)
export function sheet(x, y, w, h, rot = 0, s = 1, k = 0, lines = 5, filled = 1, ink = 'rgba(43,34,56,.5)') {
  if (s <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); cut(-w / 2, -h / 2, w, h, 8, '#FFFBF1', k);
  const n = Math.ceil(lines * filled); g.fillStyle = ink;
  for (let i = 0; i < n; i++) { const f = i === n - 1 ? (lines * filled - i) : 1; g.fillRect(-w / 2 + 22, -h / 2 + 30 + i * (h - 50) / lines, (w - 44) * (i % 3 === 2 ? .6 : .9) * clamp(f), 8); }
  g.restore();
}
// ───────── fillers for the near layer (the bottom third), all original paper shapes
export function plant(x, y, s = 1, k = 0, pot = '#E2553E', leaf = '#4E9A6B', leafD = '#357A52') {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .36 + Math.sin(BOIL * .9 + i + k) * .03, L = 170 + 60 * h1(i + k * 3);
    g.save(); g.rotate(a + Math.PI / 2); const p = new Path2D(); p.moveTo(0, 0); p.quadraticCurveTo(-40, -L * .5, 0, -L); p.quadraticCurveTo(40, -L * .5, 0, 0); cutPath(p, i % 2 ? leaf : leafD, .8, .25); g.restore(); }
  cut(-80, -10, 160, 150, 16, pot, k + 5, 1.1); cut(-92, -20, 184, 40, 10, pot, k + 6, .7); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(-80, 20, 160, 10);
  g.restore();
}
export function books(x, y, s = 1, k = 0, cols = ['#2C8B83', '#E2553E', '#F0B23A', '#7E4E8C']) {
  g.save(); g.translate(x, y); g.scale(s, s); let yy = 0;
  cols.forEach((c, i) => { const w = 230 - i * 18 + 20 * h1(k + i), h = 46; cut(-w / 2 + (h1(k * 7 + i) - .5) * 30, yy - h, w, h, 6, c, k + i, .8); g.fillStyle = 'rgba(255,251,241,.55)'; g.fillRect(-w / 2 + 30, yy - h / 2 - 4, w * .4, 8); yy -= h + 2; });
  g.restore();
}
export function mug(x, y, s = 1, col = '#2C8B83', k = 0) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 12; g.beginPath(); g.arc(46, -50, 24, -1.2, 1.2); g.stroke(); cut(-46, -100, 92, 100, 12, col, k, .8); g.restore(); }
// a row of chair backs seen from behind, as a foreground frame for a classroom
export function chairBacks(x0, y, n, gap, s = 1, col = '#E2553E', colD = '#B9432F', k = 0) {
  for (let i = 0; i < n; i++) { g.save(); g.translate(x0 + i * gap, y); g.scale(s, s); cut(-90, -260, 180, 150, 30, col, k + i, 1.2); cut(-70, -110, 26, 160, 8, colD, k + i + 20, .8); cut(44, -110, 26, 160, 8, colD, k + i + 40, .8); g.restore(); }
}

// ───────── the cast, with their screen boxes recorded for caption placement and the QA check
export function person(id, pose, t, look = 'paper') {
  const m = g.getTransform(), a = drawPerson(g, id, pose, t, look), s = (pose.s ?? 1) * CAST[id].h;
  const xs = [a.handL[0], a.handR[0], a.head[0] - 95 * s, a.head[0] + 95 * s, (pose.x ?? 0) - 110 * s, (pose.x ?? 0) + 110 * s];
  const ys = [a.top[1] - 20 * s, a.handL[1] - 25 * s, a.handR[1] - 25 * s, pose.y ?? 0];
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const x of [Math.min(...xs), Math.max(...xs)]) for (const y of [Math.min(...ys), Math.max(...ys)]) {
    const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
  }
  QA.boxes.push({ id, x0, y0, x1, y1 });
  return a;
}

// ───────── finishing passes on the main canvas
export function grain(M, a = .2) {     // a light paper grain over the whole frame, moving on twos
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalCompositeOperation = 'multiply'; M.globalAlpha = a;
  M.translate(-(h1(BOIL) * 256 | 0), -(h1(BOIL + 9) * 256 | 0)); M.fillStyle = M.createPattern(GRAIN, 'repeat'); M.fillRect(0, 0, W + 512, H + 512); M.restore();
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalCompositeOperation = 'multiply'; M.globalAlpha = a * .6; M.fillStyle = M.createPattern(FIB, 'repeat'); M.fillRect(0, 0, W, H); M.restore();
}
export function vignette(M, a = .26) {
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); const vg = M.createRadialGradient(W / 2, H * .5, H * .3, W / 2, H * .5, H * .82); vg.addColorStop(0, 'rgba(60,30,10,0)'); vg.addColorStop(1, `rgba(60,30,10,${a})`); M.fillStyle = vg; M.fillRect(0, 0, W, H); M.restore();
}

// ───────── more scene changes for the paper look (A and B are finished frames, u runs 0 → 1)
// fold: A's right half folds over onto its left like a greeting card (B shows beneath), then the folded card slides away
export function fold(M, A, B, u) {
  const e = eio(u), half = W / 2, f = clamp(e / .62), k = Math.cos(f * Math.PI), v = ei(clamp((e - .58) / .42));
  M.drawImage(B, 0, 0); if (e >= 1) return;
  M.save(); M.translate(-v * W * .8, v * 60); M.rotate(-v * .1);
  M.shadowColor = 'rgba(40,25,10,.45)'; M.shadowBlur = 40 * (f > .5 ? 1 : f * 2); M.fillStyle = '#F3E9D2'; M.fillRect(0, 0, half, H); M.shadowColor = 'transparent';
  M.drawImage(A, 0, 0, half, H, 0, 0, half, H);
  M.translate(half, 0); M.scale(k, 1);
  if (k > 0) { M.drawImage(A, half, 0, half, H, 0, 0, half, H); M.fillStyle = `rgba(40,25,10,${.45 * (1 - k)})`; M.fillRect(0, 0, half, H); }
  else { M.fillStyle = '#F3E9D2'; M.fillRect(0, 0, half, H); tex0(M, half); M.fillStyle = `rgba(40,25,10,${.25 * (1 + k)})`; M.fillRect(0, 0, half, H); }
  M.restore();
}
function tex0(M, w) { M.save(); M.globalCompositeOperation = 'multiply'; M.globalAlpha = .5; M.fillStyle = M.createPattern(FIB, 'repeat'); M.fillRect(0, 0, w, H); M.restore(); }
// deal: B arrives as a fresh sheet dealt on top from below, with a little spin; A sinks back slightly
export function deal(M, A, B, u, dir = 1) {
  const e = eio(u), s = lerp(1, .94, e);
  M.save(); M.fillStyle = '#3A2A1E'; M.fillRect(0, 0, W, H); M.translate(W / 2, H / 2); M.scale(s, s); M.translate(-W / 2, -H / 2); M.drawImage(A, 0, 0); M.fillStyle = `rgba(30,18,8,${.35 * e})`; M.fillRect(0, 0, W, H); M.restore();
  const y = lerp(H * 1.05, 0, eo(u)), r = lerp(.14 * dir, 0, eo(u));
  M.save(); M.translate(W / 2, y + H / 2); M.rotate(r); M.translate(-W / 2, -H / 2); M.shadowColor = 'rgba(40,25,10,.45)'; M.shadowBlur = 50; M.shadowOffsetY = -10; M.fillStyle = '#FBF5E6'; M.fillRect(0, 0, W, H); M.shadowColor = 'transparent'; M.drawImage(B, 0, 0); M.restore();
}
// scissor iris: B shows through a zigzag-edged hole cut from A, growing from (x, y)
export function scissorIris(M, A, B, u, x, y, r0 = 20) {
  const e = ei(clamp(u * 1.1)) * .25 + eio(u) * .75, r = lerp(r0, Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * 1.12, e);
  M.drawImage(A, 0, 0); const p = new Path2D(), n = 72;
  for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, rr = r * (1 + (i % 2 ? .035 : -.035)); i ? p.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : p.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  p.closePath(); M.save(); M.shadowColor = 'rgba(40,25,10,.5)'; M.shadowBlur = 24; M.fillStyle = '#FBF5E6'; M.fill(p); M.restore();
  M.save(); M.clip(p); const s = lerp(1.1, 1, eo(u)); M.translate(x, y); M.scale(s, s); M.translate(-x, -y); M.drawImage(B, 0, 0); M.restore();
}
// slide: both frames move together as one long strip of paper (horizontal or vertical), with motion blur at the fastest frame
let tmp = null;
export function slide(M, A, B, u, dir = 1, vertical = false) {
  const L = vertical ? H : W, e = eio(u), off = e * L * dir, sp = Math.max(0, 1 - Math.abs(u - .5) * 2.4) * L * .08;
  if (!tmp) tmp = makeCanvas(W, H); const t = tmp.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.fillStyle = '#3A2A1E'; t.fillRect(0, 0, W, H);
  if (vertical) { t.drawImage(A, 0, -off); t.drawImage(B, 0, dir * (L + 24) - off); } else { t.drawImage(A, -off, 0); t.drawImage(B, dir * (L + 24) - off, 0); }
  M.save(); M.fillStyle = '#3A2A1E'; M.fillRect(0, 0, W, H); smear(M, tmp, vertical ? 0 : sp * dir, vertical ? sp * dir : 0, 7); M.restore();
}

// ───────── captions: the slot a chunk uses is fixed for the whole chunk (from the scene it starts in)
export function capRect(M, chunk, X, Y, size = 88, maxw = 740) {   // approximate box of a caption (for the QA check)
  M.save(); M.font = `800 ${size}px Fraunces`; const w = M.measureText(chunk.text).width + 60; M.restore();
  const lines = w > maxw ? 2 : 1, ww = Math.min(w, maxw + 60), hh = lines * size * 1.16 + 10;
  return { x0: X - ww / 2, x1: X + ww / 2, y0: Y - hh / 2, y1: Y + hh / 2 };
}

// ───────── closed-form springs: position of a unit step response at time t (pure function of t, so every frame is deterministic)
// zeta = damping ratio (1.0 no overshoot: text and captions; 0.8 cards and props; 0.5 characters), f = natural frequency in Hz
export function spring(t, t0, zeta = .8, f = 2.4) {
  if (t <= t0) return 0; const w = 2 * Math.PI * f, x = t - t0;
  if (zeta >= 1) return 1 - Math.exp(-w * x) * (1 + w * x);
  const r = Math.sqrt(1 - zeta * zeta), wd = w * r;
  return 1 - Math.exp(-zeta * w * x) * (Math.cos(wd * x) + zeta / r * Math.sin(wd * x));
}
export const SPR = { text: (t, t0) => spring(t, t0, 1.0, 3.2), card: (t, t0) => spring(t, t0, .8, 2.4), body: (t, t0) => spring(t, t0, .5, 2.0) };

// a small seated or standing child in simple cut paper (classroom extras), feet at (x, y); not part of the main cast
export function child(x, y, s, skin, top, k = 0, t = 0, look = 0) {
  const bob = Math.sin(Math.floor(t * 12) / 12 * 3 + k) * 4;
  g.save(); g.translate(x, y + bob); g.scale(s, s);
  blob(0, -110, 82, 110, top, 70 + k, 1); blob(0, -270, 62, 66, skin, 80 + k, 1);
  g.fillStyle = '#1E1626'; g.beginPath(); g.arc(-18 + look * 8, -276, 6.5, 0, 6.3); g.arc(18 + look * 8, -276, 6.5, 0, 6.3); g.fill();
  g.strokeStyle = '#5A1E2A'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(look * 6, -252, 12, .25, Math.PI - .25); g.stroke();
  g.restore();
}

// ───────── scene changes added for the fifth batch (A and B are finished frames, u runs 0 → 1)
// blinds: the frame is cut into n paper strips that flip over one after another (top to bottom, or left to right); each strip
// shows A on its front and B on its back, with the turning strip shaded as it goes edge-on
export function blinds(M, A, B, u, n = 8, vertical = false) {
  const L = vertical ? W : H, sw = L / n;
  M.fillStyle = '#3A2A1E'; M.fillRect(0, 0, W, H);
  for (let i = 0; i < n; i++) {
    const v = eio(clamp(u * 1.6 - i / n * .6)), ang = v * Math.PI, k = Math.cos(ang), front = k > 0, src = front ? A : B, a = Math.abs(k);
    const o = i * sw; M.save();
    if (vertical) { M.translate(o + sw / 2, 0); M.scale(Math.max(.002, a), 1); M.drawImage(src, o, 0, sw + 1, H, -sw / 2, 0, sw + 1, H); }
    else { M.translate(0, o + sw / 2); M.scale(1, Math.max(.002, a)); M.drawImage(src, 0, o, W, sw + 1, 0, -sw / 2, W, sw + 1); }
    M.restore();
    if (a < .98) { M.fillStyle = `rgba(40,25,10,${.4 * (1 - a)})`; if (vertical) M.fillRect(o + sw / 2 - a * sw / 2, 0, a * sw, H); else M.fillRect(0, o + sw / 2 - a * sw / 2, W, a * sw); }
  }
}
// strips: A is snipped into n vertical strips that drop away one by one (each with a small spin), B is underneath
export function strips(M, A, B, u, n = 7, seed = 3) {
  M.drawImage(B, 0, 0); const sw = W / n;
  for (let i = 0; i < n; i++) {
    const d = h1(i * 3.7 + seed) * .35, v = clamp((u - d) / (1 - .35)), f = v * v;
    if (f >= 1) continue;
    M.save(); M.translate(i * sw + sw / 2, H / 2 + f * H * 1.25); M.rotate((h1(i + seed * 5) - .5) * .5 * f);
    M.shadowColor = 'rgba(40,25,10,.45)'; M.shadowBlur = 24 * Math.min(1, f * 8); M.shadowOffsetY = 10; M.fillStyle = '#FBF5E6'; M.fillRect(-sw / 2, -H / 2, sw + 1, H); M.shadowColor = 'transparent';
    M.drawImage(A, i * sw, 0, sw + 1, H, -sw / 2, -H / 2, sw + 1, H); M.restore();
  }
}
// roll: A rolls up from the bottom like a paper blind; B is revealed below the roll, which carries a lit cylinder edge
export function roll(M, A, B, u) {
  const e = eio(u), y = lerp(H + 40, -140, e), R = lerp(26, 70, e);
  M.drawImage(B, 0, 0); if (e >= 1) return;
  M.save(); M.beginPath(); M.rect(0, 0, W, Math.max(0, y)); M.clip(); M.drawImage(A, 0, 0); M.restore();
  const sh = M.createLinearGradient(0, y, 0, y + 90); sh.addColorStop(0, 'rgba(40,25,10,.35)'); sh.addColorStop(1, 'rgba(40,25,10,0)'); M.fillStyle = sh; M.fillRect(0, y, W, 90);
  const cg = M.createLinearGradient(0, y - R, 0, y + R); cg.addColorStop(0, '#D9CBAA'); cg.addColorStop(.35, '#FFFDF4'); cg.addColorStop(.75, '#E9DDC0'); cg.addColorStop(1, '#BFAE8C');
  M.save(); M.shadowColor = 'rgba(40,25,10,.4)'; M.shadowBlur = 20; M.shadowOffsetY = 8; M.fillStyle = cg; M.fillRect(-10, y - R, W + 20, R * 2); M.restore();
  M.fillStyle = 'rgba(40,25,10,.12)'; for (let k = 1; k < 4; k++) M.fillRect(0, y - R + k * R / 2, W, 2);
}
// shapeIris: B shows through a shape cut in A (a door, a window, a book) that grows from its place in A until it fills the frame.
// shape(g) traces the shape's path at its size in A around (0, 0); (x, y) is where it sits on screen in A; k0 its starting scale
export function shapeIris(M, A, B, u, shape, x, y, k0 = 1, kMax = 14) {
  const e = eio(u), k = k0 * Math.exp(Math.log(kMax / k0) * e), cx = lerp(x, W / 2, e), cy = lerp(y, H / 2, e);
  M.drawImage(A, 0, 0); if (e >= 1) { M.drawImage(B, 0, 0); return; }
  const p = new Path2D(), m = new DOMMatrix().translate(cx, cy).scale(k, k); p.addPath(shape(), m);
  M.save(); M.shadowColor = 'rgba(40,25,10,.5)'; M.shadowBlur = 30; M.fillStyle = '#FBF5E6'; M.fill(p); M.restore();
  M.save(); M.clip(p); const s = lerp(1.12, 1, eo(u)); M.translate(W / 2, H / 2); M.scale(s, s); M.translate(-W / 2, -H / 2); M.drawImage(B, 0, 0); M.restore();
  M.save(); M.strokeStyle = 'rgba(255,253,245,.9)'; M.lineWidth = 8; M.stroke(p); M.restore();
}
// peel: A is peeled off diagonally from one corner (dir 1: bottom-right, -1: bottom-left); its curled back is plain paper
export function peel(M, A, B, u, dir = 1) {
  const n = [dir * Math.SQRT1_2, Math.SQRT1_2], o = dir > 0 ? [0, 0] : [W, 0], proj = (x, y) => (x - o[0]) * n[0] + (y - o[1]) * n[1];
  const Lmax = proj(dir > 0 ? W : 0, H), e = eio(u), p = lerp(Lmax + 10, -Lmax * .1, e);
  M.drawImage(B, 0, 0); if (e >= 1) return;
  const half = (s) => { const q = [o[0] + n[0] * p, o[1] + n[1] * p], T = [-n[1], n[0]], P = new Path2D();
    P.moveTo(q[0] + T[0] * 5000, q[1] + T[1] * 5000); P.lineTo(q[0] - T[0] * 5000, q[1] - T[1] * 5000); P.lineTo(q[0] - T[0] * 5000 + s * n[0] * 5000, q[1] - T[1] * 5000 + s * n[1] * 5000); P.lineTo(q[0] + T[0] * 5000 + s * n[0] * 5000, q[1] + T[1] * 5000 + s * n[1] * 5000); P.closePath(); return P; };
  M.save(); M.clip(half(-1)); M.drawImage(A, 0, 0); M.restore();
  // the flap: the peeled part of the sheet, reflected across the fold line
  const a = n[0], b = n[1], ox = o[0], oy = o[1];
  M.save(); M.clip(half(-1));
  M.setTransform(1 - 2 * a * a, -2 * a * b, -2 * a * b, 1 - 2 * b * b, 2 * (p + ox * a + oy * b) * a, 2 * (p + ox * a + oy * b) * b);
  M.beginPath(); M.rect(0, 0, W, H); M.clip(); M.clip(half(1));
  const q = [o[0] + n[0] * p, o[1] + n[1] * p], gr = M.createLinearGradient(q[0], q[1], q[0] + n[0] * 500, q[1] + n[1] * 500);
  gr.addColorStop(0, '#CDBD98'); gr.addColorStop(.25, '#FFFDF4'); gr.addColorStop(1, '#EFE4C8');
  M.shadowColor = 'rgba(40,25,10,.45)'; M.shadowBlur = 30; M.fillStyle = gr; M.fillRect(-W, -H, W * 3, H * 3); M.restore();
  M.setTransform(1, 0, 0, 1, 0, 0);
}

// ───────── scene changes added for the sixth batch (A and B are finished frames, u runs 0 → 1); older films do not use them
// tiles: the frame is a grid of paper squares that flip over in a diagonal wave from one corner (A on the front, B on the back)
export function tiles(M, A, B, u, cols = 6, rows = 10, fromRight = false) {
  const tw = W / cols, th = H / rows; M.drawImage(B, 0, 0); M.fillStyle = 'rgba(40,25,10,.18)'; M.fillRect(0, 0, W, H);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const ii = fromRight ? cols - 1 - i : i, d = (ii / cols + j / rows) / 2, v = eio(clamp((u - d * .55) / .45)), k = Math.cos(v * Math.PI), a = Math.abs(k), src = k > 0 ? A : B;
    const x = i * tw, y = j * th; M.save(); M.translate(x + tw / 2, y + th / 2); M.scale(Math.max(.002, a), 1 - .06 * (1 - a));
    M.shadowColor = 'rgba(40,25,10,.35)'; M.shadowBlur = 12 * (1 - a); M.fillStyle = '#FBF5E6'; M.fillRect(-tw / 2, -th / 2, tw, th); M.shadowColor = 'transparent';
    M.drawImage(src, x, y, tw + 1, th + 1, -tw / 2, -th / 2, tw + 1, th + 1); if (a < .98) { M.fillStyle = `rgba(40,25,10,${.35 * (1 - a)})`; M.fillRect(-tw / 2, -th / 2, tw + 1, th + 1); } M.restore();
  }
}
// cube: the two frames are faces of a paper box that turns (dir 1: B comes in from the right); the face going edge-on darkens
export function cube(M, A, B, u, dir = 1) {
  const e = eio(u), xs = W * (1 - e); M.fillStyle = '#3A2A1E'; M.fillRect(0, 0, W, H);
  const face = (src, x0, w, shade) => { if (w < 1) return; M.save(); const sq = 1 - .06 * Math.sin(e * Math.PI); M.translate(0, H / 2); M.scale(1, sq); M.translate(0, -H / 2); M.drawImage(src, x0, 0, w, H); M.fillStyle = `rgba(40,25,10,${shade})`; M.fillRect(x0, 0, w, H); M.restore(); };
  if (dir > 0) { face(A, 0, xs, .5 * e); face(B, xs, W - xs, .5 * (1 - e)); } else { face(B, 0, W - xs, .5 * (1 - e)); face(A, W - xs, xs, .5 * e); }
  const ex = dir > 0 ? xs : W - xs; M.fillStyle = 'rgba(255,253,245,.7)'; M.fillRect(ex - 3, 0, 6, H);
}
// clockWipe: a paper hand sweeps round (x, y) like a clock or a wheel; B shows in the swept part
export function clockWipe(M, A, B, u, x = W / 2, y = H / 2, a0 = -Math.PI / 2) {
  const e = eio(u), a1 = a0 + e * Math.PI * 2, R = Math.hypot(W, H);
  M.drawImage(A, 0, 0); if (e <= 0) return; if (e >= 1) { M.drawImage(B, 0, 0); return; }
  const p = new Path2D(); p.moveTo(x, y); p.arc(x, y, R, a0, a1); p.closePath();
  M.save(); M.clip(p); M.drawImage(B, 0, 0); M.restore();
  M.save(); M.translate(x, y); M.rotate(a1); M.shadowColor = 'rgba(40,25,10,.45)'; M.shadowBlur = 24; M.shadowOffsetY = 6; M.fillStyle = '#FBF5E6'; M.fillRect(-6, -14, R, 28); M.restore();
  M.save(); M.shadowColor = 'rgba(40,25,10,.4)'; M.shadowBlur = 14; M.fillStyle = '#FBF5E6'; M.beginPath(); M.arc(x, y, 34, 0, 6.3); M.fill(); M.restore();
}
// barnDoor: A splits down the middle into two doors that swing open toward the viewer; B is behind, pushing in slightly
export function barnDoor(M, A, B, u) {
  const e = eio(u), k = Math.cos(e * Math.PI / 2), half = W / 2;
  M.save(); const s = lerp(1.08, 1, e); M.translate(W / 2, H / 2); M.scale(s, s); M.translate(-W / 2, -H / 2); M.drawImage(B, 0, 0); M.restore();
  if (k < .01) return;
  const grow = 1 + .12 * (1 - k);
  for (const side of [-1, 1]) {
    M.save(); M.translate(side < 0 ? 0 : W, H / 2); M.scale(k * (side < 0 ? 1 : -1), grow); M.translate(0, -H / 2);
    M.shadowColor = 'rgba(40,25,10,.5)'; M.shadowBlur = 40; M.fillStyle = '#F3E9D2'; M.fillRect(0, 0, half, H); M.shadowColor = 'transparent';
    if (side < 0) M.drawImage(A, 0, 0, half, H, 0, 0, half, H); else { M.save(); M.scale(-1, 1); M.drawImage(A, half, 0, half, H, -half, 0, half, H); M.restore(); }
    M.fillStyle = `rgba(40,25,10,${.4 * (1 - k)})`; M.fillRect(0, 0, half, H); M.restore();
  }
}
// crumple: A shrinks into a crumpled paper ball (a lumpy, creased shape) that bounces off the bottom of the frame; B is underneath
export function crumple(M, A, B, u, dir = 1) {
  M.drawImage(B, 0, 0); if (u >= 1) return;
  const c = eio(clamp(u / .55)), f = clamp((u - .5) / .5), s = lerp(1, .16, c), r = lerp(0, 1.1 * dir, c) + f * 3 * dir;
  const x = W / 2 + f * W * .75 * dir, y = H / 2 + c * H * .12 - Math.sin(f * Math.PI) * H * .25 + f * f * H * .2;
  const p = new Path2D(), n = 40, R0 = Math.hypot(W, H) / 2;
  for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, lump = 1 - c * (.15 + .25 * h1(i * 7.3)), rx = Math.max(W / 2 * (1 - c) + R0 * .5 * c, 1), ry = Math.max(H / 2 * (1 - c) + R0 * .5 * c, 1); const cx = Math.cos(a), cy = Math.sin(a), sq = Math.max(Math.abs(cx) / rx * R0, Math.abs(cy) / ry * R0) * (1 - c) + c; const rr = R0 / Math.max(sq, .001) * lump; i ? p.lineTo(cx * rr, cy * rr) : p.moveTo(cx * rr, cy * rr); }
  p.closePath();
  M.save(); M.translate(x, y); M.rotate(r); M.scale(s, s);
  M.save(); M.shadowColor = 'rgba(40,25,10,.5)'; M.shadowBlur = 40 / Math.max(s, .2); M.shadowOffsetY = 18 / Math.max(s, .2); M.fillStyle = '#F3E9D2'; M.fill(p); M.restore();
  M.save(); M.clip(p); M.drawImage(A, -W / 2, -H / 2);
  for (let i = 0; i < 9; i++) { const a = h1(i * 3.1) * 6.28; M.strokeStyle = `rgba(40,25,10,${.35 * c})`; M.lineWidth = 6 / Math.max(s, .2); M.beginPath(); M.moveTo(Math.cos(a) * R0 * .1, Math.sin(a) * R0 * .1); M.lineTo(Math.cos(a + .4) * R0, Math.sin(a + .4) * R0); M.stroke(); }
  M.fillStyle = `rgba(40,25,10,${.2 * c})`; M.fill(p); M.restore(); M.restore();
}
// wave: B rises from below behind a wavy paper edge, like water filling the frame; A drifts up a little as it goes
export function wave(M, A, B, u, seed = 2) {
  const e = eio(u), y = lerp(H + 80, -120, e);
  M.save(); M.translate(0, -e * 90); M.drawImage(A, 0, 0); M.restore();
  const p = new Path2D(); p.moveTo(-20, H + 200); for (let x = -20; x <= W + 20; x += 20) p.lineTo(x, y + Math.sin(x / 120 + u * 9 + seed) * 34 + Math.sin(x / 47 + seed) * 10); p.lineTo(W + 20, H + 200); p.closePath();
  M.save(); M.shadowColor = 'rgba(40,25,10,.4)'; M.shadowBlur = 30; M.shadowOffsetY = -10; M.fillStyle = '#FBF5E6'; M.fill(p); M.restore();
  M.save(); M.clip(p); M.translate(0, (1 - e) * 60); M.drawImage(B, 0, 0); M.restore();
  M.save(); M.strokeStyle = 'rgba(255,253,245,.9)'; M.lineWidth = 8; M.stroke(p); M.restore();
}

// ───────── scene changes added for the seventh batch (A and B are finished frames, u runs 0 → 1); older films do not use them
// curtain: two stage drapes sweep in from the sides over A, meet in the middle, then draw back to show B
export function curtain(M, A, B, u, col = '#A8323A', colD = '#7A1F2A') {
  const close = eio(clamp(u / .45)), open = eio(clamp((u - .55) / .45)), c = u < .5 ? close : 1 - open;
  M.drawImage(u < .5 ? A : B, 0, 0); if (c <= 0) return;
  const half = W / 2 + 30;
  for (const side of [-1, 1]) {
    const w = half * c, x0 = side < 0 ? 0 : W - w;
    M.save(); M.beginPath(); M.rect(x0, 0, w, H); M.clip();
    M.shadowColor = 'rgba(40,10,10,.5)'; M.shadowBlur = 40; M.fillStyle = col; M.fillRect(x0 - 40, -20, w + 80, H + 40); M.shadowColor = 'transparent';
    const folds = 7;
    for (let i = 0; i < folds; i++) { const fx = x0 + (i + .5) * w / folds, fw = w / folds; const gr = M.createLinearGradient(fx - fw / 2, 0, fx + fw / 2, 0); gr.addColorStop(0, 'rgba(0,0,0,.18)'); gr.addColorStop(.5, 'rgba(255,220,200,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.22)'); M.fillStyle = gr; M.fillRect(fx - fw / 2, 0, fw, H); }
    M.fillStyle = colD; M.fillRect(side < 0 ? x0 + w - 10 : x0, 0, 10, H);
    tex0b(M, x0, w); M.restore();
  }
  // the valance across the top
  M.save(); M.shadowColor = 'rgba(40,10,10,.45)'; M.shadowBlur = 20; M.shadowOffsetY = 8; M.fillStyle = colD; M.beginPath(); M.moveTo(0, 0); M.lineTo(W, 0); M.lineTo(W, 120);
  for (let i = 8; i >= 0; i--) M.quadraticCurveTo(i * W / 8 + W / 16, 190, i * W / 8, 120); M.closePath(); M.fill(); M.restore();
}
function tex0b(M, x, w) { M.save(); M.globalCompositeOperation = 'multiply'; M.globalAlpha = .45; M.fillStyle = M.createPattern(FIB, 'repeat'); M.fillRect(x, 0, w, H); M.restore(); }
// split: A is cut down the middle; its left half slides up and its right half slides down, showing B settling in behind
export function split(M, A, B, u) {
  const e = eio(u), off = e * (H + 80), half = W / 2;
  M.save(); const s = lerp(1.06, 1, eo(u)); M.translate(W / 2, H / 2); M.scale(s, s); M.translate(-W / 2, -H / 2); M.drawImage(B, 0, 0); M.restore();
  if (e >= 1) return;
  for (const side of [-1, 1]) {
    M.save(); M.translate(0, side * off); M.shadowColor = 'rgba(40,25,10,.5)'; M.shadowBlur = 36; M.fillStyle = '#FBF5E6';
    const x0 = side < 0 ? 0 : half; M.fillRect(x0, 0, half, H); M.shadowColor = 'transparent'; M.drawImage(A, x0, 0, half, H, x0, 0, half, H);
    M.fillStyle = 'rgba(255,253,245,.9)'; M.fillRect(side < 0 ? half - 5 : half, 0, 5, H); M.restore();
  }
}
// flip: the whole frame turns over like a card about its vertical centre line; A on the front, B on the back
export function flip(M, A, B, u) {
  const e = eio(u), k = Math.cos(e * Math.PI), a = Math.abs(k), src = k > 0 ? A : B, s = 1 - .14 * Math.sin(e * Math.PI);
  M.fillStyle = '#3A2A1E'; M.fillRect(0, 0, W, H);
  M.save(); M.translate(W / 2, H / 2); M.scale(Math.max(.003, a) * s, s); M.translate(-W / 2, -H / 2);
  M.shadowColor = 'rgba(0,0,0,.5)'; M.shadowBlur = 50; M.fillStyle = '#FBF5E6'; M.fillRect(0, 0, W, H); M.shadowColor = 'transparent'; M.drawImage(src, 0, 0);
  M.fillStyle = `rgba(40,25,10,${.45 * (1 - a)})`; M.fillRect(0, 0, W, H); M.restore();
}
// zoomThrough: the camera pushes into a point of A (an opening, a window) until it fills the frame, and B grows out of it
export function zoomThrough(M, A, B, u, x, y, kMax = 9) {
  const e = eio(u), k = Math.exp(Math.log(kMax) * ei(clamp(u / .7))), fa = clamp((u - .35) / .45);
  M.save(); M.translate(x, y); M.scale(k, k); M.translate(-x, -y); M.drawImage(A, 0, 0); M.restore();
  if (fa <= 0) return;
  const s = lerp(.55, 1, eo(fa)), cx = lerp(x, W / 2, eo(fa)), cy = lerp(y, H / 2, eo(fa));
  M.save(); M.globalAlpha = eio(clamp(fa * 1.6)); M.translate(cx, cy); M.scale(s, s); M.translate(-W / 2, -H / 2);
  M.shadowColor = 'rgba(40,25,10,.5)'; M.shadowBlur = 40; M.fillStyle = '#FBF5E6'; M.fillRect(0, 0, W, H); M.shadowColor = 'transparent'; M.drawImage(B, 0, 0); M.restore();
  void e;
}
// hinge: B swings down over A like a sign hung from its top-left corner, overshoots a little and settles
export function hinge(M, A, B, u) {
  const e = clamp(u), r = (1 - spring(e, 0, .45, 1.6)) * -1.25;
  M.drawImage(A, 0, 0); M.fillStyle = `rgba(40,25,10,${.3 * e})`; M.fillRect(0, 0, W, H);
  M.save(); M.translate(0, 0); M.rotate(r); M.shadowColor = 'rgba(40,25,10,.5)'; M.shadowBlur = 40; M.shadowOffsetY = 14; M.fillStyle = '#FBF5E6'; M.fillRect(0, 0, W, H); M.shadowColor = 'transparent'; M.drawImage(B, 0, 0); M.restore();
}

// ───────── scene changes added for the eighth batch (appended; no earlier film uses them)
// flurry: a snow squall thickens over A until the frame is white, then thins away to show B
export function flurry(M, A, B, u, seed = 5) {
  const e = clamp(u), cover = Math.sin(e * Math.PI); M.drawImage(e < .5 ? A : B, 0, 0);
  M.save(); M.fillStyle = `rgba(248,251,255,${.94 * Math.pow(cover, 1.5)})`; M.fillRect(0, 0, W, H);
  const R = rng(seed); M.fillStyle = '#FFFFFF'; M.shadowColor = 'rgba(70,90,130,.28)'; M.shadowBlur = 10; M.shadowOffsetY = 4;
  for (let i = 0; i < 150; i++) {
    const x0 = R() * W, y0 = R() * H, r0 = 12 + R() * 44, sp = 300 + R() * 600, r = r0 * (.3 + cover * 1.5);
    const y = (y0 + e * sp) % (H + 120) - 60, x = x0 + Math.sin(e * 6 + i) * 40;
    M.globalAlpha = Math.min(1, cover * 1.8); M.beginPath(); M.arc(x, y, r, 0, 6.2832); M.fill();
  }
  M.restore();
}
// gust: a gust of paper leaves blows across the frame, thickest at the middle of the change, and carries A away to show B
export function gust(M, A, B, u, seed = 4, cols = ['#D9822B', '#B8423A', '#E8B04A', '#7A9A4A', '#C46A3A']) {
  const e = clamp(u), cover = Math.sin(e * Math.PI); M.drawImage(e < .5 ? A : B, 0, 0);
  M.save(); M.fillStyle = `rgba(246,232,206,${.93 * Math.pow(cover, 1.5)})`; M.fillRect(0, 0, W, H);
  const R = rng(seed); M.shadowColor = 'rgba(60,30,10,.3)'; M.shadowBlur = 8; M.shadowOffsetY = 4;
  for (let i = 0; i < 170; i++) {
    const x0 = R() * W, y0 = R() * H, sz = 26 + R() * 40, sp = .7 + R() * .6, col = cols[i % cols.length], rot = R() * 6.28;
    const x = x0 + (e - .5) * W * 1.7 * sp, y = y0 + Math.sin(e * 5 + i) * 70, s = sz * (.3 + cover * 1.4);
    M.save(); M.translate(x, y); M.rotate(rot + e * 4 * (i % 2 ? 1 : -1)); M.globalAlpha = Math.min(1, cover * 1.8); M.fillStyle = col;
    M.beginPath(); M.moveTo(-s, 0); M.quadraticCurveTo(0, -s * .6, s, 0); M.quadraticCurveTo(0, s * .6, -s, 0); M.fill(); M.restore();
  }
  M.restore();
}
