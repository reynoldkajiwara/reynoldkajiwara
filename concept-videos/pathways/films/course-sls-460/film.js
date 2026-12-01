// SLS 460, English Phonology (vertical course film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a bell tower over a town square, through one day. In the morning square the tower's bells ring and their sound spreads in
// rings (phonetics), then the bells light in a pattern on a chart of dots (phonology); in the ringing room the student presents a
// chart of bells to a small audience and then tutors the colleague at a pair of hand bells; at a table two hand bells, alike but for
// one difference, carry the cards "light" and "right" (the concept file's minimal pair): ringing the other bell changes the word; in
// the rope room a thick rope holds many pairs of word cards and a thin rope only one, and when the thick rope is crossed the listener
// is lost; and at dusk in the square the bells ring a strong and weak pattern under a rising line of pitch, beside the concept
// file's "REcord" and "reCORD".
// Care taken: the English words on screen are only the concept files' own examples (light, right, collect, correct, thigh, thy,
// REcord, reCORD), never voiced, and none shares a word with the caption showing. No accent, language or group is named, shown or
// ranked; nobody is drawn as speaking badly. Speech bubbles carry abstract marks. No named scholar, study or number. No logos,
// brands or real people.
// Scene changes, in this order: a push through the belfry window, a turning paper box, belfry shutters swinging open, a roll-up.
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

const GAP = { s1: 1.7, s2: .85, s3: .85, s4: .85, s5: .85 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 's5';
const DUR = +(VEND(LAST) + 2.8).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'square', b: 'room', kind: 'zoom', t0: VO.s2 - .6, d: .8 },
  { a: 'room', b: 'pair', kind: 'cube', t0: VO.s3 - .6, d: .8 },
  { a: 'pair', b: 'ropes', kind: 'barn', t0: VO.s4 - .6, d: .8 },
  { a: 'ropes', b: 'dusk', kind: 'roll', t0: VO.s5 - .6, d: .8 },
];
const SCENE_AT = t => { let s = 'square'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .4); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { sky: '#D9E8EE', skyL: '#EEF5F4', dusk: '#E8A27A', duskL: '#F4C9A2', duskH: '#7A6A9A', stone: '#D8C6A6', stoneD: '#B9A584', stoneL: '#E9DCC2', roof: '#8A4A3A',
  house1: '#F1D9B0', house2: '#E8C4B0', house3: '#CFE0D0', cobble: '#CDBFA6', cobbleD: '#B3A48A', wood: '#A87148', woodD: '#6E4428', woodL: '#CF9A62',
  bronze: '#C98E3E', bronzeD: '#9A6628', bronzeL: '#E6B866', silver: '#AFB6C2', silverD: '#858D9C', rope: '#C9A66A', ropeD: '#9A7A48', sally: '#B8423A',
  wall: '#EADBC0', wallD: '#D6C29E', red: '#D2503F', yellow: '#F1BE3C', plum: '#7A4E86', orange: '#E8893A', blue: '#3D6FB0', teal: '#2C8B83', green: '#4E9A6B',
  cream: '#F7F1E6', paper: '#FFFBF1', ink: '#25283A', white: '#FFFDF8', glow: '#FFE7A8' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[3, 2, 4], { 4: ACC.B, 6: ACC.T }],
  s2: [[2, 3, 3, 2, 2], { 1: ACC.R, 5: ACC.R, 9: ACC.T, 11: ACC.P }],
  s3: [[2, 3, 3, 3, 3, 3, 4], { 6: ACC.B, 10: ACC.B, 13: ACC.R, 16: ACC.R }],
  s4: [[1, 3, 4, 4, 3, 2, 3], { 5: ACC.T, 11: ACC.P, 15: ACC.R }],
  s5: [[2, 2, 4, 3, 3, 2, 4], { 4: ACC.R, 5: ACC.T, 7: ACC.B, 13: ACC.P }],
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
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round'; g().lineJoin = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'tangle') { g().beginPath(); for (let i = 0; i <= 50; i++) { const a = i / 50 * Math.PI * 10, xx = x + ww * .5 + Math.cos(a * .9) * ww * .42 * (.4 + .6 * h1(i)), y2 = yy + Math.sin(a * 1.3) * 12; i ? g().lineTo(xx, y2) : g().moveTo(xx, y2); } g().stroke(); }
    else { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } } }
  g().restore();
}
function bubble(x, y, s, kind, col = C.white, ink = 'rgba(43,34,56,.6)', k = 0, tail = -1, rows = 2, inner = null) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s);
  const tp = new Path2D(); tp.moveTo(-20 * tail, 40); tp.lineTo(-70 * tail, 100); tp.lineTo(30 * tail, 46); tp.closePath(); P.cutPath(tp, col, .5, 0);
  blob(0, 0, 120, 70, col, k, .6, .2); if (inner) inner(); else marks(kind, -76, -18 - (rows - 2) * 14, 152, rows, ink, 30);
  g().restore();
}
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function cloud(x, y, s, k, col = C.white) { g().save(); g().translate(x, y); g().scale(s, s); blob(0, 0, 120, 46, col, k, .3, .2); blob(-80, 14, 70, 34, col, k + 1, .3, 0); blob(90, 12, 80, 36, col, k + 2, .3, 0); g().restore(); }
// a bell hanging from (x, y): swing in radians, lit 0..1; size s
function bell(x, y, s, k, col, colD, swing = 0, lit = 0) {
  g().save(); g().translate(x, y); g().rotate(swing); g().scale(s, s);
  cut(-14, -10, 28, 30, 6, colD, k, .4);
  const p = new Path2D(); p.moveTo(-40, 20); p.bezierCurveTo(-46, 60, -60, 120, -96, 150); p.lineTo(96, 150); p.bezierCurveTo(60, 120, 46, 60, 40, 20); p.closePath(); P.cutPath(p, col, .8, .25);
  cut(-104, 144, 208, 20, 10, colD, k + 1, .4); g().fillStyle = 'rgba(255,255,255,.3)'; g().fillRect(-30, 40, 12, 90);
  blob(0, 170, 16, 16, colD, k + 2, .3, 0);
  if (lit > 0) { g().save(); g().globalAlpha = clamp(lit) * .5; blob(0, 90, 140, 120, C.glow, 0, 0, 0); g().restore(); }
  g().restore();
}
// rings of sound spreading from (x, y), u 0..1
function rings(x, y, u, r0 = 60, r1 = 360, col = 'rgba(255,253,248,') { if (u <= 0 || u >= 1) return; g().save(); g().lineWidth = 6; for (let i = 0; i < 3; i++) { const v = clamp(u * 1.4 - i * .2); if (v <= 0 || v >= 1) continue; g().strokeStyle = col + (.8 * (1 - v)) + ')'; g().beginPath(); g().arc(x, y, lerp(r0, r1, v), -2.6, -.5); g().stroke(); g().beginPath(); g().arc(x, y, lerp(r0, r1, v), .5 - Math.PI, -Math.PI + 2.6 - Math.PI); g().stroke(); } g().restore(); }
function wordCard(text, x, y, s, k, col = C.paper, size = 52, rot = 0) { if (s <= 0) return; P.tag(text, x, y, size, col, C.ink, rot, s, k); }
// the bell tower (front): belfry with three bells
function tower(x, y, t, sw = [0, 0, 0], lit = [0, 0, 0], s = 1) {
  g().save(); g().translate(x, y); g().scale(s, s);
  cut(-200, -1100, 400, 1100, 8, C.stone, 500, .8); for (let i = 0; i < 10; i++) { g().fillStyle = 'rgba(120,96,60,.18)'; g().fillRect(-200, -1060 + i * 100, 400, 6); }
  const rf = new Path2D(); rf.moveTo(-240, -1100); rf.lineTo(0, -1330); rf.lineTo(240, -1100); rf.closePath(); P.cutPath(rf, C.roof, .6, .2);
  cut(-170, -1040, 340, 300, 30, '#4A3A30', 501, .3);
  [[-95, C.bronze, C.bronzeD], [0, C.bronzeL, C.bronze], [95, C.bronze, C.bronzeD]].forEach(([bx, a, b], i) => bell(bx, -1020, .55 + (i === 1 ? .1 : 0), 510 + i * 4, a, b, sw[i], lit[i]));
  cut(-80, -600, 160, 160, 80, C.white, 520, .4); g().strokeStyle = C.ink; g().lineWidth = 6; g().beginPath(); g().moveTo(0, -520); g().lineTo(0, -570); g().moveTo(0, -520); g().lineTo(36, -510); g().stroke();
  cut(-70, -220, 140, 220, 60, C.woodD, 521, .4);
  g().restore();
}
function houses(t, k0) { [[-760, 300, C.house1, -900], [-440, 260, C.house2, -820], [470, 280, C.house3, -880], [780, 300, C.house1, -800]].forEach(([x, w, col, top], i) => { cut(x - w / 2, top, w, -top, 6, col, k0 + i, .6); const r = new Path2D(); r.moveTo(x - w / 2 - 20, top); r.lineTo(x, top - 120); r.lineTo(x + w / 2 + 20, top); r.closePath(); P.cutPath(r, C.roof, .4, .2); for (let j = 0; j < 2; j++) cut(x - 90 + j * 110, top + 90, 70, 90, 8, '#9CC0CC', k0 + 10 + i * 2 + j, .2); }); }

// ───────── 0. the morning square: the bells ring and their sound spreads (phonetics), then light in a pattern (phonology)
const squareCam = glide('square', [-30, -260, .92], [20, -220, .98]);
function squareScene(t) {
  const cam = squareCam(t);
  P.ground(cam, C.sky, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.sky, .3); band(-4000, -1700, 8000, 500, C.skyL, .2);
  for (let i = 0; i < 3; i++) cloud(-800 + ((i * 700 + t * 25) % 2100), -1560 - i * 50, .75, 910 + i * 3);
  layer(g(), cam, W, FY, .7); houses(t, 600);
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, C.cobble, .45); g().fillStyle = 'rgba(120,100,70,.18)'; for (let i = -30; i < 30; i++) for (let j = 0; j < 4; j++) g().fillRect(i * 70 + (j % 2) * 35, -140 + j * 60, 50, 6);
  const ph = seg(t, wt('s1', 4) - .3, wt('s1', 4) + 1.4), pl = [0, 1, 2].map(i => clamp(SPR.card(t, wt('s1', 6) - .2 + i * .18)));
  const sw = [0, 1, 2].map(i => Math.sin(t * 5 + i * 1.3) * .18 * Math.sin(Math.PI * clamp(ph)) + Math.sin(t * 4 + i) * .08 * Math.sin(Math.PI * seg(t, wt('s1', 6) - .2, VEND('s1') + .4)));
  tower(0, -160, t, sw, pl, .82);
  rings(0, -160 - 820 * .82 + 40, ph, 140, 520);
  // phonology: a chart of dots in the bells' colours appears beside the tower, sorted into rows
  const ch = SPR.card(t, wt('s1', 6) + .1);
  if (ch > 0) { const o = Math.min(1.05, ch); g().save(); g().translate(360, -760); g().scale(o, o); cut(-130, -110, 260, 220, 14, C.paper, 530, .7); [C.bronze, C.bronzeL, C.teal].forEach((c, r) => { for (let j = 0; j < 4; j++) if ((r + j) % 3 !== 2) blob(-80 + j * 54, -60 + r * 60, 16, 16, c, 531 + r * 4 + j, .2, 0); }); g().restore(); }
  person('mentor', { x: -360, y: 30, s: .86, turn: .3, gaze: [.4, -.9], expr: states(t, [[0, 'neutral'], [wt('s1', 4), 'curious'], [wt('s1', 6), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s1', 4) - .3, 'point'], [wt('s1', 7), 'rest']]) }, t);
  person('student', { x: 330, y: 30, s: .86, turn: -.3, gaze: t < wt('s1', 6) ? [-.4, -.9] : [.1, -.9], expr: states(t, [[0, 'curious'], [wt('s1', 7), 'pleased']]), armL: 'rest', armR: 'rest', prop: { type: 'book', hand: 'L' } }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.cobbleD, .35); P.plant(-520, 170, .85, 540, C.red); P.plant(520, 170, .8, 541, C.teal);
  return cam;
}

// ───────── 1. the ringing room: the student presents a chart of bells; then tutors the colleague at a pair of hand bells
const roomCam = glide('room', [-30, -195, 1.0], [30, -180, 1.05]);
function roomScene(t) {
  const cam = roomCam(t);
  P.ground(cam, C.wall, .4); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3060, C.wall, .4); for (let i = -6; i < 7; i++) cut(i * 300 - 10, -3000, 20, 2860, 0, C.wallD, 600 + i + 6, .1, 0, .1);
  cut(-140, -1200, 280, 360, 140, '#9CC0CC', 620, .3); g().strokeStyle = C.woodD; g().lineWidth = 10; g().beginPath(); g().moveTo(0, -1200); g().lineTo(0, -840); g().moveTo(-140, -1000); g().lineTo(140, -1000); g().stroke();
  // ropes from the ceiling
  for (const rx of [-460, 460]) { cut(rx - 6, -3000, 12, 2420, 4, C.rope, 630, .2); cut(rx - 16, -620, 32, 120, 14, C.sally, 631, .3); }
  // the presentation chart: bells and their sound rings
  const pr = SPR.card(t, wt('s2', 1) - .4), po = 1 - seg(t, wt('s2', 7) - .3, wt('s2', 7) + .1);
  if (pr > 0 && po > 0) { const o = Math.min(1.05, pr); g().save(); g().globalAlpha = po; g().translate(-230, -760); g().scale(o, o); cut(-10, 0, 20, 600, 4, C.woodD, 640, .4); cut(-190, -150, 380, 260, 14, C.paper, 641, .7);
    [C.bronze, C.silver, C.teal].forEach((c, i) => { bell(-120 + i * 120, -120, .4, 642 + i * 4, c, C.woodD, Math.sin(t * 3 + i) * .1, 0); }); g().strokeStyle = 'rgba(43,34,56,.45)'; g().lineWidth = 5; g().beginPath(); g().moveTo(-150, 70); g().lineTo(150, 70); g().stroke(); for (let i = 0; i < 3; i++) blob(-120 + i * 120, 70, 12, 12, ACC.T, 655 + i, .2, 0); g().restore(); }
  // orally: the student's speech bubble holds a bell
  const or = SPR.card(t, wt('s2', 5) - .3), oo = 1 - seg(t, wt('s2', 7) - .3, wt('s2', 7));
  bubble(160, -720, .62 * clamp(or) * oo, 'dot', C.white, 'rgba(43,34,56,.6)', 660, -1, 2, () => bell(0, -50, .42, 661, C.bronze, C.bronzeD, Math.sin(t * 4) * .15, 0));
  // tutoring: two hand bells on a little table between the student and the colleague
  const tu = SPR.card(t, wt('s2', 9) - .4), ring = seg(t, wt('s2', 10) - .2, wt('s2', 11) + .6);
  if (tu > 0) { const o = Math.min(1.05, tu); g().save(); g().translate(140, -330); g().scale(o, o); cut(-150, 0, 300, 26, 8, C.woodL, 670, .6); cut(-130, 26, 16, 160, 4, C.woodD, 671, .4); cut(114, 26, 16, 160, 4, C.woodD, 672, .4);
    bell(-60, -150, .55, 673, C.bronze, C.bronzeD, Math.sin(t * 9) * .2 * Math.sin(Math.PI * ring), ring > 0 && ring < 1 ? .6 : 0); cut(-68, -200, 16, 60, 6, C.woodD, 677, .3);
    bell(60, -150, .55, 678, C.silver, C.silverD, 0, 0); cut(52, -200, 16, 60, 6, C.woodD, 682, .3); g().restore(); rings(80, -390, ring, 60, 260, 'rgba(201,142,62,'); }
  check(380, -700, Math.min(1, SPR.card(t, wt('s2', 11) + .2)) * 1.3);
  extra(-430, 30, .7, 2, C.plum, t, .6);
  person('student', { x: -110, y: 30, s: .86, turn: t < wt('s2', 8) ? -.1 : .3, gaze: t < wt('s2', 8) ? [-.6, -.6] : [.7, -.5], expr: states(t, [[0, 'curious'], [wt('s2', 1), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s2', 1) - .3, 'present'], [wt('s2', 5), 'rest']]), armR: states(t, [[0, 'rest'], [wt('s2', 9) - .3, 'open'], [VEND('s2'), 'rest']]), talk: t > wt('s2', 1) && t < wt('s2', 6) ? 1 : 0 }, t);
  person('colleague', { x: 360, y: 30, s: .86, turn: -.3, gaze: t < wt('s2', 8) ? [-.7, -.5] : [-.4, -.7], expr: states(t, [[0, 'neutral'], [wt('s2', 9), 'curious'], [wt('s2', 11), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s2', 10) - .3, 'point'], [VEND('s2'), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-640, 210, 5, 320, 1, C.woodL, C.wood, 690);
  return cam;
}

// ───────── 2. two hand bells alike but for one difference: ringing the other one changes the word
const pairCam = glide('pair', [-30, -200, 1.0], [30, -185, 1.05]);
function lamp(x, y, s) { g().save(); g().translate(x, y); g().scale(s, s); blob(0, 0, 40, 40, C.yellow, 701, .3, 0); cut(-16, 36, 32, 26, 4, C.ink, 702, .2); g().strokeStyle = C.orange; g().lineWidth = 5; for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * .5; g().beginPath(); g().moveTo(Math.cos(a) * 52, Math.sin(a) * 52); g().lineTo(Math.cos(a) * 66, Math.sin(a) * 66); g().stroke(); } g().restore(); }
function arrow(x, y, s) { g().save(); g().translate(x, y); g().scale(s, s); const p = new Path2D(); p.moveTo(-50, -14); p.lineTo(10, -14); p.lineTo(10, -40); p.lineTo(56, 0); p.lineTo(10, 40); p.lineTo(10, 14); p.lineTo(-50, 14); p.closePath(); P.cutPath(p, C.teal, .4, .1); g().restore(); }
function pairScene(t) {
  const cam = pairCam(t);
  P.ground(cam, C.wall, .4); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3060, C.wallD, .4); for (let i = -6; i < 7; i++) cut(i * 300 - 10, -3000, 20, 2860, 0, C.wall, 700 + i + 6, .1, 0, .1);
  // the table
  cut(-460, -360, 920, 40, 10, C.woodL, 710, .9); cut(-430, -320, 26, 180, 6, C.woodD, 711, .5); cut(404, -320, 26, 180, 6, C.woodD, 712, .5);
  const ap = SPR.card(t, wt('s3', 6) - .4), o = Math.min(1.05, Math.max(0, ap));
  const r1 = seg(t, wt('s3', 13) - .5, wt('s3', 13) + .4), r2 = seg(t, wt('s3', 13) + .2, wt('s3', 16) + .6);
  const cat = seg(t, wt('s3', 9) - .2, wt('s3', 10) + .8);
  if (o > 0) {
    // a sound category: one frame round each bell
    for (const [bx, u] of [[-220, cat], [220, cat]]) if (u > 0) { g().save(); g().globalAlpha = Math.min(1, u * 3) * .9; g().strokeStyle = ACC.B; g().lineWidth = 6; g().setLineDash([14, 10]); g().beginPath(); g().roundRect(bx - 150, -800, 300, 420, 30); g().stroke(); g().setLineDash([]); g().restore(); }
    g().save(); g().translate(-220, -560); g().scale(o, o); bell(0, -140, .9, 720, C.bronze, C.bronzeD, Math.sin(t * 10) * .22 * Math.sin(Math.PI * r1), r1 > 0 && r1 < 1 ? .7 : 0); cut(-12, -220, 24, 90, 8, C.woodD, 726, .3); g().restore();
    g().save(); g().translate(220, -560); g().scale(o, o); bell(0, -140, .9, 730, C.bronzeL, C.bronze, Math.sin(t * 10) * .22 * Math.sin(Math.PI * r2), r2 > 0 && r2 < 1 ? .7 : 0); cut(-12, -220, 24, 90, 8, C.woodD, 736, .3); g().restore();
    rings(-220, -480, r1, 80, 260, 'rgba(201,142,62,'); rings(220, -480, r2, 80, 260, 'rgba(201,142,62,');
  }
  // the words each bell makes (the concept file's minimal pair), with pictures
  const w1 = SPR.card(t, wt('s3', 13) - .3), w2 = SPR.card(t, wt('s3', 15) - .2);
  if (w1 > 0) { const s = Math.min(1.05, w1); wordCard('light', -220, -960, s, 740, C.paper, 60, -.03); lamp(-220, -1090, .8 * Math.min(1, s)); }
  if (w2 > 0) { const s = Math.min(1.05, w2); wordCard('right', 220, -960, s, 742, C.paper, 60, .03); arrow(220, -1090, .9 * Math.min(1, s)); }
  // in a particular language: a small globe of marks appears between them
  const pl = SPR.card(t, wt('s3', 19) - .2);
  if (pl > 0) { g().save(); g().translate(0, -880); g().scale(Math.min(1, pl), Math.min(1, pl)); blob(0, 0, 52, 52, C.white, 750, .4, .1); marks('wave', -36, -10, 72, 2, 'rgba(43,34,56,.55)', 22); g().restore(); }
  person('student', { x: -340, y: 30, s: .86, turn: .3, gaze: t < wt('s3', 13) ? [.6, -.6] : [.4, -.8], expr: states(t, [[0, 'curious'], [wt('s3', 16), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s3', 13) - .6, 'point'], [wt('s3', 15), 'rest']]) }, t);
  person('colleague', { x: 340, y: 30, s: .86, turn: -.3, gaze: t < wt('s3', 15) ? [-.6, -.6] : [-.4, -.8], expr: states(t, [[0, 'neutral'], [wt('s3', 13), 'curious'], [wt('s3', 16), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s3', 15) - .4, 'point'], [VEND('s3'), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.woodD, .35); P.books(-560, 170, .9, 760); P.plant(520, 160, .8, 765, C.orange);
  return cam;
}

// ───────── 3. the rope room: a thick rope holds many pairs of word cards, a thin rope only one; when the thick one is crossed the
// listener is lost
const ropesCam = glide('ropes', [-30, -200, 1.0], [30, -185, 1.05]);
function ropesScene(t) {
  const cam = ropesCam(t);
  P.ground(cam, C.wall, .4); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3060, C.wall, .4); band(-4000, -1210, 8000, 60, C.woodD, .3);
  const many = clamp(seg(t, wt('s4', 4) - .3, wt('s4', 7) + .3)), few = SPR.card(t, wt('s4', 10) - .2);
  const sw1 = Math.sin(t * 1.6) * .03, sw2 = Math.sin(t * 1.3 + 1) * .03;
  // the thick rope (left) with many pairs
  g().save(); g().translate(-200, -1170); g().rotate(sw1); cut(-14, 0, 28, 1030, 10, C.rope, 800, .5); cut(-26, 680, 52, 200, 24, C.sally, 801, .5);
  [['light · right', 180], ['collect · correct', 420]].forEach(([w, y], i) => { const s0 = clamp(SPR.card(t, wt('s4', 5) - .3 + i * .35)); if (s0 > 0) { g().strokeStyle = C.ropeD; g().lineWidth = 3; g().beginPath(); g().moveTo(0, y - 70); g().lineTo(0, y - 40); g().stroke(); wordCard(w, 0, y, s0, 802 + i * 2, C.paper, 46, (i ? .04 : -.04) + Math.sin(t * 2 + i) * .02); } });
  g().restore();
  // the thin rope (right) with a single pair
  g().save(); g().translate(280, -1170); g().rotate(sw2); cut(-5, 0, 10, 1030, 4, C.rope, 820, .3); cut(-14, 730, 28, 160, 14, C.sally, 821, .3);
  if (few > 0) { g().strokeStyle = C.ropeD; g().lineWidth = 3; g().beginPath(); g().moveTo(0, 230); g().lineTo(0, 260); g().stroke(); wordCard('thigh · thy', 0, 300, Math.min(1.05, few), 822, C.paper, 46, .03 + Math.sin(t * 2.2) * .02); }
  g().restore();
  // some mix-ups hurt understanding: the thick rope crossed, the listener's bubble tangles; the thin one barely matters
  const mx = seg(t, wt('s4', 14) - .3, wt('s4', 16) + .2), mo = 1 - seg(t, VEND('s4') + .2, VEND('s4') + .5);
  if (mx > 0) { bubble(110, -760, .8 * Math.min(1, mx * 2) * mo, 'tangle', C.white, 'rgba(43,34,56,.6)', 830, 1); g().save(); g().globalAlpha = Math.min(1, mx * 2) * mo; g().strokeStyle = ACC.R; g().lineWidth = 9; g().lineCap = 'round'; g().beginPath(); g().moveTo(-230, -600); g().lineTo(-170, -540); g().moveTo(-170, -600); g().lineTo(-230, -540); g().stroke(); g().restore(); }
  const mm = seg(t, wt('s4', 17) - .2, wt('s4', 19) + .3); if (mm > 0) bubble(400, -640, .6 * Math.min(1, mm * 2) * mo, 'wave', C.white, 'rgba(43,34,56,.6)', 832, -1);
  person('student', { x: -390, y: 30, s: .86, turn: .3, gaze: t < wt('s4', 9) ? [.4, -.9] : [.8, -.6], expr: states(t, [[0, 'curious'], [wt('s4', 5), 'neutral'], [wt('s4', 18), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s4', 4) - .3, 'point'], [wt('s4', 8), 'rest'], [wt('s4', 10) - .3, 'point'], [wt('s4', 13), 'rest']]) }, t);
  person('colleague', { x: 120, y: 30, s: .86, turn: -.2, gaze: t < wt('s4', 14) ? [-.4, -.8] : [-.7, -.4], expr: states(t, [[0, 'neutral'], [wt('s4', 15), 'unsure'], [wt('s4', 18), 'neutral']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s4', 15) - .3, 'think'], [wt('s4', 18), 'rest']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.woodD, .35); for (let i = 0; i < 3; i++) blob(-560 + i * 70, 170, 50, 24, C.rope, 840 + i, .5); P.plant(520, 160, .8, 845, C.green);
  return cam;
}

// ───────── 4. dusk in the square: the bells ring strong and weak under a rising line of pitch, beside "REcord" and "reCORD"
const duskCam = glide('dusk', [-30, -230, .95], [30, -205, 1.0]);
function duskScene(t) {
  const cam = duskCam(t);
  P.ground(cam, C.dusk, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.duskH, .3); band(-4000, -1700, 8000, 700, C.dusk, .2); band(-4000, -1100, 8000, 1500, C.duskL, .2);
  blob(-380, -1150 + 80 * seg(t, span('dusk')[0], DUR), 90, 90, '#F7A35C', 901, .1, 0);
  layer(g(), cam, W, FY, .7); houses(t, 860);
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, C.cobble, .45);
  // stress and rhythm: the three bells swing strong, weak, weak; their rings follow the pattern
  const st = seg(t, wt('s5', 4) - .3, VEND('s5') + 1), beat = (t * 2.2) % 3, strong = Math.floor(beat) === 0;
  const sw = [0, 1, 2].map(i => st > 0 ? Math.sin(t * 6.9 + i * 2.1) * (i === Math.floor(beat) ? (i === 0 ? .3 : .1) : .04) : 0);
  tower(0, -160, t, sw, [st > 0 && strong ? .6 : 0, 0, 0], .82);
  // pitch: a rising line across the sky
  const pt = eio(seg(t, wt('s5', 7) - .3, wt('s5', 9) + .4));
  if (pt > 0) { g().save(); g().strokeStyle = 'rgba(255,253,248,.85)'; g().lineWidth = 10; g().lineCap = 'round'; g().beginPath(); for (let i = 0; i <= 40 * pt; i++) { const u = i / 40, x = lerp(-470, 470, u), y = -900 - 160 * u * u + Math.sin(u * 9) * 14; i ? g().lineTo(x, y) : g().moveTo(x, y); } g().stroke(); g().restore(); }
  // the concept file's stress pair, with dots for strong and weak syllables
  const rc = SPR.card(t, wt('s5', 4) - .1), rv = SPR.card(t, wt('s5', 5) - .1);
  if (rc > 0) { const s = Math.min(1.05, rc); wordCard('REcord', -330, -620, s, 870, C.paper, 50, -.04); blob(-380, -700, 18 * s, 18 * s, ACC.R, 871, .2, 0); blob(-300, -700, 9 * s, 9 * s, ACC.R, 872, .2, 0); }
  if (rv > 0) { const s = Math.min(1.05, rv); wordCard('reCORD', 330, -620, s, 873, C.paper, 50, .04); blob(290, -700, 9 * s, 9 * s, ACC.R, 874, .2, 0); blob(370, -700, 18 * s, 18 * s, ACC.R, 875, .2, 0); }
  // how easily a speaker is understood: the listener's bubble comes back clear, with a check
  const un = SPR.card(t, wt('s5', 15) - .2);
  bubble(120, -520, .5 * clamp(un), 'wave', C.white, 'rgba(43,34,56,.6)', 880, 1);
  check(260, -600, Math.min(1, SPR.card(t, wt('s5', 19) - .1)) * 1.2);
  person('mentor', { x: -390, y: 30, s: .86, turn: .3, gaze: [.4, -.85], expr: states(t, [[0, 'neutral'], [wt('s5', 4), 'curious'], [wt('s5', 13), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s5', 7) - .3, 'raise'], [wt('s5', 10), 'rest']]), armR: 'rest' }, t);
  person('student', { x: -40, y: 30, s: .86, turn: .2, gaze: [.5, -.6], expr: states(t, [[0, 'curious'], [wt('s5', 13), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s5', 11) - .3, 'open'], [VEND('s5'), 'rest']]), talk: t > wt('s5', 12) && t < wt('s5', 16) ? 1 : 0 }, t);
  person('colleague', { x: 380, y: 30, s: .86, turn: -.3, gaze: [-.6, -.5], expr: states(t, [[0, 'neutral'], [wt('s5', 16), 'pleased']]), armL: 'rest', armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.cobbleD, .35); for (let i = 0; i < 5; i++) { const lx = -480 + i * 240; g().strokeStyle = 'rgba(40,30,20,.7)'; g().lineWidth = 6; g().beginPath(); g().moveTo(lx, 200); g().lineTo(lx, 80); g().stroke(); blob(lx, 70, 20, 20, C.glow, 890 + i, .2, 0); }
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 460', C.white, C.teal, -.02, 96], ['English', C.ink, C.yellow, .02, 72], ['Phonology', C.white, C.red, -.015, 72]];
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
const SCN = { square: squareScene, room: roomScene, pair: pairScene, ropes: ropesScene, dusk: duskScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'zoom') P.zoomThrough(M, A, B, u, 540, 1540 + (-160 - 820 * .82 * 1.0 + 220) * .97, 9);
    else if (tr.kind === 'cube') P.cube(M, A, B, u, 1);
    else if (tr.kind === 'barn') P.barnDoor(M, A, B, u);
    else if (tr.kind === 'roll') P.roll(M, A, B, u);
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
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.teal; M.fillText('COURSES · SLS 460', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['English', y0 + 130, C.ink, C.yellow, -.03, 66], ['Phonology', y0 + 245, C.white, C.red, .02, 66]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: “Students present', 'key phonological concepts orally and gain', 'experience tutoring English pronunciation.”', '', 'To see when SLS 460 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 460 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: VO.s1 - .5, type: 'title' });
EV.push({ t: wt('s1', 4) - .3, type: 'bell', i: 0, pan: 0 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('s1', 6) - .2 + i * .18, type: 'bell', i: i + 1, pan: -.3 + i * .3 });
EV.push({ t: TR[0].t0, type: 'whip', d: .8, pan: 0 });
EV.push({ t: wt('s2', 1) - .4, type: 'flip', pan: -.3 }, { t: wt('s2', 5) - .3, type: 'pop', pan: .1 }, { t: wt('s2', 10) - .2, type: 'bell', i: 2, pan: .2 }, { t: wt('s2', 11) + .2, type: 'ding', pan: .3 });
EV.push({ t: TR[1].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('s3', 6) - .4, type: 'land', pan: 0 }, { t: wt('s3', 13) - .5, type: 'bell', i: 0, pan: -.4 }, { t: wt('s3', 13) + .2, type: 'bell', i: 3, pan: .4 }, { t: wt('s3', 19) - .2, type: 'pop', pan: 0 });
EV.push({ t: TR[2].t0, type: 'split', pan: 0 });
EV.push({ t: wt('s4', 5) - .3, type: 'paper', pan: -.3 }, { t: wt('s4', 5) + .05, type: 'paper', pan: -.3 }, { t: wt('s4', 10) - .2, type: 'paper', pan: .3 }, { t: wt('s4', 14) - .3, type: 'wobble', d: .6, pan: 0 });
EV.push({ t: TR[3].t0, type: 'wipe', d: .8, pan: 0 });
EV.push({ t: wt('s5', 4) - .1, type: 'pop', pan: -.3 }, { t: wt('s5', 5) - .1, type: 'pop', pan: .3 }, { t: wt('s5', 7) - .3, type: 'grow', d: .9, pan: 0 }, { t: wt('s5', 19) - .1, type: 'ding', pan: .2 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
