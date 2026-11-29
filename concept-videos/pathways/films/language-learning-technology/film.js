// Language-learning technology (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// The first of three neighbouring tech films, so its world is a bright city day out of doors, not a desk: a yard of building
// blocks stacked into a staircase of skills, a giant phone standing in a plaza like a puppet stage, a park with two benches of
// learners and two towers, a dollhouse building cut open to show four teams, a bus shelter with a posting, a street of three
// different company doors, a wall of drawers with no slot that fits, and a picnic table where a first small project is built.
// Phones show shapes and lines, never an app's name or logo; no company is shown.
// Scene changes (new to the series in this order): a turning paper box, flipping tiles, vertical blinds, an opening through a
// round window, a whip pan, a peel from the left corner, and the frame crumpled into a ball. The title is shown in silence first.
import { clamp, lerp, seg, eio, eo, h1, keys, states, onTwos } from './kit/util.js';
import { camAt, handheld, layer, makeCanvas, whip } from './kit/camera.js';
import { buildChunks, drawCaptionsClean } from './kit/captions.js';
import * as P from './kit/paper.js';

const W = innerWidth, H = innerHeight, FY = 1540;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const M = cv.getContext('2d');
await document.fonts.load('800 80px Jost'); await document.fonts.load('600 40px Jost'); await document.fonts.load('800 80px Fraunces');
const DURS = await (await fetch('vo/dur.json')).json(), WORDS = await (await fetch('vo/words.json')).json(), LINES = await (await fetch('vo/lines.json')).json();
const POSTER = new URLSearchParams(location.search).has('poster');
P.init(W, H, FY);
const { cut, blob, band, SPR } = P;
const g = () => P.g;

// ───────── timing (the gap before m1 holds the silent title)
const GAP = { m1: 1.4, m2: .35, m3: .35, m4: .35, m5: .35, m6: .35, m7: .4, m8: .35 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const DUR = +(VEND('m8') + 2.7).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'blocks', b: 'stage', kind: 'cube', t0: VO.m2 - .5, d: .7 },
  { a: 'stage', b: 'park', kind: 'tiles', t0: VO.m3 - .5, d: .8 },
  { a: 'park', b: 'house', kind: 'vblinds', t0: VO.m4 - .45, d: .7 },
  { a: 'house', b: 'shelter', kind: 'window', t0: VO.m5 - .5, d: .75 },
  { a: 'shelter', b: 'street', kind: 'whip', t0: VO.m6 - .4, d: .5 },
  { a: 'street', b: 'drawers', kind: 'peel', t0: VO.m7 - .5, d: .7 },
  { a: 'drawers', b: 'picnic', kind: 'crumple', t0: VO.m8 - .55, d: .8 },
];
const SCENE_AT = t => { let s = 'blocks'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;

// palette: a bright city day. mint, coral, sun yellow, sky, lilac, teal, cream, ink
const C = { cream: '#FBF3E4', sky: '#BFE3F0', skyD: '#9CCFE2', mint: '#8FD3B6', mintD: '#5DAE8E', coral: '#F2786A', coralD: '#C9554A', sun: '#F7C948', sunD: '#D9A62B',
  lilac: '#B9A6E0', lilacD: '#8E79BF', teal: '#2E9C9A', tealD: '#1F7472', ink: '#2B2238', white: '#FFFDF6', pave: '#E9DCC6', paveD: '#CDBB9E', leaf: '#5DAA6A', leafD: '#3F8550', bark: '#8A5A3A', glass: '#DDF1F6' };
const ACC = { R: '#C8402B', T: '#1E7A72', P: '#7E4E8C' };
const CAP = {
  m1: [[4, 2, 2, 3], { 0: ACC.P, 2: ACC.P, 5: ACC.R, 7: ACC.T, 10: ACC.R }],
  m2: [[2, 3, 4, 4], { 1: ACC.P, 4: ACC.P, 8: ACC.T, 12: ACC.R }],
  m3: [[3, 3, 5, 3, 3], { 1: ACC.P, 5: ACC.T, 10: ACC.R, 14: ACC.T }],
  m4: [[3, 2, 2, 4], { 4: ACC.T, 6: ACC.T, 7: ACC.R, 9: ACC.P }],
  m5: [[2, 4, 4], { 0: ACC.P, 5: ACC.P, 9: ACC.R }],
  m6: [[5, 4, 4], { 1: ACC.T, 3: ACC.T, 6: ACC.R, 12: ACC.P }],
  m7: [[2, 5, 3, 3, 3, 3], { 1: ACC.R, 8: ACC.R, 9: ACC.R, 14: ACC.P, 15: ACC.P }],
  m8: [[2, 3, 2, 2, 4, 3], { 1: ACC.T, 4: ACC.R, 6: ACC.P, 8: ACC.T, 11: ACC.R }],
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
// ───────── outdoor pieces (all original shapes)
function sky(col = C.sky, sun = true, sx = 380, sy = -1500) { band(-4000, -3200, 8000, 3200, col, .35); if (sun) { blob(sx, sy, 120, 120, C.sun, 5, .3, .2); } }
function cloud(x, y, s, k) { g().save(); g().translate(x, y); g().scale(s, s); blob(-60, 0, 90, 50, C.white, k, .4, .15); blob(40, -20, 80, 60, C.white, k + 1, .4, .15); blob(110, 10, 60, 40, C.white, k + 2, .4, .15); g().restore(); }
function skyline(x0, n, k, cols, base = -40) { for (let i = 0; i < n; i++) { const w = 170 + h1(i + k) * 120, h = 420 + h1(i * 5 + k) * 520, x = x0 + i * 240; cut(x, base - h, w, h, 6, cols[i % cols.length], k + i, .5);
  g().fillStyle = 'rgba(255,253,246,.45)'; for (let r = 0; r < Math.floor(h / 110); r++) for (let c = 0; c < 2; c++) g().fillRect(x + 30 + c * (w - 90) / 1, base - h + 40 + r * 110, 34, 46); } }
function tree(x, y, s, k, leaf = C.leaf, leafD = C.leafD) { g().save(); g().translate(x, y); g().scale(s, s); cut(-22, -330, 44, 330, 10, C.bark, k, .9); blob(0, -470, 190, 170, leafD, k + 1, 1); blob(-70, -520, 120, 110, leaf, k + 2, .6); blob(80, -430, 110, 90, leaf, k + 3, .6); g().restore(); }
function hedge(x, y, w, k, col = C.leafD, col2 = C.leaf) { const n = Math.ceil(w / 110); for (let i = 0; i < n; i++) blob(x + i * 110, y - 60 + (h1(i + k) - .5) * 20, 90, 80, i % 2 ? col : col2, k + i, 1); cut(x - 80, y - 30, w + 100, 200, 20, col, k + 50, .9); }
function flowers(x, y, n, k, cols) { for (let i = 0; i < n; i++) { const fx = x + i * 70 + (h1(i + k) - .5) * 30, fy = y - 60 - h1(i * 3 + k) * 50; g().strokeStyle = C.leafD; g().lineWidth = 6; g().beginPath(); g().moveTo(fx, y); g().lineTo(fx, fy); g().stroke(); blob(fx, fy, 22, 22, cols[i % cols.length], k + i, .5, 0); blob(fx, fy, 8, 8, C.sun, k + i + 9, .2, 0); } }
function bench(x, y, s, col, colD, k, backOnly = false) { g().save(); g().translate(x, y); g().scale(s, s); cut(-190, -250, 380, 40, 10, col, k, .9); cut(-190, -190, 380, 30, 10, col, k + 1, .9); if (!backOnly) { cut(-200, -130, 400, 38, 10, colD, k + 2, 1); cut(-170, -100, 26, 100, 6, C.ink, k + 3, .6); cut(144, -100, 26, 100, 6, C.ink, k + 4, .6); } g().restore(); }
function phone(x, y, s, rot = 0, lit = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); cut(-26, -46, 52, 92, 10, C.ink, 0, .5, 0, 0); cut(-20, -38, 40, 74, 5, lit ? '#E6F7EE' : '#CFE6F0', 0, 0, 0, 0); g().restore(); }
function star(x, y, r, col, s = 1) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; i ? p.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : p.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } p.closePath(); P.cutPath(p, col, .5, 0); g().restore(); }
function check(x, y, s, col = C.tealD, w = 10) { g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = w; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function kite(t, x, y) { const sw = Math.sin(t * 1.3) * 40, bob = Math.sin(t * 2.1) * 20; g().save(); g().translate(x + sw, y + bob); g().rotate(.2 + Math.sin(t * 1.7) * .08); const p = new Path2D(); p.moveTo(0, -110); p.lineTo(70, 0); p.lineTo(0, 140); p.lineTo(-70, 0); p.closePath(); P.cutPath(p, C.coral, .7, .2); g().fillStyle = 'rgba(255,253,246,.6)'; g().fillRect(-2, -110, 4, 250); g().fillRect(-70, -2, 140, 4);
  g().strokeStyle = C.ink; g().lineWidth = 3; g().beginPath(); g().moveTo(0, 140); for (let i = 1; i < 8; i++) g().lineTo(Math.sin(t * 3 + i) * 24, 140 + i * 40); g().stroke(); for (let i = 1; i < 4; i++) blob(Math.sin(t * 3 + i * 2) * 24, 140 + i * 80, 12, 8, [C.sun, C.teal, C.lilac][i - 1], 0, .2, 0); g().restore(); }
function pave(col = C.pave, line = C.paveD) { band(-4000, 0, 8000, 2400, col, .5); g().fillStyle = 'rgba(60,35,15,.12)'; g().fillRect(-4000, 0, 8000, 12); g().fillStyle = line; for (let i = -20; i < 20; i++) g().fillRect(i * 220, 60, 6, 120); }

// ───────── 0. the block yard: lessons stuck on blocks, the blocks sorted into a staircase of skills, feedback at the top
const BX = [-210, -105, 0, 105, 210], BHT = [80, 150, 220, 290, 360], BCOL = [C.coral, C.sun, C.mint, C.lilac, C.teal], PERM = [3, 0, 4, 1, 2];
function blocksCam(t) { return handheld(camAt(t, [[0, 0, -190, 1.1], [VO.m1, 0, -150, 1.07], [wt('m1', 6), 0, -120, 1.04], [TR[0].t0 + .3, 20, -100, 1.0]]), t, .7); }
function blocksScene(t) {
  const cam = blocksCam(t);
  P.ground(cam, C.sky, .6); sky(C.sky, true, 300, -1600); cloud(-380, -1450, .9, 10); cloud(260, -1250, .7, 13); skyline(-1300, 11, 20, [C.lilac, C.skyD, C.lilacD, '#CFC3EA']);
  kite(t, 360, -1000);
  layer(g(), cam, W, FY, 1); pave();
  const so = eio(seg(t, wt('m1', 6) - .1, wt('m1', 7) + .45));
  BX.forEach((_, j) => { const s = SPR.card(t, VO.m1 - .1 + j * .09); if (s <= 0) return; const x0 = BX[PERM[j]], x = lerp(x0, BX[j], so), lift = Math.sin(so * Math.PI) * 70 * (j % 2 ? 1 : -.4), h = BHT[j] * s;
    cut(x - 48, -h - Math.max(0, lift), 96, h, 8, BCOL[j], 10 + j, 1);
    // a lesson stuck on the face once written
    const ls = SPR.card(t, wt('m1', 4) - .15 + j * .07); if (ls > 0) P.sheet(x, -h * .55 - Math.max(0, lift), 64, 52, (h1(j) - .5) * .2, ls, 20 + j, 3, 1); });
  // the learner token climbs the steps on "design feedback"
  const ck = keys(t, [[0, 0], [wt('m1', 8) - .2, 0], [wt('m1', 10) + .2, 4]], eio), ci = Math.min(3, Math.floor(ck)), cf = ck - ci;
  if (t > wt('m1', 7) + .3) { const x = lerp(BX[ci], BX[ci + 1], cf), y = -lerp(BHT[ci], BHT[ci + 1], cf) - Math.sin(cf * Math.PI) * 50; P.child(x, y, .34, SKIN[1], C.coral, 30, t, .4); }
  // feedback: a bubble with a tick above the top step
  const fb = SPR.card(t, wt('m1', 10) - .05);
  if (fb > 0) { g().save(); g().translate(210, -720); g().scale(fb, fb); blob(0, 0, 110, 80, C.white, 40, .9); const tl = new Path2D(); tl.moveTo(-30, 60); tl.lineTo(-60, 110); tl.lineTo(10, 70); P.cutPath(tl, C.white, .4, 0); check(0, 0, 1.4); g().restore(); }
  person('colleague', { x: -370, y: 0, s: .95, turn: .45, gaze: t < wt('m1', 6) ? [.8, -.2] : [.7, -.6], expr: states(t, [[0, 'neutral'], [wt('m1', 4), 'pleased']]), armL: 'rest',
    armR: states(t, [[0, 'rest'], [wt('m1', 3), 'present'], [wt('m1', 6), 'rest']]), prop: t < wt('m1', 4) + .2 ? { type: 'paper', hand: 'R' } : null, noShadow: true }, t);
  person('student', { x: 370, y: 0, s: .95, turn: -.4, gaze: t < wt('m1', 8) ? [-.8, -.4] : [-.5, -.9], expr: states(t, [[0, 'curious'], [wt('m1', 10), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m1', 6), 'point'], [wt('m1', 8), 'think'], [wt('m1', 10) + .1, 'raise']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  hedge(-900, 230, 700, 50); flowers(-160, 200, 5, 60, [C.coral, C.lilac, C.sun]); hedge(260, 230, 700, 70, C.mintD, C.leaf);
  return cam;
}

// ───────── 1. the plaza: a giant phone stands like a stage; a designer slots answer tiles in, a product manager tries it
function stageCam(t) { return handheld(camAt(t, [[TR[0].t0, 30, -90, 1.0], [wt('m2', 8), 40, -100, 1.04], [TR[1].t0 + .3, 50, -110, 1.08]]), t, .7); }
function stageScene(t) {
  const cam = stageCam(t);
  P.ground(cam, C.sky, .6); sky(C.sky, true, -300, -1700); cloud(200, -1500, .8, 110);
  layer(g(), cam, W, FY, 1);
  band(-4000, -1250, 8000, 1250, '#EADCF3', .45); for (let i = -6; i < 7; i++) { const x = i * 300; cut(x - 100, -1050, 200, 640, 100, '#D6C4EC', 120 + i, .3); cut(x - 100, -500, 200, 500, 0, '#D6C4EC', 0, 0, 0, 0); }
  cut(-4000, -1290, 8000, 60, 8, C.lilacD, 130, .8);
  pave('#EFE3CF', '#D7C6A8');
  // the phone
  const PX = 40; cut(PX - 200, -980, 400, 880, 60, C.ink, 140, 1.3); cut(PX - 176, -950, 352, 800, 36, C.white, 141, .2);
  cut(PX - 150, -910, 300, 150, 14, '#FFF1CC', 142, .5); blob(PX - 90, -835, 30, 30, C.coral, 143, .3, 0); g().strokeStyle = C.coralD; g().lineWidth = 6; for (let r = 1; r < 3; r++) { g().beginPath(); g().arc(PX - 90, -835, 30 + r * 18, -.6, .6); g().stroke(); }
  g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(PX - 30, -860, 150, 12); g().fillRect(PX - 30, -830, 110, 12);
  // answer tiles fly from the designer's hand into the slots
  const HAND = [-230, -300];
  for (let i = 0; i < 3; i++) { const y = -690 + i * 120; cut(PX - 150, y - 46, 300, 92, 18, 'rgba(43,34,56,.08)', 0, 0, 0, 0);
    const u = eo(seg(t, wt('m2', 5) - .1 + i * .28, wt('m2', 5) + .4 + i * .28)); if (u <= 0) continue;
    const x = lerp(HAND[0], PX, u), yy = lerp(HAND[1], y, u) - Math.sin(u * Math.PI) * 120, sc = lerp(.4, 1, u);
    const right = i === 1 && t > wt('m2', 11);
    g().save(); g().translate(x, yy); g().scale(sc, sc); cut(-150, -46, 300, 92, 18, right ? C.mint : [C.sun, C.lilac, C.sky][i], 150 + i, .8); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-110, -8, 150 - i * 20, 14); if (right) check(100, 0, 1, C.tealD, 9); g().restore(); }
  // the tap on "screen": a ripple and a progress bar
  const tp = seg(t, wt('m2', 11) - .1, wt('m2', 11) + .5);
  if (tp > 0 && tp < 1) { g().strokeStyle = `rgba(46,156,154,${1 - tp})`; g().lineWidth = 8; g().beginPath(); g().arc(PX + 60, -570, 20 + tp * 90, 0, 6.3); g().stroke(); }
  cut(PX - 150, -250, 300, 22, 11, '#E5DCCB', 0, 0, 0, 0); const pb = eo(seg(t, wt('m2', 11), wt('m2', 12) + .6)); if (pb > 0) cut(PX - 150, -250, 300 * (.3 + .4 * pb), 22, 11, C.teal, 160, .2, 0, 0); else cut(PX - 150, -250, 90, 22, 11, C.teal, 160, .2, 0, 0);
  person('mentor', { x: -330, y: 0, s: .95, turn: .45, gaze: [.8, -.5], expr: states(t, [[0, 'curious'], [wt('m2', 7), 'pleased']]), armL: 'rest',
    armR: states(t, [[0, 'rest'], [wt('m2', 4), 'present'], [wt('m2', 9), 'open']]), noShadow: true }, t);
  person('colleague', { x: 400, y: 0, s: .9, turn: -.45, gaze: t < wt('m2', 10) ? [-.8, -.3] : [-.6, -.6], expr: states(t, [[0, 'neutral'], [wt('m2', 12), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m2', 10), 'point']]), armR: 'hold', prop: { type: 'tablet', hand: 'R' }, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 3; i++) { const x = -760 + i * 760; cut(x - 200, 140, 400, 160, 18, C.coralD, 170 + i, 1.1); flowers(x - 160, 160, 5, 180 + i * 7, [C.sun, C.white, C.lilac]); }
  for (let i = 0; i < 2; i++) { const x = -380 + i * 760; cut(x - 26, 60, 52, 220, 20, C.ink, 190 + i, 1); blob(x, 60, 34, 22, C.sun, 192 + i, .4, 0); }
  return cam;
}

// ───────── 2. the park: two benches of learners, one with a new feature; two towers of what they can do, and an hourglass
function parkCam(t) { return handheld(camAt(t, [[TR[1].t0, -260, -90, 1.03], [wt('m3', 5), -120, -90, 1.0], [wt('m3', 11), 200, -100, 1.0], [TR[2].t0 + .3, 260, -110, 1.04]]), t, .8); }
function parkScene(t) {
  const cam = parkCam(t);
  P.ground(cam, C.sky, .6); sky(C.sky, false); cloud(-500, -1500, .9, 200); cloud(400, -1600, .8, 203); skyline(-1600, 14, 210, ['#CFC3EA', C.skyD, '#D9E9F1'], -60);
  layer(g(), cam, W, FY, 1);
  band(-4000, -60, 8000, 2400, '#A9D79A', .45); for (let i = -6; i < 7; i++) tree(i * 330 + 60, -260, .75, 220 + i, i % 2 ? C.leaf : C.mintD, C.leafD);
  band(-4000, -120, 8000, 2400, '#B9E2A8', .4); cut(-4000, -40, 8000, 80, 0, '#EFE0C4', 0, .3, 0, .3); band(-4000, 40, 8000, 2400, '#A9D79A', .45);
  // flags mark the two groups: a circle and a triangle
  const flag = (x, col, tri) => { cut(x - 6, -760, 12, 740, 4, C.ink, 0, .6, 0, 0); const wv = Math.sin(onTwos(t) * 5 + x) * 10; const p = new Path2D(); if (tri) { p.moveTo(x + 6, -760); p.lineTo(x + 150, -700 + wv); p.lineTo(x + 6, -640); } else { p.moveTo(x + 6, -760); p.lineTo(x + 140, -760 + wv); p.lineTo(x + 140, -640 + wv); p.lineTo(x + 6, -640); } p.closePath(); P.cutPath(p, col, .6, 0); if (!tri) blob(x + 72, -700 + wv / 2, 30, 30, C.white, 0, .2, 0); };
  flag(-700, C.coral, false); flag(640, C.teal, true);
  // towers: what each group can do, rising on "what learners can do"; a ruler between them
  const tw = (x, n, col, k) => { for (let i = 0; i < n; i++) { const s = SPR.card(t, wt('m3', 7) - .1 + i * .14); if (s <= 0) continue; cut(x - 50, -300 - (i + 1) * 64 * s - 4 * i, 100, 64, 8, col, k + i, .8); } };
  tw(-480, 2, C.coralD, 240); tw(480, 4, C.tealD, 250);
  // the benches and their learners (each holding a phone); the new feature sparkles on the right
  [[-560, 0], [-400, 3], [400, 5], [560, 6]].forEach(([x, i]) => { extra(x, -60, .66, i, [C.sun, C.lilac, C.coral, C.mint, C.sky, C.lilacD, C.sunD][i], t, x < 0 ? .4 : -.4); phone(x + (x < 0 ? 26 : -26), -200, .8, x < 0 ? -.2 : .2, x > 0 && t > wt('m3', 5)); });
  bench(-480, 0, 1, C.coral, C.coralD, 260); bench(480, 0, 1, C.teal, C.tealD, 265);
  for (let i = 0; i < 2; i++) star(400 + i * 160, -300, 24, C.sun, SPR.card(t, wt('m3', 5) - .1 + i * .1) * (1 + .1 * Math.sin(t * 9 + i)));
  // the hourglass: how long they stay; it tips over on "not just"
  const hg = SPR.card(t, wt('m3', 13) - .25), tip = eio(seg(t, wt('m3', 15), wt('m3', 16) + .4));
  if (hg > 0) { g().save(); g().translate(0, -880 + tip * 120); g().rotate(tip * 1.45); g().scale(hg * .9, hg * .9); cut(-80, -120, 160, 20, 8, C.bark, 270, .8); cut(-80, 100, 160, 20, 8, C.bark, 271, .8);
    const p = new Path2D(); p.moveTo(-60, -100); p.lineTo(60, -100); p.lineTo(8, 0); p.lineTo(60, 100); p.lineTo(-60, 100); p.lineTo(-8, 0); p.closePath(); P.cutPath(p, C.glass, .4, 0);
    const sd = clamp((t - wt('m3', 13)) / 1.5); const q = new Path2D(); q.moveTo(-40 * (1 - sd), -70 + sd * 70); q.lineTo(40 * (1 - sd), -70 + sd * 70); q.lineTo(0, 0); q.closePath(); g().fillStyle = C.sunD; g().fill(q); g().fillRect(-44, 96 - 50 * sd, 88, 50 * sd * .9); g().restore(); }
  // the learning scientist walks between the groups with a clipboard
  const sx = keys(t, [[0, -200], [VO.m3, -200], [wt('m3', 10), 180]]), mv = t > VO.m3 && t < wt('m3', 10);
  person('student', { x: sx, y: 30, s: .96, turn: mv ? .75 : (t < wt('m3', 13) ? .3 : -.2), walk: mv ? { ph: t * 8, amt: 1 } : null, gaze: mv ? [.8, -.2] : [-.2, -.9], expr: states(t, [[0, 'curious'], [wt('m3', 9), 'pleased'], [wt('m3', 15), 'curious']]),
    armL: mv ? 'rest' : states(t, [[0, 'rest'], [wt('m3', 11), 'think']]), armR: 'hold', prop: { type: 'paper', hand: 'R' }, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  hedge(-1100, 240, 800, 280); flowers(-220, 210, 7, 290, [C.coral, C.sun, C.white]); hedge(380, 240, 900, 300, C.mintD, C.leaf);
  cut(-30, 40, 60, 260, 20, C.ink, 310, 1);
  return cam;
}

// ───────── 3. a building cut open like a dollhouse: content, learning design, product and research, each lit on its word
const ROOM = { tl: [-220, -660], tr: [220, -660], bl: [-220, -250], br: [220, -250] };
const WIN = { x: 330, y: -310 };   // the research room's round window, which opens into the next scene
function houseCam(t) {
  const z = 1.22, at = (r, dx = 0) => [ROOM[r][0] + dx, ROOM[r][1] + (r[0] === 'b' ? 370 : 520) / z];
  return handheld(camAt(t, [[TR[2].t0, ...at('tl', -30), z], [wt('m4', 4) + .1, ...at('tl', -10), z], [wt('m4', 5) + .1, ...at('tr', -20), z], [wt('m4', 6) + .3, ...at('tr', 0), z],
    [wt('m4', 7) + .05, ...at('bl', -10), z], [wt('m4', 8) + .2, ...at('bl', 10), z], [wt('m4', 9) + .1, ...at('br', 0), z], [TR[3].t0 + .3, ...at('br', 30), z]]), t, .6);
}
function houseScene(t) {
  const cam = houseCam(t);
  P.ground(cam, C.sky, .6); sky(C.sky, true, -600, -1900); cloud(300, -1500, 1, 400);
  layer(g(), cam, W, FY, 1);
  band(-4000, 0, 8000, 2400, '#A9D79A', .45);
  // roof and outer walls
  const rf = new Path2D(); rf.moveTo(-500, -880); rf.lineTo(0, -1180); rf.lineTo(500, -880); rf.closePath(); P.cutPath(rf, C.coralD, 1.2, .3);
  cut(-460, -880, 920, 880, 6, C.sunD, 410, 1.1);
  const lit = { tl: SPR.text(t, wt('m4', 4) - .1), tr: SPR.text(t, wt('m4', 5) - .05), bl: SPR.text(t, wt('m4', 7) - .1), br: SPR.text(t, wt('m4', 9) - .1) };
  const room = (r, col) => { const [cx, cy] = ROOM[r]; cut(cx - 200, cy - 190, 400, 380, 4, col, 420, .2); cut(cx - 200, cy + 170, 400, 20, 0, 'rgba(60,35,15,.25)', 0, 0, 0, 0); };
  room('tl', '#FFF4DC'); room('tr', '#E4F3EE'); room('bl', '#F6E3EC'); room('br', '#E5ECF8');
  // content: pages pinned up and a writer at a desk
  for (let i = 0; i < 3; i++) P.sheet(-320 + i * 90, -760, 70, 90, (h1(i) - .5) * .2, 1, 430 + i, 4, 1); extra(-300, -470, .52, 2, C.sky, t, .5); cut(-250, -560, 200, 90, 6, C.bark, 435, .6); P.sheet(-150, -575, 80, 30, 0, 1, 436, 2, 1);
  // learning design: phone wireframes on the wall
  for (let i = 0; i < 2; i++) { g().save(); g().translate(120 + i * 120, -760); cut(-40, -70, 80, 140, 12, C.white, 440 + i, .4); g().fillStyle = 'rgba(43,34,56,.35)'; for (let r = 0; r < 3; r++) g().fillRect(-26, -46 + r * 34, 52, 18); g().restore(); }
  person('mentor', { x: 330, y: -470, s: .58, turn: -.4, gaze: [-.8, -.6], expr: 'pleased', armL: states(t, [[0, 'rest'], [wt('m4', 5), 'point']]), armR: 'rest', noShadow: true }, t);
  // product: a road of milestones
  g().strokeStyle = C.coralD; g().lineWidth = 10; g().lineCap = 'round'; const rp = clamp((t - wt('m4', 7) + .2) / .8); g().beginPath(); g().moveTo(-380, -330); g().lineTo(-380 + 320 * Math.max(.25, rp), -330); g().stroke();
  for (let i = 0; i < 4; i++) blob(-380 + i * 100, -330, 18, 18, i * .25 <= Math.max(.25, rp) ? C.coral : '#E5C9C4', 450 + i, .4, 0);
  person('colleague', { x: -150, y: -60, s: .56, turn: -.3, gaze: [-.7, -.7], expr: 'neutral', armL: states(t, [[0, 'rest'], [wt('m4', 7), 'present']]), armR: 'rest', noShadow: true }, t);
  // research: a bar chart, a magnifier and the round window
  for (let i = 0; i < 3; i++) cut(60 + i * 50, -330 - (40 + i * 30), 36, 40 + i * 30, 4, [C.teal, C.lilac, C.sun][i], 460 + i, .4, 0, 0);
  blob(WIN.x, WIN.y, 62, 62, C.white, 470, .3, 0); blob(WIN.x, WIN.y, 52, 52, C.sky, 471, .1, 0); g().fillStyle = C.white; g().fillRect(WIN.x - 4, WIN.y - 52, 8, 104); g().fillRect(WIN.x - 52, WIN.y - 4, 104, 8);
  person('student', { x: 150, y: -60, s: .58, turn: .3, gaze: [.6, -.6], expr: states(t, [[0, 'curious'], [wt('m4', 10), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('m4', 9), 'raise']]), noShadow: true }, t);
  // dim rooms until their word
  for (const r of ['tl', 'tr', 'bl', 'br']) { const [cx, cy] = ROOM[r], d = 1 - lit[r]; if (d > .01) { g().fillStyle = `rgba(43,34,56,${.42 * d})`; g().fillRect(cx - 200, cy - 190, 400, 380); } }
  cut(-460, -470, 920, 30, 4, C.sunD, 480, .8); cut(-20, -880, 40, 880, 4, C.sunD, 481, .8);
  layer(g(), cam, W, FY, 1.3);
  hedge(-1000, 260, 800, 490); flowers(-160, 230, 6, 500, [C.coral, C.lilac, C.sun]); hedge(320, 260, 800, 510, C.mintD, C.leaf);
  return cam;
}

// ───────── 4. a bus shelter: a posting on the board; a doctoral cap lands on "PhD" while a bus goes by
function shelterCam(t) { return handheld(camAt(t, [[TR[3].t0, -60, -120, 1.12], [wt('m5', 5), -40, -100, 1.07], [TR[4].t0 + .2, 30, -100, 1.04]]), t, .7); }
function shelterScene(t) {
  const cam = shelterCam(t);
  P.ground(cam, C.sky, .6); sky('#C8E6EF', true, 420, -1650); skyline(-1500, 13, 600, [C.lilac, '#D5CBEA', C.skyD], -200);
  // the bus passes behind, right to left
  layer(g(), cam, W, FY, .85); const bx = lerp(1500, -2200, seg(t, VO.m5 - .2, VEND('m5') + .6));
  cut(bx - 500, -620, 1000, 470, 40, C.sun, 610, 1); for (let i = 0; i < 5; i++) cut(bx - 440 + i * 180, -580, 140, 150, 12, C.glass, 611 + i, .2, 0, 0); cut(bx - 500, -300, 1000, 40, 4, C.sunD, 617, .3, 0, 0); for (const wx of [-300, 300]) { blob(bx + wx, -150, 60, 60, C.ink, 618, .6, 0); blob(bx + wx, -150, 24, 24, '#9A9AAA', 619, .2, 0); }
  layer(g(), cam, W, FY, 1); pave('#E4D8C4', '#CDBDA2'); cut(-4000, -30, 8000, 40, 0, C.paveD, 0, .3, 0, .3);
  // the shelter: roof, posts, the board with the posting
  cut(-560, -980, 820, 40, 12, C.tealD, 620, 1.2); cut(-540, -940, 24, 940, 6, C.ink, 621, .7); cut(214, -940, 24, 940, 6, C.ink, 622, .7);
  cut(-480, -880, 420, 620, 10, '#F6EEDC', 623, .8);
  cut(300, -1180, 16, 1180, 6, C.ink, 624, .7); blob(308, -1190, 76, 76, C.teal, 625, .9); cut(270, -1230, 76, 50, 12, C.white, 626, .2, 0, 0); for (const wx of [282, 334]) blob(wx, -1176, 10, 10, C.ink, 0, .1, 0);
  const ps = SPR.card(t, VO.m5 - .25);
  if (ps > 0) { g().save(); g().translate(-270, -600); g().rotate(-.03); g().scale(ps, ps); cut(-140, -200, 280, 400, 8, C.white, 630, 1); P.pin(0, -184, C.coral);
    for (let r = 0; r < 4; r++) { g().fillStyle = 'rgba(43,34,56,.38)'; g().fillRect(-100, 20 + r * 34, 200 - (r % 2) * 60, 11); }
    // the role: a flask and a magnifier on "learning scientist"
    const ic = SPR.card(t, wt('m5', 4) - .1); if (ic > 0) { g().save(); g().translate(-40, -90); g().scale(ic, ic); const fl = new Path2D(); fl.moveTo(-16, -60); fl.lineTo(16, -60); fl.lineTo(16, -20); fl.lineTo(50, 50); fl.lineTo(-50, 50); fl.lineTo(-16, -20); fl.closePath(); P.cutPath(fl, C.glass, .3, 0); g().fillStyle = C.teal; g().fillRect(-38, 22, 76, 26); g().restore();
      g().save(); g().translate(66, -80); g().scale(ic, ic); g().strokeStyle = C.ink; g().lineWidth = 9; g().beginPath(); g().arc(0, 0, 30, 0, 6.3); g().stroke(); g().beginPath(); g().moveTo(22, 22); g().lineTo(48, 48); g().stroke(); g().restore(); }
    const st = SPR.card(t, wt('m5', 7) - .05); if (st > 0) { g().save(); g().translate(90, 150); g().rotate(-.3); g().scale(st, st); g().strokeStyle = C.coralD; g().lineWidth = 8; g().beginPath(); g().arc(0, 0, 36, 0, 6.3); g().stroke(); blob(0, 0, 14, 14, C.coralD, 0, .1, 0); g().restore(); }
    g().restore(); }
  cut(-500, -150, 520, 30, 8, C.tealD, 640, .8); cut(-470, -120, 20, 120, 4, C.ink, 641, .5); cut(-30, -120, 20, 120, 4, C.ink, 642, .5);
  const a = person('student', { x: 40, y: 0, s: 1.0, turn: -.45, gaze: t < wt('m5', 9) ? [-.9, -.4] : [-.2, -.7], expr: states(t, [[0, 'curious'], [wt('m5', 9) + .2, 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m5', 1), 'point'], [wt('m5', 6), 'rest']]), armR: states(t, [[0, 'rest'], [wt('m5', 9) + .25, 'raise'], [VEND('m5') + .2, 'rest']]), noShadow: true }, t);
  // the doctoral cap drops onto the student's head on "PhD"
  const cp = SPR.body(t, wt('m5', 9) - .15);
  if (cp > 0) { g().save(); g().translate(a.top[0] + 4, a.top[1] + 48 - 260 * (1 - Math.min(1, cp))); g().rotate(-.08); cut(-58, -16, 116, 48, 14, C.lilacD, 650, .6); const mb = new Path2D(); mb.moveTo(-110, -24); mb.lineTo(0, -62); mb.lineTo(110, -24); mb.lineTo(0, 12); mb.closePath(); P.cutPath(mb, C.ink, .8, 0);
    g().strokeStyle = C.sun; g().lineWidth = 6; g().beginPath(); g().moveTo(0, -24); g().lineTo(84, -10); g().lineTo(90, 50 + Math.sin(t * 6) * 6); g().stroke(); blob(90, 56, 12, 14, C.sun, 651, .3, 0); g().restore(); }
  person('mentor', { x: 360, y: 0, s: .95, turn: -.2, gaze: t < VEND('m5') - .4 ? [.8, -.1] : [-.7, -.3], expr: states(t, [[0, 'neutral'], [wt('m5', 9) + .3, 'pleased']]), armL: 'hold', armR: 'rest', prop: { type: 'book', hand: 'L', color: C.coral }, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1400, 120, 2800, 40, 8, '#BFAF94', 660, 1.1); cut(-1400, 150, 2800, 900, 6, '#8E8F99', 661, .6);
  P.plant(-640, 150, 1.0, 662, C.coral, C.leaf, C.leafD); cut(220, 0, 120, 160, 20, C.tealD, 663, 1); cut(200, -10, 160, 30, 10, C.teal, 664, .8); P.plant(720, 150, .95, 665, C.lilacD, C.leaf, C.leafD);
  return cam;
}

// ───────── 5. a street of three companies, each door with a different posting; the student walks along reading them
const DOORS = [[-240, C.teal, 'round'], [300, C.coral, 'square'], [840, C.sun, 'double']];
function streetX(t) { return keys(t, [[0, -420], [VO.m6 - .2, -420], [wt('m6', 9) + .2, 760]], (u) => u); }
function streetCam(t) { const sx = streetX(t); return handheld({ x: clamp(sx + 120, -200, 760), y: -100, z: 1.04 - .04 * eio(seg(t, wt('m6', 10), VEND('m6') + .5)), r: 0 }, t, .7); }
function streetScene(t) {
  const cam = streetCam(t);
  P.ground(cam, C.sky, .6); sky('#C2E3EE', true, 600, -1700); cloud(-200, -1550, .9, 700); skyline(-1600, 18, 710, ['#D5CBEA', C.skyD, '#E3D9F0'], -300);
  layer(g(), cam, W, FY, 1); pave('#E8DBC5', '#D2C0A2');
  DOORS.forEach(([x, col, kind], i) => {
    const w = 460, top = -1150 + i * 60; cut(x - w / 2, top, w, -top, 8, col, 720 + i * 10, 1.1);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) cut(x - 170 + c * 220, top + 60 + r * 170, 120, 120, 8, C.glass, 721 + i * 10 + r * 2 + c, .3, 0, 0);
    const dc = i === 0 ? C.tealD : i === 1 ? C.coralD : C.sunD;
    if (kind === 'round') { const p = new Path2D(); p.moveTo(x - 90, 0); p.lineTo(x - 90, -480); p.arc(x, -480, 90, Math.PI, 0); p.lineTo(x + 90, 0); p.closePath(); P.cutPath(p, dc, .8, .3); }
    else if (kind === 'square') { cut(x - 100, -560, 200, 560, 4, dc, 730, .8); const aw = new Path2D(); aw.moveTo(x - 180, -620); aw.lineTo(x + 180, -620); aw.lineTo(x + 150, -560); aw.lineTo(x - 150, -560); aw.closePath(); P.cutPath(aw, C.white, .7, 0); for (let k = 0; k < 4; k++) { g().fillStyle = C.coral; g().fillRect(x - 150 + k * 80, -616, 40, 54); } }
    else { cut(x - 130, -540, 126, 540, 4, dc, 735, .8); cut(x + 4, -540, 126, 540, 4, dc, 736, .8); }
    // each door's posting has its own layout
    const s = SPR.card(t, VO.m6 - .1 + i * .35), wig = Math.sin((t - wt('m6', 6)) * 12) * .05 * clamp(1 - Math.abs(t - wt('m6', 6) - .3) * 2);
    if (s > 0) { g().save(); g().translate(x + (kind === 'double' ? -60 : 0), -400); g().rotate(wig + (i - 1) * .03); g().scale(s, s); cut(-56, -76, 112, 152, 6, C.white, 740 + i, .8); g().fillStyle = 'rgba(43,34,56,.4)';
      if (i === 0) for (let r = 0; r < 4; r++) g().fillRect(-38, -52 + r * 30, 76 - (r % 2) * 22, 9);
      else if (i === 1) for (let r = 0; r < 3; r++) { g().strokeStyle = 'rgba(43,34,56,.5)'; g().lineWidth = 4; g().strokeRect(-38, -54 + r * 42, 18, 18); g().fillRect(-12, -50 + r * 42, 50, 9); }
      else { blob(0, -26, 28, 28, C.lilac, 0, .2, 0); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-38, 22, 76, 9); g().fillRect(-38, 44, 50, 9); }
      g().restore(); }
  });
  for (const [ex, ey, wx, wy, i, col, lk] of [[-130, -700, -190, -920, 3, C.sun, .5], [190, -640, 130, -860, 0, C.lilac, -.4], [950, -580, 890, -800, 5, C.coral, -.5]]) { g().save(); g().beginPath(); g().rect(wx, wy, 120, 120); g().clip(); extra(ex, ey, .42, i, col, t, lk); g().restore(); }
  const sx = streetX(t), mv = t > VO.m6 - .2 && t < wt('m6', 9) + .2;
  person('student', { x: sx, y: 40, s: 1.0, turn: mv ? .8 : -.2, walk: mv ? { ph: t * 8.5, amt: 1 } : null, gaze: mv ? [.6, -.5] : [-.3, -.8], expr: states(t, [[0, 'curious'], [wt('m6', 11), 'pleased']]),
    armL: 'rest', armR: mv ? 'rest' : states(t, [[0, 'rest'], [wt('m6', 10), 'raise']]), prop: !mv && t > wt('m6', 10) ? { type: 'paper', hand: 'R' } : null, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1400, 130, 3600, 36, 8, '#BFAF94', 760, 1.1); cut(-1400, 160, 3600, 900, 6, '#8E8F99', 761, .6);
  for (let i = 0; i < 4; i++) { const x = -700 + i * 640; cut(x - 18, -260, 36, 420, 12, C.ink, 770 + i, 1); blob(x, -270, 44, 30, C.sun, 775 + i, .4, 0); }
  P.plant(-260, 160, .9, 780, C.teal, C.leaf, C.leafD); P.plant(1000, 160, .9, 781, C.lilacD, C.leaf, C.leafD);
  return cam;
}

// ───────── 6. the catch: a wall of drawers with no slot that fits the job, and a price tag left blank
function drawersCam(t) { return handheld(camAt(t, [[TR[5].t0, 0, -100, 1.08], [wt('m7', 9), 0, -90, 1.03], [TR[6].t0 + .3, -20, -110, 1.1]]), t, 1.1); }
function drawersScene(t) {
  const cam = drawersCam(t);
  P.ground(cam, '#E4E6EE', .7); layer(g(), cam, W, FY, 1);
  band(-4000, -2600, 8000, 2600, '#E4E6EE', .45); band(-4000, 0, 8000, 2000, '#C9C2B4', .5); g().fillStyle = 'rgba(60,35,15,.12)'; g().fillRect(-4000, 0, 8000, 14);
  cut(160, -1300, 360, 300, 10, C.white, 798, .8); cut(178, -1282, 324, 264, 6, C.sky, 799, .2); cloud(300, -1180, .5, 797);
  blob(-200, -1230, 80, 80, C.white, 796, .8); g().strokeStyle = C.ink; g().lineWidth = 8; g().lineCap = 'round'; g().beginPath(); g().moveTo(-200, -1230); g().lineTo(-200 + Math.sin(t * .8) * 52, -1230 - Math.cos(t * .8) * 52); g().moveTo(-200, -1230); g().lineTo(-170, -1210); g().stroke();
  cut(-470, -1040, 540, 1040, 12, C.bark, 800, 1.2);
  const ICON = ['circle', 'tri', 'square', 'star'];
  const tryA = eo(seg(t, wt('m7', 8) - .1, wt('m7', 8) + .35)), bounce = SPR.body(t, wt('m7', 8) + .35), tryB = eo(seg(t, wt('m7', 10), wt('m7', 11) + .2));
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const x = -440 + c * 170, y = -1010 + r * 250, k = 810 + r * 3 + c;
    const out = (r === 1 && c === 2) ? 30 * Math.sin(clamp(tryA) * Math.PI) : (r === 2 && c === 0) ? 60 * tryB : 0;
    cut(x + 6 + out * .2, y + 6, 148, 230, 6, ['#F2E4CC', '#EADBC0'][(r + c) % 2], k, .5 + out / 60); cut(x + 50, y + 100, 60, 16, 8, C.ink, 0, .3, 0, 0);
    const ic = ICON[(r + c * 3) % 4]; g().fillStyle = [C.teal, C.coral, C.lilacD, C.sunD][(r + c) % 4];
    if (ic === 'circle') { g().beginPath(); g().arc(x + 80, y + 50, 18, 0, 6.3); g().fill(); } else if (ic === 'tri') { g().beginPath(); g().moveTo(x + 80, y + 30); g().lineTo(x + 100, y + 68); g().lineTo(x + 60, y + 68); g().fill(); } else if (ic === 'square') g().fillRect(x + 62, y + 32, 36, 36); else star(x + 80, y + 50, 20, g().fillStyle, 1); }
  // the job's card: tried in a slot that is too small (it bounces back), then a slot that is far too big (it rattles)
  const CARDH = [330, -300];
  if (t > wt('m7', 7)) {
    let x = CARDH[0], y = CARDH[1], rot = 0, s = .9;
    if (t < wt('m7', 10)) { const u = tryA, b = clamp(bounce) * (t > wt('m7', 8) + .35 ? 1 : 0); x = lerp(CARDH[0], -110 + 70, u * (1 - b * .9)); y = lerp(CARDH[1], -700, u * (1 - b * .9)); rot = Math.sin(u * 7) * .1; }
    else { x = lerp(CARDH[0], -360 + 70, tryB); y = lerp(CARDH[1], -480 + 40, tryB); s = lerp(.9, .7, tryB); rot = tryB > .9 ? Math.sin(t * 14) * .14 : 0; }
    g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); cut(-50, -64, 100, 128, 12, C.teal, 840, .8); blob(0, -10, 22, 22, C.white, 841, .2, 0); g().restore();
  }
  // the price tag, left blank, on "no pay figure"
  const pt = SPR.card(t, wt('m7', 14) - .15);
  if (pt > 0) { g().save(); g().translate(250, -930); g().rotate(.12 + Math.sin(t * 2.5) * .08); g().scale(pt, pt); g().strokeStyle = C.ink; g().lineWidth = 4; g().beginPath(); g().moveTo(-60, -120); g().lineTo(-30, -40); g().stroke();
    const tg = new Path2D(); tg.moveTo(-70, -40); tg.lineTo(110, -40); tg.lineTo(110, 60); tg.lineTo(-70, 60); tg.lineTo(-110, 10); tg.closePath(); P.cutPath(tg, C.sun, .8, .2); blob(-80, 10, 10, 10, C.cream, 0, .1, 0);
    g().strokeStyle = 'rgba(43,34,56,.55)'; g().lineWidth = 5; g().setLineDash([14, 10]); g().strokeRect(-40, -14, 130, 46); g().setLineDash([]); g().restore(); }
  person('student', { x: 150, y: 0, s: .96, turn: -.35, gaze: [-.8, -.5], expr: states(t, [[0, 'curious'], [wt('m7', 11), 'unsure']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('m7', 9), 'think']]), noShadow: true }, t);
  person('colleague', { x: 380, y: 0, s: .94, turn: -.4, gaze: t < wt('m7', 13) ? [-.9, -.5] : [-.2, -.9], expr: states(t, [[0, 'neutral'], [wt('m7', 11), 'unsure']]), armL: states(t, [[0, 'rest'], [wt('m7', 7), 'present'], [wt('m7', 12), 'open']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 120, 2600, 50, 14, C.lilacD, 850, 1.2); cut(-1280, 165, 2560, 900, 6, '#6E5C9C', 851, .6);
  P.plant(-620, 120, 1.0, 852, C.coral, C.leaf, C.leafD); P.books(40, 120, .9, 853, [C.teal, C.sun, C.coral]); P.mug(640, 120, .9, C.teal, 854);
  return cam;
}

// ───────── 7. first steps: at a picnic table, a mini-course, three task cards and a critique of an app under a magnifier
function picnicCam(t) { return handheld(camAt(t, [[TR[6].t0, 0, -110, 1.1], [wt('m8', 8), -20, -100, 1.05], [wt('m8', 13), 20, -100, 1.03], [DUR, 40, -130, .97]]), t, .6); }
function picnicScene(t) {
  const cam = picnicCam(t);
  P.ground(cam, '#F6D6A8', .6); sky('#F6D6A8', true, -260, -1300); cloud(300, -1600, .9, 900); skyline(-1500, 14, 910, ['#E8B8A8', '#D8A8B8', '#EBC4A8'], -100);
  layer(g(), cam, W, FY, 1);
  band(-4000, -80, 8000, 2400, '#9FCB8C', .45); for (let i = -4; i < 5; i++) tree(i * 420 + 100, -120, .7, 920 + i, i % 2 ? C.leaf : C.mintD, C.leafD);
  band(-4000, -40, 8000, 2400, '#A9D79A', .45);
  person('student', { x: -60, y: -20, s: 1.0, sit: 1, turn: .1, gaze: t < wt('m8', 12) ? [.3, .6] : [.6, .3], expr: states(t, [[0, 'curious'], [wt('m8', 5), 'pleased'], [wt('m8', 13), 'curious'], [wt('m8', 16), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m8', 2), 'type'], [wt('m8', 9), 'rest']]), armR: states(t, [[0, 'rest'], [wt('m8', 5), 'present'], [wt('m8', 12), 'type'], [VEND('m8') + .3, 'wave']]), noShadow: true }, t);
  person('mentor', { x: 390, y: 0, s: .9, turn: -.4, gaze: [-.8, .3], expr: states(t, [[0, 'neutral'], [wt('m8', 8), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('m8', 13), 'point']]), armR: 'rest', noShadow: true }, t);
  person('colleague', { x: -365, y: 0, s: .9, turn: .4, gaze: [.8, .3], expr: states(t, [[0, 'curious'], [wt('m8', 7), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('m8', 7), 'open']]), noShadow: true }, t);
  // the table
  cut(-460, -200, 920, 40, 12, C.coralD, 930, 1.1); cut(-440, -160, 30, 160, 6, C.bark, 931, .7); cut(410, -160, 30, 160, 6, C.bark, 932, .7); cut(-480, -90, 960, 30, 10, C.coral, 933, .9);
  // a mini-course: a small stack of booklets
  for (let i = 0; i < 3; i++) { const s = SPR.card(t, wt('m8', 5) - .2 + i * .1); if (s > 0) { g().save(); g().translate(-330, -206 - i * 22); g().scale(s, s); cut(-70, -18, 140, 22, 4, [C.teal, C.sun, C.lilac][i], 940 + i, .5, 0, 0); g().restore(); } }
  // interactive tasks: three cards with tick boxes
  for (let i = 0; i < 3; i++) { const s = SPR.card(t, wt('m8', 7) - .15 + i * .12); if (s <= 0) continue; g().save(); g().translate(-190 + i * 92, -250); g().rotate((i - 1) * .12); g().scale(s, s); cut(-38, -50, 76, 100, 8, C.white, 950 + i, .6);
    g().strokeStyle = 'rgba(43,34,56,.5)'; g().lineWidth = 4; g().strokeRect(-24, -30, 20, 20); if (t > wt('m8', 8) + i * .15) check(-14, -22, .5, C.tealD, 10); g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(-24, 4, 48, 8); g().fillRect(-24, 22, 34, 8); g().restore(); }
  // a critique of an app: a paper phone, a magnifier sweeping across, red notes alongside
  const ph = SPR.card(t, wt('m8', 13) - .3);
  if (ph > 0) { g().save(); g().translate(110, -300); g().scale(ph, ph); cut(-55, -95, 110, 190, 16, C.ink, 960, .8); cut(-45, -82, 90, 164, 8, C.white, 961, .2, 0, 0); g().fillStyle = 'rgba(43,34,56,.3)'; for (let r = 0; r < 4; r++) g().fillRect(-32, -64 + r * 36, 64, 18); g().restore();
    const mg = eio(seg(t, wt('m8', 13), wt('m8', 16) + .3)); g().save(); g().translate(lerp(50, 170, mg), lerp(-360, -260, mg)); g().strokeStyle = C.ink; g().lineWidth = 12; g().beginPath(); g().arc(0, 0, 48, 0, 6.3); g().stroke(); g().fillStyle = 'rgba(221,241,246,.45)'; g().fill(); g().lineWidth = 16; g().beginPath(); g().moveTo(34, 34); g().lineTo(80, 80); g().stroke(); g().restore();
    for (let i = 0; i < 3; i++) { const s = SPR.card(t, wt('m8', 14) + i * .2); if (s > 0) { g().save(); g().translate(220, -360 + i * 50); g().scale(s, s); cut(-30, -16, 60, 32, 6, '#FFE3DD', 970 + i, .4, 0, 0); g().fillStyle = ACC.R; g().fillRect(-20, -4, 40, 8); g().restore(); } } }
  layer(g(), cam, W, FY, 1.3);
  hedge(-1100, 250, 800, 980); P.books(-80, 160, .9, 985, [C.sun, C.teal]); flowers(120, 230, 4, 990, [C.coral, C.white]); hedge(420, 250, 800, 995, C.mintD, C.leaf);
  return cam;
}

// ───────── the silent opening title: two strips flip in like screen tiles
function openTitle(t) {
  const out = eo(seg(t, VO.m1 - .5, VO.m1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['Language-learning', 430, C.white, C.teal, -.02, 92], ['technology', 570, C.ink, C.sun, .02, 92]].forEach(([txt, y, ink, bg, rot, sz], i) => {
    const s = SPR.card(t, .12 + i * .16); if (s <= 0) return;
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(Math.max(.01, s), 1); M.font = `800 ${sz}px Jost`; const w = M.measureText(txt).width + 70;
    cut(-w / 2, -sz * .72, w, sz * 1.4, 18, bg, 1000 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { blocks: blocksScene, stage: stageScene, park: parkScene, house: houseScene, shelter: shelterScene, street: streetScene, drawers: drawersScene, picnic: picnicScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function circlePath() { const p = new Path2D(); p.arc(0, 0, 56, 0, 6.3); return p; }
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'cube') P.cube(M, A, B, u, 1);
    else if (tr.kind === 'tiles') P.tiles(M, A, B, u, 6, 10, false);
    else if (tr.kind === 'vblinds') P.blinds(M, A, B, u, 6, true);
    else if (tr.kind === 'window') { const c = houseCam(tr.t0); P.shapeIris(M, A, B, u, circlePath, (WIN.x - c.x) * c.z + W / 2, (WIN.y - c.y) * c.z + FY, c.z, 26); }
    else if (tr.kind === 'whip') whip(M, A, B, u, 1);
    else if (tr.kind === 'peel') P.peel(M, A, B, u, -1);
    else if (tr.kind === 'crumple') P.crumple(M, A, B, u, 1);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .22); P.grain(M, .2);
  if (!POSTER && t < VO.m1) openTitle(t);
  const te = POSTER ? 1 : eo(seg(t, VEND('m8') + .3, VEND('m8') + .9));
  P.QA.capDrawn = 0;
  if (te < .2 && !POSTER) {
    const c = drawCaptionsClean(M, t, CHUNKS, { y: CAPY, qa: capQA }); P.QA.capDrawn = capQA.drawn;
    if (c) P.QA.cap = { ...P.capRect(M, c, 504, CAPY), text: c.text };
  }
  if (te > 0) title(te);
}
function title(a) {
  M.save(); M.globalAlpha = a; M.setTransform(1, 0, 0, 1, 0, 0);
  const k = POSTER ? 1 : SPR.text(a * .6, 0), y0 = 270;
  M.fillStyle = POSTER ? C.cream : 'rgba(251,243,228,.93)'; M.fillRect(0, y0 - 40, W, 560); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 520, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Jost'; M.fillStyle = C.tealD; M.fillText('PATHWAYS · BUILD', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Language-learning', y0 + 145, C.white, C.teal, -.03, 90], ['technology', y0 + 285, C.ink, C.sun, .02, 90]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${sz}px Jost`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .72, w, sz * 1.4, 18); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Jost'; M.fillStyle = C.ink; M.fillText('Also learn basic data skills, and the logic', 540, y0 + 410); M.fillText('of an A/B test: two versions, real users', 540, y0 + 456);
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
for (let i = 0; i < 2; i++) EV.push({ t: .12 + i * .16, type: 'flip', pan: 0 });
EV.push({ t: VO.m1 - .5, type: 'title' });
for (let j = 0; j < 5; j++) EV.push({ t: VO.m1 - .1 + j * .09, type: 'land', pan: -.4 + j * .2 });
for (let j = 0; j < 5; j++) EV.push({ t: wt('m1', 4) - .15 + j * .07, type: 'paper', pan: -.4 + j * .2 });
EV.push({ t: wt('m1', 6) - .1, type: 'lift', pan: 0 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('m1', 8) - .2 + i * (wt('m1', 10) + .4 - wt('m1', 8)) / 4, type: 'step', pan: -.2 + i * .15 });
EV.push({ t: wt('m1', 10) - .05, type: 'pop', pan: .3 });
EV.push({ t: TR[0].t0, type: 'wipe', d: .7, pan: 0 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('m2', 5) - .1 + i * .28, type: 'toss', pan: -.3 }, { t: wt('m2', 5) + .4 + i * .28, type: 'tick', pan: 0 });
EV.push({ t: wt('m2', 11) - .1, type: 'ding', pan: .1 });
EV.push({ t: TR[1].t0, type: 'spin', d: .7, pan: 0 });
for (let k = 0; k < 6; k++) EV.push({ t: VO.m3 + k * (wt('m3', 10) - VO.m3) / 6, type: 'step', pan: -.3 + k * .1 });
EV.push({ t: wt('m3', 5) - .1, type: 'bubble', n: 3, pan: .4 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('m3', 7) - .1 + i * .14, type: 'land', pan: i < 2 ? -.4 : .4 });
EV.push({ t: wt('m3', 13) - .25, type: 'pop', pan: 0 }, { t: wt('m3', 15), type: 'drop', pan: 0 });
EV.push({ t: TR[2].t0, type: 'flip', pan: 0 });
for (const i of [4, 5, 7, 9]) EV.push({ t: wt('m4', i), type: 'blink', pan: i < 7 ? -.2 : .2 });
EV.push({ t: TR[3].t0, type: 'grow', d: .75 });
EV.push({ t: VO.m5 - .2, type: 'pull', d: 1.6 }, { t: VO.m5 - .25, type: 'pop', pan: -.3 }, { t: wt('m5', 7) - .05, type: 'stamp', pan: -.3 }, { t: wt('m5', 9) - .15, type: 'drop', pan: 0 });
EV.push({ t: TR[4].t0, type: 'whip', d: .5 });
for (let k = 0; k < 9; k++) EV.push({ t: VO.m6 - .2 + k * (wt('m6', 9) + .4 - VO.m6) / 9, type: 'step', pan: -.2 + k * .05 });
for (let i = 0; i < 3; i++) EV.push({ t: VO.m6 - .1 + i * .35, type: 'paper', pan: -.3 + i * .3 });
EV.push({ t: wt('m6', 10), type: 'paper', pan: .2 });
EV.push({ t: TR[5].t0, type: 'tear', d: .7, pan: -.3 });
EV.push({ t: wt('m7', 8) - .1, type: 'toss', pan: -.2 }, { t: wt('m7', 8) + .35, type: 'split', pan: -.3 }, { t: wt('m7', 10), type: 'toss', pan: -.3 }, { t: wt('m7', 11) + .2, type: 'wobble', d: .9, pan: -.4 });
EV.push({ t: wt('m7', 14) - .15, type: 'pop', pan: .2 });
EV.push({ t: TR[6].t0, type: 'paper', pan: 0 }, { t: TR[6].t0 + .45, type: 'toss', pan: .4 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('m8', 5) - .2 + i * .1, type: 'land', pan: -.4 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('m8', 7) - .15 + i * .12, type: 'pop', pan: -.1 + i * .1 });
EV.push({ t: wt('m8', 13) - .3, type: 'land', pan: .3 }, { t: wt('m8', 14), type: 'pencil', d: .7, pan: .4 });
EV.push({ t: VEND('m8') + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
