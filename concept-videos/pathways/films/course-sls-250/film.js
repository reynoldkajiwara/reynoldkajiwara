// SLS 250, Topics in Learning and Using Second Languages (vertical course film, 1080 x 1920, 30 fps), cut-paper look
// (kit/paper.js).
// World: a bakery through one morning, from the front room at dawn to a family kitchen in the late morning. In the front room
// an apprentice learns to shape dough, a loaf is handed across the counter with a word, and a jar of starter is fed (learning,
// using, maintaining); by the door a menu board takes a new heading card and a new set of cards for each offering, and the
// heading is lit; at the long table four apprentices shape their own loaves while a sorter for good and bad is lifted away; in
// the oven each loaf rises at its own pace beside dials for memory, motivation, nerves and chances to use it; at the bench an
// apprentice tries a whisk, checks, and switches; and at home a jar of starter passes from grandmother to parent to child while
// the street outside fills with big signs in another kind of mark.
// Care taken: the entry says each offering's theme is named in that offering's title, so no theme or topic is named or implied:
// the heading and topic cards carry abstract marks only. Speech and writing are abstract marks (waves, dots, blocks); no
// language, culture or family is singled out, and the family is drawn with warmth, not blame. No logos, brands or real people.
// Scene changes, in this order: a cloud of flour, a push through the oven window, falling strips, a turning box, a scissor-cut
// iris from the starter jar. The title is shown in silence first; the end title is an opaque panel legible from its first frame.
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

const GAP = { b1: 1.3, b2: .2, b3: .2, b4: .2, b5: .2 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 'b5';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'shop', b: 'menu', kind: 'flour', t0: VO.b2 - .55, d: .9 },
  { a: 'menu', b: 'table', kind: 'zoom', t0: VO.b3 - .5, d: .8 },
  { a: 'table', b: 'oven', kind: 'strips', t0: wt('b3', 15) - .45, d: .75 },
  { a: 'oven', b: 'bench', kind: 'cube', t0: VO.b4 - .5, d: .8 },
  { a: 'bench', b: 'home', kind: 'iris', t0: VO.b5 - .5, d: .8 },
];
const SCENE_AT = t => { let s = 'shop'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const scr = (cam, x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + FY];
const CAPY = 400;

const C = { flour: '#F4EAD5', wall: '#EAD7B7', wallD: '#D6BE96', tile: '#DCE5E4', tileD: '#BFCFCD', dawn: '#BFD3E3', dawnL: '#F4D9C2', oven: '#B8553A', ovenD: '#86392A',
  fire: '#F5A43C', crust: '#C98A4A', crustD: '#9C6230', dough: '#F2DDB4', cream: '#F6EEDD', white: '#FFFBF1', ink: '#2B2238', wood: '#A87148', woodD: '#6E4428',
  sage: '#8FAE8B', sageD: '#6A8C66', blue: '#4E6FA8', blueD: '#34507F', rose: '#D9776A', plum: '#7E4E8C', sun: '#F2B53A', teal: '#2C8B83', tealD: '#1E6660', jar: '#CFE6E8',
  slate: '#3A4146', street: '#9FA9B8', streetD: '#7C879A' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  b1: [[2, 3, 4, 3], { 6: ACC.R, 7: ACC.T, 9: ACC.P }],
  b2: [[3, 3, 3, 3, 4, 4, 4], { 8: ACC.T, 11: ACC.R, 16: ACC.P, 20: ACC.B }],
  b3: [[4, 3, 4, 4, 4, 6, 3, 5, 5], { 10: ACC.T, 12: ACC.R, 22: ACC.P, 26: ACC.B, 27: ACC.R, 28: ACC.P, 32: ACC.T }],
  b4: [[3, 2, 5, 6], { 3: ACC.T, 5: ACC.B, 11: ACC.R }],
  b5: [[4, 4, 3, 4, 4, 4], { 1: ACC.T, 6: ACC.R, 9: ACC.T, 13: ACC.P, 18: ACC.B }],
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
  if (hat) { cut(-60, -470, 120, 40, 10, hat, 0, .4, 0, 0); blob(0, -480, 56, 30, hat, 0, .4, 0); }
  g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 10, -382, 6.5, 0, 6.3); g().arc(20 + look * 10, -382, 6.5, 0, 6.3); g().fill();
  g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 8, -358, 12, .3, Math.PI - .3); g().stroke();
  g().restore();
}
function apron(x, y, s) { g().save(); g().translate(x, y); g().scale(s, s); cut(-58, -250, 116, 190, 18, C.white, 0, .3, 0, .2); g().restore(); }
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round'; g().lineJoin = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
function bubble(x, y, s, kind, col = C.white, ink = 'rgba(43,34,56,.6)', k = 0, tail = -1, rows = 2) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s);
  const tp = new Path2D(); tp.moveTo(-20 * tail, 40); tp.lineTo(-70 * tail, 100); tp.lineTo(30 * tail, 46); tp.closePath(); P.cutPath(tp, col, .5, 0);
  blob(0, 0, 120, 70, col, k, .6, .2); marks(kind, -76, -18 - (rows - 2) * 14, 152, rows, ink, 30);
  g().restore();
}
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function cross(x, y, s, col = '#C0392B') { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().beginPath(); g().moveTo(-18, -18); g().lineTo(18, 18); g().moveTo(18, -18); g().lineTo(-18, 18); g().stroke(); g().restore(); }
function star(x, y, s, col = C.sun) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 22 : 54; i ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); P.cutPath(p, col, .6, 0); g().restore(); }
// a loaf of a given shape: 0 round, 1 long, 2 braid, 3 small rolls; rise 0..1 grows it, bake 0..1 browns it
function loaf(x, y, s, shape, rise = 1, bake = 1, k = 0) {
  if (s <= 0) return; const col = bake > .5 ? C.crust : C.dough, colD = bake > .5 ? C.crustD : '#E2C793', r = .55 + .45 * rise;
  g().save(); g().translate(x, y); g().scale(s, s * r);
  if (shape === 0) { blob(0, -50, 90, 60, col, k, .6, .2); g().strokeStyle = colD; g().lineWidth = 6; for (const dx of [-30, 0, 30]) { g().beginPath(); g().moveTo(dx - 14, -80); g().lineTo(dx + 14, -30); g().stroke(); } }
  else if (shape === 1) { blob(0, -36, 140, 40, col, k, .6, .2); g().strokeStyle = colD; g().lineWidth = 6; for (const dx of [-70, -20, 30, 80]) { g().beginPath(); g().moveTo(dx - 16, -50); g().lineTo(dx + 10, -24); g().stroke(); } }
  else if (shape === 2) { for (let i = 0; i < 4; i++) blob(-75 + i * 50, -40 - (i % 2) * 10, 40, 32, i % 2 ? colD : col, k + i, .5, 0); }
  else { for (let i = 0; i < 3; i++) blob(-70 + i * 70, -34, 34, 32, col, k + i, .5, 0); }
  g().restore();
}
// the jar of starter: glass, a cloth lid, bubbles rising inside (its "language" mark is a wave)
function jar(x, y, s, t, k = 0, alive = 1) {
  g().save(); g().translate(x, y); g().scale(s, s);
  cut(-60, -170, 120, 170, 22, C.jar, k, .6, 0, 0); cut(-52, -110, 104, 102, 16, C.dough, 0, 0, 0, 0);
  for (let i = 0; i < 5; i++) { const ph = (t * .7 + i * .21) % 1; g().fillStyle = `rgba(255,251,241,${.9 * alive * (1 - ph)})`; g().beginPath(); g().arc(-30 + i * 15, -20 - ph * 80, 6, 0, 6.3); g().fill(); }
  cut(-68, -186, 136, 26, 8, C.rose, k + 1, .5); marks('wave', -40, -136, 80, 1, 'rgba(43,34,56,.35)');
  g().restore();
}
function shelf(x, y, w, k) { cut(x, y, w, 22, 4, C.woodD, k, .8); }

// ───────── 0. the front room at dawn: learning to shape dough, a loaf handed across the counter, the starter fed
// the camera walks the room and stops at each station as it is named
const shopCam = t => { const [t0, t1] = span('shop'); const K = [[0, -470], [wt('b1', 5), -470], [wt('b1', 7) - .15, 0], [wt('b1', 9) - .15, 470], [t1, 520]];
  let x = K[K.length - 1][1]; for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) { x = lerp(K[i][1], K[i + 1][1], eio(seg(t, K[i][0], K[i + 1][0]))); break; }
  return handheld({ x, y: lerp(-150, -160, seg(t, t0, t1)), z: lerp(1.02, 1.07, seg(t, t0, t1)), r: 0 }, t, .5); };
const STARTER = { x: 560, y: -330 };
function shopScene(t) {
  const cam = shopCam(t);
  P.ground(cam, C.wall, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.wall, .4); band(-4000, -1060, 8000, 22, C.wallD, .3);
  // a dawn window, shelves of loaves, the oven mouth glowing at the back
  cut(-760, -1040, 520, 460, 14, C.dawn, 10, .5); band(-760, -760, 520, 180, C.dawnL, .2); cut(-508, -1040, 16, 460, 3, C.white, 0, 0, 0, 0); cut(-760, -820, 520, 16, 3, C.white, 0, 0, 0, 0);
  for (let r = 0; r < 3; r++) { shelf(-140, -1000 + r * 190, 340, 20 + r); for (let i = 0; i < 3; i++) loaf(-90 + i * 120, -1000 + r * 190, .5, (i + r) % 4, 1, 1, 30 + r * 3 + i); }
  cut(300, -1060, 520, 640, 60, C.oven, 40, .9); cut(360, -860, 400, 300, 150, C.ovenD, 41, .5); blob(560, -690, 150, 90, C.fire, 42, 0, 0);
  band(-4000, -60, 8000, 2400, '#C9A27A', .4);
  // learning: the student shapes dough at a board while the mentor guides
  cut(-680, -330, 420, 36, 10, C.woodD, 50, 1); cut(-660, -296, 380, 296, 6, C.wood, 51, .5);
  const shape = seg(t, wt('b1', 6) - .5, wt('b1', 6) + .8); loaf(-470, -330, .85, 0, .4 + .6 * shape, 0, 52);
  person('mentor', { x: -720, y: 30, s: .84, turn: .4, gaze: [.6, -.6], expr: states(t, [[0, 'neutral'], [wt('b1', 6), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('b1', 5), 'point'], [wt('b1', 8), 'rest']]), noShadow: true }, t);
  apron(-720, 30, .84);
  person('student', { x: -240, y: 30, s: .84, turn: -.3, gaze: [-.5, -.7], expr: states(t, [[0, 'curious'], [wt('b1', 6) + .3, 'pleased']]), armL: states(t, [[0, 'rest'], [wt('b1', 5) - .2, 'type']]), armR: states(t, [[0, 'rest'], [wt('b1', 5) - .2, 'type']]), noShadow: true }, t);
  apron(-240, 30, .84);
  // using: across the counter the colleague hands a loaf to a customer, with a word each way
  cut(-170, -400, 340, 36, 10, C.woodD, 60, 1); cut(-150, -364, 300, 364, 6, C.sage, 61, .5);
  extra(-90, -60, .7, 4, C.blue, t, .5);
  person('colleague', { x: 110, y: 30, s: .84, turn: -.3, gaze: [-.7, -.3], talk: t > wt('b1', 7) - .1 && t < wt('b1', 9) ? (Math.sin(t * 17) * .5 + .5) * .45 : 0, expr: states(t, [[0, 'pleased']]), armL: states(t, [[0, 'rest'], [wt('b1', 7) - .3, 'present'], [wt('b1', 9), 'rest']]), armR: 'rest', noShadow: true }, t);
  apron(110, 30, .84);
  const hand = eio(seg(t, wt('b1', 7) - .3, wt('b1', 7) + .3)); loaf(lerp(40, -40, hand), -440, .55, 1, 1, 1, 62);
  const ub1 = SPR.card(t, wt('b1', 7) - .2), ub2 = SPR.card(t, wt('b1', 8));
  bubble(-140, -800, Math.min(1, ub1) * .75, 'dot', C.white, 'rgba(52,80,127,.65)', 63, -1); bubble(160, -880, Math.min(1, ub2) * .75, 'dot', C.white, 'rgba(52,80,127,.65)', 64, 1);
  // maintaining: the starter jar is fed with a scoop and its bubbles rise
  cut(400, -330, 380, 36, 10, C.woodD, 70, 1); cut(420, -294, 340, 294, 6, C.wood, 71, .5);
  const feed = seg(t, wt('b1', 9) - .3, wt('b1', 9) + .6); jar(STARTER.x, STARTER.y, 1 + .06 * Math.sin(feed * Math.PI), t, 72, .4 + .6 * feed);
  if (feed > 0 && feed < 1) { g().save(); g().translate(lerp(720, 600, eio(clamp(feed * 2))), -560 + Math.sin(feed * Math.PI) * -40); g().rotate(-.6 * clamp(feed * 2 - .6)); cut(-70, -12, 90, 24, 8, C.woodD, 73, .5); blob(30, 0, 34, 24, C.white, 74, .4, 0); g().restore(); }
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#8E6A46', .35); for (let i = 0; i < 4; i++) { cut(-900 + i * 600, 110, 300, 90, 10, C.crustD, 80 + i, 1); loaf(-750 + i * 600, 120, .6, i % 4, 1, 1, 84 + i); }
  return cam;
}

// ───────── 1. the menu board by the door: a heading card and three topic cards, changed for each offering; the heading lit
const menuCam = glide('menu', [30, -150, 1.03], [-20, -160, 1.08]);
const SETS = [[C.teal, [0, 1, 2]], [C.rose, [3, 0, 1]]];
function menuScene(t) {
  const cam = menuCam(t);
  P.ground(cam, C.wall, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.wall, .4);
  cut(-640, -1040, 260, 980, 12, C.blue, 100, .8); cut(-610, -1010, 200, 300, 10, C.dawn, 101, .3); blob(-430, -560, 14, 14, C.sun, 0, 0, 0);
  band(-4000, -60, 8000, 2400, '#C9A27A', .4);
  // the board on an easel
  for (const [x1, x2] of [[-250, -330], [470, 550]]) { const p = new Path2D(); p.moveTo(x1 - 12, -980); p.lineTo(x1 + 12, -980); p.lineTo(x2 + 12, 0); p.lineTo(x2 - 12, 0); p.closePath(); P.cutPath(p, C.woodD, .6, .2); }
  cut(-310, -1000, 840, 800, 18, C.woodD, 110, 1); cut(-290, -980, 800, 760, 12, C.slate, 111, .3);
  // two offerings in turn: the cards flip over to a second set on "and that theme"
  const sw = seg(t, wt('b2', 12) - .3, wt('b2', 12) + .3), side = sw < .5 ? 0 : 1, sq = Math.abs(Math.cos(sw * Math.PI));
  const [hc, items] = SETS[side], lit = eo(seg(t, wt('b2', 16) - .3, wt('b2', 16) + .3));
  const hd = SPR.card(t, VO.b2 + .1);
  if (hd > 0) { g().save(); g().translate(110, -880); g().scale(Math.min(1, hd) * (1 + .05 * lit), Math.min(1, hd) * sq * (1 + .05 * lit));
    if (lit > 0) { g().save(); g().globalAlpha = .45 * lit; g().fillStyle = '#FFE39A'; g().beginPath(); g().roundRect(-330, -80, 660, 160, 40); g().fill(); g().restore(); }
    cut(-300, -62, 600, 124, 14, hc, 120 + side, .8); marks('block', -220, -12, 440, 1, 'rgba(255,251,241,.9)'); g().restore(); }
  items.forEach((sh, i) => { const s = SPR.card(t, wt('b2', 8) - .4 + i * .18); if (s <= 0) return; g().save(); g().translate(110, -660 + i * 150); g().scale(Math.min(1, s), Math.min(1, s) * sq);
    cut(-280, -56, 560, 112, 10, C.cream, 130 + i + side * 3, .5); loaf(-190, 30, .55, sh, 1, 1, 140 + i); marks(i % 2 ? 'dot' : 'wave', -90, -6, 320, 1, 'rgba(43,34,56,.5)'); g().restore(); });
  // the mentor sets the cards; the student points to the heading on "named"
  person('mentor', { x: -400, y: 30, s: .86, turn: .35, gaze: [.6, -.7], expr: states(t, [[0, 'neutral'], [wt('b2', 8), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [VO.b2, 'raise'], [wt('b2', 9), 'present'], [wt('b2', 12) - .4, 'raise'], [wt('b2', 13) + .2, 'rest']]), noShadow: true }, t);
  apron(-400, 30, .86);
  person('student', { x: 410, y: 30, s: .84, turn: -.35, gaze: [-.6, -.7], expr: states(t, [[0, 'curious'], [wt('b2', 16), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('b2', 16) - .3, 'point'], [wt('b2', 21), 'rest']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#8E6A46', .35); P.plant(-560, 220, .8, 150, C.rose, C.sage, C.sageD); cut(240, 110, 420, 90, 10, C.crustD, 151, 1); loaf(450, 120, .6, 2, 1, 1, 152);
  return cam;
}

// ───────── 2. the long table: four apprentices shape their own loaves; a sorter for good and bad is lifted away
const tableCam = glide('table', [-30, -150, 1.06], [30, -158, 1.02]);
const OVENWIN = { x: 0, y: -860 };
function tableScene(t) {
  const cam = tableCam(t);
  P.ground(cam, C.tile, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.tile, .4); for (let r = 0; r < 12; r++) for (let i = 0; i < 16; i++) if ((r + i) % 2) cut(-1600 + i * 200, -2300 + r * 200, 196, 196, 4, C.tileD, 0, 0, 0, 0);
  cut(-240, -1060, 480, 420, 40, C.oven, 200, .9); cut(-170, -960, 340, 220, 100, C.ovenD, 201, .5); blob(OVENWIN.x, OVENWIN.y, 130, 70, C.fire, 202, 0, 0);
  band(-4000, -60, 8000, 2400, '#B8A182', .4);
  // the apprentices behind the table, the table, their loaves (each a different shape and size)
  extra(-170, -280, .58, 5, C.plum, t, .3); extra(170, -290, .6, 2, C.teal, t, -.3);
  for (const x of [-170, 170]) apron(x, -280, .58);
  cut(-640, -330, 1280, 36, 10, C.woodD, 210, 1.1); cut(-620, -294, 1240, 294, 6, C.wood, 211, .5);
  const xs = [-390, -130, 130, 390]; xs.forEach((x, i) => loaf(x, -330, [.55, .62, .5, .58][i], i, .6 + .4 * seg(t, VO.b3 + i * .4, VO.b3 + 2 + i * .4), 0, 220 + i));
  // the sorter: a tray with a check side and a cross side, lifted away on "good or bad"
  const lift = eio(seg(t, wt('b3', 13) - .1, wt('b3', 14) + .4)), so = SPR.card(t, wt('b3', 7) - .4);
  if (so > 0 && lift < 1) { g().save(); g().translate(0, -620 - lift * 900); g().rotate(lift * .4); g().scale(Math.min(1, so), Math.min(1, so)); cut(-230, -70, 460, 140, 16, C.woodD, 230, .8); cut(-215, -55, 205, 110, 10, C.cream, 231, .3); cut(10, -55, 205, 110, 10, C.cream, 232, .3); check(-110, 0, 1.4); cross(110, 0, 1.4); g().restore(); }
  // a star over every loaf once the sorter is gone
  xs.forEach((x, i) => star(x, -560, SPR.card(t, wt('b3', 14) + i * .1) * .45, [C.sun, C.rose, C.teal, C.plum][i]));
  person('student', { x: -400, y: 30, s: .84, turn: .25, gaze: t < wt('b3', 10) ? [.4, -.6] : [.6, -.9], expr: states(t, [[0, 'curious'], [wt('b3', 10), 'unsure'], [wt('b3', 14), 'pleased']]), armL: states(t, [[0, 'type'], [wt('b3', 9), 'rest']]), armR: states(t, [[0, 'type'], [wt('b3', 9), 'rest']]), noShadow: true }, t);
  apron(-400, 30, .84);
  person('mentor', { x: 400, y: 30, s: .84, turn: -.3, gaze: [-.6, -.8], expr: states(t, [[0, 'neutral'], [wt('b3', 12), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('b3', 11), 'raise'], [wt('b3', 15), 'open']]), armR: 'rest', noShadow: true }, t);
  apron(400, 30, .84);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#8E7A5E', .35); P.chairBacks(-560, 270, 2, 1120, 1.1, C.sage, C.sageD, 240);
  return cam;
}

// ───────── 3. in the oven: four loaves rise at their own pace beside dials for memory, motivation, nerves and chances to use it
const ovenCam = glide('oven', [0, -260, 1.12], [0, -240, 1.04]);
const DIALS = [['bulb', 26], ['heart', 27], ['nerve', 28], ['talk', 32]];
function dialIcon(kind, x, y, s, k) {
  g().save(); g().translate(x, y); g().scale(s, s);
  if (kind === 'bulb') { blob(0, -10, 30, 32, '#FFE39A', k, .4, 0); cut(-14, 18, 28, 20, 4, C.street, 0, .2, 0, 0); }
  else if (kind === 'heart') { const p = new Path2D(); p.moveTo(0, 26); p.bezierCurveTo(-46, -6, -26, -40, 0, -18); p.bezierCurveTo(26, -40, 46, -6, 0, 26); P.cutPath(p, C.rose, .4, 0); }
  else if (kind === 'nerve') { g().strokeStyle = C.plum; g().lineWidth = 7; g().lineCap = 'round'; g().beginPath(); for (let i = 0; i <= 8; i++) { const xx = -36 + i * 9; i ? g().lineTo(xx, (i % 2 ? -14 : 14)) : g().moveTo(xx, 0); } g().stroke(); }
  else { blob(0, 0, 38, 26, C.white, k, .4, 0); marks('dot', -24, 0, 48, 1, 'rgba(43,34,56,.55)'); }
  g().restore();
}
function ovenScene(t) {
  const cam = ovenCam(t);
  P.ground(cam, C.ovenD, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#6E2E22', .4);
  const glow = .5 + .15 * Math.sin(t * 3); g().save(); g().globalAlpha = glow; g().fillStyle = C.fire; g().beginPath(); g().ellipse(0, -500, 900, 520, 0, 0, 6.3); g().fill(); g().restore();
  // two racks of loaves; each rises at its own pace
  for (const y of [-940, -560]) { cut(-560, y, 1120, 18, 6, '#4A2A22', 300 + y, .5); }
  const rates = [1.2, .55, .9, .35];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = -390 + i * 260, rise = clamp(seg(t, span('oven')[0] + .3, span('oven')[0] + .3 + 3 / rates[i])); loaf(x, r ? -560 : -940, .85, (i + r * 2) % 4, rise, rise, 310 + r * 4 + i); }
  // the dials along the bottom, each lighting on its word; their needles turn
  DIALS.forEach(([kind, w], i) => { const x = -390 + i * 260, on = SPR.card(t, wt('b3', w) - .3);
    cut(x - 100, -220, 200, 200, 20, '#3A2A2A', 330 + i, .6); blob(x, -150, 56, 56, C.cream, 334 + i, .3, 0);
    const a = -2.4 + clamp(on) * (1 + .6 * h1(i)) + Math.sin(t * 1.3 + i) * .1; g().strokeStyle = C.ink; g().lineWidth = 6; g().lineCap = 'round'; g().beginPath(); g().moveTo(x, -150); g().lineTo(x + Math.cos(a) * 44, -150 + Math.sin(a) * 44); g().stroke();
    if (on > 0) dialIcon(kind, x, -330, Math.min(1.1, on) * 1.6, 340 + i); });
  band(-4000, -20, 8000, 2400, '#3A2420', .4);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#2A1A16', .35); cut(-700, 70, 1400, 60, 12, C.ovenD, 350, 1);
  return cam;
}

// ───────── 4. the bench: an apprentice tries a whisk, checks, and switches to a rolling pin
const benchCam = glide('bench', [40, -150, 1.08], [-30, -158, 1.03]);
function benchScene(t) {
  const cam = benchCam(t);
  P.ground(cam, C.wall, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.wall, .4); for (let i = 0; i < 6; i++) { cut(-700 + i * 260, -1040, 22, 60, 4, C.woodD, 0, .3, 0, 0); blob(-689 + i * 260, -940, 40, 50, [C.sage, C.rose, C.sun, C.teal, C.plum, C.blue][i], 400 + i, .5, 0); }
  cut(240, -980, 440, 420, 14, C.dawn, 410, .5); cut(452, -980, 16, 420, 3, C.white, 0, 0, 0, 0);
  band(-4000, -60, 8000, 2400, '#C9A27A', .4);
  cut(-560, -330, 1120, 36, 10, C.woodD, 420, 1.1); cut(-540, -294, 1080, 294, 6, C.wood, 421, .5);
  // the bowl and the dough; the whisk first, then the pin
  const t3 = wt('b4', 3), t5 = wt('b4', 5), t11 = wt('b4', 11), t13 = wt('b4', 13);
  const usePin = t > t11 - .1, flat = usePin ? lerp(.3, 1, eo(seg(t, t11, t13 + .3))) : .3;
  cut(-220, -460, 300, 130, 50, C.blue, 430, .7); cut(-230, -470, 320, 30, 12, C.blueD, 431, .5);
  if (!usePin) { const wh = Math.sin(t * 14) * 14 * clamp(seg(t, t3 - .3, t3 + .2)); g().save(); g().translate(-70 + wh, -560); g().rotate(-.5); cut(-6, -140, 12, 150, 4, C.woodD, 432, .5); for (let i = -2; i <= 2; i++) { g().strokeStyle = '#8A93A5'; g().lineWidth = 4; g().beginPath(); g().ellipse(i * 4, 30, 16 + Math.abs(i) * 6, 60, 0, 0, 6.3); g().stroke(); } g().restore(); }
  else { loaf(120, -330, .8, 1, flat, 0, 433); g().save(); g().translate(120, -400 + Math.sin(t * 6) * 6); cut(-150, -14, 300, 28, 12, C.crust, 434, .6); cut(-200, -9, 50, 18, 8, C.woodD, 0, .3, 0, 0); cut(150, -9, 50, 18, 8, C.woodD, 0, .3, 0, 0); g().restore(); }
  // the check: a magnifier over the bowl, then a cross; after the switch, a check
  const mg = SPR.card(t, t5 - .2), mgOut = seg(t, t11 - .4, t11 - .1);
  if (mg > 0 && mgOut < 1) { g().save(); g().globalAlpha = 1 - mgOut; g().translate(-70, -680); g().scale(Math.min(1, mg), Math.min(1, mg)); g().strokeStyle = C.ink; g().lineWidth = 12; g().beginPath(); g().arc(0, 0, 70, 0, 6.3); g().stroke(); g().fillStyle = 'rgba(207,230,232,.5)'; g().fill(); cut(44, 44, 26, 90, 8, C.ink, 0, .3, -.8, 0); cross(0, 0, SPR.card(t, wt('b4', 9) - .2)); g().restore(); }
  check(120, -660, SPR.card(t, t13 + .1) * 1.4);
  // a loop arrow: try, check, switch
  const lp = seg(t, t3 - .2, t13 + .4); if (lp > 0) { g().save(); g().strokeStyle = 'rgba(126,78,140,.75)'; g().lineWidth = 8; g().lineCap = 'round'; g().beginPath(); g().arc(25, -720, 230, Math.PI * .85, Math.PI * .85 + lp * Math.PI * 1.3); g().stroke(); g().restore(); }
  person('student', { x: -420, y: 30, s: .86, turn: .3, gaze: t < t5 ? [.4, -.5] : t < t11 ? [.5, -.8] : [.8, -.4], expr: states(t, [[0, 'curious'], [wt('b4', 9), 'unsure'], [t11, 'curious'], [t13 + .2, 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [t3 - .3, 'present'], [t11 - .2, 'point'], [t13 + .3, 'rest']]), noShadow: true }, t);
  apron(-420, 30, .86);
  person('colleague', { x: 440, y: 30, s: .86, turn: -.35, gaze: [-.7, -.4], expr: states(t, [[0, 'neutral'], [t13, 'pleased']]), armL: states(t, [[0, 'rest'], [t11 - .3, 'present'], [t13, 'rest']]), armR: 'rest', noShadow: true }, t);
  apron(440, 30, .86);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#8E6A46', .35); P.mug(-560, 230, .85, C.teal, 440); P.books(560, 230, .8, 441, [C.rose, C.sun, C.sage]);
  return cam;
}

// ───────── 5. a family kitchen at home: the starter passes from grandmother to parent to child; outside, big signs in another mark
const homeCam = glide('home', [-40, -150, 1.08], [30, -162, 1.02]);
function homeScene(t) {
  const cam = homeCam(t);
  P.ground(cam, C.dawnL, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#F1DDC0', .4);
  // the window onto the street: big signs in blocks grow there on "families shift ... reasons bigger"
  cut(-440, -1060, 880, 520, 16, C.woodD, 500, .8); cut(-420, -1040, 840, 480, 10, C.dawn, 501, .2);
  g().save(); const win = new Path2D(); win.rect(-420, -1040, 840, 480); g().clip(win);
  for (let i = 0; i < 6; i++) { const x = -420 + i * 150, h = 160 + h1(i + 3) * 160; cut(x, -560 - h, 130, h, 4, i % 2 ? C.street : C.streetD, 510 + i, .3, 0, 0); for (let r = 0; r < Math.floor(h / 60); r++) cut(x + 20, -540 - h + r * 60 + 20, 30, 26, 2, '#E9EEF2', 0, 0, 0, 0); }
  const grow = eio(seg(t, wt('b5', 11) - .2, wt('b5', 22)));
  for (let i = 0; i < 3; i++) { const s = clamp(grow * 3 - i * .8); if (s <= 0) continue; const x = [-250, 60, 300][i], y = [-860, -780, -900][i]; g().save(); g().translate(x, y); g().scale(lerp(.5, 1.15, s), lerp(.5, 1.15, s)); cut(-110, -60, 220, 120, 8, [C.blue, C.teal, C.plum][i], 520 + i, .6); marks('block', -80, -14, 160, 2, 'rgba(255,251,241,.9)'); g().restore(); }
  g().restore(); cut(-12, -1040, 24, 480, 4, C.woodD, 0, 0, 0, 0);
  band(-4000, -60, 8000, 2400, '#C79A72', .4);
  cut(-520, -330, 1040, 36, 10, C.woodD, 530, 1.1); cut(-500, -294, 1000, 294, 6, C.wood, 531, .5);
  // the jar passes hand to hand along the table: grandmother, parent, child, on "being passed on"
  const p1 = eio(seg(t, wt('b5', 8) - .3, wt('b5', 9) + .1)), p2 = eio(seg(t, wt('b5', 9) + .1, wt('b5', 10) + .5));
  const jx = p2 > 0 ? lerp(-20, 300, p2) : lerp(-330, -20, p1), jy = -330 - Math.sin((p2 > 0 ? p2 : p1) * Math.PI) * 90;
  jar(jx, jy, .9, t, 540, 1);
  // home talk: wave bubbles across the table, then the child answers in both kinds of mark
  const h1b = SPR.card(t, VO.b5 + .4), h2b = SPR.card(t, wt('b5', 6) - .2), cb = SPR.card(t, wt('b5', 18) - .2);
  bubble(-380, -830, Math.min(1, h1b) * .72, 'wave', C.white, 'rgba(154,74,52,.7)', 550, 1);
  bubble(-30, -880, Math.min(1, h2b) * .72, 'wave', C.white, 'rgba(154,74,52,.7)', 551, -1);
  if (cb > 0) { bubble(360, -760, Math.min(1, cb) * .72, 'block', C.white, 'rgba(52,80,127,.65)', 552, -1); }
  extra(-400, 30, .86, 5, C.rose, t, .5);           // the grandmother (grey hair)
  person('colleague', { x: -60, y: 30, s: .84, turn: .25, gaze: t < wt('b5', 10) ? [-.6, -.3] : [.7, -.3], expr: states(t, [[0, 'pleased'], [wt('b5', 14), 'neutral'], [wt('b5', 20), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('b5', 8) - .3, 'open'], [wt('b5', 10) + .4, 'rest']]), armR: states(t, [[0, 'rest'], [wt('b5', 9), 'present'], [wt('b5', 10) + .6, 'rest']]), noShadow: true }, t);
  P.child(330, 30, .78, SKIN[2], C.sun, 560, t, -.4);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#8A6448', .35); P.plant(-560, 220, .85, 570, C.rose, C.sage, C.sageD); P.mug(540, 230, .85, C.blue, 571);
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 250', C.white, C.ovenD, -.02, 84], ['Topics in Learning', C.ink, C.sun, .02, 62], ['and Using Second', C.white, C.tealD, -.01, 62], ['Languages', C.ink, C.sage, .015, 62]];
function openTitle(t) {
  const out = eo(seg(t, VO.b1 - .5, VO.b1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  TITLE.forEach(([txt, ink, bg, rot, sz], i) => { const y = [400, 525, 635, 745][i];
    const s = SPR.card(t, .12 + i * .14); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540, y + dy); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { shop: shopScene, menu: menuScene, table: tableScene, oven: ovenScene, bench: benchScene, home: homeScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'flour') P.flurry(M, A, B, u, 7);
    else if (tr.kind === 'zoom') { const [x, y] = scr(tableCam(tr.t0 + tr.d), OVENWIN.x, OVENWIN.y); P.zoomThrough(M, A, B, u, x, y, 8); }
    else if (tr.kind === 'strips') P.strips(M, A, B, u, 6, 9);
    else if (tr.kind === 'cube') P.cube(M, A, B, u, 1);
    else if (tr.kind === 'iris') { const [x, y] = scr(benchCam(tr.t0), 120, -400); P.scissorIris(M, A, B, u, x, y, 30); }
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .2); P.grain(M, .2);
  if (!POSTER && t < VO.b1) openTitle(t);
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
  M.fillStyle = C.cream; M.fillRect(0, y0 - 40, W, 950); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 910, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.ovenD; M.fillText('COURSES · SLS 250', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Topics in Learning', y0 + 125, C.white, C.ovenD, -.03, 62], ['and Using Second', y0 + 235, C.ink, C.sun, .02, 62], ['Languages', y0 + 345, C.white, C.tealD, -.015, 62]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: each offering is', 'an introductory exploration and analysis of', 'selected topics under one theme, which is', 'named in the course title for that offering.', '', 'To see when SLS 250 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 495 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 250 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 4; i++) EV.push({ t: .12 + i * .14, type: 'pop', pan: -.3 + i * .2 });
EV.push({ t: VO.b1 - .5, type: 'title' });
EV.push({ t: wt('b1', 6) - .5, type: 'pencil', d: 1.0, pan: -.4 }, { t: wt('b1', 7) - .3, type: 'toss', pan: 0 }, { t: wt('b1', 7) - .2, type: 'bubble', pan: -.1 }, { t: wt('b1', 8), type: 'bubble', pan: .2 });
EV.push({ t: wt('b1', 9) - .3, type: 'stream', d: 1.0, pan: .4 });
EV.push({ t: TR[0].t0, type: 'whip', d: .9 });
EV.push({ t: VO.b2 + .1, type: 'stamp', pan: .1 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('b2', 8) - .4 + i * .18, type: 'pop', pan: .1 });
EV.push({ t: wt('b2', 12) - .3, type: 'flip', pan: .1 }, { t: wt('b2', 16) - .3, type: 'ding', pan: .1 });
EV.push({ t: TR[1].t0, type: 'zoom', pan: 0 });
EV.push({ t: wt('b3', 9) - .4, type: 'land', pan: 0 }, { t: wt('b3', 12) - .1, type: 'lift', pan: 0 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('b3', 14) + i * .1, type: 'tick', pan: -.4 + i * .27 });
EV.push({ t: TR[2].t0, type: 'tear', d: .75, pan: 0 });
for (const [, w] of DIALS) EV.push({ t: wt('b3', w) - .3, type: 'servo', d: .25, pitch: 1.2, pan: 0 });
EV.push({ t: TR[3].t0, type: 'wipe', d: .8, pan: .2 });
EV.push({ t: wt('b4', 3) - .3, type: 'wobble', d: 1.2, pan: -.1 }, { t: wt('b4', 9) - .2, type: 'stamp', pan: -.1 }, { t: wt('b4', 11) - .1, type: 'toss', pan: .2 }, { t: wt('b4', 13) + .1, type: 'ding', pan: .2 });
EV.push({ t: TR[4].t0, type: 'snip', pan: .1 });
EV.push({ t: VO.b5 + .4, type: 'bubble', pan: -.4 }, { t: wt('b5', 6) - .2, type: 'bubble', pan: 0 });
EV.push({ t: wt('b5', 8) - .3, type: 'lift', pan: -.2 }, { t: wt('b5', 9) + .1, type: 'lift', pan: .2 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('b5', 11) - .2 + i * 1.2, type: 'land', pan: -.3 + i * .3 });
EV.push({ t: wt('b5', 18) - .2, type: 'bubble', pan: .4 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
