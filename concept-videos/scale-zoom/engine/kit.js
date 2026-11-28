// kit.js: the shared toolkit of the Scale Zoom films: easing, camera helpers, text moves, the next-stop ring, the sight line,
// subtitles, the corner instrument, the guide, and the page contract (window.render / DUR / EV / TEXTS / READY).
// Several helpers (spr, wob, kf, wipeText, ringAt, dotsAB, inG, circleClip) are adapted from demo/film.js and demo/scenes.js
// of the "Scale Zoom Explainer" style in Lemo-Opuscar by Lemomo (LemoLab), https://github.com/lemomo-ai/lemo-opuscar ,
// MIT licence (see engine/LICENSE-MIT.txt). The guide is a new character drawn for these films.

// ---------- easing (pure functions of t) ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = k => { k = clamp(k); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const eo = k => 1 - Math.pow(1 - clamp(k), 3);
const ei = k => Math.pow(clamp(k), 3);
const backE = (k, s = 1.4) => { k = clamp(k) - 1; return 1 + k * k * ((s + 1) * k + s); };
const spr = (t, t0, w = 16, d = 8) => { const x = t - t0; return x <= 0 ? 0 : 1 - Math.exp(-d * x) * (Math.cos(w * x) + (d / w) * Math.sin(w * x)); };
const wob = (t, t0, w = 12, d = 5) => { const x = t - t0; return x <= 0 ? 0 : Math.exp(-d * x) * Math.sin(w * x); };
const ebump = (t, a, b, c, d) => eio(seg(t, a, b)) * (1 - eio(seg(t, c, d)));
function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
    return lerp(v0, v1, eio((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
}
const blink = (t, t0) => eio(seg(t, t0, t0 + 0.07)) * (1 - eio(seg(t, t0 + 0.11, t0 + 0.22)));
const expEase = (t, a, b, K) => Math.exp(Math.log(K) * ei(seg(t, a, b)));
// log-space zoom between two values, eased
const zlog = (t, a, b, z0, z1, ease = eio) => Math.exp(lerp(Math.log(z0), Math.log(z1), ease(seg(t, a, b))));

// ---------- nesting and camera ----------
function inG(parent, fn) { const s0 = svg; svg = parent; try { return fn(); } finally { svg = s0; } }
const circleClip = (p, x, y, r) => g(p, { 'clip-path': clipOf('circle', { cx: r1(x), cy: r1(y), r: r1(Math.max(0.5, r)) }) });
// camera: screen = (p - C) * z + S0
const mapC = (cam, p) => [(p[0] - cam.C[0]) * cam.z + S0[0], (p[1] - cam.C[1]) * cam.z + S0[1]];
const camTf = cam => `translate(${S0[0]},${S0[1]}) scale(${cam.z.toFixed(5)}) translate(${(-cam.C[0]).toFixed(3)},${(-cam.C[1]).toFixed(3)})`;
// a parallax layer takes a fraction f of the zoom
const layerCam = (cam, f) => ({ z: Math.pow(cam.z, f), C: [S0[0] + (cam.C[0] - S0[0]) * f, S0[1] + (cam.C[1] - S0[1]) * f] });

// ---------- type ----------
const FONT = 'Jost, sans-serif';
const MEAS = {};
function measure(str, a) {
  const key = str + JSON.stringify(a);
  if (MEAS[key] == null) { const tx = el('text', { x: 0, y: -999, ...a }); tx.innerHTML = str; MEAS[key] = tx.getComputedTextLength(); tx.remove(); }
  return MEAS[key];
}
// left-to-right wipe through a clip; k runs 0..1 (an exit runs it backwards)
function wipeText(p, x, y, str, a, k, h = 60) {
  if (k <= 0) return;
  const w = measure(str, a), x0 = a['text-anchor'] === 'end' ? x - w : a['text-anchor'] === 'middle' ? x - w / 2 : x;
  const G = g(p, { 'clip-path': clipOf('rect', { x: r1(x0 - 10), y: r1(y - h), width: r1((w + 20) * clamp(k)), height: r1(h * 1.45) }) });
  return text(G, x, y, str, a);
}
// big words rise from below their own baseline through a clip (spring, small overshoot); exits drop back down
function riseText(p, x, y, str, a, t, t0, tOut = 1e9) {
  if (t < t0 || t > tOut + 0.5) return;
  const size = a['font-size'], k = spr(t, t0, 15, 7.5), out = eio(seg(t, tOut, tOut + 0.35));
  const w = measure(str, a), x0 = a['text-anchor'] === 'end' ? x - w : a['text-anchor'] === 'middle' ? x - w / 2 : x;
  const G = g(p, { 'clip-path': clipOf('rect', { x: r1(x0 - 20), y: r1(y - size * 1.05), width: r1(w + 40), height: r1(size * 1.35) }) });
  return text(G, x, r1(y + size * 1.25 * (1 - k) + size * 1.3 * out), str, a);
}
const TAG = { 'font-size': 26, 'font-weight': 600, fill: C.mist, 'letter-spacing': 3 };
const LABEL = { 'font-size': 40, 'font-weight': 600, fill: C.cream };
// a label: small-caps tag above, one cream line below, wiped in, wiped out backwards
function tagLabel(p, t, t0, tOut, x, y, tag, line, o = {}) {
  if (t < t0 || t > tOut + 0.4) return;
  const anchor = o.anchor || 'start', ko = 1 - eio(seg(t, tOut, tOut + 0.3));
  const A = { 'text-anchor': anchor };
  if (o.plate) {
    const kk = o.k || 1, w = Math.max(tag ? measure(tag, { ...TAG, 'font-size': 26 * kk }) : 0, line ? measure(line, { ...LABEL, 'font-size': 40 * kk }) : 0) + 56;
    const kp = eo(seg(t, t0, t0 + 0.3)) * ko, x0 = anchor === 'end' ? x - w + 28 : x - 28;
    if (kp > 0) el('rect', { x: r1(anchor === 'end' ? x0 + w * (1 - kp) : x0), y: r1(y - 96 * kk), width: r1(w * kp), height: r1(124 * kk), rx: 20, fill: C.night }, p);
  }
  if (tag) wipeText(p, x, y - 54 * (o.k || 1), tag, { ...TAG, ...A, fill: o.tagFill || C.mist, 'font-size': 26 * (o.k || 1) }, eo(seg(t, t0, t0 + 0.28)) * ko, 30);
  if (line) wipeText(p, x, y, line, { ...LABEL, ...A, fill: o.fill || C.cream, 'font-size': 40 * (o.k || 1) }, eo(seg(t, t0 + 0.1, t0 + 0.42)) * ko, 54);
}
// a rounded chip with a word in it, popping in on a spring
function chip(p, x, y, str, o = {}) {
  const k = o.k == null ? 1 : o.k; if (k <= 0.01) return;
  const fs = o.size || 34, A = { 'font-size': fs, 'font-weight': o.weight || 600, fill: o.ink || C.night, 'text-anchor': 'middle' };
  const w = measure(str, A) + fs * 1.1, h = fs * 1.6;
  const G = g(p, { transform: `translate(${r1(x)},${r1(y)}) scale(${k.toFixed(4)})` });
  shaded(G, 'rect', { x: r1(-w / 2), y: r1(-h / 2), width: r1(w), height: r1(h), rx: r1(h / 2) }, o.fill || C.cream, o.shade || C.creamD, 0, h * 0.16);
  text(G, 0, r1(fs * 0.34), str, { ...A, ...(o.noread ? { 'data-noread': 1 } : {}) });
  return { w, h };
}

// ---------- the next-stop ring: spring lock, dashed halo, leader, two-line label ----------
function ringAt(p, t, t0, x, y, r, label, lx, ly, anchor = 'end', tOut = 1e9, tag = 'NEXT STOP') {
  if (t < t0 || t >= tOut) return;
  const rr = r + (r * 2.6) * (1 - spr(t, t0, 15, 8.5));
  el('circle', { cx: r1(x), cy: r1(y), r: r1(rr), fill: 'none', stroke: C.sun, 'stroke-width': 5 }, p);
  const ko = eo(seg(t, t0 + 0.08, t0 + 0.32));
  if (ko > 0) el('circle', { cx: r1(x), cy: r1(y), r: r1(rr + 15 * ko), fill: 'none', stroke: C.sun, 'stroke-width': 3, 'stroke-dasharray': '3 10', 'stroke-dashoffset': r1(-(t - t0) * 9), 'stroke-linecap': 'round' }, p);
  const a = Math.atan2(ly - y, lx - x), x1 = x + Math.cos(a) * (r + 26), y1 = y + Math.sin(a) * (r + 26);
  const ex = lx + (anchor === 'end' ? -30 : anchor === 'start' ? 30 : 0), ey = ly > y ? ly - 60 : ly + 26;
  const kl = eio(seg(t, t0 + 0.32, t0 + 0.62));
  if (kl > 0) el('path', { d: `M${r1(x1)},${r1(y1)}L${r1(lerp(x1, ex, kl))},${r1(lerp(y1, ey, kl))}`, stroke: C.sun, 'stroke-width': 3, 'stroke-linecap': 'round' }, p);
  wipeText(p, lx, ly - 24, tag, { ...TAG, fill: C.sun, 'text-anchor': anchor }, eo(seg(t, t0 + 0.5, t0 + 0.75)), 30);
  wipeText(p, lx, ly + 20, label, { ...LABEL, 'font-size': 36, 'text-anchor': anchor }, eo(seg(t, t0 + 0.6, t0 + 0.9)), 50);
}
// a dotted sight line fired from A toward B (screen points), stopping `gap` short of B; dots pop out one by one and then stream
function dotsAB(p, t, t0, t1, A, B, gap, o = {}) {
  if (t < t0) return;
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]), d0 = o.d0 || 40, d1 = len - gap, sp = o.sp || 19, rr = o.r || 4.2;
  if (d1 <= d0) return;
  const front = lerp(d0, d1, eio(seg(t, t0, t1)) * 0.85 + seg(t, t0, t1) * 0.15);
  const m = t > t1 ? 14 * (t - t1) - 14 * 0.35 * (1 - Math.exp(-(t - t1) / 0.35)) : 0, off = m % sp;
  for (let d = d0 + off - sp; d <= Math.min(front, d1) + 0.01; d += sp) {
    if (d < d0) continue;
    const k = Math.min(backE(clamp((front - d) / 55), 2.2), clamp((d - d0) / sp + (off === 0 ? 1 : 0)), clamp((d1 - d) / sp + 0.02));
    if (k <= 0.02) continue;
    el('circle', { cx: r1(A[0] + (B[0] - A[0]) * d / len), cy: r1(A[1] + (B[1] - A[1]) * d / len), r: r1(rr * k), fill: o.fill || C.sun }, p);
  }
}
// sound events for one sight line: a pip per dot at the moment it pops (same front curve as dotsAB)
function dotEvents(ev, t0, t1, A, B, gap, o = {}) {
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]), d0 = o.d0 || 40, d1 = len - gap, sp = o.sp || 19, N = Math.max(1, Math.floor((d1 - d0) / sp) + 1);
  for (let i = 0; i < N; i++) {
    const d = d0 + i * sp; let lo = t0, hi = t1;
    for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2, f = lerp(d0, d1, eio(seg(m, t0, t1)) * 0.85 + seg(m, t0, t1) * 0.15); if (f < d) lo = m; else hi = m; }
    ev.push({ t: +lo.toFixed(4), type: 'dot', i, n: N, pan: clamp((lerp(A[0], B[0], d / len) - W / 2) / (W / 2), -1, 1) });
  }
}

// ---------- through the ring: the outer level blows up about the ring, the next level grows inside it ----------
// drawA(): the outer level (frozen); ring [x, y, r] in screen space at t0; drawB(): the inner level drawn full frame.
function diveRing(t, t0, t1, drawA, ring, drawB, o = {}) {
  const p = seg(t, t0, t1), Kmax = 900 / ring[2], K = expEase(t, t0, t1, Kmax);
  const c = [lerp(ring[0], S0[0], eio(p)), lerp(ring[1], S0[1], eio(p))];
  inG(g(null, { transform: `translate(${r1(c[0])},${r1(c[1])}) scale(${K.toFixed(4)}) translate(${r1(-ring[0])},${r1(-ring[1])})` }), drawA);
  const R = ring[2] * K, IN = circleClip(null, c[0], c[1], R - 2), m = R / 900;
  el('rect', { x: 0, y: 0, width: W, height: H, fill: o.ground || C.night }, IN);
  inG(g(IN, { transform: `translate(${r1(c[0])},${r1(c[1])}) scale(${m.toFixed(5)}) translate(${-S0[0]},${-S0[1]})` }), drawB);
  if (R < 880) {
    el('circle', { cx: r1(c[0]), cy: r1(c[1]), r: r1(R), fill: 'none', stroke: C.sun, 'stroke-width': r1(5 + 8 * p) });
    el('circle', { cx: r1(c[0]), cy: r1(c[1]), r: r1(R + 15 + 24 * p), fill: 'none', stroke: C.sun, 'stroke-width': 3, 'stroke-dasharray': '3 10', 'stroke-dashoffset': r1(-(t - t0) * 9), 'stroke-linecap': 'round' });
  }
  return { c, K, R };
}

// ---------- the guide: a speech bubble whose single eye is a zoom lens ----------
// P: rot (deg), look [lx, ly], lid 0..1, smile 0..1, zoom 0..1 (barrel steps out, iris narrows), wide 0..1, sq (squash),
//    fl / fr (quote-mark ears, deg), bob (tail swing, deg). guideLens(x, y, s, P) gives the lens centre (for the sight line).
function guideScale(P) { const q = P.sq || 0; return [1 + q, 1 - q * 0.85]; }
function guideLens(x, y, s, P) {
  const [lx, ly] = P.look || [0, 0], qx = lx * 0.06 * s, qy = (0.0 + ly * 0.045) * s, [kx, ky] = guideScale(P), a = (P.rot || 0) * Math.PI / 180;
  const px = qx * kx, py = qy * ky;
  return [x + Math.cos(a) * px - Math.sin(a) * py, y + Math.sin(a) * px + Math.cos(a) * py];
}
function guide(p, x, y, s, P = {}) {
  const u = v => v * s, [lx, ly] = P.look || [0, 0], [kx, ky] = guideScale(P);
  const G = g(p, { transform: `translate(${r1(x)},${r1(y)}) rotate(${r1(P.rot || 0)}) scale(${kx.toFixed(4)},${ky.toFixed(4)})` });
  // quote-mark ears: two cream commas on top, they flap about their roots
  for (const [sx, extra] of [[-1, P.fl || 0], [1, P.fr || 0]]) {
    const E = g(G, { transform: `rotate(${r1(sx * 8 + extra)} ${r1(u(sx * 0.16))} ${r1(u(-0.26))})` });
    tear(E, u(sx * 0.17), u(-0.43), u(0.075), u(sx * 0.17 - 0.06), u(-0.27), C.creamD);
    el('circle', { cx: r1(u(sx * 0.17 - 0.012)), cy: r1(u(-0.445)), r: r1(u(0.055)), fill: C.cream }, E);
  }
  // the bubble's tail, lower left, swings a little
  const TG = g(G, { transform: `rotate(${r1(P.bob || 0)} ${r1(u(-0.16))} ${r1(u(0.2))})` });
  el('path', { d: `M${r1(u(-0.24))},${r1(u(0.12))}Q${r1(u(-0.3))},${r1(u(0.34))} ${r1(u(-0.42))},${r1(u(0.44))}Q${r1(u(-0.18))},${r1(u(0.42))} ${r1(u(-0.02))},${r1(u(0.29))}Z`, fill: C.sunD }, TG);
  el('path', { d: `M${r1(u(-0.24))},${r1(u(0.12))}Q${r1(u(-0.3))},${r1(u(0.32))} ${r1(u(-0.4))},${r1(u(0.42))}Q${r1(u(-0.2))},${r1(u(0.36))} ${r1(u(-0.06))},${r1(u(0.24))}Z`, fill: C.sun }, TG);
  shaded(G, 'circle', { cx: 0, cy: 0, r: u(0.33) }, C.sun, C.sunD, u(0.05), u(0.045));
  // the lens
  const z = Math.max(0, P.zoom || 0), cx = u(lx * 0.06), cy = u(ly * 0.045);
  const R0 = u(0.2), R1 = u(0.158), Rb = R0 * (1 + 0.16 * z), Rc = R0 * (1 + 0.07 * z);
  if (z > 0.005) el('circle', { cx: r1(cx), cy: r1(cy), r: r1(Rb), fill: C.creamD }, G);
  el('circle', { cx: r1(cx), cy: r1(cy), r: r1(Rc), fill: C.cream }, G);
  if (z > 0.005) { const rr = (Rc + R1) / 2, k = Math.min(1, z * 2.5), a0 = z * 1.3; for (let i = 0; i < 6; i++) { const a = a0 + i * Math.PI / 3; el('circle', { cx: r1(cx + Math.cos(a) * rr), cy: r1(cy + Math.sin(a) * rr), r: r1(u(0.012) * k), fill: C.creamD }, G); } }
  el('circle', { cx: r1(cx), cy: r1(cy), r: r1(R1), fill: C.night }, G);
  const L = g(G, { 'clip-path': clipOf('circle', { cx: r1(cx), cy: r1(cy), r: r1(R1) }) });
  const sm = clamp(P.smile || 0);
  const ir = u(0.098) * (1 + 0.2 * (P.wide || 0)) * (1 - 0.3 * z) * (1 + 0.22 * sm), ix = cx + u(lx * 0.03), iy = cy + u(ly * 0.022) - ir * 0.2 * sm;
  el('circle', { cx: r1(ix), cy: r1(iy), r: r1(ir), fill: C.blue }, L);
  el('circle', { cx: r1(ix), cy: r1(iy), r: r1(ir * (0.46 - 0.1 * z)), fill: C.night }, L);
  if (sm > 0.005) el('circle', { cx: r1(ix), cy: r1(iy + ir * lerp(2.3, 0.5, sm)), r: r1(ir * lerp(1.0, 0.92, sm)), fill: C.night }, L);
  if (sm < 0.995) el('circle', { cx: r1(ix - ir * 0.42), cy: r1(iy - ir * 0.46), r: r1(ir * 0.32 * (1 - sm)), fill: C.cream }, L);
  const lid = P.lid || 0;
  if (lid > 0.005) { const RL = R1 * 1.7; el('circle', { cx: r1(cx), cy: r1(cy - R1 - RL + 2 * R1 * lid), r: r1(RL), fill: C.sunD }, L); }
  for (const sx of [-1, 1]) el('ellipse', { cx: r1(cx + sx * u(0.24)), cy: r1(cy + u(0.13) - u(0.025) * sm), rx: r1(u(0.045)), ry: r1(u(0.028)), fill: C.coral }, G);
  if (sm > 0.005) { const w = u(0.11) * sm, yb = cy + Rc + u(0.035); el('path', { d: `M${r1(cx - w)},${r1(yb - u(0.012))}Q${r1(cx)},${r1(yb + u(0.03) * sm)} ${r1(cx + w)},${r1(yb - u(0.012))}`, fill: 'none', stroke: C.sunD, 'stroke-width': r1(u(0.022)), 'stroke-linecap': 'round' }, G); }
  return G;
}

// ---------- the corner instrument (top right): tag, current level name, a track of stops ----------
// stops: [{name, glyph(G, x, y, k, lit)}]; cur(t) -> fractional index along the track
const INST = { x0: 650, x1: 1020, yTag: 66, yName: 108, yTrack: 200 };
function instrument(p, t, t0, tagStr, stops, cur, o = {}) {
  if (t < t0) return;
  const G = g(p), n = stops.length, pos = i => lerp(INST.x0 + 18, INST.x1 - 18, n > 1 ? i / (n - 1) : 0);
  if (o.plate && o.plate(t)) el('rect', { x: INST.x0 - 28, y: 26, width: INST.x1 - INST.x0 + 56, height: 216, rx: 22, fill: C.night }, G);
  const kin = eo(seg(t, t0, t0 + 0.5)), c = cur(t), ci = clamp(Math.round(c), 0, n - 1);
  wipeText(G, INST.x0, INST.yTag, tagStr, { ...TAG, 'data-noread': 1 }, eo(seg(t, t0, t0 + 0.3)), 30);
  // the name wipes in each time the level changes
  const tc = o.changeAt ? o.changeAt(ci) : t0;
  const nm = stops[ci].name;
  wipeText(G, INST.x0, INST.yName, nm, { 'font-size': 34, 'font-weight': 600, fill: C.cream, 'data-noread': 1 }, eo(seg(t, Math.max(t0, tc), Math.max(t0, tc) + 0.35)), 46);
  const y = INST.yTrack;
  el('rect', { x: INST.x0, y: y - 5, width: r1(Math.max(10, (INST.x1 - INST.x0) * kin)), height: 10, rx: 5, fill: C.n3 }, G);
  const px = lerp(pos(0), pos(n - 1), clamp(c / Math.max(1, n - 1)));
  if (kin > 0.6) el('rect', { x: INST.x0, y: y - 5, width: r1(Math.max(10, px - INST.x0)), height: 10, rx: 5, fill: C.sun }, G);
  stops.forEach((st, i) => {
    const x = pos(i), ta = t0 + 0.1 + i * 0.07, k = backE(seg(t, ta, ta + 0.22), 2) * (i === ci ? 1 : 0.8);
    if (k <= 0.01) return;
    const lit = i <= c + 0.01;
    if (i === ci) { const kr = backE(seg(t, tc, tc + 0.25), 2.2); el('circle', { cx: r1(x), cy: r1(y - 40), r: r1(24 * Math.max(0.01, kr)), fill: 'none', stroke: C.sun, 'stroke-width': 3 }, G); }
    st.glyph(G, x, y - 40, k, lit);
    el('rect', { x: r1(x - 1.5), y: y - 20, width: 3, height: 9, rx: 1.5, fill: i === ci ? C.sun : C.n3 }, G);
  });
}

// ---------- subtitles: one line, bottom left, a sun bar at the left, rising in over 0.16 s ----------
const SUB = { x: 64, y: 1260, size: 40, maxW: 960 };
function subtitles(p, t, o = {}) {
  const q = (window.CUES || []).find(c => t >= c.t0 && t < c.t1); if (!q) return;
  const k = eo(seg(t, q.t0, q.t0 + 0.16)), dy = 16 * (1 - k);
  const A = { 'font-size': SUB.size, 'font-weight': 600, fill: C.cream, 'data-noread': 1 };
  const w = measure(q.text, A);
  if (w > SUB.maxW) console.error('subtitle too wide: ' + q.text + ' (' + Math.round(w) + ' px)');
  const G = g(p, { 'clip-path': clipOf('rect', { x: 0, y: 1180, width: W, height: 170 }) });
  if (o.plate && o.plate(t)) el('rect', { x: SUB.x - 30, y: r1(1204 + dy), width: r1(w + 82), height: 86, rx: 20, fill: C.night }, G);
  el('rect', { x: SUB.x - 4, y: r1(1222 + dy), width: 6, height: 52, rx: 3, fill: C.sun }, G);
  text(G, SUB.x + 22, r1(SUB.y + dy), q.text, A);
}

// ---------- voice timing: lines.json + dur.json -> window.VO; cues from each line's "sub" chunks ----------
// Each chunk is timed by the voice's own word timestamps (vo/words.json from asr_check.py) when the word counts line up,
// otherwise by its share of the line's characters. A cue stays up until the next cue starts, or speech end + 0.6 s.
async function loadVoice(starts) {
  const get = async f => { try { const r = await fetch('vo/' + f); return r.ok ? r.json() : null; } catch { return null; } };
  const lines = await get('lines.json'), dur = (await get('dur.json')) || {}, words = (await get('words.json')) || {};
  const VO = [];
  for (const L of lines) {
    if (starts[L.id] == null) continue;
    VO.push({ id: L.id, t: starts[L.id], dur: dur[L.id] || 3, subs: L.sub || [L.text], text: L.text });
  }
  VO.sort((a, b) => a.t - b.t);
  const cues = [];
  VO.forEach((v, i) => {
    const next = VO[i + 1] ? VO[i + 1].t : 1e9, ws = words[v.id], end = Math.min(next, v.t + v.dur + 0.6);
    const counts = v.subs.map(s => s.split(/\s+/).filter(Boolean).length), total = counts.reduce((a, b) => a + b, 0);
    let starts_ = [];
    if (ws && ws.length === total) { let k = 0; for (const c of counts) { starts_.push(v.t + Math.max(0, ws[k][1])); k += c; } }
    else { const chars = v.subs.map(s => s.length), tot = chars.reduce((a, b) => a + b, 0); let acc = 0; for (const c of chars) { starts_.push(v.t + v.dur * acc / tot); acc += c; } }
    starts_[0] = v.t;
    v.subs.forEach((s, j) => cues.push({ t0: +starts_[j].toFixed(3), t1: +(j + 1 < v.subs.length ? starts_[j + 1] : end).toFixed(3), text: s, id: v.id }));
  });
  window.VO = VO; window.CUES = cues;
  const short = cues.filter(c => c.t1 - c.t0 < 1.5);
  if (short.length) console.warn('short cues: ' + short.map(c => `${c.text} (${(c.t1 - c.t0).toFixed(2)} s)`).join(' | '));
  return VO;
}
const voAt = id => (window.VO || []).find(v => v.id === id);

// ---------- the page contract ----------
// film = { dur, starts: {lineId: t}, draw(t), events() -> [{t, type, ...}] }
function runFilm(film) {
  window.render = function (t) {
    svg = document.getElementById('s'); svg.innerHTML = ''; uid = 0;
    defs = el('defs');
    film.draw(t);
  };
  Promise.all([document.fonts.load('600 40px Jost'), document.fonts.load('700 40px Jost'), document.fonts.load('500 40px Jost'), loadVoice(film.starts)]).then(() => {
    window.DUR = film.dur;
    window.render(0);
    const ev = film.events();
    for (const v of window.VO) ev.push({ t: v.t, type: 'vo', id: v.id, dur: v.dur });
    for (const c of window.CUES) ev.push({ t: c.t0, type: 'cue', t1: c.t1, text: c.text });
    window.EV = ev.sort((a, b) => a.t - b.t);
    // reading-time contract for readcheck.mjs: every label drawn at t, with its box (subtitles and the instrument are left out)
    window.TEXTS = t => { window.__TXT = []; window.render(t); const out = window.__TXT.filter(e => e.isConnected && e.textContent.trim()).map(e => { const r = e.getBoundingClientRect(); return { id: e.textContent, text: e.textContent, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }; }); window.__TXT = null; return out; };
    window.render(0); window.READY = true;
  });
}
