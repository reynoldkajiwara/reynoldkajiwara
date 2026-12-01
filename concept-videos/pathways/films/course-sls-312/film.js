// SLS 312, Techniques in Second Language Teaching: Reading and Writing (vertical course film, 1080 x 1920, 30 fps), cut-paper look
// (kit/paper.js).
// World: a village post office through one day, from the counter at opening time to the writing room in the late afternoon. At
// the counter letters are opened and cards written (reading and writing), tools and stacks appear for methods and materials, and a
// tangle of string is worked loose (the issues); in the sorting room a wall of pigeonholes is surveyed by lamplight and an
// oversized parcel is re-wrapped to fit its slot (adapting materials); in the reading room one short letter is studied closely under
// a magnifier while across the room a sack of easy postcards is read for pleasure, a pile growing; and in the writing room a copy
// is stamped from a model, a draft passes back and forth with notes, and a board shows how three kinds of letter are shaped.
// Care taken: no English word or digit appears on screen except the titles; letters carry plain lines and abstract marks. No named
// scholar, study or number. No logos, emblems or postal branding of any real service; no real people.
// Scene changes, in this order: a deal of cards, an iris cut open from the letter opener's point, a crumpled draft.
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
  { a: 'counter', b: 'sorting', kind: 'deal', t0: VO.s2 - .5, d: .8 },
  { a: 'sorting', b: 'reading', kind: 'opener', t0: VO.s3 - .5, d: .8 },
  { a: 'reading', b: 'writing', kind: 'crumple', t0: VO.s4 - .5, d: .8 },
];
const SCENE_AT = t => { let s = 'counter'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const scr = (cam, x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + FY];
const CAPY = 400;

const C = { wall: '#F2E3C8', wallD: '#E0CBA6', floor: '#B98A5A', floorD: '#8E6440', wood: '#A8703F', woodD: '#74482A', woodL: '#C98F58', white: '#FFFDF8', paper: '#FFFBF1',
  cream: '#F7F1E6', ink: '#25283A', red: '#C8473A', redD: '#953127', teal: '#2C8B83', tealD: '#1D6660', mustard: '#E2B23B', blue: '#3D6FB0', blueL: '#AFC8E6', plum: '#7A4E86',
  sage: '#9DBB8E', string: '#C9A46A', sun: '#F8D77A', sky: '#CFE4EE', dusk: '#F0B98A', lamp: '#FFE7A8', green: '#4E9A6B' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[3, 3, 3, 2, 4, 3, 3, 3], { 5: ACC.T, 8: ACC.B, 10: ACC.R, 17: ACC.P }],
  s2: [[2, 2, 3, 2, 2], { 1: ACC.T, 9: ACC.R }],
  s3: [[2, 3, 2, 2, 3, 3, 3, 3, 2, 2, 2, 2], { 5: ACC.B, 11: ACC.B, 13: ACC.T, 21: ACC.T, 24: ACC.R, 28: ACC.P }],
  s4: [[1, 2, 3, 3, 3, 2, 2, 3, 3, 3, 2], { 6: ACC.B, 7: ACC.B, 10: ACC.T, 13: ACC.T, 15: ACC.T, 21: ACC.P, 24: ACC.R }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));

function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
// a letter or card: a paper rectangle with lines of abstract marks; n lines shown, u of the last line written
function letter(x, y, w, h, s, k, n = 4, col = C.paper, rot = 0, ink = 'rgba(37,40,58,.5)') { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); cut(-w / 2, -h / 2, w, h, 6, col, k, .6); g().fillStyle = ink; const lh = (h - 36) / Math.max(4, Math.ceil(n)); for (let i = 0; i < n; i++) { const f = clamp(n - i); g().fillRect(-w / 2 + 18, -h / 2 + 22 + i * lh, (w - 36) * (i % 3 === 2 ? .55 : .85) * f, Math.max(4, h * .035)); } g().restore(); }
function envelope(x, y, w, h, s, k, col = C.paper, rot = 0, seal = null) { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); cut(-w / 2, -h / 2, w, h, 6, col, k, .6); g().strokeStyle = 'rgba(37,40,58,.25)'; g().lineWidth = 4; g().beginPath(); g().moveTo(-w / 2 + 6, -h / 2 + 6); g().lineTo(0, h * .08); g().lineTo(w / 2 - 6, -h / 2 + 6); g().stroke(); if (seal) blob(0, h * .08, h * .14, h * .14, seal, k + 1, .3, 0); g().restore(); }
function parcel(x, y, w, h, col, k, s = 1) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); cut(-w / 2, -h, w, h, 6, col, k, .7); g().fillStyle = C.string; g().fillRect(-5, -h, 10, h); g().fillRect(-w / 2, -h / 2 - 5, w, 10); g().restore(); }
function windowFrame(x, y, w, h, k, sky = C.sky) { cut(x - w / 2 - 16, y - h / 2 - 16, w + 32, h + 32, 8, C.woodD, k, .6); cut(x - w / 2, y - h / 2, w, h, 4, sky, k + 1, .2); g().fillStyle = C.woodD; g().fillRect(x - 6, y - h / 2, 12, h); g().fillRect(x - w / 2, y - 6, w, 12); }
function pigeonholes(x, y, cols, rows, cw, ch, k) { cut(x - 20, y - 20, cols * cw + 40, rows * ch + 40, 10, C.wood, k, .8); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cut(x + c * cw + 8, y + r * ch + 8, cw - 16, ch - 16, 4, C.woodD, 0, 0, 0, 0); }
function floor(cam) { band(-4000, -140, 8000, 2400, C.floor, .4); g().fillStyle = 'rgba(70,40,18,.12)'; for (let i = -20; i < 20; i++) g().fillRect(i * 180, -140, 6, 2400); }
function wallpaper(col, colD, k) { band(-4000, -3200, 8000, 3060, col, .4); g().fillStyle = colD; for (let i = -20; i < 20; i++) for (let j = 0; j < 12; j++) if ((i + j) % 2 === 0) g().fillRect(i * 160 + 70, -2900 + j * 230, 14, 14); }

// ───────── 0. the counter at opening time: letters read and cards written; tools and stacks; a tangle of string worked loose
const counterCam = glide('counter', [-30, -190, .98], [30, -170, 1.04]);
function counterScene(t) {
  const cam = counterCam(t);
  P.ground(cam, C.wall, .4); layer(g(), cam, W, FY, 1);
  wallpaper(C.wall, C.wallD, 1);
  windowFrame(-360, -1020, 300, 260, 10, C.sky); blob(-300, -1080, 40, 40, C.sun, 12, .2, 0);
  pigeonholes(110, -1160, 4, 3, 100, 90, 20);
  for (let i = 0; i < 12; i++) { const c = i % 4, r = Math.floor(i / 4); if (h1(i * 3) < .7) letter(110 + c * 100 + 50, -1160 + r * 90 + 52, 60, 40, 1, 30 + i, 0, [C.paper, C.blueL, C.cream, '#F4D6C6'][i % 4], (h1(i) - .5) * .2); }
  // the counter behind the cast
  cut(-640, -440, 1280, 60, 10, C.woodL, 40, .9); cut(-620, -390, 1240, 260, 6, C.wood, 41, .6); for (let i = 0; i < 6; i++) cut(-600 + i * 205, -370, 180, 220, 8, C.woodD, 0, 0, 0, 0);
  floor(cam);
  // methods: a pen, a magnifier and a letter opener appear on the counter; materials: stacks of letters, cards and booklets
  const me = SPR.card(t, wt('s1', 3) - .2), ma = SPR.card(t, wt('s1', 5) - .2);
  if (me > 0) { const o = Math.min(1, me); g().save(); g().translate(-470, -470); g().scale(o, o); P.pencil(0, 0, -.3, 1); g().restore();
    g().save(); g().translate(-330, -500); g().scale(o, o); g().strokeStyle = C.woodD; g().lineWidth = 12; g().beginPath(); g().arc(0, 0, 34, 0, 6.3); g().stroke(); g().fillStyle = 'rgba(175,200,230,.5)'; g().beginPath(); g().arc(0, 0, 30, 0, 6.3); g().fill(); g().lineCap = 'round'; g().beginPath(); g().moveTo(24, 24); g().lineTo(60, 60); g().stroke(); g().restore(); }
  if (ma > 0) { const o = Math.min(1, ma); for (let i = 0; i < 5; i++) envelope(300 + (i % 2) * 6, -460 - i * 24 * o, 150, 80, o, 50 + i, [C.paper, C.blueL, C.cream][i % 3]); P.books(450, -440, .55 * o, 60, [C.teal, C.red, C.mustard]); }
  // issues: a tangle of string over a parcel, worked loose on "teaching them"
  const is = SPR.card(t, wt('s1', 17) - .2), loose = eio(seg(t, wt('s1', 21) - .2, wt('s1', 23) + .4));
  if (is > 0) { const o = Math.min(1, is); g().save(); g().translate(60, -480); g().scale(o, o); parcel(0, 40, 150, 100, C.sage, 70); g().strokeStyle = C.redD; g().lineWidth = 6; g().lineCap = 'round'; g().beginPath();
    for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * 18, r = lerp(46, 10, u) * (1 - loose); const x = Math.cos(a) * r + lerp(-90, 90, u) * loose, y = -40 + Math.sin(a * 1.3) * r * .7 + Math.sin(u * 6 + t * 3) * 6 * loose; i ? g().lineTo(x, y) : g().moveTo(x, y); } g().stroke(); g().restore(); check(60, -620, Math.min(1, SPR.card(t, wt('s1', 23))) * 1.3 * o); }
  // reading: the student opens a letter; writing: the mentor writes a card, its lines appearing
  const rd = SPR.card(t, wt('s1', 8) - .25), wr = seg(t, wt('s1', 10) - .2, wt('s1', 14) + .4);
  letter(-250, -700, 200, 150, Math.min(1, rd) * 1.05, 80, Math.min(4, 4 * Math.max(0, rd)), C.paper, -.05);
  person('student', { x: -250, y: 30, s: .86, turn: .3, gaze: t < wt('s1', 8) ? [.3, -.4] : t < wt('s1', 17) ? [0, -.9] : [.8, -.6], expr: states(t, [[0, 'curious'], [wt('s1', 8), 'pleased'], [wt('s1', 17), 'unsure'], [wt('s1', 23), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s1', 8) - .3, 'raise'], [wt('s1', 15), 'rest']]), armR: 'rest' }, t);
  const wrS = SPR.card(t, wt('s1', 10) - .4);
  letter(300, -720, 180, 130, Math.min(1, wrS) * 1.05, 90, 4 * eio(wr), '#F4D6C6', .06);
  if (wrS > 0 && wr < 1) { const n = 4 * eio(wr), li = Math.min(3, Math.floor(n)), f = n - li; P.pencil(300 - 72 + 150 * f, -760 + li * 26, -.6, .6 * Math.min(1, wrS)); }
  person('mentor', { x: 330, y: 30, s: .86, turn: -.3, gaze: t < wt('s1', 17) ? [-.1, -.9] : [-.6, -.5], expr: states(t, [[0, 'neutral'], [wt('s1', 10), 'curious'], [wt('s1', 21), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s1', 10) - .3, 'raise'], [wt('s1', 15), 'rest'], [wt('s1', 21) - .2, 'present'], [VEND('s1'), 'rest']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 190, 8000, 2400, C.floorD, .35); P.plant(-470, 150, .9, 95, C.teal); P.mug(400, 140, .8, C.red, 96);
  return cam;
}

// ───────── 1. the sorting room: a wall of pigeonholes surveyed by lamplight; an oversized parcel re-wrapped to fit its slot
const sortCam = glide('sorting', [-50, -200, .98], [50, -180, 1.03]);
const HOLE = [];
for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) HOLE.push([c, r, Math.floor(h1(r * 6 + c + 3) * 4)]);
function sortingScene(t) {
  const cam = sortCam(t);
  P.ground(cam, C.wallD, .4); layer(g(), cam, W, FY, 1);
  wallpaper('#E9D5B4', '#D6BE98', 2);
  const X0 = -450, Y0 = -1170, CW = 150, CH = 115;
  pigeonholes(X0, Y0, 6, 4, CW, CH, 200);
  HOLE.forEach(([c, r, kind], i) => { const x = X0 + c * CW + CW / 2, y = Y0 + r * CH + CH / 2 + 8; if (c === 4 && r === 3) return;
    if (kind === 0) { for (let j = 0; j < 3; j++) envelope(x - 6 + j * 6, y + 10 - j * 10, 90, 50, 1, 210 + i * 3 + j, [C.paper, C.blueL, C.cream][j]); }
    else if (kind === 1) letter(x, y, 70, 86, 1, 210 + i, 4, C.paper, (h1(i) - .5) * .3);
    else if (kind === 2) P.books(x, y + 40, .4, 230 + i, [C.teal, C.mustard, C.plum]);
    else parcel(x, y + 44, 90, 70, [C.sage, C.mustard, C.blueL][i % 3], 260 + i); });
  // survey: a lamp beam sweeps along the shelves
  const sv = seg(t, wt('s2', 1) - .3, wt('s2', 6) + .5);
  if (sv > 0 && sv < 1) { const bx = lerp(X0 - 60, X0 + 6 * CW + 60, eio(sv)); g().save(); const gr = g().createRadialGradient(bx, Y0 + 260, 10, bx, Y0 + 260, 260); gr.addColorStop(0, 'rgba(255,231,168,.55)'); gr.addColorStop(1, 'rgba(255,231,168,0)'); g().fillStyle = gr; g().fillRect(bx - 270, Y0 - 20, 540, 600); g().restore(); }
  // adapting: a parcel too big for its slot is re-wrapped smaller and slides in
  const ad = eio(seg(t, wt('s2', 9) - .35, wt('s2', 10) + .5)), slot = [X0 + 4 * CW + CW / 2, Y0 + 3 * CH + CH / 2 + 8];
  { const w = lerp(260, 90, ad), h = lerp(190, 70, ad), x = lerp(slot[0] + 60, slot[0], eio(seg(ad, .6, 1))), y = lerp(-600, slot[1] + 44, eio(seg(ad, .55, 1)));
    parcel(x, y, w, h, C.red, 280); if (ad > 0 && ad < .6) { g().save(); g().strokeStyle = C.ink; g().lineWidth = 6; g().setLineDash([12, 10]); g().strokeRect(x - w / 2 - 12, y - h - 12, w + 24, h + 24); g().restore(); } }
  check(slot[0] + 90, slot[1] - 40, Math.min(1, SPR.card(t, wt('s2', 10) + .3)) * 1.2);
  cut(-640, -300, 1280, 50, 10, C.woodL, 290, .9); cut(-620, -260, 1240, 120, 6, C.wood, 291, .6);
  floor(cam);
  person('colleague', { x: -330, y: 30, s: .86, turn: .35, gaze: [lerp(-.6, .8, eio(sv)), -.8], expr: states(t, [[0, 'curious'], [wt('s2', 9), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s2', 1) - .2, 'point'], [wt('s2', 7), 'rest']]) }, t);
  person('student', { x: 340, y: 30, s: .86, turn: -.35, gaze: t < wt('s2', 8) ? [-.5, -.8] : [.2, -.9], expr: states(t, [[0, 'neutral'], [wt('s2', 8), 'curious'], [wt('s2', 10) + .3, 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s2', 8) - .2, 'raise'], [wt('s2', 10) + .4, 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 190, 8000, 2400, C.floorD, .35); for (let i = 0; i < 3; i++) parcel(-470 + i * 90, 170, 120 - i * 20, 110 - i * 15, [C.mustard, C.sage, C.blueL][i], 295 + i); P.books(440, 160, .8, 298, [C.red, C.teal, C.mustard, C.plum]);
  return cam;
}

// ───────── 2. the reading room: one short letter studied closely under a magnifier; a sack of easy postcards read for pleasure
const readCam = glide('reading', [-30, -200, .98], [30, -180, 1.03]);
function readingScene(t) {
  const cam = readCam(t);
  P.ground(cam, '#E6D9EE', .4); layer(g(), cam, W, FY, 1);
  wallpaper('#E9DDF0', '#D3C2DF', 3);
  windowFrame(0, -1060, 260, 300, 300, '#F6E2B8');
  // left: the desk with a lamp, one short letter, a magnifier
  cut(-560, -470, 500, 40, 8, C.woodL, 310, .9); cut(-530, -430, 30, 290, 6, C.woodD, 311, .5); cut(-130, -430, 30, 290, 6, C.woodD, 312, .5);
  cut(-440, -760, 14, 290, 4, C.ink, 313, .4); { const p = new Path2D(); p.moveTo(-500, -760); p.lineTo(-360, -760); p.lineTo(-400, -840); p.lineTo(-460, -840); p.closePath(); P.cutPath(p, C.teal, .5, .2); }
  const lampOn = clamp(SPR.card(t, wt('s3', 5) - .3)); if (lampOn > 0) { g().save(); g().globalAlpha = .5 * lampOn; g().fillStyle = C.lamp; g().beginPath(); g().moveTo(-490, -760); g().lineTo(-370, -760); g().lineTo(-120, -470); g().lineTo(-540, -470); g().closePath(); g().fill(); g().restore(); }
  const it = SPR.card(t, wt('s3', 7) - .2); letter(-250, -650, 190, 150, Math.min(1, Math.max(0, it)) * 1.1, 320, 3, C.paper, -.04);
  // challenging, closely: words underlined one by one, and the magnifier moves along the lines
  const cl = seg(t, wt('s3', 9) - .2, wt('s3', 11) + .5);
  if (it > 0) { g().save(); g().translate(-250, -650); g().rotate(-.04); g().scale(1.1, 1.1); g().strokeStyle = ACC.B; g().lineWidth = 4; for (let i = 0; i < 3; i++) { const f = clamp(cl * 3 - i); if (f > 0) { g().beginPath(); g().moveTo(-77, -41 + i * 38 + 12); g().lineTo(-77 + 110 * f, -41 + i * 38 + 12); g().stroke(); } } g().restore();
    const mx = -320 + 150 * ((cl * 3) % 1), my = -690 + 42 * Math.min(2, Math.floor(cl * 3)); if (cl > 0 && cl < 1) { g().save(); g().strokeStyle = C.woodD; g().lineWidth = 10; g().beginPath(); g().arc(mx, my, 40, 0, 6.3); g().stroke(); g().fillStyle = 'rgba(175,200,230,.4)'; g().beginPath(); g().arc(mx, my, 36, 0, 6.3); g().fill(); g().restore(); } }
  // right: an armchair corner, a sack of easy postcards, and a pile of read ones growing
  cut(130, -560, 400, 300, 60, C.plum, 330, .9); cut(110, -360, 440, 120, 30, '#8E5C9A', 331, .8);
  const ex = seg(t, wt('s3', 13) - .3, wt('s3', 25)), sack = SPR.card(t, wt('s3', 13) - .3);
  if (sack > 0) { const o = Math.min(1, sack); g().save(); g().translate(470, -150); g().scale(o, o); blob(0, -90, 110, 100, C.string, 340, .8); cut(-70, -200, 140, 40, 16, '#B89154', 341, .5); for (let i = 0; i < 5; i++) letter(-50 + i * 26, -210 - (i % 2) * 18, 60, 44, 1, 342 + i, 2, [C.blueL, '#F4D6C6', C.cream, '#D9EBC8', C.paper][i], (i - 2) * .2); g().restore(); }
  const nRead = Math.floor(ex * 9); for (let i = 0; i < nRead; i++) letter(170 + (i % 3) * 8, -240 - i * 14, 110, 70, 1, 350 + i, 3, [C.blueL, '#F4D6C6', C.cream, '#D9EBC8'][i % 4], (h1(i) - .5) * .3);
  // the postcard in her hands changes as she reads, quickly
  const pc = Math.floor(ex * 9) % 4;
  // pleasure: small hearts float up
  const pl = seg(t, wt('s3', 24) - .2, wt('s3', 24) + 1.8);
  if (pl > 0 && pl < 1) for (let k = 0; k < 3; k++) { const u = clamp(pl * 1.4 - k * .2); if (u <= 0 || u >= 1) continue; g().save(); g().globalAlpha = 1 - u; g().translate(300 + k * 60, -780 - u * 160); g().scale(.9, .9); g().fillStyle = ACC.R; g().beginPath(); g().moveTo(0, 10); g().bezierCurveTo(-26, -10, -14, -30, 0, -16); g().bezierCurveTo(14, -30, 26, -10, 0, 10); g().fill(); g().restore(); }
  // both: a check over each corner
  check(-250, -900, Math.min(1, SPR.card(t, wt('s3', 27) - .1)) * 1.5); check(330, -900, Math.min(1, SPR.card(t, wt('s3', 28) - .1)) * 1.5);
  floor(cam);
  person('colleague', { x: -20, y: 30, s: .86, turn: -.3, gaze: t < wt('s3', 13) ? [-.7, -.6] : t < wt('s3', 26) ? [.8, -.5] : [.4, -.6], expr: states(t, [[0, 'neutral'], [wt('s3', 9), 'curious'], [wt('s3', 26), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s3', 9) - .3, 'point'], [wt('s3', 12), 'rest']]), armR: 'rest' }, t);
  person('student', { x: 320, y: 30, s: .86, turn: -.25, sit: 0, gaze: t < wt('s3', 13) ? [-.7, -.5] : [-.2, -.8], expr: states(t, [[0, 'curious'], [wt('s3', 16), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s3', 17) - .3, 'hold'], [wt('s3', 26), 'rest']]), armR: 'rest',
    prop: t >= wt('s3', 17) - .3 && t < wt('s3', 26) ? { type: 'card', hand: 'L', color: [C.blueL, '#F4D6C6', C.cream, '#D9EBC8'][pc] } : undefined }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 190, 8000, 2400, '#7E5A3C', .35); P.mug(-440, 140, .8, C.mustard, 360); P.plant(470, 150, .85, 361, C.red);
  return cam;
}

// ───────── 3. the writing room in the late afternoon: copied from a model; drafts passed back and forth; a board of shaped letters
const writeCam = glide('writing', [-520, -190, 1.0], [470, -180, 1.0], .5);
const PX = -560, QX = -40, GXX = 470;
function writingScene(t) {
  const cam = writeCam(t);
  P.ground(cam, '#F3D7BE', .4); layer(g(), cam, W, FY, .5); band(-4000, -3200, 8000, 3200, '#F3D7BE', .3);
  layer(g(), cam, W, FY, 1);
  wallpaper('#F3D7BE', '#E4BF9E', 4);
  windowFrame(-300, -1100, 220, 240, 400, C.dusk); windowFrame(20, -1100, 220, 240, 402, C.dusk);
  // product: a model letter on an easel; on "imitating" a copy is stamped beside it, the same marks line for line
  cut(PX - 10, -860, 20, 720, 4, C.woodD, 410, .5); cut(PX - 130, -900, 260, 20, 4, C.woodD, 411, .4);
  letter(PX, -760, 220, 240, 1, 412, 5, C.paper, 0, 'rgba(47,85,160,.7)'); blob(PX + 92, -870, 18, 18, C.mustard, 413, .2, 0);
  const im = SPR.card(t, wt('s4', 6) - .25); letter(PX + 10, -440, 200, 220, Math.min(1, Math.max(0, im)), 414, 5 * clamp(seg(t, wt('s4', 6) - .1, wt('s4', 8) + .2)), C.paper, .03, 'rgba(47,85,160,.7)');
  // process: drafts pass between the student and the colleague, each with notes, and the newest stack grows cleaner
  cut(QX - 240, -470, 480, 40, 8, C.woodL, 420, .9); cut(QX - 220, -430, 26, 290, 6, C.woodD, 421, .5); cut(QX + 194, -430, 26, 290, 6, C.woodD, 422, .5);
  const dr = seg(t, wt('s4', 12) - .3, wt('s4', 15) + .4);
  for (let i = 0; i < 3; i++) { const s = SPR.card(t, wt('s4', 12) - .3 + i * .5); if (s <= 0) continue; const x = QX - 120 + i * 120, y = -560 - i * 6; letter(x, y, 120, 150, Math.min(1, s), 430 + i, 4, C.paper, (i - 1) * .08);
    if (i < 2) { g().save(); g().strokeStyle = ACC.R; g().lineWidth = 5; g().beginPath(); g().moveTo(x - 40, y - 30 + i * 30); g().lineTo(x + 40, y - 30 + i * 30); g().stroke(); g().restore(); cut(x + 22, y - 82, 50, 44, 4, C.mustard, 440 + i, .4, .1); } }
  check(QX + 120, -700, Math.min(1, SPR.card(t, wt('s4', 15) + .2)) * 1.3);
  // genre: a board with three kinds of letter; each one's parts are bracketed (how it is shaped); a line runs to what it is for (why)
  cut(GXX - 260, -1000, 520, 420, 14, C.woodD, 450, .8); cut(GXX - 240, -980, 480, 380, 8, '#E7D2AE', 451, .3);
  const gs = seg(t, wt('s4', 19) - .3, wt('s4', 24) + .4), why = SPR.card(t, wt('s4', 26) - .2);
  const KINDS = [[GXX - 150, -800, 120, 160, C.paper, 3], [GXX, -800, 110, 80, C.blueL, 2], [GXX + 150, -800, 120, 140, '#F4D6C6', 4]];
  KINDS.forEach(([x, y, w, h, col, parts], i) => { letter(x, y, w, h, 1, 460 + i, parts, col, (i - 1) * .04); P.pin(x, y - h / 2 + 4, [C.red, C.teal, C.mustard][i]);
    const b = clamp(gs * 3 - i); if (b > 0) { g().save(); g().strokeStyle = [ACC.B, ACC.T, ACC.P][i]; g().lineWidth = 5; g().lineCap = 'round'; for (let p = 0; p < parts; p++) { const y0 = y - h / 2 + 14 + p * (h - 28) / parts, y1 = y0 + (h - 28) / parts - 6; const f = clamp(b * parts - p); if (f <= 0) continue; g().globalAlpha = f; g().beginPath(); g().moveTo(x - w / 2 - 4, y0); g().lineTo(x - w / 2 - 14, y0); g().lineTo(x - w / 2 - 14, y1); g().lineTo(x - w / 2 - 4, y1); g().stroke(); } g().restore(); }
    if (why > 0) { const o = Math.min(1, why); g().save(); g().globalAlpha = clamp(why * 2); g().strokeStyle = 'rgba(37,40,58,.5)'; g().lineWidth = 4; g().setLineDash([8, 8]); g().beginPath(); g().moveTo(x, y + h / 2); g().lineTo(x, -650); g().stroke(); g().restore();
      g().save(); g().translate(x, -640); g().scale(o, o); blob(0, 0, 26, 26, C.cream, 470 + i, .4); g().fillStyle = [ACC.B, ACC.T, ACC.P][i];
      if (i === 0) { g().fillRect(-12, -10, 24, 20); } else if (i === 1) { g().beginPath(); g().moveTo(0, -12); g().bezierCurveTo(-18, -24, -20, 4, 0, 12); g().bezierCurveTo(20, 4, 18, -24, 0, -12); g().fill(); } else { g().beginPath(); g().moveTo(-14, 10); g().lineTo(0, -14); g().lineTo(14, 10); g().closePath(); g().fill(); }
      g().restore(); } });
  floor(cam);
  person('mentor', { x: PX - 210, y: 30, s: .86, turn: -.2, gaze: t < wt('s4', 9) ? [-.6, -.7] : [.7, -.4], expr: states(t, [[0, 'neutral'], [wt('s4', 6), 'curious'], [wt('s4', 9), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s4', 6) - .3, 'point'], [wt('s4', 9), 'rest']]), armR: 'rest' }, t);
  person('colleague', { x: QX - 250, y: 30, s: .86, turn: .3, gaze: [.7, -.6], expr: states(t, [[0, 'neutral'], [wt('s4', 10), 'curious'], [wt('s4', 15), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s4', 10) - .2, 'present'], [wt('s4', 16), 'rest']]) }, t);
  // the student walks along the room with the camera, stopping by the drafts and then the board
  const sx = clamp(lerp(QX + 230, GXX + 190, seg(t, wt('s4', 16), wt('s4', 19))), -1e9, 1e9), walking = t > wt('s4', 16) && t < wt('s4', 19);
  person('student', { x: sx, y: 30, s: .86, turn: walking ? .5 : -.3, walk: { ph: t * 9, amt: walking ? 1 : 0 }, gaze: t < wt('s4', 19) ? [-.7, -.6] : [-.5, -.8], expr: states(t, [[0, 'curious'], [wt('s4', 13), 'unsure'], [wt('s4', 15) + .2, 'pleased'], [wt('s4', 19), 'curious'], [wt('s4', 26), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s4', 20), 'point'], [wt('s4', 26) + .3, 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 190, 8000, 2400, C.floorD, .35); P.chairBacks(-900, 260, 2, 300, .8, C.teal, C.tealD, 480); P.plant(-60, 150, .85, 485, C.mustard); P.books(560, 160, .8, 486, [C.teal, C.red, C.mustard, C.plum]); P.mug(980, 140, .8, C.red, 487);
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 312', C.white, C.blue, -.02, 92], ['Techniques in Second', C.ink, C.mustard, .02, 60], ['Language Teaching:', C.ink, C.mustard, -.015, 60], ['Reading and Writing', C.white, C.red, .015, 66]];
function openTitle(t) {
  const out = eo(seg(t, VO.s1 - .5, VO.s1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  TITLE.forEach(([txt, ink, bg, rot, sz], i) => { const y = [420, 560, 670, 800][i];
    const s = SPR.card(t, .12 + i * .14); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540, y + dy); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { counter: counterScene, sorting: sortingScene, reading: readingScene, writing: writingScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'deal') P.deal(M, A, B, u, 1);
    else if (tr.kind === 'opener') { const c = sortCam(tr.t0), [x, y] = scr(c, -450 + 4 * 150 + 75, -1170 + 3 * 115 + 65); P.scissorIris(M, A, B, u, x, y, 20); }
    else if (tr.kind === 'crumple') P.crumple(M, A, B, u, 1);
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
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.blue; M.fillText('COURSES · SLS 312', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Techniques in Second Language', y0 + 120, C.white, C.blue, -.025, 52], ['Teaching:', y0 + 215, C.white, C.blue, .02, 52], ['Reading and Writing', y0 + 315, C.white, C.red, -.015, 60]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: “Covers methods', 'and materials for teaching reading and writing', 'in a second language, and the issues that come', 'up in teaching them.”', '', 'To see when SLS 312 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 440 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 312 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 4; i++) EV.push({ t: .12 + i * .14, type: 'pop', pan: -.3 + i * .2 });
EV.push({ t: VO.s1 - .5, type: 'title' });
EV.push({ t: wt('s1', 3) - .2, type: 'land', pan: -.4 }, { t: wt('s1', 5) - .2, type: 'paper', pan: .4 }, { t: wt('s1', 8) - .25, type: 'flap', pan: -.3 }, { t: wt('s1', 10) - .2, type: 'pencil', d: 1.2, pan: .3 }, { t: wt('s1', 17) - .2, type: 'pop', pan: 0 }, { t: wt('s1', 21) - .2, type: 'tear', d: .5, pan: 0 }, { t: wt('s1', 23), type: 'ding', pan: 0 });
EV.push({ t: TR[0].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('s2', 1) - .3, type: 'grow', d: .9, pan: -.2 }, { t: wt('s2', 9) - .35, type: 'paper', pan: .2 }, { t: wt('s2', 10) + .3, type: 'stamp', pan: .3 });
EV.push({ t: TR[1].t0, type: 'tear', d: .6, pan: 0 });
EV.push({ t: wt('s3', 5) - .3, type: 'pop', pan: -.4 }, { t: wt('s3', 9) - .2, type: 'pencil', d: 1.0, pan: -.4 }, { t: wt('s3', 13) - .3, type: 'land', pan: .4 });
for (let i = 1; i < 9; i++) EV.push({ t: wt('s3', 13) - .3 + (wt('s3', 25) - wt('s3', 13) + .3) * i / 9, type: 'dot', i: i - 1, n: 8, pan: .3 });
EV.push({ t: wt('s3', 24) - .2, type: 'bubble', pan: .3 }, { t: wt('s3', 27) - .1, type: 'ding', pan: -.3 }, { t: wt('s3', 28) - .1, type: 'ding', pan: .3 });
EV.push({ t: TR[2].t0, type: 'toss', pan: 0 });
EV.push({ t: wt('s4', 6) - .25, type: 'stamp', pan: -.3 }, { t: wt('s4', 12) - .3, type: 'paper', pan: 0 }, { t: wt('s4', 12) + .2, type: 'paper', pan: .1 }, { t: wt('s4', 15) + .2, type: 'ding', pan: .1 }, { t: wt('s4', 19) - .3, type: 'pencil', d: 1.4, pan: .3 }, { t: wt('s4', 26) - .2, type: 'pop', pan: .3 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
