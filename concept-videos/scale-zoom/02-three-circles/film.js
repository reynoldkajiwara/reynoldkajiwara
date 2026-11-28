// Three Circles: Kachru's map of English, zooming OUT from the Inner Circle through the Outer to the Expanding Circle,
// then the argument (norms, world Englishes) and the model's limits. One world, one camera; the circles are drawn to one scale.
const VO_AT = { w1: 0.8, w2: 8.2, w3: 15.2, w4: 24.2, w5: 31.6, w6: 42.0, w7: 48.7 };
const DUR = 58.6;
const v = id => VO_AT[id];
const R_IN = 170, R_OUT = 420, R_EXP = 1000;          // world units
const CY = 800;                                        // the circles' centre on screen
const PULL = [{ t0: 15.2, t1: 16.9, z0: 2.0, z1: 0.85 }, { t0: 24.2, t1: 25.9, z0: 0.85, z1: 0.38 }];
const ENDPULL = { t0: 55.1, t1: 56.6, z1: 0.33 };

function camAt(t) {
  let z = 2.0 * (1 + 0.04 * eio(seg(t, 1, 15.2)));
  if (t >= PULL[0].t0) z = zlog(t, PULL[0].t0, PULL[0].t1, 2.0 * 1.04, PULL[0].z1) * (1 + 0.03 * eio(seg(t, PULL[0].t1, PULL[1].t0)));
  if (t >= PULL[1].t0) z = zlog(t, PULL[1].t0, PULL[1].t1, PULL[0].z1 * 1.03, PULL[1].z1);
  if (t >= ENDPULL.t0) z = zlog(t, ENDPULL.t0, ENDPULL.t1, PULL[1].z1, ENDPULL.z1);
  return { z, C: [0, -(CY - S0[1]) / z] };
}
// each band draws on as the camera pulls back to it: its outer edge grows from the inner edge to its true radius
const bandK = (t, i) => i === 0 ? spr(t, 0.2, 9, 6) : spr(t, PULL[i - 1].t0 + 0.35, 7, 5.5);

function circles(t, cam) {
  const W_ = g(null, { transform: camTf(cam) });
  const kE = bandK(t, 2), kO = bandK(t, 1), kI = bandK(t, 0);
  if (kE > 0.001) { const r = lerp(R_OUT, R_EXP, kE); halo(W_, 0, 0, r + 26 / cam.z, r + 56 / cam.z); shaded(W_, 'circle', { cx: 0, cy: 0, r: r1(r) }, C.coral, C.coralD, r * 0.04, r * 0.035); }
  if (kO > 0.001) { const r = lerp(R_IN, R_OUT, kO); if (kE <= 0.001) halo(W_, 0, 0, r + 26 / cam.z, r + 56 / cam.z); shaded(W_, 'circle', { cx: 0, cy: 0, r: r1(r) }, C.mint, C.mintD, r * 0.045, r * 0.04); }
  if (kI > 0.001) { const r = Math.max(6, R_IN * kI); if (kO <= 0.001) halo(W_, 0, 0, r + 26 / cam.z, r + 56 / cam.z); shaded(W_, 'circle', { cx: 0, cy: 0, r: r1(r) }, C.blue, C.blueD, r * 0.07, r * 0.06); }
  // the opening dot: a sun point that grows into the Inner Circle
  if (t < 0.6) el('circle', { cx: 0, cy: 0, r: r1((10 + 30 * backE(seg(t, 0, 0.3), 2)) / cam.z), fill: C.sun }, W_);
}
// names on the circles (screen space, from the same camera)
function circleTags(t, cam) {
  const c = mapC(cam, [0, 0]), A = { ...TAG, fill: C.cream, 'text-anchor': 'middle', 'data-noread': 1 };
  const nm = (str, y, k) => { if (k > 0) wipeText(g(), c[0], r1(y), str, A, k, 30); };
  nm('INNER', c[1] + 9, eo(seg(t, 1.4, 1.8)));
  const yo = c[1] - (R_IN + R_OUT) / 2 * cam.z + 9, ye = c[1] - (R_OUT + R_EXP * 0.82) / 2 * cam.z + 9;
  nm('OUTER', yo, eo(seg(t, PULL[0].t1 - 0.2, PULL[0].t1 + 0.2)));
  nm('EXPANDING', ye, eo(seg(t, PULL[1].t1 - 0.2, PULL[1].t1 + 0.2)));
}

// ---------------- the top zone: one label block at a time ----------------
function block(t, t0, tOut, tag, line, line2, o = {}) {
  if (t < t0 || t > tOut + 0.4) return;
  tagLabel(g(), t, t0, tOut, 64, 330, tag, line, o);
  if (line2) { const ko = 1 - eio(seg(t, tOut, tOut + 0.3)); wipeText(g(), 64, 388, line2, { ...LABEL, 'font-size': 36, fill: o.fill2 || C.mist }, eo(seg(t, t0 + 0.2, t0 + 0.5)) * ko, 50); }
}
function topZone(t) {
  // title
  const A = { 'font-size': 112, 'font-weight': 700, fill: C.cream, 'letter-spacing': -1 };
  riseText(g(), 64, 400, 'Three Circles', A, t, 0.4, 5.6);
  // the three circles, each with its countries as the narration names them
  block(t, v('w2') + 0.3, v('w3') + 0.8, 'INNER CIRCLE', 'English as the main first language', null);
  countries(t, v('w2'), [4.28, 5.52, 6.0], ['United States', 'Britain', 'Australia'], v('w3') + 0.8);
  block(t, v('w3') + 1.2, v('w4') + 0.9, 'OUTER CIRCLE', 'Official, everyday roles', null, { tagFill: C.mint });
  countries(t, v('w3'), [6.16, 7.52, 7.88], ['India', 'Nigeria', 'Singapore'], v('w4') + 0.9);
  block(t, v('w4') + 1.3, v('w5') + 0.6, 'EXPANDING CIRCLE', 'Mainly a foreign language', null, { tagFill: C.coral });
  countries(t, v('w4'), [4.84, 5.72, 6.42], ['China', 'Japan', 'Brazil'], v('w5') + 0.6);
  // the argument: Kachru's three labels, then the plural
  legend(t, v('w5') + 1.1, v('w5') + 7.6);
  if (t > v('w5') + 7.8 && t < v('w6') + 0.6) {
    wipeText(g(), 64, 262, 'HENCE THE PLURAL', { ...TAG, fill: C.sun }, eo(seg(t, v('w5') + 7.8, v('w5') + 8.1)) * (1 - eio(seg(t, v('w6'), v('w6') + 0.3))), 30);
    const B = { 'font-size': 104, 'font-weight': 700, fill: C.cream, 'letter-spacing': -1 };
    const tg = riseText(g(), 64, 380, 'world Englishes', B, t, v('w5') + 8.0, v('w6'));
    if (tg) { const es = eo(seg(t, v('w5') + 9.1, v('w5') + 9.3)); tg.innerHTML = `world English<tspan fill="${es > 0.5 ? C.sun : C.cream}">es</tspan>`; }
  }
  // the limits
  block(t, v('w6') + 0.6, v('w7') - 0.2, 'THE LIMITS', 'Sorted by nation and history', null, { tagFill: C.mist });
  block(t, v('w7') + 0.2, v('w7') + 3.35, 'CANNOT PLACE', 'A Dutch engineer', 'who uses English all day', { tagFill: C.coral });
  block(t, v('w7') + 3.6, ENDPULL.t0 + 0.9, 'AND STILL', 'The Inner Circle in the middle', null, { tagFill: C.sun });
  riseText(g(), 64, 400, 'Three Circles', A, t, ENDPULL.t0 + 1.25);
}
function countries(t, t0, at, names, tOut) {
  if (t < t0 || t > tOut + 0.4) return;
  const ko = 1 - eio(seg(t, tOut, tOut + 0.3)), A = { ...LABEL, 'font-size': 36, fill: C.mist };
  let x = 64;
  names.forEach((n, i) => {
    const str = n + (i < names.length - 1 ? ',' : '');
    wipeText(g(), x, 388, str, A, eo(seg(t, t0 + at[i] - 0.1, t0 + at[i] + 0.2)) * ko, 50);
    x += measure(str, A) + 14;
  });
}
function legend(t, t0, tOut) {
  if (t < t0 || t > tOut + 0.4) return;
  const ko = 1 - eio(seg(t, tOut, tOut + 0.3));
  wipeText(g(), 64, 236, 'KACHRU’S LABELS', { ...TAG, fill: C.sun }, eo(seg(t, t0, t0 + 0.3)) * ko, 30);
  [['Inner', 'norm-providing', C.blue], ['Outer', 'norm-developing', C.mint], ['Expanding', 'norm-dependent', C.coral]].forEach(([a, b, col], i) => {
    const y = 290 + i * 50, k = eo(seg(t, t0 + 0.3 + i * 0.5, t0 + 0.6 + i * 0.5)) * ko;
    if (k > 0) el('circle', { cx: 78, cy: y - 12, r: r1(11 * backE(seg(t, t0 + 0.3 + i * 0.5, t0 + 0.55 + i * 0.5), 2) * ko), fill: col });
    wipeText(g(), 102, y, `${a}: <tspan fill="${C.cream}">${b}</tspan>`, { 'font-size': 36, 'font-weight': 600, fill: C.mist }, k, 50);
  });
}

// ---------------- the Dutch engineer: a figure the map cannot place ----------------
const ENG = { t0: v('w6') + 4.4 };
function engineer(t, cam) {
  if (t < ENG.t0) return;
  const k = backE(seg(t, ENG.t0, ENG.t0 + 0.35), 2), c = mapC(cam, [0, 0]);
  // it hops between the expanding band and the outer band: it belongs to neither ring
  const hop = seg(t, v('w7') + 0.9, v('w7') + 3.4), ph = Math.floor(hop * 3), f = hop * 3 - ph;
  const rA = (R_OUT + R_EXP * 0.82) / 2, rB = (R_IN + R_OUT) / 2, ang = -0.42;
  const rr = hop <= 0 ? rA : lerp(ph % 2 === 0 ? rA : rB, ph % 2 === 0 ? rB : rA, eio(f));
  const lift = hop > 0 && hop < 1 ? 60 * Math.sin(Math.PI * f) : 0;
  const x = c[0] + Math.cos(ang) * rr * cam.z, y = c[1] + Math.sin(ang) * rr * cam.z - lift;
  const G = g(null, { transform: `translate(${r1(x)},${r1(y)}) scale(${k.toFixed(3)})` });
  // a person: body, head, hard hat, a laptop under one arm
  el('ellipse', { cx: 0, cy: 70, rx: 34, ry: 8, fill: C.coralD }, G);
  shaded(G, 'rect', { x: -26, y: -6, width: 52, height: 74, rx: 22 }, C.blue, C.blueD, 6, 6);
  shaded(G, 'circle', { cx: 0, cy: -30, r: 22 }, C.cream, C.creamD, 4, 4);
  el('path', { d: 'M-24,-36 Q0,-66 24,-36 Z', fill: C.sun }, G);
  el('rect', { x: -28, y: -38, width: 56, height: 7, rx: 3.5, fill: C.sunD }, G);
  el('rect', { x: 14, y: 14, width: 30, height: 22, rx: 4, fill: C.creamD }, G);
  // a question mark: no circle fits
  const kq = backE(seg(t, v('w7') + 0.8, v('w7') + 1.1), 2);
  if (kq > 0.01) { const Q = g(G, { transform: `translate(42,-74) scale(${kq.toFixed(3)})` }); el('circle', { cx: 0, cy: 0, r: 24, fill: C.sun }, Q); text(Q, 0, 12, '?', { 'font-size': 36, 'font-weight': 700, fill: C.night, 'text-anchor': 'middle', 'data-noread': 1 }); }
  return [x, y];
}

// ---------------- the guide ----------------
function guidePose(t) {
  const P = {};
  const x = kf(t, [[0, 140], [57, 140]]) + 4 * Math.sin(t * 1.6), y = kf(t, [[0, 1500], [0.9, 1110], [57, 1110]]) + 7 * Math.sin(t * 2.2 + 0.4);
  P.look = [kf(t, [[0, 0.6], [8, 0.8], [15, 0.8], [16.5, 0.3], [24, 0.3], [26, 0.9], [31, 0.7], [41.5, -0.3], [46, 0.9], [52, 0.9], [53, 0.8]]),
            kf(t, [[0, -0.8], [8, -0.6], [15, -0.6], [16.5, -0.9], [24, -0.9], [26, -0.5], [31, -0.9], [41.5, -0.9], [46, -0.6], [52, -0.6], [53, -0.8]])];
  // the pull-backs: the barrel steps out (zooming out with the camera)
  P.zoom = ebump(t, PULL[0].t0 - 0.2, PULL[0].t0 + 0.2, PULL[0].t1 - 0.2, PULL[0].t1 + 0.2) * 0.9 + ebump(t, PULL[1].t0 - 0.2, PULL[1].t0 + 0.2, PULL[1].t1 - 0.2, PULL[1].t1 + 0.2) * 0.9
         + spr(t, FIRE.ring - 0.6, 17, 6.5) * (1 - eio(seg(t, FIRE.ring + 0.6, FIRE.ring + 1.0))) + spr(t, FIRE.inner - 0.6, 17, 6.5) * (1 - eio(seg(t, FIRE.inner + 0.6, FIRE.inner + 1.0)));
  P.wide = ebump(t, ENG.t0, ENG.t0 + 0.1, ENG.t0 + 0.3, ENG.t0 + 0.6) + ebump(t, v('w5') + 8.0, v('w5') + 8.2, v('w5') + 8.6, v('w5') + 9.0);
  P.smile = ebump(t, 13.5, 13.7, 14.6, 14.8) + ebump(t, 40.6, 40.8, 41.6, 41.8) + eio(seg(t, 55.6, 55.8));
  P.lid = Math.max(blink(t, 4.1), blink(t, 11.0), blink(t, 20.2), blink(t, 28.0), blink(t, 36.0), blink(t, 45.1), blink(t, 56.6));
  let sq = 0.1 * wob(t, 0.9, 16, 7); sq += 0.08 * wob(t, ENG.t0, 18, 6);
  P.sq = sq;
  const flap = 26 * wob(t, 0.5, 12, 3.5) - 20 * wob(t, PULL[0].t0, 10, 3) - 20 * wob(t, PULL[1].t0, 10, 3) + 18 * wob(t, ENG.t0, 14, 4);
  P.fl = flap + 4 * Math.sin(t * 2.4); P.fr = -flap + 4 * Math.sin(t * 2.4 + 1);
  P.bob = 8 * Math.sin(t * 2.2 + 0.4); P.rot = 6;
  return { x, y, s: 190, P };
}
// the guide's sight lines: one at the Outer Circle (Kachru's point), one at the Inner Circle (still in the middle)
const FIRE = { ring: v('w5') + 0.9, inner: v('w7') + 4.0 };
function sights(t, cam) {
  const O = guidePose(t), A = guideLens(O.x, O.y, O.s, O.P), c = mapC(cam, [0, 0]);
  const rb = (R_IN + R_OUT) / 2, tgt = [c[0] + Math.cos(-2.2) * rb * cam.z, c[1] + Math.sin(-2.2) * rb * cam.z];
  if (t >= FIRE.ring && t < v('w5') + 7.6) {
    dotsAB(g(), t, FIRE.ring, FIRE.ring + 0.6, A, tgt, 40, { d0: 0.34 * O.s, r: 4.2 * (1 - eio(seg(t, v('w5') + 7.2, v('w5') + 7.6))) });
    if (t >= FIRE.ring + 0.62) { const rr = 28 + 60 * (1 - spr(t, FIRE.ring + 0.62, 15, 8.5)); el('circle', { cx: r1(tgt[0]), cy: r1(tgt[1]), r: r1(rr), fill: 'none', stroke: C.sun, 'stroke-width': 5 }); el('circle', { cx: r1(tgt[0]), cy: r1(tgt[1]), r: r1(rr + 15), fill: 'none', stroke: C.sun, 'stroke-width': 3, 'stroke-dasharray': '3 10', 'stroke-dashoffset': r1(-(t - FIRE.ring) * 9), 'stroke-linecap': 'round' }); }
  }
  if (t >= FIRE.inner && t < ENDPULL.t0 + 0.3) {
    dotsAB(g(), t, FIRE.inner, FIRE.inner + 0.6, A, c, R_IN * cam.z + 30, { d0: 0.34 * O.s, r: 4.2 * (1 - eio(seg(t, ENDPULL.t0, ENDPULL.t0 + 0.3))) });
    if (t >= FIRE.inner + 0.62) { const rr = R_IN * cam.z + 14 + 50 * (1 - spr(t, FIRE.inner + 0.62, 15, 8.5)); el('circle', { cx: r1(c[0]), cy: r1(c[1]), r: r1(rr), fill: 'none', stroke: C.sun, 'stroke-width': 5 }); el('circle', { cx: r1(c[0]), cy: r1(c[1]), r: r1(rr + 15), fill: 'none', stroke: C.sun, 'stroke-width': 3, 'stroke-dasharray': '3 10', 'stroke-dashoffset': r1(-(t - FIRE.inner) * 9), 'stroke-linecap': 'round' }); }
  }
}

// ---------------- the corner instrument ----------------
const disc = (cols) => (G, x, y, k, lit) => { cols.forEach(([r, c], i) => el('circle', { cx: r1(x), cy: r1(y), r: r1(r * k), fill: lit ? c : (i % 2 ? C.night : C.n3) }, G)); };
const STOPS = [
  { name: 'Inner Circle', glyph: disc([[8, C.blue]]) },
  { name: 'Outer Circle', glyph: disc([[13, C.mint], [6, C.blue]]) },
  { name: 'Expanding Circle', glyph: disc([[17, C.coral], [11, C.mint], [5, C.blue]]) },
  { name: 'the model', glyph: (G, x, y, k, lit) => { el('circle', { cx: r1(x - 2 * k), cy: r1(y - 2 * k), r: r1(10 * k), fill: 'none', stroke: lit ? C.sun : C.n3, 'stroke-width': r1(4 * k) }, G); capsule(G, x + 5 * k, y + 5 * k, x + 13 * k, y + 13 * k, 5 * k, lit ? C.sun : C.n3); } },
];
const levelAt = t => eio(seg(t, PULL[0].t0, PULL[0].t1)) + eio(seg(t, PULL[1].t0, PULL[1].t1)) + eio(seg(t, v('w6') - 0.2, v('w6') + 0.4));
const changeAt = i => [0.8, PULL[0].t1 - 0.3, PULL[1].t1 - 0.3, v('w6') + 0.1][i];

function draw(t) {
  el('rect', { width: W, height: H, fill: C.night });
  const cam = camAt(t);
  const Sf = layerCam(cam, 0.25);
  dotField(g(null, { transform: camTf(Sf) }), 21, 160, () => false, [C.mist, C.cream, C.sun], 900);
  circles(t, cam);
  circleTags(t, cam);
  sights(t, cam);
  engineer(t, cam);
  topZone(t);
  const O = guidePose(t);
  guide(g(), O.x, O.y, O.s, O.P);
  instrument(g(), t, 0.6, 'ZOOMED OUT TO', STOPS, levelAt, { changeAt, plate: () => true });
  subtitles(g(), t, { plate: () => true });
}

function events() {
  const ev = [];
  ev.push({ t: 0.0, type: 'pop', pan: 0 }); ev.push({ t: 0.25, type: 'grow', d: 0.8, pan: 0 });
  ev.push({ t: 0.4, type: 'word', pan: -0.5 }); ev.push({ t: 0.9, type: 'land', pan: -0.7 });
  PULL.forEach(p => { ev.push({ t: p.t0, type: 'pull', d: p.t1 - p.t0 }); ev.push({ t: p.t0 + 0.4, type: 'grow', d: 1.0, pan: 0 }); ev.push({ t: p.t0 - 0.2, type: 'servo', d: 0.3, pitch: 0.8, pan: -0.7 }); });
  ev.push({ t: ENDPULL.t0, type: 'pull', d: ENDPULL.t1 - ENDPULL.t0 });
  [[v('w2'), [4.28, 5.52, 6.0]], [v('w3'), [6.16, 7.52, 7.88]], [v('w4'), [4.84, 5.72, 6.42]]].forEach(([t0, at]) => at.forEach((a, i) => ev.push({ t: t0 + a - 0.1, type: 'wipe', d: 0.3, pan: -0.6 + 0.2 * i })));
  [v('w2') + 0.3, v('w3') + 1.2, v('w4') + 1.3, v('w6') + 0.6, v('w7') + 0.2, v('w7') + 3.6].forEach(a => ev.push({ t: a, type: 'wipe', d: 0.4, pan: -0.5 }));
  for (let i = 0; i < 3; i++) ev.push({ t: v('w5') + 1.4 + i * 0.5, type: 'pop', pan: -0.6 });
  ev.push({ t: v('w5') + 8.0, type: 'word', pan: -0.5 }); ev.push({ t: v('w5') + 9.1, type: 'flag', i: 2, pan: -0.2 });
  ev.push({ t: ENG.t0, type: 'pop', pan: 0.6 }); ev.push({ t: v('w7') + 0.8, type: 'pop', pan: 0.7 });
  for (let i = 0; i < 3; i++) ev.push({ t: v('w7') + 0.9 + i * 0.833, type: 'land', pan: 0.5 });
  for (const f of [FIRE.ring, FIRE.inner]) { ev.push({ t: f - 0.35, type: 'zoom', pan: -0.7 }); ev.push({ t: f, type: 'fire', pan: -0.7 }); for (let i = 0; i < 12; i++) ev.push({ t: f + 0.6 * Math.pow(i / 12, 0.9), type: 'dot', i, n: 12, pan: -0.7 + 0.06 * i }); ev.push({ t: f + 0.62, type: 'lock', pan: 0 }); }
  [0.9].forEach(l => ev.push({ t: l, type: 'flap', pan: -0.7 }));
  [4.1, 11.0, 20.2, 28.0, 36.0, 45.1, 56.6].forEach(b => ev.push({ t: b, type: 'blink', pan: -0.7 }));
  ev.push({ t: ENDPULL.t0 + 1.25, type: 'word', pan: -0.5 });
  return ev;
}

runFilm({ dur: DUR, starts: VO_AT, draw, events });
