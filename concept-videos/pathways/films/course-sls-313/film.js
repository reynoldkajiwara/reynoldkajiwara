// SLS 313, Techniques in Second Language Teaching: Listening and Speaking (vertical course film, 1080 x 1920, 30 fps), cut-paper
// look (kit/paper.js).
// World: a desert canyon through one day, from the rim at sunrise to a rope bridge at sunset. On the rim sound arcs cross the canyon
// to a cupped ear and leave a speaker in coloured marks (listening and speaking), a crate of signal things appears (materials) and a
// dust devil blurs the arcs until it is settled (the issues); in the ranger hut a lamp passes along shelves of horns, drums, shells
// and picture cards, and a big drum is remade small enough for the student's hands (adapting); on the canyon floor a voice crosses
// as a ribbon of marks that fall into grouped pebbles (decoding sounds into words) while a thought bubble holds a scene and a book
// (context and knowledge), the ribbon replays slowed in a loop (training the process), and a slate of question marks slides aside;
// and on the rope bridge the student's speech bubble, in her own bold pattern, reaches her listener clearly while a plain stencil
// is set aside.
// Care taken: no English word or digit appears on screen except the titles; speech is coloured marks and patterns. No accent,
// language or group is named or shown as better or worse: the student's own pattern stays bold and is understood. No named
// scholar, study or number. No logos, brands or real people.
// Scene changes, in this order: barn doors (the hut), a gust of sand, a split at the canyon's middle.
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

const GAP = { s1: 1.6, s2: .6, s3: .6, s4: .6 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 's4';
const DUR = +(VEND(LAST) + 2.6).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'rim', b: 'hut', kind: 'barn', t0: VO.s2 - .55, d: .8 },
  { a: 'hut', b: 'floor', kind: 'gust', t0: VO.s3 - .55, d: .9 },
  { a: 'floor', b: 'bridge', kind: 'split', t0: VO.s4 - .55, d: .8 },
];
const SCENE_AT = t => { let s = 'rim'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { dawn: '#F6D3A6', dawnL: '#FBE7C8', noon: '#9FCBE0', noonL: '#CFE6F0', dusk: '#E98A5B', duskL: '#F4B98A', sun: '#FBD46A', sand: '#E9C79A', sandD: '#D4A877',
  rock: '#C4673F', rockD: '#9E4A2E', rockL: '#D98A5E', mesa: '#B8775A', mesaD: '#93583F', wood: '#A8703F', woodD: '#74482A', woodL: '#C98F58', paper: '#FFFBF1', cream: '#F7F1E6',
  ink: '#25283A', teal: '#2C8B83', tealL: '#BFE3DC', mustard: '#E2B23B', plum: '#7A4E86', blue: '#3D6FB0', red: '#C8473A', green: '#6E9A4E', greenD: '#4F7A38', white: '#FFFDF8', slate: '#5E6A78' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[3, 3, 3, 2, 2, 4, 3, 3, 3], { 5: ACC.T, 10: ACC.B, 12: ACC.R, 19: ACC.P }],
  s2: [[2, 2, 3, 2, 2], { 1: ACC.T, 9: ACC.R }],
  s3: [[2, 3, 2, 2, 2, 3, 2, 2, 3, 3, 2, 1], { 7: ACC.B, 13: ACC.T, 15: ACC.T, 20: ACC.R, 24: ACC.P }],
  s4: [[1, 3, 2, 3, 2, 3, 4, 2, 2, 3, 3], { 9: ACC.T, 10: ACC.T, 20: ACC.P, 21: ACC.P, 23: ACC.B, 27: ACC.R }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));

function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function cross(x, y, s, col = '#9A8F86') { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 9; g().lineCap = 'round'; g().beginPath(); g().moveTo(-16, -16); g().lineTo(16, 16); g().moveTo(16, -16); g().lineTo(-16, 16); g().stroke(); g().restore(); }
function mesas(y, col, k, n = 5) { for (let i = 0; i < n; i++) { const x = -1600 + i * 800 + 200 * h1(i + k), w = 300 + 260 * h1(i * 3 + k), h = 160 + 180 * h1(i * 7 + k); const p = new Path2D(); p.moveTo(x - w / 2 - 60, y); p.lineTo(x - w / 2, y - h); p.lineTo(x + w / 2, y - h); p.lineTo(x + w / 2 + 60, y); p.closePath(); P.cutPath(p, col, .5, .3); } }
function cactus(x, y, s, k) { g().save(); g().translate(x, y); g().scale(s, s); cut(-18, -190, 36, 190, 18, C.green, k, .6); cut(-70, -130, 30, 70, 15, C.greenD, k + 1, .5); cut(-70, -80, 60, 26, 12, C.greenD, k + 2, .4); cut(40, -160, 30, 80, 15, C.green, k + 3, .5); cut(10, -100, 60, 26, 12, C.green, k + 4, .4); g().restore(); }
function strata(x0, x1, y0, y1, cols, k) { const n = cols.length, h = (y1 - y0) / n; for (let i = 0; i < n; i++) cut(x0, y0 + i * h, x1 - x0, h + 2, 0, cols[i], k + i, .2, 0, .3); }
// sound arcs travelling from a point in a direction (dir -1 left, 1 right); u is 0..1 of the travel
function arcs(x, y, dir, u, col, n = 3, spread = 260, a = 1) { if (u <= 0 || a <= 0) return; g().save(); g().strokeStyle = col; g().lineCap = 'round'; for (let i = 0; i < n; i++) { const v = (u * 1.4 - i * .2); if (v <= 0 || v > 1.2) continue; const r = 30 + v * spread; g().globalAlpha = a * clamp(1.2 - v); g().lineWidth = 10; g().beginPath(); g().arc(x, y, r, dir > 0 ? -.6 : Math.PI - .6, dir > 0 ? .6 : Math.PI + .6); g().stroke(); } g().restore(); }
// a speech bubble with a pattern of marks: kind 0 dots and zigzags (the student's), 1 plain stripes (a stencil)
function bubble(x, y, w, h, s, col, ink, k, kind = 0, bold = 1, a = 1, sharp = 1) { if (s <= 0 || a <= 0) return; g().save(); g().globalAlpha = a; g().translate(x, y); g().scale(s, s);
  const p = new Path2D(); p.roundRect(-w / 2, -h / 2, w, h, h * .4); p.moveTo(-w * .15, h / 2 - 2); p.lineTo(-w * .28, h / 2 + 34); p.lineTo(-w * .02, h / 2 - 2); P.cutPath(p, col, .6 * sharp, .2);
  g().strokeStyle = ink; g().fillStyle = ink; g().lineCap = 'round'; g().lineWidth = 6 + 4 * bold;
  if (kind === 0) { for (let i = 0; i < 4; i++) blob(-w * .34 + i * w * .22, -h * .16, 9 + 5 * bold, 9 + 5 * bold, ink, k + i, 0, 0); g().beginPath(); for (let i = 0; i <= 8; i++) g().lineTo(-w * .38 + i * w * .095, h * .16 + (i % 2 ? -1 : 1) * (8 + 8 * bold)); g().stroke(); }
  else { g().lineWidth = 7; for (let i = 0; i < 3; i++) { g().beginPath(); g().moveTo(-w * .36, -h * .22 + i * h * .22); g().lineTo(w * .36, -h * .22 + i * h * .22); g().stroke(); } }
  g().restore(); }

// ───────── 0. the rim at sunrise: arcs cross to a cupped ear (listening), leave a speaker (speaking); a crate of signal things;
// a dust devil blurs the arcs, then settles
const rimCam = glide('rim', [-30, -190, .98], [30, -170, 1.04]);
function rimScene(t) {
  const cam = rimCam(t);
  P.ground(cam, C.dawn, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.dawn, .3); band(-4000, -1500, 8000, 500, C.dawnL, .2);
  blob(-260, -1260 + 60 * (1 - eo(seg(t, 0, 8))), 120, 120, C.sun, 5, .2, 0);
  layer(g(), cam, W, FY, .6); mesas(-560, C.mesa, 3, 6); band(-4000, -560, 8000, 200, C.mesaD, .3);
  layer(g(), cam, W, FY, .8); strata(-4000, 4000, -420, -300, [C.rockL, C.rock, C.rockD], 10);
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, C.sand, .4); for (let i = 0; i < 10; i++) blob(-900 + i * 200 + 60 * h1(i), -120 + 30 * h1(i * 2), 26 + 16 * h1(i * 3), 12, C.sandD, 20 + i, .3, .2);
  cactus(560, -120, .9, 30); cactus(-560, -130, .7, 35);
  // idle life: two birds cross the morning sky, and a tumbleweed rolls along the far sand
  for (let i = 0; i < 2; i++) { const bx = -700 + ((t * 90 + i * 260) % 1700), by = -1000 - i * 70 + Math.sin(t * 2 + i) * 14, fl = Math.sin(t * 9 + i * 2) * 14; g().save(); g().strokeStyle = C.rockD; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().moveTo(bx - 26, by - fl); g().quadraticCurveTo(bx - 10, by - 12, bx, by); g().quadraticCurveTo(bx + 10, by - 12, bx + 26, by - fl); g().stroke(); g().restore(); }
  { const tx = -760 + t * 120, ty = -170 - Math.abs(Math.sin(t * 4)) * 26; g().save(); g().translate(tx, ty); g().rotate(t * 3); g().strokeStyle = C.mesaD; g().lineWidth = 4; for (let k = 0; k < 6; k++) { g().beginPath(); g().arc(0, 0, 18 + k * 4, k, k + 4); g().stroke(); } g().restore(); }
  // methods: a little signal post with three marks for three steps; materials: a crate with a horn, a drum and a cup telephone
  const me = SPR.card(t, wt('s1', 3) - .2), ma = SPR.card(t, wt('s1', 5) - .2);
  if (me > 0) { const o = Math.min(1, me); g().save(); g().translate(-80, -130); g().scale(o, o); cut(-8, -300, 16, 300, 4, C.woodD, 40, .5); cut(-90, -380, 180, 110, 10, C.cream, 41, .6);
    for (let i = 0; i < 3; i++) { const p = new Path2D(); const x = -60 + i * 50; p.moveTo(x, -345); p.lineTo(x + 26, -325); p.lineTo(x, -305); P.cutPath(p, [C.teal, C.mustard, C.plum][i], .2, 0); } g().restore(); }
  if (ma > 0) { const o = Math.min(1, ma); g().save(); g().translate(150, -140); g().scale(o, o); cut(-110, -110, 220, 110, 8, C.wood, 50, .8); cut(-110, -110, 220, 18, 4, C.woodD, 51, .3);
    blob(-60, -150, 44, 34, C.red, 52, .6); blob(-60, -150, 30, 22, '#E8A08A', 53, 0, 0);
    { const p = new Path2D(); p.moveTo(0, -130); p.lineTo(70, -190); p.lineTo(80, -130); p.closePath(); P.cutPath(p, C.mustard, .6, .2); }
    cut(80, -170, 30, 40, 6, C.tealL, 54, .5); g().strokeStyle = C.ink; g().lineWidth = 3; g().beginPath(); g().moveTo(95, -170); g().quadraticCurveTo(120, -230, 60, -200); g().stroke(); g().restore(); }
  // listening: arcs arrive at the student from across the canyon; speaking: arcs leave the mentor in coloured marks
  const dust = eio(seg(t, wt('s1', 19) - .3, wt('s1', 20) + .3)) * (1 - eio(seg(t, wt('s1', 24) - .1, wt('s1', 25) + .5)));
  const li = seg(t, wt('s1', 10) - .4, wt('s1', 10) + 1.8), sp = seg(t, wt('s1', 12) - .3, wt('s1', 12) + 1.8);
  const lia = li > 0 && li < 1 ? 1 : 0, rep = seg(t, wt('s1', 23), wt('s1', 25) + 1.2);
  arcs(-300, -400, 1, li, C.blue, 3, 200, lia); arcs(330, -420, 1, sp, C.red, 3, 230);
  arcs(-300, -400, 1, rep, C.blue, 3, 200, rep > 0 && rep < 1 ? 1 : 0);
  if (dust > 0) { g().save(); for (let i = 0; i < 14; i++) { const a = t * 5 + i, r = 40 + i * 14; g().globalAlpha = .55 * dust; blob(80 + Math.cos(a) * r * .7, -520 - i * 22 + Math.sin(a) * 12, 46 - i, 20, C.sandD, 60 + i, 0, 0); } g().restore(); }
  check(80, -760, Math.min(1, SPR.card(t, wt('s1', 25))) * 1.3);
  person('student', { x: -300, y: 30, s: .86, turn: -.25, gaze: t < wt('s1', 12) ? [-.6, -.4] : [.6, -.4], expr: states(t, [[0, 'curious'], [wt('s1', 10), 'pleased'], [wt('s1', 19), 'unsure'], [wt('s1', 25), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s1', 10) - .4, 'think'], [wt('s1', 13), 'rest']]), armR: 'rest' }, t);
  person('mentor', { x: 330, y: 30, s: .86, turn: .3, gaze: t < wt('s1', 15) ? [.6, -.5] : [-.6, -.5], talk: t > wt('s1', 12) - .3 && t < wt('s1', 13) + .6 ? .7 : 0, expr: states(t, [[0, 'neutral'], [wt('s1', 12), 'pleased'], [wt('s1', 19), 'unsure'], [wt('s1', 24), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s1', 12) - .3, 'open'], [wt('s1', 15), 'rest'], [wt('s1', 23) - .2, 'present'], [VEND('s1'), 'rest']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 190, 8000, 2400, C.sandD, .35); blob(-470, 170, 130, 56, C.rockL, 90, .8); blob(470, 175, 110, 50, C.rock, 91, .8); cactus(-660, 200, .6, 92);
  return cam;
}

// ───────── 1. the ranger hut: a lamp passes along shelves of horns, drums, shells, cup telephones and picture cards; a big drum
// is remade small enough for the student's hands
const hutCam = glide('hut', [-50, -190, 1.0], [50, -175, 1.05]);
function hutScene(t) {
  const cam = hutCam(t);
  P.ground(cam, C.woodL, .4); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3060, '#D9B58A', .4); for (let i = -12; i < 12; i++) cut(i * 130, -3000, 6, 2860, 2, '#C29A6C', 0, 0, 0, 0);
  // shelves
  const SY = [-1060, -860, -660];
  SY.forEach((y, r) => { cut(-500, y, 1000, 22, 4, C.woodD, 200 + r, .7);
    for (let c = 0; c < 5; c++) { const x = -400 + c * 200, kind = (r * 5 + c * 2) % 5, lit = seg(t, wt('s2', 1) - .3 + (c / 5) * 1.6, wt('s2', 1) + .2 + (c / 5) * 1.6), glow = lit > 0 && lit < 1 ? Math.sin(lit * Math.PI) : 0;
      if (glow > 0) blob(x, y - 60, 80, 70, 'rgba(255,231,168,.85)', 0, 0, 0);
      g().save(); g().translate(x, y); g().scale(1 + .08 * glow, 1 + .08 * glow);
      if (kind === 0) { const p = new Path2D(); p.moveTo(-50, -20); p.lineTo(40, -90); p.lineTo(50, -20); p.closePath(); P.cutPath(p, C.mustard, .5, .2); }
      else if (kind === 1) { cut(-46, -90, 92, 90, 10, C.red, 210 + c, .5); blob(0, -90, 46, 14, '#E8A08A', 0, 0, 0); }
      else if (kind === 2) { blob(0, -40, 50, 36, '#F2D2C4', 220 + c, .5); g().strokeStyle = C.rockD; g().lineWidth = 4; for (let k = 0; k < 4; k++) { g().beginPath(); g().moveTo(-30 + k * 18, -66); g().lineTo(-20 + k * 14, -10); g().stroke(); } }
      else if (kind === 3) { cut(-50, -60, 34, 60, 6, C.tealL, 230 + c, .5); cut(16, -60, 34, 60, 6, C.tealL, 231 + c, .5); g().strokeStyle = C.ink; g().lineWidth = 3; g().beginPath(); g().moveTo(-33, -60); g().quadraticCurveTo(0, -110, 33, -60); g().stroke(); }
      else { cut(-44, -100, 88, 100, 6, C.paper, 240 + c, .5); blob(-14, -62, 16, 16, C.sun, 0, 0, 0); cut(6, -50, 10, 40, 5, C.green, 0, 0, 0, 0); }
      g().restore(); } });
  // adapting: a big drum on the floor is remade smaller and lifted into the student's hands
  const ad = eio(seg(t, wt('s2', 9) - .4, wt('s2', 10) + .5)), dx = lerp(80, 300, ad), dy = lerp(-140, -270, ad), dw = lerp(260, 110, ad), dh = lerp(220, 90, ad);
  cut(dx - dw / 2, dy - dh, dw, dh, 14, C.red, 260, .7); blob(dx, dy - dh, dw / 2, dw * .12, '#E8A08A', 261, .2, 0); g().strokeStyle = C.mustard; g().lineWidth = 5; for (let i = 0; i < 4; i++) { g().beginPath(); g().moveTo(dx - dw / 2 + i * dw / 3, dy - dh); g().lineTo(dx - dw / 2 + (i + .5) * dw / 3, dy); g().stroke(); }
  if (ad > 0 && ad < 1) for (let k = 0; k < 4; k++) { const a = t * 6 + k * 1.6; blob(dx + Math.cos(a) * dw * .7, dy - dh / 2 + Math.sin(a) * dh * .5, 8, 8, C.mustard, 0, 0, 0); }
  check(dx + 110, dy - 160, Math.min(1, SPR.card(t, wt('s2', 10) + .3)) * 1.2);
  band(-4000, -140, 8000, 2400, C.wood, .4); g().fillStyle = 'rgba(70,40,18,.14)'; for (let i = -20; i < 20; i++) g().fillRect(i * 170, -140, 6, 2400);
  person('colleague', { x: -330, y: 30, s: .86, turn: .3, gaze: [lerp(-.6, .8, clamp(seg(t, wt('s2', 1) - .3, wt('s2', 1) + 1.6))), -.8], expr: states(t, [[0, 'curious'], [wt('s2', 9), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s2', 1) - .2, 'point'], [wt('s2', 7), 'rest']]) }, t);
  person('student', { x: 330, y: 30, s: .86, turn: -.3, gaze: t < wt('s2', 8) ? [-.5, -.8] : [-.3, -.3], expr: states(t, [[0, 'neutral'], [wt('s2', 8), 'curious'], [wt('s2', 10) + .3, 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s2', 9) - .1, 'hold'], [wt('s2', 10) + 1.4, 'rest']]), armR: states(t, [[0, 'rest'], [wt('s2', 9) - .1, 'hold'], [wt('s2', 10) + 1.4, 'rest']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 190, 8000, 2400, C.woodD, .35); P.books(-450, 160, .8, 290, [C.teal, C.red, C.mustard]); cut(380, 40, 160, 120, 10, C.woodL, 291, .8);
  return cam;
}

// ───────── 2. the canyon floor at noon: a voice crosses as a ribbon of marks that fall into grouped pebbles (decoding), while a
// thought bubble holds a scene and a book (context, knowledge); the ribbon replays slowed in a loop; a slate of question marks
// slides aside
const floorCam = glide('floor', [-30, -200, 1.0], [30, -180, 1.04]);
const MARKC = [C.blue, C.teal, C.mustard, C.plum, C.red];
function floorScene(t) {
  const cam = floorCam(t);
  P.ground(cam, C.noon, .35); layer(g(), cam, W, FY, .4); band(-4000, -3400, 8000, 3400, C.noon, .3); band(-4000, -1400, 8000, 600, C.noonL, .2);
  layer(g(), cam, W, FY, .8);
  // canyon walls on both sides
  { for (const d of [-1, 1]) { const p = new Path2D(); p.moveTo(d * 4000, -2600); p.lineTo(d * 470, -2600); p.lineTo(d * 400, -1700); p.lineTo(d * 470, -1100); p.lineTo(d * 390, -200); p.lineTo(d * 4000, -200); p.closePath(); P.cutPath(p, d < 0 ? C.rock : C.rockD, .6, .3); }
    g().fillStyle = 'rgba(158,74,46,.35)'; for (let i = 0; i < 8; i++) { g().fillRect(-1400, -2400 + i * 260, 990, 10); g().fillRect(420, -2300 + i * 260, 990, 10); } }
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, C.sand, .4);
  // the voice: a ribbon of coloured marks from the colleague (right) toward the student (left)
  const rib = seg(t, VO.s3 + .3, wt('s3', 7)), slow = seg(t, wt('s3', 16) - .2, wt('s3', 20) + .6);
  const ribbonOn = (rib > 0 && rib < 1.0) || (slow > 0 && slow < 1);
  const ru = slow > 0 && slow < 1 ? slow : rib, speed = slow > 0 && slow < 1 ? 1.5 : 5;
  if (ribbonOn) { g().save(); g().strokeStyle = 'rgba(37,40,58,.18)'; g().lineWidth = 34; g().lineCap = 'round'; g().beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30 * ru, x = lerp(300, -260, u), y = -760 + Math.sin(u * 9 - t * speed) * 26; i ? g().lineTo(x, y) : g().moveTo(x, y); } g().stroke(); g().restore();
    for (let i = 0; i < 12; i++) { const u = (i / 12) * ru, x = lerp(300, -260, u), y = -760 + Math.sin(u * 9 - t * speed) * 26; blob(x, y, 12, 12, MARKC[i % 5], 300 + i, .2, 0); } }
  if (slow > 0 && slow < 1) { g().save(); g().strokeStyle = ACC.T; g().lineWidth = 7; g().lineCap = 'round'; g().beginPath(); g().arc(20, -760, 120, -2.6 + slow * 2, -2.6 + slow * 2 + 4.4); g().stroke(); const a = -2.6 + slow * 2 + 4.4; const p = new Path2D(); p.moveTo(20 + Math.cos(a) * 140, -760 + Math.sin(a) * 140); p.lineTo(20 + Math.cos(a) * 100, -760 + Math.sin(a) * 100); p.lineTo(20 + Math.cos(a + .25) * 120, -760 + Math.sin(a + .25) * 120); p.closePath(); g().fillStyle = ACC.T; g().fill(p); g().restore(); }
  // decoding sounds into words: the marks fall as pebbles onto a flat rock, in groups with gaps between them
  cut(-430, -560, 400, 50, 22, C.rockL, 320, .8);
  const dec = seg(t, wt('s3', 7) - .2, wt('s3', 10) + .3), grp = eio(seg(t, wt('s3', 9) - .1, wt('s3', 10) + .3)), regrp = eio(seg(t, wt('s3', 18), wt('s3', 20) + .4));
  for (let i = 0; i < 9; i++) { const f = clamp(dec * 10 - i); if (f <= 0) continue; const gi = Math.floor(i / 3), xi = -400 + i * 36 + lerp(0, gi * 40, grp) - (regrp > 0 && regrp < 1 ? Math.sin(regrp * Math.PI) * gi * 30 : 0);
    blob(xi, -578 - (1 - eio(f)) * 160, 16, 14, MARKC[i % 5], 330 + i, .4, 0); }
  // context and knowledge: a thought bubble holds a scene (sun and cactus), then a book
  const cx = SPR.card(t, wt('s3', 13) - .2), kn = SPR.card(t, wt('s3', 15) - .2);
  if (cx > 0) { const o = Math.min(1, cx); g().save(); g().translate(-300, -860); g().scale(o, o); blob(0, 0, 150, 100, C.white, 340, .6); blob(-120, 110, 22, 18, C.white, 341, .4); blob(-150, 150, 12, 10, C.white, 342, .3);
    blob(-70, -30, 30, 30, C.sun, 343, .2, 0); cut(-40, 40, 140, 16, 6, C.sandD, 0, 0, 0, 0); cactus(-60, 50, .32, 344);
    if (kn > 0) { const k = Math.min(1, kn); g().save(); g().translate(70, 0); g().scale(k, k); cut(-50, -40, 46, 70, 4, C.teal, 345, .4); cut(4, -40, 46, 70, 4, C.teal, 346, .4); g().fillStyle = C.paper; g().fillRect(-44, -32, 36, 56); g().fillRect(10, -32, 36, 56); g().restore(); }
    g().restore(); }
  // both together: a line from the pebbles and one from the bubble meet at a lit lantern
  const mt = SPR.card(t, wt('s3', 15) + .25);
  if (mt > 0) { const o = Math.min(1, mt); g().save(); g().globalAlpha = clamp(mt * 2); g().strokeStyle = 'rgba(37,40,58,.45)'; g().lineWidth = 5; g().setLineDash([10, 9]); g().beginPath(); g().moveTo(-140, -600); g().lineTo(-40, -640); g().moveTo(-170, -800); g().lineTo(-60, -680); g().stroke(); g().restore();
    g().save(); g().translate(-10, -660); g().scale(o, o); blob(0, 0, 60, 60, 'rgba(255,231,168,.8)', 0, 0, 0); cut(-22, -34, 44, 64, 10, C.mustard, 350, .5); cut(-12, -46, 24, 14, 4, C.woodD, 351, .3); g().restore(); }
  // instead of only testing comprehension afterward: a slate of question marks appears, then slides aside and fades
  const sl = SPR.card(t, wt('s3', 23) - .2), off = eio(seg(t, wt('s3', 26) - .1, wt('s3', 26) + .7));
  if (sl > 0) { const o = Math.min(1, sl); g().save(); g().globalAlpha = 1 - .75 * off; g().translate(360 + off * 120, -820); g().rotate(.05 + off * .15); g().scale(o, o); cut(-120, -100, 240, 200, 12, C.woodD, 360, .7); cut(-104, -84, 208, 168, 6, C.slate, 361, .2);
    g().fillStyle = C.white; g().font = '800 64px Fraunces'; g().textAlign = 'center'; g().textBaseline = 'middle'; for (let i = 0; i < 3; i++) g().fillText('?', -60 + i * 60, 0); g().restore(); }
  person('student', { x: -330, y: 30, s: .86, turn: .3, gaze: t < wt('s3', 12) ? [.7, -.6] : t < wt('s3', 16) ? [-.2, -.9] : [.6, -.5], expr: states(t, [[0, 'curious'], [wt('s3', 10), 'neutral'], [wt('s3', 15), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s3', 7) - .2, 'present'], [wt('s3', 11), 'rest']]) }, t);
  person('colleague', { x: 300, y: 30, s: .86, turn: -.35, gaze: [-.7, -.5], talk: rib > 0 && rib < .9 ? .7 : (slow > .05 && slow < .9 ? .5 : 0), expr: states(t, [[0, 'neutral'], [wt('s3', 15), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [VO.s3 + .2, 'open'], [wt('s3', 8), 'rest']]) }, t);
  person('mentor', { x: 40, y: 50, s: .78, turn: 0, gaze: t < wt('s3', 16) ? [-.4, -.6] : [.2, -.9], expr: states(t, [[0, 'neutral'], [wt('s3', 16), 'pleased'], [wt('s3', 23), 'curious'], [wt('s3', 26), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s3', 16) - .3, 'raise'], [wt('s3', 21), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.sandD, .35); blob(-480, 175, 120, 54, C.rock, 380, .8); blob(500, 180, 140, 60, C.rockL, 381, .8); cactus(640, 190, .55, 382);
  return cam;
}

// ───────── 3. the rope bridge at sunset: the student's bubble, in her own bold pattern, crosses and is understood; a plain stencil
// is set aside
const bridgeCam = glide('bridge', [-20, -210, 1.0], [20, -195, 1.04]);
function bridgeScene(t) {
  const cam = bridgeCam(t);
  P.ground(cam, C.dusk, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.dusk, .3); band(-4000, -1700, 8000, 700, C.duskL, .2);
  blob(300, -640 + 80 * eo(seg(t, span('bridge')[0], DUR)), 130, 130, C.sun, 400, .2, 0);
  layer(g(), cam, W, FY, .6); mesas(-560, '#9C5A4A', 9, 6);
  layer(g(), cam, W, FY, 1);
  // two cliffs with the gap between them
  for (const d of [-1, 1]) { const p = new Path2D(); p.moveTo(d * 4000, -140); p.lineTo(d * 220, -140); p.lineTo(d * 190, 600); p.lineTo(d * 4000, 600); p.closePath(); P.cutPath(p, d < 0 ? C.rock : C.rockD, .8, .3); }
  band(-4000, -160, 3780, 40, C.sandD, .3); band(220, -160, 3780, 40, C.sandD, .3);
  // the rope bridge
  g().save(); g().strokeStyle = C.woodD; g().lineWidth = 6; for (const yy of [-260, -150]) { g().beginPath(); g().moveTo(-300, yy); g().quadraticCurveTo(0, yy + 70, 300, yy); g().stroke(); } g().restore();
  for (let i = 0; i < 13; i++) { const x = -270 + i * 45, y = -150 + 70 * (1 - Math.pow((x / 300), 2)) * .5 * 2 * .5 + Math.sin(t * 2 + i) * 2; cut(x - 18, y - 6, 36, 14, 3, C.woodL, 410 + i, .4); }
  for (const x of [-300, 300]) cut(x - 10, -300, 20, 160, 4, C.woodD, 430 + (x > 0), .6);
  // the goal: the student's bubble crosses and arrives; a lantern lights on the listener's side
  const go = seg(t, wt('s4', 2) - .2, wt('s4', 9) + .2), bold = eio(seg(t, wt('s4', 20) - .2, wt('s4', 21) + .4)), sharp = eio(seg(t, wt('s4', 23) - .2, wt('s4', 24) + .4));
  const bs = SPR.card(t, wt('s4', 2) - .2);
  if (bs > 0) { const x = lerp(-260, 170, eio(go)), y = -700 - Math.sin(eio(go) * Math.PI) * 120 + Math.sin(t * 2.4) * 10; bubble(x, y, 260, 150, Math.min(1, bs) * (1 + .1 * bold), '#F6D58A', bold > .5 ? C.plum : '#8E6A9A', 440, 0, .6 + .8 * bold, 1, .6 + .6 * sharp); }
  const un = SPR.card(t, wt('s4', 9) - .1);
  if (un > 0) { const o = Math.min(1, un); g().save(); g().translate(310, -560 + Math.sin(t * 1.9) * 6); g().scale(o, o); blob(0, 0, 66 + 6 * Math.sin(t * 3), 66 + 6 * Math.sin(t * 3), 'rgba(255,231,168,.85)', 0, 0, 0); cut(-24, -36, 48, 68, 10, C.mustard, 450, .5); cut(-12, -48, 24, 14, 4, C.woodD, 451, .3); g().restore(); }
  check(310, -700, Math.min(1, SPR.card(t, wt('s4', 10))) * 1.3);
  // not to sound like a native speaker: a plain grey stencil is offered over the bubble, then set aside
  const st = SPR.card(t, wt('s4', 11) - .2), away = eio(seg(t, wt('s4', 17) - .1, wt('s4', 18) + .3));
  if (st > 0 && away < 1) { g().save(); g().globalAlpha = (1 - away) * .9; bubble(80 - away * 300, -930 - away * 80, 240, 130, Math.min(1, st), '#D8D2CA', '#A39A90', 460, 1); g().restore(); cross(80 - away * 300, -930 - away * 80, Math.min(1, SPR.card(t, wt('s4', 16))) * (1 - away) * 1.3); }
  // go together: a second check by the bubble
  check(330, -880, Math.min(1, SPR.card(t, wt('s4', 27) - .1)) * 1.5, ACC.P);
  person('student', { x: -420, y: 30, s: .86, turn: .35, gaze: t < wt('s4', 11) ? [.7, -.6] : t < wt('s4', 18) ? [.4, -.9] : [.8, -.5], talk: go > 0 && go < .6 ? .7 : 0, expr: states(t, [[0, 'curious'], [wt('s4', 10), 'pleased'], [wt('s4', 11), 'neutral'], [wt('s4', 18), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s4', 2) - .3, 'open'], [wt('s4', 8), 'rest'], [wt('s4', 20) - .2, 'raise'], [wt('s4', 25), 'rest']]) }, t);
  person('colleague', { x: 420, y: 30, s: .86, turn: -.35, gaze: t < wt('s4', 9) ? [-.7, -.6] : [-.5, -.4], expr: states(t, [[0, 'curious'], [wt('s4', 9), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s4', 9) - .1, 'wave'], [wt('s4', 12), 'rest'], [wt('s4', 26), 'raise']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 210, 8000, 2400, C.rockD, .35); blob(-480, 175, 120, 54, C.rockL, 480, .8); cactus(-640, 200, .55, 481); blob(520, 180, 130, 56, C.rock, 482, .8);
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 313', C.white, C.teal, -.02, 92], ['Techniques in Second', C.ink, C.mustard, .02, 60], ['Language Teaching:', C.ink, C.mustard, -.015, 60], ['Listening and Speaking', C.white, C.rockD, .015, 64]];
function openTitle(t) {
  const out = eo(seg(t, VO.s1 - .5, VO.s1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  TITLE.forEach(([txt, ink, bg, rot, sz], i) => { const y = [420, 560, 670, 800][i];
    const s = SPR.card(t, .12 + i * .14); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540 + Math.sin(t * 1.3 + i) * 5, y + dy + Math.sin(t * 2.2 + i * 2) * 5); M.rotate(rot + Math.sin(t * 1.7 + i) * .012); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { rim: rimScene, hut: hutScene, floor: floorScene, bridge: bridgeScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'barn') P.barnDoor(M, A, B, u);
    else if (tr.kind === 'gust') P.gust(M, A, B, u, 6, [C.sand, C.sandD, C.rockL, C.rock, '#F2DDB8']);
    else if (tr.kind === 'split') P.split(M, A, B, u);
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
  const y0 = 200 - (POSTER ? 0 : (1 - eo(a)) * 90), k = POSTER ? 1 : SPR.text(t - TSTART(), 0);
  M.globalAlpha = POSTER ? 1 : Math.min(1, a * 3);
  M.fillStyle = C.cream; M.fillRect(0, y0 - 40, W, 880); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 840, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.teal; M.fillText('COURSES · SLS 313', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Techniques in Second Language', y0 + 120, C.white, C.teal, -.025, 52], ['Teaching:', y0 + 215, C.white, C.teal, .02, 52], ['Listening and Speaking', y0 + 315, C.white, C.rockD, -.015, 58]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: “Covers methods', 'and materials for teaching listening and speaking', 'in a second language, and the issues that come', 'up in teaching them.”', '', 'To see when SLS 313 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 440 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 313 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 4; i++) EV.push({ t: .12 + i * .14, type: 'pop', pan: -.3 + i * .2 });
EV.push({ t: VO.s1 - .5, type: 'title' });
EV.push({ t: wt('s1', 3) - .2, type: 'land', pan: -.1 }, { t: wt('s1', 5) - .2, type: 'land', pan: .2 }, { t: wt('s1', 10) - .4, type: 'arc', d: .9, pan: -.4 }, { t: wt('s1', 12) - .3, type: 'arc', d: .9, pan: .4 }, { t: wt('s1', 19) - .3, type: 'wipe', d: .8, pan: 0 }, { t: wt('s1', 25), type: 'ding', pan: 0 });
EV.push({ t: TR[0].t0, type: 'whip', d: .5, pan: 0 });
EV.push({ t: wt('s2', 1) - .3, type: 'grow', d: 1.6, pan: -.2 }, { t: wt('s2', 9) - .4, type: 'spin', d: .8, pan: .2 }, { t: wt('s2', 10) + .3, type: 'ding', pan: .3 });
EV.push({ t: TR[1].t0, type: 'wipe', d: .9, pan: 0 });
EV.push({ t: VO.s3 + .3, type: 'stream', d: 1.6, pan: .3 });
for (let i = 0; i < 9; i++) EV.push({ t: wt('s3', 7) - .2 + (wt('s3', 10) + .5 - wt('s3', 7)) * (i + .7) / 10, type: 'dot', i, n: 9, pan: -.3 });
EV.push({ t: wt('s3', 13) - .2, type: 'bubble', pan: -.3 }, { t: wt('s3', 15) - .2, type: 'pop', pan: -.2 }, { t: wt('s3', 15) + .25, type: 'ding', pan: 0 }, { t: wt('s3', 16) - .2, type: 'stream', d: 1.6, pan: .2 }, { t: wt('s3', 23) - .2, type: 'chalk', d: .6, pan: .4 }, { t: wt('s3', 26) - .1, type: 'paper', pan: .4 });
EV.push({ t: TR[2].t0, type: 'split', pan: 0 });
EV.push({ t: wt('s4', 2) - .2, type: 'bubble', pan: -.3 }, { t: wt('s4', 9) - .1, type: 'pop', pan: .4 }, { t: wt('s4', 10), type: 'ding', pan: .4 }, { t: wt('s4', 11) - .2, type: 'paper', pan: 0 }, { t: wt('s4', 17) - .1, type: 'toss', pan: -.3 }, { t: wt('s4', 20) - .2, type: 'grow', d: .7, pan: 0 }, { t: wt('s4', 27) - .1, type: 'ding', pan: .2 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
