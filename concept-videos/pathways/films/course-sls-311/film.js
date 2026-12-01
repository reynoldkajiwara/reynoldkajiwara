// SLS 311, Second Language Testing (vertical course film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a weather station on a high meadow, from a breezy morning to a showery afternoon. Among its instruments a rain gauge
// fills and a barometer swings (achievement and proficiency, measured and evaluated); in the instrument hut repeated readings
// gather as dots on a tall gauge, and a band marks their range; out on the meadow a medal will not stick to the instrument,
// while two pillars, a stack of logbook pages and a rolled plan, hold up the reading and the decision taken from it (an
// umbrella); and at the training shelter a ribbon washes back from the test to the lesson: real practice grows a plant of
// skill, and shutters narrow the lesson down to one small card of tricks.
// Care taken: no English word or digit appears on screen except the titles; readings are dots and tick marks, logbooks carry
// lines. No named test, framework, scholar or number. No logos, brands or real people.
// Scene changes, in this order: a vertical slide (a gauge rising), an iris shaped like a raindrop, a card fold.
// The title is shown in silence first; the end title is an opaque panel legible from its first frame.
import { clamp, lerp, seg, eio, eo, h1, states, onTwos } from './kit/util.js';
import { handheld, layer, makeCanvas } from './kit/camera.js';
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

const GAP = { s1: 1.3, s2: .4, s3: .4, s4: .4 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 's4';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'meadow', b: 'gauge', kind: 'slide', t0: VO.s2 - .45, d: .8 },
  { a: 'gauge', b: 'pillars', kind: 'drop', t0: VO.s3 - .45, d: .8 },
  { a: 'pillars', b: 'shelter', kind: 'fold', t0: VO.s4 - .45, d: .8 },
];
const SCENE_AT = t => { let s = 'meadow'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const scr = (cam, x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + FY];
const CAPY = 400;

const C = { sky: '#BFDDEB', skyL: '#E4F1F6', cloud: '#FFFFFF', cloudD: '#D5E3EA', grass: '#8DBA5E', grassD: '#6A9A44', hill: '#A9C98A', hillD: '#86AE68', rock: '#9AA0A6',
  white: '#FFFDF8', cream: '#F7F1E6', ink: '#25283A', red: '#D0463A', redD: '#9E2F27', orange: '#E8893A', mustard: '#E2B23B', teal: '#2E8C84', tealL: '#BFE3DC', navy: '#2C3E6B',
  plum: '#7A4E86', wood: '#B07A48', woodD: '#7A5030', hut: '#E9E1D2', hutD: '#CFC2AA', storm: '#7C8CA6', stormD: '#5E6E8A', gold: '#E8B43A', paper: '#FFFBF1' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[4, 3, 4, 4], { 4: ACC.T, 6: ACC.P, 12: ACC.B, 14: ACC.R }],
  s2: [[3, 2, 3, 3, 3, 4, 3, 3, 3, 5], { 5: ACC.T, 8: ACC.B, 12: ACC.P, 13: ACC.P, 15: ACC.P, 17: ACC.P, 22: ACC.R, 31: ACC.T }],
  s3: [[2, 3, 3, 4, 3, 3, 4, 2], { 1: ACC.P, 3: ACC.R, 12: ACC.B, 14: ACC.T, 17: ACC.P, 19: ACC.P }],
  s4: [[3, 5, 4, 3, 5, 5, 4], { 1: ACC.T, 12: ACC.T, 18: ACC.T, 21: ACC.R, 24: ACC.R, 28: ACC.R }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));

function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function cross(x, y, s, col = '#C0392B') { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().beginPath(); g().moveTo(-18, -18); g().lineTo(18, 18); g().moveTo(18, -18); g().lineTo(-18, 18); g().stroke(); g().restore(); }
function cloud(x, y, s, col = C.cloud, k = 0) { g().save(); g().translate(x, y); g().scale(s, s); blob(-60, 10, 70, 46, col, k, .4, .1); blob(30, -10, 90, 60, col, k + 1, .4, .1); blob(110, 14, 60, 40, col, k + 2, .4, .1); g().restore(); }
function hills(y, col, k, amp = 120) { const p = new Path2D(); p.moveTo(-4000, 400); for (let x = -4000; x <= 4000; x += 200) p.lineTo(x, y - amp * (.5 + .5 * Math.sin(x * .0021 + k)) - 50 * Math.sin(x * .0057 + k * 2)); p.lineTo(4000, 400); p.closePath(); P.cutPath(p, col, .5, .3); }
function grassTufts(y, n, k, col = C.grassD) { for (let i = 0; i < n; i++) { const x = -900 + i * (1800 / n) + 40 * h1(i + k); g().save(); g().strokeStyle = col; g().lineWidth = 6; g().lineCap = 'round'; for (let j = -1; j <= 1; j++) { g().beginPath(); g().moveTo(x, y); g().quadraticCurveTo(x + j * 8, y - 20, x + j * 18 + Math.sin(P.BOIL * .8 + i) * 3, y - 36); g().stroke(); } g().restore(); } }
// the instrument box on legs, slatted
function screenBox(x, y, s, k) { g().save(); g().translate(x, y); g().scale(s, s); for (const d of [-1, 1]) cut(d * 70 - 8, -300, 16, 300, 4, C.woodD, k + (d > 0), .5); cut(-110, -520, 220, 230, 8, C.white, k + 2, .8);
  const p = new Path2D(); p.moveTo(-130, -515); p.lineTo(0, -590); p.lineTo(130, -515); p.closePath(); P.cutPath(p, C.hutD, .6, .2); for (let i = 0; i < 6; i++) cut(-96, -500 + i * 34, 192, 6, 2, C.hutD, 0, 0, 0, 0); g().restore(); }
function anemometer(x, y, h, t, k) { cut(x - 7, y - h, 14, h, 4, C.ink, k, .4); g().save(); g().translate(x, y - h); for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.094; const cx = Math.cos(a) * 70, cy = Math.sin(a) * 20; g().strokeStyle = C.ink; g().lineWidth = 5; g().beginPath(); g().moveTo(0, 0); g().lineTo(cx, cy); g().stroke(); blob(cx, cy, 18, 14, Math.cos(a) > 0 ? C.red : C.redD, 0, .3, 0); } g().restore(); }
function windsock(x, y, h, t, k) { cut(x - 6, y - h, 12, h, 3, C.ink, k, .4); g().save(); g().translate(x, y - h + 10); for (let i = 0; i < 4; i++) { const w = 46 - i * 8, sx = 6 + i * 44, wy = Math.sin(t * 5 - i * .8) * 6 * (i + 1); cut(sx, -w / 2 + wy, 44, w, 6, i % 2 ? C.white : C.orange, k + 1 + i, .3, 0, 0); } g().restore(); }
function logbook(x, y, s, lines, k) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); cut(-90, -110, 180, 220, 8, C.paper, k, .6); cut(-90, -110, 14, 220, 4, C.teal, k + 1, .3, 0, 0); g().fillStyle = 'rgba(37,40,58,.45)'; for (let i = 0; i < lines; i++) g().fillRect(-58, -80 + i * 30, 120 * (i % 3 === 2 ? .6 : 1), 7); g().restore(); }

// ───────── 0. the meadow in the morning: a rain gauge fills (achievement), a barometer swings (proficiency); read, then judged
const meadowCam = glide('meadow', [-20, -330, .84], [30, -305, .9]);
function meadowScene(t) {
  const cam = meadowCam(t);
  P.ground(cam, C.sky, .4); layer(g(), cam, W, FY, .45); band(-4000, -3200, 8000, 3200, C.sky, .3);
  for (let i = 0; i < 4; i++) cloud(-1200 + ((i * 700 + t * 30) % 2600), -1500 - 200 * h1(i), .9 + .3 * h1(i * 2), C.cloud, 10 + i * 3);
  layer(g(), cam, W, FY, .7); hills(-420, C.hill, 2, 160); hills(-260, C.hillD, 5, 110);
  layer(g(), cam, W, FY, 1);
  band(-4000, -140, 8000, 2400, C.grass, .4); grassTufts(-90, 14, 3);
  screenBox(120, -120, 1, 40); anemometer(-80, -120, 800, t, 50); windsock(470, -120, 640, t, 60);
  // achievement: the rain gauge fills a little
  const ach = eio(seg(t, wt('s1', 4) - .3, wt('s1', 4) + .9));
  cut(-500, -480, 120, 360, 14, C.white, 70, .7); g().save(); g().fillStyle = 'rgba(46,140,200,.65)'; const lv = lerp(40, 200, ach); g().fillRect(-488, -132 - lv, 96, lv); g().restore();
  for (let i = 0; i < 6; i++) cut(-500, -440 + i * 54, 30, 5, 2, C.ink, 0, 0, 0, 0);
  // proficiency: the barometer's needle swings across its whole face
  const pro = seg(t, wt('s1', 6) - .3, wt('s1', 6) + .8);
  { const x = -300, y = -830; blob(x, y, 110, 110, C.wood, 80, .8); blob(x, y, 92, 92, C.cream, 81, .3); g().save(); g().strokeStyle = 'rgba(37,40,58,.5)'; g().lineWidth = 4; for (let k = 0; k <= 10; k++) { const a = Math.PI * (.8 + 1.4 * k / 10); g().beginPath(); g().moveTo(x + Math.cos(a) * 70, y + Math.sin(a) * 70); g().lineTo(x + Math.cos(a) * 84, y + Math.sin(a) * 84); g().stroke(); }
    const a = Math.PI * (.8 + 1.4 * (.2 + .6 * eio(pro) + .03 * Math.sin(t * 2))); g().strokeStyle = C.red; g().lineWidth = 8; g().lineCap = 'round'; g().beginPath(); g().moveTo(x, y); g().lineTo(x + Math.cos(a) * 70, y + Math.sin(a) * 70); g().stroke(); g().restore(); blob(x, y, 12, 12, C.ink, 82, .3); }
  // measured: the student reads the box and marks the logbook; evaluated: the mentor adds a check
  const lb = SPR.card(t, wt('s1', 12) - .4), ev = SPR.card(t, wt('s1', 14) - .1);
  logbook(330, -520, Math.min(1, lb) * .95, Math.min(6, Math.floor(seg(t, wt('s1', 12) - .2, wt('s1', 14)) * 6) + (lb > 0 ? 1 : 0)), 90); check(360, -560, Math.min(1, ev) * 1.6);
  person('student', { x: -200, y: 30, s: .84, turn: .35, gaze: t < wt('s1', 12) ? [-.5, -.8] : [.6, -.6], expr: states(t, [[0, 'curious'], [wt('s1', 12), 'neutral'], [wt('s1', 14), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s1', 4) - .3, 'point'], [wt('s1', 7), 'rest']]), armR: states(t, [[0, 'rest'], [wt('s1', 12) - .3, 'present'], [wt('s1', 14), 'rest']]) }, t);
  person('mentor', { x: 380, y: 30, s: .84, turn: -.35, gaze: [-.5, -.5], expr: states(t, [[0, 'neutral'], [wt('s1', 14), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s1', 14) - .25, 'raise'], [VEND('s1') + .2, 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 180, 8000, 2400, C.grassD, .35); blob(-600, 250, 120, 60, C.rock, 100, .8); blob(560, 260, 140, 66, C.rock, 101, .8); grassTufts(200, 10, 9, '#4F7D34');
  return cam;
}

// ───────── 1. the instrument hut: readings from items, occasions, forms and raters gather as dots; a band marks their range
const gaugeCam = glide('gauge', [30, -230, 1.06], [-30, -215, 1.0]);
const GX = 0, GTOP = -1060, GBOT = -440, TRUE = -760;
const DOTS = [[12, [[-8, 70], [14, 110], [-20, 150]], C.teal], [13, [[22, 190], [-14, 230]], C.mustard], [15, [[10, 270], [-26, 310]], C.plum], [17, [[18, 350], [-6, 390]], C.red]];
function gaugeScene(t) {
  const cam = gaugeCam(t);
  P.ground(cam, C.hut, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.hut, .4); for (let i = 0; i < 14; i++) cut(-1400 + i * 200, -3000, 8, 2800, 2, C.hutD, 0, 0, 0, 0);
  cut(380, -1120, 200, 180, 10, C.woodD, 200, .6); cut(394, -1106, 172, 152, 6, C.sky, 201, .2); cloud(420, -1040, .3, C.cloud, 202);
  // the tall gauge
  cut(GX - 60, GTOP - 40, 120, GBOT - GTOP + 80, 30, C.white, 210, .8); g().save(); g().strokeStyle = 'rgba(37,40,58,.5)'; g().lineWidth = 4; for (let i = 0; i <= 12; i++) { const y = GTOP + i * (GBOT - GTOP) / 12; g().beginPath(); g().moveTo(GX - 40, y); g().lineTo(GX - (i % 3 ? 14 : 4), y); g().stroke(); } g().restore();
  cut(GX - 10, TRUE, 20, GBOT - TRUE + 20, 8, C.red, 211, .2, 0, 0); blob(GX, GBOT + 30, 34, 34, C.red, 212, .4);
  // the icons of the four sources of readings, each with its dots on the scale
  const wob = seg(t, wt('s2', 22) - .3, wt('s2', 23) + .3);
  DOTS.forEach(([w, pts, col], i) => { const s = SPR.card(t, wt('s2', w) - .25); if (s <= 0) return; const o = Math.min(1, s), ix = -300, iy = -1000 + i * 150;
    g().save(); g().translate(ix, iy); g().scale(o * 1.25, o * 1.25); blob(0, 0, 56, 56, C.cream, 220 + i, .5); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 7; g().lineCap = 'round';
    if (i === 0) { for (let k = -1; k <= 1; k++) { cut(k * 22 - 6, -30, 12, 50, 6, col, 0, .2, 0, 0); blob(k * 22, 24, 10, 10, col, 0, 0, 0); } }
    else if (i === 1) { blob(-16, -6, 18, 18, C.gold, 0, 0, 0); g().beginPath(); g().arc(18, 6, 18, -1.2, 1.9); g().stroke(); }
    else if (i === 2) { g().beginPath(); g().arc(-16, 0, 18, 0, 6.3); g().stroke(); cut(8, -24, 18, 48, 6, col, 0, .2, 0, 0); }
    else { blob(-16, -4, 12, 12, C.ink, 0, 0, 0); blob(16, -4, 12, 12, C.ink, 0, 0, 0); g().beginPath(); g().arc(0, 20, 26, Math.PI * 1.1, Math.PI * 1.9); g().stroke(); }
    g().restore();
    pts.forEach(([dy, dx], j) => { const d = SPR.card(t, wt('s2', w) - .1 + j * .12); if (d <= 0) return; const jx = wob * Math.sin(t * 7 + i * 2 + j) * 4; g().save(); g().strokeStyle = 'rgba(37,40,58,.25)'; g().lineWidth = 3; g().setLineDash([6, 6]); g().beginPath(); g().moveTo(ix + 60, iy); g().lineTo(GX + 70 + dx * .2, TRUE + dy); g().stroke(); g().restore();
      blob(GX + 60 + dx + jx, TRUE + dy, 21 * Math.min(1, d), 21 * Math.min(1, d), col, 0, .4, 0); }); });
  // every score is best read as a range: a band and brackets over the dots
  const rg = eo(seg(t, wt('s2', 24) - .2, wt('s2', 31) + .2));
  if (rg > 0) { const y0 = TRUE - 26 - 10 * rg, y1 = TRUE + 22 + 10 * rg; g().save(); g().fillStyle = `rgba(46,140,132,${.22 * rg})`; g().fillRect(GX - 70, y0, 560, y1 - y0); g().strokeStyle = C.teal; g().lineWidth = 7; g().lineCap = 'round';
    for (const x of [GX - 80]) { g().beginPath(); g().moveTo(x + 16, y0); g().lineTo(x, y0); g().lineTo(x, y1); g().lineTo(x + 16, y1); g().stroke(); } g().restore();
    const sc = SPR.card(t, wt('s2', 25) - .1); if (sc > 0) { g().save(); g().translate(GX + 60, TRUE); g().scale(Math.min(1, sc), Math.min(1, sc)); const p = new Path2D(); p.moveTo(-90, 0); p.lineTo(-60, -22); p.lineTo(-60, 22); p.closePath(); P.cutPath(p, C.ink, .3, 0); g().restore(); } }
  band(-4000, -130, 8000, 2400, C.woodD, .4);
  person('colleague', { x: -370, y: 30, s: .86, turn: .4, gaze: [.6, -.7], expr: states(t, [[0, 'neutral'], [wt('s2', 17), 'pleased'], [wt('s2', 22), 'curious']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s2', 17) - .3, 'point'], [wt('s2', 19), 'rest']]), prop: { type: 'paper', hand: 'L' } }, t);
  person('student', { x: 370, y: 30, s: .86, turn: -.4, gaze: [-.6, -.7], expr: states(t, [[0, 'curious'], [wt('s2', 17), 'pleased'], [wt('s2', 22), 'unsure'], [wt('s2', 31), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s2', 17) - .2, 'point'], [wt('s2', 19), 'rest'], [wt('s2', 30), 'present']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 180, 8000, 2400, '#5E3E26', .35); cut(-640, 130, 1280, 70, 14, C.wood, 240, 1); P.mug(-470, 140, .7, C.teal, 241); logbook(480, 60, .55, 5, 242);
  return cam;
}

// ───────── 2. the meadow at noon: a medal will not stick to the instrument; two pillars hold up the reading and the decision taken from it
const pillarsCam = glide('pillars', [-40, -235, 1.04], [40, -215, 1.0]);
function pillarsScene(t) {
  const cam = pillarsCam(t);
  P.ground(cam, C.sky, .4); layer(g(), cam, W, FY, .45); band(-4000, -3200, 8000, 3200, '#C9DCE6', .3);
  for (let i = 0; i < 3; i++) cloud(-900 + ((i * 800 + t * 40) % 2400), -1450 - 150 * h1(i * 3), 1.1, i === 1 ? C.cloudD : C.cloud, 300 + i * 3);
  layer(g(), cam, W, FY, .7); hills(-420, C.hill, 7, 150);
  layer(g(), cam, W, FY, 1);
  band(-4000, -140, 8000, 2400, C.grass, .4); grassTufts(-90, 14, 7);
  screenBox(-400, -120, .8, 310);
  // the medal flies at the box, will not stick, and falls with a cross: validity is not something a test has
  { const f = seg(t, VO.s3 + .3, wt('s3', 3)), fall = eio(seg(t, wt('s3', 3), wt('s3', 3) + .6)), x = lerp(200, -430, eio(f)) + fall * 60, y = lerp(-900, -560, eio(f)) + fall * 520, a = clamp(1 - seg(t, wt('s3', 7), wt('s3', 8)));
    if (f > 0 && a > 0) { g().save(); g().globalAlpha = a; g().translate(x, y); g().rotate(fall * 2.4); cut(-22, -70, 18, 60, 4, C.red, 320, .3, -.2, 0); cut(4, -70, 18, 60, 4, C.navy, 321, .3, .2, 0); blob(0, 0, 40, 40, C.gold, 322, .6); blob(0, 0, 24, 24, '#F3CE6A', 323, 0, 0); g().restore(); }
    cross(-300, -620, Math.min(1, SPR.card(t, wt('s3', 3))) * 1.8 * a); }
  // evidence: a pillar of logbook pages; theory: a pillar of a rolled plan; support: a beam across them
  const ev = eo(seg(t, wt('s3', 12) - .3, wt('s3', 12) + .5)), th = eo(seg(t, wt('s3', 14) - .3, wt('s3', 14) + .5)), bm = SPR.card(t, wt('s3', 15) - .1);
  for (let i = 0; i < Math.round(ev * 9); i++) { cut(-150 + (i % 2) * 8, -140 - (i + 1) * 46, 160, 40, 4, i % 2 ? C.paper : '#F1E8D4', 330 + i, .5); g().fillStyle = 'rgba(37,40,58,.35)'; g().fillRect(-130 + (i % 2) * 8, -126 - (i + 1) * 46, 100, 5); }
  if (th > 0) { const h = 414 * th; cut(170, -140 - h, 130, h, 60, C.tealL, 350, .6); g().save(); g().strokeStyle = 'rgba(30,122,114,.7)'; g().lineWidth = 4; for (let i = 0; i < Math.floor(h / 46); i++) { g().beginPath(); g().moveTo(185, -170 - i * 46); g().lineTo(285, -150 - i * 46); g().stroke(); } g().restore(); }
  if (bm > 0) { const o = Math.min(1, bm); g().save(); g().translate(80, -580 - (1 - o) * 120); g().globalAlpha = clamp(bm * 3); cut(-290, -24, 580, 48, 10, C.wood, 360, .8); g().restore(); }
  // on the beam, the meaning (a reading card: rain likely) and the use (an umbrella, opened by the student)
  const mn = SPR.card(t, wt('s3', 17) - .2);
  if (mn > 0) { const o = Math.min(1, mn); g().save(); g().translate(-20, -720); g().scale(o, o); cut(-90, -90, 180, 160, 12, C.paper, 370, .7); cloud(-46, -20, .4, C.storm, 371); g().fillStyle = 'rgba(46,140,200,.9)'; for (let k = 0; k < 3; k++) { g().beginPath(); g().ellipse(-30 + k * 26, 38, 6, 12, 0, 0, 6.3); g().fill(); } g().restore(); }
  const us = SPR.card(t, wt('s3', 19) - .2);
  if (us > 0) { const o = Math.min(1, us); g().save(); g().translate(200, -760); g().scale(o, o); const p = new Path2D(); p.moveTo(-110, 0); p.quadraticCurveTo(0, -130, 110, 0); for (let k = 0; k < 4; k++) p.quadraticCurveTo(110 - k * 55 - 27, -26, 110 - (k + 1) * 55, 0); p.closePath(); P.cutPath(p, C.plum, .6, .2); cut(-4, 0, 8, 120, 3, C.ink, 380, .3); g().strokeStyle = C.ink; g().lineWidth = 8; g().lineCap = 'round'; g().beginPath(); g().arc(-18, 120, 18, 0, Math.PI); g().stroke(); g().restore(); }
  check(330, -880, Math.min(1, SPR.card(t, wt('s3', 23) - .1)) * 1.5);
  person('mentor', { x: -360, y: 30, s: .84, turn: .4, gaze: t < wt('s3', 10) ? [.3, -.6] : [.8, -.6], expr: states(t, [[0, 'neutral'], [wt('s3', 3), 'unsure'], [wt('s3', 12), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s3', 12) - .3, 'present'], [wt('s3', 16), 'rest']]) }, t);
  person('student', { x: 430, y: 30, s: .84, turn: -.4, gaze: [-.6, -.7], expr: states(t, [[0, 'curious'], [wt('s3', 17), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s3', 19) - .3, 'raise'], [wt('s3', 23), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 180, 8000, 2400, C.grassD, .35); blob(-620, 260, 130, 60, C.rock, 390, .8); grassTufts(200, 10, 11, '#4F7D34'); blob(600, 250, 110, 50, C.rock, 391, .8);
  return cam;
}

// ───────── 3. the training shelter: a ribbon washes back from the test to the lesson; real practice grows a plant of skill,
// and shutters narrow the lesson down to one small card
const shelterCam = glide('shelter', [10, -235, 1.06], [-25, -215, 1.0]);
function shelterScene(t) {
  const cam = shelterCam(t);
  P.ground(cam, C.storm, .4); layer(g(), cam, W, FY, .45); band(-4000, -3200, 8000, 3200, '#AFC4D6', .3);
  for (let i = 0; i < 3; i++) cloud(-1000 + ((i * 760 + t * 50) % 2400), -1500 - 120 * h1(i * 5), 1.2, i % 2 ? C.cloudD : C.cloud, 400 + i * 3);
  g().save(); g().strokeStyle = 'rgba(46,110,170,.35)'; g().lineWidth = 4; for (let i = 0; i < 26; i++) { const x = -900 + ((i * 97 + t * 60) % 1900), y = -1500 + ((i * 211 + t * 700) % 1200); g().beginPath(); g().moveTo(x, y); g().lineTo(x - 10, y + 40); g().stroke(); } g().restore();
  layer(g(), cam, W, FY, .7); hills(-420, C.hillD, 4, 140);
  layer(g(), cam, W, FY, 1);
  band(-4000, -140, 8000, 2400, C.grass, .4);
  // the shelter roof and its lesson board (left), the test gauge on its post (right)
  { const p = new Path2D(); p.moveTo(-500, -930); p.lineTo(60, -930); p.lineTo(120, -840); p.lineTo(-540, -840); p.closePath(); P.cutPath(p, C.redD, .7, .3); } cut(-520, -840, 16, 720, 4, C.woodD, 410, .5); cut(40, -840, 16, 720, 4, C.woodD, 411, .5);
  const BX = -235, BY = -620, BW = 440, BH = 300;
  cut(BX - BW / 2, BY - BH / 2, BW, BH, 12, C.wood, 420, .8); cut(BX - BW / 2 + 14, BY - BH / 2 + 14, BW - 28, BH - 28, 8, C.paper, 421, .3);
  // the lesson board shows the real sky: clouds, wind, rain, sun
  cloud(BX - 140, BY - 60, .45, C.cloudD, 422); g().save(); g().strokeStyle = C.navy; g().lineWidth = 6; g().lineCap = 'round'; for (let k = 0; k < 3; k++) { g().beginPath(); g().moveTo(BX + 30, BY - 80 + k * 26); g().quadraticCurveTo(BX + 90, BY - 100 + k * 26, BX + 150, BY - 80 + k * 26); g().stroke(); } g().restore();
  g().fillStyle = 'rgba(46,140,200,.9)'; for (let k = 0; k < 4; k++) { g().beginPath(); g().ellipse(BX - 150 + k * 30, BY + 60, 7, 13, 0, 0, 6.3); g().fill(); } blob(BX + 100, BY + 60, 40, 40, C.gold, 423, .3, 0);
  // the test: a gauge on a post with a question mark of marks
  cut(420, -800, 14, 680, 4, C.ink, 430, .5); blob(427, -860, 100, 100, C.white, 431, .7); blob(427, -860, 80, 80, C.cream, 432, .2); g().save(); g().strokeStyle = C.red; g().lineWidth = 8; g().lineCap = 'round'; g().beginPath(); g().moveTo(427, -860); g().lineTo(427 + Math.cos(-2.2 + .1 * Math.sin(t * 2)) * 60, -860 + Math.sin(-2.2 + .1 * Math.sin(t * 2)) * 60); g().stroke(); g().restore();
  // washback: a ribbon of water flows back from the test to the lesson
  const wb = eio(seg(t, wt('s4', 1) - .3, wt('s4', 4) + .4));
  if (wb > 0) { g().save(); g().strokeStyle = 'rgba(46,140,200,.75)'; g().lineWidth = 22; g().lineCap = 'round'; g().beginPath(); const N = 30; for (let i = 0; i <= N * wb; i++) { const u = i / N, x = lerp(330, BX + BW / 2 + 20, u), y = lerp(-880, BY - 40, u) - Math.sin(u * Math.PI) * 120 + Math.sin(u * 12 - t * 6) * 8; i ? g().lineTo(x, y) : g().moveTo(x, y); } g().stroke();
    if (wb >= 1) { for (let k = 0; k < 3; k++) { const u = (t * .8 + k / 3) % 1, x = lerp(330, BX + BW / 2 + 20, u), y = lerp(-880, BY - 40, u) - Math.sin(u * Math.PI) * 120; blob(x, y, 10, 10, C.white, 0, 0, 0); } } g().restore(); }
  // helpful: a plant of skill grows beside the student as she practises reading the real sky
  const grow = eio(seg(t, wt('s4', 12) - .2, wt('s4', 19) + .3)), droop = eio(seg(t, wt('s4', 24) - .2, wt('s4', 28)));
  { const px = 120, h = lerp(60, 330, grow) * (1 - .25 * droop); cut(px - 60, -120, 120, 100, 14, C.orange, 440, .8); g().save(); g().strokeStyle = C.grassD; g().lineWidth = 10; g().lineCap = 'round'; g().beginPath(); g().moveTo(px, -120); g().quadraticCurveTo(px + 20 * droop, -120 - h * .6, px + 30 * droop, -120 - h); g().stroke(); g().restore();
    const n = Math.round(lerp(1, 5, grow)); for (let k = 0; k < n; k++) { const yy = -150 - (k + 1) * h / (n + 1), side = k % 2 ? 1 : -1; g().save(); g().translate(px + 20 * droop * (k + 1) / n, yy); g().rotate(side * (.7 + .6 * droop)); blob(side * 34, 0, 36, 16, k % 2 ? C.grass : C.grassD, 441 + k, .4, 0); g().restore(); } }
  // harmful: shutters slide in over the lesson board, leaving one small card of tricks (one mark, repeated)
  const sh = eio(seg(t, wt('s4', 21) - .2, wt('s4', 24) + .5));
  if (sh > 0) { const gap = lerp(BW / 2, 70, sh); cut(BX - BW / 2, BY - BH / 2 - 6, BW / 2 - gap, BH + 12, 6, C.stormD, 450, .8); cut(BX + gap, BY - BH / 2 - 6, BW / 2 - gap, BH + 12, 6, C.stormD, 451, .8);
    const cs = SPR.card(t, wt('s4', 27) - .2); if (cs > 0) { const o = Math.min(1, cs); g().save(); g().translate(BX, BY); g().scale(o, o); cut(-56, -76, 112, 152, 8, C.white, 452, .6); g().fillStyle = 'rgba(37,40,58,.6)'; for (let k = 0; k < 4; k++) { g().beginPath(); g().moveTo(-24, -50 + k * 32); g().lineTo(24, -50 + k * 32); g().lineTo(0, -30 + k * 32); g().fill(); } g().restore(); } }
  person('mentor', { x: -390, y: 30, s: .84, turn: .4, gaze: t < wt('s4', 4) ? [.8, -.6] : [.6, -.4], expr: states(t, [[0, 'neutral'], [wt('s4', 12), 'pleased'], [wt('s4', 21), 'unsure']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s4', 1) - .2, 'point'], [wt('s4', 9), 'present'], [wt('s4', 20), 'rest']]) }, t);
  person('student', { x: 300, y: 30, s: .84, turn: -.4, gaze: t < wt('s4', 12) ? [.7, -.7] : t < wt('s4', 21) ? [-.7, -.6] : [-.6, -.3], expr: states(t, [[0, 'curious'], [wt('s4', 12), 'pleased'], [wt('s4', 21), 'unsure']]), armL: states(t, [[0, 'rest'], [wt('s4', 14) - .2, 'point'], [wt('s4', 20), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 180, 8000, 2400, C.grassD, .35); blob(-620, 260, 130, 60, C.rock, 460, .8); grassTufts(200, 10, 13, '#4F7D34'); blob(580, 250, 120, 54, C.rock, 461, .8);
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 311', C.white, C.navy, -.02, 92], ['Second Language', C.ink, C.gold, .02, 64], ['Testing', C.white, C.teal, -.015, 70]];
function openTitle(t) {
  const out = eo(seg(t, VO.s1 - .5, VO.s1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  TITLE.forEach(([txt, ink, bg, rot, sz], i) => { const y = [420, 560, 690][i];
    const s = SPR.card(t, .12 + i * .16); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540, y + dy); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { meadow: meadowScene, gauge: gaugeScene, pillars: pillarsScene, shelter: shelterScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'slide') P.slide(M, A, B, u, -1, true);
    else if (tr.kind === 'drop') { const c = gaugeCam(tr.t0), [x, y] = scr(c, GX + 60, TRUE); P.shapeIris(M, A, B, u, () => { const p = new Path2D(); p.moveTo(0, -60); p.quadraticCurveTo(40, -10, 40, 20); p.arc(0, 20, 40, 0, Math.PI); p.quadraticCurveTo(-40, -10, 0, -60); p.closePath(); return p; }, x, y, 1, 18); }
    else if (tr.kind === 'fold') P.fold(M, A, B, u);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .2); P.grain(M, .2);
  if (!POSTER && t < VO.s1) openTitle(t);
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
  const y0 = 210 - (POSTER ? 0 : (1 - eo(a)) * 90), k = POSTER ? 1 : SPR.text(t - TSTART(), 0);
  M.globalAlpha = POSTER ? 1 : Math.min(1, a * 3);
  M.fillStyle = C.cream; M.fillRect(0, y0 - 40, W, 830); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 790, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.navy; M.fillText('COURSES · SLS 311', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Second Language', y0 + 130, C.white, C.navy, -.03, 64], ['Testing', y0 + 245, C.white, C.teal, .02, 66]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: “Covers how', 'achievement and proficiency in second language', 'learning are measured and evaluated.”', '', 'To see when SLS 311 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 311 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: VO.s1 - .5, type: 'title' });
EV.push({ t: wt('s1', 4) - .3, type: 'stream', d: 1.0, pan: -.5 }, { t: wt('s1', 6) - .3, type: 'servo', d: .6, pitch: 1.0, pan: -.3 }, { t: wt('s1', 12) - .4, type: 'pencil', d: 1.0, pan: .3 }, { t: wt('s1', 14) - .1, type: 'stamp', pan: .3 });
EV.push({ t: TR[0].t0, type: 'whip', d: .5, pan: 0 });
DOTS.forEach(([w, pts]) => pts.forEach((p, j) => EV.push({ t: wt('s2', w) - .1 + j * .12, type: 'dot', i: j, n: pts.length, pan: .1 })));
EV.push({ t: wt('s2', 22) - .3, type: 'wobble', d: .9, pan: 0 }, { t: wt('s2', 24) - .2, type: 'grow', d: .8, pan: 0 });
EV.push({ t: TR[1].t0, type: 'splash', pan: 0 });
EV.push({ t: VO.s3 + .3, type: 'toss', pan: -.3 }, { t: wt('s3', 3), type: 'drop', pan: -.4 }, { t: wt('s3', 12) - .3, type: 'paper', pan: -.1 }, { t: wt('s3', 14) - .3, type: 'grow', d: .5, pan: .2 }, { t: wt('s3', 15) - .1, type: 'land', pan: 0 }, { t: wt('s3', 17) - .2, type: 'pop', pan: 0 }, { t: wt('s3', 19) - .2, type: 'flap', pan: .2 }, { t: wt('s3', 23) - .1, type: 'ding', pan: .3 });
EV.push({ t: TR[2].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('s4', 1) - .3, type: 'stream', d: 1.4, pan: .2 }, { t: wt('s4', 12) - .2, type: 'grow', d: 1.6, pan: .1 }, { t: wt('s4', 21) - .2, type: 'tear', d: .6, pan: -.3 }, { t: wt('s4', 27) - .2, type: 'pop', pan: -.3 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
