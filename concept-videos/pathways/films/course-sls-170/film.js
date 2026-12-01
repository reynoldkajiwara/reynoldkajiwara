// SLS 170, Language by the Numbers (vertical course film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a covered market hall through one day, where everything is counted, weighed and measured. At dawn a stall keeper
// and a student count the market's talk into jars; the jars become bars on a pegboard, beside a balance and a magnifier; two
// bead racks (two classes) share one average and look nothing alike; a chance drum drops balls into a bell-shaped heap, and one
// lands far out in the tail; a tape measure shows how small a gap is; an idea (a glowing cloud with a heart) is poured through
// a funnel into a questionnaire and a score dial; and at a reading table under the hall clock an article is checked: who took
// part (one bench of look-alike figures) and a claim balloon far bigger than its result.
// Numbers, data and writing are drawn as dots, bars, curves and marks, never words or digits. No real people or logos.
// Scene changes, in this order: flipping tiles, a vertical slide, a crumple, an iris from the surprising ball, a page turn,
// a clock wipe. The title is shown in silence first; the end title is an opaque panel whose note reads from its first frame.
import { clamp, lerp, seg, eio, eo, h1, states, onTwos } from './kit/util.js';
import { handheld, layer, makeCanvas, iris, pageTurn } from './kit/camera.js';
import { buildChunks, drawCaptionsClean } from './kit/captions.js';
import * as P from './kit/paper.js';

const W = innerWidth, H = innerHeight, FY = 1540;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const M = cv.getContext('2d');
await document.fonts.load('800 80px Fraunces'); await document.fonts.load('600 40px Fraunces');
const DURS = await (await fetch('vo/dur.json')).json(), WORDS = await (await fetch('vo/words.json')).json(), LINES = await (await fetch('vo/lines.json')).json();
const POSTER = new URLSearchParams(location.search).has('poster');
P.init(W, H, FY);
const { cut, blob, band, SPR } = P;
const g = () => P.g;

const GAP = { n1: 1.3, n2: .25, n3: .25, n4: .25, n5: .25, n6: .25 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 'n6';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'stall', b: 'chart', kind: 'tiles', t0: VO.n2 - .55, d: .85 },
  { a: 'chart', b: 'racks', kind: 'slide', t0: VO.n3 - .5, d: .75 },
  { a: 'racks', b: 'chance', kind: 'crumple', t0: VO.n4 - .5, d: .8 },
  { a: 'chance', b: 'tape', kind: 'iris', t0: wt('n4', 17) - .45, d: .7 },
  { a: 'tape', b: 'funnel', kind: 'page', t0: VO.n5 - .5, d: .8 },
  { a: 'funnel', b: 'reading', kind: 'clock', t0: VO.n6 - .5, d: .8 },
];
const SCENE_AT = t => { let s = 'stall'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { iron: '#4A5A6A', ironD: '#33404C', glassL: '#E6EEF0', tile: '#E9DCC6', tileD: '#D2C2A6', floor: '#B7A58C', floorD: '#93836C',
  wood: '#A87148', woodD: '#6E4428', cream: '#F6EEDD', white: '#FFFBF1', ink: '#2B2238', night: '#2F3A52',
  terra: '#C8664A', terraD: '#9A4A34', teal: '#2C8B83', tealD: '#1E6660', plum: '#7E4E8C', blue: '#4E6FA8', blueD: '#34507F', sun: '#F2B53A', sunD: '#C98A1E',
  leaf: '#6E9A5A', leafD: '#4E7A44', rose: '#E58A7A', sky: '#F6D9B2', awning1: '#C8664A', awning2: '#F6EEDD' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  n1: [[3, 4, 2, 3, 3, 2], { 7: ACC.B, 8: ACC.B, 10: ACC.T, 12: ACC.P, 16: ACC.P }],
  n2: [[2, 4, 2, 4], { 2: ACC.T, 4: ACC.T, 7: ACC.B, 9: ACC.P }],
  n3: [[3, 3, 3, 4, 3, 3], { 5: ACC.T, 8: ACC.P, 14: ACC.B, 17: ACC.R, 18: ACC.R }],
  n4: [[4, 4, 3, 5, 5], { 1: ACC.B, 5: ACC.P, 11: ACC.T, 18: ACC.R }],
  n5: [[5, 4, 5, 3, 4], { 4: ACC.P, 13: ACC.T, 17: ACC.B, 20: ACC.B }],
  n6: [[3, 5, 4, 3, 3], { 4: ACC.T, 7: ACC.T, 11: ACC.R, 13: ACC.R, 16: ACC.B }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F', '#D8A47A'];
const HAIR = ['#2A1A14', '#5A3A22', '#1C1310', '#3B3040', '#7A4A2A', '#B8B2BE', '#2A1A14', '#4A3024'];
function extra(x, y, s, i, top, t = 0, look = 0) {
  const bob = Math.sin(Math.floor(t * 12) / 12 * 2.4 + i) * 3;
  g().save(); g().translate(x, y + bob); g().scale(s, s);
  blob(0, -150, 94, 150, top, 90 + i, 1); cut(-30, -318, 60, 40, 14, SKIN[i % 8], 92 + i, .4, 0, 0);
  blob(0, -380, 62, 70, SKIN[i % 8], 93 + i, 1); blob(look * 6, -426, 66, 34, HAIR[i % 8], 94 + i, .5, 0);
  g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 10, -382, 6.5, 0, 6.3); g().arc(20 + look * 10, -382, 6.5, 0, 6.3); g().fill();
  g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 8, -358, 12, .3, Math.PI - .3); g().stroke();
  g().restore();
}
function marks(x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().fillStyle = col; for (let r = 0; r < rows; r++) { const ww = w * (r % 2 ? .75 : 1); for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, y + r * gap - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); } g().restore();
}
function bubble(x, y, s, k = 0, tail = -1) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s);
  const tp = new Path2D(); tp.moveTo(-20 * tail, 40); tp.lineTo(-70 * tail, 100); tp.lineTo(30 * tail, 46); tp.closePath(); P.cutPath(tp, C.white, .5, 0);
  blob(0, 0, 120, 70, C.white, k, .6, .2); g().fillStyle = 'rgba(43,34,56,.55)'; for (let i = 0; i < 6; i++) { g().beginPath(); g().arc(-60 + i * 24, -10 + (i % 2) * 16, 7, 0, 6.3); g().fill(); }
  g().restore();
}
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function jar(x, y, s, fill, col, k) { g().save(); g().translate(x, y); g().scale(s, s); cut(-50, -150, 100, 150, 18, 'rgba(230,238,240,.55)', k, .5, 0, 0); const h = 130 * clamp(fill); if (h > 2) cut(-42, -8 - h, 84, h, 12, col, k + 1, .2, 0, 0); cut(-40, -170, 80, 26, 8, C.woodD, k + 2, .4, 0, 0); g().restore(); }
// the hall's roof: iron arches and glass, behind every scene that is indoors
function hall(dark = 0) {
  band(-4000, -3200, 8000, 3200, dark ? '#C8C0B8' : C.tile, .4);
  for (let i = -3; i <= 3; i++) { g().strokeStyle = C.iron; g().lineWidth = 22; g().beginPath(); g().arc(i * 420, -1300, 420, Math.PI, 0); g().stroke(); }
  for (let i = -6; i <= 6; i++) cut(i * 210 - 8, -1720, 16, 1700, 2, 'rgba(74,90,106,.25)', 0, 0, 0, 0);
}

// ───────── 0. the market at dawn: shoppers talk, every bubble drops a token into a jar; the student tallies
const stallCam = glide('stall', [-30, -140, 1.02], [30, -120, 1.08]);
function stallScene(t) {
  const cam = stallCam(t);
  P.ground(cam, C.sky, .5); layer(g(), cam, W, FY, 1);
  hall(); blob(0, -1500, 220, 90, 'rgba(255,230,170,.5)', 1, 0, 0);
  // the stall: an awning, a counter with three jars
  for (let i = 0; i < 9; i++) cut(-560 + i * 125, -1080, 125, 120, 0, i % 2 ? C.awning2 : C.awning1, 10 + i, .6);
  for (let i = 0; i < 9; i++) blob(-497 + i * 125, -960, 62, 26, i % 2 ? C.awning2 : C.awning1, 20 + i, .4, 0);
  band(-4000, -420, 8000, 3000, C.floor, .4);
  extra(-430, -440, .55, 2, C.blue, t, .5); extra(420, -440, .55, 6, C.plum, t, -.5); extra(250, -460, .5, 4, C.leaf, t, -.4);
  const jars = [[-170, C.teal], [0, C.sun], [170, C.terra]];
  const fill = i => clamp(seg(t, 1.2 + i * .4, VEND('n1') - 1) * (.55 + .2 * i) + .12);
  // bubbles rise over the shoppers and drop a token into a jar
  for (let k = 0; k < 6; k++) { const t0 = 1.8 + k * 1.3, u = seg(t, t0, t0 + 1.2); if (u <= 0 || u >= 1) continue; const from = [[-430, -820], [420, -820], [250, -820]][k % 3], to = jars[k % 3];
    if (u < .5) bubble(from[0], from[1], .55 * eo(u * 2), 30 + k, k % 3 ? 1 : -1); else { const v = (u - .5) * 2; blob(lerp(from[0], to[0], v), lerp(from[1], -620, v) - Math.sin(v * Math.PI) * 120, 16, 16, to[1], 40 + k, .4, 0); } }
  cut(-420, -480, 840, 30, 10, C.woodD, 50, 1); cut(-400, -450, 800, 260, 6, C.wood, 51, .5);
  jars.forEach(([x, col], i) => jar(x, -480, 1, fill(i), col, 60 + i * 3));
  // the student's clipboard of tally marks
  const a = person('student', { x: -340, y: 40, s: .88, turn: .3, gaze: [.6, -.5], expr: states(t, [[0, 'curious'], [wt('n1', 7), 'pleased']]), armL: 'rest', armR: 'hold', noShadow: true }, t);
  const tl = Math.floor(seg(t, 1.6, VEND('n1')) * 12);
  g().save(); g().translate(a.handR[0] + 40, a.handR[1] - 40); g().rotate(-.15); cut(-70, -90, 140, 180, 8, C.white, 70, .7); cut(-30, -100, 60, 20, 6, C.ironD, 71, .3, 0, 0);
  g().strokeStyle = C.ink; g().lineWidth = 5; for (let i = 0; i < tl; i++) { const gx = -48 + (Math.floor(i / 5) % 2) * 60, gy = -50 + Math.floor(i / 10) * 50, j = i % 5; g().beginPath(); if (j < 4) { g().moveTo(gx + j * 11, gy); g().lineTo(gx + j * 11, gy + 34); } else { g().moveTo(gx - 6, gy + 30); g().lineTo(gx + 40, gy + 4); } g().stroke(); } g().restore();
  person('mentor', { x: 360, y: 40, s: .88, turn: -.3, gaze: [-.6, -.4], expr: states(t, [[0, 'pleased']]), armL: states(t, [[0, 'rest'], [wt('n1', 12), 'present']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, C.floorD, .35); for (let i = 0; i < 3; i++) cut(-640 + i * 120, 70, 110, 130, 10, [C.terra, C.sun, C.leaf][i], 80 + i, 1); cut(380, 90, 300, 110, 14, C.woodD, 85, 1);
  return cam;
}

// ───────── 1. the pegboard: jars become bars (describing, visualizing), a balance (statistics), a magnifier (evaluating)
const chartCam = glide('chart', [30, -125, 1.06], [-30, -130, 1.01]);
function chartScene(t) {
  const cam = chartCam(t);
  P.ground(cam, C.tile, .5); layer(g(), cam, W, FY, 1);
  hall();
  cut(-460, -1240, 920, 640, 14, '#D9C29A', 100, .8); for (let r = 0; r < 7; r++) for (let i = 0; i < 12; i++) blob(-420 + i * 76, -1200 + r * 88, 5, 5, '#B79E76', 0, 0, 0);
  // bars grow from the jars' levels on "describing and visualizing"
  const gr = eio(seg(t, wt('n2', 2) - .3, wt('n2', 5) + .3)); const hs = [.62, .8, .45, .95, .7];
  cut(-400, -660, 800, 8, 3, C.ink, 101, .3, 0, 0); cut(-400, -1180, 8, 528, 3, C.ink, 102, .3, 0, 0);
  hs.forEach((h, i) => { const bh = 470 * h * gr; if (bh > 2) cut(-350 + i * 150, -660 - bh, 100, bh, 6, [C.teal, C.sun, C.terra, C.blue, C.plum][i], 110 + i, .4); });
  // the balance on "basic statistics"
  const bs = SPR.card(t, wt('n2', 7) - .3);
  if (bs > 0) { g().save(); g().translate(-260, -470); g().scale(Math.min(1.05, bs) * .9, Math.min(1.05, bs) * .9); cut(-8, -150, 16, 150, 4, C.ironD, 120, .4); cut(-80, -10, 160, 20, 6, C.ironD, 121, .4); const tl = Math.sin(t * 2) * .06; g().save(); g().translate(0, -150); g().rotate(tl); cut(-150, -8, 300, 16, 5, C.iron, 122, .4);
    for (const sx of [-1, 1]) { g().save(); g().translate(sx * 140, 0); g().rotate(-tl); g().strokeStyle = C.ironD; g().lineWidth = 3; g().beginPath(); g().moveTo(0, 0); g().lineTo(-40, 70); g().moveTo(0, 0); g().lineTo(40, 70); g().stroke(); blob(0, 74, 54, 12, C.sun, 123, .3, 0); for (let k = 0; k < (sx > 0 ? 3 : 2); k++) cut(-30 + k * 22, 46, 18, 22, 3, C.terraD, 0, .2, 0, 0); g().restore(); }
    g().restore(); g().restore(); }
  band(-4000, -380, 8000, 3000, C.floor, .4);
  // the student holds a magnifier over the bars on "evaluating"
  const ev = SPR.body(t, wt('n2', 9) - .3);
  const a = person('student', { x: 260, y: 40, s: .88, turn: -.3, gaze: [-.5, -.8], expr: states(t, [[0, 'curious'], [wt('n2', 9), 'pleased']]), armL: 'rest', armR: ev > 0 ? 'raise' : 'rest', noShadow: true }, t);
  if (ev > 0) { const mx = lerp(a.handR[0], 120, clamp(ev)), my = lerp(a.handR[1], -880, clamp(ev)); g().save(); g().strokeStyle = C.ironD; g().lineWidth = 14; g().lineCap = 'round'; g().beginPath(); g().moveTo(a.handR[0], a.handR[1]); g().lineTo(mx + 40, my + 60); g().stroke(); g().fillStyle = 'rgba(230,238,240,.45)'; g().beginPath(); g().arc(mx, my, 80, 0, 6.3); g().fill(); g().lineWidth = 12; g().strokeStyle = C.ink; g().stroke(); g().restore(); }
  person('colleague', { x: -330, y: 40, s: .9, turn: .3, gaze: [.4, -.7], expr: states(t, [[0, 'neutral'], [wt('n2', 5), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('n2', 2), 'point'], [wt('n2', 8), 'rest']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, C.floorD, .35); for (let i = 0; i < 4; i++) jar(-600 + i * 380, 220, 1.1, .3 + .2 * i, [C.teal, C.sun, C.terra, C.blue][i], 130 + i * 3);
  return cam;
}

// ───────── 2. two bead racks (two classes): the middle, the spread; the same average, nothing alike
const racksCam = glide('racks', [-40, -120, 1.07], [40, -134, 1.0]);
const BEADS = [[-.5, -.35, -.2, -.1, 0, 0, .1, .2, .35, .5], [-2.1, -1.8, -1.2, -.4, 0, 0, .4, 1.2, 1.8, 2.1]];
function racksScene(t) {
  const cam = racksCam(t);
  P.ground(cam, C.tile, .5); layer(g(), cam, W, FY, 1);
  hall();
  band(-4000, -380, 8000, 3000, C.floor, .4);
  const spread = eio(seg(t, wt('n3', 8) - .3, wt('n3', 8) + .6)), mid = SPR.card(t, wt('n3', 5) - .3), avg = SPR.card(t, wt('n3', 14) - .3), far = eio(seg(t, wt('n3', 16) - .2, wt('n3', 18) + .3));
  [[-1000, C.teal, 0], [-660, C.terra, 1]].forEach(([y, col, r]) => {
    cut(-470, y - 60, 940, 150, 12, C.woodD, 140 + r, .8); cut(-440, y, 880, 10, 4, C.ironD, 142 + r, .2, 0, 0);
    BEADS[r].forEach((v, i) => { const x = lerp(0, v * 200, r ? spread : lerp(.6, 1, spread)) + (i === 5 ? 34 : i === 4 ? -34 : 0); blob(x, y + 5, 30, 30, col, 150 + i + r * 10, .5, 0); });
    // the middle line, then the average marker at the same place on both racks
    if (mid > 0) { g().save(); g().globalAlpha = Math.min(1, mid); cut(-3, y - 50, 6, 110, 2, C.ink, 0, 0, 0, 0); g().restore(); }
    if (avg > 0) { g().save(); g().translate(0, y + 80); g().scale(Math.min(1.05, avg), Math.min(1.05, avg)); const p = new Path2D(); p.moveTo(-22, 26); p.lineTo(22, 26); p.lineTo(0, -6); p.closePath(); P.cutPath(p, C.sun, .5, 0); g().restore(); }
    // the spread as a bracket under each rack
    if (spread > 0) { const half = (r ? 2.1 : .5) * 200 * (r ? spread : lerp(.6, 1, spread)) + 30; g().save(); g().globalAlpha = spread; g().strokeStyle = col; g().lineWidth = 6; g().beginPath(); g().moveTo(-half, y + 64); g().lineTo(-half, y + 80); g().lineTo(half, y + 80); g().lineTo(half, y + 64); g().stroke(); g().restore(); }
  });
  if (far > 0) { g().save(); g().globalAlpha = far; g().strokeStyle = ACC.R; g().lineWidth = 8; g().setLineDash([18, 14]); g().beginPath(); g().moveTo(-480, -870); g().lineTo(480, -870); g().stroke(); g().restore(); }
  person('mentor', { x: -330, y: 40, s: .88, turn: .3, gaze: [.5, -.7], expr: states(t, [[0, 'neutral'], [wt('n3', 14), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('n3', 5), 'point'], [wt('n3', 13), 'present']]), noShadow: true }, t);
  person('student', { x: 330, y: 40, s: .86, turn: -.3, gaze: [-.5, -.7], expr: states(t, [[0, 'curious'], [wt('n3', 17), 'unsure'], [wt('n3', 18) + .5, 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('n3', 16), 'think']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, C.floorD, .35); P.chairBacks(-520, 280, 2, 1040, 1.0, C.teal, C.tealD, 170);
  return cam;
}

// ───────── 3. the chance drum: balls fall into a bell-shaped heap; one surprising ball lands far out in the tail
const BALL = { x: 400, y: -470 };
const chanceCam = glide('chance', [20, -130, 1.03], [-10, -122, 1.08]);
function chanceScene(t) {
  const cam = chanceCam(t);
  P.ground(cam, '#E7D8C0', .5); layer(g(), cam, W, FY, 1);
  hall(1);
  // the drum turns
  g().save(); g().translate(-250, -1050); g().rotate(t * 1.6); blob(0, 0, 160, 160, 'rgba(230,238,240,.7)', 200, .6, 0); g().strokeStyle = C.ironD; g().lineWidth = 10; g().beginPath(); g().arc(0, 0, 160, 0, 6.3); g().moveTo(-160, 0); g().lineTo(160, 0); g().moveTo(0, -160); g().lineTo(0, 160); g().stroke(); for (let i = 0; i < 9; i++) blob(Math.cos(i * 2.1) * 80, Math.sin(i * 1.7) * 80, 18, 18, [C.teal, C.sun, C.terra][i % 3], 201 + i, .2, 0); g().restore();
  cut(-260, -900, 20, 120, 4, C.ironD, 210, .4);
  // the heap: a bell made of balls, filling from the middle
  const n = Math.floor(seg(t, TR[2].t0 + .4, wt('n4', 5)) * 40);
  const col = [3, 5, 7, 8, 7, 5, 3, 2]; let c = 0;
  for (let i = 0; i < col.length; i++) for (let j = 0; j < col[i]; j++) { if (c++ >= n) break; blob(-480 + i * 70 + (j % 2) * 4, -420 - j * 46, 22, 22, [C.teal, C.sun, C.terra][(i + j) % 3], 220 + c, .3, 0); }
  cut(-540, -400, 1080, 14, 4, C.ironD, 260, .4);
  // the surprising ball: far out in the tail on "surprising a result"
  const sb = SPR.card(t, wt('n4', 5) - .2);
  if (sb > 0) { g().save(); g().globalAlpha = .5; blob(BALL.x, BALL.y, 60 * Math.min(1, sb), 60 * Math.min(1, sb), '#FFE3A0', 270, 0, 0); g().restore(); blob(BALL.x, lerp(-900, BALL.y, Math.min(1, sb)), 26, 26, ACC.R, 271, .5, 0); }
  band(-4000, -380, 8000, 3000, C.floor, .4);
  person('colleague', { x: -320, y: 40, s: .9, turn: .3, gaze: t < wt('n4', 5) ? [-.2, -.8] : [.8, -.4], expr: states(t, [[0, 'neutral'], [wt('n4', 5), 'curious']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('n4', 6), 'point']]), noShadow: true }, t);
  person('student', { x: 220, y: 40, s: .86, turn: .1, gaze: [.6, -.5], expr: states(t, [[0, 'curious'], [wt('n4', 11), 'neutral']]), armL: 'rest', armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, C.floorD, .35); cut(-660, 80, 380, 110, 14, C.woodD, 280, 1); cut(420, 70, 260, 130, 14, C.terraD, 281, 1);
  return cam;
}

// ───────── 4. the tape measure: the gap between two stacks is small ("not how big it is")
const tapeCam = glide('tape', [0, -120, 1.12], [0, -130, 1.04]);
function tapeScene(t) {
  const cam = tapeCam(t);
  P.ground(cam, '#EADFC9', .5); layer(g(), cam, W, FY, 1);
  hall();
  band(-4000, -380, 8000, 3000, C.floor, .4);
  for (const [x, h, col, k] of [[-120, 9, C.teal, 300], [120, 10, C.terra, 310]]) for (let i = 0; i < h; i++) cut(x - 90, -420 - i * 50, 180, 46, 6, col, k + i, .5);
  const ext = eio(seg(t, TR[3].t0 + .3, TR[3].t0 + 1.2));
  cut(330, -1010, 130, 130, 18, C.sun, 320, .7); cut(330 - 300 * ext, -955, 300 * ext + 20, 26, 3, C.sunD, 321, .3, 0, 0); for (let i = 0; i < 10; i++) if (330 - i * 30 > 330 - 300 * ext) cut(328 - i * 30, -955, 3, 12, 1, C.ink, 0, 0, 0, 0);
  const br = eo(seg(t, TR[3].t0 + .8, TR[3].t0 + 1.3)); g().save(); g().globalAlpha = br; g().strokeStyle = ACC.R; g().lineWidth = 10; g().lineCap = 'round'; g().beginPath(); g().moveTo(-30, -870); g().lineTo(260, -870); g().moveTo(220, -870); g().lineTo(260, -870); g().lineTo(260, -920); g().moveTo(220, -920); g().lineTo(260, -920); g().stroke(); g().restore();
  person('mentor', { x: -380, y: 40, s: .88, turn: .3, gaze: [.6, -.6], expr: 'curious', armL: 'rest', armR: 'raise', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, C.floorD, .35); cut(380, 70, 300, 130, 14, C.woodD, 330, 1);
  return cam;
}

// ───────── 5. the funnel: an idea (a glowing cloud with a heart) becomes a questionnaire and a score
const funnelCam = glide('funnel', [-30, -128, 1.06], [30, -120, 1.01]);
function funnelScene(t) {
  const cam = funnelCam(t);
  P.ground(cam, C.tile, .5); layer(g(), cam, W, FY, 1);
  hall();
  const pour = eio(seg(t, wt('n5', 8) - .3, wt('n5', 13) + .2));
  // the idea: a cloud with a heart, sinking into the funnel
  const cs = SPR.card(t, wt('n5', 4) - .4);
  if (cs > 0 && pour < 1) { g().save(); g().translate(-60, lerp(-1080, -880, pour)); g().scale(Math.min(1.05, cs) * (1 - pour * .8), Math.min(1.05, cs) * (1 - pour * .8)); g().globalAlpha = .9; blob(0, 0, 160, 90, '#F7E6FF', 340, .3, 0); blob(-90, 20, 90, 60, '#F7E6FF', 341, .3, 0); blob(90, 20, 100, 60, '#F7E6FF', 342, .3, 0);
    const hp = new Path2D(); hp.moveTo(0, 40); hp.bezierCurveTo(-70, -10, -40, -70, 0, -30); hp.bezierCurveTo(40, -70, 70, -10, 0, 40); P.cutPath(hp, C.rose, .3, 0); g().restore(); }
  const fn = new Path2D(); fn.moveTo(-220, -860); fn.lineTo(100, -860); fn.lineTo(-30, -720); fn.lineTo(-30, -640); fn.lineTo(-90, -640); fn.lineTo(-90, -720); fn.closePath(); P.cutPath(fn, C.iron, .6, .2);
  // the questionnaire: boxes tick down the sheet
  const qs = SPR.card(t, wt('n5', 13) - .5);
  if (qs > 0) { g().save(); g().translate(-60, -460); g().scale(Math.min(1.04, qs), Math.min(1.04, qs)); cut(-150, -170, 300, 340, 10, C.white, 350, .9);
    for (let i = 0; i < 4; i++) { g().strokeStyle = C.ink; g().lineWidth = 4; g().strokeRect(-120, -140 + i * 76, 34, 34); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-70, -128 + i * 76, 170, 10); if (seg(t, wt('n5', 15) - .3, wt('n5', 20)) * 4 > i) check(-103, -124 + i * 76, .6); }
    g().restore(); }
  // the score dial on "score"
  const ds = SPR.card(t, wt('n5', 17) - .3);
  if (ds > 0) { g().save(); g().translate(300, -800); g().scale(Math.min(1.05, ds), Math.min(1.05, ds)); blob(0, 0, 120, 120, C.white, 360, .7, 0); g().strokeStyle = C.teal; g().lineWidth = 16; g().beginPath(); g().arc(0, 20, 86, Math.PI, Math.PI * 2); g().stroke();
    const a = Math.PI + lerp(.2, 2.2, eio(seg(t, wt('n5', 17), wt('n5', 20) + .3))); g().strokeStyle = C.ink; g().lineWidth = 8; g().lineCap = 'round'; g().beginPath(); g().moveTo(0, 20); g().lineTo(Math.cos(a) * 70, 20 + Math.sin(a) * 70); g().stroke(); blob(0, 20, 12, 12, C.ink, 0, 0, 0); g().restore(); }
  band(-4000, -260, 8000, 3000, C.floor, .4);
  person('student', { x: -370, y: 40, s: .88, turn: .3, gaze: t < wt('n5', 13) ? [.4, -.9] : [.6, -.5], expr: states(t, [[0, 'curious'], [wt('n5', 17), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('n5', 4), 'raise'], [wt('n5', 12), 'rest']]), noShadow: true }, t);
  person('mentor', { x: 380, y: 40, s: .88, turn: -.3, gaze: [-.6, -.5], expr: states(t, [[0, 'neutral'], [wt('n5', 13), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('n5', 17), 'point']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, C.floorD, .35); P.plant(-600, 220, .85, 370, C.terra, C.leaf, C.leafD); P.books(560, 220, .85, 371, [C.blue, C.sun, C.teal]);
  return cam;
}

// ───────── 6. the reading table under the hall clock: who took part (one bench of look-alikes); a claim far bigger than its result
const readCam = glide('reading', [30, -118, 1.08], [-30, -136, 1.0]);
function readingScene(t) {
  const cam = readCam(t);
  P.ground(cam, '#EED7B8', .5); layer(g(), cam, W, FY, 1);
  hall();
  blob(0, -1500, 110, 110, C.white, 400, .7, 0); g().strokeStyle = C.ink; g().lineWidth = 8; g().lineCap = 'round'; const ca = t * .4; g().beginPath(); g().moveTo(0, -1500); g().lineTo(Math.cos(ca) * 70, -1500 + Math.sin(ca) * 70); g().moveTo(0, -1500); g().lineTo(Math.cos(ca / 12 - 1) * 46, -1500 + Math.sin(ca / 12 - 1) * 46); g().stroke();
  const endFade = 1 - eo(seg(t, VEND(LAST) - .1, VEND(LAST) + .3));
  g().save(); g().globalAlpha = endFade;
  // who took part: a little bench of look-alike figures, picked out on "who took part"
  const wp = SPR.card(t, wt('n6', 5) - .3);
  if (wp > 0) { g().save(); g().translate(-250, -720); g().scale(Math.min(1.05, wp), Math.min(1.05, wp)); cut(-230, 0, 460, 24, 6, C.woodD, 410, .5); for (let i = 0; i < 6; i++) { blob(-190 + i * 76, -50, 28, 46, C.blue, 411 + i, .3, 0); blob(-190 + i * 76, -116, 22, 22, SKIN[3], 420 + i, .3, 0); } g().restore(); }
  // the claim balloon, far bigger than the small result block it is tied to
  const cb = SPR.card(t, wt('n6', 9) - .2), rb = SPR.card(t, wt('n6', 16) - .3);
  if (cb > 0) { const bx = 270, by = -1000 + Math.sin(t * 2) * 10; g().save(); g().strokeStyle = 'rgba(43,34,56,.5)'; g().lineWidth = 3; g().beginPath(); g().moveTo(bx, by + 140 * Math.min(1, cb)); g().lineTo(280, -620); g().stroke(); g().restore(); blob(bx, by, 130 * Math.min(1.05, cb), 140 * Math.min(1.05, cb), ACC.R, 430, .6, .2); }
  if (rb > 0) cut(250, -620, 60, 60 * Math.min(1, rb), 6, C.teal, 431, .5);
  g().restore();
  band(-4000, -300, 8000, 3000, C.floor, .4);
  cut(-360, -330, 720, 30, 10, C.woodD, 440, 1); cut(-340, -300, 680, 200, 6, C.wood, 441, .5);
  g().save(); g().translate(0, -360); g().rotate(-.04); cut(-120, -60, 240, 80, 6, C.white, 442, .6); marks(-100, -40, 200, 2, 'rgba(43,34,56,.45)', 26); g().restore();
  person('student', { x: -380, y: 40, s: .88, turn: .3, gaze: t < wt('n6', 11) ? [.2, -.8] : [.8, -.6], expr: states(t, [[0, 'curious'], [wt('n6', 13), 'unsure'], [VEND(LAST), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('n6', 5), 'point'], [wt('n6', 9), 'think'], [VEND(LAST) + .4, 'wave']]), noShadow: true }, t);
  person('colleague', { x: 390, y: 40, s: .9, turn: -.3, gaze: [-.5, -.6], expr: states(t, [[0, 'neutral'], [wt('n6', 16), 'pleased']]), armL: 'rest', armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, C.floorD, .35); P.mug(-560, 200, .85, C.terra, 450); P.books(540, 220, .85, 451, [C.teal, C.sun, C.plum]);
  return cam;
}

// ───────── the silent opening title
function openTitle(t) {
  const out = eo(seg(t, VO.n1 - .5, VO.n1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['SLS 170', 420, C.white, C.blueD, -.02, 84], ['Language by', 545, C.ink, C.sun, .02, 70], ['the Numbers', 665, C.white, C.tealD, -.01, 70]].forEach(([txt, y, ink, bg, rot, sz], i) => {
    const s = SPR.card(t, .12 + i * .14); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540, y + dy); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { stall: stallScene, chart: chartScene, racks: racksScene, chance: chanceScene, tape: tapeScene, funnel: funnelScene, reading: readingScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const scr = (cam, x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + FY];
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'tiles') P.tiles(M, A, B, u, 6, 10, true);
    else if (tr.kind === 'slide') P.slide(M, A, B, u, -1, true);
    else if (tr.kind === 'crumple') P.crumple(M, A, B, u, -1);
    else if (tr.kind === 'iris') { const [x, y] = scr(chanceCam(tr.t0), BALL.x, BALL.y); iris(M, A, B, u, x, y, 30); }
    else if (tr.kind === 'page') pageTurn(M, A, B, u);
    else if (tr.kind === 'clock') P.clockWipe(M, A, B, u);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .2); P.grain(M, .2);
  if (!POSTER && t < VO.n1) openTitle(t);
  const te = POSTER ? 1 : seg(t, TSTART(), TSTART() + .35);
  P.QA.capDrawn = 0;
  if (te <= 0 && !POSTER) {
    const c = drawCaptionsClean(M, t, CHUNKS, { y: CAPY, qa: capQA }); P.QA.capDrawn = capQA.drawn;
    if (c) P.QA.cap = { ...P.capRect(M, c, 504, CAPY), text: c.text };
  }
  if (te > 0) title(te, t);
}
// the end title: an opaque panel that drops in with its note already written on it, so the note reads from its first frame
function title(a, t) {
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0);
  const y0 = 230 - (POSTER ? 0 : (1 - eo(a)) * 90), k = POSTER ? 1 : SPR.text(t - TSTART(), 0);
  M.globalAlpha = POSTER ? 1 : Math.min(1, a * 3);
  M.fillStyle = C.cream; M.fillRect(0, y0 - 40, W, 800); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 760, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.blueD; M.fillText('COURSES · SLS 170', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Language by', y0 + 135, C.white, C.blueD, -.03, 70], ['the Numbers', y0 + 250, C.ink, C.sun, .02, 70]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: describing and', 'visualizing data, basic statistics, and', 'evaluating quantitative analyses.', '', 'To see when SLS 170 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 170 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .14, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: VO.n1 - .5, type: 'title' });
for (let k = 0; k < 6; k++) EV.push({ t: 1.8 + k * 1.3, type: 'bubble', pan: [-.4, .4, .25][k % 3] }, { t: 1.8 + k * 1.3 + 1.15, type: 'drop', pan: [-.15, 0, .15][k % 3] });
for (let i = 0; i < 12; i++) EV.push({ t: 1.6 + (i + 1) / 12 * (VEND('n1') - 1.6), type: 'pencil', d: .12, pan: -.4 });
EV.push({ t: TR[0].t0, type: 'flip', d: .85 });
EV.push({ t: wt('n2', 2) - .3, type: 'grow', d: .9, pan: 0 }, { t: wt('n2', 7) - .3, type: 'land', pan: -.3 }, { t: wt('n2', 9) - .3, type: 'lift', pan: .3 });
EV.push({ t: TR[1].t0, type: 'whip', d: .75 });
EV.push({ t: wt('n3', 5) - .3, type: 'tick', pan: 0 }, { t: wt('n3', 8) - .3, type: 'servo', d: .6, pitch: .9, pan: 0 }, { t: wt('n3', 14) - .3, type: 'pop', pan: 0 }, { t: wt('n3', 16) - .2, type: 'stamp', pan: 0 });
EV.push({ t: TR[2].t0, type: 'paper', pan: -.3 });
for (let i = 0; i < 10; i++) EV.push({ t: TR[2].t0 + .4 + i * (wt('n4', 5) - TR[2].t0 - .4) / 10, type: 'dot', i, n: 10, pan: -.4 + i * .08 });
EV.push({ t: wt('n4', 5) - .2, type: 'ding', pan: .4 });
EV.push({ t: TR[3].t0, type: 'zoom', d: .7 }, { t: TR[3].t0 + .3, type: 'pull', d: .9, pan: .3 });
EV.push({ t: TR[4].t0, type: 'wipe', d: .8, pan: .3 });
EV.push({ t: wt('n5', 8) - .3, type: 'stream', d: 1.4, pan: 0 }, { t: wt('n5', 13) - .5, type: 'paper', pan: 0 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('n5', 15) - .3 + i * (wt('n5', 20) - wt('n5', 15) + .3) / 4, type: 'tick', pan: -.1 });
EV.push({ t: wt('n5', 17) - .3, type: 'pop', pan: .4 });
EV.push({ t: TR[5].t0, type: 'wipe', d: .8, pan: -.2 });
EV.push({ t: wt('n6', 5) - .3, type: 'pop', pan: -.3 }, { t: wt('n6', 11) - .3, type: 'grow', d: .8, pan: .3 }, { t: wt('n6', 16) - .3, type: 'land', pan: .3 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
