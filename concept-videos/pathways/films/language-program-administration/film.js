// Language program administration (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// Its world is a theatre, because an administrator keeps the whole show running: the stage seen from the stalls with a
// classroom set on it, the backstage call board, the box office, a dressing room with a bulb-lit mirror, the iron ladder up to
// the fly gallery (teacher to director, drawn as icons), the empty house from the stage, and an open-air campus amphitheatre in
// daylight. Boards, charts and spreadsheets carry shapes and lines, never words; no real school or program is shown.
// Scene changes (new to the series in this order): stage curtains close and open, a sign swings down on its hinge, the camera
// pushes through the box-office window, a vertical slide up the ladder, a spotlight iris, and theatre doors swinging open.
// The title is shown in silence first; the end title's note sits on an opaque panel over open sky.
import { clamp, lerp, seg, eio, eo, h1, states, onTwos } from './kit/util.js';
import { camAt, handheld, layer, makeCanvas, iris } from './kit/camera.js';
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

// ───────── timing (the gap before a1 holds the silent title)
const GAP = { a1: 1.3, a2: .22, a3: .22, a4: .22, a5: .22, a6: .22, a7: .22 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 'a7';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'stage', b: 'back', kind: 'curtain', t0: VO.a2 - .55, d: .9 },
  { a: 'back', b: 'box', kind: 'hinge', t0: VO.a3 - .5, d: .75 },
  { a: 'box', b: 'dress', kind: 'zoom', t0: VO.a4 - .5, d: .75 },
  { a: 'dress', b: 'ladder', kind: 'vslide', t0: VO.a5 - .45, d: .6 },
  { a: 'ladder', b: 'house', kind: 'spot', t0: VO.a6 - .5, d: .75 },
  { a: 'house', b: 'amphi', kind: 'barn', t0: VO.a7 - .5, d: .75 },
];
const SCENE_AT = t => { let s = 'stage'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;

// palette: a theatre. velvet red, gold, plum, warm boards, cream, lamp yellow, stage black, sage
const C = { cream: '#F6EEDD', red: '#B3343C', redD: '#7E1F2A', gold: '#E2B248', goldD: '#B4862A', plum: '#4A2E4F', plumD: '#331F38', board: '#B07A4C', boardD: '#83552F',
  ink: '#2B2238', white: '#FFFBF1', lamp: '#FFE28A', black: '#2A2430', sage: '#8DB08A', sageD: '#5E8A5F', sky: '#BFE0EA', stone: '#D9CBB2', stoneD: '#B9A88A', teal: '#2C8B83', coral: '#E9765B' };
const ACC = { R: '#B0302E', T: '#1E7A72', P: '#7E4E8C' };
const CAP = {
  a1: [[3, 2, 2, 3], { 2: ACC.P, 6: ACC.T, 7: ACC.T, 9: ACC.R }],
  a2: [[3, 2, 2, 4, 4, 3], { 1: ACC.T, 3: ACC.T, 6: ACC.T, 8: ACC.P, 10: ACC.P, 13: ACC.R, 16: ACC.T }],
  a3: [[4, 4, 3], { 0: ACC.P, 5: ACC.R, 7: ACC.R, 10: ACC.T }],
  a4: [[4, 4, 3, 4, 4], { 5: ACC.P, 7: ACC.P, 8: ACC.T, 9: ACC.T, 10: ACC.T, 13: ACC.P, 15: ACC.R, 16: ACC.R }],
  a5: [[3, 3, 5, 3, 4], { 0: ACC.T, 3: ACC.P, 8: ACC.R, 9: ACC.R, 14: ACC.T, 17: ACC.P }],
  a6: [[2, 4, 3, 2], { 1: ACC.R, 5: ACC.R, 7: ACC.R, 9: ACC.T, 10: ACC.T }],
  a7: [[2, 4, 4, 3, 3], { 1: ACC.T, 6: ACC.P, 11: ACC.P, 14: ACC.R, 15: ACC.R }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F'];
const HAIR = ['#2A1A14', '#5A3A22', '#1C1310', '#3B3040', '#7A4A2A', '#8E8199', '#2A1A14'];
function extra(x, y, s, i, top, t = 0, look = 0) {
  const bob = Math.sin(Math.floor(t * 12) / 12 * 2.4 + i) * 3;
  g().save(); g().translate(x, y + bob); g().scale(s, s);
  blob(0, -150, 94, 150, top, 90 + i, 1); cut(-30, -318, 60, 40, 14, SKIN[i % 7], 92 + i, .4, 0, 0);
  blob(0, -380, 62, 70, SKIN[i % 7], 93 + i, 1); blob(look * 6, -426, 66, 34, HAIR[i % 7], 94 + i, .5, 0);
  g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 10, -382, 6.5, 0, 6.3); g().arc(20 + look * 10, -382, 6.5, 0, 6.3); g().fill();
  g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 8, -358, 12, .3, Math.PI - .3); g().stroke();
  g().restore();
}
// a head and shoulders seen from behind (an audience member in a seat)
function backHead(x, y, s, i) { g().save(); g().translate(x, y); g().scale(s, s); blob(0, 0, 80, 50, ['#4E6E9A', C.coral, C.sageD, '#8E6AA8', C.goldD][i % 5], 300 + i, .8); blob(0, -70, 50, 56, HAIR[i % 7], 310 + i, .8); g().restore(); }
// a row of theatre seats (seen from behind), red velvet with gold numbers left off
function seatRow(x0, y, n, gap, s, k = 0, col = C.red, colD = C.redD) {
  for (let i = 0; i < n; i++) { g().save(); g().translate(x0 + i * gap, y); g().scale(s, s); cut(-80, -170, 160, 170, 40, col, k + i, 1.1); cut(-70, -150, 140, 30, 14, colD, 0, .2, 0, 0); cut(-92, -10, 184, 30, 10, colD, k + i + 30, .8); g().restore(); }
}
function coin(x, y, r = 22) { blob(x, y, r, r * .9, C.gold, 7 + x, .5, 0); g().strokeStyle = C.goldD; g().lineWidth = 4; g().beginPath(); g().arc(x, y, r * .6, 0, 6.3); g().stroke(); }
function eye(x, y, s) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); const p = new Path2D(); p.moveTo(-60, 0); p.quadraticCurveTo(0, -50, 60, 0); p.quadraticCurveTo(0, 50, -60, 0); P.cutPath(p, C.white, .5, 0); blob(0, 0, 20, 20, C.teal, 1, 0, 0); g().fillStyle = C.ink; g().beginPath(); g().arc(0, 0, 9, 0, 6.3); g().fill(); g().restore(); }
function seal(x, y, s, col = C.gold) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); const p = new Path2D(); for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283, r = i % 2 ? 46 : 56; i ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(r, 0); } p.closePath(); P.cutPath(p, col, .6, 0); blob(0, 0, 30, 30, C.goldD, 2, 0, 0); cut(-30, 40, 22, 60, 4, C.red, 0, .3, .3, 0); cut(8, 40, 22, 60, 4, C.red, 0, .3, -.3, 0); g().restore(); }
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function spotBeam(x, y, w, a = .25) { g().save(); g().globalAlpha = a; const p = new Path2D(); p.moveTo(x - 40, y - 1400); p.lineTo(x + 40, y - 1400); p.lineTo(x + w / 2, y); p.lineTo(x - w / 2, y); p.closePath(); g().fillStyle = C.lamp; g().fill(p); g().globalAlpha = a * 1.4; g().beginPath(); g().ellipse(x, y, w / 2, 40, 0, 0, 6.3); g().fill(); g().restore(); }

// ───────── 0. the stage seen from the stalls: a classroom set; on "staffed" a teacher, "enrolled" students, "solvent" a cash box
function stageCam(t) { return handheld(camAt(t, [[0, 0, -60, .97], [VO.a1, 0, -70, 1.0], [wt('a1', 7), 20, -90, 1.04], [TR[0].t0 + .5, 0, -100, 1.07]]), t, .6); }
function stageScene(t) {
  const cam = stageCam(t);
  P.ground(cam, C.plum, .6); layer(g(), cam, W, FY, 1);
  band(-4000, -3000, 8000, 3000, C.plumD, .4);
  // the proscenium arch and the open curtains
  cut(-640, -1620, 1280, 140, 30, C.gold, 1, 1.2); for (const s of [-1, 1]) { cut(s < 0 ? -680 : 560, -1560, 120, 1560, 20, C.gold, 2, 1.1); const p = new Path2D(); const x = s * 560; p.moveTo(x, -1480); p.lineTo(x - s * 240, -1480); p.quadraticCurveTo(x - s * 120, -800, x - s * 40, 0); p.lineTo(x, 0); p.closePath(); P.cutPath(p, C.red, 1, .3); }
  const p = new Path2D(); p.moveTo(-560, -1480); p.lineTo(560, -1480); p.lineTo(560, -1380); for (let i = 7; i >= 0; i--) p.quadraticCurveTo(-560 + (i + .5) * 140, -1310, -560 + i * 140, -1380); p.closePath(); P.cutPath(p, C.redD, .8, .3);
  band(-560, -1380, 1120, 1380, '#E9D7B8', .4); band(-560, -40, 1120, 40, C.boardD, .4);
  // a painted backdrop (hills and a window), hanging stage lamps, and the classroom set: a board and three desks
  band(-560, -1380, 1120, 600, '#D8E6E0', .4); for (let i = 0; i < 3; i++) blob(-380 + i * 380, -800, 300, 120, ['#A9C9A0', '#93B88B', '#A9C9A0'][i], 15 + i, .2, .2);
  for (let i = 0; i < 4; i++) { const x = -390 + i * 260; g().strokeStyle = C.black; g().lineWidth = 5; g().beginPath(); g().moveTo(x, -1480); g().lineTo(x, -1330); g().stroke(); const lp = new Path2D(); lp.moveTo(x - 40, -1290); lp.lineTo(x + 40, -1290); lp.lineTo(x + 24, -1340); lp.lineTo(x - 24, -1340); lp.closePath(); P.cutPath(lp, C.black, .5, 0); blob(x, -1288, 22, 10, C.lamp, 0, 0, 0); }
  cut(-360, -960, 440, 280, 12, C.sageD, 10, 1); g().fillStyle = 'rgba(255,251,241,.5)'; g().fillRect(-320, -890, 160, 10); g().fillRect(-320, -850, 240, 10); g().fillRect(-320, -810, 120, 10);
  const staffed = SPR.card(t, wt('a1', 6) - .25), enr = (i) => SPR.body(t, wt('a1', 7) - .2 + i * .12), solv = SPR.card(t, wt('a1', 9) - .2);
  spotBeam(-120, 0, 420, .22 * staffed);
  if (staffed > 0) person('colleague', { x: -120, y: lerp(60, 0, staffed), s: .9, turn: .3, gaze: [.7, .1], expr: states(t, [[0, 'neutral'], [wt('a1', 7), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('a1', 6), 'present']]), noShadow: true }, t);
  for (let i = 0; i < 3; i++) { const x = 160 + i * 140, e = enr(i); if (e > 0) extra(x, lerp(80, -60, clamp(e)), .52, i + 2, [C.teal, C.coral, '#8E6AA8'][i], t, -.6); cut(x - 70, -150, 140, 22, 6, C.board, 20 + i, .8); cut(x - 60, -128, 14, 128, 4, C.boardD, 0, .4, 0, 0); cut(x + 46, -128, 14, 128, 4, C.boardD, 0, .4, 0, 0); }
  // the administrator in the wings with a clipboard, a cash box at her feet
  person('mentor', { x: -370, y: 0, s: .9, turn: .45, gaze: t < wt('a1', 9) ? [.8, -.2] : [.3, .6], expr: states(t, [[0, 'curious'], [wt('a1', 9), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('a1', 5), 'point'], [wt('a1', 8), 'rest']]), armR: 'hold', prop: { type: 'paper', hand: 'R' }, noShadow: true }, t);
  if (solv > 0) { g().save(); g().translate(-230, -20); g().scale(solv, solv); cut(-70, -80, 140, 80, 10, C.goldD, 30, 1); cut(-70, -96, 140, 26, 8, C.gold, 31, .6); for (let i = 0; i < 4; i++) coin(-36 + i * 24, -110 - (i % 2) * 14, 16); g().restore(); }
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 60, 8000, 2400, C.plumD, .4); for (let i = 0; i < 5; i++) backHead(-640 + i * 330 + (i % 2) * 40, 230, .95, i); seatRow(-920, 330, 7, 300, 1.05, 40);
  return cam;
}

// ───────── 1. backstage: the call board fills verb by verb
const BD = { x: 0, y: -1090 };
function backCam(t) { return handheld(camAt(t, [[TR[0].t0, 0, -140, 1.08], [wt('a2', 6), -30, -120, 1.04], [wt('a2', 13), 20, -110, 1.02], [TR[1].t0 + .3, 40, -120, 1.05]]), t, .6); }
function backScene(t) {
  const cam = backCam(t);
  P.ground(cam, '#3B3442', .6); layer(g(), cam, W, FY, 1);
  band(-4000, -3000, 8000, 3000, '#4A4352', .35); for (let i = -10; i < 10; i++) cut(i * 160, -3000, 8, 3000, 0, '#3E3846', 0, 0, 0, 0);
  // ropes and sandbags on the left
  for (let i = 0; i < 4; i++) { g().strokeStyle = '#C9B48A'; g().lineWidth = 8; g().beginPath(); g().moveTo(-700 + i * 50, -2400); g().lineTo(-700 + i * 50, -420 - i * 60); g().stroke(); blob(-700 + i * 50, -380 - i * 60, 30, 40, '#A88E62', 50 + i, .7, 0); }
  // the call board (cork in a black frame)
  g().save(); g().translate(0, 330); cut(-470, -1440, 940, 700, 16, C.black, 60, 1.2); cut(-450, -1420, 900, 660, 10, '#C99A64', 61, .3);
  const B = k => SPR.card(t, wt('a2', k) - .2);
  // hire: a staff column gains a new person card
  for (let i = 0; i < 3; i++) { const s = i < 2 ? 1 : B(1); if (s <= 0) continue; g().save(); g().translate(-380, -1330 + i * 120); g().scale(s, s); cut(-40, -48, 80, 96, 8, C.white, 70 + i, .5); blob(0, -14, 16, 16, [C.teal, C.coral, '#8E6AA8'][i], 0, 0, 0); blob(0, 26, 26, 14, [C.teal, C.coral, '#8E6AA8'][i], 0, 0, 0); g().restore(); }
  // observe: an eye over a little class
  eye(-200, -1340, B(3) * .9);
  // schedules: a grid fills in
  const sc = seg(t, wt('a2', 5) - .1, wt('a2', 6) + .5);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const k = r * 5 + c, on = sc * 20 > k; cut(-90 + c * 64, -1390 + r * 60, 56, 50, 6, on ? [C.teal, C.gold, C.coral, C.sage, '#8E6AA8'][(r + c * 2) % 5] : 'rgba(255,251,241,.7)', 80 + k, .2, 0, 0); }
  // curriculum: three stacked books; placement: tokens drop into three slots by size
  const cb = B(8); if (cb > 0) { g().save(); g().translate(310, -1290); g().scale(cb, cb); for (let i = 0; i < 3; i++) cut(-70 + i * 6, -40 - i * 34, 140 - i * 12, 30, 6, [C.red, C.teal, C.gold][i], 100 + i, .6); g().restore(); }
  const pl = B(10); if (pl > 0) { for (let i = 0; i < 3; i++) { cut(200 + i * 80, -1070, 60, 90, 8, '#8A6A44', 110 + i, .3); const d = clamp((t - wt('a2', 10) - i * .15) / .4); blob(230 + i * 80, lerp(-1220, -1050, eio(d)), 10 + i * 6, 10 + i * 6, [C.coral, C.teal, '#8E6AA8'][i], 0, .3, 0); } }
  // accreditation reviews: a seal is pressed onto a report
  P.sheet(-260, -930, 200, 150, -.05, B(11), 120, 4, 1); seal(-190, -900, SPR.card(t, wt('a2', 13)) * .8);
  // recruit students: paper planes fly off the board to the right
  const rf = seg(t, wt('a2', 16) - .2, wt('a2', 17) + .9);
  if (rf > 0) for (let i = 0; i < 3; i++) { const u = clamp(rf * 1.4 - i * .2); if (u <= 0) continue; g().save(); g().translate(lerp(80, 820, eo(u)), lerp(-900, -1250 - i * 120, eo(u)) + Math.sin(u * 6 + i) * 20); g().rotate(-.25); const pp = new Path2D(); pp.moveTo(-50, -20); pp.lineTo(60, 0); pp.lineTo(-50, 24); pp.lineTo(-30, 0); pp.closePath(); P.cutPath(pp, C.white, .6, 0); g().restore(); }
  g().restore();
  person('mentor', { x: 380, y: 0, s: .96, turn: -.4, gaze: t < wt('a2', 9) ? [-.7, -.7] : [-.5, -.8], expr: states(t, [[0, 'curious'], [wt('a2', 13), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('a2', 1), 'present'], [wt('a2', 4), 'point'], [wt('a2', 8), 'raise'], [wt('a2', 12), 'present'], [wt('a2', 16), 'point']]), armR: 'hold', prop: { type: 'paper', hand: 'R' }, noShadow: true }, t);
  const hi = SPR.body(t, wt('a2', 1) - .4);
  person('colleague', { x: lerp(-760, -300, clamp(hi)), y: 0, s: .98, turn: .45, walk: { ph: t * 9, amt: clamp(1 - Math.abs(hi - .5) * 2) }, gaze: [.8, -.4], expr: states(t, [[0, 'neutral'], [wt('a2', 2), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('a2', 1) + .2, 'wave'], [wt('a2', 3), 'rest']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 40, 8000, 2400, '#2F2A36', .4);
  // a costume rack and road cases in the near layer
  cut(-820, 120, 420, 230, 16, '#5A5068', 130, 1.2); cut(-800, 140, 380, 18, 4, C.gold, 0, .2, 0, 0); cut(380, 150, 460, 200, 16, '#5A5068', 131, 1.2); for (const x of [-760, -480, 440, 780]) blob(x, 360, 22, 22, C.black, 132, .5, 0);
  P.mug(-80, 160, .9, C.gold, 133);
  return cam;
}

// ───────── 2. the box office: enrollment fills a seat chart, money stacks up, the teaching corner stays small
const WIN = { x: 0, y: -1060 };
function boxCam(t) { return handheld(camAt(t, [[TR[1].t0, -30, -130, 1.06], [wt('a3', 6), 0, -120, 1.04], [TR[2].t0 + .3, 0, -140, 1.1]]), t, .6); }
function boxScene(t) {
  const cam = boxCam(t);
  P.ground(cam, '#E9C9A0', .6); layer(g(), cam, W, FY, 1);
  band(-4000, -3000, 8000, 3000, '#7A2F3A', .35); for (let i = -12; i < 12; i++) cut(i * 120, -3000, 60, 3000, 0, '#86363F', 0, 0, 0, 0);
  // the booth: gold frame, an arched window, a marquee of bulbs
  cut(-480, -1640, 960, 1640, 30, C.gold, 200, 1.2); cut(-440, -1600, 880, 1560, 20, '#6A2430', 201, .4);
  for (let i = 0; i < 14; i++) { const on = (Math.floor(t * 4) + i) % 3 !== 0; blob(-390 + i * 60, -1560, 14, 14, on ? C.lamp : '#C9A860', 0, .3, 0); }
  const ap = new Path2D(); ap.moveTo(-300, -700); ap.lineTo(-300, -1150); ap.arc(0, -1150, 300, Math.PI, 0); ap.lineTo(300, -700); ap.closePath(); P.cutPath(ap, '#F5E6C4', .5, .2);
  // inside the window: the director with a ledger
  g().save(); g().clip(ap);
  // the seat chart: dots fill on "enrollment"
  const en = seg(t, wt('a3', 5) - .2, wt('a3', 5) + .8);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const k = r * 6 + c; blob(-250 + c * 32, -1090 + r * 34, 12, 12, en * 24 > k ? C.red : 'rgba(122,47,58,.25)', 0, 0, 0); }
  // the teaching corner: a small chalkboard, dimmer
  person('mentor', { x: 40, y: -560, s: .85, turn: 0, gaze: t < wt('a3', 8) ? [0, .5] : [.5, -.3], expr: states(t, [[0, 'curious'], [wt('a3', 7), 'unsure'], [wt('a3', 10), 'neutral']]), armL: states(t, [[0, 'type']]), armR: states(t, [[0, 'type'], [wt('a3', 9), 'think']]), noShadow: true }, t);
  g().restore();
  g().strokeStyle = C.goldD; g().lineWidth = 14; g().stroke(ap);
  // the counter: ledger, coin stacks that rise on "money", and a tiny pointer for "pedagogy"
  cut(-460, -720, 920, 60, 12, C.boardD, 220, 1.1); cut(-440, -660, 880, 660, 10, C.board, 221, .7);
  P.sheet(-250, -760, 200, 70, -.04, 1, 222, 3, 1);
  const mo = seg(t, wt('a3', 7) - .2, wt('a3', 7) + 1.2);
  for (let s = 0; s < 3; s++) { const n = Math.floor(mo * (5 + s * 3)); for (let i = 0; i < n; i++) { const y = -740 - i * 12; blob(120 + s * 80, y, 30, 10, i % 2 ? C.gold : C.goldD, 0, .3, 0); } }
  // the time pie on the side wall: big slices for seats and money, a thin one for teaching
  const pie = SPR.card(t, wt('a3', 1) - .1);
  cut(150, -430, 170, 120, 10, C.sageD, 210, .6); g().fillStyle = 'rgba(255,251,241,.45)'; g().fillRect(176, -400, 90, 8); g().fillRect(176, -374, 60, 8);
  if (pie > 0) { g().save(); g().translate(-170, -390); g().scale(pie, pie); blob(0, 0, 130, 130, C.cream, 230, 1, 0);
    const sl = [[0, .42, C.red], [.42, .87, C.gold], [.87, 1, C.sage]]; const grow = eio(seg(t, wt('a3', 5) - .2, wt('a3', 10) + .3));
    for (const [a, b, col] of sl) { const A0 = -Math.PI / 2 + a * 6.283 * grow, A1 = -Math.PI / 2 + b * 6.283 * grow; g().fillStyle = col; g().beginPath(); g().moveTo(0, 0); g().arc(0, 0, 112, A0, A1); g().closePath(); g().fill(); }
    g().restore(); }
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 40, 8000, 2400, '#5E2430', .4);
  // a queue rope on brass posts and the backs of two people in line
  for (let i = 0; i < 4; i++) { const x = -840 + i * 560; cut(x - 18, -60, 36, 300, 14, C.goldD, 240 + i, 1); blob(x, -60, 30, 30, C.gold, 244 + i, .4, 0); }
  g().strokeStyle = C.red; g().lineWidth = 16; g().beginPath(); for (let i = 0; i < 3; i++) { const x = -840 + i * 560; g().moveTo(x, -40); g().quadraticCurveTo(x + 280, 40, x + 560, -40); } g().stroke();
  backHead(-500, 330, 1.25, 1); backHead(560, 360, 1.3, 3);
  return cam;
}

// ───────── 3. a dressing room: three graduate hoods on the rail; posters of past seasons for years of teaching
function dressCam(t) { return handheld(camAt(t, [[TR[2].t0, 40, -140, 1.1], [wt('a4', 8), 0, -120, 1.04], [TR[3].t0 + .3, -20, -170, 1.02]]), t, .6); }
function hood(x, y, s, stripe, k) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = '#6B5A4A'; g().lineWidth = 6; g().beginPath(); g().moveTo(0, -150); g().lineTo(-10, -128); g().stroke(); const p = new Path2D(); p.moveTo(-70, -120); p.lineTo(70, -120); p.quadraticCurveTo(80, 40, 0, 120); p.quadraticCurveTo(-80, 40, -70, -120); P.cutPath(p, C.black, .8, .2); const q = new Path2D(); q.moveTo(-50, -100); q.lineTo(50, -100); q.quadraticCurveTo(54, 10, 0, 80); q.quadraticCurveTo(-54, 10, -50, -100); P.cutPath(q, stripe, .3, 0); cut(-70, -128, 140, 22, 8, C.cream, k, .3, 0, 0); g().restore(); }
function dressScene(t) {
  const cam = dressCam(t);
  P.ground(cam, '#F2D6C8', .6); layer(g(), cam, W, FY, 1);
  band(-4000, -3000, 8000, 3000, '#E8C4B4', .4); for (let i = -12; i < 12; i++) cut(i * 140, -3000, 4, 3000, 0, '#D8AE9E', 0, 0, 0, 0);
  // the mirror with bulbs
  cut(-540, -1110, 400, 520, 20, C.boardD, 300, 1.1); cut(-515, -1085, 350, 470, 12, '#CFE3E8', 301, .2); g().fillStyle = 'rgba(255,255,255,.35)'; g().beginPath(); g().moveTo(-490, -1060); g().lineTo(-420, -1060); g().lineTo(-500, -880); g().closePath(); g().fill();
  for (let i = 0; i < 5; i++) blob(-520 + i * 90, -1130, 16, 16, C.lamp, 0, .4, 0); for (let i = 0; i < 5; i++) { blob(-560, -1040 + i * 100, 16, 16, C.lamp, 0, .4, 0); blob(-120, -1040 + i * 100, 16, 16, C.lamp, 0, .4, 0); }
  cut(-600, -560, 520, 44, 10, C.board, 302, 1); P.mug(-200, -560, .6, C.teal, 303);
  // the rail with three hoods: TESOL, Second Language Studies, applied linguistics (stripe colours only)
  cut(90, -1060, 440, 22, 8, '#8A8A96', 310, .8); cut(90, -1060, 22, 1060, 8, '#8A8A96', 311, .8); cut(508, -1060, 22, 1060, 8, '#8A8A96', 312, .8);
  [[180, 7, C.teal], [310, 8, C.gold], [440, 12, '#8E6AA8']].forEach(([x, w, col], i) => hood(x, -880, SPR.card(t, wt('a4', w) - .25) * .8, col, 320 + i));
  // several years of teaching: posters of past seasons appear along the top of the wall
  for (let i = 0; i < 5; i++) { const s = SPR.card(t, wt('a4', 15) - .2 + i * .13); if (s <= 0) continue; g().save(); g().translate(-420 + i * 210, -1490); g().rotate((h1(i) - .5) * .1); g().scale(s, s); cut(-80, -100, 160, 200, 6, [C.white, '#FFF1CC', '#E6F2EA', '#F6E0E4', '#E8E2F2'][i], 330 + i, .7); cut(-50, -70, 100, 60, 6, C.sageD, 0, .2, 0, 0); g().fillStyle = 'rgba(255,251,241,.6)'; g().fillRect(-36, -54, 50, 6); g().fillStyle = 'rgba(43,34,56,.45)'; g().fillRect(-50, 10, 100, 8); g().fillRect(-50, 30, 70, 8); P.pin(0, -86, C.red); g().restore(); }
  person('colleague', { x: -20, y: 0, s: .98, turn: .3, gaze: t < wt('a4', 14) ? [.7, -.6] : [-.2, -.9], expr: states(t, [[0, 'curious'], [wt('a4', 8), 'pleased'], [wt('a4', 15), 'curious']]), armR: states(t, [[0, 'rest'], [wt('a4', 5), 'point'], [wt('a4', 13), 'rest']]), armL: states(t, [[0, 'rest'], [wt('a4', 14), 'raise'], [wt('a4', 18), 'rest']]), noShadow: true }, t);
  person('student', { x: -360, y: 20, s: .88, turn: .4, gaze: [.8, -.4], expr: states(t, [[0, 'neutral'], [wt('a4', 9), 'curious']]), armL: 'rest', armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 40, 8000, 2400, '#C79E8A', .4);
  cut(-560, 130, 420, 230, 18, '#7A4E6A', 340, 1.2); cut(-560, 120, 420, 40, 10, '#5E3A52', 341, .8); cut(-380, 180, 60, 40, 8, C.gold, 0, .3, 0, 0); P.books(-350, 120, .8, 342, [C.red, C.teal, C.gold]); P.plant(400, 150, 1, 343, C.gold, '#4E9A6B', '#357A52'); for (let i = 0; i < 2; i++) blob(80 + i * 90, 250, 40, 22, C.red, 344 + i, .6, 0);
  return cam;
}

// ───────── 4. the iron ladder to the fly gallery: a small school door at the foot, then rungs marked by icons up to the director's chair
const LAD = 110;
function ladderCam(t) { const u = eio(seg(t, wt('a5', 11) - .2, wt('a5', 17) + .6)), c = camAt(t, [[TR[3].t0, 0, -150, 1.0], [wt('a5', 10), 20, -130, 1.05]]); return handheld({ x: c.x + 40 * u, y: c.y - 1110 * u, z: c.z - .05 * u, r: 0 }, t, .6); }
function icon(kind, x, y, s) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); blob(0, 0, 62, 62, C.cream, 3, .8, 0);
  if (kind === 0) { cut(-34, -24, 68, 46, 6, C.sageD, 0, .3, 0, 0); cut(-14, 26, 28, 8, 3, C.white, 0, 0, 0, 0); }
  else if (kind === 1) { cut(-26, -34, 52, 66, 6, C.board, 0, .3, 0, 0); cut(-18, -22, 36, 44, 4, C.white, 0, 0, 0, 0); cut(-12, -42, 24, 12, 4, '#8A8A96', 0, 0, 0, 0); }
  else if (kind === 2) { g().strokeStyle = C.goldD; g().lineWidth = 8; for (const d of [-10, 12]) { g().beginPath(); g().arc(d, -14, 12, 0, 6.3); g().moveTo(d, -2); g().lineTo(d, 30); g().lineTo(d + 10, 30); g().stroke(); } }
  else { cut(-30, -36, 60, 20, 4, C.red, 0, .3, 0, 0); cut(-30, 2, 60, 12, 4, C.red, 0, .3, 0, 0); g().strokeStyle = C.boardD; g().lineWidth = 7; g().beginPath(); g().moveTo(-26, -16); g().lineTo(26, 40); g().moveTo(26, -16); g().lineTo(-26, 40); g().stroke(); }
  g().restore(); }
function ladderScene(t) {
  const cam = ladderCam(t);
  P.ground(cam, '#3E3A48', .6); layer(g(), cam, W, FY, 1);
  band(-4000, -4000, 8000, 4000, '#46404F', .35); for (let i = -10; i < 10; i++) cut(i * 200, -4000, 10, 4000, 0, '#3A3542', 0, 0, 0, 0);
  // fly gallery platforms and battens
  for (let k = 1; k < 4; k++) { cut(-700, -k * 420 - 40, 760, 26, 6, '#6A6474', 400 + k, .8); for (let i = 0; i < 5; i++) { g().strokeStyle = '#6A6474'; g().lineWidth = 5; g().beginPath(); g().moveTo(-680 + i * 180, -k * 420 - 40); g().lineTo(-680 + i * 180, -k * 420 - 140); g().stroke(); } }
  // the ladder
  cut(LAD - 130, -1900, 24, 1900, 6, '#8C8C98', 410, 1); cut(LAD + 106, -1900, 24, 1900, 6, '#8C8C98', 411, 1); for (let i = 0; i < 18; i++) cut(LAD - 120, -100 - i * 104, 240, 14, 4, '#9C9CA8', 0, .4, 0, 0);
  // icons at the four rungs: chalkboard (teacher), clipboard (coordinator), keys (assistant director), director's chair
  const st = [wt('a5', 14), wt('a5', 15), wt('a5', 16), wt('a5', 17)];
  [[0, -200], [1, -620], [2, -1040], [3, -1460]].forEach(([k, y], i) => icon(k, LAD + 250, y, SPR.card(t, (i ? st[i] : wt('a5', 9)) - .2) * .95));
  // the small private school door at the foot
  const sd = SPR.card(t, wt('a5', 3) - .2);
  if (sd > 0) { g().save(); g().translate(-300, 0); g().scale(sd, sd); cut(-170, -420, 340, 420, 10, '#F2D6A8', 420, 1); const r = new Path2D(); r.moveTo(-200, -410); r.lineTo(0, -560); r.lineTo(200, -410); r.closePath(); P.cutPath(r, C.red, .8, .2); cut(-50, -220, 100, 220, 50, C.teal, 421, .5); blob(0, -490, 22, 22, C.gold, 0, .3, 0); cut(-140, -360, 70, 60, 8, C.sky, 0, .2, 0, 0); cut(70, -360, 70, 60, 8, C.sky, 0, .2, 0, 0); g().restore(); }
  // the student climbs: first step on "first step", then up as the camera tilts
  const up = eio(seg(t, wt('a5', 11), wt('a5', 17) + .5)), first = SPR.body(t, wt('a5', 9) - .3);
  const sy = -lerp(0, 110, clamp(first)) - up * 1100;
  person('student', { x: LAD, y: sy, s: .9, turn: t < wt('a5', 9) ? -.6 : 0, gaze: t < wt('a5', 9) ? [-.7, -.2] : [.3, -.9], expr: states(t, [[0, 'curious'], [wt('a5', 9), 'pleased']]),
    armL: t < wt('a5', 9) ? states(t, [[0, 'rest'], [wt('a5', 3), 'point']]) : 'raise', armR: t < wt('a5', 9) ? 'rest' : (Math.floor(t * 3) % 2 ? 'raise' : 'think'), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 40, 8000, 2400, '#2F2A36', .4); cut(-860, 100, 500, 220, 16, '#5A5068', 430, 1.2); for (let i = 0; i < 3; i++) blob(500 + i * 120, 220, 50, 70, '#A88E62', 431 + i, 1, 0);
  return cam;
}

// ───────── 5. the catch: the house from the stage; seats fill and empty as international enrollment rises and falls
function houseCam(t) { return handheld(camAt(t, [[TR[4].t0, 0, -160, 1.08], [wt('a6', 7), 0, -140, 1.03], [TR[5].t0 + .3, 0, -150, 1.06]]), t, .7); }
function houseScene(t) {
  const cam = houseCam(t);
  P.ground(cam, '#2E2436', .6); layer(g(), cam, W, FY, .8);
  // tiers of seats rising toward the back, and an exit sign without words (a green box)
  band(-4000, -3000, 8000, 3000, '#3A2E44', .35); cut(380, -1720, 140, 70, 8, C.sageD, 500, .6);
  const lvl = t < wt('a6', 5) ? 0 : t < wt('a6', 7) ? seg(t, wt('a6', 5) - .1, wt('a6', 5) + .6) : 1 - seg(t, wt('a6', 7) - .1, wt('a6', 7) + .8) * .8;
  for (let r = 0; r < 5; r++) { const y = -1550 + r * 240; for (let i = -4; i < 5; i++) { const x = i * 190 + (r % 2) * 95; const filled = h1(r * 17 + i * 3) < lvl * 1.05; cut(x - 70, y - 60, 140, 130, 34, C.red, 0, .5, 0, 0); if (filled) blob(x, y - 80, 40, 44, SKIN[(r + i + 9) % 7], 0, .4, 0); } }
  // paper planes arrive over the house on "international", fewer as it falls
  const pf = seg(t, wt('a6', 8) - .4, VEND('a6') + .4);
  for (let i = 0; i < 5; i++) { const u = clamp(pf * 1.6 - i * .22); if (u <= 0 || u >= 1 || (i > 2 && t > wt('a6', 10))) continue; g().save(); g().translate(lerp(-900, 900, u), -1700 + i * 60 + Math.sin(u * 7) * 30); g().rotate(.08); const pp = new Path2D(); pp.moveTo(-60, -22); pp.lineTo(70, 0); pp.lineTo(-60, 26); pp.lineTo(-36, 0); pp.closePath(); P.cutPath(pp, C.white, .6, 0); g().restore(); }
  layer(g(), cam, W, FY, 1);
  // the stage lip and footlights; the director at the edge
  band(-4000, -40, 8000, 2400, C.board, .4); cut(-4000, -60, 8000, 40, 6, C.boardD, 510, .8); for (let i = -6; i < 7; i++) blob(i * 160, -30, 26, 14, C.lamp, 0, .2, 0);
  spotBeam(-120, 0, 520, .12);
  person('mentor', { x: -120, y: 0, s: .98, turn: .1, gaze: t < wt('a6', 7) ? [.2, -.7] : [-.1, -.3], expr: states(t, [[0, 'neutral'], [wt('a6', 5), 'pleased'], [wt('a6', 7), 'unsure']]), armL: states(t, [[0, 'rest'], [wt('a6', 5), 'open'], [wt('a6', 8), 'rest']]), armR: states(t, [[0, 'rest'], [wt('a6', 8), 'think']]), noShadow: true }, t);
  person('colleague', { x: 330, y: 0, s: .96, turn: -.25, gaze: [-.4, -.6], expr: states(t, [[0, 'curious'], [wt('a6', 7), 'unsure']]), armL: 'rest', armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 80, 8000, 2400, '#1E1824', .3); for (let i = -6; i < 7; i++) { blob(i * 190, 130, 40, 26, '#E8D27A', 520 + i, .4, 0); }
  return cam;
}

// ───────── 6. first steps: an open-air campus amphitheatre in daylight; an evaluation project and a budget sheet
function amphiCam(t) { return handheld(camAt(t, [[TR[5].t0, 0, -140, 1.1], [wt('a7', 8), -20, -120, 1.05], [DUR, 30, -150, .98]]), t, .6); }
function amphiScene(t) {
  const cam = amphiCam(t);
  P.ground(cam, C.sky, .6); band(-4000, -3600, 8000, 3600, C.sky, .35); blob(420, -2000, 120, 120, '#FFE08A', 600, .2, .2);
  blob(-500, -1900, 170, 50, C.white, 601, .3, .2); blob(300, -1750, 130, 40, C.white, 602, .3, .2);
  layer(g(), cam, W, FY, .85);
  // the stone tiers of the amphitheatre in a curve, and trees behind
  for (let i = -4; i < 5; i++) { cut(i * 420 + 190, -1180, 28, 360, 8, '#7A5236', 610 + i, .8); blob(i * 420 + 204, -1280, 150, 130, i % 2 ? '#5E9C6A' : '#4C8458', 620 + i, .9); }
  for (let r = 0; r < 4; r++) { const y = -900 + r * 120, w = 1400 + r * 300; const p = new Path2D(); p.moveTo(-w, y); p.quadraticCurveTo(0, y + 160, w, y); p.lineTo(w, y + 80); p.quadraticCurveTo(0, y + 240, -w, y + 80); p.closePath(); P.cutPath(p, r % 2 ? C.stone : C.stoneD, .7, .3); }
  layer(g(), cam, W, FY, 1);
  band(-4000, -40, 8000, 2400, '#E8DCC2', .45);
  // the campus program's table, and the evaluation on an easel: a form with ticks and a bar chart
  // the campus program: a small pennant tent on the tiers
  { const tp = new Path2D(); tp.moveTo(-480, -560); tp.lineTo(-330, -800); tp.lineTo(-180, -560); tp.closePath(); P.cutPath(tp, C.teal, .8, .3); cut(-360, -660, 60, 100, 30, '#24736C', 0, .3, 0, 0); g().strokeStyle = C.boardD; g().lineWidth = 6; g().beginPath(); g().moveTo(-330, -800); g().lineTo(-330, -880); g().stroke(); const pf = new Path2D(); pf.moveTo(-330, -880); pf.lineTo(-270, -860); pf.lineTo(-330, -840); pf.closePath(); P.cutPath(pf, C.coral, .3, 0); }
  const ev = SPR.card(t, wt('a7', 6) - .2);
  cut(-170, -500, 14, 500, 6, C.boardD, 640, .7); cut(90, -500, 14, 500, 6, C.boardD, 641, .7);
  if (ev > 0) { g().save(); g().translate(-40, -760); g().scale(ev, ev); cut(-170, -200, 340, 380, 10, C.white, 642, 1);
    for (let i = 0; i < 3; i++) { g().strokeStyle = 'rgba(43,34,56,.5)'; g().lineWidth = 5; g().strokeRect(-140, -170 + i * 50, 26, 26); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-100, -162 + i * 50, 180 - i * 30, 10); if (t > wt('a7', 7) + i * .25) check(-127, -157 + i * 50, .5); }
    const gb = eio(seg(t, wt('a7', 10), wt('a7', 11) + .4)); for (let i = 0; i < 4; i++) cut(-130 + i * 70, 150 - (40 + i * 30) * gb, 50, (40 + i * 30) * gb, 4, [C.teal, C.gold, C.coral, '#8E6AA8'][i], 0, .2, 0, 0);
    g().restore(); }
  // basic budgeting: a spreadsheet grid on a clipboard and a jar of coins
  const bu = SPR.card(t, wt('a7', 14) - .2);
  if (bu > 0) { g().save(); g().translate(320, -1000); g().scale(bu, bu); g().rotate(.04); cut(-130, -110, 260, 220, 10, C.board, 650, 1); cut(-110, -90, 220, 180, 4, C.white, 651, .2);
    g().strokeStyle = 'rgba(43,34,56,.35)'; g().lineWidth = 3; for (let i = 1; i < 5; i++) { g().beginPath(); g().moveTo(-110, -90 + i * 36); g().lineTo(110, -90 + i * 36); g().stroke(); } for (let i = 1; i < 3; i++) { g().beginPath(); g().moveTo(-110 + i * 73, -90); g().lineTo(-110 + i * 73, 90); g().stroke(); }
    const fl = seg(t, wt('a7', 15), wt('a7', 15) + .9); for (let r = 0; r < 5; r++) if (fl * 5 > r) { g().fillStyle = r === 4 ? C.teal : 'rgba(43,34,56,.45)'; g().fillRect(48, -78 + r * 36, 50, 10); }
    g().restore(); }
  person('student', { x: 360, y: 0, s: .96, turn: -.35, gaze: t < wt('a7', 13) ? [-.8, -.5] : [.4, -.8], expr: states(t, [[0, 'curious'], [wt('a7', 8), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('a7', 6), 'present'], [wt('a7', 12), 'rest'], [wt('a7', 14), 'raise'], [VEND(LAST) + .2, 'rest']]), armR: states(t, [[0, 'hold'], [VEND(LAST) + .3, 'wave']]), prop: t < VEND(LAST) + .2 ? { type: 'paper', hand: 'R' } : null, noShadow: true }, t);
  person('mentor', { x: -330, y: 10, s: .9, turn: .3, gaze: [.6, -.4], expr: states(t, [[0, 'neutral'], [wt('a7', 11), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('a7', 11), 'open']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  for (let i = -3; i < 4; i++) blob(i * 380, 260, 260, 150, i % 2 ? '#5E9C6A' : '#6FAE78', 660 + i, 1); P.mug(-560, 150, .9, C.red, 670); P.books(580, 150, .9, 671, [C.teal, C.gold]);
  return cam;
}

// ───────── the silent opening title: two ticket-like strips
function openTitle(t) {
  const out = eo(seg(t, VO.a1 - .5, VO.a1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['Language program', 420, C.white, C.red, -.02, 84], ['administration', 545, C.ink, C.gold, .02, 84]].forEach(([txt, y, ink, bg, rot, sz], i) => {
    const s = SPR.card(t, .12 + i * .16); if (s <= 0) return;
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(s, s); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 90;
    cut(-w / 2, -sz * .74, w, sz * 1.44, 14, bg, 900 + i); M.fillStyle = 'rgba(255,251,241,.5)'; for (const sx of [-w / 2 + 18, w / 2 - 18]) { M.beginPath(); M.arc(sx, 0, 9, 0, 6.3); M.fill(); }
    M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { stage: stageScene, back: backScene, box: boxScene, dress: dressScene, ladder: ladderScene, house: houseScene, amphi: amphiScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'curtain') P.curtain(M, A, B, u);
    else if (tr.kind === 'hinge') P.hinge(M, A, B, u);
    else if (tr.kind === 'zoom') { const c = boxCam(tr.t0); P.zoomThrough(M, A, B, u, (WIN.x - c.x) * c.z + W / 2, (WIN.y - c.y) * c.z + FY, 7); }
    else if (tr.kind === 'vslide') P.slide(M, A, B, u, 1, true);
    else if (tr.kind === 'spot') { iris(M, A, B, u, W / 2, H * .42, 40, 'rgba(255,226,138,'); }
    else if (tr.kind === 'barn') P.barnDoor(M, A, B, u);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .24); P.grain(M, .2);
  if (!POSTER && t < VO.a1) openTitle(t);
  const te = POSTER ? 1 : eo(seg(t, VEND(LAST) + .3, VEND(LAST) + .9));
  P.QA.capDrawn = 0;
  if (te < .2 && !POSTER) {
    const c = drawCaptionsClean(M, t, CHUNKS, { y: CAPY, qa: capQA }); P.QA.capDrawn = capQA.drawn;
    if (c) P.QA.cap = { ...P.capRect(M, c, 504, CAPY), text: c.text };
  }
  if (te > 0) title(te);
}
function title(a) {
  M.save(); M.globalAlpha = a; M.setTransform(1, 0, 0, 1, 0, 0);
  const k = POSTER ? 1 : SPR.text(a * .6, 0), y0 = 250;
  // an opaque panel over open sky, so the note never sits on a prop
  M.fillStyle = POSTER ? C.cream : 'rgba(246,238,221,.97)'; M.fillRect(0, y0 - 40, W, 640); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 600, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.red; M.fillText('PATHWAYS · SERVE', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Language program', y0 + 140, C.white, C.red, -.03, 80], ['administration', y0 + 262, C.ink, C.gold, .02, 80]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, 14); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 32px Fraunces'; M.fillStyle = C.ink;
  ['In Hawaiʻi: the department runs the Hawaiʻi', 'English Language Program, a noncredit', 'intensive English program.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 44));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
for (let i = 0; i < 2; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: 0 });
EV.push({ t: VO.a1 - .5, type: 'title' }, { t: .2, type: 'dive', d: 2.2 });
EV.push({ t: wt('a1', 6) - .25, type: 'land', pan: -.2 }); for (let i = 0; i < 3; i++) EV.push({ t: wt('a1', 7) - .2 + i * .12, type: 'pop', pan: .2 + i * .1 }); EV.push({ t: wt('a1', 9) - .2, type: 'ding', pan: -.4 });
EV.push({ t: TR[0].t0, type: 'wipe', d: .9 });
EV.push({ t: wt('a2', 1) - .2, type: 'pop', pan: -.4 }, { t: wt('a2', 3) - .2, type: 'blink', pan: -.2 }, { t: wt('a2', 5), type: 'tick', pan: 0 }, { t: wt('a2', 5) + .3, type: 'tick', pan: .1 }, { t: wt('a2', 8) - .2, type: 'land', pan: .3 }, { t: wt('a2', 10), type: 'drop', pan: .3 }, { t: wt('a2', 13), type: 'stamp', pan: -.2 }, { t: wt('a2', 16), type: 'toss', pan: .4 });
EV.push({ t: TR[1].t0, type: 'flap', d: .75 });
EV.push({ t: wt('a3', 1) - .1, type: 'pop', pan: -.4 }, { t: wt('a3', 5) - .2, type: 'pencil', d: .8, pan: 0 }, { t: wt('a3', 7) - .2, type: 'stamp', pan: .2 });
EV.push({ t: TR[2].t0, type: 'zoom', d: .75 });
for (const w of [7, 8, 12]) EV.push({ t: wt('a4', w) - .25, type: 'pop', pan: .3 }); for (let i = 0; i < 5; i++) EV.push({ t: wt('a4', 15) - .2 + i * .13, type: 'paper', pan: -.4 + i * .2 });
EV.push({ t: TR[3].t0, type: 'whip', d: .6 });
EV.push({ t: wt('a5', 3) - .2, type: 'land', pan: -.3 }, { t: wt('a5', 9) - .3, type: 'step', pan: .2 }); for (let i = 0; i < 6; i++) EV.push({ t: wt('a5', 11) + i * .45, type: 'step', pan: .2 }); for (let i = 1; i < 4; i++) EV.push({ t: wt('a5', 14 + i) - .2, type: 'pop', pan: .4 });
EV.push({ t: TR[4].t0, type: 'grow', d: .75 });
EV.push({ t: wt('a6', 5) - .1, type: 'lift', pan: 0 }, { t: wt('a6', 8) - .3, type: 'toss', pan: -.3 });
EV.push({ t: TR[5].t0, type: 'split', d: .75 });
EV.push({ t: wt('a7', 6) - .2, type: 'land', pan: 0 }); for (let i = 0; i < 3; i++) EV.push({ t: wt('a7', 7) + i * .25, type: 'tick', pan: 0 }); EV.push({ t: wt('a7', 14) - .2, type: 'land', pan: .4 }, { t: wt('a7', 15), type: 'pencil', d: .9, pan: .4 });
EV.push({ t: VEND(LAST) + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
