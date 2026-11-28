// Below the Waterline: Cummins's dual iceberg. Two tips above the water, one shared base below it, what carries over,
// what must still be learned, and what that means for a student who keeps up a first language.
// One world (the waterline is y = 0), one camera that dives down through the surface and pulls back to the whole iceberg.
const VO_AT = { x1: 0.8, x2: 5.8, x3: 11.4, x4: 20.8, x5: 28.8, x6: 32.3, x7: 38.8, x8: 44.4 };
const DUR = 51.8;
const v = id => VO_AT[id];
const DIVE = { t0: 10.9, t1: 13.0 };
const WIDE = { t0: 20.4, t1: 22.2 };
// the iceberg (world units): two tips above the water, one base below
const TIP = [{ peak: [-235, -330], x0: -430, x1: -45, name: 'SPANISH' }, { peak: [235, -300], x0: 45, x1: 430, name: 'ENGLISH' }];
const BASE_D = 980;

function camAt(t) {
  // surface: tips framed; dive: down through the surface to the base; wide: the whole iceberg
  const zS = 1.2 * (1 + 0.03 * eio(seg(t, 0.5, DIVE.t0))), cS = -150;
  if (t < DIVE.t0) return { z: zS, C: [0, cS] };
  const zB = 0.95, cB = 800, zW = 0.58, cW = 120;
  if (t < WIDE.t0) { const k = eio(seg(t, DIVE.t0, DIVE.t1)); return { z: zlog(t, DIVE.t0, DIVE.t1, zS, zB), C: [0, lerp(cS, cB, k)] }; }
  const k = eio(seg(t, WIDE.t0, WIDE.t1));
  return { z: zlog(t, WIDE.t0, WIDE.t1, zB, zW) * (1 + 0.02 * eio(seg(t, WIDE.t1, DUR))), C: [0, lerp(cB, cW, k)] };
}
const tipPts = (T, rise) => {
  const [px, py] = T.peak, h = -py * rise;
  return [[T.x0, 30], [T.x0 + 40, -h * 0.35], [px - 70, -h * 0.82], [px - 18, -h], [px + 30, -h * 0.9], [px + 95, -h * 0.55], [T.x1 - 30, -h * 0.25], [T.x1, 30]];
};
const basePts = () => [[-470, 10], [-520, 260], [-470, 560], [-330, 820], [-80, BASE_D], [180, 930], [400, 760], [520, 470], [500, 180], [470, 10]];
function sceneWorld(t, cam) {
  // sky
  el('rect', { width: W, height: H, fill: C.night });
  const sky = layerCam(cam, 0.3), sy = mapC(cam, [0, 0])[1];
  dotField(g(null, { transform: camTf(sky) }), 31, 120, (x, y) => mapC(sky, [x, y])[1] > sy, [C.mist, C.cream, C.sun], 600);
  // the sea: everything below the waterline
  if (sy < H) el('rect', { x: 0, y: r1(Math.max(0, sy)), width: W, height: r1(H - Math.max(0, sy)), fill: C.blueD });
  const Wd = g(null, { transform: camTf(cam) });
  // the shared base under the water, then the two tips rising out of it
  const kb = 1;
  shaded(Wd, 'path', { d: blobPath(basePts()) }, C.cream, C.creamD, 40, 34);
  TIP.forEach((T, i) => {
    const rise = spr(t, 0.3 + i * 0.25, 9, 6.5);
    if (rise > 0.01) shaded(Wd, 'path', { d: blobPath(tipPts(T, rise)) }, C.cream, C.creamD, 22, 18);
  });
  // the waterline: a band of flat wave pills across the surface (drawn over the ice, so the base reads as under water)
  const WV = g(Wd);
  el('rect', { x: -3000, y: 0, width: 6000, height: 4000, fill: C.blueD }, g(Wd, { 'clip-path': clipOf('rect', { x: -3000, y: 0, width: 6000, height: 4000 }) }));
  return Wd;
}
// the ice under the water: drawn after the sea plate, in a lighter step so it reads as submerged
function underIce(t, cam) {
  const Wd = g(null, { transform: camTf(cam) });
  const clip = g(Wd, { 'clip-path': clipOf('rect', { x: -3000, y: 2, width: 6000, height: 4000 }) });
  shaded(clip, 'path', { d: blobPath(basePts()) }, '#DCE6FF', '#BCCBF2', 40, 34);
  TIP.forEach((T, i) => { const rise = spr(t, 0.3 + i * 0.25, 9, 6.5); if (rise > 0.01) shaded(clip, 'path', { d: blobPath(tipPts(T, rise)) }, '#DCE6FF', '#BCCBF2', 22, 18); });
  // surface pills
  const R = rng(7);
  for (let i = 0; i < 22; i++) { const x = -1400 + i * 130 + 30 * Math.sin(t * 0.8 + i), w = 60 + R() * 70; el('rect', { x: r1(x), y: -6, width: r1(w), height: 12, rx: 6, fill: C.blue }, Wd); }
  return Wd;
}
// the fly-through: wave pills rushing up past the camera as it crosses the surface
function surfaceRush(t) {
  if (t < DIVE.t0 + 0.2 || t > DIVE.t0 + 1.4) return;
  const p = seg(t, DIVE.t0 + 0.2, DIVE.t0 + 1.4), R = rng(12), wl = mapC(camAt(t), [0, 0])[1], G = g(null, { 'clip-path': clipOf('rect', { x: 0, y: r1(Math.max(0, wl + 8)), width: W, height: H }) });
  for (let i = 0; i < 26; i++) {
    const x = R() * W, y0 = H + 200 + R() * 900, sp = 2600 + R() * 1200, w = 90 + R() * 260, y = y0 - sp * p;
    if (y < -60 || y > H + 60) continue;
    el('rect', { x: r1(x - w / 2), y: r1(y), width: r1(w), height: 22 + R() * 18, rx: 16, fill: R() < 0.5 ? C.blue : C.blueD }, G);
  }
}

// ---------------- labels in world positions, chips that travel ----------------
const at = (cam, p) => mapC(cam, p);
const BASECHIPS = [{ s: 'concepts', p: [-210, 300], a: 2.7 }, { s: 'literacy skills', p: [150, 430], a: 3.82 }, { s: 'learning strategies', p: [-40, 640], a: 4.9 }];
const CARRY = [{ s: 'read', a: 1.42 }, { s: 'summarize', a: 2.42 }, { s: 'fractions', a: 3.78 }];
const STAY = [{ s: 'vocabulary', a: 2.1 }, { s: 'grammar', a: 3.08 }, { s: 'writing system', a: 4.2 }];
function chipsAndTrails(t, cam) {
  // surface names on the tips
  TIP.forEach((T, i) => {
    const k = eo(seg(t, v('x2') + 0.2 + i * 0.2, v('x2') + 0.5 + i * 0.2)) * (1 - eio(seg(t, v('x8') + 3.3, v('x8') + 3.6)));
    const p = at(cam, [T.peak[0] + 6, T.peak[1] - 34]);
    wipeText(g(), p[0], p[1], T.name, { ...TAG, 'font-size': 28, fill: i ? C.coral : C.mint, 'text-anchor': 'middle' }, k, 36);
  });
  // the shared base, named as the narration names it
  BASECHIPS.forEach((c, i) => {
    const k = backE(seg(t, v('x3') + c.a, v('x3') + c.a + 0.3), 2) * (1 - eio(seg(t, v('x4') + 4.0, v('x4') + 4.3)));
    const p = at(cam, c.p); chip(g(), p[0], p[1], c.s, { k, size: 34, fill: C.sun, shade: C.sunD });
  });
  // what carries over: read, summarize, fractions start at the Spanish tip, sink into the base, rise into the English tip
  const t4 = v('x4');
  CARRY.forEach((c, i) => {
    const a = t4 + c.a, k = backE(seg(t, a, a + 0.3), 2); if (k <= 0.01) return;
    const start = [-235, -170], mid = [-40 + 60 * i, 380 + 90 * i], end = [520, -400 + 95 * i];
    const d1 = eio(seg(t, a + 0.45, a + 1.25)), d2 = eio(seg(t, a + 1.45, a + 2.35));
    const w = d2 > 0 ? [lerp(mid[0], end[0], d2), lerp(mid[1], end[1], d2)] : [lerp(start[0], mid[0], d1), lerp(start[1], mid[1], d1)];
    // the trail: sun dots behind the chip (the sight line becomes a trail), gone once the chip has landed
    const kt = 1 - eio(seg(t, a + 2.6, a + 3.0));
    if (d1 > 0 && kt > 0) dotsAB(g(), t, a + 0.45, a + 1.25, at(cam, start), at(cam, d2 > 0 ? mid : w), 0, { d0: 1, sp: 22, r: 3.6 * kt });
    if (d2 > 0 && kt > 0) dotsAB(g(), t, a + 1.45, a + 2.35, at(cam, mid), at(cam, w), 0, { d0: 1, sp: 22, r: 3.6 * kt });
    const p = at(cam, w), out = eio(seg(t, v('x5') + 2.6, v('x5') + 2.9));
    chip(g(), p[0], p[1], c.s, { k: k * (1 - out), size: 32, fill: C.cream, shade: C.creamD });
  });
  // still to learn: the English words, and what does not carry over, stay at the English tip
  const t5 = v('x5');
  { const k = backE(seg(t, t5 + 0.6, t5 + 0.9), 2) * (1 - eio(seg(t, v('x6') + 1.6, v('x6') + 1.9))); const p = at(cam, [240, -90]); chip(g(), p[0], p[1], 'English words', { k, size: 32, fill: C.coral, shade: C.coralD, ink: C.cream }); }
  const t6 = v('x6');
  STAY.forEach((c, i) => {
    const k = backE(seg(t, t6 + c.a, t6 + c.a + 0.3), 2) * (1 - eio(seg(t, v('x7') + 0.2, v('x7') + 0.5))); const p = at(cam, [520, -400 + 95 * i]);
    chip(g(), p[0], p[1], c.s, { k, size: 32, fill: C.coral, shade: C.coralD, ink: C.cream });
  });
  // keep reading in the first language: a steady stream from the Spanish tip down into the base and up into the English tip
  const t7 = v('x7');
  if (t > t7 + 1.0) {
    const path = [[-240, -120], [-200, 200], [0, 420], [200, 200], [240, -120]];
    const ph = (t - t7 - 1.0) * 0.35, G = g(), grow = eio(seg(t, t7 + 1.0, t7 + 2.2));
    for (let j = 0; j < 46; j++) {
      const u = ((j / 46 + ph) % 1); if (u > grow) continue;
      const s = u * (path.length - 1), i = Math.min(path.length - 2, Math.floor(s)), f = s - i;
      const q = [lerp(path[i][0], path[i + 1][0], f), lerp(path[i][1], path[i + 1][1], f)], p = at(cam, q);
      el('circle', { cx: r1(p[0]), cy: r1(p[1]), r: 4.4, fill: C.sun }, G);
    }
  }
}

// ---------------- the top zone ----------------
function block(t, t0, tOut, tag, line, o = {}) { if (t < t0 || t > tOut + 0.4) return; tagLabel(g(), t, t0, tOut, 64, 330, tag, line, { plate: true, ...o }); }
function topZone(t) {
  const A = { 'font-size': 104, 'font-weight': 700, fill: C.cream, 'letter-spacing': -1 };
  riseText(g(), 64, 300, 'Below the', A, t, 0.3, 5.3); riseText(g(), 64, 404, 'Waterline', A, t, 0.45, 5.4);
  block(t, v('x2') + 0.3, DIVE.t0 - 0.1, 'ON THE SURFACE', 'Different sounds, words, spelling');
  block(t, v('x3') + 1.6, v('x3') + 6.4, 'ONE SHARED BASE', 'Under both languages', { tagFill: C.sun });
  block(t, v('x3') + 6.6, WIDE.t0 + 0.6, 'CUMMINS CALLED IT', 'Common underlying proficiency', { tagFill: C.sun });
  block(t, v('x4') + 1.2, v('x5'), 'TRANSFER', 'Not learned again', { tagFill: C.sun });
  block(t, v('x5') + 0.2, v('x6'), 'STILL NEEDED', 'The English words for it', { tagFill: C.coral });
  block(t, v('x6') + 0.2, v('x7'), 'NOT EVERYTHING CARRIES OVER', 'These must still be learned', { tagFill: C.coral });
  block(t, v('x7') + 0.3, v('x8'), 'KEEP READING IN', 'The first language', { tagFill: C.mint });
  block(t, v('x8') + 0.1, v('x8') + 3.3, 'THE IDEAS AND STUDY SKILLS', 'Come with you', { tagFill: C.sun });
  riseText(g(), 64, 236, 'Below the', A, t, v('x8') + 3.6); riseText(g(), 64, 340, 'Waterline', A, t, v('x8') + 3.75);
}

// ---------------- the guide: dives with the camera, rides the stream at the end ----------------
function guidePose(t, cam) {
  const P = {};
  // screen-space track
  const x = kf(t, [[0, 900], [DIVE.t0, 900], [DIVE.t1, 880], [WIDE.t0, 880], [WIDE.t1, 930]]) + 5 * Math.sin(t * 1.5);
  const y = kf(t, [[0, 1500], [0.9, 1080], [DIVE.t0 - 0.3, 1060], [DIVE.t0 + 0.2, 1020], [DIVE.t1, 1060], [WIDE.t0, 1060], [WIDE.t1, 1090]]) + 7 * Math.sin(t * 2.1 + 0.4);
  P.look = [kf(t, [[0, -0.8], [6, -0.9], [DIVE.t0 - 0.4, -0.2], [DIVE.t0, 0], [DIVE.t1, -0.8], [v('x4') + 4, -0.8], [v('x4') + 6, -0.5], [v('x5'), -0.6], [v('x7'), -0.9]]),
            kf(t, [[0, -0.6], [6, -0.8], [DIVE.t0 - 0.4, 0.9], [DIVE.t0, 1], [DIVE.t1, -0.4], [v('x4') + 4, -0.2], [v('x4') + 6, -0.7], [v('x5'), -0.8], [v('x7'), -0.6]])];
  P.zoom = spr(t, DIVE.t0 - 0.5, 17, 6.5) * (1 - eio(seg(t, DIVE.t1, DIVE.t1 + 0.4))) + ebump(t, WIDE.t0 - 0.2, WIDE.t0 + 0.2, WIDE.t1 - 0.2, WIDE.t1 + 0.2) * 0.8 + spr(t, FIRE - 0.35, 17, 6.5) * (1 - eio(seg(t, FIRE + 0.9, FIRE + 1.3)));
  P.wide = ebump(t, v('x3') + 1.6, v('x3') + 1.8, v('x3') + 2.2, v('x3') + 2.6) + ebump(t, v('x4') + 6.0, v('x4') + 6.2, v('x4') + 6.8, v('x4') + 7.2);
  P.smile = ebump(t, 3.8, 4.0, 5.0, 5.2) + ebump(t, v('x4') + 7.2, v('x4') + 7.4, v('x5') + 1.0, v('x5') + 1.2) + eio(seg(t, v('x8') + 0.4, v('x8') + 0.6));
  P.lid = Math.max(blink(t, 2.6), blink(t, 8.4), blink(t, 17.6), blink(t, 26.0), blink(t, 34.6), blink(t, 42.0), blink(t, 50.4));
  P.sq = 0.1 * wob(t, 0.9, 16, 7) - 0.12 * ebump(t, DIVE.t0 - 0.3, DIVE.t0, DIVE.t0, DIVE.t0 + 0.3) + 0.08 * wob(t, DIVE.t1, 14, 6);
  const flap = 26 * wob(t, 0.5, 12, 3.5) + 30 * wob(t, DIVE.t0, 10, 3) - 14 * wob(t, FIRE, 14, 4);
  P.fl = flap + 4 * Math.sin(t * 2.4); P.fr = -flap + 4 * Math.sin(t * 2.4 + 1);
  P.bob = 8 * Math.sin(t * 2.1 + 0.4);
  P.rot = kf(t, [[0, -4], [DIVE.t0 - 0.3, -4], [DIVE.t0 + 0.2, 30], [DIVE.t1, -4]]);
  return { x, y, s: 190, P };
}
const FIRE = v('x7') + 0.4;
function bubbles(t, O) {   // underwater: a few bubbles rise from the guide, each on its own clock
  if (t < DIVE.t0 + 0.3) return;
  const G = g();
  for (let i = 0; i < 6; i++) {
    const per = 2.2 + 0.3 * i, ph = ((t + i * 0.73) % per) / per, x = O.x - 40 + 22 * i + 10 * Math.sin(t * 2 + i), y = O.y - 80 - 300 * ph;
    el('circle', { cx: r1(x), cy: r1(y), r: r1((4 + 3 * (i % 3)) * (1 - ph * 0.3)), fill: C.blue }, G);
  }
}

// ---------------- the corner instrument ----------------
const STOPS = [
  { name: 'the surface', glyph: (G, x, y, k, lit) => { el('path', { d: `M${r1(x - 12 * k)},${r1(y + 8 * k)}L${r1(x)},${r1(y - 12 * k)}L${r1(x + 12 * k)},${r1(y + 8 * k)}Z`, fill: lit ? C.cream : C.n3 }, G); } },
  { name: 'the shared base', glyph: (G, x, y, k, lit) => { el('rect', { x: r1(x - 14 * k), y: r1(y - 8 * k), width: r1(28 * k), height: r1(16 * k), rx: r1(7 * k), fill: lit ? C.sun : C.n3 }, G); } },
  { name: 'the whole iceberg', glyph: (G, x, y, k, lit) => { el('path', { d: `M${r1(x - 13 * k)},${r1(y)}L${r1(x - 6 * k)},${r1(y - 12 * k)}L${r1(x - 1 * k)},${r1(y)}L${r1(x + 6 * k)},${r1(y - 10 * k)}L${r1(x + 13 * k)},${r1(y)}Z`, fill: lit ? C.cream : C.n3 }, G); el('rect', { x: r1(x - 13 * k), y: r1(y + 2 * k), width: r1(26 * k), height: r1(10 * k), rx: r1(5 * k), fill: lit ? C.sun : C.n3 }, G); } },
];
const levelAt = t => eio(seg(t, DIVE.t0, DIVE.t1)) + eio(seg(t, WIDE.t0, WIDE.t1));
const changeAt = i => [0.6, DIVE.t1 - 0.3, WIDE.t1 - 0.3][i];

function draw(t) {
  const cam = camAt(t);
  sceneWorld(t, cam);
  underIce(t, cam);
  chipsAndTrails(t, cam);
  // the guide's sight line at the end: from its lens to the Spanish tip, where the stream starts
  const O = guidePose(t, cam);
  if (t >= FIRE && t < v('x8')) {
    const A = guideLens(O.x, O.y, O.s, O.P), B = at(cam, [-240, -120]);
    dotsAB(g(), t, FIRE, FIRE + 0.7, A, B, 40, { d0: 0.34 * O.s, r: 4.2 * (1 - eio(seg(t, v('x8') - 0.4, v('x8')))) });
  }
  surfaceRush(t);
  topZone(t);
  bubbles(t, O);
  guide(g(), O.x, O.y, O.s, O.P);
  instrument(g(), t, 0.6, 'DEPTH', STOPS, levelAt, { changeAt, plate: tt => tt > DIVE.t0 });
  subtitles(g(), t, { plate: () => true });
}

function events() {
  const ev = [];
  ev.push({ t: 0.3, type: 'splash', pan: -0.4 }); ev.push({ t: 0.55, type: 'splash', pan: 0.4 });
  ev.push({ t: 0.3, type: 'word', pan: -0.5 }); ev.push({ t: 0.45, type: 'word', pan: -0.4 }); ev.push({ t: 0.9, type: 'land', pan: 0.6 });
  ev.push({ t: v('x2') + 0.2, type: 'wipe', d: 0.3, pan: -0.4 }); ev.push({ t: v('x2') + 0.4, type: 'wipe', d: 0.3, pan: 0.4 });
  ev.push({ t: DIVE.t0 - 0.5, type: 'zoom', pan: 0.6 });
  ev.push({ t: DIVE.t0, type: 'dive', d: DIVE.t1 - DIVE.t0 }); ev.push({ t: DIVE.t0 + 0.25, type: 'splash', pan: 0.3 });
  ev.push({ t: DIVE.t0 + 0.5, type: 'bubble', n: 6, pan: 0.5 }); ev.push({ t: DIVE.t0 + 0.4, type: 'hum', d: DUR - DIVE.t0 - 1 });
  ev.push({ t: DIVE.t1, type: 'arrive', pan: 0 });
  BASECHIPS.forEach(c => ev.push({ t: v('x3') + c.a, type: 'pop', pan: c.p[0] / 600 }));
  ev.push({ t: WIDE.t0, type: 'pull', d: WIDE.t1 - WIDE.t0 });
  CARRY.forEach((c, i) => { ev.push({ t: v('x4') + c.a, type: 'pop', pan: -0.4 }); ev.push({ t: v('x4') + 4.4 + i * 0.15, type: 'stream', d: 1.2, pan: -0.3 }); ev.push({ t: v('x4') + 6.0 + i * 0.15, type: 'stream', d: 1.2, pan: 0.3 }); });
  ev.push({ t: v('x4') + 7.3, type: 'flag', i: 1, pan: 0.4 });
  ev.push({ t: v('x5') + 0.6, type: 'pop', pan: 0.4 });
  STAY.forEach(c => ev.push({ t: v('x6') + c.a, type: 'pop', pan: 0.45 }));
  ev.push({ t: FIRE - 0.35, type: 'zoom', pan: 0.6 }); ev.push({ t: FIRE, type: 'fire', pan: 0.6 });
  for (let i = 0; i < 14; i++) ev.push({ t: FIRE + 0.7 * Math.pow(i / 14, 0.9), type: 'dot', i, n: 14, pan: 0.6 - 0.08 * i });
  ev.push({ t: v('x7') + 1.0, type: 'stream', d: 4.0, pan: 0 });
  [v('x2') + 0.3, v('x3') + 1.6, v('x3') + 6.6, v('x4') + 1.2, v('x5') + 0.2, v('x6') + 0.2, v('x7') + 0.3, v('x8') + 0.1].forEach(a => ev.push({ t: a, type: 'wipe', d: 0.4, pan: -0.5 }));
  ev.push({ t: v('x8') + 3.6, type: 'word', pan: -0.5 }); ev.push({ t: v('x8') + 3.75, type: 'word', pan: -0.4 });
  [2.6, 8.4, 17.6, 26.0, 34.6, 42.0, 50.4].forEach(b => ev.push({ t: b, type: 'blink', pan: 0.6 }));
  for (let i = 0; i < 8; i++) ev.push({ t: 14 + i * 4.3, type: 'bubble', n: 2, pan: 0.6 });
  return ev;
}

runFilm({ dur: DUR, starts: VO_AT, draw, events });
