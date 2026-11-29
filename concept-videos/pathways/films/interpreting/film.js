// Interpreting in courts, hospitals and communities (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// A neighbour of the translation-localization film (a river town of pages and boats), so this one is about speech in a room
// and has no water: every room is split down the middle into two colour fields, one for each language, and the interpreter
// stands on the seam with a headset. Speech bubbles carry wave marks on one side and dot marks on the other, never words.
// Rooms: a community meeting room with a stopwatch, a room that is half courtroom and half hospital ward, a training booth, a
// courthouse staircase, an oral exam room, a flat at night waiting for the phone, and a community language bank in the morning.
// Scene changes (new to the series in this order): the frame splits along the seam, a turning paper box, a scissor-cut iris
// from the headset, a dealt sheet, a peel from the left corner, falling strips. The title is shown in silence first; the end
// title's note sits on an opaque panel.
import { clamp, lerp, seg, eio, eo, h1, states, onTwos } from './kit/util.js';
import { camAt, handheld, layer, makeCanvas } from './kit/camera.js';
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

// ───────── timing (the gap before i1 holds the silent title)
const GAP = { i1: 1.3, i2: .18, i3: .18, i4: .18, i5: .18, i6: .18, i7: .18 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 'i7';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'meet', b: 'stakes', kind: 'split', t0: VO.i2 - .5, d: .7 },
  { a: 'stakes', b: 'booth', kind: 'cube', t0: VO.i3 - .5, d: .7 },
  { a: 'booth', b: 'stairs', kind: 'scissor', t0: VO.i4 - .5, d: .75 },
  { a: 'stairs', b: 'exam', kind: 'deal', t0: VO.i5 - .5, d: .65 },
  { a: 'exam', b: 'night', kind: 'peel', t0: VO.i6 - .5, d: .75 },
  { a: 'night', b: 'bank', kind: 'strips', t0: VO.i7 - .5, d: .8 },
];
const SCENE_AT = t => { let s = 'meet'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;

// palette: two languages, coral and indigo, each with a light and a deep tone; cream seams, brass, mint for the ward
const C = { cream: '#F6EEDD', coralL: '#F4C2AE', coral: '#E57A5E', coralD: '#B9543E', indL: '#B9C3E6', ind: '#5867A8', indD: '#3A4680', brass: '#D9A441', brassD: '#A9782A',
  ink: '#2B2238', white: '#FFFBF1', wood: '#8A5A36', woodD: '#5E3A22', mint: '#D7EEE2', mintD: '#9CCBB5', stone: '#E6DCCB', stoneD: '#C9BBA3', night: '#2C3058', nightD: '#1E2142', sun: '#F6D873', leaf: '#5E9C6A' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#4E4FA0' };
const CAP = {
  i1: [[2, 4, 4, 4], { 1: ACC.P, 5: ACC.P, 10: ACC.T, 12: ACC.R, 13: ACC.R }],
  i2: [[3, 3, 4, 3], { 1: ACC.T, 3: ACC.T, 5: ACC.R, 9: ACC.P, 12: ACC.P }],
  i3: [[3, 4, 4, 3, 4, 4], { 0: ACC.P, 3: ACC.T, 4: ACC.T, 8: ACC.P, 12: ACC.P, 15: ACC.T, 16: ACC.T, 17: ACC.T, 20: ACC.R, 21: ACC.R }],
  i4: [[4, 5, 3, 4, 3, 4], { 1: ACC.P, 7: ACC.R, 8: ACC.R, 10: ACC.T, 11: ACC.T, 13: ACC.T, 17: ACC.T, 21: ACC.T }],
  i5: [[3, 4, 3, 3], { 0: ACC.P, 5: ACC.R, 6: ACC.R, 7: ACC.T, 11: ACC.P, 12: ACC.P }],
  i6: [[2, 4, 4, 3, 4], { 1: ACC.R, 7: ACC.R, 9: ACC.T, 16: ACC.P }],
  i7: [[2, 4, 4, 3, 3, 3], { 1: ACC.T, 4: ACC.P, 8: ACC.P, 13: ACC.T, 16: ACC.R, 17: ACC.R, 18: ACC.R }],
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
// marks that stand for speech in one language or the other (never words)
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)') {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * 30, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else if (kind === 'tick') { for (let i = 0; i < ww / 20; i++) g().fillRect(x + i * 20, yy - 10 + (i % 3) * 4, 6, 18 - (i % 3) * 4); }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
function bubble(x, y, s, kind, col = C.white, flip = 1, ink) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s * flip, s); blob(0, 0, 90, 56, col, 7, .7); const tl = new Path2D(); tl.moveTo(-30, 40); tl.lineTo(-60, 86); tl.lineTo(6, 48); P.cutPath(tl, col, .3, 0); g().scale(flip, 1); marks(kind, -58, -12, 116, 2, ink); g().restore(); }
// a wall split at x = sx into two colour fields, with a cream seam
function splitWall(L, R, sx = 0, y0 = -3200, h = 3200) { band(-4000, y0, 4000 + sx, h, L, .4); band(sx, y0, 4000, h, R, .4); cut(sx - 6, y0, 12, h, 0, C.cream, 0, .4, 0, 0); }
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function headsetIcon(x, y, s, col = C.ink) { g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().beginPath(); g().arc(0, 0, 42, Math.PI, 0); g().stroke(); cut(-56, -6, 26, 44, 10, col, 0, .3, 0, 0); cut(30, -6, 26, 44, 10, col, 0, .3, 0, 0); g().restore(); }
function card(x, y, s, col, k, draw, rot = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); cut(-90, -80, 180, 160, 12, col, k, .8); draw(); g().restore(); }
// the interpreter always wears a headset (drawn here over the cast's head: a band, two ear cups and a small microphone arm)
function INTERP(t, o = {}) {
  const p = { x: 0, y: 0, s: .96, turn: 0, gaze: [0, -.2], expr: 'neutral', armL: 'rest', armR: 'rest', noShadow: true, ...o }; delete p.prop;
  const a = person('student', p, t), s = p.s, R = (a.head[1] - a.top[1]) / s - 40, hx = a.head[0], hy = a.head[1], tr = p.turn || 0;
  g().save(); g().translate(hx, hy); g().scale(s, s); g().strokeStyle = '#2E3550'; g().lineWidth = 12; g().lineCap = 'round';
  g().beginPath(); g().ellipse(tr * 8, -4, R + 10, R + 12, 0, Math.PI * 1.05, Math.PI * 1.95); g().stroke();
  for (const sd of [-1, 1]) { const ex = sd * (R + 6) + tr * 14; if (sd * tr < -.25) continue; cut(ex - 15, -26, 30, 50, 12, '#2E3550', 0, .4, 0, 0); cut(ex - 8, -18, 16, 34, 8, '#5867A8', 0, 0, 0, 0); }
  const mx = (tr >= 0 ? -1 : 1) * (R + 2) + tr * 14; g().strokeStyle = '#2E3550'; g().lineWidth = 6; g().beginPath(); g().moveTo(mx, 10); g().quadraticCurveTo(mx * .8, R * .7, mx * .35, R * .62); g().stroke(); blob(mx * .35, R * .62, 9, 7, '#2E3550', 0, 0, 0);
  g().restore(); return a;
}

// ───────── 0. a community meeting room split in two colours: speech crosses the seam through the interpreter, in real time
const WATCH = { x: 0, y: -940 };
function meetCam(t) { return handheld(camAt(t, [[0, 0, -120, .98], [VO.i1, 0, -110, 1.0], [wt('i1', 10), 0, -100, 1.04], [TR[0].t0 + .4, 0, -100, 1.07]]), t, .6); }
function meetScene(t) {
  const cam = meetCam(t);
  P.ground(cam, C.cream, .6); layer(g(), cam, W, FY, 1);
  splitWall(C.coralL, C.indL); band(-4000, -40, 8000, 2400, '#D8CBB4', .4);
  // a picture frame on each side and a window on the seam wall
  cut(-470, -1060, 220, 160, 8, C.coralD, 10, .9); cut(-450, -1040, 180, 120, 4, '#F8DCCD', 11, .2); blob(-400, -980, 30, 26, C.coral, 0, .2, 0);
  cut(260, -1060, 220, 160, 8, C.indD, 12, .9); cut(280, -1040, 180, 120, 4, '#DDE3F6', 13, .2); cut(330, -1000, 70, 50, 6, C.ind, 0, .2, 0, 0);
  // the stopwatch on the seam: its hand races on "in real time"
  const rt = seg(t, wt('i1', 11) - .2, VEND('i1') + .3), sw = SPR.card(t, VO.i1 + .1);
  if (sw > 0) { g().save(); g().translate(WATCH.x, WATCH.y); g().scale(sw, sw); cut(-16, -150, 32, 40, 8, C.brassD, 20, .6); blob(0, 0, 110, 110, C.brass, 21, 1, 0); blob(0, 0, 92, 92, C.white, 22, .2, 0);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g().fillStyle = C.ink; g().fillRect(Math.sin(a) * 76 - 3, -Math.cos(a) * 76 - 3, 6, 6); }
    const a = t * .8 + rt * 9; g().strokeStyle = ACC.R; g().lineWidth = 6; g().lineCap = 'round'; g().beginPath(); g().moveTo(0, 0); g().lineTo(Math.sin(a) * 72, -Math.cos(a) * 72); g().stroke(); blob(0, 0, 10, 10, C.ink, 0, 0, 0); g().restore(); }
  // bubbles: the left speaker (waves, coral), into the interpreter, out to the right (dots, indigo); then back the other way
  const L1 = SPR.card(t, wt('i1', 2) - .2) * (1 - seg(t, wt('i1', 6), wt('i1', 6) + .3)), R1 = SPR.card(t, wt('i1', 7) - .2) * (1 - seg(t, wt('i1', 11) - .1, wt('i1', 11) + .2));
  bubble(-330, -740, L1 * .9, 'wave', C.white, 1, C.coralD); bubble(330, -740, R1 * .9, 'dot', C.white, -1, C.indD);
  // in real time: small bubbles flick back and forth
  if (t > wt('i1', 11) - .1 && t < VEND('i1') + .6) { const k = Math.floor((t - wt('i1', 11)) * 3) % 2; bubble(k ? 300 : -300, -760, .55, k ? 'dot' : 'wave', C.white, k ? -1 : 1, k ? C.indD : C.coralD); }
  person('colleague', { x: -390, y: 0, s: .96, turn: .45, gaze: [.8, -.2], talk: t > wt('i1', 2) - .2 && t < wt('i1', 6) ? (Math.sin(t * 20) * .5 + .5) : 0, expr: states(t, [[0, 'neutral'], [wt('i1', 3), 'curious']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('i1', 2), 'open'], [wt('i1', 7), 'rest']]), noShadow: true }, t);
  INTERP(t, { turn: t < wt('i1', 6) ? -.3 : t < wt('i1', 11) ? .3 : 0, gaze: t < wt('i1', 6) ? [-.8, -.1] : [.8, -.1], talk: t > wt('i1', 7) && t < wt('i1', 10) ? (Math.sin(t * 22) * .5 + .5) : 0, expr: states(t, [[0, 'curious'], [wt('i1', 8), 'neutral']]) });
  person('mentor', { x: 390, y: 0, s: .94, turn: -.45, gaze: [-.8, -.2], expr: states(t, [[0, 'neutral'], [wt('i1', 9), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('i1', 10), 'open']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  // the round table between them
  blob(0, 200, 640, 110, C.wood, 30, 1.2); blob(0, 180, 620, 90, '#A67148', 31, .3); P.mug(-300, 160, .9, C.coral, 32); P.mug(250, 160, .9, C.ind, 33); P.sheet(0, 170, 180, 90, .05, 1, 34, 3, 1);
  return cam;
}

// ───────── 1. half courtroom, half hospital ward: a gavel on "verdict", a chart on "diagnosis"
function stakesCam(t) { return handheld(camAt(t, [[TR[0].t0, 0, -110, 1.06], [wt('i2', 5), 0, -100, 1.03], [TR[1].t0 + .3, 0, -120, 1.07]]), t, .6); }
function stakesScene(t) {
  const cam = stakesCam(t);
  P.ground(cam, C.cream, .6); layer(g(), cam, W, FY, 1);
  // the court: dark panelling, a high bench, a judge
  band(-4000, -3200, 4000, 3200, '#B88A5E', .4); for (let i = -10; i < 0; i++) cut(i * 130 + 10, -1300, 110, 1300, 6, '#A8784E', 0, .4, 0, 0);
  band(-4000, -40, 4000, 2400, '#7A5434', .4);
  // the ward: mint walls, a window, a monitor and a bed
  band(0, -3200, 4000, 3200, C.mint, .4); band(0, -40, 4000, 2400, '#CFE2D8', .4); cut(-6, -3200, 12, 5600, 0, C.cream, 0, .4, 0, 0);
  extra(-330, -520, .72, 2, '#2A2430', t, .3);
  cut(-560, -560, 520, 560, 10, C.woodD, 40, 1.1); cut(-560, -580, 520, 40, 8, C.wood, 41, .8); cut(-360, -440, 120, 90, 50, C.brass, 0, .3, 0, 0);
  // the gavel strikes on "verdict"
  const gv = seg(t, wt('i2', 9) - .35, wt('i2', 9)), hit = t > wt('i2', 9) && t < wt('i2', 9) + .5;
  g().save(); g().translate(-160, -600); g().rotate(lerp(-.9, 0, eio(gv)) - (hit ? 0 : 0)); cut(-10, -150, 20, 150, 6, C.woodD, 42, .6); cut(-50, -190, 100, 50, 12, C.wood, 43, .8); g().restore();
  if (hit) { const u = (t - wt('i2', 9)) / .5; g().strokeStyle = `rgba(217,164,65,${1 - u})`; g().lineWidth = 6; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .45; g().beginPath(); g().moveTo(-160 + Math.cos(a) * 40, -600 + Math.sin(a) * 40); g().lineTo(-160 + Math.cos(a) * (60 + 60 * u), -600 + Math.sin(a) * (60 + 60 * u)); g().stroke(); } }
  // heart monitor
  cut(120, -1080, 260, 170, 14, C.ink, 50, 1); g().save(); g().beginPath(); g().rect(140, -1060, 220, 130); g().clip(); g().strokeStyle = '#7FE0A6'; g().lineWidth = 5; g().beginPath();
  for (let i = 0; i <= 60; i++) { const x = 140 + i * 220 / 60, ph = (i / 60 * 3 + t * 1.2) % 1; const y = -995 - (ph > .45 && ph < .5 ? 50 : ph > .5 && ph < .55 ? -30 : 0); i ? g().lineTo(x, y) : g().moveTo(x, y); } g().stroke(); g().restore();
  // the bed with a patient
  cut(120, -330, 420, 60, 14, C.white, 60, 1); cut(120, -270, 420, 40, 8, C.mintD, 61, .6); cut(130, -230, 20, 230, 6, '#9AA0B5', 0, .5, 0, 0); cut(500, -230, 20, 230, 6, '#9AA0B5', 0, .5, 0, 0);
  blob(200, -360, 70, 40, C.white, 62, .5, 0); blob(200, -400, 44, 46, SKIN[4], 63, .6, 0); blob(340, -350, 150, 40, '#A9CFE0', 64, .6, .2);
  // the chart on "diagnosis"
  card(380, -700, SPR.card(t, wt('i2', 12) - .25) * .8, C.white, 65, () => { cut(-14, -50, 28, 70, 4, ACC.R, 0, .2, 0, 0); cut(-35, -29, 70, 28, 4, ACC.R, 0, .2, 0, 0); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-60, 40, 120, 9); }, .05);
  // the interpreter on the seam; a red mark wobbles on "mistake"
  const mk = SPR.card(t, wt('i2', 5) - .15) * (1 - seg(t, wt('i2', 8), wt('i2', 8) + .3));
  if (mk > 0) { g().save(); g().translate(0, -820); g().scale(mk, mk); g().rotate(Math.sin(t * 18) * .1); g().strokeStyle = ACC.R; g().lineWidth = 14; g().lineCap = 'round'; g().beginPath(); g().moveTo(-34, -34); g().lineTo(34, 34); g().moveTo(34, -34); g().lineTo(-34, 34); g().stroke(); g().restore(); }
  INTERP(t, { turn: t < wt('i2', 3) ? -.35 : t < wt('i2', 9) + .3 ? (t < wt('i2', 9) - .4 ? .35 : -.35) : .35, gaze: t < wt('i2', 3) ? [-.8, -.3] : t < wt('i2', 9) - .4 ? [.8, -.3] : t < wt('i2', 9) + .3 ? [-.8, -.4] : [.8, -.4], expr: states(t, [[0, 'neutral'], [wt('i2', 5), 'unsure'], [wt('i2', 12) + .3, 'neutral']]) });
  person('mentor', { x: 420, y: 10, s: .9, turn: -.4, gaze: [-.8, .3], expr: states(t, [[0, 'neutral'], [wt('i2', 12), 'curious']]), armL: states(t, [[0, 'rest'], [wt('i2', 12), 'present']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 110, 1300, 50, 12, C.woodD, 70, 1.2); cut(-1300, 150, 1300, 600, 6, '#6A4428', 71, .6); for (let i = 0; i < 4; i++) cut(-1180 + i * 290, 170, 240, 180, 12, '#7A5434', 0, .4, 0, 0);
  cut(0, 110, 1300, 50, 12, '#9AA0B5', 72, 1.2); P.plant(380, 150, .9, 73, C.mintD, '#4E9A6B', '#357A52');
  return cam;
}

// ───────── 2. a training booth: both languages full; the technique practised in a booth; a degree that does not teach it
function boothCam(t) { return handheld(camAt(t, [[TR[1].t0, -20, -110, 1.07], [wt('i3', 9), 0, -100, 1.03], [wt('i3', 17), 20, -100, 1.02], [TR[2].t0 + .3, 0, -110, 1.06]]), t, .6); }
const HS = { x: 0, y: -440 };
function boothScene(t) {
  const cam = boothCam(t);
  P.ground(cam, C.cream, .6); layer(g(), cam, W, FY, 1);
  splitWall('#F1D7C8', '#D6DCF0'); band(-4000, -40, 8000, 2400, '#CFC3B0', .4);
  // both languages, near-native: two tall bars fill to the top
  const bl = eio(seg(t, wt('i3', 4) - .2, wt('i3', 6) + .3));
  for (const [x, col, colD] of [[-470, C.coral, C.coralD], [-380, C.ind, C.indD]]) { cut(x - 30, -1060, 60, 600, 30, C.white, 100 + x, .8); const h = 560 * bl; cut(x - 22, -480 - h, 44, h, 22, col, 0, .3, 0, 0); }
  // the booth: a frame with glass; console in front
  cut(-260, -1060, 520, 30, 8, C.ink, 110, 1); cut(-260, -1060, 24, 1060, 8, C.ink, 111, 1); cut(236, -1060, 24, 1060, 8, C.ink, 112, 1);
  // sound lines on the glass while she practises
  const pr = t > wt('i3', 9) - .2 && t < wt('i3', 15);
  INTERP(t, { x: 0, y: 0, s: .94, turn: 0, gaze: t < wt('i3', 9) ? [-.3, -.6] : [0, .3], talk: pr ? (Math.sin(t * 21) * .5 + .5) : 0, expr: states(t, [[0, 'curious'], [wt('i3', 9), 'neutral'], [wt('i3', 21), 'unsure']]), armL: states(t, [[0, 'rest'], [wt('i3', 10), 'think']]), armR: 'rest' });
  g().save(); g().globalAlpha = .22; g().fillStyle = '#CFE6F2'; g().fillRect(-236, -1030, 472, 880); g().restore(); g().strokeStyle = 'rgba(255,255,255,.6)'; g().lineWidth = 8; g().beginPath(); g().moveTo(-200, -1000); g().lineTo(-120, -1000); g().moveTo(-200, -960); g().lineTo(-160, -960); g().stroke();
  if (pr) { const u = (t * 1.3) % 1; for (let i = 0; i < 3; i++) { g().strokeStyle = `rgba(88,103,168,${.6 * (1 - ((u + i / 3) % 1))})`; g().lineWidth = 6; g().beginPath(); g().arc(0, -470, 90 + ((u + i / 3) % 1) * 140, -2.6, -.5); g().stroke(); } }
  cut(-280, -150, 560, 44, 10, C.woodD, 120, 1.2); cut(-280, -106, 560, 106, 6, C.wood, 121, .8); for (let i = 0; i < 5; i++) blob(-200 + i * 100, -128, 12, 12, [C.coral, C.brass, '#7FE0A6', C.ind, C.coral][i], 0, .2, 0);
  // the trainer outside the booth with notes
  person('mentor', { x: 410, y: 10, s: .9, turn: -.4, gaze: t < wt('i3', 17) ? [-.8, -.3] : [.3, -.8], expr: states(t, [[0, 'neutral'], [wt('i3', 14), 'pleased'], [wt('i3', 19), 'neutral']]), armL: 'hold', prop: { type: 'paper', hand: 'L' }, armR: states(t, [[0, 'rest'], [wt('i3', 16), 'point'], [wt('i3', 22), 'rest']]), noShadow: true }, t);
  // the degree card, and the headset beside it struck through: the degree does not teach the technique
  card(390, -920, SPR.card(t, wt('i3', 16) - .25) * .75, '#FFF6DE', 130, () => { blob(44, 34, 24, 24, C.brass, 0, .2, 0); g().fillStyle = 'rgba(43,34,56,.4)'; for (let i = 0; i < 3; i++) g().fillRect(-66, -50 + i * 28, 110 - i * 22, 9); });
  const no = SPR.card(t, wt('i3', 21) - .2);
  if (no > 0) { g().save(); g().translate(390, -720); g().scale(no * .75, no * .75); blob(0, 0, 66, 66, C.white, 131, .6, 0); headsetIcon(0, 8, .8, C.indD); g().strokeStyle = ACC.R; g().lineWidth = 10; g().lineCap = 'round'; g().beginPath(); g().moveTo(-46, 46); g().lineTo(46, -46); g().stroke(); g().restore(); }
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-700, 260, 2, 360, 1.1, C.coral, C.coralD, 140); P.chairBacks(420, 260, 2, 360, 1.1, C.ind, C.indD, 145); P.books(-50, 150, .8, 150, [C.coral, C.ind, C.brass]);
  return cam;
}

// ───────── 3. a courthouse staircase: the first tier's four requirements appear on the first landing
function stairsCam(t) { const u = seg(t, TR[2].t0, TR[3].t0 + .3); return handheld({ x: lerp(-40, 40, u), y: lerp(-100, -140, u), z: lerp(1.09, 1.03, eio(u)), r: 0 }, t, .6); }   // one long slow move, never at rest
function stairsScene(t) {
  const cam = stairsCam(t);
  P.ground(cam, C.stone, .6); layer(g(), cam, W, FY, .9);
  band(-4000, -3200, 8000, 3200, '#EDE4D3', .4);
  for (let i = -3; i < 4; i++) { const x = i * 330; cut(x - 60, -1700, 120, 1700, 10, C.stoneD, 200 + i, .8); cut(x - 80, -1720, 160, 50, 6, C.stone, 210 + i, .6); for (let k = 0; k < 4; k++) cut(x - 46 + k * 26, -1640, 12, 1600, 6, '#BDAE94', 0, 0, 0, 0); }
  splitWall('rgba(244,194,174,.35)', 'rgba(185,195,230,.35)', 0, -2600, 900);
  layer(g(), cam, W, FY, 1);
  // the staircase rising to the right
  for (let k = 0; k < 8; k++) { const y = -k * 70; cut(-120 + k * 80, y - 70, 1400, 74, 4, k % 2 ? '#DCCFB8' : '#D3C4AA', 220 + k, .8); }
  band(-4000, -40, 4000, 2400, '#CDBFA6', .4);
  // a plaque on the first landing: one dot for the first tier (no number)
  cut(-470, -560, 150, 110, 10, C.brass, 230, .8); blob(-395, -505, 16, 16, C.ink, 0, .2, 0); for (let i = 1; i < 4; i++) blob(-395 + i * 0, -505, 0, 0, C.ink, 0, 0, 0);
  // the four requirements, each on its word
  const r = k => SPR.card(t, k - .25) * .82;
  card(-330, -890, r(wt('i4', 11)), C.white, 240, () => { cut(-70, -60, 140, 26, 6, C.coral, 0, .2, 0, 0); for (let i = 0; i < 12; i++) { const on = i === 5 || i === 6; cut(-66 + (i % 4) * 34, -24 + Math.floor(i / 4) * 30, 26, 22, 4, on ? C.coral : '#EDE6D8', 0, .2, 0, 0); } }, -.06);
  card(-110, -900, r(wt('i4', 15)), C.white, 241, () => { g().fillStyle = 'rgba(43,34,56,.45)'; for (let i = 0; i < 4; i++) g().fillRect(-64, -50 + i * 28, 128 - (i % 2) * 34, 9); P.pencil(30, 50, -.5, .5); }, .04);
  card(120, -890, r(wt('i4', 18)), C.white, 242, () => { g().strokeStyle = C.brassD; g().lineWidth = 7; g().lineCap = 'round'; g().beginPath(); g().moveTo(0, -56); g().lineTo(0, 46); g().moveTo(-56, -36); g().lineTo(56, -36); g().moveTo(-36, 46); g().lineTo(36, 46); g().stroke(); for (const s of [-1, 1]) { g().beginPath(); g().moveTo(s * 56, -36); g().lineTo(s * 40, 6); g().lineTo(s * 72, 6); g().closePath(); g().stroke(); } }, -.04);
  card(340, -900, r(wt('i4', 22)), C.white, 243, () => { cut(-60, -40, 110, 76, 8, C.indL, 0, .2, 0, 0); blob(-30, -6, 16, 18, SKIN[2], 0, 0, 0); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-6, -16, 46, 8); g().fillRect(-6, 4, 34, 8); g().strokeStyle = C.ink; g().lineWidth = 8; g().beginPath(); g().arc(20, 22, 30, 0, 6.3); g().stroke(); g().lineWidth = 12; g().beginPath(); g().moveTo(42, 44); g().lineTo(66, 68); g().stroke(); }, .05);
  // checks as each is met
  for (const [x, w] of [[-330, 12], [-110, 16], [120, 19], [340, 23]]) check(x + 60, -960, SPR.card(t, wt('i4', w) + .35) * .7);
  INTERP(t, { x: -250, y: 0, s: .94, turn: .3, gaze: [.6, -.7], expr: states(t, [[0, 'curious'], [wt('i4', 13), 'neutral'], [wt('i4', 22), 'pleased']]), armR: states(t, [[0, 'rest'], [wt('i4', 7), 'point'], [wt('i4', 10), 'rest']]) });
  person('colleague', { x: 300, y: -280, s: .9, turn: -.4, gaze: [-.7, .2], expr: states(t, [[0, 'neutral'], [wt('i4', 21), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('i4', 9), 'open']]), armR: 'hold', prop: { type: 'book', hand: 'R' }, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 100, 8000, 2400, '#B9AA8E', .4); for (let i = -3; i < 4; i++) cut(i * 330 - 60, 120, 120, 500, 10, C.stoneD, 250 + i, 1); P.plant(-500, 170, 1, 260, C.coral, '#4E9A6B', '#357A52'); P.plant(520, 170, 1, 261, C.ind, '#4E9A6B', '#357A52');
  return cam;
}

// ───────── 4. the oral exam room: speaking into a microphone lifts her up the tiers; a medal for medical certification
function examCam(t) { return handheld(camAt(t, [[TR[3].t0, 20, -120, 1.06], [wt('i5', 6), 0, -110, 1.03], [TR[4].t0 + .3, -20, -120, 1.06]]), t, .6); }
function examScene(t) {
  const cam = examCam(t);
  P.ground(cam, C.cream, .6); layer(g(), cam, W, FY, 1);
  splitWall('#F0CDBE', '#CBD3EE'); band(-4000, -40, 8000, 2400, '#D2C6B2', .4);
  // the examiners' table on the left
  extra(-420, -150, .74, 0, C.indD, t, .4); extra(-230, -150, .74, 6, C.coralD, t, .4);
  cut(-560, -260, 480, 34, 10, C.ink, 300, 1.1); cut(-540, -226, 440, 226, 6, '#4A4C58', 301, .6); P.sheet(-420, -280, 110, 50, -.05, 1, 302, 2, 1);
  // the microphone on a stand, and her speech in both kinds of marks
  cut(120, -420, 10, 420, 4, '#6B6B78', 310, .7); g().save(); g().translate(125, -436); g().rotate(-.5); blob(0, 0, 16, 24, '#3E3E48', 311, .6, 0); g().restore();
  const sp = t > wt('i5', 0) - .1 && t < wt('i5', 4); if (sp) { const k = Math.floor((t - wt('i5', 0)) * 3) % 2; bubble(-60, -760, .7, k ? 'dot' : 'wave', C.white, -1, k ? C.indD : C.coralD); }
  // the tier board: four rows of discs, lighting row by row on "higher tiers"
  cut(-520, -1120, 300, 500, 14, C.woodD, 320, 1); cut(-504, -1104, 268, 468, 8, '#C99A64', 321, .3);
  const up = seg(t, wt('i5', 5) - .2, wt('i5', 6) + .7);
  for (let r = 0; r < 4; r++) { const lit = r === 0 || up * 3 > r - .5 + 0; for (let c = 0; c <= r; c++) blob(-450 + c * 56, -700 - r * 110, 22, 22, lit ? [C.brass, C.coral, C.ind, ACC.T][r] : 'rgba(255,251,241,.6)', 0, .3, 0); }
  // the medal for national certification drops in on its ribbon, on the right of the seam
  const md = SPR.card(t, wt('i5', 11) - .25);
  if (md > 0) { g().save(); g().translate(300, lerp(-1500, -900, clamp(md))); cut(-14, -220, 28, 200, 4, ACC.R, 330, .5); cut(-30, -40, 60, 30, 6, C.brassD, 331, .4); blob(0, 30, 56, 56, C.brass, 332, .8, 0); cut(-10, 4, 20, 52, 3, C.white, 0, 0, 0, 0); cut(-26, 20, 52, 20, 3, C.white, 0, 0, 0, 0); g().restore(); }
  INTERP(t, { x: -10, y: 0, s: .94, turn: t < wt('i5', 5) ? -.25 : (t < wt('i5', 9) ? -.3 : .3), gaze: t < wt('i5', 5) ? [-.7, -.2] : [-.7, -.7], talk: sp ? (Math.sin(t * 22) * .5 + .5) : 0, expr: states(t, [[0, 'neutral'], [wt('i5', 6), 'pleased']]), armR: states(t, [[0, 'rest'], [wt('i5', 6), 'raise'], [wt('i5', 9), 'rest']]) });
  person('mentor', { x: 380, y: 10, s: .9, turn: -.3, gaze: t < wt('i5', 10) ? [-.6, -.2] : [-.3, -.9], expr: states(t, [[0, 'curious'], [wt('i5', 12), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('i5', 11), 'raise']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-560, 260, 2, 330, 1.1, C.ind, C.indD, 340); P.mug(200, 150, .9, C.coral, 345); P.books(480, 150, .9, 346, [C.ind, C.brass]);
  return cam;
}

// ───────── 5. the catch: a flat at night; a calendar with a few lit days, a jar filling unevenly, the phone that may ring
function nightCam(t) { const u = seg(t, TR[4].t0, TR[5].t0 + .3); return handheld({ x: lerp(30, -30, u), y: lerp(-120, -100, u), z: lerp(1.03, 1.1, u), r: 0 }, t, .7); }   // a slow push in, never at rest
function nightScene(t) {
  const cam = nightCam(t);
  P.ground(cam, C.night, .6); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#3A3F6E', .35); band(-4000, -40, 8000, 2400, '#2E2A40', .4);
  // the window: moon and a few lit windows across the street
  cut(-520, -1120, 380, 460, 14, C.nightD, 400, 1); band(-500, -1100, 340, 420, '#232650', .2); blob(-240, -1010, 40, 40, '#F3E8B8', 401, .2, 0);
  for (let i = 0; i < 6; i++) cut(-480 + i * 52, -820 + (i % 2) * 40, 34, 160, 4, '#1A1C3C', 0, 0, 0, 0); for (let i = 0; i < 5; i++) if (h1(i * 3) > .4) cut(-470 + i * 52 + 8, -790, 12, 14, 2, '#F6D873', 0, 0, 0, 0);
  cut(-520, -680, 380, 20, 6, C.nightD, 402, .6);
  // the calendar: only some days lit, one by one, on "freelance"
  cut(120, -1130, 380, 330, 12, C.white, 410, .9); cut(120, -1130, 380, 50, 10, C.coral, 411, .3);
  const fl = seg(t, wt('i6', 7) - .2, wt('i6', 7) + 1.2);
  for (let i = 0; i < 20; i++) { const x = 140 + (i % 5) * 72, y = -1060 + Math.floor(i / 5) * 62, pick = [1, 7, 8, 14, 18].indexOf(i); cut(x, y, 60, 50, 6, pick >= 0 && fl * 5 > pick ? C.brass : '#E9E1D2', 0, .2, 0, 0); }
  // the jar: coins drop in uneven lumps on "income depends"
  const jf = seg(t, wt('i6', 9) - .2, wt('i6', 12) + .4), lev = [0, .15, .15, .45, .5, .5, .8][Math.floor(jf * 6.99)];
  cut(260, -620, 160, 200, 30, 'rgba(220,235,245,.5)', 420, .5); cut(270, -440 - 170 * lev, 140, 170 * lev, 20, C.brass, 0, .2, 0, 0); cut(250, -640, 180, 30, 10, C.indL, 421, .4);
  // the sofa: she waits, and the phone on the side table rings on "called"
  cut(-470, -480, 600, 300, 50, C.indD, 430, 1.1); cut(-500, -220, 660, 160, 40, C.ind, 431, 1);
  const ring = t > wt('i6', 16) - .15;
  person('student', { x: -170, y: -60, s: .9, sit: 1, turn: ring ? .35 : 0, gaze: ring ? [.8, .3] : [-.5, -.5], expr: states(t, [[0, 'neutral'], [wt('i6', 9), 'unsure'], [wt('i6', 16), 'curious']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('i6', 16) + .3, 'point']]), noShadow: true }, t);
  cut(-540, -260, 90, 220, 30, C.ind, 432, 1); cut(130, -260, 90, 220, 30, C.ind, 433, 1);
  cut(250, -300, 200, 24, 6, C.wood, 440, 1); cut(270, -276, 16, 276, 4, C.woodD, 0, .4, 0, 0); cut(414, -276, 16, 276, 4, C.woodD, 0, .4, 0, 0);
  const sh = ring ? Math.sin(t * 60) * 5 : 0; cut(300 + sh, -336, 90, 36, 10, C.ink, 441, .6); cut(310 + sh, -330, 70, 22, 6, ring ? '#7FE0A6' : '#3A3F6E', 0, .2, 0, 0);
  if (ring) { const u = ((t - wt('i6', 16)) * 1.6) % 1; g().strokeStyle = `rgba(246,216,115,${1 - u})`; g().lineWidth = 6; for (const s of [-1, 1]) { g().beginPath(); g().arc(345, -330, 50 + u * 60, s > 0 ? -1 : Math.PI - .4 + .4, s > 0 ? .1 - .4 + .4 : Math.PI + 1); g().stroke(); } }
  layer(g(), cam, W, FY, 1.3);
  blob(0, 260, 700, 120, '#4A3F66', 450, 1, .3); blob(0, 240, 600, 80, '#5A4E78', 451, .3, .2); P.mug(-380, 160, .9, C.coral, 452); P.plant(420, 170, .9, 453, C.coralD, '#3E7A54', '#2C5C3E');
  return cam;
}

// ───────── 6. first steps: a community language bank in the morning; two gauges for two languages; she signs up to volunteer
function bankCam(t) { return handheld(camAt(t, [[TR[5].t0, 0, -120, 1.1], [wt('i7', 10), -10, -110, 1.04], [DUR, 20, -140, .98]]), t, .6); }
function bankScene(t) {
  const cam = bankCam(t);
  P.ground(cam, C.cream, .6); layer(g(), cam, W, FY, 1);
  splitWall('#F8DCA8', '#F8DCA8'); band(-4000, -40, 8000, 2400, '#D8C8A8', .4);
  // a big window of morning light, high on the right
  cut(160, -1520, 360, 360, 18, C.wood, 500, .8); band(176, -1504, 328, 328, '#CDE8F0', .2); blob(420, -1420, 50, 50, C.sun, 501, .2, 0);
  // the noticeboard of many bubbles, many kinds of marks: many languages, no words
  cut(-520, -1120, 620, 420, 14, C.woodD, 510, 1.1); cut(-504, -1104, 588, 388, 8, '#C99A64', 511, .3);
  const kinds = ['wave', 'dot', 'block', 'tick'], cols = [C.coral, C.ind, ACC.T, C.brass, '#8E6AA8', '#E0583E'];
  // as the end title comes in, the noticeboard's bubbles fade so the note is not read over them
  const nb = seg(t, VO.i7 - .2, wt('i7', 13) + .5), endFade = 1 - eo(seg(t, VEND(LAST) + .05, VEND(LAST) + .5));
  g().save(); g().globalAlpha = endFade;
  for (let i = 0; i < 9; i++) { if (nb * 9 <= i) continue; const x = -430 + (i % 3) * 190, y = -1040 + Math.floor(i / 3) * 120; g().save(); g().translate(x + 50, y + 40); g().rotate((h1(i) - .5) * .12); blob(0, 0, 76, 44, i % 2 ? C.white : '#FFF1CC', 520 + i, .5, 0); marks(kinds[i % 4], -50, -8, 100, 2, cols[i % 6]); g().restore(); }
  g().restore();
  // two gauges on a stand: proficiency in each language, needles settling honestly at different levels
  const gz = SPR.card(t, wt('i7', 4) - .25);
  if (gz > 0) for (const [k, x, col, v] of [[0, 230, C.coral, .82], [1, 420, C.ind, .64]]) { g().save(); g().translate(x, -560); g().scale(gz, gz); blob(0, 0, 84, 84, C.white, 530 + k, .9, 0); g().strokeStyle = col; g().lineWidth = 12; g().beginPath(); g().arc(0, 10, 60, Math.PI * 1.1, Math.PI * 1.9); g().stroke();
    const need = SPR.body(t, wt('i7', 8) - .1 + k * .2), a = Math.PI * 1.1 + Math.PI * .8 * lerp(.1, v, clamp(need, 0, 1.3)); g().strokeStyle = C.ink; g().lineWidth = 7; g().lineCap = 'round'; g().beginPath(); g().moveTo(0, 10); g().lineTo(Math.cos(a) * 54, 10 + Math.sin(a) * 54); g().stroke(); blob(0, 10, 9, 9, C.ink, 0, 0, 0); g().restore(); }
  cut(320, -470, 14, 470, 6, C.woodD, 540, .7);
  // the sign-up table: a volunteer with a clipboard; she joins on "volunteer"
  extra(-420, -40, .78, 4, ACC.T, t, .5);
  cut(-560, -260, 420, 30, 10, C.coralD, 550, 1); cut(-540, -230, 380, 230, 6, C.coral, 551, .6); P.sheet(-430, -290, 120, 60, .05, 1, 552, 2, 1);
  const jn = SPR.body(t, wt('i7', 13) - .3);
  INTERP(t, { x: lerp(60, -50, clamp(jn)), y: 0, s: .94, turn: t < wt('i7', 13) ? .35 : -.4, gaze: t < wt('i7', 13) ? [.8, -.4] : [-.8, -.3], expr: states(t, [[0, 'curious'], [wt('i7', 10), 'neutral'], [wt('i7', 14), 'pleased']]), walk: { ph: t * 9, amt: clamp(1 - Math.abs(jn - .5) * 2) }, armL: states(t, [[0, 'rest'], [wt('i7', 14), 'present'], [VEND(LAST) + .3, 'wave']]), armR: 'rest', prop: null });
  person('colleague', { x: 330, y: 10, s: .94, turn: -.3, gaze: [-.7, -.3], expr: states(t, [[0, 'neutral'], [wt('i7', 6), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('i7', 4), 'raise'], [wt('i7', 11), 'rest']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-620, 260, 2, 360, 1.1, C.ind, C.indD, 560); P.plant(500, 160, 1, 565, C.coral, '#4E9A6B', '#357A52'); P.books(150, 150, .85, 566, [C.coral, C.ind, C.brass]);
  return cam;
}

// ───────── the silent opening title: one strip in each language colour, meeting at the seam
function openTitle(t) {
  const out = eo(seg(t, VO.i1 - .5, VO.i1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['Interpreting', 410, C.white, C.coralD, -.02, 96, -1], ['in courts, hospitals', 540, C.white, C.indD, .02, 64, 1], ['and communities', 636, C.ink, C.cream, -.01, 64, -1]].forEach(([txt, y, ink, bg, rot, sz, dir], i) => {
    const s = SPR.card(t, .12 + i * .14); if (s <= 0) return; const dx = (1 - Math.min(1, s)) * 300 * dir;
    M.save(); M.translate(540 + dx, y); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { meet: meetScene, stakes: stakesScene, booth: boothScene, stairs: stairsScene, exam: examScene, night: nightScene, bank: bankScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'split') P.split(M, A, B, u);
    else if (tr.kind === 'cube') P.cube(M, A, B, u, 1);
    else if (tr.kind === 'scissor') { const c = boothCam(tr.t0); P.scissorIris(M, A, B, u, (HS.x - c.x) * c.z + W / 2, (HS.y - c.y) * c.z + FY, 30); }
    else if (tr.kind === 'deal') P.deal(M, A, B, u, -1);
    else if (tr.kind === 'peel') P.peel(M, A, B, u, -1);
    else if (tr.kind === 'strips') P.strips(M, A, B, u, 9, 5);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .22); P.grain(M, .2);
  if (!POSTER && t < VO.i1) openTitle(t);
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
  // an opaque panel: the note never sits over the noticeboard behind it
  M.fillStyle = POSTER ? C.cream : 'rgba(246,238,221,.97)'; M.fillRect(0, y0 - 40, W, 720); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 680, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.coralD; M.fillText('PATHWAYS · SERVE', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Interpreting', y0 + 140, C.white, C.coralD, -.03, 90], ['in courts, hospitals', y0 + 262, C.white, C.indD, .02, 60], ['and communities', y0 + 352, C.ink, '#F8DCA8', -.01, 60]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 32px Fraunces'; M.fillStyle = C.ink;
  ['In Hawaiʻi: court tiers run from Registered', 'up to Certified Master. Pacific Gateway Center’s', 'Hawaiʻi Language Bank works in more', 'than 35 languages.'].forEach((s, i) => M.fillText(s, 540, y0 + 470 + i * 44));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .14, type: 'pop', pan: i === 1 ? .3 : -.3 });
EV.push({ t: VO.i1 - .5, type: 'title' }, { t: .2, type: 'dive', d: 2.2 });
EV.push({ t: VO.i1 + .1, type: 'pop', pan: 0 }, { t: wt('i1', 2) - .2, type: 'bubble', n: 2, pan: -.4 }, { t: wt('i1', 7) - .2, type: 'bubble', n: 2, pan: .4 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('i1', 11) + i * .33, type: 'tick', pan: i % 2 ? .3 : -.3 });
EV.push({ t: TR[0].t0, type: 'split', d: .7 });
EV.push({ t: wt('i2', 5) - .15, type: 'wobble', d: .6, pan: 0 }, { t: wt('i2', 9), type: 'stamp', pan: -.4 }, { t: wt('i2', 12) - .25, type: 'pop', pan: .4 });
EV.push({ t: TR[1].t0, type: 'wipe', d: .7, pan: 0 });
EV.push({ t: wt('i3', 4) - .2, type: 'lift', pan: -.4 }, { t: wt('i3', 16) - .25, type: 'pop', pan: .4 }, { t: wt('i3', 21) - .2, type: 'snip', pan: .4 });
EV.push({ t: TR[2].t0, type: 'snip', pan: 0 });
for (const w of [10, 14, 17, 21]) EV.push({ t: wt('i4', w) - .25, type: 'land', pan: -.3 + w * .03 }, { t: wt('i4', w) + .35, type: 'tick', pan: 0 });
EV.push({ t: TR[3].t0, type: 'paper', pan: 0 });
EV.push({ t: wt('i5', 0) - .1, type: 'bubble', n: 3, pan: -.2 }); for (let r = 1; r < 4; r++) EV.push({ t: wt('i5', 5) - .2 + r * .3, type: 'pop', pan: .3 }); EV.push({ t: wt('i5', 11) - .25, type: 'drop', pan: .2 });
EV.push({ t: TR[4].t0, type: 'tear', d: .75, pan: -.3 });
for (let i = 0; i < 5; i++) EV.push({ t: wt('i6', 7) - .2 + i * .24, type: 'tick', pan: .3 }); for (const k of [1, 3, 6]) EV.push({ t: wt('i6', 9) - .2 + k * (wt('i6', 12) + .6 - wt('i6', 9)) / 7, type: 'land', pan: .3 }); EV.push({ t: wt('i6', 16) - .15, type: 'ring', pan: .3 });
EV.push({ t: TR[5].t0, type: 'whip', d: .8 });
EV.push({ t: wt('i7', 4) - .25, type: 'pop', pan: .3 }, { t: wt('i7', 8) - .1, type: 'servo', d: .5, pitch: 1.2, pan: .3 }, { t: wt('i7', 13) - .3, type: 'step', pan: -.2 });
EV.push({ t: VEND(LAST) + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
