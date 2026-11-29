// Career English teaching abroad (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// A neighbour of the teach-abroad-programs film, so it avoids that film's desk, globe, map pin and dawn: this one is a working
// life in one academy building at night (staff room, classroom, staircase, front desk, practicum room, university hall, a visa
// office and a home desk), and its scene changes are new to the series: paper blinds, a roll-up blind, a door that opens into
// the next room, a diagonal peel, snipped strips falling away, vertical blinds and a torn wipe.
// The title is shown once, in silence, before the first line, so no on-screen words repeat the caption under them.
// Floor low in frame, a near layer across the bottom third, captions in a fixed slot above the cast (drawCaptionsClean).
import { clamp, lerp, seg, eio, eo, h1, keys, states, onTwos } from './kit/util.js';
import { camAt, handheld, layer, makeCanvas, tornWipe } from './kit/camera.js';
import { buildChunks, drawCaptionsClean } from './kit/captions.js';
import * as P from './kit/paper.js';

const W = innerWidth, H = innerHeight, FY = 1540;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const M = cv.getContext('2d');
await document.fonts.load('800 80px Fraunces'); await document.fonts.load('600 40px Fraunces');
const DURS = await (await fetch('vo/dur.json')).json(), WORDS = await (await fetch('vo/words.json')).json(), LINES = await (await fetch('vo/lines.json')).json();
const POSTER = new URLSearchParams(location.search).has('poster');
P.init(W, H, FY);
const { cut, blob, band, label, tag, tape, SPR } = P;
const g = () => P.g;

// ───────── timing (the gap before e1 holds the silent title)
const GAP = { e1: 1.45, e2: .35, e3: .4, e4: .4, e5: .4, e6: .4, e7: .5, e8: .45 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const DUR = +(VEND('e8') + 2.6).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'staff', b: 'class', kind: 'blinds', t0: VO.e2 - .5, d: .7 },
  { a: 'class', b: 'stairs', kind: 'roll', t0: VO.e3 - .5, d: .7 },
  { a: 'stairs', b: 'desk', kind: 'door', t0: VO.e4 - .55, d: .75 },
  { a: 'desk', b: 'practicum', kind: 'peel', t0: VO.e5 - .5, d: .75 },
  { a: 'practicum', b: 'uni', kind: 'strips', t0: VO.e6 - .5, d: .75 },
  { a: 'uni', b: 'visa', kind: 'vblinds', t0: VO.e7 - .5, d: .7 },
  { a: 'visa', b: 'home', kind: 'torn', t0: VO.e8 - .5, d: .7 },
];
const SCENE_AT = t => { let s = 'staff'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;

// palette: night indigo, lamp amber, coral, sea green, plum, cream, ink
const C = { cream: '#F4EAD5', night: '#2F3A66', nightD: '#222B4E', amber: '#F2B84B', amberD: '#C98E2A', coral: '#E8705A', coralD: '#B9503F', sea: '#3D9A8B', seaD: '#2A7064',
  plum: '#7E4E8C', plumD: '#5C3768', ink: '#2B2238', white: '#FFFBF1', sky: '#C9DCEC', sand: '#E9D7B5', sandD: '#C9B48D', wood: '#9A6A44', woodD: '#744C2E', mint: '#CFE7DC', pink: '#F2B6B0' };
const ACC = { R: '#C8402B', T: '#1E7A72', P: '#7E4E8C' };
const CAP = {
  e1: [[3, 3, 4], { 2: ACC.T, 5: ACC.R, 8: ACC.P, 9: ACC.P }],
  e2: [[4, 3, 2, 2, 3], { 1: ACC.T, 3: ACC.T, 8: ACC.R, 9: ACC.P, 10: ACC.P, 12: ACC.R, 13: ACC.R }],
  e3: [[3, 2, 2, 2, 4], { 5: ACC.T, 6: ACC.T, 7: ACC.R, 8: ACC.R, 10: ACC.P, 12: ACC.P }],
  e4: [[3, 4, 4], { 5: ACC.R, 6: ACC.R, 9: ACC.T, 10: ACC.T }],
  e5: [[3, 2, 3, 3, 3, 3], { 3: ACC.P, 4: ACC.P, 8: ACC.R, 12: ACC.R, 15: ACC.T }],
  e6: [[3, 4, 2, 3, 3], { 1: ACC.P, 6: ACC.R, 8: ACC.T, 9: ACC.P, 10: ACC.P, 11: ACC.P, 13: ACC.T, 14: ACC.T }],
  e7: [[2, 3, 5, 3, 3], { 1: ACC.R, 3: ACC.R, 7: ACC.P, 9: ACC.P, 14: ACC.R, 15: ACC.R }],
  e8: [[2, 3, 3, 5, 3], { 1: ACC.T, 4: ACC.R, 6: ACC.R, 11: ACC.P, 12: ACC.P, 15: ACC.T }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
function wall(col, floor) { band(-3500, -2600, 7000, 2600, col, .5); band(-3500, 0, 7000, 2000, floor, .5); g().fillStyle = 'rgba(60,35,15,.12)'; g().fillRect(-3500, 0, 7000, 14); }
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F'];
// grown-up extras (learners, staff in a queue): a body, a head, a collar; seen from the front, feet at (x, y)
function adult(x, y, s, skin, top, k = 0, t = 0, look = 0, tie = null, hair = '#2A1A14') {
  const bob = Math.sin(Math.floor(t * 12) / 12 * 2.4 + k) * 3;
  g().save(); g().translate(x, y + bob); g().scale(s, s);
  blob(0, -150, 96, 150, top, 90 + k, 1); if (tie) { cut(-12, -290, 24, 120, 6, tie, 91 + k, .4, 0, 0); }
  cut(-34, -318, 68, 40, 14, skin, 92 + k, .4, 0, 0);
  blob(0, -380, 64, 72, skin, 93 + k, 1); blob(0, -424, 66, 36, hair, 94 + k, .5, 0);
  g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 8, -382, 6.5, 0, 6.3); g().arc(20 + look * 8, -382, 6.5, 0, 6.3); g().fill();
  g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 6, -356, 12, .3, Math.PI - .3); g().stroke();
  g().restore();
}
function lamp(x, y, s, k) { g().save(); g().translate(x, y); g().scale(s, s); g().fillStyle = 'rgba(255,214,140,.18)'; g().beginPath(); g().moveTo(-40, 40); g().lineTo(-220, 420); g().lineTo(220, 420); g().lineTo(40, 40); g().fill(); cut(-6, -200, 12, 200, 4, C.ink, k, .3, 0, 0); cut(-70, 0, 140, 50, [30, 30, 4, 4], C.amber, k + 1, .8); g().restore(); }
function windowNight(x, y, w, h, k) { cut(x, y, w, h, 8, C.wood, k, 1); cut(x + 16, y + 16, w - 32, h - 32, 4, C.nightD, k + 1, .3); g().fillStyle = 'rgba(255,240,200,.85)'; for (let i = 0; i < 5; i++) { const px = x + 40 + h1(k + i) * (w - 80), py = y + 40 + h1(k + i * 3) * (h - 80); g().beginPath(); g().arc(px, py, 3 + 2 * h1(i + k), 0, 6.3); g().fill(); } cut(x + w / 2 - 6, y + 16, 12, h - 32, 2, C.wood, k + 2, .2, 0, 0); }

// ───────── 0. the staff room: a lanyard goes on, the wall calendar keeps turning past one year
function staffCam(t) { return handheld(camAt(t, [[0, 0, -120, 1.16], [VO.e1, 0, -90, 1.1], [wt('e1', 6), 120, -80, 1.06], [TR[0].t0 + .3, 160, -80, 1.1]]), t, .6); }
function staffScene(t) {
  const cam = staffCam(t);
  P.ground(cam, '#E3E0EA', .7); layer(g(), cam, W, FY, 1); wall('#E3E0EA', C.sandD);
  windowNight(-560, -1040, 300, 380, 1);
  // lockers
  for (let i = 0; i < 4; i++) { cut(-200 + i * 150, -620, 140, 620, 6, [C.sea, C.seaD][i % 2], 10 + i, .9); cut(-200 + i * 150 + 100, -340, 16, 70, 6, C.ink, 20 + i, .3, 0, 0); for (let v = 0; v < 3; v++) cut(-200 + i * 150 + 30, -580 + v * 22, 80, 8, 3, 'rgba(0,0,0,.18)', 0, 0, 0, 0); }
  // the calendar: pages keep flipping well past twelve; a dot is added for each new year
  const cx = 180, cy = -870, flip = Math.max(0, t - VO.e1 - .2), page = Math.floor(flip * 10), sub = flip * 10 - page;
  cut(cx - 170, cy - 150, 340, 300, 10, C.white, 30, 1.1); cut(cx - 170, cy - 150, 340, 70, [10, 10, 0, 0], C.coral, 31, .4, 0, 0);
  const grid = (pg, ox, oy) => { for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) cut(ox - 140 + c * 48, oy - 56 + r * 46, 36, 34, 4, (r * 6 + c + pg * 5) % 9 === 0 ? C.amber : '#E8DFCF', 0, 0, 0, 0); };
  grid(page, cx, cy);
  if (flip > 0 && sub < .5) { const k = 1 - sub * 2; g().save(); g().translate(cx, cy - 80); g().scale(1, k); cut(-170, 0, 340, 230, 10, C.white, 33, .9); grid(page - 1, 0, 24); g().fillStyle = `rgba(40,25,10,${.25 * (1 - k)})`; g().fillRect(-170, 0, 340, 230); g().restore(); }
  const years = Math.min(4, Math.floor(page / 12) + (flip > 0 ? 1 : 0));
  for (let i = 0; i < 4; i++) { const on = i < years; cut(cx - 90 + i * 60 - 14, cy + 170, 28, 28, 14, on ? C.sea : 'rgba(43,34,56,.12)', 40 + i, on ? .5 : 0, 0, 0); }
  for (let i = 0; i < 2; i++) { g().fillStyle = C.ink; g().beginPath(); g().arc(cx - 80 + i * 160, cy - 150, 10, 0, 6.3); g().fill(); }
  // the student hangs up a coat and puts on the staff lanyard (a job, not a visit)
  const lan = SPR.card(t, wt('e1', 5) - .3);
  const a = person('student', { x: keys(t, [[0, 760], [VO.e1 + .1, 760], [VO.e1 + 1.2, 220]]), y: 0, s: 1.04, turn: t < VO.e1 + 1.2 && t > VO.e1 + .1 ? -.85 : keys(t, [[0, .3], [VO.e1 + 1.3, .3], [wt('e1', 7), -.1]]),
    walk: t > VO.e1 + .1 && t < VO.e1 + 1.2 ? { ph: t * 8, amt: 1 } : null, gaze: t > wt('e1', 7) ? [.6, -.6] : [.2, -.1],
    expr: states(t, [[0, 'neutral'], [wt('e1', 5), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e1', 4) - .2, 'raise'], [wt('e1', 6), 'rest']]), noShadow: true }, t);
  if (lan > 0) { g().save(); g().translate(a.head[0], a.head[1] + 100); g().scale(lan, lan); g().strokeStyle = C.coral; g().lineWidth = 6; g().beginPath(); g().moveTo(-34, -6); g().lineTo(0, 120); g().lineTo(34, -6); g().stroke(); cut(-36, 112, 72, 92, 8, C.white, 50, .5, 0, 0); cut(-24, 126, 48, 34, 6, C.sky, 51, 0, 0, 0); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-24, 172, 48, 7); g().fillRect(-24, 186, 32, 7); g().restore(); }
  person('colleague', { x: -330, y: 0, s: 1.02, turn: .3, gaze: [.7, -.2], expr: 'pleased', armL: 'rest', armR: states(t, [[0, 'rest'], [VO.e1 + 1.3, 'wave'], [wt('e1', 6), 'rest']]), prop: { type: 'book', hand: 'L', color: C.amber }, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1200, 100, 2600, 50, 14, C.wood, 60, 1.2); cut(-1180, 145, 2560, 900, 6, C.woodD, 61, .6);
  P.mug(-300, 100, 1, C.coral, 62); P.books(160, 100, .9, 63, [C.night, C.amber, C.sea]); P.plant(760, 100, 1.05, 64, C.plum, '#4E9A6B', '#357A52'); P.mug(-760, 100, .9, C.sea, 65);
  return cam;
}

// ───────── 1. one classroom, three kinds of class: children, university students, working adults
const KIDS = [0, 1, 2, 3], UNI = [4, 5, 6], ADU = [0, 3, 5];
function classCam(t) { return handheld(camAt(t, [[TR[0].t0, -60, -70, 1.08], [wt('e2', 7), -20, -70, 1.04], [TR[1].t0 + .3, 0, -90, 1.06]]), t, .6); }
function classScene(t) {
  const cam = classCam(t);
  P.ground(cam, '#F1E7D4', .7); layer(g(), cam, W, FY, 1); wall('#F1E7D4', C.wood);
  // board: the lesson plan writes itself on "plan", then a task drawn for each class
  cut(-560, -1000, 640, 400, 12, '#3F5E4E', 1, 1.1); cut(-580, -610, 680, 22, 6, C.woodD, 2, .6, 0, 0);
  const pl = clamp((t - wt('e2', 1)) / 1.2); g().fillStyle = 'rgba(255,253,240,.75)';
  for (let i = 0; i < 5; i++) { const f = clamp(pl * 5 - i); if (f > 0) g().fillRect(-520, -940 + i * 62, (i % 2 ? 380 : 520) * f, 12); }
  // lesson plan sheet on the teacher's desk
  P.sheet(330, -830, 230, 290, .05, SPR.card(t, wt('e2', 1) - .2), 4, 6, pl);
  // three groups of learners take turns: each rises like a pop-up page on its word, the last group sinks
  const gK = SPR.body(t, wt('e2', 8) - .25) * (1 - SPR.card(t, wt('e2', 9) - .2)), gU = SPR.body(t, wt('e2', 9) - .2) * (1 - SPR.card(t, wt('e2', 12) - .2)), gA = SPR.body(t, wt('e2', 12) - .2);
  g().save(); g().beginPath(); g().rect(-3000, -3000, 6000, 3004); g().clip();
  if (gK > 0) KIDS.forEach((s, i) => P.child(-470 + i * 200, 260 - 260 * gK, .95, SKIN[s], [C.coral, C.amber, C.sea, C.plum][i], i, t, .4));
  if (gU > 0) UNI.forEach((s, i) => adult(-430 + i * 250, 300 - 300 * gU, .8, SKIN[s], [C.sky, C.pink, C.mint][i], 10 + i, t, .4, null, ['#2A1A14', '#5A3A22', '#1C1310'][i]));
  if (gA > 0) ADU.forEach((s, i) => adult(-430 + i * 250, 300 - 300 * gA, .82, SKIN[s], [C.night, '#55505E', C.plumD][i], 20 + i, t, .4, [C.coral, C.amber, C.sea][i], ['#3B3040', '#1C1310', '#8E8199'][i]));
  g().restore();
  person('student', { x: 350, y: 0, s: 1.04, turn: -.35, gaze: t < wt('e2', 7) ? [-.4, -.6] : [-.8, .2], expr: states(t, [[0, 'curious'], [wt('e2', 4), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('e2', 1), 'point'], [wt('e2', 6), 'open']]), armR: 'rest', talk: t > wt('e2', 7) ? .6 : 0, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-820, 250, 5, 360, 1.1, C.coral, C.coralD, 70);
  return cam;
}

// ───────── 2. the staircase: senior teacher, teacher trainer, director of studies (one step and one sign of each, no words)
const STEP = [[-560, 0], [-200, -170], [160, -340], [520, -510]];
function stairsCam(t) {
  const k = keys(t, [[0, 0], [wt('e3', 5) - .1, 0], [wt('e3', 5) + .5, 1], [wt('e3', 7) - .1, 1], [wt('e3', 7) + .5, 2], [wt('e3', 10) - .1, 2], [wt('e3', 10) + .5, 3]]);
  const sx = lerp(-420, 400, k / 3), sy = lerp(-60, -560, k / 3);
  return handheld({ x: sx, y: sy, z: lerp(1.0, 1.04, seg(t, TR[1].t0, TR[2].t0 - .4)) + lerp(0, .05, seg(t, TR[2].t0 - .4, TR[2].t0 + .3)), r: 0 }, t, 1.2);
}
function stairsScene(t) {
  const cam = stairsCam(t);
  P.ground(cam, '#DCE6EE', .7); layer(g(), cam, W, FY, 1); band(-3500, -3600, 7000, 3600, '#DCE6EE', .5);
  // a tall window and a rail rising with the stairs
  windowNight(-860, -1300, 300, 560, 100);
  g().strokeStyle = C.woodD; g().lineWidth = 14; g().lineCap = 'round'; g().beginPath(); g().moveTo(-760, -300); g().lineTo(700, -1140); g().stroke();
  for (let i = 0; i < 9; i++) { const x = -700 + i * 170; cut(x - 5, -330 - i * 97 + 30, 10, 280, 4, C.woodD, 110 + i, .2, 0, 0); }
  STEP.forEach(([x, y], i) => { cut(x - 180, y, 360 + (i === 3 ? 400 : 0), 40, 6, C.wood, 120 + i, 1.1); cut(x - 180, y + 36, 360 + (i === 3 ? 400 : 0), 3000, 4, C.sand, 125 + i, .5); });
  // signs of each role, appearing on their words
  const s1 = SPR.card(t, wt('e3', 5) - .15), s2 = SPR.card(t, wt('e3', 7) - .15), s3 = SPR.card(t, wt('e3', 10) - .15);
  if (s1 > 0) { g().save(); g().translate(-330, -1000); g().scale(s1, s1); cut(-90, -90, 180, 180, 90, C.amber, 130); const st = new Path2D(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 30 : 66, a = -Math.PI / 2 + i * Math.PI / 5; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } st.closePath(); P.cutPath(st, C.white, .5, 0); g().restore(); }
  if (s2 > 0) { g().save(); g().translate(60, -1160); g().rotate(.05); g().scale(s2, s2); cut(-110, -140, 220, 280, 12, C.woodD, 131); cut(-90, -110, 180, 230, 6, C.white, 132, .3); cut(-40, -156, 80, 36, 10, '#B8B8C4', 133, .4, 0, 0);
    for (let i = 0; i < 4; i++) { cut(-70, -80 + i * 52, 28, 28, 4, '#E8DFCF', 0, 0, 0, 0); if (clamp((t - wt('e3', 7)) * 3 - i) > 0) { g().strokeStyle = C.sea; g().lineWidth = 7; g().beginPath(); g().moveTo(-66, -66 + i * 52); g().lineTo(-56, -56 + i * 52); g().lineTo(-38, -76 + i * 52); g().stroke(); } g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-30, -70 + i * 52, 90, 8); }
    g().restore(); }
  // the director's office door on the top landing, with a timetable grid beside it
  cut(640, -1000, 220, 490, 8, C.coral, 140, 1.1); cut(660, -980, 180, 450, 4, C.coralD, 141, .3); cut(810, -770, 18, 18, 9, C.amber, 142, .3, 0, 0);
  if (s3 > 0) { g().save(); g().translate(380, -1290); g().scale(s3, s3); cut(-150, -110, 300, 220, 8, C.white, 143); for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) cut(-130 + c * 54, -90 + r * 48, 46, 38, 4, [C.sky, C.pink, C.mint, '#F3DFA8'][(r + c * 2) % 4], 0, 0, 0, 0); g().restore(); }
  // the student climbs one step on each role
  const k = keys(t, [[0, 0], [wt('e3', 5) - .2, 0], [wt('e3', 5) + .25, 1], [wt('e3', 7) - .2, 1], [wt('e3', 7) + .25, 2], [wt('e3', 10) - .2, 2], [wt('e3', 10) + .25, 3]], eio);
  const ki = Math.min(2, Math.floor(k)), kf = k - ki, x = lerp(STEP[ki][0], STEP[ki + 1][0], kf), y = lerp(STEP[ki][1], STEP[ki + 1][1], kf) - Math.sin(kf * Math.PI) * 60;
  const moving = kf > .02 && kf < .98;
  person('student', { x, y, s: 1.0, turn: moving ? .7 : .2, hop: moving ? Math.sin(kf * Math.PI) * .4 : 0, squash: moving ? -.1 * Math.sin(kf * Math.PI) : 0, gaze: [.6, -.5], expr: states(t, [[0, 'curious'], [wt('e3', 10) + .3, 'pleased']]),
    armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e3', 7) + .1, 'hold']]), prop: t > wt('e3', 7) + .1 ? { type: 'paper', hand: 'R' } : null, noShadow: true }, t);
  person('mentor', { x: -560, y: 0, s: 1.0, turn: .4, gaze: [.8, -.6], expr: 'pleased', armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e3', 5), 'wave'], [wt('e3', 7), 'rest']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  P.plant(-780, 120, 1.15, 150, C.coral, '#4E9A6B', '#357A52'); cut(-1300, 120, 900, 50, 14, C.night, 151, 1.2); cut(-1280, 165, 860, 2000, 6, C.nightD, 152, .6);
  cut(560, -300, 1200, 50, 14, C.night, 153, 1.2); cut(580, -255, 1160, 2400, 6, C.nightD, 154, .6); P.books(820, -300, .9, 155, [C.amber, C.coral, C.sea]);
  return cam;
}
const DOOR = { x: 750, y: -755 };   // the office door (center) that opens into the front desk scene

// ───────── 3. the front desk: a bachelor's degree plus a teaching certificate go into the folder
function deskCam(t) { return handheld(camAt(t, [[TR[2].t0, 0, -80, 1.12], [wt('e4', 5), 0, -60, 1.04], [TR[3].t0 + .3, 60, -70, 1.08]]), t, .6); }
function deskScene(t) {
  const cam = deskCam(t);
  P.ground(cam, '#F2DCCB', .7); layer(g(), cam, W, FY, 1); wall('#F2DCCB', C.wood);
  // a wall of class photos (plain frames, abstract)
  for (let i = 0; i < 5; i++) { const x = -720 + i * 300, y = -980 + (i % 2) * 40; cut(x, y, 220, 160, 6, C.woodD, 200 + i, .8); cut(x + 14, y + 14, 192, 132, 4, [C.sky, C.mint, C.pink, '#F3DFA8', C.sky][i], 205 + i, .3);
    for (let j = 0; j < 3; j++) { g().fillStyle = SKIN[(i + j) % 7]; g().beginPath(); g().arc(x + 60 + j * 50, y + 70, 16, 0, 6.3); g().fill(); g().fillStyle = [C.coral, C.sea, C.plum][j]; g().fillRect(x + 42 + j * 50, y + 90, 36, 50); } }
  // the director behind the desk; the student hands over the two documents
  person('colleague', { x: 300, y: -10, s: 1.02, sit: 1, turn: -.35, gaze: [-.7, .2], expr: states(t, [[0, 'neutral'], [wt('e4', 10), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('e4', 2), 'open']]), armR: 'rest', talk: t < wt('e4', 4) ? .5 : 0, noShadow: true }, t);
  person('student', { x: -330, y: 0, s: 1.04, turn: .4, gaze: [.7, .1], expr: states(t, [[0, 'curious'], [wt('e4', 10), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e4', 5) - .2, 'present']]), noShadow: true }, t);
  cut(-60, -260, 760, 46, 12, C.coral, 210, 1.2); cut(-40, -218, 720, 220, 6, C.coralD, 211, .7);
  // the documents land on the desk: a rolled degree with a ribbon, then a certificate with a seal; a checklist ticks twice
  const d1 = SPR.card(t, wt('e4', 5) - .2), d2 = SPR.card(t, wt('e4', 9) - .2);
  if (d1 > 0) { g().save(); g().translate(80, -300 - 120 * (1 - d1)); g().rotate(-.06); g().scale(d1, d1); cut(-110, -28, 220, 56, 28, C.white, 212, .8); cut(-24, -32, 22, 64, 4, C.coral, 213, .3, 0, 0); g().fillStyle = C.coral; g().beginPath(); g().moveTo(-13, 30); g().lineTo(-30, 70); g().lineTo(-5, 58); g().fill(); g().restore(); }
  if (d2 > 0) { g().save(); g().translate(240, -330 - 120 * (1 - d2)); g().rotate(.05); g().scale(d2, d2); cut(-90, -64, 180, 128, 6, '#FFF4DA', 214, .9); g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(-60, -40, 120, 9); g().fillRect(-60, -20, 90, 9); blob(50, 30, 24, 24, C.amber, 215, .5, 0); g().restore(); }
  const cl = SPR.card(t, VO.e4 + .1);
  if (cl > 0) { g().save(); g().translate(-120, -820); g().rotate(-.03); g().scale(cl, cl); cut(-150, -150, 300, 300, 10, C.white, 216); cut(-150, -150, 300, 54, [10, 10, 0, 0], C.sea, 217, 0, 0, 0);
    [wt('e4', 6), wt('e4', 10)].forEach((tt, i) => { cut(-110, -60 + i * 90, 46, 46, 6, '#E8DFCF', 0, 0, 0, 0); const u = clamp((t - tt) * 4); if (u > 0) { g().strokeStyle = C.sea; g().lineWidth = 10; g().lineCap = 'round'; g().beginPath(); g().moveTo(-104, -38 + i * 90); g().lineTo(-90, -24 + i * 90); g().lineTo(lerp(-90, -64, u), lerp(-24, -56, u) + i * 90); g().stroke(); } g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(-44, -44 + i * 90, 160 - i * 30, 12); });
    g().restore(); }
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 110, 2600, 50, 14, C.sea, 220, 1.2); cut(-1280, 155, 2560, 900, 6, C.seaD, 221, .6);
  P.plant(-640, 110, 1.05, 222, C.amber, '#4E9A6B', '#357A52'); P.books(-120, 110, .85, 223, [C.coral, C.night]); P.mug(380, 110, .9, C.plum, 224); lamp(760, 110, .9, 225);
  return cam;
}

// ───────── 4. the practicum: teaching adults while an assessor watches; 120 contact hours fill as dots, six hours as a ring
function pracCam(t) { return handheld(camAt(t, [[TR[3].t0, -120, -70, 1.1], [wt('e5', 5), -100, -60, 1.04], [wt('e5', 12), 40, -70, 1.04], [TR[4].t0 + .3, 60, -80, 1.08]]), t, .6); }
function pracScene(t) {
  const cam = pracCam(t);
  P.ground(cam, '#E5ECE2', .7); layer(g(), cam, W, FY, 1); wall('#E5ECE2', C.sandD);
  // the hours grid: 120 dots (12 x 10) light in order
  const hs = SPR.card(t, VO.e5 - .1), fill = clamp((t - wt('e5', 8)) / 1.1) * 120;
  if (hs > 0) { g().save(); g().translate(-330, -830); g().scale(hs, hs); cut(-250, -190, 500, 380, 12, C.white, 300, 1.1);
    for (let i = 0; i < 120; i++) { const r = Math.floor(i / 12), c = i % 12; g().fillStyle = i < fill ? [C.coral, C.amber, C.sea][r % 3] : 'rgba(43,34,56,.12)'; g().beginPath(); g().arc(-205 + c * 37.3, -150 + r * 33.5, 12, 0, 6.3); g().fill(); }
    g().restore(); }
  // six assessed hours: a ring of six segments
  const rs = SPR.card(t, VO.e5 + .25), rf = clamp((t - wt('e5', 12)) / .9) * 6;
  if (rs > 0) { g().save(); g().translate(330, -840); g().scale(rs, rs); cut(-150, -150, 300, 300, 150, C.white, 310, 1.1);
    for (let i = 0; i < 6; i++) { g().strokeStyle = i < rf ? C.plum : 'rgba(43,34,56,.12)'; g().lineWidth = 46; g().beginPath(); g().arc(0, 0, 92, -Math.PI / 2 + i * Math.PI / 3 + .06, -Math.PI / 2 + (i + 1) * Math.PI / 3 - .06); g().stroke(); }
    g().restore(); }
  // the student teaching two adult learners; the assessor (mentor) at the side with a clipboard
  ADU.slice(0, 2).forEach((s, i) => adult(-480 + i * 250, 0, .82, SKIN[s + 1], [C.night, C.plumD][i], 40 + i, t, .5, [C.amber, C.coral][i]));
  person('student', { x: 170, y: 0, s: 1.04, turn: -.3, gaze: [-.8, .1], expr: 'pleased', talk: t < VEND('e5') ? .6 : 0, armL: states(t, [[0, 'rest'], [wt('e5', 2), 'open'], [wt('e5', 9), 'present']]), armR: 'rest', noShadow: true }, t);
  person('mentor', { x: 560, y: 0, s: 1.0, turn: -.4, gaze: [-.8, -.1], expr: states(t, [[0, 'neutral'], [wt('e5', 15), 'pleased']]), armR: 'hold', armL: states(t, [[0, 'rest'], [wt('e5', 15), 'type']]), prop: { type: 'tablet', hand: 'R', color: C.wood }, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 120, 2600, 50, 14, C.plum, 320, 1.2); cut(-1280, 165, 2560, 900, 6, C.plumD, 321, .6);
  P.books(-640, 120, .9, 322, [C.sea, C.amber, C.coral]); P.mug(-180, 120, .9, C.amber, 323); P.plant(320, 120, 1.0, 324, C.night, '#4E9A6B', '#357A52'); P.books(760, 120, .8, 325, [C.coral, C.sky]);
  return cam;
}

// ───────── 5. the university: a columned hall, a gown and cap, three bound volumes for the three degrees
function uniCam(t) { return handheld(camAt(t, [[TR[4].t0, 0, -160, 1.12], [VO.e6 + .4, 0, -120, 1.02], [wt('e6', 9), 80, -100, 1.0], [TR[5].t0 + .3, 100, -110, 1.04]]), t, .6); }
function uniScene(t) {
  const cam = uniCam(t);
  P.ground(cam, '#E8E2F0', .6); layer(g(), cam, W, FY, .9); band(-3500, -2600, 7000, 2600, '#E8E2F0', .5);
  // the hall: pediment and columns
  const ped = new Path2D(); ped.moveTo(-820, -1080); ped.lineTo(0, -1320); ped.lineTo(820, -1080); ped.closePath(); P.cutPath(ped, C.sand, 1, .35);
  cut(-860, -1090, 1720, 60, 8, C.sandD, 400, 1);
  for (let i = 0; i < 6; i++) { cut(-760 + i * 300, -1030, 110, 1030, 10, C.sand, 401 + i, .9); for (let k = 0; k < 4; k++) cut(-760 + i * 300 + 14 + k * 24, -1010, 8, 990, 3, 'rgba(0,0,0,.06)', 0, 0, 0, 0); }
  layer(g(), cam, W, FY, 1);
  // three volumes on a lectern, one for each named degree (no titles printed: the caption says them)
  cut(-90, -380, 360, 30, 6, C.woodD, 410, 1); cut(40, -350, 100, 350, 6, C.wood, 411, .8);
  [[9, C.plum, -60], [11, C.sea, 90], [13, C.coral, 240]].forEach(([wi, col, x], i) => { const s = SPR.card(t, wt('e6', wi) - .2); if (s <= 0) return; g().save(); g().translate(x, -380 - 160 * (1 - s)); g().rotate((i - 1) * .06); g().scale(s, s); cut(-60, -200, 120, 200, 8, col, 412 + i); cut(-60, -200, 18, 200, 4, 'rgba(0,0,0,.18)', 0, 0, 0, 0); cut(-40, -170, 80, 12, 4, C.amber, 0, 0, 0, 0); cut(-40, -40, 80, 12, 4, C.amber, 0, 0, 0, 0); g().restore(); });
  // the student, now in a gown and cap on "MA"
  const gown = SPR.card(t, wt('e6', 6) - .2);
  const a = person('student', { x: -380, y: 0, s: 1.04, turn: .3, gaze: [.6, -.4], expr: states(t, [[0, 'curious'], [wt('e6', 6), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e6', 9) - .2, 'present']]), noShadow: true }, t);
  if (gown > 0) { g().save(); g().translate(a.head[0], a.head[1] - 74); g().rotate(-.08); g().scale(gown, gown); const cap = new Path2D(); cap.moveTo(-110, 0); cap.lineTo(0, -40); cap.lineTo(110, 0); cap.lineTo(0, 40); cap.closePath(); P.cutPath(cap, C.ink, .8, 0); cut(-56, 4, 112, 44, 10, C.ink, 420, .5, 0, 0); g().strokeStyle = C.amber; g().lineWidth = 5; g().beginPath(); g().moveTo(0, 0); g().quadraticCurveTo(70, 10, 80, 80); g().stroke(); g().restore(); }
  person('mentor', { x: 520, y: 0, s: 1.0, turn: -.4, gaze: [-.8, -.2], expr: 'pleased', armL: states(t, [[0, 'rest'], [wt('e6', 3), 'open']]), armR: 'rest', prop: { type: 'book', hand: 'R', color: C.night }, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 3; i++) cut(-1300 + i * 40, 110 + i * 70, 2600, 74, 8, [C.sandD, C.sand, C.sandD][i], 430 + i, 1.1);
  P.plant(-700, 110, 1.1, 434, C.sea, '#4E9A6B', '#357A52'); P.plant(760, 110, 1.1, 435, C.sea, '#4E9A6B', '#357A52');
  return cam;
}

// ───────── 6. the catch: two windows, the same two documents; the passports differ, and so does the answer
function visaCam(t) { return handheld(camAt(t, [[TR[5].t0, 0, -90, 1.1], [wt('e7', 7), 0, -70, 1.02], [TR[6].t0 + .3, 0, -80, 1.06]]), t, .6); }
function visaScene(t) {
  const cam = visaCam(t);
  P.ground(cam, '#E9E4DA', .7); layer(g(), cam, W, FY, 1); wall('#E9E4DA', '#B9AE98');
  // two service windows
  [[-300, 0], [300, 1]].forEach(([x, i]) => { cut(x - 230, -1000, 460, 520, 12, C.night, 500 + i, 1.1); cut(x - 200, -970, 400, 400, 8, '#C9D6E6', 502 + i, .3); cut(x - 250, -490, 500, 40, 8, C.nightD, 504 + i, .9); });
  // the stamp falls on the left; the right window's blind comes down
  const st = SPR.card(t, wt('e7', 11) + .1), bl = eo(seg(t, wt('e7', 13), wt('e7', 15)));
  if (st > 0) { g().save(); g().translate(-300, -780); g().rotate(-.12); g().scale(lerp(1.6, 1, st), lerp(1.6, 1, st)); g().globalAlpha = clamp(st * 2); g().strokeStyle = C.sea; g().lineWidth = 12; g().beginPath(); g().arc(0, 0, 80, 0, 6.3); g().stroke(); g().lineCap = 'round'; g().lineWidth = 16; g().beginPath(); g().moveTo(-36, 0); g().lineTo(-8, 28); g().lineTo(40, -26); g().stroke(); g().restore(); }
  if (bl > 0) { cut(100, -970, 400, 400 * bl, 4, C.sandD, 510, .6); for (let k = 0; k < Math.floor(bl * 9); k++) cut(100, -970 + k * 44, 400, 6, 2, 'rgba(0,0,0,.12)', 0, 0, 0, 0); }
  // each applicant holds the same folder (degree and certificate) and a passport of a different colour
  const showP = SPR.card(t, wt('e7', 7) - .2), showD = SPR.card(t, wt('e7', 9) - .2);
  const aS = person('student', { x: -300, y: 0, s: 1.04, turn: .1, gaze: [0, -.7], expr: states(t, [[0, 'curious'], [wt('e7', 11) + .2, 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e7', 7) - .2, 'raise']]), noShadow: true }, t);
  const aC = person('colleague', { x: 300, y: 0, s: 1.02, turn: -.1, gaze: [0, -.7], expr: states(t, [[0, 'neutral'], [wt('e7', 14), 'unsure']]), armL: states(t, [[0, 'rest'], [wt('e7', 7) - .2, 'raise']]), armR: 'rest', noShadow: true }, t);
  [[aS.handR, C.coralD, 0], [aC.handL, C.night, 1]].forEach(([h, col, i]) => { if (showP <= 0) return; g().save(); g().translate(h[0], h[1] - 50); g().scale(showP, showP); cut(-40, -56, 80, 112, 8, col, 520 + i, .8); blob(0, -10, 20, 20, C.amber, 522 + i, .2, 0); g().restore(); });
  [[-140], [460]].forEach(([x], i) => { if (showD <= 0) return; g().save(); g().translate(x, -560); g().rotate(i ? .04 : -.04); g().scale(showD, showD); cut(-70, -50, 140, 100, 6, '#FFF4DA', 530 + i, .8); blob(36, 18, 16, 16, C.amber, 532 + i, .2, 0); cut(-56, -40, 40, 30, 14, C.white, 534 + i, .2, 0, 0); g().restore(); });
  layer(g(), cam, W, FY, 1.3);
  // a queue of others waiting in front (backs of heads)
  for (let i = 0; i < 5; i++) { const x = -900 + i * 440; blob(x, 470, 150, 220, [C.coral, C.sea, C.plum, C.amber, C.night][i], 540 + i, 1.2); blob(x, 190, 82, 90, ['#2A1A14', '#3B3040', '#1C1310', '#5A3A22', '#8E8199'][i], 550 + i, 1.1); }
  return cam;
}

// ───────── 7. first steps at home at night: a practicum on the calendar, job ads for one country on the board
function homeCam(t) { return handheld(camAt(t, [[TR[6].t0, -160, -70, 1.1], [wt('e8', 8), -140, -60, 1.04], [wt('e8', 12), 120, -70, 1.02], [DUR, 80, -80, .98]]), t, .6); }
function homeScene(t) {
  const cam = homeCam(t);
  P.ground(cam, '#2F3A66', .55); layer(g(), cam, W, FY, 1); band(-3500, -2600, 7000, 2600, '#E7DCCB', .5); band(-3500, 0, 7000, 2000, C.wood, .5);
  windowNight(-860, -1060, 320, 420, 600);
  // the practicum: a clipboard with an observer's checklist pinned up
  const pc = SPR.card(t, wt('e8', 4) - .2);
  if (pc > 0) { g().save(); g().translate(-360, -860); g().rotate(-.05); g().scale(pc, pc); cut(-110, -140, 220, 280, 12, C.woodD, 601); cut(-90, -110, 180, 230, 6, C.white, 602, .3);
    for (let i = 0; i < 3; i++) { const u = clamp((t - wt('e8', 6)) * 3 - i); g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(-30, -70 + i * 60, 90, 9); cut(-74, -80 + i * 60, 28, 28, 4, '#E8DFCF', 0, 0, 0, 0); if (u > 0) { g().strokeStyle = C.sea; g().lineWidth = 7; g().beginPath(); g().moveTo(-70, -66 + i * 60); g().lineTo(-60, -56 + i * 60); g().lineTo(-42, -76 + i * 60); g().stroke(); } }
    g().restore(); }
  // job ads: cards pinned to a cork board, one circled on "country"
  cut(30, -1060, 620, 470, 14, C.woodD, 610, 1.2); cut(50, -1040, 580, 430, 8, '#C99A64', 611, .3);
  for (let i = 0; i < 6; i++) { const s = SPR.card(t, wt('e8', 11) - .3 + i * .08); if (s <= 0) continue; const x = 140 + (i % 3) * 180, y = -940 + Math.floor(i / 3) * 190;
    g().save(); g().translate(x, y); g().rotate((h1(i + 3) - .5) * .12); g().scale(s, s); cut(-70, -70, 140, 140, 6, [C.white, '#FFF4DA', C.sky][i % 3], 612 + i, .8); g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(-50, -40, 100, 10); g().fillRect(-50, -14, 80, 8); g().fillRect(-50, 6, 90, 8); g().restore(); P.pin(x, y - 60, [C.coral, C.sea, C.amber][i % 3]); }
  const ring = clamp((t - wt('e8', 15)) / .5);
  if (ring > 0) { g().save(); g().strokeStyle = C.coral; g().lineWidth = 10; g().lineCap = 'round'; g().beginPath(); g().ellipse(320, -750, 100, 92, -.2, -Math.PI / 2, -Math.PI / 2 + ring * 6.4); g().stroke(); g().restore(); }
  // where to look in Hawaiʻi (on screen only, from the entry's Hawaiʻi note)
  person('student', { x: keys(t, [[0, -300], [wt('e8', 9) - .2, -300], [wt('e8', 11) + .2, 200]]), y: 0, s: 1.04, turn: t > wt('e8', 9) - .2 && t < wt('e8', 11) + .2 ? .8 : keys(t, [[0, .2], [wt('e8', 11) + .3, -.1]]),
    walk: t > wt('e8', 9) - .2 && t < wt('e8', 11) + .2 ? { ph: t * 8, amt: 1 } : null, gaze: t < wt('e8', 9) ? [-.4, -.7] : [.4, -.8], expr: states(t, [[0, 'curious'], [wt('e8', 15), 'pleased']]),
    armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e8', 4), 'point'], [wt('e8', 9) - .3, 'rest'], [wt('e8', 14), 'point'], [VEND('e8') + .3, 'wave']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 110, 2600, 50, 14, C.night, 630, 1.2); cut(-1280, 155, 2560, 900, 6, C.nightD, 631, .6);
  lamp(-640, 110, 1.0, 632); P.mug(-220, 110, .9, C.coral, 633);
  cut(60, -80, 300, 190, 10, C.ink, 634, 1); cut(76, -64, 268, 158, 6, '#FFF8E8', 635, .3); cut(20, 104, 380, 18, 6, '#8C8C9C', 636, .5); for (let i = 0; i < 4; i++) cut(100, -40 + i * 30, 200 - i * 30, 10, 3, 'rgba(43,34,56,.35)', 0, 0, 0, 0);
  P.books(700, 110, .9, 637, [C.sea, C.amber, C.coral]);
  return cam;
}

// ───────── the silent opening title, over the staff room
function openTitle(t) {
  const a = SPR.text(t, .15), out = 1 - eo(seg(t, VO.e1 - .5, VO.e1 - .1)); if (a <= 0 || out <= 0) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = out;
  [['Career English', 380, C.coral, C.white, -.03, 0], ['teaching abroad', 530, C.ink, C.amber, .02, .12]].forEach(([txt, y, ink, bg, rot, d], i) => {
    const s = SPR.text(t, .15 + d); if (s <= 0) return;
    M.save(); M.translate(540 + (1 - s) * (i ? 80 : -80), y); M.rotate(rot); M.globalAlpha = out * clamp(s); P.use(M); M.font = '800 96px Fraunces'; const w = M.measureText(txt).width + 70;
    cut(-w / 2, -68, w, 128, 6, bg, 700 + i); label(txt, 0, 4, 96, ink); tape(-w / 2 + 30, -56, 100, -.5); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { staff: staffScene, class: classScene, stairs: stairsScene, desk: deskScene, practicum: pracScene, uni: uniScene, visa: visaScene, home: homeScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function doorPath() { const p = new Path2D(); p.roundRect(-110, -245, 220, 490, 8); return p; }
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'blinds') P.blinds(M, A, B, u, 9);
    else if (tr.kind === 'vblinds') P.blinds(M, A, B, u, 6, true);
    else if (tr.kind === 'roll') P.roll(M, A, B, u);
    else if (tr.kind === 'peel') P.peel(M, A, B, u, 1);
    else if (tr.kind === 'strips') P.strips(M, A, B, u, 7, 5);
    else if (tr.kind === 'torn') tornWipe(M, A, B, u, 33);
    else if (tr.kind === 'door') { const c = stairsCam(tr.t0); P.shapeIris(M, A, B, u, doorPath, (DOOR.x - c.x) * c.z + W / 2, (DOOR.y - c.y) * c.z + FY, c.z, 9); }
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M); P.grain(M, .2);
  if (!POSTER && t < VO.e1) openTitle(t);
  const te = POSTER ? 1 : eo(seg(t, VEND('e8') + .3, VEND('e8') + .9));
  P.QA.capDrawn = 0;
  if (te < .2 && !POSTER) {
    const c = drawCaptionsClean(M, t, CHUNKS, { y: CAPY, qa: capQA }); P.QA.capDrawn = capQA.drawn;
    if (c) P.QA.cap = { ...P.capRect(M, c, 504, CAPY), text: c.text };
  }
  if (te > 0) title(te);
}
function title(a) {
  M.save(); M.globalAlpha = a; M.setTransform(1, 0, 0, 1, 0, 0);
  const k = POSTER ? 1 : SPR.text(a * .6, 0), y0 = 260;
  M.fillStyle = POSTER ? '#F4EAD5' : 'rgba(244,234,213,.92)'; M.fillRect(0, y0 - 40, W, 540); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 500, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.seaD; M.fillText('PATHWAYS · TEACH', 540, y0 + 20);
  for (const [txt, y, col, bg, rot] of [['Career English', y0 + 145, C.coral, C.white, -.03], ['teaching abroad', y0 + 300, C.ink, C.amber, .02]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = '800 96px Fraunces'; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.fillRect(-w / 2, -70, w, 130); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink; M.fillText('In Hawaiʻi: the Hawaiʻi English Language Program', 540, y0 + 405); M.fillText('at UH Mānoa lists CELTA among its offerings', 540, y0 + 450);
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
EV.push({ t: .15, type: 'paper', pan: -.2 }, { t: .27, type: 'paper', pan: .2 }, { t: VO.e1 - .5, type: 'title' });
for (let k = 0; k < 5; k++) EV.push({ t: VO.e1 + .1 + k * .22, type: 'step', pan: -.4 + k * .15 });
for (let k = 0; k < 30; k++) if (VO.e1 + .2 + k / 10 < TR[0].t0) EV.push({ t: VO.e1 + .2 + k / 10, type: "tick", pan: .4 });
EV.push({ t: wt('e1', 5) - .3, type: 'pop', pan: .1 });
EV.push({ t: TR[0].t0, type: 'wipe', d: .7, pan: 0 });
EV.push({ t: wt('e2', 1) - .2, type: 'land', pan: .3 }, { t: wt('e2', 1), type: 'chalk', d: 1.2, pan: -.3 });
for (const wi of [8, 9, 12]) EV.push({ t: wt('e2', wi) - .25, type: 'lift', pan: -.2 });
EV.push({ t: TR[1].t0, type: 'pull', d: .7 });
for (const wi of [5, 7, 10]) { EV.push({ t: wt('e3', wi) - .2, type: 'step', pan: 0 }, { t: wt('e3', wi) - .15, type: 'pop', pan: .2 }); }
EV.push({ t: TR[2].t0, type: 'grow', d: .75 });
EV.push({ t: VO.e4 + .1, type: 'paper', pan: -.2 }, { t: wt('e4', 5) - .2, type: 'land', pan: .1 }, { t: wt('e4', 9) - .2, type: 'land', pan: .2 }, { t: wt('e4', 6), type: 'tick', pan: -.2 }, { t: wt('e4', 10), type: 'tick', pan: -.2 });
EV.push({ t: TR[3].t0, type: 'tear', d: .75, pan: .3 });
EV.push({ t: VO.e5 - .1, type: 'pop', pan: -.3 });
for (let i = 0; i < 10; i++) EV.push({ t: wt('e5', 8) + i * .11, type: 'dot', i, n: 10, pan: -.3 });
EV.push({ t: VO.e5 + .25, type: 'pop', pan: .3 });
for (let i = 0; i < 6; i++) EV.push({ t: wt('e5', 12) + i * .15, type: 'tick', pan: .3 });
EV.push({ t: TR[4].t0, type: 'snip', pan: 0 }, { t: TR[4].t0 + .25, type: 'toss', pan: 0 });
EV.push({ t: wt('e6', 6) - .2, type: 'pop', pan: -.3 });
for (const wi of [9, 11, 13]) EV.push({ t: wt('e6', wi) - .2, type: 'land', pan: .1 });
EV.push({ t: TR[5].t0, type: 'wipe', d: .7, pan: 0 });
EV.push({ t: wt('e7', 7) - .2, type: 'paper', pan: 0 }, { t: wt('e7', 9) - .2, type: 'paper', pan: 0 }, { t: wt('e7', 11) + .1, type: 'stamp', pan: -.3 }, { t: wt('e7', 13), type: 'pull', d: .4 });
EV.push({ t: TR[6].t0, type: 'tear', d: .7, pan: 0 });
EV.push({ t: wt('e8', 2) + .2, type: 'pop', pan: 0 }, { t: wt('e8', 4) - .2, type: 'land', pan: -.3 }, { t: wt('e8', 6), type: 'pencil', d: .9, pan: -.3 });
for (let k = 0; k < 6; k++) EV.push({ t: wt('e8', 9) - .2 + k * .22, type: 'step', pan: -.2 + k * .1 });
for (let i = 0; i < 6; i++) EV.push({ t: wt('e8', 11) - .3 + i * .08, type: 'pop', pan: .3 });
EV.push({ t: wt('e8', 15), type: 'pencil', d: .5, pan: .3 });
EV.push({ t: VEND('e8') + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
