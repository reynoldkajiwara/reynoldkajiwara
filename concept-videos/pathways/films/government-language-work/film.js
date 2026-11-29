// Government and defense language work (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a railway through snowy mountains. Three tracks leave one platform for the three kinds of job, a classroom carriage
// runs through the pines, a signal box at dusk holds the analysts, a warm terminus by the sea holds the teaching programme
// abroad, barrier gates close the tunnels of the pass, a coastal branch line opens for the one exception, a blizzard at a
// night halt carries the catch, and a rack railway climbs to a summit noticeboard. Languages are drawn as abstract marks,
// never words; no flag, seal or emblem of any real country or agency appears.
// Scene changes, in this order: a slide like a train leaving, carriage blinds, water rising, a hanging sign, a push into the
// tunnel, a snow flurry (new, kit/paper.js), barn doors. The title is shown in silence first; the end title's note sits on an
// opaque panel, and the noticeboard behind it is cleared before the title fades in.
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

// ───────── timing (the gap before g1 holds the silent title)
const GAP = { g1: 1.3, g2: .18, g3: .18, g4: .18, g5: .18, g6: .18, g7: .18 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 'g7';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'platform', b: 'carriage', kind: 'slide', t0: VO.g2 - .5, d: .7 },
  { a: 'carriage', b: 'signal', kind: 'blinds', t0: VO.g3 - .5, d: .7 },
  { a: 'signal', b: 'harbour', kind: 'wave', t0: wt('g3', 9) - .45, d: .75 },
  { a: 'harbour', b: 'pass', kind: 'hinge', t0: VO.g4 - .5, d: .8 },
  { a: 'pass', b: 'branch', kind: 'zoom', t0: VO.g5 - .5, d: .75 },
  { a: 'branch', b: 'night', kind: 'flurry', t0: VO.g6 - .5, d: .8 },
  { a: 'night', b: 'summit', kind: 'barn', t0: VO.g7 - .5, d: .75 },
];
const SCENE_AT = t => { let s = 'platform'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
// one long slow camera move per scene, never at rest
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { snow: '#F3F6FA', snowS: '#D8E1EE', dawn: '#F7D6C4', dawnT: '#C8D5EC', pine: '#2F5D50', pineL: '#3F7A66', iron: '#3F4456', ironL: '#6A7086',
  red: '#B8423A', redD: '#8A2C28', wood: '#9A6A44', woodD: '#6A4428', cream: '#F6EEDD', brass: '#D9A441', brassD: '#A9782A', ink: '#2B2238', white: '#FFFBF1',
  night: '#1E2846', nightD: '#141B33', sea: '#3E9BA8', seaD: '#2C7480', sand: '#F2D7A6', terra: '#C8664A', ochre: '#F2C879', blue: '#4E6FA8', blueD: '#34507F', teal: '#1E7A72', plum: '#6B4E8C' };
const ACC = { R: '#C0392B', T: '#1E7A72', B: '#2F55A0' };
const CAP = {
  g1: [[3, 6], { 2: ACC.B, 5: ACC.R }],
  g2: [[3, 4, 4, 4], { 0: ACC.B, 2: ACC.T, 12: ACC.R, 13: ACC.R, 14: ACC.R }],
  g3: [[4, 4, 4, 4], { 0: ACC.B, 3: ACC.B, 6: ACC.T, 11: ACC.B, 15: ACC.T }],
  g4: [[2, 3, 3, 2, 5], { 0: ACC.R, 4: ACC.R, 6: ACC.R, 7: ACC.R }],
  g5: [[4, 3, 3, 4, 3, 4, 3], { 6: ACC.T, 15: ACC.B, 16: ACC.B, 19: ACC.T, 22: ACC.T }],
  g6: [[2, 3, 4, 2, 5], { 1: ACC.R, 4: ACC.R, 8: ACC.B, 15: ACC.B }],
  g7: [[2, 3, 5, 3, 2], { 3: ACC.T, 6: ACC.T, 14: ACC.B }],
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
// abstract marks standing for language (never words)
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else if (kind === 'tick') { for (let i = 0; i < ww / 20; i++) g().fillRect(x + i * 20, yy - 10 + (i % 3) * 4, 6, 18 - (i % 3) * 4); }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
function card(x, y, s, col, k, draw, rot = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); cut(-90, -80, 180, 160, 12, col, k, .8); draw(); g().restore(); }
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function snowfall(t, n = 70, heavy = 1, x0 = -900, w = 1800, col = 'rgba(255,255,255,.92)') {
  g().save(); g().fillStyle = col;
  for (let i = 0; i < n; i++) { const sp = (70 + h1(i + 9) * 90) * heavy, y = ((h1(i + 50) * 2600 + t * sp) % 2600) - 2100, x = x0 + h1(i) * w + Math.sin(t * .7 + i) * 30 * heavy, r = 3 + h1(i + 3) * 6 * Math.min(1.6, heavy);
    g().beginPath(); g().arc(x, y, r, 0, 6.3); g().fill(); }
  g().restore();
}
function pine(x, y, s, k, col = C.pine, colL = C.pineL) {
  g().save(); g().translate(x, y); g().scale(s, s); cut(-14, -40, 28, 60, 4, C.woodD, k, .5, 0, 0);
  for (let i = 0; i < 3; i++) { const w = 150 - i * 36, yb = -30 - i * 70, p = new Path2D(); p.moveTo(-w, yb); p.lineTo(0, yb - 150); p.lineTo(w, yb); p.closePath(); P.cutPath(p, i % 2 ? colL : col, .6, .2);
    const q = new Path2D(); q.moveTo(-w * .42, yb - 88); q.lineTo(0, yb - 150); q.lineTo(w * .42, yb - 88); q.quadraticCurveTo(0, yb - 104, -w * .42, yb - 88); P.cutPath(q, C.snow, .2, 0); }
  g().restore();
}
function peaks(seed, y0, amp, col, cap = C.snow, n = 7, x0 = -2200, step = 640) {
  for (let i = 0; i < n; i++) { const x = x0 + i * step + h1(seed + i) * 200, h = amp * (.6 + .4 * h1(seed * 3 + i)), w = 520 + 200 * h1(seed + i * 7);
    const p = new Path2D(); p.moveTo(x - w, y0); p.lineTo(x, y0 - h); p.lineTo(x + w, y0); p.closePath(); P.cutPath(p, col, .5, .25);
    const q = new Path2D(); q.moveTo(x - w * .3, y0 - h * .7); q.lineTo(x, y0 - h); q.lineTo(x + w * .3, y0 - h * .7); q.lineTo(x + w * .12, y0 - h * .76); q.lineTo(x - w * .05, y0 - h * .68); q.closePath(); P.cutPath(q, cap, .2, 0); }
}
function rails(x0, x1, y, k = 0, col = C.iron) { for (let x = x0; x < x1; x += 70) cut(x, y - 10, 40, 26, 4, C.woodD, 0, .3, 0, 0); cut(x0, y - 16, x1 - x0, 9, 3, col, k, .4, 0, 0); cut(x0, y + 4, x1 - x0, 9, 3, col, k + 1, .4, 0, 0); }
// a small locomotive facing right; its side plaque carries an icon
function engine(x, y, s, col, colD, k, icon, t = 0) {
  g().save(); g().translate(x, y); g().scale(s, s);
  cut(-230, -210, 300, 150, 70, col, k, 1); cut(-230, -210, 60, 150, 20, colD, k + 1, .4); cut(40, -330, 170, 270, 14, colD, k + 2, 1); cut(70, -300, 110, 90, 10, '#F6E7B8', k + 3, .2);
  cut(-170, -290, 50, 90, 8, C.iron, k + 4, .6); cut(-180, -300, 70, 22, 6, C.ironL, k + 5, .4); cut(-250, -60, 480, 30, 8, C.iron, k + 6, .6);
  for (const wx of [-170, -60, 120]) { g().save(); g().translate(wx, -20); g().rotate(t * 2); blob(0, 0, 48, 48, C.iron, k + wx, .6, 0); cut(-6, -40, 12, 80, 4, C.ironL, 0, 0, 0, 0); g().restore(); }
  blob(-250, -160, 22, 22, C.ochre, k + 9, .4, 0);
  for (let i = 0; i < 3; i++) { const u = (t * .7 + i / 3) % 1; blob(-145 - u * 60, -320 - u * 200, 30 + u * 40, 24 + u * 30, `rgba(255,255,255,${.85 * (1 - u)})`, k + 20 + i, 0, 0); }
  if (icon) { blob(-80, -140, 52, 52, C.white, k + 7, .4, 0); icon(-80, -140); }
  g().restore();
}
// icons for the three kinds of job (no words)
const ICON = {
  board(x, y, s = 1) { g().save(); g().translate(x, y); g().scale(s, s); cut(-34, -26, 68, 46, 4, C.pine, 0, .2, 0, 0); g().strokeStyle = '#E9F2EA'; g().lineWidth = 4; g().beginPath(); g().moveTo(-24, -12); g().lineTo(8, -12); g().moveTo(-24, 2); g().lineTo(20, 2); g().stroke(); cut(-4, 20, 8, 14, 2, C.woodD, 0, 0, 0, 0); g().restore(); },
  phones(x, y, s = 1) { g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = C.ink; g().lineWidth = 8; g().lineCap = 'round'; g().beginPath(); g().arc(0, 4, 28, Math.PI, 0); g().stroke(); cut(-38, 0, 18, 30, 7, C.ink, 0, .2, 0, 0); cut(20, 0, 18, 30, 7, C.ink, 0, .2, 0, 0); g().restore(); },
  abroad(x, y, s = 1) { g().save(); g().translate(x, y); g().scale(s, s); cut(-32, -26, 30, 40, 4, C.white, 0, .2, 0, 0); cut(2, -26, 30, 40, 4, C.white, 0, .2, 0, 0); g().strokeStyle = C.blue; g().lineWidth = 3; g().strokeRect(-32, -26, 64, 40); g().strokeStyle = C.sea; g().lineWidth = 6; g().beginPath(); for (let i = 0; i <= 8; i++) { const xx = -34 + i * 8.5; i ? g().lineTo(xx, 26 + Math.sin(i * 1.6) * 4) : g().moveTo(xx, 26); } g().stroke(); g().restore(); },
};
// a headset drawn over a cast member's head (the cast has no headset prop)
function headset(a, s, tr = 0) {
  const R = (a.head[1] - a.top[1]) / s - 40; g().save(); g().translate(a.head[0], a.head[1]); g().scale(s, s); g().strokeStyle = '#2E3550'; g().lineWidth = 12; g().lineCap = 'round';
  g().beginPath(); g().ellipse(tr * 8, -4, R + 10, R + 12, 0, Math.PI * 1.05, Math.PI * 1.95); g().stroke();
  for (const sd of [-1, 1]) { const ex = sd * (R + 6) + tr * 14; if (sd * tr < -.25) continue; cut(ex - 15, -26, 30, 50, 12, '#2E3550', 0, .4, 0, 0); cut(ex - 8, -18, 16, 34, 8, C.teal, 0, 0, 0, 0); }
  g().restore();
}
function suitcase(x, y, s = 1, col = C.red, k = 0) { g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = C.woodD; g().lineWidth = 9; g().beginPath(); g().arc(0, 0, 18, Math.PI, 0); g().stroke(); cut(-62, 0, 124, 88, 12, col, k, .7); cut(-62, 36, 124, 10, 3, C.brassD, 0, 0, 0, 0); g().restore(); }

// ───────── 0. a snowy platform at dawn: three tracks leave for three kinds of job
const platformCam = glide('platform', [-30, -115, 1.0], [30, -125, 1.06]);
const PLAT = [[-400, C.teal, '#145A54', ICON.board, 5], [0, C.red, C.redD, ICON.phones, 6], [400, C.blue, C.blueD, ICON.abroad, 8]];
function platformScene(t) {
  const cam = platformCam(t);
  P.ground(cam, C.dawn, .5); layer(g(), cam, W, FY, .45);
  band(-5000, -5200, 10000, 2600, C.dawnT, .3); blob(320, -2300, 110, 110, '#FCE9B0', 1, .2, 0);
  peaks(3, -1500, 900, '#9FB2CF', C.snow, 8, -2600, 700);
  layer(g(), cam, W, FY, .75); peaks(9, -900, 520, '#7D93B5', C.snow, 9, -2400, 560); for (let i = 0; i < 12; i++) pine(-1700 + i * 300 + h1(i) * 80, -830, .55 + h1(i + 4) * .2, 10 + i, '#3A6658', '#4C7F6E');
  layer(g(), cam, W, FY, 1);
  band(-4000, -650, 8000, 4000, C.snow, .35);
  // three tracks fan out from the platform to the hills
  for (const [hx] of PLAT) { for (let k = 0; k < 9; k++) { const u = k / 8, y = lerp(-640, 40, u * u), x = lerp(hx, hx * .2, u * u), w = lerp(80, 320, u * u); cut(x - w / 2, y - 4, w, lerp(5, 16, u), 3, C.woodD, 0, .2, 0, 0); }
    for (const sd of [-1, 1]) { g().strokeStyle = C.iron; g().lineWidth = 6; g().beginPath(); g().moveTo(hx + sd * 30, -640); g().lineTo(hx * .2 + sd * 140, 40); g().stroke(); } }
  // the three engines wait; each one's icon pops on "three", "kinds", "job"
  PLAT.forEach(([x, col, colD, icon, w], i) => { const s = SPR.card(t, wt('g1', w) - .2); engine(x, -620, .42, col, colD, 30 + i * 10, s > 0 ? (ix, iy) => icon(ix, iy, 1.1 * Math.min(1.15, s)) : null, t); });
  snowfall(t, 50, .7);
  // the station roof edge and a hanging clock, high on the left
  cut(-700, -1700, 900, 120, 10, C.redD, 50, 1); for (let i = 0; i < 9; i++) cut(-690 + i * 100, -1590, 70, 40, 20, C.red, 51 + i, .5, 0, 0);
  person('mentor', { x: -330, y: 0, s: .92, turn: .35, gaze: t < wt('g1', 5) ? [.5, -.2] : [.3, -.9], expr: states(t, [[0, 'neutral'], [wt('g1', 6), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('g1', 5), 'point'], [VEND('g1') + .2, 'rest']]), noShadow: true }, t);
  const a = person('student', { x: 40, y: 0, s: .94, turn: .1, gaze: t < wt('g1', 4) ? [-.4, -.2] : [((Math.floor((t - wt('g1', 4)) * 1.6) % 3) - 1) * .8, -.9], expr: states(t, [[0, 'curious'], [wt('g1', 8), 'pleased']]), armL: 'rest', armR: 'hold', noShadow: true }, t);
  suitcase(a.handR[0] - 10, a.handR[1] + 4, .8, C.ochre, 60);
  person('colleague', { x: 380, y: 0, s: .94, turn: -.35, gaze: [-.6, -.4], expr: states(t, [[0, 'neutral'], [wt('g1', 7), 'curious']]), armL: states(t, [[0, 'rest'], [wt('g1', 6), 'raise'], [VEND('g1') + .3, 'rest']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 120, 8000, 2400, '#D7DEE8', .3); cut(-4000, 110, 8000, 22, 4, C.ochre, 70, .4, 0, 0);
  // near layer: a luggage trolley and a lamp post
  cut(-620, 60, 300, 26, 8, C.iron, 71, 1); suitcase(-540, -40, 1, C.blue, 72); suitcase(-420, -30, .9, C.red, 73); blob(-580, 100, 26, 26, C.iron, 74, .6, 0); blob(-360, 100, 26, 26, C.iron, 75, .6, 0);
  cut(520, -900, 24, 1100, 8, C.iron, 76, 1); blob(532, -930, 60, 44, '#FCE9B0', 77, .6, 0); cut(482, -990, 100, 30, 10, C.iron, 78, .6);
  return cam;
}

// ───────── 1. a classroom carriage through the pines: learners climb a ladder of levels to a set line
const carriageCam = glide('carriage', [30, -120, 1.07], [-30, -110, 1.02]);
function carriageScene(t) {
  const cam = carriageCam(t);
  P.ground(cam, '#C98F5A', .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 2100, C.cream, .4); band(-4000, -1100, 8000, 700, '#E9DCC2', .4); band(-4000, -400, 8000, 400, '#B07A4C', .4); band(-4000, -40, 8000, 2400, '#7A5A44', .4);
  // two windows: pines and snow rush past outside
  for (const [wx, ww] of [[-540, 300], [-200, 300]]) {
    g().save(); g().beginPath(); g().rect(wx, -1060, ww, 360); g().clip();
    band(wx, -1060, ww, 360, '#DCE6F2', .2); for (let i = 0; i < 8; i++) { const xx = ((i * 190 - t * 520) % 1520 + 1520) % 1520 - 600; pine(xx, -730, .7 + h1(i) * .3, 200 + i); }
    band(wx, -760, ww, 60, C.snow, .2); snowfall(t, 25, 1.4, wx, ww); g().restore();
    cut(wx - 14, -1074, ww + 28, 22, 8, C.woodD, 210, .8); cut(wx - 14, -712, ww + 28, 26, 8, C.woodD, 211, .8); cut(wx - 14, -1074, 18, 388, 6, C.woodD, 212, .6); cut(wx + ww - 4, -1074, 18, 388, 6, C.woodD, 213, .6);
  }
  // the board at the front of the carriage: a ladder of levels and a set line; three learner tokens climb to it
  cut(150, -1080, 380, 420, 14, C.woodD, 220, 1); cut(166, -1064, 348, 388, 8, C.pine, 221, .3);
  marks('block', 190, -1020, 120, 2, 'rgba(233,242,234,.7)', 34);
  for (let r = 0; r < 5; r++) cut(340, -730 - r * 62, 150, 8, 3, 'rgba(233,242,234,.55)', 0, 0, 0, 0);
  const setY = -730 - 4 * 62 + 4; g().save(); g().setLineDash([14, 10]); g().strokeStyle = ACC.R; g().lineWidth = 7; g().beginPath(); g().moveTo(326, setY); g().lineTo(504, setY); g().stroke(); g().restore();
  const climb = seg(t, wt('g2', 10) - .2, wt('g2', 14) + .4);
  [[C.ochre, 0], ['#E57A5E', .15], ['#9FD0E8', .3]].forEach(([col, d], i) => { const lv = Math.min(4, Math.floor(clamp(climb - d) * 5.2) + (t > wt('g2', 2) ? 1 : 0)); blob(366 + i * 50, -730 - lv * 62 - 14, 16, 16, col, 230 + i, .4, 0); if (lv >= 4) check(366 + i * 50, setY - 40, .45); });
  // learners in their seats, and the instructor at the board
  for (const [x, i, top] of [[-420, 1, C.blue], [-170, 3, C.plum]]) { cut(x - 110, -400, 220, 300, 30, '#5E7FA8', 236 + i, 1); extra(x, -90, .8, i, top, t, .6); cut(x - 120, -110, 240, 60, 14, '#4A6A92', 238 + i, 1); }
  person('mentor', { x: 270, y: 10, s: .9, turn: -.3, gaze: t < wt('g2', 9) ? [-.7, -.2] : [.6, -.8], talk: t > VO.g2 && t < wt('g2', 8) ? (Math.sin(t * 19) * .5 + .5) * .7 : 0, expr: states(t, [[0, 'neutral'], [wt('g2', 2), 'curious'], [wt('g2', 13), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('g2', 1), 'open'], [wt('g2', 10), 'point']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  for (const x of [-560, -310]) { cut(x - 100, -150, 200, 210, 30, C.redD, 240 + x, 1.2); cut(x - 110, 40, 220, 70, 16, C.red, 241 + x, 1); }
  cut(-60, 60, 260, 24, 8, C.woodD, 250, 1); P.mug(30, 60, .8, C.teal, 251); P.sheet(130, 40, 120, 50, .1, 1, 252, 2, 1);
  return cam;
}

// ───────── 2. a signal box at dusk: two analysts in headsets turn foreign-language material into notes
const signalCam = glide('signal', [-20, -110, 1.03], [20, -120, 1.08]);
function signalScene(t) {
  const cam = signalCam(t);
  P.ground(cam, '#5A4E78', .5); layer(g(), cam, W, FY, 1);
  // big windows on the dusk line; a train's lights cross the far valley
  band(-4000, -3200, 8000, 2200, '#3E3A62', .35);
  g().save(); g().beginPath(); g().rect(-560, -1080, 1120, 420); g().clip();
  const sky = g().createLinearGradient(0, -1080, 0, -660); sky.addColorStop(0, '#5B5A9A'); sky.addColorStop(1, '#F0A27A'); g().fillStyle = sky; g().fillRect(-560, -1080, 1120, 420);
  peaks(21, -660, 300, '#4A4878', '#D9D6EE', 6, -900, 360);
  const tx = ((t - span('signal')[0]) * 140) - 700; for (let i = 0; i < 6; i++) cut(tx - i * 70, -712, 60, 26, 6, '#2A2846', 0, 0, 0, 0); for (let i = 0; i < 6; i++) cut(tx - i * 70 + 12, -706, 14, 10, 2, '#FCE39A', 0, 0, 0, 0);
  g().restore();
  for (const x of [-570, -190, 190, 550]) cut(x - 12, -1090, 24, 440, 6, C.woodD, 300 + x, .8); cut(-580, -1100, 1160, 26, 8, C.woodD, 301, .8); cut(-580, -664, 1160, 30, 8, C.woodD, 302, .8);
  band(-4000, -634, 8000, 600, '#7A5F86', .35); band(-4000, -40, 8000, 2400, '#4E4060', .4);
  // the radio speaks in wave marks; papers fill with dot marks as they listen
  const rd = SPR.card(t, VO.g3 - .1);
  if (rd > 0) { g().save(); g().translate(-20, -560); g().scale(rd, rd); cut(-90, -60, 180, 110, 16, C.iron, 310, .8); blob(-40, -6, 28, 28, '#2A2D3A', 311, .2, 0); for (let i = 0; i < 3; i++) cut(10, -34 + i * 22, 60, 8, 3, C.ironL, 0, 0, 0, 0); g().restore();
    const u = (t * 1.2) % 1; for (let i = 0; i < 3; i++) { const v = (u + i / 3) % 1; g().save(); g().globalAlpha = 1 - v; g().translate(-20 + (i % 2 ? 1 : -1) * (40 + v * 160), -640 - v * 120); marks('wave', -40, 0, 80, 1, '#F6D873'); g().restore(); } }
  const a1 = person('colleague', { x: -330, y: 0, s: .92, turn: .35, gaze: [.4, .5], expr: states(t, [[0, 'neutral'], [wt('g3', 3), 'curious']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('g3', 2), 'type']]), noShadow: true }, t); headset(a1, .92 * 1.06, .35);
  const a2 = person('student', { x: 320, y: 0, s: .9, turn: -.35, gaze: [-.4, .5], expr: states(t, [[0, 'curious'], [wt('g3', 6), 'neutral']]), armL: states(t, [[0, 'rest'], [wt('g3', 5), 'type']]), armR: 'rest', noShadow: true }, t); headset(a2, .9 * .94, -.35);
  // the desk with papers: dot marks fill line by line on "material"
  cut(-560, -260, 1120, 30, 10, C.woodD, 320, 1.1); cut(-540, -230, 1080, 230, 6, C.wood, 321, .6);
  const fill = seg(t, wt('g3', 4), wt('g3', 8) + .3);
  for (const [x, r] of [[-240, -.06], [230, .05]]) { g().save(); g().translate(x, -218); g().rotate(r); cut(-80, -34, 160, 68, 6, C.white, 330 + x, .5); g().save(); g().beginPath(); g().rect(-70, -30, 140 * Math.max(.05, fill), 60); g().clip(); marks('dot', -64, -14, 128, 2, 'rgba(43,34,56,.6)', 24); g().restore(); g().restore(); }
  P.pencil(-150, -200, -.4, .6); P.mug(110, -200, .6, C.ochre, 335);
  layer(g(), cam, W, FY, 1.3);
  // the lever frame in front
  cut(-700, 120, 1400, 60, 10, C.iron, 340, 1.1); for (let i = 0; i < 9; i++) { const up = Math.sin(t * .8 + i * 1.7) > .6 ? -.25 : .2; g().save(); g().translate(-560 + i * 140, 130); g().rotate(up); cut(-10, -230, 20, 230, 6, i % 3 === 0 ? C.red : i % 3 === 1 ? C.blue : C.ochre, 341 + i, .8); blob(0, -236, 16, 16, C.ironL, 360 + i, .4, 0); g().restore(); }
  return cam;
}

// ───────── 3. the terminus by a warm sea: an outdoor teaching programme set up from the train
const harbourCam = glide('harbour', [40, -120, 1.08], [-20, -110, 1.03]);
function harbourScene(t) {
  const cam = harbourCam(t);
  P.ground(cam, '#F8D9A8', .5); layer(g(), cam, W, FY, .6);
  band(-5000, -5000, 10000, 3700, '#BFE3EA', .3); blob(-300, -1950, 120, 120, '#FFE9A8', 400, .2, 0);
  band(-5000, -1320, 10000, 900, C.sea, .3); for (let i = 0; i < 9; i++) { const x = ((i * 300 + t * 30) % 2700) - 1350; cut(x, -1200 + (i % 3) * 120, 140, 8, 4, 'rgba(255,255,255,.6)', 0, 0, 0, 0); }
  // a boat crossing slowly and a hill of terracotta roofs
  const bx = lerp(-900, -200, seg(t, span('harbour')[0], span('harbour')[1])); cut(bx - 110, -1330, 220, 50, 20, C.white, 401, .5); cut(bx - 20, -1440, 12, 110, 3, C.woodD, 0, 0, 0, 0); const sl = new Path2D(); sl.moveTo(bx - 8, -1440); sl.lineTo(bx - 8, -1350); sl.lineTo(bx - 90, -1350); sl.closePath(); P.cutPath(sl, '#F6EEDD', .3, 0);
  blob(900, -1250, 700, 300, '#D9B07A', 402, .4); for (let i = 0; i < 9; i++) { const x = 420 + (i % 5) * 130, y = -1380 + Math.floor(i / 5) * 110; cut(x, y, 100, 80, 6, '#F6EEDD', 410 + i, .4); const rf = new Path2D(); rf.moveTo(x - 10, y); rf.lineTo(x + 50, y - 46); rf.lineTo(x + 110, y); rf.closePath(); P.cutPath(rf, C.terra, .3, 0); }
  layer(g(), cam, W, FY, 1);
  band(-4000, -420, 8000, 3000, '#E8C894', .35);
  // the buffer stop and a freight car with crates of books
  rails(-1200, -200, -440); cut(-260, -560, 40, 120, 6, C.red, 420, .8); cut(-300, -590, 120, 40, 8, C.redD, 421, .8);
  cut(-760, -760, 460, 300, 14, C.blue, 422, 1); cut(-740, -740, 420, 160, 8, C.blueD, 423, .3); for (const wx of [-680, -400]) blob(wx, -450, 36, 36, C.iron, 424 + wx, .5, 0);
  // the easel board: a teaching programme plan, ticked as the officer explains it
  cut(130, -980, 400, 340, 12, C.white, 430, 1); for (const s of [-1, 1]) { g().save(); g().translate(330 + s * 150, -640); g().rotate(s * .08); cut(-10, 0, 20, 330, 6, C.woodD, 431, .7); g().restore(); }
  const pr = seg(t, wt('g3', 13) - .2, wt('g3', 16) + .3);
  for (let r = 0; r < 4; r++) { const y = -920 + r * 70; blob(180, y, 16, 16, [C.terra, C.sea, C.ochre, C.plum][r], 432 + r, .2, 0); g().fillStyle = 'rgba(43,34,56,.45)'; g().fillRect(210, y - 5, 200 - (r % 2) * 50, 10); if (pr * 4 > r) check(470, y, .55); }
  // a crate of books unpacked, two teachers with notebooks, the officer at the easel
  cut(-560, -150, 200, 150, 8, C.wood, 440, 1); P.books(-460, -150, .7, 441, [C.sea, C.terra, C.ochre]);
  extra(-250, -40, .74, 0, C.terra, t, .6); extra(-60, -40, .74, 5, C.teal, t, .7);
  person('student', { x: 330, y: 0, s: .92, turn: -.35, gaze: t < wt('g3', 13) ? [-.7, -.2] : [.3, -.7], talk: t > wt('g3', 11) && t < wt('g3', 15) ? (Math.sin(t * 19) * .5 + .5) * .6 : 0, expr: states(t, [[0, 'curious'], [wt('g3', 12), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('g3', 13), 'present']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 130, 8000, 2400, '#DDB57E', .35); P.plant(-520, 160, 1, 450, C.terra, '#4E9A6B', '#357A52'); suitcase(470, 70, 1.1, C.ochre, 451); P.sheet(-160, 140, 160, 70, -.1, 1, 452, 2, 1);
  return cam;
}

// ───────── 4. the pass: three tunnels behind barrier gates that need citizenship and a clearance
const PASS = { x: 0, y: -620 };
const passCam = glide('pass', [-30, -130, 1.02], [20, -115, 1.08]);
const TUN = [[-360, (x, y) => { g().strokeStyle = C.ink; g().lineWidth = 9; g().beginPath(); g().arc(x - 6, y - 6, 22, 0, 6.3); g().stroke(); g().lineWidth = 12; g().beginPath(); g().moveTo(x + 10, y + 10); g().lineTo(x + 28, y + 28); g().stroke(); }, 9],
  [0, (x, y) => { g().strokeStyle = C.brassD; g().lineWidth = 6; g().lineCap = 'round'; g().beginPath(); g().moveTo(x, y - 30); g().lineTo(x, y + 26); g().moveTo(x - 30, y - 18); g().lineTo(x + 30, y - 18); g().moveTo(x - 18, y + 26); g().lineTo(x + 18, y + 26); g().stroke(); for (const s of [-1, 1]) { g().beginPath(); g().moveTo(x + s * 30, y - 18); g().lineTo(x + s * 20, y + 4); g().lineTo(x + s * 40, y + 4); g().closePath(); g().stroke(); } }, 10],
  [360, (x, y) => { blob(x - 14, y, 20, 14, SKIN[2], 0, .2, 0); blob(x + 14, y, 20, 14, SKIN[3], 0, .2, 0); cut(x - 44, y - 10, 18, 22, 4, C.blue, 0, 0, 0, 0); cut(x + 26, y - 10, 18, 22, 4, C.plum, 0, 0, 0, 0); }, 13]];
function passScene(t) {
  const cam = passCam(t);
  P.ground(cam, '#DCE5F0', .5); layer(g(), cam, W, FY, .5);
  band(-5000, -5000, 10000, 3500, '#BFD0E8', .3); peaks(41, -1500, 1100, '#8FA3C4', C.snow, 8, -2400, 700);
  layer(g(), cam, W, FY, 1);
  // the rock face and its three portals on a ledge
  band(-4000, -1100, 8000, 700, '#8E8A96', .45); for (let i = 0; i < 14; i++) blob(-900 + i * 140, -1090 + (i % 2) * 30, 90, 40, C.snow, 500 + i, .3, .1);
  band(-4000, -400, 8000, 3000, C.snow, .35); cut(-4000, -420, 8000, 40, 8, '#B8B4C0', 501, .6);
  const lock = SPR.card(t, wt('g4', 6) - .25);
  TUN.forEach(([x, icon, w], i) => {
    const pp = new Path2D(); pp.moveTo(x - 130, -420); pp.lineTo(x - 130, -640); pp.arc(x, -640, 130, Math.PI, 0); pp.lineTo(x + 130, -420); pp.closePath(); P.cutPath(pp, '#6E6A78', .8, .3);
    const ip = new Path2D(); ip.moveTo(x - 100, -420); ip.lineTo(x - 100, -630); ip.arc(x, -630, 100, Math.PI, 0); ip.lineTo(x + 100, -420); ip.closePath(); g().fillStyle = '#17142A'; g().fill(ip);
    rails(x - 90, x + 90, -432, 510 + i);
    const s = SPR.card(t, wt('g4', w) - .2); if (s > 0) { g().save(); g().translate(x, -870); g().scale(s, s); blob(0, 0, 62, 62, C.white, 520 + i, .7, 0); icon(0, 0); g().restore(); }
    // the barrier arm drops across the portal on "hard gates"
    const ang = lerp(-1.35, 0, clamp(lock)); g().save(); g().translate(x - 120, -520); g().rotate(ang); for (let k = 0; k < 6; k++) cut(k * 42, -12, 42, 24, 4, k % 2 ? C.white : C.red, 530 + i * 9 + k, .5); g().restore(); cut(x - 132, -560, 24, 140, 6, C.iron, 540 + i, .7);
  });
  // two padlocks: a booklet for citizenship, a key for the security clearance
  const l1 = SPR.card(t, wt('g4', 0) - .1), l2 = SPR.card(t, wt('g4', 4) - .2);
  for (const [x, s, kind] of [[-180, l1, 0], [180, l2, 1]]) { if (s <= 0) continue; g().save(); g().translate(x, -330); g().scale(s * .9, s * .9); g().rotate(Math.sin(t * 2.2 + x) * .06); g().strokeStyle = C.ironL; g().lineWidth = 12; g().beginPath(); g().arc(0, -40, 34, Math.PI, 0); g().stroke(); cut(-56, -40, 112, 96, 16, C.brass, 545 + x, .8);
    if (kind === 0) { cut(-22, -24, 44, 58, 5, C.blueD, 0, .2, 0, 0); blob(0, 0, 10, 10, C.ochre, 0, 0, 0); } else { blob(-12, 4, 16, 16, C.ink, 0, 0, 0); cut(-4, 0, 34, 8, 2, C.ink, 0, 0, 0, 0); cut(20, 0, 6, 16, 2, C.ink, 0, 0, 0, 0); } g().restore(); }
  snowfall(t, 45, .8);
  person('student', { x: -310, y: 120, s: .96, turn: .25, gaze: t < wt('g4', 9) ? [.3, -.6] : [.7, -.8], expr: states(t, [[0, 'curious'], [wt('g4', 6), 'unsure']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('g4', 1), 'think'], [wt('g4', 7), 'rest']]), noShadow: true }, t);
  person('mentor', { x: 330, y: 120, s: .92, turn: -.3, gaze: [-.6, -.3], expr: states(t, [[0, 'neutral'], [wt('g4', 12), 'neutral']]), armL: states(t, [[0, 'rest'], [wt('g4', 3), 'present'], [wt('g4', 8), 'rest']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 190, 8000, 2400, '#E6ECF4', .3); pine(-560, 330, 1.3, 560); pine(600, 330, 1.2, 561); for (let i = 0; i < 5; i++) blob(-300 + i * 160, 230, 90, 30, '#FFFFFF', 570 + i, .3, 0);
  return cam;
}

// ───────── 5. a coastal branch line: the points switch, a side gate opens for the exception
const branchCam = glide('branch', [0, -120, 1.1], [-30, -115, 1.03]);
function branchScene(t) {
  const cam = branchCam(t);
  P.ground(cam, '#E9F0F2', .5); layer(g(), cam, W, FY, .55);
  band(-5000, -5000, 10000, 3700, '#CFE3EC', .3); band(-5000, -1350, 10000, 700, '#7FB8C6', .3);
  for (let i = 0; i < 7; i++) { const x = ((i * 380 - t * 25) % 2660 + 2660) % 2660 - 1330; cut(x, -1260 + (i % 2) * 90, 160, 8, 4, 'rgba(255,255,255,.7)', 0, 0, 0, 0); }
  blob(-900, -1300, 520, 160, '#9AA88A', 600, .4); cut(-860, -1650, 70, 300, 10, C.white, 601, .5); cut(-860, -1560, 70, 40, 4, C.red, 0, 0, 0, 0); blob(-825, -1680, 46, 36, C.red, 602, .4, 0);
  const lamp = (Math.sin(t * 2) * .5 + .5); g().fillStyle = `rgba(255,236,160,${.35 * lamp})`; g().beginPath(); g().moveTo(-825, -1680); g().lineTo(-200, -1760); g().lineTo(-200, -1600); g().closePath(); g().fill();
  layer(g(), cam, W, FY, 1);
  band(-4000, -640, 8000, 3000, '#D9E4DA', .35);
  // the main line goes on; the branch curves to a small schoolhouse by the sea
  rails(-1200, 1200, -520, 610);
  const sw = eio(seg(t, wt('g5', 5) - .3, wt('g5', 6) + .2));
  g().strokeStyle = C.iron; g().lineWidth = 8; for (const o of [-14, 14]) { g().beginPath(); g().moveTo(-120, -520 + o); g().quadraticCurveTo(140, -520 + o, 260, -760 + o); g().stroke(); }
  cut(-150, -540 - 40 * sw, 60, 20, 4, ACC.T, 611, .3);
  cut(230, -1020, 300, 220, 10, '#F6EEDD', 612, 1); const rf = new Path2D(); rf.moveTo(210, -1020); rf.lineTo(380, -1120); rf.lineTo(550, -1020); rf.closePath(); P.cutPath(rf, C.teal, .6, .2); cut(350, -900, 60, 100, 6, C.woodD, 613, .3); cut(260, -980, 70, 60, 6, '#BFE3EA', 614, .2); cut(430, -980, 70, 60, 6, '#BFE3EA', 615, .2);
  // the side gate swings open on "exception"
  g().save(); g().translate(110, -560); g().scale(1 - .85 * sw, 1); for (let k = 0; k < 4; k++) cut(0, -150 + k * 40, 130, 20, 4, C.white, 620 + k, .4); cut(0, -160, 14, 170, 4, C.woodD, 625, .4); cut(116, -160, 14, 170, 4, C.woodD, 626, .4); g().restore(); cut(96, -580, 18, 120, 4, C.woodD, 627, .5);
  // the points lever, pulled by the mentor
  g().save(); g().translate(-330, -40); g().rotate(lerp(-.5, .45, sw)); cut(-10, -220, 20, 220, 6, C.red, 630, .8); blob(0, -226, 20, 20, C.ironL, 631, .4, 0); g().restore(); cut(-380, -40, 100, 50, 10, C.iron, 632, .8);
  // three tickets: work authorization, a four-year degree, near-native proficiency
  const tk = [[-370, wt('g5', 10) - .2, 0], [-110, wt('g5', 19) - .2, 1], [150, wt('g5', 23) - .2, 2]];
  for (const [x, t0, i] of tk) card(x, -860, SPR.card(t, t0) * .72, C.white, 640 + i, () => {
    if (i === 0) { cut(-66, -46, 132, 92, 10, '#E3EEF6', 0, .2, 0, 0); blob(-30, -6, 20, 22, SKIN[1], 0, 0, 0); blob(-30, 26, 28, 14, C.blue, 0, 0, 0); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(4, -18, 46, 8); g().fillRect(4, 2, 36, 8); }
    else if (i === 1) { cut(-70, -24, 140, 48, 24, '#FFF6DE', 0, .3, 0, 0); cut(-10, -26, 20, 52, 3, ACC.R, 0, 0, 0, 0); for (let d = 0; d < 4; d++) blob(-54 + d * 36, 50, 10, 10, C.brass, 0, 0, 0); }
    else { g().strokeStyle = C.teal; g().lineWidth = 12; g().beginPath(); g().arc(0, 24, 58, Math.PI * 1.05, Math.PI * 1.95); g().stroke(); const a = Math.PI * 1.05 + Math.PI * .9 * lerp(.1, .92, clamp(SPR.body(t, t0 + .2))); g().strokeStyle = C.ink; g().lineWidth = 7; g().lineCap = 'round'; g().beginPath(); g().moveTo(0, 24); g().lineTo(Math.cos(a) * 52, 24 + Math.sin(a) * 52); g().stroke(); blob(0, 24, 9, 9, C.ink, 0, 0, 0); }
  }, (i - 1) * .05);
  for (const [x, t0] of tk) check(x + 56, -940, SPR.card(t, t0 + .45) * .6);
  person('mentor', { x: -420, y: 0, s: .92, turn: .4, gaze: t < wt('g5', 6) ? [.6, .3] : [.7, -.3], expr: states(t, [[0, 'neutral'], [wt('g5', 6), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('g5', 4), 'hold'], [wt('g5', 8), 'open']]), noShadow: true }, t);
  const go = SPR.body(t, wt('g5', 21) - .2);
  person('student', { x: lerp(-40, 220, clamp(go)), y: lerp(0, -40, clamp(go)), s: .92, turn: .35, gaze: t < wt('g5', 9) ? [-.7, -.3] : [.3, -.8], expr: states(t, [[0, 'curious'], [wt('g5', 7), 'pleased']]), walk: { ph: t * 9, amt: clamp(1 - Math.abs(go - .5) * 2) }, armL: 'rest', armR: states(t, [[0, 'rest'], [wt('g5', 7), 'wave'], [wt('g5', 10), 'rest']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#C9D8C8', .35); for (let i = 0; i < 9; i++) { const x = -640 + i * 160; const gr = new Path2D(); gr.moveTo(x - 40, 190); gr.quadraticCurveTo(x - 10 + Math.sin(t * 1.5 + i) * 12, 40, x + 6, 190); gr.closePath(); P.cutPath(gr, i % 2 ? '#7FA27A' : '#5E8A62', .4, 0); }
  return cam;
}

// ───────── 6. the catch: a night halt in a blizzard; a slow hourglass, a tipping balance, a crate loaded to move
const nightCam = glide('night', [30, -120, 1.03], [-30, -110, 1.09], .7);
function nightScene(t) {
  const cam = nightCam(t);
  P.ground(cam, C.night, .5); layer(g(), cam, W, FY, .6);
  band(-5000, -5000, 10000, 3600, '#232E52', .3); peaks(61, -1320, 700, '#33406A', '#8A97BC', 8, -2400, 700);
  layer(g(), cam, W, FY, 1);
  band(-4000, -560, 8000, 3000, '#C9D2E4', .3);
  // the halt's shelter and its lamp
  cut(-620, -1080, 520, 40, 10, C.redD, 700, 1); cut(-600, -1040, 20, 1040, 6, C.iron, 701, .7); cut(-160, -1040, 20, 1040, 6, C.iron, 702, .7);
  const gl = .5 + .5 * Math.sin(t * 3.1); g().fillStyle = `rgba(255,224,150,${.18 + .08 * gl})`; g().beginPath(); g().moveTo(-370, -1000); g().lineTo(-640, -200); g().lineTo(-100, -200); g().closePath(); g().fill(); blob(-370, -1000, 34, 26, '#FFE3A0', 703, .4, 0);
  // the hourglass: sand runs slowly on "clearance is slow"
  const hs = SPR.card(t, wt('g6', 2) - .25);
  if (hs > 0) { g().save(); g().translate(-370, -720); g().scale(hs * .9, hs * .9); cut(-90, -170, 180, 22, 6, C.wood, 710, .7); cut(-90, 148, 180, 22, 6, C.wood, 711, .7);
    const gp = new Path2D(); gp.moveTo(-70, -148); gp.lineTo(70, -148); gp.lineTo(8, 0); gp.lineTo(70, 148); gp.lineTo(-70, 148); gp.lineTo(-8, 0); gp.closePath(); P.cutPath(gp, 'rgba(220,235,245,.55)', .4, 0);
    const sd = clamp((t - wt('g6', 2)) / 12); const top = new Path2D(); const ty = lerp(-110, -20, sd); top.moveTo(-60 * (1 - (ty + 148) / 148) - 8, ty); top.lineTo(60 * (1 - (ty + 148) / 148) + 8, ty); top.lineTo(4, -4); top.lineTo(-4, -4); top.closePath(); g().fillStyle = C.ochre; g().fill(top);
    g().fillStyle = C.ochre; g().fillRect(-2, 0, 4, 140); const bh = 30 + 60 * sd; g().beginPath(); g().moveTo(-60, 148); g().lineTo(60, 148); g().lineTo(0, 148 - bh); g().closePath(); g().fill(); g().restore(); }
  // the balance: a coin stack and a policy sheet tip it; the signal arm follows
  const bs = SPR.card(t, wt('g6', 6) - .3), tilt = Math.sin((t - wt('g6', 6)) * 2.4) * .22 * clamp((t - wt('g6', 6)) * 2);
  if (bs > 0) { g().save(); g().translate(140, -620); g().scale(bs * .9, bs * .9); cut(-10, 0, 20, 220, 6, C.brassD, 720, .6); cut(-80, 210, 160, 20, 6, C.brassD, 721, .6); g().rotate(tilt); cut(-200, -10, 400, 16, 6, C.brass, 722, .6);
    for (const s of [-1, 1]) { g().save(); g().translate(s * 180, 0); g().rotate(-tilt); g().strokeStyle = C.brassD; g().lineWidth = 3; g().beginPath(); g().moveTo(0, 0); g().lineTo(-40, 80); g().moveTo(0, 0); g().lineTo(40, 80); g().stroke(); cut(-56, 80, 112, 14, 6, C.brass, 723 + s, .5);
      if (s < 0) for (let c = 0; c < 4; c++) cut(-30, 66 - c * 14, 60, 14, 6, C.ochre, 0, .2, 0, 0); else P.sheet(0, 46, 70, 64, .05, 1, 726, 3, 1); g().restore(); }
    g().restore(); }
  g().save(); g().translate(470, -1000); cut(-10, 0, 20, 1000, 6, C.iron, 730, .7); g().rotate(-tilt * 2.5 - .2); cut(-150, -16, 150, 32, 6, C.red, 731, .6); cut(-150, -8, 30, 16, 3, C.white, 0, 0, 0, 0); g().restore(); blob(470, -980, 20, 20, tilt > 0 ? '#9FE3B0' : '#F08A7A', 732, .3, 0);
  // she loads a crate with a little house on it into the freight car
  const ld = SPR.body(t, wt('g6', 13) - .3);
  cut(130, -520, 470, 330, 14, C.blueD, 740, 1); cut(150, -500, 200, 200, 8, '#1C2440', 741, .3);
  const cx = lerp(-60, 250, clamp(ld)), cy = lerp(-120, -330, clamp(ld)) - Math.sin(clamp(ld) * Math.PI) * 60;
  person('student', { x: lerp(-130, 60, clamp(ld)), y: 0, s: .92, turn: .35, gaze: t < wt('g6', 11) ? [-.5, -.6] : [.6, -.2], expr: states(t, [[0, 'neutral'], [wt('g6', 4), 'unsure'], [wt('g6', 13), 'neutral']]), walk: { ph: t * 9, amt: clamp(1 - Math.abs(ld - .5) * 2) * .8 }, armL: 'rest', armR: states(t, [[0, 'rest'], [wt('g6', 12), 'present']]), noShadow: true }, t);
  g().save(); g().translate(cx, cy); cut(-70, -60, 140, 110, 8, C.wood, 742, .9); g().strokeStyle = C.woodD; g().lineWidth = 4; g().strokeRect(-60, -50, 120, 90); const hp = new Path2D(); hp.moveTo(-28, 6); hp.lineTo(-28, -16); hp.lineTo(0, -38); hp.lineTo(28, -16); hp.lineTo(28, 6); hp.closePath(); P.cutPath(hp, C.cream, .2, 0); g().restore();
  snowfall(t, 120, 1.6, -900, 1800, 'rgba(255,255,255,.85)');
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 140, 8000, 2400, '#B5BFD6', .3); for (let i = 0; i < 6; i++) blob(-560 + i * 230, 180, 140, 46, '#E4EAF4', 750 + i, .3, 0); pine(-620, 360, 1.3, 760, '#24443C', '#2F5A4E');
  return cam;
}

// ───────── 7. first steps: a rack railway to a summit; one language as far as you can; postings on a board
const summitCam = glide('summit', [-40, -110, 1.06], [30, -140, .99]);
function summitScene(t) {
  const cam = summitCam(t);
  P.ground(cam, '#BFD8EE', .5); layer(g(), cam, W, FY, .5);
  blob(-380, -2050, 120, 120, '#FFE9A8', 800, .2, 0); peaks(81, -1250, 650, '#A8BCD8', C.snow, 8, -2600, 700);
  layer(g(), cam, W, FY, 1);
  // a slope rising to the right with the rack railway and five altitude posts
  const sl = new Path2D(); sl.moveTo(-1400, 400); sl.lineTo(-1400, -200); sl.lineTo(-500, -200); sl.lineTo(700, -760); sl.lineTo(1400, -760); sl.lineTo(1400, 400); sl.closePath(); P.cutPath(sl, C.snow, .6, .3);
  g().strokeStyle = C.iron; g().lineWidth = 8; for (const o of [-10, 10]) { g().beginPath(); g().moveTo(-1400, -200 + o); g().lineTo(-500, -200 + o); g().lineTo(700, -760 + o); g().stroke(); }
  for (let i = 0; i < 24; i++) { const u = i / 23, x = lerp(-500, 700, u), y = lerp(-200, -760, u); cut(x - 6, y - 4, 12, 16, 2, C.ironL, 0, 0, 0, 0); }
  const up = seg(t, wt('g7', 2) - .2, wt('g7', 9) + .4);
  for (let i = 0; i < 5; i++) { const u = (i + .5) / 5, x = lerp(-500, 700, u), y = lerp(-200, -760, u) - 20; cut(x - 8, y - 140, 16, 140, 4, C.woodD, 810 + i, .6); blob(x, y - 150, 30, 30, up * 5 > i ? [C.ochre, C.terra, ACC.T, C.blue, C.plum][i] : C.white, 815 + i, .5, 0); }
  // the noticeboard of postings at the summit; it is cleared before the end title fades in
  const endFade = 1 - eo(seg(t, VEND(LAST) - .1, VEND(LAST) + .3));
  g().save(); g().globalAlpha = endFade;
  for (const px of [-10, 230]) cut(px, -800, 18, 420, 4, C.woodD, 828, .6); cut(-40, -1060, 300, 260, 12, C.woodD, 830, 1); cut(-26, -1046, 272, 232, 8, '#C99A64', 831, .3);
  const ps = seg(t, wt('g7', 11) - .3, wt('g7', 14) + .3);
  for (let i = 0; i < 3; i++) if (ps * 3 > i) { const x = 0 + i * 82, r = (h1(i) - .5) * .12; g().save(); g().translate(x + 36, -930); g().rotate(r); cut(-36, -90, 72, 160, 6, C.white, 832 + i, .5); g().fillStyle = 'rgba(43,34,56,.45)'; for (let k = 0; k < 5; k++) g().fillRect(-26, -70 + k * 26, 52 - (k % 2) * 18, 7); P.pin(0, -84, [ACC.R, C.blue, ACC.T][i]); g().restore(); }
  g().restore();
  // she climbs the slope beside the rack, then reads the board
  const cl = clamp(up), sx = lerp(-190, 380, eio(cl)), sy = sx < -500 ? -200 : lerp(-200, -760, clamp((sx + 500) / 1200));
  person('student', { x: sx, y: sy, s: .86, turn: t < wt('g7', 10) ? .4 : -.35, gaze: t < wt('g7', 10) ? [.6, -.5] : [-.8, -.6], expr: states(t, [[0, 'curious'], [wt('g7', 5), 'neutral'], [wt('g7', 12), 'pleased']]), walk: { ph: t * 8, amt: clamp(1 - Math.abs(cl - .5) * 2.2) + (cl > 0 && cl < 1 ? .3 : 0) }, armL: states(t, [[0, 'rest'], [wt('g7', 12), 'point'], [VEND(LAST) + .2, 'rest']]), armR: states(t, [[0, 'rest'], [VEND(LAST) + .4, 'wave']]), noShadow: true }, t);
  person('mentor', { x: -410, y: -200, s: .88, turn: .45, gaze: [.7, -.5], expr: states(t, [[0, 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('g7', 3), 'wave'], [wt('g7', 9), 'rest']]), noShadow: true }, t);
  snowfall(t, 25, .5);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 110, 8000, 2400, '#E9EFF7', .3); pine(-580, 330, 1.2, 850); pine(560, 330, 1.3, 851); for (let i = 0; i < 4; i++) blob(-240 + i * 170, 200, 100, 34, '#FFFFFF', 860 + i, .3, 0);
  return cam;
}

// ───────── the silent opening title: two strips that slide in like carriages
function openTitle(t) {
  const out = eo(seg(t, VO.g1 - .5, VO.g1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['Government and defense', 440, C.white, C.redD, -.02, 70, -1], ['language work', 560, C.ink, '#FCE9B0', .02, 82, 1]].forEach(([txt, y, ink, bg, rot, sz, dir], i) => {
    const s = SPR.card(t, .12 + i * .16); if (s <= 0) return; const dx = (1 - Math.min(1, s)) * 340 * dir;
    M.save(); M.translate(540 + dx, y); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { platform: platformScene, carriage: carriageScene, signal: signalScene, harbour: harbourScene, pass: passScene, branch: branchScene, night: nightScene, summit: summitScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'slide') P.slide(M, A, B, u, 1);
    else if (tr.kind === 'blinds') P.blinds(M, A, B, u, 9, false);
    else if (tr.kind === 'wave') P.wave(M, A, B, u, 3);
    else if (tr.kind === 'hinge') P.hinge(M, A, B, u);
    else if (tr.kind === 'zoom') { const c = passCam(tr.t0); P.zoomThrough(M, A, B, u, (PASS.x - c.x) * c.z + W / 2, (PASS.y - c.y) * c.z + FY, 10); }
    else if (tr.kind === 'flurry') P.flurry(M, A, B, u, 7);
    else if (tr.kind === 'barn') P.barnDoor(M, A, B, u);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .2); P.grain(M, .2);
  if (!POSTER && t < VO.g1) openTitle(t);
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
  const k = POSTER ? 1 : SPR.text(a * .6, 0), y0 = 240;
  M.fillStyle = POSTER ? C.cream : 'rgba(246,238,221,.97)'; M.fillRect(0, y0 - 40, W, 700); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 660, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.redD; M.fillText('PATHWAYS · SERVE', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Government and defense', y0 + 140, C.white, C.redD, -.03, 64], ['language work', y0 + 262, C.ink, '#FCE9B0', .02, 76]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 32px Fraunces'; M.fillStyle = C.ink;
  ['Keep track of your addresses, travel and', 'foreign contacts: clearance paperwork asks', 'for all of it. The Defense Language Institute', 'is in Monterey, California.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 46));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
for (let i = 0; i < 2; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: i ? .3 : -.3 });
EV.push({ t: VO.g1 - .5, type: 'title' }, { t: .2, type: 'dive', d: 2.2 });
for (const [w, pn] of [[5, -.4], [6, 0], [8, .4]]) EV.push({ t: wt('g1', w) - .2, type: 'pop', pan: pn });
EV.push({ t: TR[0].t0, type: 'whip', d: .7 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('g2', 10) - .1 + i * .35, type: 'tick', pan: .4 });
EV.push({ t: TR[1].t0, type: 'flap', pan: 0 });
EV.push({ t: VO.g3 - .1, type: 'pop', pan: 0 }, { t: wt('g3', 4), type: 'pencil', d: 1.2, pan: -.2 });
EV.push({ t: TR[2].t0, type: 'splash', pan: 0 });
for (let r = 0; r < 4; r++) EV.push({ t: wt('g3', 13) - .2 + r * .2, type: 'tick', pan: .4 });
EV.push({ t: TR[3].t0, type: 'paper', pan: -.3 });
EV.push({ t: wt('g4', 0) - .1, type: 'pop', pan: -.3 }, { t: wt('g4', 4) - .2, type: 'pop', pan: .3 }, { t: wt('g4', 6) - .1, type: 'lock', pan: 0 });
for (const [w, pn] of [[9, -.4], [10, 0], [13, .4]]) EV.push({ t: wt('g4', w) - .2, type: 'pop', pan: pn });
EV.push({ t: TR[4].t0, type: 'zoom', pan: 0 });
EV.push({ t: wt('g5', 5) - .3, type: 'servo', d: .5, pitch: .8, pan: -.3 }, { t: wt('g5', 6) + .1, type: 'stamp', pan: 0 });
for (const w of [10, 19, 23]) EV.push({ t: wt('g5', w) - .2, type: 'land', pan: 0 }, { t: wt('g5', w) + .25, type: 'tick', pan: .2 });
EV.push({ t: wt('g5', 21) - .2, type: 'step', pan: .3 });
EV.push({ t: TR[5].t0, type: 'dive', d: .8 });
EV.push({ t: wt('g6', 2) - .25, type: 'pop', pan: -.3 }, { t: wt('g6', 6) - .3, type: 'wobble', d: 1.2, pan: .2 }, { t: wt('g6', 13) - .3, type: 'drop', pan: .3 });
EV.push({ t: TR[6].t0, type: 'wipe', d: .75, pan: 0 });
for (let i = 0; i < 5; i++) EV.push({ t: wt('g7', 2) - .2 + i * (wt('g7', 9) + .6 - wt('g7', 2)) / 5, type: 'ding', pan: -.3 + i * .15 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('g7', 11) - .3 + i * .2, type: 'paper', pan: .4 });
EV.push({ t: VEND(LAST) + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
