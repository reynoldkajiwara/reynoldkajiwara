// SLS 150, Learning Languages and Communicating Interculturally in a Global Multilingual World (vertical course film,
// 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: one visit to a museum of languages, from the morning lobby to the learning studio at closing time. The lobby holds a
// plain paper sphere and an hourglass; a stone hall holds tablets and reliefs of learning, teaching and use, with a timeline
// set in its floor; a hall of today holds screens and travellers; a portrait gallery shows three generations of one family
// whose speech bubbles shift from one kind of mark to another; a glass case shows one person with one bubble of woven marks;
// a turntable stage turns three small settings to the front; and the studio holds a growing plant and a lamp.
// No real artefacts, maps, flags, emblems or real people; languages appear only as kinds of abstract mark, never words.
// Scene changes, in this order: a push through the lobby doorway, a picture-frame iris, vertical blinds, a fold, a turning
// box, a card flip. The title is shown in silence first; the end title is an opaque panel whose note reads from its first frame.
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

const GAP = { q1: 1.4, q2: .3, q3: .3, q4: .3, q5: .3, q6: .3 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 'q6';
const DUR = +(VEND(LAST) + 2.4).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'lobby', b: 'ancient', kind: 'zoom', t0: VO.q2 - .55, d: .85 },
  { a: 'ancient', b: 'today', kind: 'frame', t0: wt('q2', 17) - .45, d: .8 },
  { a: 'today', b: 'portraits', kind: 'blinds', t0: VO.q3 - .5, d: .8 },
  { a: 'portraits', b: 'case', kind: 'fold', t0: VO.q4 - .5, d: .75 },
  { a: 'case', b: 'turntable', kind: 'cube', t0: VO.q5 - .5, d: .75 },
  { a: 'turntable', b: 'studio', kind: 'flip', t0: VO.q6 - .5, d: .75 },
];
const SCENE_AT = t => { let s = 'lobby'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { marble: '#EFE6D6', marbleD: '#D9CDB8', stone: '#C9BBA3', stoneD: '#A8987E', clay: '#C08A5A', clayD: '#8E6038', floor: '#B9A58A', floorD: '#93806A',
  wood: '#A87148', woodD: '#6E4428', cream: '#F6EEDD', white: '#FFFBF1', ink: '#2B2238', night: '#3C3A5E', glass: 'rgba(200,226,232,.35)',
  terra: '#C8664A', terraD: '#9A4A34', teal: '#2C8B83', tealD: '#1E6660', plum: '#7E4E8C', blue: '#4E6FA8', blueD: '#34507F', sun: '#F2B53A', sunD: '#C98A1E',
  leaf: '#6E9A5A', leafD: '#4E7A44', rose: '#E58A7A', sky: '#CFE3E6', gold: '#D9B26A', wall: '#E7D3B8', wallD: '#CDB594' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  q1: [[3, 4, 3, 3, 2], { 4: ACC.P, 6: ACC.B, 12: ACC.T, 14: ACC.T }],
  q2: [[5, 3, 3, 3, 3, 3], { 7: ACC.T, 8: ACC.T, 10: ACC.T, 13: ACC.B, 15: ACC.P, 19: ACC.P }],
  q3: [[4, 5, 4, 3, 4], { 4: ACC.T, 5: ACC.B, 7: ACC.R, 15: ACC.P, 18: ACC.P, 19: ACC.P }],
  q4: [[5, 4, 2, 3], { 6: ACC.T, 8: ACC.R, 10: ACC.B, 12: ACC.P, 13: ACC.P }],
  q5: [[4, 3, 3, 5], { 6: ACC.B, 9: ACC.T, 14: ACC.P }],
  q6: [[5, 4, 5], { 4: ACC.T, 6: ACC.P, 8: ACC.B, 13: ACC.T }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F', '#D8A47A'];
const HAIR = ['#2A1A14', '#5A3A22', '#1C1310', '#3B3040', '#7A4A2A', '#B8B2BE', '#2A1A14', '#4A3024'];
function extra(x, y, s, i, top, t = 0, look = 0, grey = false) {
  const bob = Math.sin(Math.floor(t * 12) / 12 * 2.4 + i) * 3;
  g().save(); g().translate(x, y + bob); g().scale(s, s);
  blob(0, -150, 94, 150, top, 90 + i, 1); cut(-30, -318, 60, 40, 14, SKIN[i % 8], 92 + i, .4, 0, 0);
  blob(0, -380, 62, 70, SKIN[i % 8], 93 + i, 1); blob(look * 6, -426, 66, 34, grey ? '#C9C2CC' : HAIR[i % 8], 94 + i, .5, 0);
  g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 10, -382, 6.5, 0, 6.3); g().arc(20 + look * 10, -382, 6.5, 0, 6.3); g().fill();
  g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 8, -358, 12, .3, Math.PI - .3); g().stroke();
  g().restore();
}
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round'; g().lineJoin = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else if (kind === 'zig') { g().beginPath(); for (let i = 0; i <= 12; i++) { const xx = x + ww * i / 12; i ? g().lineTo(xx, yy + (i % 2 ? -7 : 7)) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'weave') { if (r % 2) { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy, 4.5, 0, 6.3); g().fill(); } } else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 6, 18, 12); }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
const INK = { dot: 'rgba(122,62,142,.72)', block: 'rgba(52,80,127,.7)', wave: 'rgba(154,74,52,.7)', zig: 'rgba(30,102,96,.7)', weave: 'rgba(43,34,56,.66)' };
function bubble(x, y, s, kind, k = 0, tail = -1, rows = 2, a = 1) {
  if (s <= 0) return; g().save(); g().globalAlpha *= a; g().translate(x, y); g().scale(s, s);
  const tp = new Path2D(); tp.moveTo(-20 * tail, 40); tp.lineTo(-70 * tail, 100); tp.lineTo(30 * tail, 46); tp.closePath(); P.cutPath(tp, C.white, .5, 0);
  blob(0, 0, 120, 70, C.white, k, .6, .2); marks(kind, -76, -18 - (rows - 2) * 14, 152, rows, INK[kind], 30);
  g().restore();
}
function frameBox(x, y, w, h, col = C.gold, k = 0) { cut(x - w / 2 - 18, y - h / 2 - 18, w + 36, h + 36, 6, col, k, .9); cut(x - w / 2, y - h / 2, w, h, 4, '#F3E6CC', k + 1, .2); }
function plinth(x, y, s, k) { g().save(); g().translate(x, y); g().scale(s, s); cut(-90, -260, 180, 260, 6, C.marble, k, .8); cut(-104, -280, 208, 30, 6, C.marbleD, k + 1, .6); g().restore(); }

// ───────── 0. the lobby in the morning: a plain paper sphere (global) and an hourglass (historical); visitors come in
const DOOR = { x: 0, y: -760 };
const lobbyCam = glide('lobby', [0, -130, 1.0], [0, -160, 1.1]);
function lobbyScene(t) {
  const cam = lobbyCam(t);
  P.ground(cam, C.marble, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.wall, .4);
  for (const x of [-460, 460]) { cut(x - 60, -1600, 120, 1560, 10, C.marble, 10 + x, .8); cut(x - 80, -1600, 160, 50, 8, C.marbleD, 12 + x, .6); cut(x - 80, -90, 160, 50, 8, C.marbleD, 14 + x, .6); }
  // the doorway at the back, lit
  const dp = new Path2D(); dp.moveTo(DOOR.x - 170, -420); dp.lineTo(DOOR.x - 170, DOOR.y - 160); dp.arc(DOOR.x, DOOR.y - 160, 170, Math.PI, 0); dp.lineTo(DOOR.x + 170, -420); dp.closePath(); g().fillStyle = '#F7E2B2'; g().fill(dp);
  for (let i = 0; i < 3; i++) cut(DOOR.x - 110 + i * 80, -900, 60, 300, 4, ['#E3C89A', '#D9B98A', '#E3C89A'][i], 0, 0, 0, 0);
  // banners with bubbles of different kinds of mark
  ['dot', 'block', 'wave', 'zig'].forEach((k, i) => { const x = [-330, -150, 150, 330][i]; cut(x - 60, -1300, 120, 220, 6, [C.plum, C.blue, C.terra, C.teal][i], 20 + i, .7, Math.sin(t * 1.5 + i) * .02); g().save(); g().translate(x, -1210); g().scale(.36, .36); bubble(0, 0, 1, k, 24 + i); g().restore(); });
  band(-4000, -420, 8000, 3000, C.floor, .4); for (let i = -8; i < 8; i++) cut(i * 160, -420, 4, 420, 0, C.floorD, 0, 0, 0, 0);
  // the sphere on "global", the hourglass on "historical"
  const gs = SPR.card(t, wt('q1', 6) - .25);
  if (gs > 0) { g().save(); g().translate(-250, -640); g().scale(Math.min(1.06, gs), Math.min(1.06, gs)); cut(-14, 80, 28, 150, 4, C.woodD, 30, .6); cut(-80, 220, 160, 26, 6, C.woodD, 31, .6);
    blob(0, 0, 120, 120, C.sky, 32, .8, .2); g().strokeStyle = 'rgba(30,102,96,.6)'; g().lineWidth = 4; for (let k = -2; k <= 2; k++) { g().beginPath(); g().ellipse(0, k * 40, Math.sqrt(1 - (k * 40 / 120) ** 2) * 120, 10, 0, 0, 6.3); g().stroke(); }
    const r = t * .8; for (let k = 0; k < 3; k++) { g().beginPath(); g().ellipse(0, 0, Math.abs(Math.cos(r + k)) * 120, 120, 0, 0, 6.3); g().stroke(); } g().restore(); }
  const hs = SPR.card(t, wt('q1', 4) - .25);
  if (hs > 0) { g().save(); g().translate(250, -640); g().scale(Math.min(1.06, hs), Math.min(1.06, hs)); cut(-80, -130, 160, 20, 6, C.woodD, 40, .6); cut(-80, 110, 160, 20, 6, C.woodD, 41, .6);
    const sand = seg(t, wt('q1', 4), VEND('q1') + 2); const p1 = new Path2D(); p1.moveTo(-60, -110); p1.lineTo(60, -110); p1.lineTo(6, 0); p1.lineTo(-6, 0); p1.closePath(); g().fillStyle = 'rgba(207,227,230,.7)'; g().fill(p1);
    const p2 = new Path2D(); p2.moveTo(-6, 0); p2.lineTo(6, 0); p2.lineTo(60, 110); p2.lineTo(-60, 110); p2.closePath(); g().fill(p2);
    g().fillStyle = C.sun; g().beginPath(); g().moveTo(-60 * (1 - sand) * .9, -110 + 110 * sand); g().lineTo(60 * (1 - sand) * .9, -110 + 110 * sand); g().lineTo(0, -4); g().fill();
    g().beginPath(); g().moveTo(-60 * sand, 110); g().lineTo(60 * sand, 110); g().lineTo(0, 110 - 80 * sand); g().fill(); g().restore(); }
  // visitors and the two of our cast
  extra(-180, -300, .5, 2, C.blue, t, .3); extra(120, -320, .48, 6, C.rose, t, -.3);
  person('student', { x: -300, y: 30, s: .88, turn: .3, gaze: t < wt('q1', 6) ? [.7, -.5] : [-.4, -.6], expr: states(t, [[0, 'curious'], [wt('q1', 9), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('q1', 6), 'raise']]), armR: 'rest', walk: { ph: t * 3, amt: clamp(1 - seg(t, 1.4, 2.4)) }, noShadow: true }, t);
  person('mentor', { x: 320, y: 30, s: .88, turn: -.3, gaze: [-.6, -.3], expr: states(t, [[0, 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('q1', 10), 'present']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, C.floorD, .35); cut(-680, 80, 300, 110, 30, C.terraD, 50, 1); P.plant(560, 220, .9, 52, C.teal, C.leaf, C.leafD);
  return cam;
}

// ───────── 1. the stone hall: tablets and reliefs of learning, teaching and use; a timeline set in the floor
const FRAME = { x: 300, y: -900, w: 260, h: 320 };
const ancientCam = glide('ancient', [-60, -125, 1.06], [60, -132, 1.03]);
function relief(x, y, s, k, kind) { g().save(); g().translate(x, y); g().scale(s, s); cut(-130, -190, 260, 380, 10, C.stone, k, .7);
  const fig = (fx, arm) => { blob(fx, -40, 34, 60, C.stoneD, 0, .3, 0); blob(fx, -120, 26, 28, C.stoneD, 0, .3, 0); cut(fx + (arm > 0 ? 10 : -60), -70, 50, 12, 4, C.stoneD, 0, .2, arm * .5, 0); };
  if (kind === 0) { fig(0, 1); cut(30, -110, 60, 70, 4, C.clay, 0, .3, 0, 0); }
  if (kind === 1) { fig(-50, 1); fig(60, -1); cut(-20, -170, 90, 50, 4, C.clayD, 0, .3, 0, 0); }
  if (kind === 2) { fig(-55, 1); fig(55, -1); blob(0, 30, 26, 26, C.sun, 0, .3, 0); }
  g().restore(); }
function ancientScene(t) {
  const cam = ancientCam(t);
  P.ground(cam, '#E7D2AE', .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#E1C9A2', .4); for (let r = 0; r < 12; r++) for (let i = -6; i < 6; i++) cut(i * 180 + (r % 2) * 90, -1700 + r * 120, 170, 112, 6, r % 2 ? '#D9C09A' : '#E3CDA8', 0, 0, 0, 0);
  frameBox(FRAME.x, FRAME.y, FRAME.w, FRAME.h, C.gold, 60); g().save(); g().beginPath(); g().rect(FRAME.x - FRAME.w / 2, FRAME.y - FRAME.h / 2, FRAME.w, FRAME.h); g().clip(); band(FRAME.x - 200, FRAME.y - 200, 400, 400, '#D3E2E8', .3); for (let i = 0; i < 2; i++) { cut(FRAME.x - 100 + i * 110, FRAME.y - 120, 90, 70, 6, C.night, 0, .2, 0, 0); marks(i ? 'wave' : 'dot', FRAME.x - 88 + i * 110, FRAME.y - 100, 66, 2, i ? '#F4A28C' : '#F2C86A', 22); } for (let i = 0; i < 3; i++) blob(FRAME.x - 80 + i * 80, FRAME.y + 80, 24, 50, [C.terra, C.sun, C.blue][i], 0, .2, 0); g().restore();
  // three reliefs light in turn: learning, teaching, use
  [[-420, 7], [-170, 8], [70, 10]].forEach(([x, w], i) => { relief(x, -860, .82, 70 + i, i); const on = eo(seg(t, wt('q2', w) - .3, wt('q2', w) + .2)); if (on > 0) { g().save(); g().globalAlpha = .45 * on; g().fillStyle = '#FFE9A8'; g().fillRect(x - 108, -1016, 214, 312); g().restore(); } });
  band(-4000, -420, 8000, 3000, '#C7A87E', .4);
  // tablets on plinths
  for (const [x, k] of [[-330, 80], [330, 82]]) { plinth(x, -360, .7, k); g().save(); g().translate(x, -560); g().rotate((k - 81) * .06); cut(-60, -46, 120, 92, 12, C.clay, k + 5, .6); marks(k > 80 ? 'zig' : 'dot', -42, -22, 84, 3, 'rgba(90,50,20,.6)', 20); g().restore(); }
  // the timeline in the floor lights from the oldest end on "from ancient times"
  const tl = seg(t, wt('q2', 14) - .2, wt('q2', 17) + .2);
  cut(-520, -250, 1040, 26, 8, C.floorD, 90, .4); for (let i = 0; i < 8; i++) { const x = -480 + i * 137; blob(x, -237, 18, 18, tl * 8 > i ? C.sun : C.stoneD, 91 + i, .3, 0); }
  person('mentor', { x: -120, y: 30, s: .88, turn: .25, gaze: t < wt('q2', 14) ? [-.5, -.7] : [.7, -.2], expr: states(t, [[0, 'curious'], [wt('q2', 8), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('q2', 6), 'point'], [wt('q2', 14), 'open']]), noShadow: true }, t);
  person('student', { x: 260, y: 30, s: .86, turn: -.3, gaze: [-.5, -.7], expr: states(t, [[0, 'curious'], [wt('q2', 11), 'pleased']]), armL: 'rest', armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, '#A98A62', .35); for (let i = 0; i < 3; i++) cut(-640 + i * 520, 90, 260, 90, 12, C.stoneD, 95 + i, 1);
  return cam;
}

// ───────── 2. the hall of today: screens with marks, travellers with bags, many bubbles crossing
const todayCam = glide('today', [30, -120, 1.04], [-30, -128, 1.0]);
function todayScene(t) {
  const cam = todayCam(t);
  P.ground(cam, '#DCE8EC', .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#D3E2E8', .4);
  for (let i = 0; i < 4; i++) { const x = -420 + i * 280; cut(x - 110, -1250, 220, 150, 10, C.night, 100 + i, .7); marks(['dot', 'block', 'wave', 'zig'][i], x - 80, -1200, 160, 3, ['#F2C86A', '#9FC5E8', '#F4A28C', '#8FD3C8'][i], 30); }
  band(-4000, -420, 8000, 3000, '#B7C4C8', .4);
  const kinds = ['dot', 'block', 'wave', 'zig', 'weave'];
  [[-420, -300, 2, C.terra], [-200, -330, 5, C.sun], [60, -310, 0, C.blue], [300, -320, 3, C.plum]].forEach(([x, y, i, top], k) => {
    const walk = ((t * 60 + k * 90) % 160) - 80; extra(x + walk, y, .55, i, top, t, k % 2 ? .5 : -.5); cut(x + walk + 40, y - 70, 50, 60, 8, [C.teal, C.terraD, C.leaf, C.blueD][k], 110 + k, .5);
    bubble(x + walk + 10, y - 380 - (k % 2) * 60, .42 * Math.min(1, SPR.card(t, TR[1].t0 + .5 + k * .12)), kinds[k], 120 + k, k % 2 ? 1 : -1);
  });
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, '#8FA0A6', .35); for (let i = 0; i < 4; i++) cut(-700 + i * 400, 60, 260, 130, 20, [C.terra, C.teal, C.sun, C.plum][i], 130 + i, 1);
  return cam;
}

// ───────── 3. the portrait gallery: three generations; the bubbles shift from one kind of mark to another
const portraitCam = glide('portraits', [-40, -122, 1.07], [40, -130, 1.02]);
function portraitsScene(t) {
  const cam = portraitCam(t);
  P.ground(cam, '#E9D7C4', .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#8E4A4A', .35); band(-4000, -1500, 8000, 60, C.gold, .3);
  const gens = [[-330, 5, true, ['dot']], [0, 2, false, ['dot', 'block']], [330, 6, false, ['block']]];
  gens.forEach(([x, i, grey, ks], k) => {
    const on = SPR.card(t, VO.q3 + .2 + k * .35);
    frameBox(x, -1080, 220, 280, C.gold, 140 + k * 3);
    g().save(); g().beginPath(); g().rect(x - 110, -1220, 220, 280); g().clip(); band(x - 110, -1220, 220, 280, ['#C9D6C0', '#D6C9E0', '#F0D6B0'][k], .3); extra(x, -940, .52 - k * .05, i, [C.plum, C.teal, C.sun][k], t, 0, grey); g().restore();
    // under each portrait, its bubble: dots only, then both, then blocks only (shift over about three generations)
    const shift = eio(seg(t, wt('q3', 15) - .2, wt('q3', 19) + .3));
    if (ks.length === 1) bubble(x, -790, .7 * Math.min(1, on), ks[0], 150 + k, -1, 2, k === 2 ? lerp(.35, 1, shift) : lerp(1, .9, shift));
    else { bubble(x - 40, -820, .55 * Math.min(1, on), 'dot', 153, -1, 2, lerp(1, .6, shift)); bubble(x + 40, -760, .55 * Math.min(1, on), 'block', 154, 1); }
  });
  // growth, change, loss: a sprout, an arrow, a bubble that fades
  const s1 = SPR.card(t, wt('q3', 4) - .25), s2 = SPR.card(t, wt('q3', 5) - .25), s3 = SPR.card(t, wt('q3', 7) - .25);
  if (s1 > 0) { g().save(); g().translate(-330, -600); g().scale(Math.min(1.05, s1) * .8, Math.min(1.05, s1) * .8); cut(-6, -60, 12, 70, 4, C.leafD, 0, .3, 0, 0); blob(-26, -60, 26, 14, C.leaf, 160, .3, 0); blob(26, -76, 26, 14, C.leaf, 161, .3, 0); g().restore(); }
  if (s2 > 0) { g().save(); g().translate(0, -620); g().scale(Math.min(1.05, s2) * .8, Math.min(1.05, s2) * .8); cut(-60, -8, 100, 16, 6, C.blue, 0, .3, 0, 0); const p = new Path2D(); p.moveTo(40, -28); p.lineTo(80, 0); p.lineTo(40, 28); p.closePath(); P.cutPath(p, C.blue, .3, 0); g().restore(); }
  if (s3 > 0) { g().save(); g().translate(330, -620); g().globalAlpha = .4 + .6 * Math.abs(Math.sin(t * 2)); g().scale(Math.min(1.05, s3) * .35, Math.min(1.05, s3) * .35); bubble(0, 0, 1, 'dot', 162); g().restore(); }
  band(-4000, -420, 8000, 3000, '#B98E70', .4);
  person('colleague', { x: -300, y: 30, s: .88, turn: .25, gaze: [.3, -.8], expr: states(t, [[0, 'curious'], [wt('q3', 11), 'neutral']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('q3', 11), 'point']]), noShadow: true }, t);
  person('student', { x: 300, y: 30, s: .86, turn: -.25, gaze: [-.3, -.8], expr: states(t, [[0, 'curious'], [wt('q3', 16), 'unsure']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('q3', 16), 'think']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, '#8E6A50', .35); cut(-200, 70, 400, 90, 30, C.terraD, 170, 1); cut(-180, 50, 360, 40, 18, C.terra, 171, .6);
  return cam;
}

// ───────── 4. the glass case: not two monolinguals in one person; one bubble of woven marks
const caseCam = glide('case', [0, -150, 1.02], [0, -128, 1.08]);
function caseScene(t) {
  const cam = caseCam(t);
  P.ground(cam, '#2F2E4A', .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#3C3A5E', .35); blob(0, -1400, 360, 120, 'rgba(255,240,200,.18)', 200, 0, 0);
  // the case: a plinth and glass walls
  cut(-420, -330, 840, 330, 10, C.marbleD, 201, 1); cut(-440, -350, 880, 40, 8, C.marble, 202, .7);
  // two flat cut-outs, one bubble each, slide in and fold away on "not two monolinguals"
  const gone = eio(seg(t, wt('q4', 8) - .1, wt('q4', 11) + .2));
  for (const [sx, kind, k] of [[-1, 'dot', 210], [1, 'block', 212]]) {
    const x = sx * lerp(260, 60, gone), sq = 1 - gone * .9;
    if (sq <= .1) continue; g().save(); g().translate(x, -340); g().scale(sq, 1); g().globalAlpha = 1 - gone * .6;
    blob(0, -150, 70, 130, '#55536E', k, .8, .2); blob(0, -330, 50, 54, '#55536E', k + 1, .8, 0); g().restore();
    bubble(x + sx * 40, -820, .5 * (1 - gone), kind, k + 5, sx);
  }
  // the student stands in the case, one person with one bubble of woven marks
  const me = SPR.body(t, wt('q4', 11) - .1);
  if (me > 0) {
    const a = person('student', { x: 0, y: -330, s: .74 * Math.min(1.04, .7 + me * .3), turn: 0, gaze: [0, -.2], expr: states(t, [[0, 'curious'], [wt('q4', 12), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('q4', 13), 'open']]), noShadow: true }, t);
    bubble(200, -1010, .62 * Math.min(1, SPR.card(t, wt('q4', 12) - .2)), 'weave', 220, 1, 3); void a;
  }
  g().save(); g().fillStyle = 'rgba(200,226,232,.22)'; g().fillRect(-420, -1180, 840, 850); g().strokeStyle = 'rgba(255,255,255,.55)'; g().lineWidth = 6; g().strokeRect(-420, -1180, 840, 850); g().globalAlpha = .35; g().fillStyle = C.white; g().beginPath(); g().moveTo(-380, -1160); g().lineTo(-300, -1160); g().lineTo(-400, -700); g().lineTo(-410, -700); g().fill(); g().restore();
  band(-4000, 0, 8000, 2400, '#2A2940', .4);
  person('mentor', { x: -330, y: 120, s: .9, turn: .4, gaze: [.6, -.6], expr: states(t, [[0, 'neutral'], [wt('q4', 6), 'curious'], [wt('q4', 13), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('q4', 5), 'present']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, '#22213A', .35); cut(360, 120, 300, 80, 20, '#4A4870', 230, 1);
  return cam;
}

// ───────── 5. the turntable stage: three small settings turn to the front: work, family, a park
const turnCam = glide('turntable', [20, -120, 1.05], [-20, -132, 1.01]);
const SETS = [{ w: 6, kind: 'block', back: C.blue, top: C.white }, { w: 9, kind: 'dot', back: C.terra, top: C.plum }, { w: 14, kind: 'wave', back: C.leaf, top: C.sun }];
function setPiece(i, t) {
  const S = SETS[i]; cut(-170, -420, 340, 300, 12, S.back, 300 + i, .6);
  if (i === 0) { cut(-130, -240, 260, 26, 6, C.woodD, 310, .5); cut(-60, -330, 120, 90, 6, C.night, 311, .3); marks('block', -46, -306, 92, 2, '#9FC5E8', 26); }
  if (i === 1) { cut(-130, -230, 260, 26, 6, C.wood, 320, .5); blob(-40, -250, 30, 14, C.white, 321, .3, 0); blob(40, -250, 30, 14, C.white, 322, .3, 0); }
  if (i === 2) { cut(60, -400, 24, 280, 4, C.woodD, 330, .4); blob(72, -400, 110, 80, C.leafD, 331, .4, .2); cut(-140, -200, 180, 20, 6, C.wood, 332, .5); }
  extra(-70, -120, .42, [3, 5, 1][i], S.top, t, .4, i === 1);
}
function turntableScene(t) {
  const cam = turnCam(t);
  P.ground(cam, '#F1DCC0', .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#E4C7A4', .4); for (let i = -6; i < 6; i++) cut(i * 160, -1700, 70, 1300, 0, '#DDBE98', 0, 0, 0, 0);
  // the turn: front set changes on "purposes", "people", "areas of life"
  const turn = SETS.reduce((a, S, i) => i ? a + eio(seg(t, wt('q5', S.w) - .5, wt('q5', S.w) + .1)) : a, 0);
  const ang = i => (i - turn) * 2 * Math.PI / 3;
  band(-4000, -420, 8000, 3000, '#C7A07A', .4);
  g().save(); g().translate(0, -380); g().scale(1, .28); blob(0, 0, 520, 520, C.woodD, 340, .8, .2); blob(0, -40, 500, 500, C.wood, 341, .3, .2); g().restore();
  const order = [0, 1, 2].sort((a, b) => Math.cos(ang(a)) - Math.cos(ang(b)));
  for (const i of order) { const a = ang(i), x = Math.sin(a) * 330, d = Math.cos(a), s = lerp(.55, 1, (d + 1) / 2);
    g().save(); g().translate(x, -330 - (1 - d) * 70); g().scale(s, s); g().globalAlpha = lerp(.55, 1, (d + 1) / 2); setPiece(i, t); g().restore(); }
  // the colleague talks, and his bubble takes the front setting's kind of mark
  const front = Math.round(turn) % 3;
  person('colleague', { x: -380, y: 40, s: .88, turn: .35, gaze: [.7, -.4], talk: t > VO.q5 ? (Math.sin(t * 17) * .5 + .5) * .45 : 0, expr: states(t, [[0, 'neutral'], [wt('q5', 6), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [VO.q5 + .2, 'open']]), noShadow: true }, t);
  const bp = SPR.card(t, front === 0 ? VO.q5 : wt('q5', SETS[front].w) - .1);
  bubble(-240, -840, .75 * Math.min(1, bp), SETS[front].kind, 350 + front, 1);
  person('student', { x: 420, y: 40, s: .86, turn: -.35, gaze: [-.6, -.4], expr: states(t, [[0, 'curious'], [wt('q5', 14), 'pleased']]), armL: 'rest', armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, '#9E7A58', .35); P.chairBacks(-500, 280, 3, 500, 1.0, C.terra, C.terraD, 360);
  return cam;
}

// ───────── 6. the learning studio at closing time: a lamp lights (motivations), a plant grows (abilities)
const studioCam = glide('studio', [-20, -122, 1.07], [20, -134, 1.0]);
function studioScene(t) {
  const cam = studioCam(t);
  P.ground(cam, '#F0D8BC', .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#EAD2B4', .4); cut(-500, -1340, 360, 480, 14, '#8E7AB0', 400, .5); blob(-320, -1180, 60, 60, '#FFD58A', 401, .2, 0); cut(-328, -1340, 16, 480, 3, C.white, 0, 0, 0, 0);
  const endFade = 1 - eo(seg(t, VEND(LAST) - .1, VEND(LAST) + .3));
  g().save(); g().globalAlpha = endFade;
  // a garland of bubbles, each a different kind of mark, on "cultures"
  const gl = seg(t, wt('q6', 13) - .4, wt('q6', 13) + .6);
  g().strokeStyle = 'rgba(43,34,56,.4)'; g().lineWidth = 3; g().beginPath(); g().moveTo(-100, -1000); g().quadraticCurveTo(250, -860, 560, -1000); g().stroke();
  ['dot', 'block', 'wave', 'zig', 'weave'].forEach((k, i) => { if (gl * 5 > i) { const x = -30 + i * 120, y = -970 + Math.sin(i / 4 * Math.PI) * 60; g().save(); g().translate(x, y); g().scale(.3, .3); bubble(0, 0, 1, k, 410 + i); g().restore(); } });
  g().restore();
  band(-4000, -60, 8000, 2400, '#B48A64', .4);
  // the table, the lamp, the plant
  cut(-360, -400, 720, 30, 10, C.woodD, 420, 1); cut(-340, -370, 680, 230, 6, C.wood, 421, .5);
  const lamp = eo(seg(t, wt('q6', 6) - .3, wt('q6', 6) + .3));
  g().save(); g().globalAlpha = .55 * lamp; blob(-200, -520, 150 * lamp, 120 * lamp, '#FFE6A0', 430, 0, 0); g().restore();
  cut(-206, -560, 12, 150, 4, C.ink, 431, .4); const sh = new Path2D(); sh.moveTo(-270, -560); sh.lineTo(-130, -560); sh.lineTo(-170, -640); sh.lineTo(-230, -640); sh.closePath(); P.cutPath(sh, lamp > .5 ? C.sun : C.sunD, .5, 0); cut(-250, -416, 100, 16, 4, C.ink, 432, .3);
  const grow = eio(seg(t, wt('q6', 8) - .3, wt('q6', 8) + .9));
  cut(150, -470, 100, 80, 12, C.terra, 440, .6); for (let i = 0; i < 4; i++) { const L = 40 + grow * 110 * (1 - i * .15); if (L < 45) continue; g().save(); g().translate(200, -470); g().rotate((i - 1.5) * .5); const p = new Path2D(); p.moveTo(0, 0); p.quadraticCurveTo(-26, -L * .5, 0, -L); p.quadraticCurveTo(26, -L * .5, 0, 0); P.cutPath(p, i % 2 ? C.leaf : C.leafD, .4, .2); g().restore(); }
  person('student', { x: -380, y: 30, s: .88, turn: .35, gaze: t < wt('q6', 6) ? [.7, -.3] : [.6, -.6], expr: states(t, [[0, 'curious'], [wt('q6', 6), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('q6', 4), 'present'], [VEND(LAST) + .4, 'wave']]), noShadow: true }, t);
  person('mentor', { x: 390, y: 30, s: .88, turn: -.35, gaze: [-.7, -.4], expr: states(t, [[0, 'pleased']]), armL: states(t, [[0, 'rest'], [wt('q6', 8), 'open']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#8A6244', .35); P.books(-500, 220, .85, 450, [C.teal, C.terra, C.sun]); P.mug(520, 200, .85, C.plum, 452);
  return cam;
}

// ───────── the silent opening title
function openTitle(t) {
  const out = eo(seg(t, VO.q1 - .5, VO.q1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['SLS 150', 380, C.white, C.plum, -.02, 84], ['Learning Languages and', 500, C.ink, C.sun, .02, 52], ['Communicating Interculturally', 590, C.white, C.tealD, -.01, 50], ['in a Global Multilingual World', 680, C.ink, '#F4C7B8', .015, 50]].forEach(([txt, y, ink, bg, rot, sz], i) => {
    const s = SPR.card(t, .12 + i * .12); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540, y + dy); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { lobby: lobbyScene, ancient: ancientScene, today: todayScene, portraits: portraitsScene, case: caseScene, turntable: turntableScene, studio: studioScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const scr = (cam, x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + FY];
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'zoom') { const [x, y] = scr(lobbyCam(tr.t0), DOOR.x, DOOR.y - 60); P.zoomThrough(M, A, B, u, x, y, 8); }
    else if (tr.kind === 'frame') { const c = ancientCam(tr.t0), [x, y] = scr(c, FRAME.x, FRAME.y); P.shapeIris(M, A, B, u, () => { const p = new Path2D(); p.rect(-FRAME.w / 2 * c.z, -FRAME.h / 2 * c.z, FRAME.w * c.z, FRAME.h * c.z); return p; }, x, y, 1, 9); }
    else if (tr.kind === 'blinds') P.blinds(M, A, B, u, 7, true);
    else if (tr.kind === 'fold') P.fold(M, A, B, u);
    else if (tr.kind === 'cube') P.cube(M, A, B, u, -1);
    else if (tr.kind === 'flip') P.flip(M, A, B, u);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .2); P.grain(M, .2);
  if (!POSTER && t < VO.q1) openTitle(t);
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
  const y0 = 220 - (POSTER ? 0 : (1 - eo(a)) * 90), k = POSTER ? 1 : SPR.text(t - TSTART(), 0);
  M.globalAlpha = POSTER ? 1 : Math.min(1, a * 3);
  M.fillStyle = C.cream; M.fillRect(0, y0 - 40, W, 820); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 780, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.plum; M.fillText('COURSES · SLS 150', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Learning Languages and', y0 + 125, C.white, C.plum, -.02, 52], ['Communicating Interculturally', y0 + 220, C.ink, C.sun, .015, 50], ['in a Global Multilingual World', y0 + 315, C.white, C.tealD, -.01, 50]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: cases of second', 'language learning, teaching, use, growth, change', 'and loss around the world, from ancient times', 'to the present.', '', 'To see when SLS 150 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 440 + i * 48));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 150 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 4; i++) EV.push({ t: .12 + i * .12, type: 'pop', pan: -.3 + i * .2 });
EV.push({ t: VO.q1 - .5, type: 'title' });
EV.push({ t: wt('q1', 4) - .25, type: 'pop', pan: .3 }, { t: wt('q1', 6) - .25, type: 'spin', d: .8, pan: -.3 });
for (let i = 0; i < 4; i++) EV.push({ t: .3 + i * .45, type: 'step', pan: -.4 });
EV.push({ t: TR[0].t0, type: 'zoom', d: .85 });
for (const [w, pan] of [[7, -.4], [8, -.1], [10, .1]]) EV.push({ t: wt('q2', w) - .3, type: 'ding', pan });
for (let i = 0; i < 4; i++) EV.push({ t: wt('q2', 14) - .2 + i * .25, type: 'tick', pan: -.4 + i * .25 });
EV.push({ t: TR[1].t0, type: 'wipe', d: .8, pan: .3 });
for (let i = 0; i < 4; i++) EV.push({ t: TR[1].t0 + .5 + i * .12, type: 'bubble', pan: -.4 + i * .25 });
EV.push({ t: TR[2].t0, type: 'flip', d: .8 });
for (const [w, ty, pan] of [[4, 'grow', -.4], [5, 'pop', 0], [7, 'blink', .4]]) EV.push({ t: wt('q3', w) - .25, type: ty, d: .6, pan });
EV.push({ t: TR[3].t0, type: 'paper', pan: 0 });
EV.push({ t: wt('q4', 8) - .1, type: 'paper', pan: 0 }, { t: wt('q4', 11) - .1, type: 'land', pan: 0 }, { t: wt('q4', 12) - .2, type: 'bubble', pan: .3 });
EV.push({ t: TR[4].t0, type: 'whip', d: .75 });
for (const w of [9, 14]) EV.push({ t: wt('q5', w) - .5, type: 'servo', d: .6, pitch: 1, pan: 0 });
EV.push({ t: TR[5].t0, type: 'flip', d: .75 });
EV.push({ t: wt('q6', 6) - .3, type: 'ding', pan: -.3 }, { t: wt('q6', 8) - .3, type: 'grow', d: 1, pan: .3 }, { t: wt('q6', 13) - .4, type: 'pop', pan: .2 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
