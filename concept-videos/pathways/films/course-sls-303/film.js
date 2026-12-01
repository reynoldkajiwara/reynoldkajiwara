// SLS 303, Second Language Teaching (vertical course film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a forest summer camp from a bright morning to a lantern-lit night. On the trail a signpost grows arrows for the many
// ways of teaching (a survey); round the campfire the lesson is spoken, and its sound carries round the circle (oral
// instruction); at the creek two campers talk, and their speech bubbles drop into the water as stepping stones to a flag on
// the far bank (communication as the goal and the way there); on the dock at sunset a learner's slip is met first with a
// recast (the right mark said back, the talk flowing on) and then with a prompt (a pause the learner fills herself); and in
// the cabin at night a question-answer-feedback loop gives way to genuine questions and pair and group talk.
// Care taken: no English word appears on screen except the titles; speech is abstract marks, and a learner's slip is one
// mark in a different colour, never a joke. No logos, brands or real people.
// Scene changes, in this order: a gust of leaves, water rising, a corner peel, vertical blinds like cabin planks.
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

const GAP = { s1: 1.3, s2: .25, s3: .25, s4: .25, s5: .25 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 's5';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'trail', b: 'fire', kind: 'gust', t0: VO.s2 - .45, d: .9 },
  { a: 'fire', b: 'creek', kind: 'wave', t0: VO.s3 - .4, d: .85 },
  { a: 'creek', b: 'dock', kind: 'peel', t0: VO.s4 - .4, d: .8 },
  { a: 'dock', b: 'cabin', kind: 'blinds', t0: VO.s5 - .4, d: .8 },
];
const SCENE_AT = t => { let s = 'trail'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { sky: '#CFE6D8', skyD: '#A8CDB9', moss: '#5E8C4A', mossD: '#3F6B34', leaf: '#7FAE5A', fir: '#2E5B3E', firD: '#1E4230', bark: '#7A5235', barkD: '#4F3320', earth: '#B58A5A', earthD: '#8A653E',
  dusk: '#3B3560', duskD: '#26224A', fire: '#F0883A', fireL: '#FFD166', water: '#6FB3C8', waterD: '#4A8FA8', waterL: '#BFE3EC', sunset: '#F2A65A', sunsetL: '#F7D08A', plum: '#7A4E86',
  wood: '#B07A48', woodD: '#7A5030', cabin: '#8A5A36', cabinD: '#5E3A22', lamp: '#FFD88A', cream: '#F7F1E6', white: '#FFFDF8', ink: '#25283A', red: '#C8473B', redD: '#94302A',
  teal: '#2E8C84', mustard: '#E2A93B', navy: '#2C3E6B', sage: '#DDEFE0' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[4, 3, 2, 2, 4], { 4: ACC.T, 8: ACC.P, 12: ACC.B, 14: ACC.R }],
  s2: [[4, 3, 3], { 8: ACC.R, 9: ACC.T }],
  s3: [[3, 2, 3, 3, 3, 3, 4, 3], { 5: ACC.T, 6: ACC.T, 7: ACC.T, 10: ACC.P, 13: ACC.R, 20: ACC.B }],
  s4: [[3, 3, 3, 3, 2, 4, 4, 3, 3], { 5: ACC.R, 13: ACC.T, 16: ACC.P, 27: ACC.B }],
  s5: [[4, 3, 2, 2, 2, 2, 5, 4, 3], { 8: ACC.B, 10: ACC.T, 12: ACC.P, 13: ACC.R, 16: ACC.T, 18: ACC.T, 26: ACC.R }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F', '#D8A47A'];
const TOPS = [C.red, C.navy, C.mustard, C.plum, C.teal, '#E07A5F', '#3D7A5A'];

function marks(kind, x, y, w, rows, col = 'rgba(37,40,58,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round'; g().lineJoin = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
const KINDS = ['wave', 'dot', 'block'];
function bubPath(w, h, tail) { const p = new Path2D(); p.roundRect(-w / 2, -h / 2, w, h, h / 2.4); if (tail) { p.moveTo(tail * w * .12, h / 2 - 4); p.lineTo(tail * w * .34, h / 2 + 46); p.lineTo(tail * w * .3, h / 2 - 4); p.closePath(); } return p; }
function bub(x, y, w, h, col, s, kind, tail = -1, rows = 2) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); P.cutPath(bubPath(w, h, tail), col, .7, .2); if (kind) marks(kind, -w / 2 + 34, -(rows - 1) * 15, w - 68, rows); g().restore(); }
// a row of word-like blocks; one block (bad) can be a different colour: the slip, or its fix
function sayRow(x, y, n, bad = -1, badCol = C.red, gapAt = -1, s = 1) {
  g().save(); g().translate(x, y); g().scale(s, s); for (let i = 0; i < n; i++) { if (i === gapAt) { g().fillStyle = 'rgba(37,40,58,.45)'; for (let k = 0; k < 3; k++) { g().beginPath(); g().arc(-n * 22 + i * 44 + 6 + k * 12, 6, 4.5, 0, 6.3); g().fill(); } continue; }
    g().fillStyle = i === bad ? badCol : 'rgba(37,40,58,.55)'; g().beginPath(); g().roundRect(-n * 22 + i * 44, -10, 34, 20, 6); g().fill(); } g().restore();
}
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function qmark(x, y, s, col = C.redD) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 11; g().lineCap = 'round'; g().beginPath(); g().arc(0, -16, 22, Math.PI * 1.05, Math.PI * 2.4); g().lineTo(0, 14); g().stroke(); g().fillStyle = col; g().beginPath(); g().arc(0, 38, 7, 0, 6.3); g().fill(); g().restore(); }
function fir(x, y, s = 1, k = 0, col = C.fir, colD = C.firD) {
  g().save(); g().translate(x, y); g().scale(s, s); cut(-16, -70, 32, 80, 4, C.barkD, k, .4);
  for (let i = 0; i < 4; i++) { const w = 180 - i * 38, y0 = -60 - i * 95; const p = new Path2D(); p.moveTo(-w, y0); p.lineTo(0, y0 - 180); p.lineTo(w, y0); p.closePath(); P.cutPath(p, i % 2 ? col : colD, .6, .2); }
  g().restore();
}
function trunk(x, w, col, k) { cut(x - w / 2, -3000, w, 3000, w / 3, col, k, .5); }
function fern(x, y, s, k) { g().save(); g().translate(x, y); g().scale(s, s); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * .42 + Math.sin(P.BOIL * .7 + i + k) * .03, L = 150 + 40 * h1(i + k); g().save(); g().rotate(a + Math.PI / 2); const p = new Path2D(); p.moveTo(0, 0); p.quadraticCurveTo(-30, -L * .5, 0, -L); p.quadraticCurveTo(30, -L * .5, 0, 0); P.cutPath(p, i % 2 ? C.leaf : C.moss, .6, .2); g().restore(); } g().restore(); }
function lantern(x, y, s, t, k = 0) { g().save(); g().translate(x, y); g().scale(s, s); g().fillStyle = `rgba(255,216,138,${.22 + .05 * Math.sin(t * 5 + k)})`; g().beginPath(); g().arc(0, 0, 120, 0, 6.3); g().fill(); cut(-30, -40, 60, 80, 10, C.lamp, k, .6); cut(-36, -52, 72, 16, 4, C.ink, k + 1, .4); cut(-36, 36, 72, 14, 4, C.ink, k + 2, .4); g().restore(); }
// the icons on the signpost arrows: an open book, a loop of repeats, a lamp bulb, two bubbles
function icon(kind, x, y, s) {
  g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = C.ink; g().fillStyle = C.ink; g().lineWidth = 6; g().lineCap = 'round'; g().lineJoin = 'round';
  if (kind === 'book') { cut(-38, -22, 36, 44, 4, C.white, 0, .2, 0, 0); cut(2, -22, 36, 44, 4, C.white, 0, .2, 0, 0); g().fillStyle = 'rgba(37,40,58,.5)'; for (let i = 0; i < 3; i++) { g().fillRect(-32, -12 + i * 11, 24, 4); g().fillRect(8, -12 + i * 11, 24, 4); } }
  else if (kind === 'loop') { g().beginPath(); g().arc(0, 0, 22, .3, 5.6); g().stroke(); g().beginPath(); g().moveTo(18, -22); g().lineTo(20, -6); g().lineTo(6, -12); g().stroke(); }
  else if (kind === 'bulb') { blob(0, -6, 20, 22, C.fireL, 0, .2, 0); g().fillRect(-9, 16, 18, 10); }
  else { cut(-36, -24, 40, 26, 10, C.teal, 0, .2, 0, 0); cut(-2, -2, 40, 26, 10, C.mustard, 0, .2, 0, 0); }
  g().restore();
}

// ───────── 0. the trail in the morning: a signpost grows arrows for many ways of teaching
const trailCam = glide('trail', [-20, -320, .86], [20, -300, .92]);
const ARROWS = [[4, -1, 'book', C.mustard], [8, 1, 'loop', C.red], [12, -1, 'bulb', C.teal], [14, 1, 'talk', C.plum]];
function trailScene(t) {
  const cam = trailCam(t);
  P.ground(cam, C.sky, .4); layer(g(), cam, W, FY, .5);
  band(-4000, -2600, 8000, 2600, C.sky, .3); for (let i = 0; i < 14; i++) trunk(-1600 + i * 240 + 60 * h1(i), 50 + 30 * h1(i * 2), C.skyD, 10 + i);
  layer(g(), cam, W, FY, .75); for (let i = 0; i < 10; i++) fir(-1300 + i * 290 + 50 * h1(i * 3), -120, .75 + .25 * h1(i), 30 + i);
  // sunbeams through the trees
  g().save(); g().globalAlpha = .16; g().fillStyle = '#FFF6C8'; for (let i = 0; i < 4; i++) { g().beginPath(); g().moveTo(-500 + i * 300, -2000); g().lineTo(-380 + i * 300, -2000); g().lineTo(-100 + i * 300, 0); g().lineTo(-260 + i * 300, 0); g().fill(); } g().restore();
  layer(g(), cam, W, FY, 1);
  band(-4000, -150, 8000, 2400, C.moss, .4);
  { const p = new Path2D(); p.moveTo(-200, -150); p.quadraticCurveTo(-60, -60, -360, 60); p.lineTo(360, 60); p.quadraticCurveTo(80, -60, 120, -150); p.closePath(); P.cutPath(p, C.earth, .4, .3); }
  // the signpost
  cut(-22, -900, 44, 920, 8, C.barkD, 50, .8);
  ARROWS.forEach(([w, dir, ic, col], i) => { const s = SPR.card(t, wt('s1', w) - .3); if (s <= 0) return; const y = -820 + i * 115, o = Math.min(1, s);
    g().save(); g().translate(0, y); g().scale(o, o); g().rotate(dir * .03); const p = new Path2D(); p.moveTo(dir * 20, -40); p.lineTo(dir * 250, -40); p.lineTo(dir * 300, 0); p.lineTo(dir * 250, 40); p.lineTo(dir * 20, 40); p.closePath(); P.cutPath(p, col, .7, .3);
    icon(ic, dir * 150, 0, .95); g().restore(); });
  person('mentor', { x: -330, y: 30, s: .86, turn: .35, gaze: t < wt('s1', 4) ? [.6, -.4] : [.4, -.9], expr: states(t, [[0, 'neutral'], [wt('s1', 8), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s1', 4) - .2, 'present'], [wt('s1', 10), 'point'], [VEND('s1'), 'rest']]), prop: { type: 'paper', hand: 'L' } }, t);
  person('student', { x: 330, y: 30, s: .86, turn: -.35, gaze: [-.5, -.8], expr: states(t, [[0, 'curious'], [wt('s1', 12), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s1', 14), 'raise']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 170, 8000, 2400, C.mossD, .35); fern(-560, 250, 1, 60); fern(-380, 270, .8, 61); fern(560, 250, 1, 62); blob(380, 250, 90, 50, '#9A9A92', 63, .8);
  return cam;
}

// ───────── 1. the campfire at evening: the lesson is spoken and its sound carries round the circle
const fireCam = glide('fire', [0, -250, .98], [0, -240, 1.04]);
function fireScene(t) {
  const cam = fireCam(t);
  P.ground(cam, C.dusk, .4); layer(g(), cam, W, FY, .5); band(-4000, -2600, 8000, 2600, C.dusk, .3);
  g().save(); g().fillStyle = 'rgba(255,250,220,.8)'; for (let i = 0; i < 30; i++) { g().beginPath(); g().arc(-1200 + 2400 * h1(i * 3.3), -1900 + 900 * h1(i * 5.1), 3 + 4 * h1(i), 0, 6.3); g().fill(); } g().restore();
  layer(g(), cam, W, FY, .75); for (let i = 0; i < 10; i++) fir(-1300 + i * 290, -140, .8 + .2 * h1(i), 100 + i, '#22314A', '#18233A');
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, '#4A4058', .4);
  g().save(); g().fillStyle = 'rgba(240,136,58,.18)'; g().beginPath(); g().ellipse(0, -40, 700, 260, 0, 0, 6.3); g().fill(); g().restore();
  // campers behind the fire, listening
  for (let i = 0; i < 3; i++) P.child(-220 + i * 220, -150, .7, SKIN[(i * 3 + 1) % 8], TOPS[(i + 2) % 7], 120 + i, t, i - 1);
  // the fire: logs and flickering flames, with sparks
  cut(-130, -60, 260, 40, 14, C.barkD, 130, .7, .2); cut(-130, -60, 260, 40, 14, C.bark, 131, .7, -.2);
  for (let k = 0; k < 3; k++) { const f = 1 + .12 * Math.sin(t * 9 + k * 2), w = [90, 64, 36][k], h = [190, 140, 80][k] * f; const p = new Path2D(); p.moveTo(-w, -60); p.quadraticCurveTo(-w * .8, -60 - h * .6, 0, -60 - h); p.quadraticCurveTo(w * .8, -60 - h * .6, w, -60); p.closePath(); P.cutPath(p, [C.red, C.fire, C.fireL][k], .3, 0); }
  for (let i = 0; i < 8; i++) { const u = (t * .7 + h1(i)) % 1; blob(Math.sin(i * 2 + t * 2) * 60, -200 - u * 600, 5, 5, `rgba(255,209,102,${1 - u})`, 0, 0, 0); }
  // oral instruction: rings of sound from the teacher carry round the circle
  const or = seg(t, wt('s2', 8) - .3, wt('s2', 8));
  if (or > 0) { g().save(); for (let k = 0; k < 4; k++) { const u = ((t - wt('s2', 8) + .3) * .55 + k / 4) % 1; g().strokeStyle = `rgba(255,216,138,${.75 * (1 - u) * or})`; g().lineWidth = 8; g().beginPath(); g().ellipse(-330, -420, 80 + u * 700, 40 + u * 260, 0, 0, 6.3); g().stroke(); } g().restore(); }
  const talk = t > VO.s2 && t < VEND('s2') ? .5 + .5 * Math.sin(t * 22) : 0;
  person('mentor', { x: -360, y: 30, s: .86, sit: 1, turn: .4, talk, gaze: [.7, -.3], expr: 'pleased', armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s2', 4), 'open'], [wt('s2', 9), 'present']]) }, t);
  cut(-520, -10, 340, 70, 20, C.bark, 140, .8);
  person('student', { x: 360, y: 30, s: .86, sit: 1, turn: -.4, gaze: [-.8, -.4], expr: states(t, [[0, 'curious'], [wt('s2', 8), 'pleased']]), armL: 'rest', armR: 'rest' }, t);
  cut(200, -10, 340, 70, 20, C.bark, 141, .8);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 170, 8000, 2400, '#3A3248', .35); fern(-560, 260, .9, 150); fern(560, 260, .9, 151);
  return cam;
}

// ───────── 2. the creek: two campers talk; their bubbles become stepping stones to a flag on the far bank
const creekCam = glide('creek', [-200, -240, .98], [60, -230, 1.0]);
const STONES = [-80, 50, 180, 310];
function creekScene(t) {
  const cam = creekCam(t);
  P.ground(cam, C.sky, .4); layer(g(), cam, W, FY, .5); band(-4000, -2600, 8000, 2600, '#D9EBDD', .3); for (let i = 0; i < 14; i++) trunk(-1600 + i * 250 + 70 * h1(i * 7), 46, C.skyD, 200 + i);
  layer(g(), cam, W, FY, .75); for (let i = 0; i < 10; i++) fir(-1300 + i * 300 + 40 * h1(i), -140, .7 + .25 * h1(i * 2), 210 + i);
  layer(g(), cam, W, FY, 1);
  band(-4000, -170, 8000, 2400, C.moss, .4);
  // the creek runs down through the clearing between the two banks
  { const p = new Path2D(); p.moveTo(-180, -170); p.lineTo(230, -170); p.lineTo(420, 400); p.lineTo(-260, 400); p.closePath(); P.cutPath(p, C.water, .3, .3);
    g().save(); g().clip(p); g().strokeStyle = C.waterL; g().lineWidth = 6; g().lineCap = 'round'; for (let i = 0; i < 9; i++) { const y = -150 + ((i * 70 + t * 90) % 560); g().beginPath(); g().moveTo(-150 + 60 * h1(i), y); g().lineTo(-60 + 60 * h1(i), y + 10); g().stroke(); g().beginPath(); g().moveTo(80 + 60 * h1(i * 3), y + 30); g().lineTo(170 + 60 * h1(i * 3), y + 40); g().stroke(); } g().restore(); }
  // the goal: a flag on the far bank
  const fl = SPR.card(t, wt('s3', 13) - .3);
  if (fl > 0) { const o = Math.min(1, fl); g().save(); g().translate(400, 30); g().scale(o, o); cut(-8, -620, 16, 620, 4, C.barkD, 230, .6); const wv = Math.sin(t * 4) * 12; const p = new Path2D(); p.moveTo(8, -610); p.quadraticCurveTo(80, -630 + wv, 160, -600); p.lineTo(160, -500); p.quadraticCurveTo(80, -530 - wv, 8, -510); p.closePath(); P.cutPath(p, C.red, .5, .2); g().restore(); }
  // the conversation: bubbles go back and forth; on "the main way of getting there" they settle in the water as stones
  const conv = [[VO.s3 + .3, -1], [wt('s3', 5), 1], [wt('s3', 9) - .1, -1], [wt('s3', 11), 1]];
  conv.forEach(([t0, side], i) => { const s = SPR.card(t, t0); if (s <= 0) return; const drop = eio(seg(t, wt('s3', 17) + i * .32, wt('s3', 17) + i * .32 + .55));
    const x0 = side < 0 ? -260 : -470, y0 = -760 - (i % 2) * 120, x1 = STONES[i], y1 = 12;
    const x = lerp(x0, x1, drop), y = lerp(y0, y1, drop) - Math.sin(drop * Math.PI) * 160, sc = Math.min(1, s) * lerp(.9, .55, drop);
    if (drop > .95) blob(x1, y1 + 10, 62, 18, 'rgba(37,60,80,.25)', 0, 0, 0);
    bub(x, y, 210, 100, [C.white, '#FCE7C8', '#E4F1E6', '#E9E1F1'][i], sc, drop > .9 ? null : KINDS[i % 3], drop > .9 ? 0 : side, 2); });
  // the student hops stone to stone to the flag; her partner waves her on
  const hops = STONES.map((x, i) => wt('s3', 19) + .15 + i * .42), land = VEND('s3') + .05;
  let sx = -330, hop = 0; hops.forEach((h, i) => { const u = seg(t, h, h + .4); if (u > 0) { sx = lerp(i ? STONES[i - 1] : -330, STONES[i], u); hop = Math.sin(u * Math.PI) * .5; } });
  { const u = seg(t, land, land + .45); if (u > 0) { sx = lerp(STONES[3], 320, u); hop = Math.sin(u * Math.PI) * .5; } }
  person('colleague', { x: -500, y: 30, s: .86, turn: .35, gaze: t < wt('s3', 19) ? [.7, -.4] : [.9, -.2], expr: states(t, [[0, 'neutral'], [wt('s3', 10), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s3', 5) - .2, 'open'], [wt('s3', 8), 'rest'], [wt('s3', 19), 'wave']]) }, t);
  person('student', { x: sx, y: 30, s: .86, turn: .3, hop, gaze: t < wt('s3', 13) ? [-.8, -.3] : [.8, -.5], expr: states(t, [[0, 'curious'], [wt('s3', 10), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s3', 9) - .2, 'open'], [wt('s3', 13), 'rest'], [wt('s3', 19), 'open']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 180, 8000, 2400, C.mossD, .35); fern(-640, 260, .9, 240); fern(-420, 280, .7, 241); blob(560, 250, 110, 55, '#9A9A92', 242, .8); fern(720, 260, .9, 243);
  return cam;
}

// ───────── 3. the dock at sunset: a slip, then a recast (the talk flows on) and a prompt (a pause she fills herself)
const dockCam = glide('dock', [110, -235, 1.08], [-50, -200, 1.0]);
function dockScene(t) {
  const cam = dockCam(t);
  P.ground(cam, C.sunsetL, .4); layer(g(), cam, W, FY, .5); band(-4000, -2600, 8000, 1200, C.sunset, .3); band(-4000, -1400, 8000, 600, C.sunsetL, .3);
  g().save(); g().fillStyle = 'rgba(255,236,180,.9)'; g().beginPath(); g().arc(-250, -880, 110, Math.PI, 0); g().fill(); g().restore();
  { const p = new Path2D(); p.moveTo(-4000, -880); for (let x = -1600; x <= 1600; x += 200) p.lineTo(x, -900 - 80 * h1(x * .01)); p.lineTo(4000, -880); p.lineTo(4000, -840); p.lineTo(-4000, -840); P.cutPath(p, '#5E5476', .4, .2); }
  layer(g(), cam, W, FY, 1);
  band(-4000, -880, 8000, 800, C.waterD, .3); for (let i = 0; i < 10; i++) cut(-700 + i * 160 + 70 * Math.sin(t * 1.6 + i), -800 + i * 70, 120 + 40 * Math.sin(t * 2.3 + i * 2), 8, 4, 'rgba(255,214,150,.7)', 0, 0, 0, 0);
  // the dock and a canoe tied to it
  band(-4000, -80, 8000, 2400, C.wood, .45); for (let i = -6; i < 7; i++) cut(i * 160, -80, 4, 2400, 1, C.woodD, 0, 0, 0, 0);
  { const p = new Path2D(); p.moveTo(-700, -170); p.quadraticCurveTo(-400, -100, -100, -170); p.lineTo(-140, -130); p.quadraticCurveTo(-400, -60, -660, -130); p.closePath(); P.cutPath(p, C.red, .6, .3); }
  cut(-560, -260, 20, 190, 4, C.woodD, 300, .5); cut(560, -260, 20, 190, 4, C.woodD, 301, .5);
  // the slip: her bubble, one block in red
  const fade = 1 - seg(t, wt('s4', 22) - .1, wt('s4', 22) + .3);
  const sb = SPR.card(t, wt('s4', 4) - .3);
  if (sb > 0 && fade > 0) { g().save(); g().globalAlpha = fade; const s = Math.min(1, sb); bub(-230, -760, 330, 130, C.white, s, null, 1, 1); sayRow(-230, -760, 6, 3, C.red, -1, s); g().restore(); }
  // recast: the teacher says it back with the right block (green), and the talk flows on (an arrow)
  const rc = SPR.card(t, wt('s4', 10) - .2) * (1 - seg(t, wt('s4', 14) - .2, wt('s4', 14) + .1));
  if (rc > 0) { const s = Math.min(1, rc); bub(230, -930, 340, 130, '#E4F1E6', s, null, 1, 1); sayRow(230, -930, 6, 3, C.teal, -1, s);
    const fa = seg(t, wt('s4', 13), wt('s4', 13) + .5); if (fa > 0) { g().save(); g().strokeStyle = C.teal; g().lineWidth = 8; g().lineCap = 'round'; g().beginPath(); g().moveTo(420, -930); g().lineTo(420 + 70 * fa, -930); g().lineTo(400 + 70 * fa, -950); g().moveTo(420 + 70 * fa, -930); g().lineTo(400 + 70 * fa, -910); g().stroke(); g().restore(); } }
  // prompt: the teacher's bubble stops at a pause; she fills it in herself (her own green block) and a check
  const pr = SPR.card(t, wt('s4', 15) - .2);
  if (pr > 0 && fade > 0) { g().save(); g().globalAlpha = fade; const s = Math.min(1, pr); bub(230, -930, 340, 130, '#FCE7C8', s, null, 1, 1); sayRow(230, -930, 6, -1, C.ink, 3, s); g().restore(); }
  const fx = SPR.card(t, wt('s4', 19) - .1);
  if (fx > 0 && fade > 0) { g().save(); g().globalAlpha = fade; const s = Math.min(1, fx); g().translate(-230, -760); g().scale(s, s); g().fillStyle = C.teal; g().beginPath(); g().roundRect(-6 * 22 + 3 * 44, -10, 34, 20, 6); g().fill(); g().restore(); check(-40, -840, Math.min(1, fx) * fade); }
  // each choice has different strengths: two badges, the flowing arrow and her own fix
  const bd = SPR.card(t, wt('s4', 23) - .2);
  if (bd > 0) { const s = Math.min(1, bd);
    g().save(); g().translate(-190, -830); g().scale(s, s); blob(0, 0, 100, 100, '#E4F1E6', 320, .7); g().strokeStyle = C.teal; g().lineWidth = 12; g().lineCap = 'round'; g().beginPath(); g().moveTo(-46, 10); g().quadraticCurveTo(0, -40, 44, 0); g().lineTo(20, -6); g().moveTo(44, 0); g().lineTo(32, 22); g().stroke(); g().restore();
    g().save(); g().translate(190, -830); g().scale(s, s); blob(0, 0, 100, 100, '#FCE7C8', 321, .7); g().restore(); check(190, -830, s * 1.6, C.mustard);
    const glow = seg(t, wt('s4', 26), wt('s4', 27) + .4); if (glow > 0) { g().save(); g().strokeStyle = `rgba(255,216,138,${.9 * Math.sin(glow * Math.PI)})`; g().lineWidth = 10; for (const x of [-190, 190]) { g().beginPath(); g().arc(x, -830, 118 + 30 * glow, 0, 6.3); g().stroke(); } g().restore(); } }
  person('student', { x: -300, y: 30, s: .86, turn: .4, talk: (t > wt('s4', 4) - .3 && t < wt('s4', 5) + .5) || (t > wt('s4', 19) - .1 && t < wt('s4', 20) + .3) ? .6 + .4 * Math.sin(t * 20) : 0, gaze: [.8, -.4],
    expr: states(t, [[0, 'neutral'], [wt('s4', 10), 'curious'], [wt('s4', 16), 'unsure'], [wt('s4', 19), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s4', 4) - .3, 'present'], [wt('s4', 8), 'rest'], [wt('s4', 18), 'think'], [wt('s4', 19), 'raise'], [wt('s4', 22), 'rest']]) }, t);
  person('mentor', { x: 320, y: 30, s: .86, turn: -.4, talk: (t > wt('s4', 10) - .2 && t < wt('s4', 13) + .4) || (t > wt('s4', 15) - .2 && t < wt('s4', 17)) ? .6 + .4 * Math.sin(t * 20) : 0, gaze: [-.8, -.4],
    expr: states(t, [[0, 'neutral'], [wt('s4', 10), 'pleased'], [wt('s4', 16), 'curious'], [wt('s4', 19), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s4', 10), 'present'], [wt('s4', 14), 'rest'], [wt('s4', 16), 'open'], [wt('s4', 21), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 180, 8000, 2400, C.woodD, .35); cut(-600, 120, 200, 140, 16, '#5E7A9A', 340, 1); cut(-590, 110, 180, 30, 8, '#4A6280', 341, .6); P.mug(520, 230, .8, C.red, 342); cut(300, 150, 120, 110, 10, C.mustard, 343, .9);
  return cam;
}

// ───────── 4. the cabin at night: question, answer, feedback; then genuine questions, and pairs and groups talking
const cabinCam = glide('cabin', [-40, -215, 1.05], [40, -205, 1.0]);
function cabinScene(t) {
  const cam = cabinCam(t);
  P.ground(cam, C.cabin, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.cabin, .4); for (let i = 0; i < 24; i++) cut(-4000, -3000 + i * 130, 8000, 10, 4, C.cabinD, 0, 0, 0, 0);
  cut(320, -1080, 220, 200, 10, C.cabinD, 400, .6); cut(335, -1065, 190, 170, 6, C.duskD, 401, .2); g().save(); g().fillStyle = 'rgba(255,250,220,.85)'; for (let i = 0; i < 6; i++) { g().beginPath(); g().arc(350 + 160 * h1(i), -1050 + 140 * h1(i * 3), 4, 0, 6.3); g().fill(); } g().restore();
  lantern(-120, -1000, .8, t, 402);
  band(-4000, -120, 8000, 2400, C.woodD, .4);
  const pair = eio(seg(t, wt('s5', 16) - .3, wt('s5', 16) + .5));
  // the I-R-F loop: three dots joined by a turning arrow, lit in turn on question, answer, feedback
  const lp = SPR.card(t, wt('s5', 4) - .2) * (1 - seg(t, wt('s5', 13) - .2, wt('s5', 13) + .3));
  if (lp > 0) { const s = Math.min(1, lp); g().save(); g().translate(80, -930); g().scale(s, s); g().strokeStyle = 'rgba(255,253,248,.7)'; g().lineWidth = 7; g().setLineDash([12, 10]); g().beginPath(); g().ellipse(0, 0, 150, 70, 0, 0, 6.3); g().stroke(); g().setLineDash([]);
    [[8, -150, 0, C.navy], [10, 75, -60, C.teal], [12, 75, 60, C.mustard]].forEach(([w, x, y, col]) => { const on = t >= wt('s5', w) - .1; blob(x, y, on ? 30 : 22, on ? 30 : 22, on ? col : '#9C8A78', 0, .4, 0); }); g().restore(); }
  // question, answer, feedback, each in turn
  const qb = SPR.card(t, wt('s5', 7) - .1) * (1 - seg(t, wt('s5', 9) - .1, wt('s5', 9) + .2));
  if (qb > 0) { bub(-280, -760, 170, 130, C.white, Math.min(1, qb), null, 1); qmark(-280, -770, Math.min(1, qb) * .9, C.navy); }
  const ab = SPR.card(t, wt('s5', 9) - .1) * (1 - seg(t, wt('s5', 11) - .1, wt('s5', 11) + .2));
  if (ab > 0) { bub(80, -740, 150, 90, C.white, Math.min(1, ab), null, -1); sayRow(80, -742, 2, -1, C.ink, -1, Math.min(1, ab)); }
  const fb = SPR.card(t, wt('s5', 11) - .1) * (1 - seg(t, wt('s5', 13) - .2, wt('s5', 13) + .1));
  if (fb > 0) { bub(-280, -760, 170, 130, C.white, Math.min(1, fb), null, 1); check(-280, -760, Math.min(1, fb) * 1.4); }
  // a genuine question (one the teacher does not know the answer to): a warm bubble
  const gq = SPR.card(t, wt('s5', 13) - .1) * (1 - seg(t, wt('s5', 16) - .2, wt('s5', 16) + .2));
  if (gq > 0) { bub(-280, -770, 200, 150, C.lamp, Math.min(1, gq), null, 1); qmark(-280, -780, Math.min(1, gq), C.redD); }
  // pairs and groups: everyone talking, bubbles all round; more chances: little bubble tokens gather by each learner
  if (pair > 0) { g().save(); g().globalAlpha = 1 - seg(t, TSTART(), TSTART() + .3); [[-120, -800, 1, 0], [250, -840, -1, 1], [430, -560, -1, 2], [-300, -1000, 1, 3], [60, -1000, 1, 4]].forEach(([x, y, tl, i]) => { const s = SPR.card(t, wt('s5', 16) + i * .22); bub(x, y + Math.sin(t * 1.6 + i) * 6, 200, 96, ['#FCE7C8', '#E4F1E6', '#E9E1F1', C.white, '#DDE8F6'][i], Math.min(1, s) * .9, KINDS[i % 3], tl, 2); }); g().restore(); }
  // the class: the teacher at the front; learners who turn to each other for pair and group work
  P.child(430, -40, .78, SKIN[6], C.teal, 410, t, -1 + 2 * (pair > .5 ? 0 : 1) * 0); P.child(-185, -70, .62, SKIN[4], C.mustard, 411, t, pair > .5 ? 1 : 0);
  person('mentor', { x: lerp(-360, -440, pair), y: 30, s: .86, turn: .4, talk: (t > wt('s5', 7) - .1 && t < wt('s5', 9)) || (t > wt('s5', 11) && t < wt('s5', 12) + .4) || (t > wt('s5', 13) && t < wt('s5', 15)) ? .6 + .4 * Math.sin(t * 20) : 0,
    gaze: [.8, -.3], expr: states(t, [[0, 'neutral'], [wt('s5', 13), 'curious'], [wt('s5', 17), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s5', 7), 'present'], [wt('s5', 9), 'rest'], [wt('s5', 13), 'open'], [wt('s5', 16), 'present'], [wt('s5', 19), 'rest']]) }, t);
  person('student', { x: lerp(60, -20, pair), y: 30, s: .86, turn: lerp(-.2, .45, pair), talk: (t > wt('s5', 9) && t < wt('s5', 10) + .3) || (pair > .9 && Math.sin(t * 1.5) > 0) ? .6 + .4 * Math.sin(t * 20) : 0, gaze: pair > .5 ? [.8, -.3] : [-.7, -.3],
    expr: states(t, [[0, 'neutral'], [wt('s5', 16), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s5', 9) - .2, 'raise'], [wt('s5', 11), 'rest'], [wt('s5', 17), 'open']]) }, t);
  person('colleague', { x: 280, y: 30, s: .86, turn: lerp(-.2, -.45, pair), talk: pair > .9 && Math.sin(t * 1.5) < 0 ? .6 + .4 * Math.sin(t * 20) : 0, gaze: pair > .5 ? [-.8, -.3] : [-.7, -.3],
    expr: states(t, [[0, 'neutral'], [wt('s5', 17), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s5', 18), 'open']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 180, 8000, 2400, C.cabinD, .35); cut(-640, 150, 300, 50, 10, C.wood, 420, 1); cut(-620, 190, 20, 80, 4, C.woodD, 421, .5); cut(-380, 190, 20, 80, 4, C.woodD, 422, .5); P.mug(-520, 152, .6, C.teal, 423); P.books(560, 250, .8, 424, [C.red, C.mustard, C.navy]);
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 303', C.white, C.fir, -.02, 92], ['Second Language', C.ink, C.mustard, .02, 64], ['Teaching', C.white, C.red, -.015, 70]];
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
const SCN = { trail: trailScene, fire: fireScene, creek: creekScene, dock: dockScene, cabin: cabinScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'gust') P.gust(M, A, B, u, 6, ['#7FAE5A', '#5E8C4A', '#E2A93B', '#B8423A', '#9CC06A']);
    else if (tr.kind === 'wave') P.wave(M, A, B, u, 3);
    else if (tr.kind === 'peel') P.peel(M, A, B, u, -1);
    else if (tr.kind === 'blinds') P.blinds(M, A, B, u, 7, true);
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
  M.fillStyle = C.cream; M.fillRect(0, y0 - 40, W, 880); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 840, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.fir; M.fillText('COURSES · SLS 303', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Second Language', y0 + 130, C.white, C.fir, -.03, 64], ['Teaching', y0 + 245, C.ink, C.mustard, .02, 66]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: a survey of language', 'teaching methodology that introduces basic', 'concepts and practices. The emphasis is on', 'teaching second languages through oral instruction.', '', 'To see when SLS 303 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 303 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: VO.s1 - .5, type: 'title' });
ARROWS.forEach(([w, dir]) => EV.push({ t: wt('s1', w) - .3, type: 'flag', i: dir > 0 ? 1 : 0, pan: dir * .3 }));
EV.push({ t: TR[0].t0, type: 'wipe', d: .9, pan: 0 });
EV.push({ t: wt('s2', 8) - .3, type: 'hum', d: 1.6 });
EV.push({ t: TR[1].t0, type: 'splash', pan: 0 });
[[VO.s3 + .3, -.3], [wt('s3', 5), -.5], [wt('s3', 9) - .1, -.3], [wt('s3', 11), -.5]].forEach(([t, p]) => EV.push({ t, type: 'bubble', n: 2, pan: p }));
EV.push({ t: wt('s3', 13) - .3, type: 'pop', pan: .5 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('s3', 17) + i * .32 + .5, type: 'land', pan: -.1 + i * .1 }, { t: wt('s3', 19) + .15 + i * .42, type: 'step', pan: -.1 + i * .1 });
EV.push({ t: TR[2].t0, type: 'tear', d: .6, pan: 0 });
EV.push({ t: wt('s4', 4) - .3, type: 'bubble', n: 2, pan: -.3 }, { t: wt('s4', 10) - .2, type: 'bubble', n: 2, pan: .3 }, { t: wt('s4', 13), type: 'toss', pan: .4 }, { t: wt('s4', 15) - .2, type: 'bubble', n: 1, pan: .3 }, { t: wt('s4', 19) - .1, type: 'ding', pan: -.3 }, { t: wt('s4', 23) - .2, type: 'pop', pan: -.2 }, { t: wt('s4', 23), type: 'pop', pan: .2 });
EV.push({ t: TR[3].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('s5', 7) - .1, type: 'tick', pan: -.3 }, { t: wt('s5', 9) - .1, type: 'tick', pan: 0 }, { t: wt('s5', 11) - .1, type: 'tick', pan: -.3 }, { t: wt('s5', 13) - .1, type: 'ding', pan: -.3 });
for (let i = 0; i < 5; i++) EV.push({ t: wt('s5', 16) + i * .22, type: 'pop', pan: -.4 + i * .2 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
