// SLS 408, Multilingual Education (vertical course film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a terraced orchard on a hillside through one season, from a spring morning on the terraces to an autumn evening. On the
// terraces the mentor surveys rows of trees, a fruit is cut open on a board (analyzes) and the trees bear fruit of many colours, one
// tree two kinds at once (bilingual education); in the packing shed one crate is ringed (special emphasis), and two windows show a
// street where that fruit is everywhere (a second language) and a far schoolroom where it comes only in the crate (a foreign one);
// in the nursery a signpost points two ways: on one young tree its first branch fades as the other takes over, on the other both
// branches grow and fruit, with a little book hung among them; and in a cut-away of the hill one tree's two branches share a single
// root ball, and what a child gathers on one branch (a book, a lamp of ideas) travels down through the roots and up into the other.
// Care taken: no English word or digit appears on screen except the titles. Languages are two fruit colours and no language, flag,
// country or group is named or shown; neither colour is drawn as better. The fading branch is drawn gently, without blame. The
// children are paper children. No named scholar, study or number. No logos, brands or real people.
// Scene changes, in this order: a hinged sign, paper strips, horizontal blinds like layers of soil.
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

const GAP = { s1: 1.4, s2: .45, s3: .45, s4: .45 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 's4';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'terrace', b: 'shed', kind: 'hinge', t0: VO.s2 - .5, d: .8 },
  { a: 'shed', b: 'nursery', kind: 'strips', t0: VO.s3 - .5, d: .8 },
  { a: 'nursery', b: 'roots', kind: 'blinds', t0: VO.s4 - .5, d: .9 },
];
const SCENE_AT = t => { let s = 'terrace'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .4); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { sky: '#CFE6E2', skyL: '#E8F3EE', eve: '#F2C48E', eveL: '#F8DDB8', hill: '#9CC27A', hillD: '#7BA35C', grass: '#8DBA5E', grassD: '#6A9A44', soil: '#9A6B45', soilD: '#7A5134', soilL: '#B98A5E',
  trunk: '#8A5A3A', trunkD: '#6A4128', leaf: '#4E9A6B', leafD: '#357A52', leafL: '#7DBB7E', red: '#D2503F', yellow: '#F1BE3C', plum: '#7A4E86', orange: '#E8893A', blue: '#3D6FB0', pink: '#E68AA0',
  wood: '#B07A48', woodD: '#7A5030', woodL: '#CF9A62', paper: '#FFFBF1', cream: '#F7F1E6', ink: '#25283A', teal: '#2C8B83', white: '#FFFDF8', stone: '#C9BBA4', glow: '#FFE7A8' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[3, 2, 2, 2, 2, 3, 3], { 2: ACC.T, 4: ACC.T, 10: ACC.P, 12: ACC.P, 15: ACC.R }],
  s2: [[2, 2, 2, 3, 3], { 3: ACC.R, 8: ACC.B, 10: ACC.T }],
  s3: [[2, 3, 2, 2, 2, 3, 3, 4, 2, 2, 2], { 13: ACC.R, 19: ACC.B, 23: ACC.T, 24: ACC.T, 26: ACC.T }],
  s4: [[1, 4, 3, 2, 2, 2, 2, 3, 3, 2, 1], { 9: ACC.B, 11: ACC.B, 12: ACC.R, 13: ACC.R, 22: ACC.T, 23: ACC.T }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));

function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function fruit(x, y, r, col, k, s = 1) { if (s <= 0) return; blob(x, y, r * s, r * s, col, k, .4, .15); g().fillStyle = 'rgba(255,255,255,.35)'; g().beginPath(); g().arc(x - r * .35 * s, y - r * .35 * s, r * .22 * s, 0, 6.3); g().fill(); cut(x - 2, y - r * s - 10 * s, 4, 12 * s, 2, C.trunkD, 0, 0, 0, 0); }
// a round orchard tree; fruits: list of [dx, dy, colour]; grow 0..1 scales the fruit
function tree(x, y, s, k, fruits = [], grow = 1, sway = 0) { g().save(); g().translate(x, y); g().scale(s, s); cut(-18, -260, 36, 260, 12, C.trunk, k, .6); g().rotate(sway * .02);
  blob(-70, -300, 110, 90, C.leafD, k + 1, .6); blob(60, -320, 120, 100, C.leaf, k + 2, .6); blob(0, -390, 120, 90, C.leafL, k + 3, .5);
  fruits.forEach(([dx, dy, col], i) => fruit(dx, dy, 20, col, k + 10 + i, eo(clamp(grow * fruits.length - i * .6)))); g().restore(); }
function terraces(y0, n, k) { for (let i = 0; i < n; i++) { const y = y0 + i * 120; cut(-4000, y, 8000, 120, 0, i % 2 ? C.hill : C.hillD, k + i, .3, 0, .3); cut(-4000, y + 100, 8000, 20, 0, C.stone, k + i + 20, .2, 0, .2); } }
function sun(x, y, r, col = C.yellow) { blob(x, y, r, r, col, 900, .1, 0); }
// a young tree with two branches; a and b are 0..1 growth of the left (red) and right (yellow) branch
function twoBranch(x, y, s, k, a, b, t, book = 0) { g().save(); g().translate(x, y); g().scale(s, s); cut(-12, -220, 24, 220, 8, C.trunk, k, .5);
  for (const [d, amt, col, kk] of [[-1, a, C.red, 0], [1, b, C.yellow, 1]]) { if (amt <= .02) continue; g().save(); g().globalAlpha = clamp(amt * 1.5); g().strokeStyle = C.trunk; g().lineWidth = 16 * Math.max(.4, amt); g().lineCap = 'round'; g().beginPath(); g().moveTo(0, -200); const ex = d * 110 * amt, ey = -200 - 200 * amt; g().quadraticCurveTo(d * 30, -260 * amt - 120, ex, ey); g().stroke();
    blob(ex, ey - 20, 120 * amt, 85 * amt, kk ? C.leafL : C.leaf, k + 2 + kk, .4); for (let i = 0; i < 4; i++) fruit(ex + (i - 1.5) * 40 * amt, ey + 10 * amt + (i % 2) * 22, 18, col, k + 5 + i + kk * 4, clamp(amt * 2 - .8 - i * .1)); g().restore(); }
  if (book > 0) { g().save(); g().translate(0, -330); g().rotate(Math.sin(t * 2) * .08); g().scale(book, book); g().strokeStyle = C.trunkD; g().lineWidth = 3; g().beginPath(); g().moveTo(0, -60); g().lineTo(0, -26); g().stroke(); cut(-40, -26, 38, 50, 4, C.red, k + 20, .3); cut(2, -26, 38, 50, 4, C.yellow, k + 21, .3); g().fillStyle = C.paper; g().fillRect(-34, -20, 28, 38); g().fillRect(8, -20, 28, 38); g().restore(); }
  g().restore(); }

// ───────── 0. the terraces on a spring morning: the mentor surveys the rows; a fruit is cut open; fruit of many colours; one tree
// bearing two kinds
const terraceCam = glide('terrace', [-40, -200, .98], [40, -180, 1.04]);
function terraceScene(t) {
  const cam = terraceCam(t);
  P.ground(cam, C.sky, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.sky, .3); band(-4000, -1700, 8000, 600, C.skyL, .2); sun(320, -1300 + 40 * Math.sin(t * .3), 90);
  for (let i = 0; i < 3; i++) { const cx = -900 + ((i * 700 + t * 35) % 2200); blob(cx, -1500 - i * 60, 120, 40, C.white, 910 + i, .2, 0); blob(cx + 80, -1520 - i * 60, 90, 36, C.white, 913 + i, .2, 0); }
  layer(g(), cam, W, FY, .6); terraces(-760, 3, 10);
  const COLS = [C.red, C.yellow, C.plum, C.orange, C.pink, C.blue];
  for (let i = 0; i < 6; i++) tree(-1000 + i * 400, -640, .55, 30 + i * 9, [[-50, -320, COLS[i]], [40, -300, COLS[i]], [0, -380, COLS[i]]], seg(t, wt('s1', 10) - .2 + (i % 3) * .15, wt('s1', 12) + .5), Math.sin(t * 1.5 + i));
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, C.grass, .4); cut(-4000, -180, 8000, 30, 0, C.stone, 40, .3, 0, .2);
  // surveys: a sweep of light along the far rows; analyzes: a fruit is cut open on a board, showing its seeds
  const sv = seg(t, wt('s1', 2) - .3, wt('s1', 2) + 1.2);
  if (sv > 0 && sv < 1) { g().save(); g().globalAlpha = .35 * Math.sin(sv * Math.PI); g().fillStyle = C.glow; const bx = lerp(-700, 700, sv); g().beginPath(); g().ellipse(bx, -700, 220, 160, 0, 0, 6.3); g().fill(); g().restore(); }
  const an = SPR.card(t, wt('s1', 4) - .3), cutU = eio(seg(t, wt('s1', 4) - .1, wt('s1', 4) + .5));
  if (an > 0) { const o = Math.min(1, an); g().save(); g().translate(150, -380); g().scale(o, o); cut(-120, -20, 240, 40, 10, C.woodL, 50, .7); cut(-10, 20, 20, 300, 4, C.woodD, 51, .4);
    for (const d of [-1, 1]) { g().save(); g().translate(d * 34 * cutU, -50); g().rotate(d * .3 * cutU); blob(0, 0, 44, 44, C.red, 52, .5); if (cutU > .1) { blob(-d * 10, 0, 32, 32, '#F6E7C8', 53, 0, 0); for (let i = 0; i < 4; i++) blob(-d * 10 + Math.cos(i * 1.6) * 12, Math.sin(i * 1.6) * 12, 4, 6, C.trunkD, 0, 0, 0); } g().restore(); } g().restore(); }
  // bilingual education: one tree in front bears two kinds of fruit at once
  const bi = seg(t, wt('s1', 15) - .3, wt('s1', 16) + .4);
  tree(-60, -170, .9, 60, [[-80, -300, C.red], [60, -320, C.yellow], [-20, -400, C.yellow], [90, -260, C.red]], bi, Math.sin(t * 1.3));
  check(170, -640, Math.min(1, SPR.card(t, wt('s1', 16) + .1)) * 1.4);
  person('mentor', { x: -330, y: 30, s: .86, turn: .3, gaze: t < wt('s1', 4) ? [.7, -.7] : [.5, -.5], expr: states(t, [[0, 'curious'], [wt('s1', 4), 'neutral'], [wt('s1', 14), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s1', 2) - .3, 'think'], [wt('s1', 4), 'rest']]), armR: states(t, [[0, 'rest'], [wt('s1', 15) - .3, 'present'], [VEND('s1'), 'rest']]) }, t);
  person('student', { x: 340, y: 30, s: .86, turn: -.3, gaze: t < wt('s1', 10) ? [-.7, -.6] : [-.3, -.9], expr: states(t, [[0, 'neutral'], [wt('s1', 4), 'curious'], [wt('s1', 10), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s1', 10) - .3, 'raise'], [wt('s1', 13), 'rest']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.grassD, .35); for (let i = 0; i < 4; i++) cut(-560 + i * 30, 150 - i * 10, 120, 90, 10, C.woodL, 80 + i, .7); fruit(-500, 120, 18, C.red, 85); fruit(-460, 110, 18, C.yellow, 86); P.plant(470, 150, .8, 87, C.orange);
  return cam;
}

// ───────── 1. the packing shed: one crate is ringed (special emphasis); one window shows a street where that fruit is everywhere,
// another a far schoolroom where it comes only in the crate
const shedCam = glide('shed', [-40, -190, 1.0], [40, -175, 1.05]);
function shedScene(t) {
  const cam = shedCam(t);
  P.ground(cam, C.woodL, .4); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3060, '#E3C9A2', .4); g().fillStyle = 'rgba(122,80,48,.25)'; for (let i = -14; i < 14; i++) g().fillRect(i * 140, -3000, 8, 2860);
  // two windows
  const sec = SPR.card(t, wt('s2', 8) - .25), frn = SPR.card(t, wt('s2', 10) - .25);
  for (const [wx, s0, kind] of [[-260, sec, 0], [260, frn, 1]]) { cut(wx - 200, -1180, 400, 340, 12, C.woodD, 100 + kind, .7); cut(wx - 184, -1164, 368, 308, 6, kind ? C.eveL : C.skyL, 102 + kind, .2);
    if (s0 > 0) { const o = Math.min(1, s0); g().save(); g().beginPath(); g().rect(wx - 184, -1164, 368, 308); g().clip(); g().globalAlpha = clamp(s0 * 2);
      if (kind === 0) { // a street where the yellow fruit is everywhere: awnings, carts, a tree
        for (let i = 0; i < 3; i++) { cut(wx - 170 + i * 120, -1000, 100, 140, 6, [C.cream, '#F2DCC0', C.cream][i], 110 + i, .4); cut(wx - 176 + i * 120, -1020, 112, 30, 6, [C.teal, C.red, C.plum][i], 113 + i, .3); for (let j = 0; j < 3; j++) fruit(wx - 145 + i * 120 + j * 26, -900, 11 * o, C.yellow, 116 + i * 3 + j); }
        fruit(wx - 120, -1100, 14 * o, C.yellow, 125); fruit(wx + 100, -1110, 14 * o, C.yellow, 126); }
      else { // a far schoolroom over the hills: the yellow fruit only in the crate on the desk
        const p = new Path2D(); p.moveTo(wx - 184, -1000); p.quadraticCurveTo(wx - 60, -1080, wx + 60, -1010); p.quadraticCurveTo(wx + 140, -960, wx + 184, -1000); p.lineTo(wx + 184, -856); p.lineTo(wx - 184, -856); p.closePath(); P.cutPath(p, C.hillD, .2, .2);
        cut(wx - 70, -1010, 140, 110, 6, C.cream, 130, .4); const r = new Path2D(); r.moveTo(wx - 84, -1010); r.lineTo(wx, -1060); r.lineTo(wx + 84, -1010); r.closePath(); P.cutPath(r, C.red, .3, .1);
        cut(wx - 30, -950, 60, 34, 4, C.woodL, 131, .3); fruit(wx - 10, -962, 10 * o, C.yellow, 132); fruit(wx + 12, -962, 10 * o, C.yellow, 133); for (let i = 0; i < 3; i++) fruit(wx - 150 + i * 30, -900, 10, [C.red, C.plum, C.orange][i], 134 + i); }
      g().restore(); } }
  // the packing table with crates of many colours; one crate of yellow fruit is lifted and ringed
  cut(-500, -480, 1000, 40, 8, C.woodL, 140, .9); cut(-470, -440, 26, 300, 6, C.woodD, 141, .5); cut(444, -440, 26, 300, 6, C.woodD, 142, .5);
  const em = SPR.card(t, wt('s2', 3) - .3);
  [C.red, C.plum, C.yellow, C.orange, C.pink].forEach((col, i) => { const x = -380 + i * 190, lift = i === 2 ? Math.min(1, Math.max(0, em)) * 60 : 0; cut(x - 70, -600 - lift, 140, 110, 8, C.wood, 150 + i, .7); for (let j = 0; j < 3; j++) fruit(x - 36 + j * 36, -610 - lift, 17, col, 160 + i * 3 + j); });
  if (em > 0) { g().save(); g().strokeStyle = ACC.R; g().lineWidth = 8; g().globalAlpha = clamp(em); g().beginPath(); g().ellipse(0, -620, 130 * Math.min(1.1, em), 100 * Math.min(1.1, em), 0, 0, 6.3); g().stroke(); g().restore(); }
  band(-4000, -140, 8000, 2400, C.wood, .4); g().fillStyle = 'rgba(70,40,18,.14)'; for (let i = -20; i < 20; i++) g().fillRect(i * 170, -140, 6, 2400);
  person('colleague', { x: -330, y: 30, s: .86, turn: .3, gaze: t < wt('s2', 6) ? [.6, -.6] : [-.2, -.95], expr: states(t, [[0, 'neutral'], [wt('s2', 3), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s2', 3) - .3, 'present'], [wt('s2', 6), 'rest']]) }, t);
  person('student', { x: 340, y: 30, s: .86, turn: -.3, gaze: t < wt('s2', 6) ? [-.6, -.6] : [-.1, -.95], expr: states(t, [[0, 'curious'], [wt('s2', 8), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s2', 8) - .2, 'point'], [VEND('s2') + .2, 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.woodD, .35); cut(-560, 50, 170, 130, 10, C.woodL, 190, .8); fruit(-520, 40, 18, C.orange, 191); fruit(-470, 40, 18, C.red, 192); P.plant(480, 150, .8, 193, C.teal);
  return cam;
}

// ───────── 2. the nursery in summer: a signpost of two goals; on one young tree the first branch fades as the other takes over; on
// the other both branches grow and fruit, a little book among them
const nurseryCam = glide('nursery', [-30, -200, 1.0], [30, -180, 1.05]);
function nurseryScene(t) {
  const cam = nurseryCam(t);
  P.ground(cam, C.sky, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, '#BFE0DA', .3); sun(-300, -1350, 100);
  layer(g(), cam, W, FY, .6); terraces(-700, 2, 300);
  for (let i = 0; i < 5; i++) tree(-900 + i * 450, -580, .45, 310 + i * 7, [], 0, Math.sin(t * 1.4 + i));
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, C.grass, .4);
  // the signpost of goals
  const sg = SPR.card(t, wt('s3', 9) - .3);
  if (sg > 0) { const o = Math.min(1, sg); g().save(); g().translate(0, -160); g().scale(o, o); cut(-10, -560, 20, 560, 4, C.woodD, 320, .6);
    for (const [d, col] of [[-1, C.yellow], [1, C.teal]]) { const p = new Path2D(); const y = d < 0 ? -520 : -430; p.moveTo(0, y - 36); p.lineTo(d * 170, y - 36); p.lineTo(d * 210, y); p.lineTo(d * 170, y + 36); p.lineTo(0, y + 36); p.closePath(); P.cutPath(p, C.woodL, .6, .2); blob(d * 100, y, 18, 18, col, 321 + (d > 0), .2, 0); if (d > 0) blob(d * 140, y, 18, 18, C.red, 323, .2, 0); }
    g().restore(); }
  // left: the first (red) branch fades as the yellow one takes over: moving into the majority language
  const mv = eio(seg(t, wt('s3', 14) - .2, wt('s3', 20) + .4));
  P.use(g()); cut(-370, -170, 120, 50, 12, C.soilD, 330, .5); twoBranch(-310, -150, 1.05, 340, lerp(.9, .05, mv), lerp(.45, 1, mv), t);
  // right: both branches grow tall and fruit, with a little book: lasting bilingualism and biliteracy
  const bl = eio(seg(t, wt('s3', 21) - .2, wt('s3', 24) + .6)), bk = SPR.card(t, wt('s3', 26) - .2);
  cut(250, -170, 120, 50, 12, C.soilD, 350, .5); twoBranch(310, -150, 1.05, 360, lerp(.55, 1, bl), lerp(.45, 1, bl), t, Math.min(1, Math.max(0, bk)));
  check(240, -720, Math.min(1, SPR.card(t, wt('s3', 26) + .2)) * 1.4);
  // the people: the mentor by the signpost, the student by the second tree, a paper child at each tree
  P.child(-200, 20, .55, '#C68B5E', C.teal, 370, t, .5);
  P.child(190, 20, .55, '#8A5A3A', C.orange, 371, t, -.5);
  person('mentor', { x: -90, y: 40, s: .8, turn: 0, gaze: t < wt('s3', 14) ? [0, -.8] : t < wt('s3', 21) ? [-.7, -.5] : [.7, -.5], expr: states(t, [[0, 'neutral'], [wt('s3', 9), 'curious'], [wt('s3', 22), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s3', 15) - .3, 'point'], [wt('s3', 20), 'rest']]), armR: states(t, [[0, 'rest'], [wt('s3', 22) - .3, 'point'], [wt('s3', 26), 'rest']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.grassD, .35); for (let i = 0; i < 4; i++) { cut(-600 + i * 110, 120, 80, 70, 10, C.orange, 380 + i, .6); blob(-560 + i * 110, 110, 30, 22, C.leaf, 384 + i, .3); } P.plant(520, 150, .8, 390, C.red);
  return cam;
}

// ───────── 3. a cut-away of the hill at evening: one tree's two branches share a single root ball; what is gathered on one branch
// travels down through the roots and up into the other
const rootsCam = glide('roots', [-20, -470, .98], [20, -440, 1.03]);
function rootsScene(t) {
  const cam = rootsCam(t);
  P.ground(cam, C.eve, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.eve, .3); band(-4000, -1800, 8000, 500, C.eveL, .2); sun(-360, -1250 + 120 * seg(t, span('roots')[0], DUR), 110, '#F7A35C');
  layer(g(), cam, W, FY, 1);
  // the ground line and the cut-away soil with layers
  const GY = -760;
  band(-4000, GY, 8000, 3200, C.soil, .4); cut(-4000, GY - 20, 8000, 40, 0, C.grass, 400, .3, 0, .2); for (let i = 1; i < 5; i++) { g().fillStyle = 'rgba(90,55,30,.25)'; g().fillRect(-4000, GY + i * 150, 8000, 10); }
  for (let i = 0; i < 9; i++) blob(-700 + i * 170 + 40 * h1(i), GY + 120 + 400 * h1(i * 3), 20, 14, C.stone, 410 + i, .3, .2);
  // the shared root ball (the base) and the roots
  const rb = eio(seg(t, wt('s4', 21) - .3, wt('s4', 24) + .4));
  g().save(); g().strokeStyle = C.trunkD; g().lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = Math.PI * (.15 + .7 * i / 6); g().lineWidth = 14 - i % 3 * 3; g().beginPath(); g().moveTo(0, GY + 120); g().quadraticCurveTo(Math.cos(a) * 160, GY + 140 + Math.sin(a) * 120, Math.cos(a) * 330, GY + 200 + Math.sin(a) * 260); g().stroke(); } g().restore();
  blob(0, GY + 160, 170 + 20 * rb, 110 + 14 * rb, C.trunk, 420, .6); if (rb > 0) { g().save(); g().globalAlpha = .55 * rb; blob(0, GY + 160, 150, 92, C.glow, 0, 0, 0); g().restore(); }
  // the tree above: one trunk, two branches with red and yellow fruit
  cut(-26, GY - 300, 52, 340, 14, C.trunk, 430, .6);
  g().save(); g().strokeStyle = C.trunk; g().lineWidth = 26; g().lineCap = 'round'; g().beginPath(); g().moveTo(0, GY - 280); g().quadraticCurveTo(-60, GY - 400, -230, GY - 520); g().moveTo(0, GY - 280); g().quadraticCurveTo(60, GY - 400, 230, GY - 520); g().stroke(); g().restore();
  blob(-240, GY - 580, 170, 120, C.leaf, 431, .6); blob(240, GY - 580, 170, 120, C.leafL, 432, .6);
  for (let i = 0; i < 4; i++) { fruit(-300 + i * 45, GY - 540 + (i % 2) * 40, 20, C.red, 440 + i); fruit(190 + i * 45, GY - 540 + (i % 2) * 40, 20, C.yellow, 450 + i); }
  // what a child learns through one language: on the red branch a book (literacy) and a lamp (concepts) appear
  const lit = SPR.card(t, wt('s4', 9) - .2), con = SPR.card(t, wt('s4', 11) - .2);
  const flow = eio(seg(t, wt('s4', 12) - .2, wt('s4', 15) + .6));
  // carries over: they travel down the left of the trunk, through the root ball, and up into the yellow branch
  const PTS = [[-240, GY - 680], [-40, GY - 200], [0, GY + 160], [40, GY - 200], [240, GY - 680]], KN = [0, .3, .5, .7, 1];
  const path = u => { let k = 0; while (k < 3 && u > KN[k + 1]) k++; const v = eio(clamp((u - KN[k]) / (KN[k + 1] - KN[k]))); return [lerp(PTS[k][0], PTS[k + 1][0], v), lerp(PTS[k][1], PTS[k + 1][1], v)]; };
  const items = [[lit, 0], [con, 1]];
  items.forEach(([s0, kind], i) => { if (s0 <= 0) return; const u = clamp(flow - i * .08); const [x, y] = u > 0 ? path(u) : [kind ? -170 : -300, GY - 700]; const o = Math.min(1, s0);
    g().save(); g().translate(x, y + Math.sin(t * 3 + i) * 6); g().scale(o, o); blob(0, 0, 44, 44, 'rgba(255,231,168,.8)', 0, 0, 0);
    if (kind === 0) { cut(-30, -22, 28, 44, 4, C.teal, 460, .3); cut(2, -22, 28, 44, 4, C.teal, 461, .3); g().fillStyle = C.paper; g().fillRect(-25, -17, 20, 34); g().fillRect(7, -17, 20, 34); }
    else { blob(0, -6, 18, 18, C.yellow, 462, .3); cut(-9, 10, 18, 12, 3, C.ink, 463, .2); g().strokeStyle = C.orange; g().lineWidth = 4; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * .6; g().beginPath(); g().moveTo(Math.cos(a) * 26, -6 + Math.sin(a) * 26); g().lineTo(Math.cos(a) * 34, -6 + Math.sin(a) * 34); g().stroke(); } }
    g().restore(); });
  if (flow > 0 && flow < 1) { g().save(); g().strokeStyle = 'rgba(255,231,168,.7)'; g().lineWidth = 10; g().lineCap = 'round'; g().beginPath(); for (let i = 0; i <= 40 * flow; i++) { const [x, y] = path(i / 40); i ? g().lineTo(x, y) : g().moveTo(x, y); } g().stroke(); g().restore(); }
  check(400, GY - 420, Math.min(1, SPR.card(t, wt('s4', 15))) * 1.4);
  // the people above ground: a paper child reads under the red branch; later the same child with the yellow-branch fruit
  P.child(-150, GY, .6, '#B8774E', C.plum, 470, t, .4);
  person('student', { x: 380, y: GY + 30, s: .82, turn: -.35, gaze: t < wt('s4', 12) ? [-.7, -.6] : t < wt('s4', 17) ? [-.4, .3] : [-.6, -.7], expr: states(t, [[0, 'curious'], [wt('s4', 12), 'pleased'], [wt('s4', 21), 'curious'], [wt('s4', 24), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s4', 12) - .3, 'point'], [wt('s4', 16), 'rest'], [wt('s4', 21) - .2, 'present'], [wt('s4', 24) + .5, 'rest']]), armR: 'rest' }, t);
  person('mentor', { x: -400, y: GY + 30, s: .82, turn: .35, gaze: [.6, -.6], expr: states(t, [[0, 'neutral'], [wt('s4', 9), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s4', 8) - .3, 'present'], [wt('s4', 12), 'rest']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 120, 8000, 2400, C.soilD, .35); blob(-470, 120, 120, 50, C.stone, 480, .8); blob(480, 130, 110, 46, C.stone, 481, .8);
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 408', C.white, C.teal, -.02, 96], ['Multilingual', C.ink, C.yellow, .02, 72], ['Education', C.white, C.red, -.015, 72]];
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
const SCN = { terrace: terraceScene, shed: shedScene, nursery: nurseryScene, roots: rootsScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'hinge') P.hinge(M, A, B, u);
    else if (tr.kind === 'strips') P.strips(M, A, B, u, 7, 5);
    else if (tr.kind === 'blinds') P.blinds(M, A, B, u, 8, false);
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
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.teal; M.fillText('COURSES · SLS 408', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Multilingual', y0 + 130, C.ink, C.yellow, -.03, 66], ['Education', y0 + 245, C.white, C.red, .02, 66]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: “Gives special', 'emphasis to English as a second or foreign', 'language (ESL/EFL).”', '', 'To see when SLS 408 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 408 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: VO.s1 - .5, type: 'title' });
EV.push({ t: wt('s1', 2) - .3, type: 'wipe', d: 1.0, pan: 0 }, { t: wt('s1', 4) - .1, type: 'snip', pan: 0 });
for (let i = 0; i < 6; i++) EV.push({ t: wt('s1', 10) - .2 + i * .18, type: 'dot', i, n: 6, pan: -.5 + i * .2 });
EV.push({ t: wt('s1', 15) - .3, type: 'grow', d: .8, pan: -.1 }, { t: wt('s1', 16) + .1, type: 'ding', pan: .2 });
EV.push({ t: TR[0].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('s2', 3) - .3, type: 'lift', d: .5, pan: 0 }, { t: wt('s2', 8) - .25, type: 'pop', pan: -.3 }, { t: wt('s2', 10) - .25, type: 'pop', pan: .3 });
EV.push({ t: TR[1].t0, type: 'tear', d: .6, pan: 0 });
EV.push({ t: wt('s3', 9) - .3, type: 'land', pan: 0 }, { t: wt('s3', 14) - .2, type: 'grow', d: 1.6, pan: -.4 }, { t: wt('s3', 21) - .2, type: 'grow', d: 1.4, pan: .4 }, { t: wt('s3', 26) - .2, type: 'pop', pan: .4 }, { t: wt('s3', 26) + .2, type: 'ding', pan: .4 });
EV.push({ t: TR[2].t0, type: 'wipe', d: .9, pan: 0 });
EV.push({ t: wt('s4', 9) - .2, type: 'pop', pan: -.3 }, { t: wt('s4', 11) - .2, type: 'pop', pan: -.2 }, { t: wt('s4', 12) - .2, type: 'stream', d: 1.8, pan: 0 }, { t: wt('s4', 15), type: 'ding', pan: .3 }, { t: wt('s4', 21) - .3, type: 'hum', d: 1.4, pan: 0 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
