// SLS 485, Professionalism in SLS (vertical course film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a photographer's studio and its darkroom, through one long day. In the studio photographs from the major stand in a little
// pyramid of frames, and the last frame is set on top as the capstone; in the darkroom under a red safelight prints of past
// experiences come up in the trays, the student writes her values on a card under a heart, looks through three different lenses, and
// slides the prints into a portfolio that clasps shut; at a big table the open portfolio shows a plant growing from print to print
// across a timeline, a single rainy print is set aside, and the mentor checks the work against a card of criteria; in a classroom the
// student, now teaching, studies her own class as a cycle of four marks (plan, act, observe, reflect) goes round twice; and on a
// lawn at dusk a gift box that promised one best method opens empty, the mentor hands over a book of principles, the student looks
// through the camera at her own students and their setting, and builds a frame that fits them.
// Care taken: no language, country or group is named or shown. Prints show only places and objects (a classroom, books, speech
// bubbles of marks). The children are plain paper extras of varied skin tones. No English words on screen except the titles and the
// end-title quote. No named scholar, study or number. No logos, brands or real people.
// Scene changes, in this order: a darkroom curtain, a lens aperture opening, the whole frame flipping like an album page, a fold.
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

const GAP = { s1: 1.6, s2: .6, s3: .6, s4: .6, s5: .6 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 's5';
const DUR = +(VEND(LAST) + 2.6).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'studio', b: 'dark', kind: 'curtain', t0: VO.s2 - .6, d: .8 },
  { a: 'dark', b: 'album', kind: 'aperture', t0: VO.s3 - .6, d: .8 },
  { a: 'album', b: 'cycle', kind: 'flip', t0: VO.s4 - .6, d: .8 },
  { a: 'cycle', b: 'lawn', kind: 'fold', t0: VO.s5 - .6, d: .8 },
];
const SCENE_AT = t => { let s = 'studio'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .4); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { wall: '#EDE3D3', wallD: '#D8CBB5', floor: '#B98F68', floorD: '#93704F', backdrop: '#C9D6DE', dark: '#3A1E22', darkL: '#5A2A2E', safe: '#E0453A', safeGlow: 'rgba(224,69,58,',
  tray: '#E9E4DA', fluid: '#C98A7A', felt: '#4E7A64', feltD: '#3B604E', board: '#2F4A40', dusk: '#E7A88A', duskL: '#F3CFA8', duskH: '#8A6A9E', lawn: '#7FA36A', lawnD: '#5E8752',
  wood: '#B98050', woodD: '#7A4E2C', woodL: '#D9A86E', frame: '#2B2238', cream: '#F7F1E6', paper: '#FFFBF1', ink: '#25283A', white: '#FFFDF8',
  red: '#D2503F', yellow: '#F1BE3C', plum: '#7A4E86', orange: '#E8893A', blue: '#3D6FB0', teal: '#2C8B83', green: '#4E9A6B', pink: '#D9739A', glass: '#A9CBD6' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[3, 2, 2, 3], { 4: ACC.P, 9: ACC.T }],
  s2: [[2, 3, 3, 3, 3, 4, 2, 3], { 1: ACC.T, 11: ACC.R, 15: ACC.B, 22: ACC.P }],
  s3: [[2, 3, 3, 3, 4, 3, 3, 3, 4, 4], { 6: ACC.P, 10: ACC.T, 22: ACC.R, 28: ACC.B, 31: ACC.T }],
  s4: [[1, 3, 4, 3, 3, 4], { 2: ACC.B, 3: ACC.B, 11: ACC.T, 17: ACC.P }],
  s5: [[3, 3, 2, 3, 2, 3, 3, 3, 2, 2, 3], { 5: ACC.R, 6: ACC.R, 15: ACC.B, 17: ACC.T, 25: ACC.P }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F', '#D8A47A'];
const TOPS = [C.red, C.teal, C.yellow, C.plum, C.orange, C.green, C.blue, C.pink];
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round'; g().lineJoin = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'block') { for (let i = 0; i < ww / 34; i++) g().fillRect(x + i * 34, yy - 8, 24 - (i % 2) * 8, 14); }
    else { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } } }
  g().restore();
}
function bubble(x, y, s, kind, col = C.white, ink = 'rgba(43,34,56,.6)', k = 0, tail = -1, rows = 2) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s);
  const tp = new Path2D(); tp.moveTo(-20 * tail, 40); tp.lineTo(-70 * tail, 100); tp.lineTo(30 * tail, 46); tp.closePath(); P.cutPath(tp, col, .5, 0);
  blob(0, 0, 120, 70, col, k, .6, .2); marks(kind, -76, -18 - (rows - 2) * 14, 152, rows, ink, 30);
  g().restore();
}
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function kid(x, y, s, i, t, look = 0) { P.child(x, y, s, SKIN[i % 8], TOPS[i % 8], 300 + i * 3, t, look); }
function heart(x, y, s, col = C.red, k = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); const p = new Path2D(); p.moveTo(0, 30); p.bezierCurveTo(-60, -10, -40, -60, 0, -30); p.bezierCurveTo(40, -60, 60, -10, 0, 30); P.cutPath(p, col, .4, .1); g().restore(); }
// a photograph (w x h) of one of a few scenes: 0 a classroom board, 1 books, 2 speech bubbles, 3 a plant of size v, 4 rain
function photo(x, y, w, h, kind, s = 1, k = 0, rot = 0, dev = 1, v = 1) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s);
  cut(-w / 2, -h / 2, w, h, 4, C.white, k, .5); const iw = w - 24, ih = h - 40;
  g().save(); g().beginPath(); g().rect(-iw / 2, -h / 2 + 12, iw, ih); g().clip(); g().globalAlpha = dev;
  g().fillStyle = kind === 4 ? '#8FA0AE' : '#CFE0E6'; g().fillRect(-iw / 2, -h / 2 + 12, iw, ih); g().fillStyle = kind === 4 ? '#6E7E6A' : '#D9C9A6'; g().fillRect(-iw / 2, -h / 2 + 12 + ih * .7, iw, ih * .3);
  const cy = -h / 2 + 12 + ih * .45, sc = iw / 160;
  if (kind === 0) { g().fillStyle = C.board; g().fillRect(-50 * sc, cy - 30 * sc, 100 * sc, 54 * sc); g().strokeStyle = 'rgba(255,255,255,.7)'; g().lineWidth = 3 * sc; g().beginPath(); g().moveTo(-36 * sc, cy - 12 * sc); g().lineTo(30 * sc, cy - 12 * sc); g().moveTo(-36 * sc, cy + 6 * sc); g().lineTo(14 * sc, cy + 6 * sc); g().stroke(); }
  if (kind === 1) { [C.teal, C.red, C.yellow, C.plum].forEach((c, i) => { g().fillStyle = c; g().fillRect((-44 + i * 24) * sc, cy - (20 + (i % 2) * 8) * sc, 20 * sc, (56 + (i % 2) * 8) * sc); }); }
  if (kind === 2) { g().fillStyle = C.white; g().beginPath(); g().ellipse(-22 * sc, cy - 6 * sc, 34 * sc, 22 * sc, 0, 0, 6.3); g().ellipse(26 * sc, cy + 12 * sc, 30 * sc, 20 * sc, 0, 0, 6.3); g().fill(); g().fillStyle = C.blue; for (let i = 0; i < 4; i++) { g().beginPath(); g().arc((-36 + i * 10) * sc, cy - 6 * sc, 3 * sc, 0, 6.3); g().fill(); } }
  if (kind === 3) { const pv = .3 + .7 * v; g().fillStyle = C.red; g().fillRect(-18 * sc, cy + 22 * sc, 36 * sc, 24 * sc); g().strokeStyle = C.green; g().lineWidth = 4 * sc; g().beginPath(); g().moveTo(0, cy + 22 * sc); g().lineTo(0, cy + (22 - 60 * pv) * sc); g().stroke(); g().fillStyle = C.green;
    for (let i = 0; i < Math.round(1 + 4 * v); i++) { const ly = cy + (14 - i * 12 * pv) * sc, sd = i % 2 ? 1 : -1; g().beginPath(); g().ellipse(sd * 12 * sc, ly, 12 * sc, 6 * sc, sd * .5, 0, 6.3); g().fill(); }
    if (v > .9) { g().fillStyle = C.yellow; g().beginPath(); g().arc(0, cy + (22 - 64 * pv) * sc, 9 * sc, 0, 6.3); g().fill(); } }
  if (kind === 4) { g().fillStyle = '#E6EAEE'; g().beginPath(); g().ellipse(0, cy - 16 * sc, 44 * sc, 20 * sc, 0, 0, 6.3); g().fill(); g().strokeStyle = '#4F7AA6'; g().lineWidth = 3 * sc; for (let i = 0; i < 5; i++) { g().beginPath(); g().moveTo((-30 + i * 15) * sc, cy + 8 * sc); g().lineTo((-36 + i * 15) * sc, cy + 24 * sc); g().stroke(); } }
  g().restore(); g().restore();
}
function lens(x, y, s, col, k, kind) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); cut(-50, -40, 100, 80, 14, '#3A3A44', k, .5); blob(0, 0, 34, 34, col, k + 1, .2, 0); blob(-10, -10, 10, 10, 'rgba(255,255,255,.6)', k + 2, 0, 0);
  g().strokeStyle = 'rgba(255,255,255,.5)'; g().lineWidth = 3; if (kind === 0) { g().beginPath(); g().arc(0, 0, 20, 0, 6.3); g().stroke(); } else if (kind === 1) { g().strokeRect(-16, -16, 32, 32); } else { g().beginPath(); g().moveTo(-20, 0); g().lineTo(20, 0); g().moveTo(0, -20); g().lineTo(0, 20); g().stroke(); } g().restore(); }

// ───────── 0. the studio: frames of photographs from the major stand in a pyramid, and the capstone frame is set on top
const studioCam = glide('studio', [-30, -240, .94], [25, -215, 1.0]);
function studioScene(t) {
  const cam = studioCam(t);
  P.ground(cam, C.wall, .4); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3060, C.wall, .4); for (let i = -6; i < 7; i++) cut(i * 320 - 8, -3000, 16, 2860, 0, C.wallD, 500 + i + 6, .1, 0, .1);
  // a paper backdrop on a roll, a softbox and a camera on a tripod
  cut(120, -1300, 520, 40, 18, C.woodD, 520, .4); cut(140, -1270, 480, 1110, 4, C.backdrop, 521, .5);
  cut(-640, -1150, 200, 150, 16, C.white, 522, .5); cut(-548, -1000, 16, 840, 4, '#555', 523, .3);
  // the pyramid of frames on a low plinth: three, then two, then the capstone set on top
  cut(-130, -300, 560, 140, 8, C.woodL, 530, .6);
  const F = [[30, -380, 0], [150, -380, 1], [270, -380, 2], [90, -540, 2], [210, -540, 0]];
  F.forEach(([fx, fy, kind], i) => photo(fx, fy, 112, 150, kind, Math.min(1.05, Math.max(0, SPR.card(t, .3 + i * .25))), 540 + i * 3, (i % 2 ? .02 : -.02)));
  const cs = wt('s1', 4) - .3, cp = eo(seg(t, cs, cs + .5)), csS = SPR.card(t, cs);
  if (csS > 0) { photo(150, lerp(-900, -700, cp), 120, 160, 3, Math.min(1.05, csS), 560, 0, 1, 1); const gl = seg(t, cs + .5, cs + .9) * (1 - seg(t, cs + 1.6, cs + 2.4)); if (gl > 0) { g().save(); g().globalAlpha = gl; g().strokeStyle = C.yellow; g().lineWidth = 8; g().strokeRect(150 - 70, -700 - 90, 140, 180); g().restore(); } }
  person('student', { x: -300, y: 30, s: .86, turn: .3, gaze: t < cs ? [.5, -.6] : [.6, -.85], expr: states(t, [[0, 'curious'], [cs + .3, 'pleased']]), armL: 'rest',
    armR: states(t, [[0, 'rest'], [cs - .5, 'raise'], [cs + .6, 'rest']]) }, t);
  person('mentor', { x: 400, y: 30, s: .86, turn: -.3, gaze: [-.5, -.7], expr: states(t, [[0, 'neutral'], [cs + .4, 'pleased']]), armL: 'rest', armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.floorD, .35); P.plant(-560, 170, .85, 590, C.teal); cut(380, 120, 200, 80, 10, '#3A3A44', 591, .5); blob(480, 160, 30, 30, C.glass, 592, .2, 0);
  return cam;
}

// ───────── 1. the darkroom: prints of past experiences come up in the trays; values written on a card; three lenses; the portfolio
const darkCam = glide('dark', [-25, -215, 1.0], [25, -200, 1.04]);
function darkScene(t) {
  const cam = darkCam(t);
  P.ground(cam, C.dark, .4); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3060, C.dark, .3);
  // the safelight and its glow
  const fl = .9 + .1 * Math.sin(t * 7) * Math.sin(t * 3.1);
  g().save(); g().globalAlpha = .35 * fl; blob(0, -1000, 520, 360, C.safe, 0, 0, 0); g().restore(); cut(-60, -1080, 120, 70, 14, C.safe, 600, .4); cut(-8, -1300, 16, 220, 4, '#222', 601, .2);
  // a drying line with prints pegged on it as they come up
  g().strokeStyle = 'rgba(240,220,210,.5)'; g().lineWidth = 3; g().beginPath(); g().moveTo(-560, -900); g().quadraticCurveTo(0, -860, 560, -900); g().stroke();
  // the counter and trays
  band(-4000, -330, 8000, 40, C.darkL, .3); cut(-4000, -290, 8000, 140, 0, '#2A1416', 602, .3);
  [[-300, C.tray], [0, C.tray], [300, C.tray]].forEach(([tx, c], i) => { cut(tx - 120, -360, 240, 40, 10, c, 610 + i, .4); cut(tx - 104, -352, 208, 18, 6, C.fluid, 613 + i, .1); });
  // reflecting on experiences: prints come up and are pegged on the line
  const re = [0, 1, 2].map(i => wt('s2', 1) - .3 + i * .4);
  [0, 1, 2].forEach(i => { const up = SPR.card(t, re[i]), dv = seg(t, re[i], re[i] + 1.2); if (up <= 0) return; const v = eio(clamp(up)), px = lerp(-300 + i * 300, -380 + i * 260, v), py = lerp(-400, -790, v);
    photo(px, py, 150, 190, i, Math.min(1.05, .6 + .4 * up), 620 + i * 3, Math.sin(t * 1.3 + i) * .03, .25 + .75 * dv); cut(px - 6, py - 106, 12, 26, 3, C.woodL, 630 + i, .2); });
  // values into words: a card under a heart fills with lines of marks
  const vw = SPR.card(t, wt('s2', 10) - .3), vt = seg(t, wt('s2', 11) - .1, wt('s2', 13) + .4);
  if (vw > 0) { const o = Math.min(1.05, vw); g().save(); g().translate(-300, -560); g().rotate(-.04); g().scale(o, o); cut(-110, -70, 220, 150, 10, C.paper, 640, .5); heart(0, -76, .7, C.red, 641);
    g().save(); g().beginPath(); g().rect(-90, -50, 180 * vt, 120); g().clip(); marks('wave', -80, -26, 160, 3, 'rgba(43,34,56,.6)', 34); g().restore(); g().restore(); }
  // approaches to professionalism: three different lenses
  const ap = [0, 1, 2].map(i => SPR.card(t, wt('s2', 14) - .2 + i * .25));
  [0, 1, 2].forEach(i => lens(130 + i * 140, -560 - (i === 1 ? 30 : 0), .9 * Math.min(1.05, Math.max(0, ap[i])), [C.teal, C.plum, C.orange][i], 650 + i * 4, i));
  // compile a portfolio: the prints slide into a case, which clasps shut
  const pc = SPR.card(t, wt('s2', 19) - .4), sh = eio(seg(t, wt('s2', 21) - .2, wt('s2', 22) + .2));
  if (pc > 0) { const o = Math.min(1.05, pc); g().save(); g().translate(330, -470); g().scale(o, o); cut(-150, -100, 300, 190, 12, C.woodD, 670, .6); cut(-150, -100 - 70 * (1 - sh), 300, 30 + 70 * (1 - sh) * 0, 10, '#5A3A24', 671, .4); cut(-24, -10, 48, 26, 6, C.yellow, 672, .3); g().restore(); }
  person('student', { x: -40, y: 30, s: .86, turn: 0, gaze: t < wt('s2', 8) ? [-.3, -.8] : t < wt('s2', 14) ? [-.6, -.5] : [.5, -.5], expr: states(t, [[0, 'curious'], [wt('s2', 4), 'pleased'], [wt('s2', 14), 'curious'], [wt('s2', 22), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('s2', 10) - .3, 'point'], [wt('s2', 13), 'rest']]), armR: states(t, [[0, 'rest'], [wt('s2', 14) - .3, 'point'], [wt('s2', 18), 'rest'], [wt('s2', 19) - .3, 'present'], [VEND('s2'), 'rest']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, '#24110F', .3); for (let i = 0; i < 3; i++) cut(-600 + i * 70, 110 - i * 8, 60, 90, 8, ['#4A4A55', '#5A5A66', '#3A3A44'][i], 690 + i, .4);
  return cam;
}

// ───────── 2. the open portfolio on a big table: growth from print to print across a timeline; the rainy print set aside; criteria
const albumCam = glide('album', [-25, -215, 1.0], [25, -200, 1.04]);
function albumScene(t) {
  const cam = albumCam(t);
  P.ground(cam, C.wall, .4); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3060, C.wall, .4); cut(-520, -1300, 380, 300, 20, C.glass, 700, .3); cut(-336, -1300, 12, 300, 2, C.white, 701, .1);
  band(-4000, -160, 8000, 2400, C.floor, .45);
  // the table and the open portfolio
  cut(-520, -420, 1040, 40, 10, C.woodL, 710, .8); cut(-490, -380, 26, 220, 4, C.woodD, 711, .4); cut(464, -380, 26, 220, 4, C.woodD, 712, .4);
  const op = SPR.card(t, span('album')[0] + .5);
  if (op > 0) { const o = Math.min(1.03, op); g().save(); g().translate(0, -780); g().scale(o, o); cut(-500, -200, 1000, 380, 12, C.woodD, 720, .6); cut(-480, -184, 470, 348, 8, C.paper, 721, .3); cut(10, -184, 470, 348, 8, C.paper, 722, .3); g().restore(); }
  // the whole semester: four prints of a plant growing, along a timeline
  const gr = seg(t, wt('s3', 7) - .3, wt('s3', 14) + .3);
  for (let i = 0; i < 4; i++) { const u = clamp(gr * 4.4 - i * 1.0); if (u <= 0) continue; photo(-370 + i * 245, -820, 170, 210, 3, Math.min(1.05, SPR.card(t, wt('s3', 7) - .3 + i * .5)), 730 + i * 3, (i % 2 ? .02 : -.02), 1, i / 3); }
  const tl = eio(seg(t, wt('s3', 11) - .2, wt('s3', 14) + .3)); if (tl > 0) { g().save(); g().strokeStyle = ACC.T; g().lineWidth = 6; g().lineCap = 'round'; g().beginPath(); g().moveTo(-450, -640); g().lineTo(lerp(-450, 450, tl), -640); g().stroke(); for (let i = 0; i < 4; i++) if (tl > (i * 245 + 80) / 900) { g().beginPath(); g().arc(-370 + i * 245, -640, 9, 0, 6.3); g().fillStyle = ACC.T; g().fill(); } if (tl > .95) { g().beginPath(); g().moveTo(450, -640); g().lineTo(430, -654); g().moveTo(450, -640); g().lineTo(430, -626); g().stroke(); } g().restore(); }
  // one bad morning: a rainy print, alone, is lifted out and set aside
  const bm = SPR.card(t, wt('s3', 20) - .3), aside = eio(seg(t, wt('s3', 23) + .1, wt('s3', 24) + .6));
  if (bm > 0) photo(lerp(0, -250, aside), lerp(-760, -520, aside), 210, 260, 4, Math.min(1.05, bm) * (1 - .45 * aside), 750, lerp(.04, -.2, aside), 1 - .35 * aside);
  // graded carefully against criteria: a card of criteria, checked row by row
  const cr = SPR.card(t, wt('s3', 27) - .3);
  if (cr > 0) { const o = Math.min(1.05, cr); g().save(); g().translate(310, -520); g().rotate(.04); g().scale(o, o); cut(-130, -110, 260, 220, 10, C.paper, 760, .6);
    for (let r = 0; r < 3; r++) { const y = -60 + r * 56; g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(-100, y - 4, 130, 8); g().strokeStyle = C.ink; g().lineWidth = 3; g().strokeRect(56, y - 18, 36, 36); check(74, y, .7 * clamp(SPR.card(t, wt('s3', 29) - .2 + r * .35))); }
    g().restore(); }
  person('student', { x: -400, y: 30, s: .86, turn: .3, gaze: [.6, -.7], expr: states(t, [[0, 'curious'], [wt('s3', 14), 'pleased'], [wt('s3', 21), 'neutral'], [wt('s3', 26), 'pleased']]), armL: 'rest',
    armR: states(t, [[0, 'rest'], [wt('s3', 7) - .3, 'point'], [wt('s3', 14), 'rest']]) }, t);
  person('mentor', { x: 420, y: 30, s: .86, turn: -.3, gaze: [-.5, -.8], expr: states(t, [[0, 'neutral'], [wt('s3', 15), 'curious'], [wt('s3', 29), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('s3', 23) - .2, 'open'], [wt('s3', 25), 'rest'], [wt('s3', 28) - .3, 'point'], [VEND('s3'), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.floorD, .35); P.mug(-560, 190, .8, C.plum, 790); P.books(420, 175, .85, 791);
  return cam;
}

// ───────── 3. the student teaches her own class and studies it in a cycle: plan, act, observe, reflect, round and round
const cycleCam = glide('cycle', [-25, -215, 1.0], [25, -200, 1.04]);
function cycleScene(t) {
  const cam = cycleCam(t);
  P.ground(cam, C.wall, .4); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3060, '#E6DCC6', .4); band(-4000, -260, 8000, 100, C.wallD, .3);
  cut(-600, -1000, 460, 300, 14, C.board, 800, .6); marks('wave', -560, -940, 180, 3, 'rgba(255,253,248,.7)', 50); marks('block', -340, -930, 180, 3, 'rgba(255,253,248,.7)', 50);
  band(-4000, -160, 8000, 2400, '#CDB892', .45);
  // the cycle: four marks round a ring, with an arrow that goes round twice
  const CX = 180, CY = -800, R = 210, ap = SPR.card(t, wt('s4', 2) - .3);
  const st = [0, 1, 2, 3].map(i => wt('s4', 8) - .2 + i * .2), hit = [wt('s4', 13), wt('s4', 14), wt('s4', 15), wt('s4', 17)];
  if (ap > 0) { const o = Math.min(1.05, ap); g().save(); g().translate(CX, CY); g().scale(o, o); g().strokeStyle = 'rgba(43,34,56,.25)'; g().lineWidth = 10; g().beginPath(); g().arc(0, 0, R, 0, 6.3); g().stroke();
    const run = seg(t, wt('s4', 10) - .3, VEND('s4') + .6) * 2 * Math.PI * 2; if (run > 0) { g().strokeStyle = ACC.T; g().lineWidth = 10; g().lineCap = 'round'; const a0 = -Math.PI / 2 + run - 1.2, a1 = -Math.PI / 2 + run; g().beginPath(); g().arc(0, 0, R, a0, a1); g().stroke();
      const hx = Math.cos(a1) * R, hy = Math.sin(a1) * R, d = a1 + Math.PI / 2; g().fillStyle = ACC.T; g().beginPath(); g().moveTo(hx + Math.cos(d) * 26, hy + Math.sin(d) * 26); g().lineTo(hx + Math.cos(d + 2.4) * 22, hy + Math.sin(d + 2.4) * 22); g().lineTo(hx + Math.cos(d - 2.4) * 22, hy + Math.sin(d - 2.4) * 22); g().closePath(); g().fill(); }
    // plan (a list with a pencil), act (a speech bubble), observe (an eye), reflect (a thought bubble)
    for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + i * Math.PI / 2, x = Math.cos(a) * R, y = Math.sin(a) * R, s = Math.min(1.05, Math.max(0, SPR.card(t, st[i]))) * (1 + .3 * Math.sin(Math.PI * seg(t, hit[i] - .25, hit[i] + .45))); if (s <= 0) continue;
      g().save(); g().translate(x, y); g().scale(s, s); blob(0, 0, 62, 62, C.paper, 810 + i, .5, .1);
      if (i === 0) { cut(-24, -30, 40, 56, 4, C.white, 820, .2); for (let j = 0; j < 3; j++) { g().fillStyle = 'rgba(43,34,56,.5)'; g().fillRect(-16, -18 + j * 14, 24, 5); } g().save(); g().rotate(.7); cut(10, -36, 10, 50, 3, C.yellow, 821, .2); g().restore(); }
      if (i === 1) { blob(0, -4, 34, 24, C.blue, 822, .2, 0); const tp = new Path2D(); tp.moveTo(-10, 14); tp.lineTo(-22, 32); tp.lineTo(6, 18); tp.closePath(); P.cutPath(tp, C.blue, .2, 0); marks('dot', -20, -6, 40, 1, 'rgba(255,253,248,.85)'); }
      if (i === 2) { g().fillStyle = C.white; g().beginPath(); g().ellipse(0, 0, 36, 20, 0, 0, 6.3); g().fill(); g().strokeStyle = C.ink; g().lineWidth = 4; g().stroke(); blob(0, 0, 13, 13, C.teal, 823, 0, 0); blob(0, 0, 6, 6, C.ink, 824, 0, 0); }
      if (i === 3) { blob(4, -8, 36, 24, '#EFE3F2', 825, .2, 0); blob(-22, 22, 9, 9, '#EFE3F2', 826, .2, 0); blob(-32, 36, 5, 5, '#EFE3F2', 827, .2, 0); for (let j = 0; j < 3; j++) blob(-10 + j * 14, -8, 4.5, 4.5, C.plum, 828 + j, 0, 0); }
      g().restore(); }
    g().restore(); }
  // her own classroom: children at desks
  const kx = [-140, 90, 320]; kx.forEach((x, i) => kid(x, -150, .6, i + 2, t, -.6)); kx.forEach((x, i) => { cut(x - 100, -230, 200, 26, 6, C.woodL, 840 + i, .5); cut(x - 90, -204, 14, 60, 3, C.woodD, 843 + i, .3); cut(x + 76, -204, 14, 60, 3, C.woodD, 846 + i, .3); });
  const talk = t > wt('s4', 14) - .2 && t < wt('s4', 15);
  person('student', { x: -390, y: 30, s: .86, turn: .35, gaze: t < wt('s4', 15) ? [.6, -.4] : [.5, -.8], expr: states(t, [[0, 'curious'], [wt('s4', 8), 'pleased'], [wt('s4', 16), 'curious'], [VEND('s4'), 'pleased']]),
    armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s4', 4) - .3, 'open'], [wt('s4', 9), 'rest'], [wt('s4', 13) - .2, 'think'], [wt('s4', 14) - .1, 'open'], [wt('s4', 16), 'rest']]), talk: talk ? 1 : 0, prop: { type: 'paper', hand: 'L' } }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-620, 210, 5, 300, 1, C.orange, '#B9662A', 870); P.plant(560, 170, .8, 880, C.teal);
  return cam;
}

// ───────── 4. a lawn at dusk: the box of one best method opens empty; a book of principles; a look through the camera at her own
// students and their setting; a frame built to fit them
const lawnCam = glide('lawn', [-30, -230, .95], [25, -210, 1.0]);
function lawnScene(t) {
  const cam = lawnCam(t);
  P.ground(cam, C.dusk, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.duskH, .3); band(-4000, -1700, 8000, 800, C.dusk, .2); band(-4000, -1000, 8000, 1200, C.duskL, .2);
  layer(g(), cam, W, FY, .6); for (let i = 0; i < 5; i++) { const tx = -900 + i * 440; blob(tx, -560 - (i % 2) * 60, 150, 170, ['#6C9460', '#7FA36A', '#5E8752'][i % 3], 905 + i, .4, .2); cut(tx - 14, -420, 28, 260, 4, C.woodD, 912 + i, .3); }
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, C.lawn, .45);
  // the gift box with a star: it opens on "no one best method" and is empty
  const bo = eio(seg(t, wt('s5', 3) - .2, wt('s5', 5) + .2)), bx = 250, by = -330, gone = seg(t, wt('s5', 10), wt('s5', 11) + .4);
  if (gone < 1) { g().save(); g().globalAlpha = 1 - gone; cut(bx - 70, by - 20, 140, 160, 10, '#2A1E3A', 920, .4); cut(bx - 110, by + 130, 220, 30, 8, C.woodD, 921, .3); cut(bx - 90, by - 20, 180, 120, 8, C.plum, 922, .5); cut(bx - 12, by - 20, 24, 120, 4, C.yellow, 923, .3);
    g().save(); g().translate(bx - 96, by - 30); g().rotate(-bo * 1.9); cut(0, -26, 192, 34, 8, C.plum, 924, .5); cut(84, -26, 24, 34, 4, C.yellow, 925, .3); const sp = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 12 : 28; sp[i ? 'lineTo' : 'moveTo'](96 + Math.cos(a) * r, -54 + Math.sin(a) * r); } sp.closePath(); P.cutPath(sp, C.yellow, .3, 0); g().restore();
    if (bo > .5) { const pf = seg(t, wt('s5', 5), wt('s5', 7) + .3); g().save(); g().globalAlpha = (1 - pf) * .8; for (let i = 0; i < 5; i++) blob(bx - 40 + i * 20, by - 40 - pf * 120 - (i % 2) * 20, 16 + pf * 20, 16 + pf * 20, '#EDE6F0', 930 + i, .1, 0); g().restore(); }
    g().restore(); }
  // the camera on its tripod
  const CX = -60, CYc = -520; cut(CX - 8, CYc + 40, 16, 340, 4, '#444', 940, .3); g().strokeStyle = '#444'; g().lineWidth = 10; g().beginPath(); g().moveTo(CX, CYc + 140); g().lineTo(CX - 70, -160); g().moveTo(CX, CYc + 140); g().lineTo(CX + 70, -160); g().stroke();
  cut(CX - 80, CYc - 40, 160, 90, 14, '#2E2E36', 941, .5); blob(CX + 90, CYc, 34, 34, '#3A3A44', 942, .3, 0); blob(CX + 90, CYc, 20, 20, C.glass, 943, .1, 0);
  // looking closely at her own students and setting: a viewfinder frame around the children and a tree
  const vf = seg(t, wt('s5', 16) - .3, wt('s5', 17) + .2), fx0 = 40, fx1 = 470, fy0 = -580, fy1 = -110;
  if (vf > 0) { g().save(); g().globalAlpha = vf; g().strokeStyle = 'rgba(255,253,248,.95)'; g().lineWidth = 7; const L = 50; for (const [x, y, sx, sy] of [[fx0, fy0, 1, 1], [fx1, fy0, -1, 1], [fx0, fy1, 1, -1], [fx1, fy1, -1, -1]]) { g().beginPath(); g().moveTo(x, y + sy * L); g().lineTo(x, y); g().lineTo(x + sx * L, y); g().stroke(); } g().restore(); }
  // build what works there: frame pieces in several colours fly in and join round the view
  const bw = [0, 1, 2, 3].map(i => SPR.card(t, wt('s5', 25) - .3 + i * .2));
  const sides = [[fx0, fy0, fx1 - fx0, 18, C.teal], [fx1 - 18, fy0, 18, fy1 - fy0, C.orange], [fx0, fy1 - 18, fx1 - fx0, 18, C.plum], [fx0, fy0, 18, fy1 - fy0, C.yellow]];
  sides.forEach(([x, y, w, h, col], i) => { const u = bw[i]; if (u <= 0) return; const v = Math.min(1, u), ox = [0, 300, 0, -300][i] * (1 - v), oy = [-300, 0, 300, 0][i] * (1 - v); cut(x + ox, y + oy, w, h, 6, col, 950 + i, .5); });
  check(fx1 + 10, fy0 - 40, Math.min(1, SPR.card(t, wt('s5', 28) + .1)) * 1.1);
  // the tree and the children in the view
  blob(400, -440, 52, 66, '#5E8752', 960, .4, .1); cut(392, -380, 16, 230, 4, C.woodD, 961, .3);
  { const kin = eo(seg(t, wt('s5', 15) - .6, wt('s5', 16) + .1)); if (kin > 0) { g().save(); g().globalAlpha = Math.min(1, kin * 2); kid(lerp(400, 150, kin), -60, .66, 1, t, -.4); kid(lerp(540, 290, kin), -60, .66, 6, t, -.2); g().restore(); } }
  // the mentor hands over a book of principles
  const gv = wt('s5', 13) - .2;
  person('mentor', { x: -440, y: 30, s: .86, turn: .3, gaze: [.6, -.5], expr: states(t, [[0, 'neutral'], [wt('s5', 7), 'pleased']]),
    armL: 'rest', armR: states(t, [[0, 'rest'], [gv - .5, 'present'], [gv + .7, 'rest']]), prop: t < gv + .1 ? { type: 'book', hand: 'R' } : null }, t);
  person('student', { x: -250, y: 30, s: .86, turn: .3, gaze: t < wt('s5', 3) ? [.3, -.6] : t < gv + .5 ? [-.5, -.5] : [.6, -.4], expr: states(t, [[0, 'curious'], [wt('s5', 7), 'neutral'], [gv + .3, 'pleased'], [wt('s5', 16), 'curious'], [wt('s5', 27), 'pleased']]),
    armL: states(t, [[0, 'rest'], [gv - .3, 'hold'], [gv + .6, 'rest']]), armR: states(t, [[0, 'rest'], [wt('s5', 25) - .3, 'point'], [VEND('s5') + .3, 'rest']]), prop: t >= gv + .1 ? { type: 'book', hand: 'L' } : null }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.lawnD, .35); P.plant(-560, 170, .85, 990, C.red); for (let i = 0; i < 6; i++) { const gx = 300 + i * 40; g().strokeStyle = '#4E7A44'; g().lineWidth = 5; g().beginPath(); g().moveTo(gx, 210); g().quadraticCurveTo(gx + 8, 150, gx + 20 * Math.sin(t + i), 120); g().stroke(); }
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 485', C.white, C.teal, -.02, 96], ['Professionalism', C.ink, C.yellow, .02, 72], ['in SLS', C.white, C.plum, -.015, 72]];
function openTitle(t) {
  const out = eo(seg(t, VO.s1 - .5, VO.s1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  TITLE.forEach(([txt, ink, bg, rot, sz], i) => { const y = [420, 570, 710][i];
    const s = SPR.card(t, .12 + i * .16); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540 + Math.sin(t * 1.3 + i) * 5, y + dy + Math.sin(t * 2.2 + i * 2) * 5); M.rotate(rot + Math.sin(t * 1.7 + i) * .012); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { studio: studioScene, dark: darkScene, album: albumScene, cycle: cycleScene, lawn: lawnScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const aperture = () => { const p = new Path2D(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .3; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 60, Math.sin(a) * 60); } p.closePath(); return p; };
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'curtain') P.curtain(M, A, B, u, '#2A1A1E', '#160C0E');
    else if (tr.kind === 'aperture') P.shapeIris(M, A, B, u, aperture, 540 + 330, 1150, 1, 22);
    else if (tr.kind === 'flip') P.flip(M, A, B, u);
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
  M.fillStyle = C.cream; M.fillRect(0, y0 - 40, W, 860); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 820, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.teal; M.fillText('COURSES · SLS 485', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Professionalism', y0 + 130, C.ink, C.yellow, -.03, 64], ['in SLS', y0 + 245, C.white, C.plum, .02, 64]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: “The capstone for', 'Second Language Studies majors.”', '', 'To see when SLS 485 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 485 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: VO.s1 - .5, type: 'title' });
for (let i = 0; i < 5; i++) EV.push({ t: .3 + i * .25, type: 'tick', pan: -.2 + i * .1 });
EV.push({ t: wt('s1', 4) - .3, type: 'drop', pan: .1 }, { t: wt('s1', 4) + .3, type: 'ding', pan: .1 });
EV.push({ t: TR[0].t0, type: 'wipe', d: .8, pan: 0 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('s2', 1) - .3 + i * .4, type: 'splash', pan: -.3 + i * .3 });
EV.push({ t: wt('s2', 10) - .3, type: 'land', pan: -.3 }, { t: wt('s2', 11) - .1, type: 'pencil', d: .9, pan: -.3 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('s2', 14) - .2 + i * .25, type: 'lock', pan: .1 + i * .15 });
EV.push({ t: wt('s2', 19) - .4, type: 'land', pan: .3 }, { t: wt('s2', 21) + .1, type: 'stamp', pan: .3 });
EV.push({ t: TR[1].t0, type: 'zoom', pan: .3 });
EV.push({ t: span('album')[0] + .5, type: 'flip', pan: 0 }); for (let i = 0; i < 4; i++) EV.push({ t: wt('s3', 7) - .3 + i * .5, type: 'paper', pan: -.4 + i * .25 });
EV.push({ t: wt('s3', 20) - .3, type: 'pop', pan: 0 }, { t: wt('s3', 23) + .1, type: 'toss', pan: -.3 }, { t: wt('s3', 27) - .3, type: 'land', pan: .3 });
for (let r = 0; r < 3; r++) EV.push({ t: wt('s3', 29) - .2 + r * .35, type: 'tick', pan: .3 });
EV.push({ t: TR[2].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('s4', 2) - .3, type: 'pop', pan: .2 }); for (let i = 0; i < 4; i++) EV.push({ t: [wt('s4', 13), wt('s4', 14), wt('s4', 15), wt('s4', 17)][i] - .2, type: 'dot', i, n: 4, pan: .2 });
EV.push({ t: wt('s4', 10) - .3, type: 'spin', d: 1.2, pan: .2 });
EV.push({ t: TR[3].t0, type: 'whip', d: .8, pan: 0 });
EV.push({ t: wt('s5', 3) - .2, type: 'lift', pan: -.1 }, { t: wt('s5', 5), type: 'pull', d: .5, pan: -.1 }, { t: wt('s5', 13) - .2, type: 'paper', pan: -.3 }, { t: wt('s5', 16) - .3, type: 'zoom', pan: .2 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('s5', 25) - .3 + i * .2, type: 'snip', pan: -.3 + i * .2 }); EV.push({ t: wt('s5', 28) + .1, type: 'ding', pan: .3 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
