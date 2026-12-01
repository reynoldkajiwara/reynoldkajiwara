// SLS 130, Introduction to Pidgin in Hawaiʻi (vertical course film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: one neighbourhood through one afternoon, from a porch at home out to the edge of the old cane fields and back into
// town. A family talks on a porch; workers arrive in a cane field, each with speech in a different kind of mark; children in a
// schoolyard share one new kind of mark that grows full; a library reading room holds Pidgin, Hawaiian and the languages of the
// Asia-Pacific region as books; a street of three places (an office counter, a classroom window, a bench) lights up in turn
// under a sign with a balance; a speaker turns between a table of friends and an office counter while a bead slides along a
// track; and in a study a linguist folds away a ranking stand and maps a variety's rules.
// Care taken: Pidgin is treated as a language. Nobody's speech is written out as dialogue; speech bubbles carry abstract marks
// only. The one Pidgin example on screen ("I neva eat", "I didn't eat") is the concept file's own, shown as a grammar note.
// Hawaiian words appear on screen only (title), with the ʻokina. No flags, seals, logos or real people; no cultural imagery.
// Scene changes, in this order: a corner peel, a dealt card, a hanging sign, falling strips, a roll-up, a split down the middle.
// The title is shown in silence first; the end title is an opaque panel whose note is legible from its first frame.
import { clamp, lerp, seg, eio, eo, h1, states, onTwos } from './kit/util.js';
import { handheld, layer, makeCanvas } from './kit/camera.js';
import { buildChunks, drawCaptionsClean } from './kit/captions.js';
import * as P from './kit/paper.js';
import { CAST } from './kit/cast.js';

// Three community members drawn as full characters by the kit's own character builder (cast entries added here, in this film
// only; kit/ is unchanged): a grandmother on the porch, and two plantation workers who speak and answer each other.
CAST.grandma = { skin: '#8A5A3C', skinD: '#653E26', hair: '#CFC9D4', hairL: '#EEEAF2', style: 'bob', top: '#7E4E8C', topD: '#5C3468', inner: '#F6EFDF',
  pants: '#3B3551', pantsD: '#26213A', shoe: '#6B3D2E', shoeD: '#45261C', h: .96, w: 1.02, glasses: true, seed: 47, cheek: '#C0705A' };
CAST.workerA = { skin: '#A0663F', skinD: '#764628', hair: '#1C1310', hairL: '#3A2A22', style: 'short', top: '#6A7A8A', topD: '#4C5A68', trim: '#B9C4CE',
  pants: '#5A4A36', pantsD: '#3C3024', shoe: '#3A2A22', shoeD: '#22160F', h: 1.02, w: 1.04, glasses: false, seed: 51, cheek: '#C0705A' };
CAST.workerB = { skin: '#E7B48F', skinD: '#B98660', hair: '#2A1A14', hairL: '#4A3024', style: 'bob', top: '#9A6A5A', topD: '#764C3E', trim: '#D8B4A6',
  pants: '#4A4A3A', pantsD: '#30301F', shoe: '#3A2A22', shoeD: '#22160F', h: .95, w: .97, glasses: false, seed: 57, cheek: '#E3806A' };
const talking = (t, t0, t1, k = .55) => t > t0 && t < t1 ? (Math.sin(t * 18) * .5 + .5) * k : 0;

const W = innerWidth, H = innerHeight, FY = 1540;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const M = cv.getContext('2d');
await document.fonts.load('800 80px Fraunces'); await document.fonts.load('600 40px Fraunces');
const DURS = await (await fetch('vo/dur.json')).json(), WORDS = await (await fetch('vo/words.json')).json(), LINES = await (await fetch('vo/lines.json')).json();
const POSTER = new URLSearchParams(location.search).has('poster');
P.init(W, H, FY);
const { cut, blob, band, SPR } = P;
const g = () => P.g;

const GAP = { p1: 1.3, p2: .2, p3: .2, p4: .2, p5: .2, p6: .2 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 'p6';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'porch', b: 'cane', kind: 'peel', t0: VO.p2 - .5, d: .8 },
  { a: 'cane', b: 'yard', kind: 'deal', t0: wt('p2', 7) - .3, d: .7 },
  { a: 'yard', b: 'library', kind: 'hinge', t0: VO.p3 - .5, d: .8 },
  { a: 'library', b: 'street', kind: 'strips', t0: VO.p4 - .5, d: .8 },
  { a: 'street', b: 'cross', kind: 'roll', t0: VO.p5 - .5, d: .75 },
  { a: 'cross', b: 'study', kind: 'split', t0: VO.p6 - .5, d: .75 },
];
const SCENE_AT = t => { let s = 'porch'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { sky: '#F7DDB0', skyB: '#CFE3E6', hill: '#7FA36A', hillD: '#5E8450', cane: '#9BB866', caneD: '#6F8F45', caneS: '#C9B98A', soil: '#B58A5E', soilD: '#8A6442',
  wood: '#A87148', woodD: '#6E4428', wall: '#F1E3C6', wallD: '#DCC79E', cream: '#F6EEDD', white: '#FFFBF1', ink: '#2B2238',
  terra: '#C8664A', terraD: '#9A4A34', teal: '#2C8B83', tealD: '#1E6660', plum: '#7E4E8C', blue: '#4E6FA8', blueD: '#34507F', sun: '#F2B53A', sunD: '#C98A1E',
  leaf: '#6E9A5A', leafD: '#4E7A44', rose: '#E58A7A', sand: '#E9D2A6', stone: '#C9BBA3', dusk: '#E9A877' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  p1: [[3, 5, 4, 3, 3], { 3: ACC.T, 15: ACC.P, 17: ACC.P }],
  p2: [[3, 3, 3, 3, 4, 3, 3], { 4: ACC.R, 5: ACC.R, 10: ACC.T, 11: ACC.T, 14: ACC.B, 18: ACC.P }],
  p3: [[4, 3, 3, 4, 3], { 4: ACC.T, 9: ACC.P, 15: ACC.B, 16: ACC.B }],
  p4: [[4, 3, 4, 2, 2, 3], { 3: ACC.R, 6: ACC.T, 8: ACC.P, 12: ACC.B, 14: ACC.B, 17: ACC.B }],
  p5: [[5, 3, 4, 4, 3, 3], { 7: ACC.T, 9: ACC.T, 11: ACC.B, 15: ACC.P, 21: ACC.T }],
  p6: [[5, 5, 3, 3, 5], { 12: ACC.R, 13: ACC.T, 16: ACC.T, 19: ACC.P }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F', '#D8A47A'];
const HAIR = ['#2A1A14', '#5A3A22', '#1C1310', '#3B3040', '#7A4A2A', '#B8B2BE', '#2A1A14', '#4A3024'];
function extra(x, y, s, i, top, t = 0, look = 0, hat = null) {
  const bob = Math.sin(Math.floor(t * 12) / 12 * 2.4 + i) * 3;
  g().save(); g().translate(x, y + bob); g().scale(s, s);
  blob(0, -150, 94, 150, top, 90 + i, 1); cut(-30, -318, 60, 40, 14, SKIN[i % 8], 92 + i, .4, 0, 0);
  blob(0, -380, 62, 70, SKIN[i % 8], 93 + i, 1); blob(look * 6, -426, 66, 34, HAIR[i % 8], 94 + i, .5, 0);
  if (hat) { cut(-96, -440, 192, 22, 10, hat, 0, .4, 0, 0); blob(0, -462, 60, 36, hat, 0, .4, 0); }
  g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 10, -382, 6.5, 0, 6.3); g().arc(20 + look * 10, -382, 6.5, 0, 6.3); g().fill();
  g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 8, -358, 12, .3, Math.PI - .3); g().stroke();
  g().restore();
}
// abstract writing: rows of waves, dots, blocks or zigzags, never words
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round'; g().lineJoin = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else if (kind === 'zig') { g().beginPath(); for (let i = 0; i <= 12; i++) { const xx = x + ww * i / 12; i ? g().lineTo(xx, yy + (i % 2 ? -7 : 7)) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'mix') { for (let i = 0; i < ww / 26; i++) { if (i % 3 === 2) { g().beginPath(); g().arc(x + i * 26 + 9, yy, 5, 0, 6.3); g().fill(); } else g().fillRect(x + i * 26, yy - 6, 18, 11); } }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
// a speech bubble at (x, y) with a tail toward (tx, ty), holding marks of one kind
function bubble(x, y, s, kind, col = C.white, ink = 'rgba(43,34,56,.6)', k = 0, tail = -1, rows = 2) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s);
  const tp = new Path2D(); tp.moveTo(-20 * tail, 40); tp.lineTo(-70 * tail, 100); tp.lineTo(30 * tail, 46); tp.closePath(); P.cutPath(tp, col, .5, 0);
  blob(0, 0, 120, 70, col, k, .6, .2); marks(kind, -76, -18 - (rows - 2) * 14, 152, rows, ink, 30);
  g().restore();
}
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function star(x, y, s, col = C.sun) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 22 : 54; i ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); P.cutPath(p, col, .6, 0); g().restore(); }
// the workers' straw hat (as on the simple figures) set on a full character's head; a: the anchors drawPerson returns
function strawHat(a, k) { g().save(); g().translate(a.head[0], a.head[1] - 58 * k); g().scale(k, k); cut(-100, -6, 200, 22, 10, '#D9C08A', 0, .4, 0, 0); blob(0, -26, 62, 34, '#D9C08A', 0, .4, 0); cut(-58, -10, 116, 10, 4, '#A8895A', 0, 0, 0, 0); g().restore(); }
function cloud(x, y, s, k) { g().save(); g().translate(x, y); g().scale(s, s); blob(0, 0, 120, 46, C.white, k, .3, .2); blob(-80, 14, 70, 34, C.white, k + 1, .3, 0); blob(90, 12, 80, 36, C.white, k + 2, .3, 0); g().restore(); }

// ───────── 0. a porch at home in the afternoon: three generations talking, every bubble in the same kind of mark
const porchCam = glide('porch', [-30, -120, 1.02], [20, -135, 1.08]);
function porchScene(t) {
  const cam = porchCam(t);
  P.ground(cam, C.sky, .5); layer(g(), cam, W, FY, .5);
  blob(-380, -2000, 140, 140, '#FFE3A0', 1, .2, 0); cloud(300, -1900, 1, 3); cloud(-500, -1700, .8, 6);
  for (let i = 0; i < 5; i++) { const x = -1700 + i * 800; const p = new Path2D(); p.moveTo(x - 600, -1150); p.quadraticCurveTo(x, -1700 - h1(i) * 200, x + 600, -1150); p.closePath(); P.cutPath(p, i % 2 ? C.hill : C.hillD, .4, .25); }
  layer(g(), cam, W, FY, 1);
  // the house front: wall, window, door, roof edge, the porch boards and two posts
  band(-4000, -1150, 8000, 1150, C.leaf, .35);
  cut(-640, -1200, 1280, 1180, 10, C.wall, 10, .8);
  const roof = new Path2D(); roof.moveTo(-720, -1180); roof.lineTo(720, -1180); roof.lineTo(640, -1300); roof.lineTo(-640, -1300); roof.closePath(); P.cutPath(roof, C.terraD, .7, .2);
  cut(-520, -980, 300, 260, 10, C.skyB, 11, .5); cut(-380, -980, 16, 260, 3, C.white, 0, 0, 0, 0); cut(-520, -860, 300, 16, 3, C.white, 0, 0, 0, 0);
  cut(220, -1000, 230, 420, 12, C.teal, 12, .6); blob(410, -790, 10, 10, C.sun, 0, 0, 0);
  for (const x of [-620, 600]) cut(x - 18, -1180, 36, 1100, 8, C.woodD, 13 + x, .8);
  band(-4000, -80, 8000, 2400, C.wood, .4); for (let i = 0; i < 14; i++) cut(-1400 + i * 200, -80, 6, 300, 0, C.woodD, 0, 0, 0, 0);
  // the family: a grandparent seated, the student on the step, the colleague by the door
  const gm = person('grandma', { x: -330, y: -40, s: .84, sit: 1, turn: .35, gaze: t < wt('p1', 9) ? [.8, -.2] : [.9, -.4], talk: talking(t, wt('p1', 3) - .1, wt('p1', 8)),
    expr: states(t, [[0, 'pleased'], [wt('p1', 3), 'neutral'], [wt('p1', 9), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('p1', 3), 'open'], [wt('p1', 9), 'rest']]), noShadow: true }, t);
  cut(-470, -70, 280, 40, 10, C.woodD, 20, .8);
  const b = person('student', { x: 40, y: 30, s: .86, turn: -.2, sit: .5, gaze: t < wt('p1', 9) ? [-.7, -.3] : [.6, -.4], expr: states(t, [[0, 'pleased'], [wt('p1', 12), 'curious'], [wt('p1', 15), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('p1', 4), 'open'], [wt('p1', 10), 'rest']]), talk: t > wt('p1', 3) && t < wt('p1', 9) ? (Math.sin(t * 18) * .5 + .5) * .5 : 0, noShadow: true }, t);
  person('colleague', { x: 360, y: 30, s: .86, turn: -.35, gaze: [-.7, -.2], expr: states(t, [[0, 'neutral'], [wt('p1', 9), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('p1', 11), 'open']]), talk: t > wt('p1', 9) && t < VEND('p1') ? (Math.sin(t * 16) * .5 + .5) * .5 : 0, noShadow: true }, t);
  // the same kind of mark in every bubble: one shared first language
  const s1 = SPR.card(t, wt('p1', 3) - .2), s2 = SPR.card(t, wt('p1', 9) - .2), s3 = SPR.card(t, wt('p1', 13) - .2);
  bubble(gm.head[0] + 70, gm.head[1] - 170, Math.min(1, s1) * .9, 'wave', C.white, 'rgba(154,74,52,.7)', 30, 1);
  bubble(120, -880, Math.min(1, s2) * .85, 'wave', C.white, 'rgba(154,74,52,.7)', 31, -1);
  bubble(420, -760, Math.min(1, s3) * .9, 'wave', C.white, 'rgba(154,74,52,.7)', 32, -1);
  void b;
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 170, 8000, 2400, C.leafD, .35); P.plant(-520, 200, .9, 40, C.terra, C.leaf, C.leafD); P.plant(560, 210, .8, 41, C.sun, C.leaf, C.leafD); cut(-160, 120, 360, 70, 14, C.stone, 42, 1);
  return cam;
}

// ───────── 1. the edge of the old cane fields: workers arrive from many places, each bubble in a different kind of mark
const caneCam = glide('cane', [40, -125, 1.05], [-30, -118, 1.0]);
const KINDS = [['dot', '#8A5A9A'], ['zig', '#3E7A8A'], ['block', '#8A6A3A'], ['wave', '#9A4A34']];
function caneScene(t) {
  const cam = caneCam(t);
  P.ground(cam, '#F2D9A8', .5); layer(g(), cam, W, FY, .5);
  blob(420, -1900, 120, 120, '#FFE9B8', 50, .2, 0);
  for (let i = 0; i < 4; i++) { const x = -1500 + i * 1000; const p = new Path2D(); p.moveTo(x - 700, -1150); p.lineTo(x - 100, -1650 - h1(i + 4) * 160); p.lineTo(x + 700, -1150); p.closePath(); P.cutPath(p, i % 2 ? '#A7B48A' : '#93A578', .4, .25); }
  layer(g(), cam, W, FY, 1);
  band(-4000, -1160, 8000, 4000, C.soil, .4);
  // rows of tall cane behind
  for (let r = 0; r < 2; r++) for (let i = 0; i < 26; i++) { const x = -1300 + i * 100 + r * 50, h = 520 + h1(i + r * 30) * 140, sw = Math.sin(t * 1.4 + i * .7) * 8;
    const p = new Path2D(); p.moveTo(x - 10, -1100 + r * 120); p.lineTo(x + sw, -1100 + r * 120 - h); p.lineTo(x + 10, -1100 + r * 120); p.closePath(); P.cutPath(p, r ? C.cane : C.caneD, .3, 0);
    for (let k = 0; k < 3; k++) { const ly = -1100 + r * 120 - h * (.4 + k * .2), lp = new Path2D(); lp.moveTo(x, ly); lp.quadraticCurveTo(x + 70 * (k % 2 ? 1 : -1), ly - 40, x + 110 * (k % 2 ? 1 : -1) + sw, ly + 10); lp.lineTo(x, ly + 8); lp.closePath(); P.cutPath(lp, r ? C.caneD : C.cane, .2, 0); } }
  band(-4000, -520, 8000, 3000, '#C49A6A', .4);
  // workers come in from both sides; their bubbles hold different kinds of mark. Two of them are full characters: she speaks
  // first, he answers, and she nods along (the two outer workers stay simple figures behind them)
  const xs = [-385, -170, 170, 385], from = [-900, -800, 800, 900];
  for (const i of [0, 3]) {
    const u = eo(seg(t, TR[0].t0 + .6 + i * .25, TR[0].t0 + 1.6 + i * .25)), x = lerp(from[i], xs[i], u);
    extra(x, -90, .74, [1, 4, 6, 0][i], ['#8A7A5A', '#6A7A8A', '#9A6A5A', '#7A8A6A'][i], t, i < 2 ? .5 : -.5, '#D9C08A');
    const bs = SPR.card(t, wt('p2', 3) + i * .18 - .2);
    bubble(x + (i < 2 ? 30 : -30), -610, Math.min(1, bs) * .62, KINDS[i][0], C.white, KINDS[i][1], 60 + i, i < 2 ? 1 : -1);
  }
  const sA = wt('p2', 1) - .1, sB = wt('p2', 5), wA = eo(seg(t, TR[0].t0 + .2, TR[0].t0 + 1.0)), wB = eo(seg(t, TR[0].t0 + .4, TR[0].t0 + 1.2));
  const wb = person('workerB', { x: lerp(-520, xs[1], wA), y: 0, s: .86, turn: .4, gaze: t < sB ? [.8, -.2] : [.9, -.1], walk: { ph: t * 9, amt: wA > 0 && wA < 1 ? .7 : 0 },
    talk: talking(t, sA, sB), expr: states(t, [[0, 'neutral'], [sA, 'curious'], [sB + .3, 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [sA, 'open'], [sB + .2, 'rest']]), noShadow: true }, t);
  const wa = person('workerA', { x: lerp(520, xs[2], wB), y: 0, s: .86, turn: -.4, gaze: [-.8, -.2], walk: { ph: t * 9 + 1, amt: wB > 0 && wB < 1 ? .7 : 0 },
    talk: talking(t, sB, sB + 1.1), expr: states(t, [[0, 'neutral'], [sA + .3, 'curious'], [sB, 'pleased']]), armL: states(t, [[0, 'rest'], [sB, 'open'], [sB + 1.2, 'rest']]), armR: 'rest', noShadow: true }, t);
  for (const a of [wb, wa]) strawHat(a, .86);
  bubble(wb.head[0] + 70, wb.head[1] - 190, Math.min(1, SPR.card(t, sA - .1)) * .8, KINDS[1][0], C.white, KINDS[1][1], 61, 1);
  bubble(wa.head[0] - 70, wa.head[1] - 190, Math.min(1, SPR.card(t, sB)) * .8, KINDS[2][0], C.white, KINDS[2][1], 62, -1);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, C.soilD, .35); for (let i = 0; i < 8; i++) { const x = -700 + i * 190, sw = Math.sin(t * 2 + i) * 10; const p = new Path2D(); p.moveTo(x - 16, 240); p.lineTo(x + sw, -60 - h1(i) * 80); p.lineTo(x + 16, 240); p.closePath(); P.cutPath(p, C.caneD, .8, .2); }
  return cam;
}

// ───────── 2. a schoolyard under a tree: children share one new kind of mark, and it grows into a full language
const yardCam = glide('yard', [-20, -120, 1.06], [25, -128, 1.01]);
const NOTE = { x: 250, y: -860 };
function yardScene(t) {
  const cam = yardCam(t);
  P.ground(cam, C.skyB, .5); layer(g(), cam, W, FY, .6);
  cloud(-300, -1950, .9, 70); cloud(380, -1750, .7, 73);
  layer(g(), cam, W, FY, 1);
  band(-4000, -1100, 8000, 4000, '#9CC07A', .35);
  // the school building behind and a big tree
  cut(-760, -1260, 760, 700, 10, C.wallD, 80, .7); for (let i = 0; i < 3; i++) cut(-700 + i * 230, -1150, 170, 170, 8, C.skyB, 81 + i, .4);
  const trunk = new Path2D(); trunk.moveTo(330, -560); trunk.lineTo(370, -1000); trunk.lineTo(420, -1000); trunk.lineTo(460, -560); trunk.closePath(); P.cutPath(trunk, C.woodD, .6, .2);
  for (let i = 0; i < 6; i++) blob(260 + (i % 3) * 120, -1180 + Math.floor(i / 3) * 110, 150, 110, i % 2 ? C.leaf : C.leafD, 85 + i, .6, .2);
  band(-4000, -560, 8000, 3000, '#B9D48E', .35);
  // children (school-age extras) in a ring; one bubble kind is shared, mixing marks from all four
  const kids = [[-460, 0, .62, 1, C.terra], [-250, 20, .58, 6, C.blue], [-40, 0, .6, 3, C.sun], [140, 30, .56, 4, C.plum]];
  kids.forEach(([x, y, s, i, top], k) => { const hop = Math.max(0, Math.sin(t * 6 + k * 1.7)) * 16; P.child(x, y - hop, s * 1.3, SKIN[i], top, 100 + k, t, k % 2 ? .5 : -.5); });
  // the shared bubble grows on "full language"
  const grow = lerp(.55, 1.05, eio(seg(t, wt('p2', 9) - .2, wt('p2', 11) + .3)));
  const sb = SPR.card(t, TR[1].t0 + .7);
  bubble(-230, -760, Math.min(1, sb) * grow, 'mix', C.white, 'rgba(43,34,56,.62)', 110, 1, grow > .9 ? 3 : 2);
  // "with mostly English words": the bubble's marks are mostly blocks; "a grammar of its own": the grammar note
  const n = SPR.card(t, wt('p2', 17) - .25);
  if (n > 0) { g().save(); g().translate(NOTE.x, NOTE.y); g().rotate(.03); g().scale(Math.min(1.06, n), Math.min(1.06, n));
    cut(-170, -120, 340, 240, 12, C.white, 120, .9); P.tape(0, -118, 120, -.05);
    P.label('I neva eat', 0, -46, 46, C.terraD, 0, 1, 800); g().strokeStyle = 'rgba(43,34,56,.35)'; g().lineWidth = 3; g().beginPath(); g().moveTo(-120, 4); g().lineTo(120, 4); g().stroke();
    P.label('I didn’t eat', 0, 56, 38, C.ink, 0, 1, 600);
    g().restore(); }
  const a = person('mentor', { x: 360, y: 40, s: .86, turn: -.3, gaze: t < wt('p2', 17) ? [-.8, -.2] : [-.3, -.8], expr: states(t, [[0, 'pleased'], [wt('p2', 17), 'curious'], [wt('p2', 20), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('p2', 9), 'open'], [wt('p2', 17), 'point']]), noShadow: true }, t);
  void a;
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, '#7FA35E', .35); cut(-640, 80, 420, 60, 12, C.wood, 130, 1); cut(-620, 140, 26, 100, 6, C.woodD, 131, .7); cut(-260, 140, 26, 100, 6, C.woodD, 132, .7); P.plant(520, 210, .8, 133, C.teal, C.leaf, C.leafD);
  return cam;
}

// ───────── 3. the library reading room: a Pidgin book, a Hawaiian book, then a whole shelf of Asia-Pacific languages
const libCam = glide('library', [25, -120, 1.07], [-20, -126, 1.01]);
const BOOKC = [C.teal, C.terra, C.sun, C.plum, C.blue, C.leaf, C.rose, C.sunD, C.tealD, C.terraD, C.blueD, C.leafD];
function libraryScene(t) {
  const cam = libCam(t);
  P.ground(cam, C.wall, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#EBD9B6', .4);
  // tall shelves left and right, a window in the middle
  for (const sx of [-760, 330]) { cut(sx, -1500, 430, 1440, 10, C.woodD, 200 + sx, .8); for (let r = 0; r < 5; r++) { cut(sx + 16, -1460 + r * 280, 398, 250, 4, '#5A3A22', 0, 0, 0, 0); for (let i = 0; i < 9; i++) { const bh = 150 + h1(i + r * 9 + sx) * 70; cut(sx + 26 + i * 43, -1460 + r * 280 + 250 - bh, 38, bh, 3, BOOKC[(i + r * 3) % 12], 0, .2, 0, 0); } } }
  cut(-250, -1300, 500, 520, 14, C.skyB, 210, .5); cut(-8, -1300, 16, 520, 3, C.white, 0, 0, 0, 0); cut(-250, -1050, 500, 16, 3, C.white, 0, 0, 0, 0);
  // the shelf lights book by book on "Asia-Pacific region"
  const ap = seg(t, wt('p3', 15) - .3, VEND('p3') + .4);
  for (const sx of [-760, 330]) for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) { const k = (sx < 0 ? 0 : 45) + r * 9 + i; if (ap * 90 > k) { g().fillStyle = 'rgba(255,235,170,.38)'; g().fillRect(sx + 26 + i * 43, -1460 + r * 280 + 60, 38, 190); } }
  band(-4000, -60, 8000, 2400, '#B98E62', .4);
  // the reading table behind the student and the mentor; two books open on it on their words
  cut(-300, -380, 600, 30, 10, C.woodD, 240, 1.1); cut(-280, -350, 560, 200, 6, C.wood, 241, .6);
  const pb = SPR.card(t, wt('p3', 4) - .25), hb = SPR.card(t, wt('p3', 9) - .25);
  for (const [x, s, col, kind, k] of [[-170, pb, C.terra, 'wave', 220], [170, hb, C.teal, 'dot', 230]]) {
    if (s <= 0) continue; const o = Math.min(1, s); g().save(); g().translate(x * .95, lerp(-420, -560, o)); g().scale(o, o);
    cut(-150, -100, 300, 200, 10, col, k, .9); cut(-140, -92, 136, 184, 6, C.white, k + 1, .3); cut(4, -92, 136, 184, 6, C.white, k + 2, .3);
    marks(kind, -126, -56, 104, 5, 'rgba(43,34,56,.5)', 28); marks(kind, 18, -56, 104, 5, 'rgba(43,34,56,.5)', 28); g().restore();
  }
  person('student', { x: -330, y: 30, s: .86, turn: .35, gaze: t < wt('p3', 9) ? [.7, -.3] : [.8, -.5], expr: states(t, [[0, 'curious'], [wt('p3', 9), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('p3', 4), 'present']]), noShadow: true }, t);
  person('mentor', { x: 340, y: 30, s: .86, turn: -.35, gaze: t < wt('p3', 14) ? [-.7, -.3] : [-.6, -.8], expr: states(t, [[0, 'neutral'], [wt('p3', 9), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('p3', 15), 'raise']]), armR: states(t, [[0, 'rest'], [wt('p3', 9), 'present']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#8E6A46', .35); P.chairBacks(-560, 270, 2, 1120, 1.1, C.teal, C.tealD, 250); P.books(0, 220, .9, 255, [C.plum, C.sun, C.terra]);
  return cam;
}

// ───────── 4. a street of three places under a sign with a balance: an office counter, a classroom window, a bench
// the camera walks the street and stops in front of each place as it is named
const streetCam = t => { const [t0, t1] = span('street'); const K = [[t0, -600], [wt('p4', 3), -570], [wt('p4', 12) - .1, -500], [wt('p4', 14) - .1, 0], [wt('p4', 17) - .1, 520], [t1, 600]];
  let x = K[K.length - 1][1]; for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) { x = lerp(K[i][1], K[i + 1][1], eio(seg(t, K[i][0], K[i + 1][0]))); break; }
  if (t < K[0][0]) x = K[0][1]; return handheld({ x, y: lerp(-130, -122, seg(t, t0, t1)), z: lerp(.99, 1.03, seg(t, t0, t1)), r: 0 }, t, .5); };
function balance(x, y, s, tilt) { g().save(); g().translate(x, y); g().scale(s, s); cut(-6, -10, 12, 120, 3, C.ink, 0, .3, 0, 0); g().rotate(tilt); cut(-130, -14, 260, 12, 4, C.ink, 0, .3, 0, 0);
  for (const sx of [-120, 120]) { g().strokeStyle = C.ink; g().lineWidth = 3; g().beginPath(); g().moveTo(sx, -8); g().lineTo(sx - 30, 60); g().moveTo(sx, -8); g().lineTo(sx + 30, 60); g().stroke(); g().save(); g().translate(sx, 64); g().rotate(-tilt); blob(0, 0, 44, 12, C.sun, 0, .3, 0); g().restore(); } g().restore(); }
function streetScene(t) {
  const cam = streetCam(t);
  P.ground(cam, '#F5D2A0', .5); layer(g(), cam, W, FY, .6);
  for (let i = 0; i < 4; i++) cloud(-900 + i * 600, -1950 + (i % 2) * 120, .8, 300 + i);
  layer(g(), cam, W, FY, 1);
  band(-4000, -1200, 8000, 4000, '#D9C3A0', .35);
  // the hanging sign with a balance on "language rights"
  const rs = SPR.card(t, wt('p4', 3) - .3);
  if (rs > 0) { g().save(); g().translate(-560, -1090); g().rotate(Math.sin(t * 2) * .03); g().scale(Math.min(1.05, rs), Math.min(1.05, rs)); cut(-4, -120, 8, 120, 2, C.woodD, 0, 0, 0, 0); cut(-170, -10, 340, 220, 14, C.white, 310, .8); balance(0, 70, .9, Math.sin(t * 1.6) * .05 * (1 - clamp(seg(t, wt('p4', 3), wt('p4', 3) + 1.2)))); g().restore(); }
  // three fronts: an office (institutions), a school (education), a bench (between people)
  const fronts = [[-700, C.blue, 12], [0, C.terra, 14], [700, C.leaf, 17]];
  fronts.forEach(([x, col, w], i) => {
    const on = eo(seg(t, wt('p4', w) - .3, wt('p4', w) + .2));
    cut(x - 300, -1120, 600, 1100, 10, i === 2 ? '#EBD9B6' : C.wall, 320 + i, .7); cut(x - 320, -1160, 640, 60, 8, col, 323 + i, .8);
    if (i === 0) { cut(x - 230, -900, 460, 360, 8, '#DCE6EA', 330, .4); cut(x - 250, -560, 500, 60, 8, C.woodD, 331, .8); extra(x + 80, -560, .62, 2, C.blueD, t, -.4); }
    if (i === 1) { cut(x - 230, -980, 460, 420, 8, C.skyB, 340, .4); cut(x - 200, -950, 220, 140, 6, '#3E5A4A', 341, .3); marks('mix', x - 180, -910, 170, 3, '#EAF2E8', 34); for (let k = 0; k < 3; k++) P.child(x - 120 + k * 120, -560, .55, SKIN[k + 2], [C.sun, C.plum, C.teal][k], 342 + k, t, .3); }
    if (i === 2) { const tr = new Path2D(); tr.moveTo(x + 160, -560); tr.lineTo(x + 180, -980); tr.lineTo(x + 220, -980); tr.lineTo(x + 240, -560); tr.closePath(); P.cutPath(tr, C.woodD, .5, .2); blob(x + 200, -1060, 170, 120, C.leaf, 350, .5, .2); cut(x - 300, -230, 420, 30, 8, C.wood, 351, .8); cut(x - 290, -200, 20, 160, 4, C.woodD, 352, .5); cut(x + 90, -200, 20, 160, 4, C.woodD, 353, .5); }
    if (on > 0) { g().save(); g().globalAlpha = .35 * on; g().fillStyle = '#FFE9A8'; g().fillRect(x - 300, -1120, 600, 1100); g().restore(); star(x + 230, -1030, on * .7, col); }
  });
  band(-4000, -40, 8000, 2400, '#B9A07E', .4);
  // the colleague at the counter, the mentor at the school door, the student and a friend on the bench
  person('colleague', { x: -760, y: 30, s: .84, turn: .4, gaze: [.6, -.4], expr: states(t, [[0, 'neutral'], [wt('p4', 12), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('p4', 11), 'present']]), noShadow: true }, t);
  person('mentor', { x: 130, y: 30, s: .84, turn: -.2, gaze: [-.4, -.5], expr: states(t, [[0, 'neutral'], [wt('p4', 14), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('p4', 14), 'open']]), armR: 'rest', noShadow: true }, t);
  extra(560, -10, .8, 7, C.rose, t, .6);
  person('student', { x: 840, y: 30, s: .84, turn: -.4, gaze: [-.8, -.3], talk: t > wt('p4', 16) ? (Math.sin(t * 17) * .5 + .5) * .5 : 0, expr: states(t, [[0, 'curious'], [wt('p4', 16), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('p4', 16), 'open']]), armR: 'rest', noShadow: true }, t);
  const bb = SPR.card(t, wt('p4', 16) - .2); bubble(700, -760, Math.min(1, bb) * .75, 'wave', C.white, 'rgba(154,74,52,.7)', 360, 1);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#8E7A5E', .35); for (let i = 0; i < 5; i++) P.plant(-1000 + i * 520, 220, .75, 370 + i, [C.terra, C.teal, C.sun, C.plum, C.blue][i], C.leaf, C.leafD);
  return cam;
}

// ───────── 5. a crossroads: one speaker turns between a table of friends and an office counter; a bead slides along a track
const crossCam = glide('cross', [20, -118, 1.06], [-20, -130, 1.02]);
function crossScene(t) {
  const cam = crossCam(t);
  P.ground(cam, '#F3D7B0', .5); layer(g(), cam, W, FY, 1);
  // two settings, warm on the left, cool on the right
  band(-4000, -3200, 4000, 3200, '#F2C9A0', .4); band(0, -3200, 4000, 3200, '#CFDDE6', .4);
  cut(-470, -1120, 300, 240, 12, C.sun, 400, .5); for (let i = 0; i < 3; i++) blob(-400 + i * 80, -1000, 24, 24, C.white, 401 + i, .2, 0);
  cut(190, -1150, 290, 440, 10, C.white, 410, .6); for (let r = 0; r < 4; r++) marks('block', 220, -1090 + r * 100, 230, 1, 'rgba(52,80,127,.45)');
  band(-4000, -60, 8000, 2400, '#C9A884', .4);
  // the friends' table on the left, the counter on the right
  extra(-420, -300, .52, 1, C.plum, t, .6); extra(-280, -320, .5, 4, C.teal, t, .6);
  cut(-500, -320, 330, 30, 10, C.woodD, 420, 1); cut(-485, -290, 300, 290, 6, C.wood, 421, .5);
  extra(400, -400, .52, 3, C.white, t, -.6); cut(210, -380, 290, 380, 8, C.blueD, 430, 1); cut(195, -400, 320, 40, 8, C.blue, 431, .8);
  // the speaker turns: left on "Pidgin", right on "English", and back again on "setting"
  const L = t < wt('p5', 11) - .1 || (t > wt('p5', 15) && t < wt('p5', 18)), side = L ? -1 : 1;
  const sw = SPR.body(t, L ? (t > wt('p5', 15) ? wt('p5', 15) : wt('p5', 9)) : wt('p5', 11) - .1);
  person('colleague', { x: 0, y: 30, s: .9, turn: side * .45, gaze: [side * .8, -.2], talk: (Math.sin(t * 17) * .5 + .5) * .45, expr: states(t, [[0, 'neutral'], [wt('p5', 9), 'pleased'], [wt('p5', 19), 'pleased']]), armL: side < 0 ? 'open' : 'rest', armR: side > 0 ? 'present' : 'rest', squash: (1 - clamp(sw)) * .04, noShadow: true }, t);
  const bs = SPR.card(t, wt('p5', 7) - .3);
  if (bs > 0) bubble(side * 230, -800, Math.min(1, bs) * .8 * clamp(.6 + sw * .4), side < 0 ? 'wave' : 'block', C.white, side < 0 ? 'rgba(154,74,52,.7)' : 'rgba(52,80,127,.65)', 440, side < 0 ? 1 : -1);
  // the track and its bead
  cut(-420, -540, 840, 16, 8, C.ink, 450, .4); blob(-420, -532, 22, 22, C.terra, 451, .4, 0); blob(420, -532, 22, 22, C.blue, 452, .4, 0);
  const bx = lerp(-340, 340, clamp(L ? 1 - sw : sw)) * (t < wt('p5', 7) ? 0 : 1);
  blob(bx, -532, 34, 34, C.sun, 453, .8, 0);
  const sk = SPR.card(t, wt('p5', 21) - .25); star(0, -660, sk * .9, C.sun); check(0, -660, sk * .55, C.white);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#9E7E5E', .35); P.mug(-560, 220, .9, C.terra, 460); P.books(560, 230, .8, 461, [C.blue, C.blueD, C.white]); P.plant(-200, 220, .7, 462, C.sun, C.leaf, C.leafD);
  return cam;
}

// ───────── 6. a linguist's study in late afternoon: a ranking stand folds away; the variety's rules are mapped on a board
const studyCam = glide('study', [-70, -116, 1.09], [50, -138, .99]);
function studyScene(t) {
  const cam = studyCam(t);
  P.ground(cam, '#F0D2B0', .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#EED4B4', .4); cut(260, -1320, 420, 560, 14, C.dusk, 500, .5); blob(470, -1110, 70, 70, '#FFD58A', 501, .2, 0); cut(462, -1320, 16, 560, 3, C.white, 0, 0, 0, 0);
  const endFade = 1 - eo(seg(t, VEND(LAST) - .1, VEND(LAST) + .3));
  // the ranking stand: three steps with a bubble on the lowest; it folds flat on "instead of ranking it"
  const flat = eio(seg(t, wt('p6', 18) - .2, wt('p6', 19) + .4));
  const hs = [140, 260, 80].map(h => lerp(h, 60, flat)), sx = [-400, -260, -120];
  g().save(); g().globalAlpha = endFade;
  for (let i = 0; i < 3; i++) cut(sx[i] - 66, -300 - hs[i], 132, hs[i], 6, [C.stone, C.sun, '#B9AC94'][i], 510 + i, .7);
  // "looked down on": the bubble sits low; "not broken": it rises whole and level with the others
  const up = eio(seg(t, wt('p6', 11) - .2, wt('p6', 12) + .3));
  bubble(sx[2], lerp(-300 - hs[2] - 90, -300 - Math.max(...hs) - 90, up), .55, 'mix', C.white, 'rgba(43,34,56,.62)', 520, 1);
  bubble(sx[1], -300 - hs[1] - 90, .55, 'block', C.white, 'rgba(52,80,127,.65)', 521, 1);
  // the board: the rules mapped as linked marks, drawn on "describe its rules"
  const rb = SPR.card(t, wt('p6', 13) - .3);
  if (rb > 0) { g().save(); g().translate(250, -620); g().scale(Math.min(1.05, rb), Math.min(1.05, rb)); cut(-260, -170, 520, 340, 12, C.white, 530, .9);
    const nodes = [[-170, -90], [-30, -110], [110, -70], [-120, 40], [40, 30], [180, 80]], dr = seg(t, wt('p6', 14) - .1, wt('p6', 17) + .4);
    g().strokeStyle = C.tealD; g().lineWidth = 5; g().lineCap = 'round'; [[0, 1], [1, 2], [0, 3], [3, 4], [1, 4], [4, 5], [2, 5]].forEach(([a, b], k) => { const f = clamp(dr * 7 - k); if (f <= 0) return; g().beginPath(); g().moveTo(...nodes[a]); g().lineTo(lerp(nodes[a][0], nodes[b][0], f), lerp(nodes[a][1], nodes[b][1], f)); g().stroke(); });
    nodes.forEach(([x, y], k) => { if (dr * 7 >= k - .5) blob(x, y, 20, 20, [C.terra, C.teal, C.sun, C.plum, C.blue, C.terraD][k], 540 + k, .3, 0); });
    g().restore(); }
  g().restore();
  band(-4000, -60, 8000, 2400, '#B48A64', .4);
  const a = person('mentor', { x: 380, y: 30, s: .88, turn: -.3, gaze: t < wt('p6', 13) ? [-.8, -.4] : [-.2, -.9], expr: states(t, [[0, 'neutral'], [wt('p6', 12), 'pleased'], [wt('p6', 18), 'curious'], [wt('p6', 20), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('p6', 13), 'point'], [wt('p6', 18), 'open'], [VEND(LAST) + .3, 'wave']]), armR: 'rest', noShadow: true }, t);
  person('student', { x: -100, y: 30, s: .86, turn: .25, gaze: t < wt('p6', 13) ? [-.7, -.5] : [.8, -.6], expr: states(t, [[0, 'unsure'], [wt('p6', 12), 'curious'], [wt('p6', 19), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'think'], [wt('p6', 12), 'rest']]), noShadow: true }, t);
  void a;
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#8A6244', .35); cut(-660, 80, 520, 50, 12, C.woodD, 560, 1); P.books(-420, 90, .8, 561, [C.teal, C.terra, C.sun]); P.mug(-640, 90, .8, C.plum, 562); P.plant(560, 220, .85, 563, C.terra, C.leaf, C.leafD);
  return cam;
}

// ───────── the silent opening title
function openTitle(t) {
  const out = eo(seg(t, VO.p1 - .5, VO.p1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['SLS 130', 410, C.white, C.terraD, -.02, 84], ['Introduction to Pidgin', 535, C.ink, C.sun, .02, 66], ['in Hawaiʻi', 650, C.white, C.tealD, -.01, 66]].forEach(([txt, y, ink, bg, rot, sz], i) => {
    const s = SPR.card(t, .12 + i * .14); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540, y + dy); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { porch: porchScene, cane: caneScene, yard: yardScene, library: libraryScene, street: streetScene, cross: crossScene, study: studyScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'peel') P.peel(M, A, B, u, 1);
    else if (tr.kind === 'deal') P.deal(M, A, B, u, -1);
    else if (tr.kind === 'hinge') P.hinge(M, A, B, u);
    else if (tr.kind === 'strips') P.strips(M, A, B, u, 7, 5);
    else if (tr.kind === 'roll') P.roll(M, A, B, u);
    else if (tr.kind === 'split') P.split(M, A, B, u);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .2); P.grain(M, .2);
  if (!POSTER && t < VO.p1) openTitle(t);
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
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.terraD; M.fillText('COURSES · SLS 130', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Introduction to Pidgin', y0 + 135, C.white, C.terraD, -.03, 66], ['in Hawaiʻi', y0 + 250, C.ink, C.sun, .02, 66]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: Pidgin, the role of', 'Hawaiian and the languages of the Asia-Pacific', 'region, language rights and sociolinguistics.', '', 'To see when SLS 130 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 130 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .14, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: VO.p1 - .5, type: 'title' });
for (const [w, pan] of [[3, -.3], [9, .1], [13, .4]]) EV.push({ t: wt('p1', w) - .2, type: 'bubble', pan });
EV.push({ t: TR[0].t0, type: 'paper', pan: .3 });
for (let i = 0; i < 4; i++) EV.push({ t: TR[0].t0 + .6 + i * .25, type: 'step', pan: i < 2 ? -.5 : .5 }, { t: wt('p2', 3) + i * .18 - .2, type: 'bubble', pan: -.45 + i * .3 });
EV.push({ t: TR[1].t0, type: 'whip', d: .7 });
EV.push({ t: wt('p2', 9) - .2, type: 'grow', d: .8, pan: -.2 }, { t: wt('p2', 17) - .25, type: 'stamp', pan: .3 });
EV.push({ t: TR[2].t0, type: 'wipe', d: .8, pan: -.2 });
EV.push({ t: wt('p3', 4) - .25, type: 'lift', pan: -.2 }, { t: wt('p3', 9) - .25, type: 'lift', pan: .2 });
for (let i = 0; i < 6; i++) EV.push({ t: wt('p3', 15) - .3 + i * .18, type: 'tick', pan: -.5 + i * .2 });
EV.push({ t: TR[3].t0, type: 'tear', d: .8, pan: 0 });
EV.push({ t: wt('p4', 3) - .3, type: 'ding', pan: -.4 });
for (const [w, pan] of [[12, -.4], [14, 0], [17, .4]]) EV.push({ t: wt('p4', w) - .3, type: 'pop', pan });
EV.push({ t: TR[4].t0, type: 'wipe', d: .75, pan: .2 });
EV.push({ t: wt('p5', 7) - .3, type: 'bubble', pan: -.3 }, { t: wt('p5', 11) - .1, type: 'servo', d: .4, pitch: 1.1, pan: .3 }, { t: wt('p5', 15), type: 'servo', d: .4, pitch: .9, pan: -.3 }, { t: wt('p5', 21) - .25, type: 'ding', pan: 0 });
EV.push({ t: TR[5].t0, type: 'split', d: .75 });
EV.push({ t: wt('p6', 11) - .2, type: 'lift', pan: -.4 }, { t: wt('p6', 13) - .3, type: 'pop', pan: .2 }, { t: wt('p6', 14), type: 'chalk', d: 1.4, pan: .2 }, { t: wt('p6', 18) - .2, type: 'paper', pan: -.4 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
