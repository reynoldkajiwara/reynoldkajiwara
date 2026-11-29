// Teaching world languages in K-12 schools (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// High school teenagers are drawn as simple paper extras; speech bubbles hold abstract marks, never words in any language,
// and no language or culture is singled out. Settings new to the series: a pretend market in a classroom, a speaking
// interview, a courtyard event, a split classroom, a standards board's table, a three-slot puzzle tray, a flat chart, a college
// corridor. Scene changes: a speech bubble that grows into the next room, a peel from the left corner, vertical blinds,
// a page turn, a roll-up blind, a card fold, falling strips.
// The title is shown once, in silence, before the first line, so no on-screen words repeat the caption under them.
import { clamp, lerp, seg, eio, eo, h1, keys, states, onTwos } from './kit/util.js';
import { camAt, handheld, layer, makeCanvas, pageTurn } from './kit/camera.js';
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

// ───────── timing (the gap before w1 holds the silent title)
const GAP = { w1: 1.45, w2: .4, w3: .45, w4: .4, w5: .45, w6: .45, w7: .5, w8: .45 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const DUR = +(VEND('w8') + 2.7).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'market', b: 'interview', kind: 'bubble', t0: VO.w2 - .55, d: .75 },
  { a: 'interview', b: 'events', kind: 'peel', t0: VO.w3 - .5, d: .75 },
  { a: 'events', b: 'mix', kind: 'vblinds', t0: VO.w4 - .5, d: .7 },
  { a: 'mix', b: 'board', kind: 'page', t0: VO.w5 - .5, d: .75 },
  { a: 'board', b: 'tray', kind: 'roll', t0: VO.w6 - .5, d: .7 },
  { a: 'tray', b: 'chart', kind: 'fold', t0: VO.w7 - .5, d: .8 },
  { a: 'chart', b: 'start', kind: 'strips', t0: VO.w8 - .5, d: .75 },
];
const SCENE_AT = t => { let s = 'market'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;

// palette: leaf green, sunset orange, ocean blue, berry, lemon, cream, ink
const C = { cream: '#F4EAD5', leaf: '#5E9E52', leafD: '#437A3A', sun: '#F09A3E', sunD: '#C4742A', ocean: '#2F6F9F', oceanD: '#21507A', berry: '#B5446E', berryD: '#8A3053',
  lemon: '#F2D45C', lemonD: '#CBAE3C', ink: '#2B2238', white: '#FFFBF1', sky: '#C9DCEC', pink: '#F2B6B0', mint: '#CFE7DC', wood: '#9A6A44', woodD: '#744C2E', sand: '#E9D7B5', sandD: '#C9B48D', lilac: '#C9B8E0' };
const ACC = { R: '#C8402B', T: '#1E7A72', P: '#7E4E8C' };
const CAP = {
  w1: [[3, 5, 5], { 3: ACC.T, 5: ACC.R, 10: ACC.P }],
  w2: [[3, 3, 3, 3], { 4: ACC.T, 5: ACC.T, 8: ACC.R, 10: ACC.R, 11: ACC.P }],
  w3: [[4, 2, 3], { 3: ACC.P, 4: ACC.R, 6: ACC.T, 7: ACC.T }],
  w4: [[4, 2, 3, 4, 4], { 3: ACC.R, 5: ACC.R, 7: ACC.P, 8: ACC.P, 16: ACC.T }],
  w5: [[4, 4, 4, 4], { 1: ACC.T, 5: ACC.P, 6: ACC.P, 7: ACC.P, 8: ACC.R, 10: ACC.T, 11: ACC.T, 14: ACC.R }],
  w6: [[5, 4, 4, 3], { 1: ACC.P, 2: ACC.P, 3: ACC.P, 7: ACC.T, 8: ACC.T, 10: ACC.R, 12: ACC.R, 15: ACC.R }],
  w7: [[2, 4, 3, 3], { 1: ACC.R, 5: ACC.R, 10: ACC.P }],
  w8: [[2, 4, 5, 3, 3], { 1: ACC.T, 2: ACC.R, 9: ACC.P, 10: ACC.P, 12: ACC.T, 15: ACC.R }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
function wall(col, floor) { band(-3500, -2600, 7000, 2600, col, .5); band(-3500, 0, 7000, 2000, floor, .5); g().fillStyle = 'rgba(60,35,15,.12)'; g().fillRect(-3500, 0, 7000, 14); }
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F'];
const HAIR = ['#2A1A14', '#5A3A22', '#1C1310', '#3B3040', '#7A4A2A', '#1C1310', '#2A1A14'];
// teenagers (paper extras): a body, a head with hair, a face; feet at (x, y); turn -1..1 shifts the face
function teen(x, y, s, i, top, t = 0, look = 0, talk = 0) {
  const bob = Math.sin(Math.floor(t * 12) / 12 * 2.6 + i) * 3;
  g().save(); g().translate(x, y + bob); g().scale(s, s);
  blob(0, -150, 92, 150, top, 90 + i, 1); cut(-30, -318, 60, 40, 14, SKIN[i % 7], 92 + i, .4, 0, 0);
  blob(0, -380, 62, 70, SKIN[i % 7], 93 + i, 1); blob(look * 6, -428, 66, 34, HAIR[i % 7], 94 + i, .5, 0); if (i % 3 === 1) blob(-48, -390, 22, 48, HAIR[i % 7], 95 + i, .4, 0);
  g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 10, -382, 6.5, 0, 6.3); g().arc(20 + look * 10, -382, 6.5, 0, 6.3); g().fill();
  const open = talk > 0 ? (.5 + .5 * Math.sin(onTwos(t) * 22 + i)) * talk : 0;
  if (open > .15) { g().fillStyle = '#5A1E2A'; g().beginPath(); g().ellipse(look * 8, -352, 11, 9 * open + 2, 0, 0, 6.3); g().fill(); }
  else { g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 8, -358, 12, .3, Math.PI - .3); g().stroke(); }
  g().restore();
}
// a speech bubble with abstract marks (never words); tail to the left (-1) or right (1)
function bubble(x, y, s, mark, k, tail = -1, q = false) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); cut(-96, -50, 192, 100, 46, C.white, k, 1);
  const tl = new Path2D(); tl.moveTo(tail * 10, 44); tl.lineTo(tail * 40, 86); tl.lineTo(tail * -24, 44); tl.closePath(); g().fillStyle = C.white; g().fill(tl);
  g().strokeStyle = mark; g().lineWidth = 8; g().lineCap = 'round';
  if (q) { g().beginPath(); g().arc(0, -12, 18, Math.PI * 1.1, Math.PI * 2.4); g().stroke(); g().beginPath(); g().arc(0, 26, 4, 0, 6.3); g().fillStyle = mark; g().fill(); }
  else for (let i = 0; i < 3; i++) { g().beginPath(); g().moveTo(-58 + i * 44, 0); g().quadraticCurveTo(-44 + i * 44, -16 - 6 * (i % 2), -28 + i * 44, 0); g().stroke(); }
  g().restore();
}
function bubblePath() { const p = new Path2D(); p.roundRect(-96, -50, 192, 100, 46); p.moveTo(-10, 44); p.lineTo(-40, 86); p.lineTo(24, 44); p.closePath(); return p; }

// ───────── 0. a pretend market in the classroom: two students use the language; the grammar table closes
function marketCam(t) { return handheld(camAt(t, [[0, -160, -140, 1.14], [VO.w1, -140, -90, 1.08], [wt('w1', 8), -60, -70, 1.04], [TR[0].t0 + .3, -20, -80, 1.1]]), t, .6); }
const MB = { x: 160, y: -720 };   // the bubble that grows into the next scene
function marketScene(t) {
  const cam = marketCam(t);
  P.ground(cam, '#F3E6CF', .7); layer(g(), cam, W, FY, 1); wall('#F3E6CF', C.wood);
  // the stall: striped awning, posts, crates of paper fruit
  for (let i = 0; i < 8; i++) cut(-300 + i * 90, -940, 90, 120, [0, 0, 30, 30], i % 2 ? C.white : C.berry, 10 + i, .9);
  cut(-310, -950, 740, 26, 6, C.berryD, 20, .9); cut(-290, -820, 20, 820, 6, C.woodD, 21, .7); cut(390, -820, 20, 820, 6, C.woodD, 22, .7);
  cut(-260, -420, 640, 40, 8, C.wood, 23, 1.1); cut(-240, -384, 600, 384, 6, C.woodD, 24, .6);
  for (let i = 0; i < 9; i++) blob(-200 + (i % 5) * 120 + (i > 4 ? 60 : 0), -450 - (i > 4 ? 46 : 0), 34, 32, [C.sun, C.leaf, C.lemon, C.berry][i % 4], 30 + i, .6, 0);
  // the two students trade turns: bubbles alternate on the spoken words; a fruit changes hands
  const tA = t > wt('w1', 3) && t < wt('w1', 7), tB = t > wt('w1', 5) - .1;
  teen(-120, 0, .78, 1, C.ocean, t, .5, tA ? .8 : 0); teen(280, 0, .78, 4, C.leaf, t, -.5, tB ? .8 : 0);
  bubble(-60, -640, SPR.card(t, wt('w1', 3) - .15), C.berry, 40, -1); bubble(MB.x + 60, MB.y, SPR.card(t, wt('w1', 5) - .1), C.ocean, 41, 1);
  const fx = keys(t, [[0, -40], [wt('w1', 6), -40], [wt('w1', 8), 190]]), fy = -380 - Math.sin(seg(t, wt('w1', 6), wt('w1', 8)) * Math.PI) * 70; blob(fx, fy, 30, 28, C.sun, 45, .8, 0);
  // the teacher (left) with a grammar table that closes on "not just know about it"
  const cl = eo(seg(t, wt('w1', 9), wt('w1', 11)));
  person('student', { x: -470, y: 0, s: 1.04, turn: .4, gaze: [.8, -.2], expr: states(t, [[0, 'curious'], [wt('w1', 5), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('w1', 8), 'open']]), noShadow: true }, t);
  g().save(); g().translate(-440, -800); g().rotate(-.04); cut(-140, -100, 140, 200, 6, C.white, 50, 1); g().save(); g().scale(1 - cl * 2 > -1 ? Math.max(-1, 1 - cl * 2) : -1, 1); cut(0, -100, 140, 200, 6, cl > .5 ? C.ocean : C.white, 51, 1); g().restore();
  if (cl < .5) { g().strokeStyle = 'rgba(43,34,56,.3)'; g().lineWidth = 3; for (let r = 0; r < 5; r++) { g().beginPath(); g().moveTo(-120, -70 + r * 36); g().lineTo(-20, -70 + r * 36); g().stroke(); } for (let c = 0; c < 3; c++) { g().beginPath(); g().moveTo(-120 + c * 34, -80); g().lineTo(-120 + c * 34, 80); g().stroke(); } }
  else { cut(-140, -100, 140, 200, 6, C.ocean, 52, .8); }
  g().restore();
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 110, 2600, 50, 14, C.sun, 60, 1.2); cut(-1280, 155, 2560, 900, 6, C.sunD, 61, .6);
  for (let i = 0; i < 4; i++) { cut(-820 + i * 520, 40, 260, 120, 8, C.wood, 62 + i, 1); for (let k = 0; k < 3; k++) blob(-760 + i * 520 + k * 70, 30, 30, 28, [C.lemon, C.leaf, C.berry][(k + i) % 3], 66 + i * 3 + k, .5, 0); }
  return cam;
}

// ───────── 1. the speaking interview and the writing page; a level marker climbs the wall
function interCam(t) { return handheld(camAt(t, [[TR[0].t0, 0, -80, 1.12], [VO.w2 + .5, 0, -60, 1.04], [wt('w2', 8), 40, -60, 1.04], [TR[1].t0 + .3, 60, -70, 1.08]]), t, .6); }
function interScene(t) {
  const cam = interCam(t);
  P.ground(cam, '#E2ECF2', .7); layer(g(), cam, W, FY, 1); wall('#E2ECF2', C.sandD);
  // the level ladder on the wall: six rungs; the marker climbs on "proficiency-based curriculum"
  cut(-500, -1060, 40, 680, 8, C.ocean, 100, .8); cut(-360, -1060, 40, 680, 8, C.ocean, 101, .8);
  for (let i = 0; i < 6; i++) cut(-470, -440 - i * 110, 120, 22, 6, C.oceanD, 102 + i, .5);
  const lv = keys(t, [[0, 0], [wt('w2', 4) - .1, 0], [wt('w2', 5) + .4, 4]], eo);
  g().save(); g().translate(-410, -440 - lv * 110 - 20); const st = new Path2D(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 18 : 40, a = -Math.PI / 2 + i * Math.PI / 5; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } st.closePath(); P.cutPath(st, C.lemon, .8, 0); g().restore();
  // speaking: the student talks, the teacher holds a rubric whose four rows fill
  teen(-130, 0, .8, 2, C.berry, t, .6, t > wt('w2', 7) && t < wt('w2', 9) + .3 ? .8 : 0);
  bubble(-40, -640, SPR.card(t, wt('w2', 8) - .2), C.leaf, 110, -1);
  const rb = SPR.card(t, wt('w2', 8)), fl = clamp((t - wt('w2', 8) - .2) / 1.2);
  if (rb > 0) { g().save(); g().translate(260, -860); g().rotate(.04); g().scale(rb, rb); cut(-140, -120, 280, 240, 10, C.white, 120, 1);
    for (let r = 0; r < 4; r++) { cut(-110, -86 + r * 52, 220, 30, 6, '#ECE4D4', 0, 0, 0, 0); cut(-110, -86 + r * 52, 220 * clamp(fl * 4 - r) * [.8, .6, .9, .7][r], 30, 6, [C.leaf, C.ocean, C.sun, C.berry][r], 0, 0, 0, 0); }
    g().restore(); }
  // writing: a page fills on "writing assessment"
  P.sheet(560, -760, 200, 250, -.05, SPR.card(t, wt('w2', 10) - .2), 121, 5, clamp((t - wt('w2', 10)) / 1.0));
  person('student', { x: 330, y: -6, s: 1.02, sit: 1, turn: -.35, noShadow: true, gaze: [-.8, .1], expr: states(t, [[0, 'curious'], [wt('w2', 9), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('w2', 8), 'type']]), armR: 'rest' }, t);
  cut(-60, -240, 560, 40, 10, C.lemon, 130, 1.1); cut(-40, -204, 520, 204, 6, C.lemonD, 131, .6);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 110, 2600, 50, 14, C.ocean, 140, 1.2); cut(-1280, 155, 2560, 900, 6, C.oceanD, 141, .6);
  P.plant(-720, 110, 1.05, 142, C.sun, '#4E9A6B', '#357A52'); P.books(-80, 110, .9, 143, [C.berry, C.lemon, C.leaf]); P.mug(420, 110, .9, C.sun, 144); P.books(820, 110, .85, 145, [C.ocean, C.pink]);
  return cam;
}

// ───────── 2. the courtyard after school: an exchange student arrives, a club table, an evening event with bunting
function eventsCam(t) { return handheld(camAt(t, [[TR[1].t0, -360, -80, 1.04], [wt('w3', 3) + .2, -340, -70, 1.02], [wt('w3', 4) + .2, 40, -70, 1.02], [wt('w3', 6), 380, -80, 1.02], [TR[2].t0 + .3, 400, -90, 1.06]]), t, .7); }
function eventsScene(t) {
  const cam = eventsCam(t);
  P.ground(cam, '#F6D9B8', .6); layer(g(), cam, W, FY, .85); band(-3500, -2600, 7000, 2600, '#F6D9B8', .5);
  blob(700, -1100, 160, 160, '#FCE7A8', 200, 0, .2);
  for (let i = 0; i < 6; i++) cut(-1300 + i * 520, -720, 380, 720, 10, ['#E4B48C', '#D9A27A'][i % 2], 201 + i, .6);
  layer(g(), cam, W, FY, 1); band(-3500, 0, 7000, 2000, '#C7B08A', .5);
  // exchange: a paper plane loops in and a visiting student rolls a suitcase from the left
  const ex = keys(t, [[0, -1100], [VO.w3, -1100], [wt('w3', 3) + .4, -560]], eo);
  teen(ex, 0, .78, 5, C.sky, t, .6); cut(ex + 80, -150, 90, 140, 12, C.berry, 210, .9); cut(ex + 115, -190, 20, 50, 6, C.ink, 211, .3, 0, 0);
  const pp = seg(t, VO.w3 - .2, wt('w3', 3) + .4); if (pp > 0 && pp < 1) { g().save(); g().translate(lerp(-1000, -300, pp), -900 - Math.sin(pp * Math.PI) * 160); g().rotate(-.2 + pp * .4); g().fillStyle = C.white; g().beginPath(); g().moveTo(60, 0); g().lineTo(-50, -30); g().lineTo(-30, 0); g().lineTo(-50, 30); g().closePath(); g().fill(); g().restore(); }
  // club: a table with a sign-up sheet and two students
  const cs = SPR.card(t, wt('w3', 4) - .2);
  cut(-180, -280, 420, 36, 8, C.leaf, 220, 1.1); cut(-160, -248, 380, 248, 6, C.leafD, 221, .6);
  if (cs > 0) { g().save(); g().translate(30, -560); g().scale(cs, cs); cut(-120, -150, 240, 300, 8, C.white, 222); for (let i = 0; i < 5; i++) { g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(-90, -110 + i * 50, 150 - (i % 2) * 40, 10); } blob(0, -150, 22, 22, C.berry, 223, .4, 0); g().restore(); }
  teen(-40, 0, .74, 0, C.sun, t, .3, t > wt('w3', 4) && t < wt('w3', 6) ? .6 : 0); teen(150, 0, .74, 3, C.lilac, t, -.3);
  // event: bunting and paper lanterns light up; the teacher welcomes everyone
  const ev = clamp((t - wt('w3', 6) + .2) / .8);
  for (let i = 0; i < 12; i++) { const x = 280 + i * 70, y = -1000 + Math.sin(i / 11 * Math.PI) * 90; if (clamp(ev * 12 - i) <= 0) continue; g().save(); g().translate(x, y); g().scale(clamp(ev * 12 - i), clamp(ev * 12 - i)); g().fillStyle = [C.berry, C.lemon, C.ocean, C.leaf][i % 4]; g().beginPath(); g().moveTo(-28, 0); g().lineTo(28, 0); g().lineTo(0, 48); g().closePath(); g().fill(); g().restore(); }
  g().strokeStyle = C.ink; g().lineWidth = 3; g().beginPath(); for (let i = 0; i <= 12; i++) { const x = 250 + i * 70, y = -1000 + Math.sin(i / 12 * Math.PI) * 90; i ? g().lineTo(x, y) : g().moveTo(x, y); } g().stroke();
  for (let i = 0; i < 3; i++) { const s = SPR.card(t, wt('w3', 6) - .1 + i * .12); if (s <= 0) continue; g().save(); g().translate(420 + i * 220, -800 + (i % 2) * 40); g().scale(s, s); g().fillStyle = 'rgba(255,220,140,.35)'; g().beginPath(); g().arc(0, 0, 90, 0, 6.3); g().fill(); blob(0, 0, 50, 60, [C.sun, C.berry, C.lemon][i], 230 + i, .8, 0); g().restore(); }
  person('student', { x: 520, y: 0, s: 1.04, turn: -.3, gaze: [-.8, -.2], expr: 'pleased', armL: states(t, [[0, 'rest'], [wt('w3', 3), 'wave'], [wt('w3', 5), 'rest'], [wt('w3', 7), 'open']]), armR: 'rest', noShadow: true }, t);
  teen(820, 0, .76, 6, C.ocean, t, -.5);
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 9; i++) P.plant(-1200 + i * 380, 160, 1.15, 240 + i, [C.berry, C.ocean, C.sun][i % 3], '#4E9A6B', '#357A52');
  cut(-1500, 150, 3600, 50, 14, C.wood, 250, 1.2); cut(-1480, 195, 3560, 900, 6, C.woodD, 251, .6);
  return cam;
}

// ───────── 3. one class, two groups: beginners, and heritage speakers who heard the language at home
function mixCam(t) { return handheld(camAt(t, [[TR[2].t0, 0, -80, 1.1], [wt('w4', 5), -40, -70, 1.04], [wt('w4', 12), 60, -80, 1.04], [TR[3].t0 + .3, 60, -80, 1.08]]), t, .6); }
function mixScene(t) {
  const cam = mixCam(t);
  P.ground(cam, '#EDE6F2', .7); layer(g(), cam, W, FY, 1); wall('#EDE6F2', C.sandD);
  // left: beginners with question-mark bubbles; right: heritage speakers, and a thought cloud of a home where it was heard
  const bL = SPR.card(t, wt('w4', 5) - .2), bR = SPR.card(t, wt('w4', 8) - .2);
  [[-500, 0], [-300, 3]].forEach(([x, i], k) => { teen(x, 0, .74, i, [C.sun, C.lemon][k], t, .3); bubble(x + 30, -560 - k * 40, bL, C.ocean, 300 + k, -1, true); });
  [[260, 5], [460, 2]].forEach(([x, i], k) => { teen(x, 0, .74, i, [C.berry, C.leaf][k], t, -.3, t > wt('w4', 8) && t < wt('w4', 10) ? .6 : 0); bubble(x - 30, -560 - k * 40, bR, C.berry, 310 + k, 1); });
  const hc = SPR.card(t, wt('w4', 11) - .2);
  if (hc > 0) { g().save(); g().translate(380, -860); g().scale(hc, hc);
    for (let i = 0; i < 6; i++) blob(Math.cos(i / 6 * 6.28) * 130, Math.sin(i / 6 * 6.28) * 70, 90, 70, C.white, 320 + i, .6, 0); blob(0, 0, 170, 100, C.white, 326, 0, 0);
    cut(-110, -60, 220, 130, 6, C.sun, 327, .5); const rf = new Path2D(); rf.moveTo(-130, -56); rf.lineTo(0, -130); rf.lineTo(130, -56); rf.closePath(); P.cutPath(rf, C.berry, .5, 0);
    blob(-40, 10, 26, 30, SKIN[3], 328, .3, 0); blob(-40, -34, 22, 22, SKIN[3], 329, .2, 0); blob(40, 24, 18, 22, SKIN[2], 330, .3, 0); blob(40, -6, 16, 16, SKIN[2], 331, .2, 0);
    g().strokeStyle = C.ink; g().lineWidth = 4; g().lineCap = 'round'; for (let i = 0; i < 3; i++) { g().beginPath(); g().arc(-4, -34, 14 + i * 9, -.6, .6); g().stroke(); }
    g().restore();
    for (let i = 0; i < 3; i++) blob(lerp(380, 380, 0) - 10 * i, -700 + i * 50, 16 - i * 4, 14 - i * 3, C.white, 332 + i, .4, 0); }
  // they need different things: two different worksheets slide to each side
  const ws = SPR.card(t, VEND('w4') - .3);
  if (ws > 0) { P.sheet(-400, -840, 200, 240, -.05, ws, 340, 3, 1, 'rgba(47,111,159,.6)'); P.sheet(-160, -820, 200, 240, .05, ws, 341, 7, 1, 'rgba(181,68,110,.6)'); }
  person('mentor', { x: -20, y: 0, s: 1.0, turn: 0, gaze: keys(t, [[0, [-.6, .2]], [wt('w4', 7), [-.6, .2]], [wt('w4', 8), [.6, .2]]]), expr: 'pleased', armL: states(t, [[0, 'rest'], [wt('w4', 5), 'open'], [wt('w4', 8), 'rest']]), armR: states(t, [[0, 'rest'], [wt('w4', 8), 'open']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 5; i++) { cut(-1000 + i * 460, 120, 380, 40, 10, [C.ocean, C.berry][i % 2], 350 + i, 1.1); cut(-980 + i * 460, 155, 340, 600, 6, [C.oceanD, C.berryD][i % 2], 356 + i, .6); }
  return cam;
}

// ───────── 4. the license: a state-approved program, then the standards board stamps a World Languages license
function boardCam(t) { return handheld(camAt(t, [[TR[3].t0, -260, -80, 1.06], [wt('w5', 5), -220, -70, 1.02], [wt('w5', 12), 120, -70, 1.02], [TR[4].t0 + .3, 160, -80, 1.06]]), t, .6); }
function boardScene(t) {
  const cam = boardCam(t);
  P.ground(cam, '#E9EEDF', .7); layer(g(), cam, W, FY, 1); wall('#E9EEDF', '#B9AE98');
  // the board: three members at a long table under a seal
  blob(-260, -980, 90, 90, C.lemon, 400, 1, .3); blob(-260, -980, 60, 60, C.lemonD, 401, .3, 0); const sst = new Path2D(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 16 : 36, a = -Math.PI / 2 + i * Math.PI / 5; i ? sst.lineTo(-260 + Math.cos(a) * r, -980 + Math.sin(a) * r) : sst.moveTo(-260 + Math.cos(a) * r, -980 + Math.sin(a) * r); } sst.closePath(); P.cutPath(sst, C.white, .3, 0);
  person('colleague', { x: -470, y: -6, s: .96, sit: 1, turn: .2, noShadow: true, gaze: [.4, .2], expr: 'neutral', armL: 'rest', armR: 'rest' }, t);
  teen(-260, -60, .9, 3, C.ocean, t, 0);
  person('mentor', { x: -60, y: -6, s: .96, sit: 1, turn: -.2, noShadow: true, gaze: [.6, .2], expr: states(t, [[0, 'neutral'], [wt('w5', 14), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('w5', 14) - .3, 'raise'], [wt('w5', 14) + .1, 'type']]) }, t);
  cut(-640, -250, 760, 40, 10, C.ocean, 410, 1.1); cut(-620, -214, 720, 214, 6, C.oceanD, 411, .6);
  // the license card on the table, stamped on "state-approved"
  const lc = SPR.card(t, wt('w5', 8) - .2), stp = SPR.card(t, wt('w5', 14));
  if (lc > 0) { g().save(); g().translate(-200, -300); g().rotate(-.05); g().scale(lc, lc); cut(-130, -80, 260, 160, 10, C.white, 412, .9); cut(-110, -60, 70, 90, 6, C.sky, 413, .3, 0, 0); blob(-75, -30, 18, 18, SKIN[2], 414, .1, 0); for (let i = 0; i < 3; i++) { g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(-20, -46 + i * 30, 120 - i * 20, 10); } g().restore();
    if (stp > 0) { g().save(); g().translate(-120, -310); g().rotate(-.2); g().scale(lerp(1.8, 1, stp), lerp(1.8, 1, stp)); g().globalAlpha = clamp(stp * 2); g().strokeStyle = C.berry; g().lineWidth = 8; g().beginPath(); g().arc(0, 0, 40, 0, 6.3); g().stroke(); g().fillStyle = C.berry; g().beginPath(); g().arc(0, 0, 14, 0, 6.3); g().fill(); g().restore(); } }
  // the program: a college building at the right, where the student steps out with a diploma
  cut(260, -760, 480, 760, 8, C.sand, 420, 1.1); const rf = new Path2D(); rf.moveTo(230, -750); rf.lineTo(500, -930); rf.lineTo(770, -750); rf.closePath(); P.cutPath(rf, C.sunD, 1, .3);
  for (let i = 0; i < 4; i++) cut(300 + i * 115, -700, 60, 520, 6, C.white, 421 + i, .5); cut(440, -200, 120, 200, [40, 40, 0, 0], C.woodD, 425, .5);
  const mv = t > wt('w5', 1) && t < wt('w5', 6);
  person('student', { x: keys(t, [[0, 560], [wt('w5', 1), 560], [wt('w5', 6), 230]]), y: 0, s: 1.02, turn: mv ? -.85 : keys(t, [[0, -.2], [wt('w5', 6) + .1, -.4]]), walk: mv ? { ph: t * 8, amt: 1 } : null,
    gaze: [-.8, -.1], expr: states(t, [[0, 'curious'], [wt('w5', 14), 'pleased']]), armL: 'rest', armR: 'hold', prop: { type: 'diploma', hand: 'R' }, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-900, 250, 6, 380, 1.1, C.leaf, C.leafD, 430);
  return cam;
}

// ───────── 5. the puzzle tray: the degree fills one slot (teaching knowledge); the license and proficiency slots stay empty
function trayCam(t) { return handheld(camAt(t, [[TR[4].t0, 0, -120, 1.1], [wt('w6', 5), 0, -100, 1.04], [TR[5].t0 + .3, 40, -100, 1.06]]), t, .6); }
function trayScene(t) {
  const cam = trayCam(t);
  P.ground(cam, '#F2E3D9', .7); layer(g(), cam, W, FY, 1); wall('#F2E3D9', C.wood);
  cut(-470, -1040, 940, 360, 18, C.woodD, 500, 1.2); cut(-450, -1020, 900, 320, 12, C.wood, 501, .4);
  const shake = k => Math.sin(onTwos(t) * 40) * 6 * Math.exp(-Math.max(0, t - k) * 3) * (t > k ? 1 : 0);
  // slot 1: a book shape; the piece drops in on "teaching knowledge"
  const s1 = clamp((t - wt('w6', 7) + .3) / .5), sx = [-300, 0, 300];
  g().save(); g().translate(sx[0], -860); g().setLineDash([14, 10]); g().strokeStyle = 'rgba(255,250,235,.7)'; g().lineWidth = 6; g().strokeRect(-100, -120, 200, 240); g().restore();
  if (s1 > 0) { g().save(); g().translate(sx[0], -860 - 360 * (1 - eo(s1))); cut(-96, -116, 192, 232, 10, C.leaf, 502, 1); cut(-96, -116, 30, 232, 6, C.leafD, 503, .3, 0, 0); cut(-40, -70, 110, 16, 4, C.lemon, 0, 0, 0, 0); g().restore(); }
  // slot 2: a license card outline; slot 3: a speech bubble outline; both shake empty on "not"
  g().save(); g().translate(sx[1] + shake(wt('w6', 12)), -860); g().setLineDash([14, 10]); g().strokeStyle = 'rgba(255,250,235,.7)'; g().lineWidth = 6; g().beginPath(); g().roundRect(-120, -76, 240, 152, 12); g().stroke(); g().beginPath(); g().arc(-60, -10, 26, 0, 6.3); g().stroke(); g().restore();
  g().save(); g().translate(sx[2] + shake(wt('w6', 15)), -860); g().setLineDash([14, 10]); g().strokeStyle = 'rgba(255,250,235,.7)'; g().lineWidth = 6; g().beginPath(); g().roundRect(-110, -66, 220, 120, 56); g().stroke(); g().beginPath(); g().moveTo(-30, 52); g().lineTo(-60, 100); g().lineTo(20, 52); g().stroke(); g().restore();
  // the student with the degree, then looking at the two empty slots
  person('student', { x: -120, y: 0, s: 1.04, turn: .2, gaze: t < wt('w6', 9) ? [-.5, -.8] : [.6, -.8], expr: states(t, [[0, 'pleased'], [wt('w6', 10), 'unsure']]), armL: 'rest', armR: states(t, [[0, 'hold'], [wt('w6', 7) - .3, 'raise'], [wt('w6', 9), 'think']]), prop: t < wt('w6', 7) - .3 ? { type: 'diploma', hand: 'R' } : null, noShadow: true }, t);
  person('colleague', { x: 420, y: 0, s: 1.02, turn: -.35, gaze: [-.6, -.6], expr: 'neutral', armL: states(t, [[0, 'rest'], [wt('w6', 12), 'point']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 110, 2600, 50, 14, C.berry, 510, 1.2); cut(-1280, 155, 2560, 900, 6, C.berryD, 511, .6);
  P.books(-640, 110, .9, 512, [C.leaf, C.lemon, C.ocean]); P.plant(120, 110, 1.0, 513, C.lemon, '#4E9A6B', '#357A52'); P.mug(700, 110, .9, C.ocean, 514);
  return cam;
}

// ───────── 6. the catch: a flat line across a paper chart; the jobs board keeps the same few notices
function chartCam(t) { return handheld(camAt(t, [[TR[5].t0, -60, -90, 1.1], [wt('w7', 5), -40, -80, 1.04], [TR[6].t0 + .3, 60, -110, 1.12]]), t, 1.2); }
function chartScene(t) {
  const cam = chartCam(t);
  P.ground(cam, '#E6E4DC', .7); layer(g(), cam, W, FY, 1); wall('#E6E4DC', '#B9AE98');
  const cs = SPR.card(t, TR[5].t0 + .5);
  if (cs > 0) { g().save(); g().translate(-160, -860); g().scale(cs, cs); cut(-320, -190, 640, 380, 12, C.white, 600, 1.1);
    g().strokeStyle = 'rgba(43,34,56,.5)'; g().lineWidth = 5; g().beginPath(); g().moveTo(-270, -150); g().lineTo(-270, 140); g().lineTo(280, 140); g().stroke();
    for (let i = 0; i < 6; i++) { g().fillStyle = 'rgba(43,34,56,.15)'; g().fillRect(-250 + i * 90, 150, 50, 10); }
    const u = clamp((t - wt('w7', 3)) / 1.3); g().strokeStyle = C.berry; g().lineWidth = 12; g().lineCap = 'round'; g().beginPath(); g().moveTo(-250, 10);
    for (let i = 1; i <= 40; i++) { const x = -250 + i / 40 * 510; if (i / 40 > u) break; g().lineTo(x, 10 + Math.sin(i * 1.7) * 4); } g().stroke();
    g().restore(); }
  // a jobs board with three notices that stay put
  cut(290, -1000, 360, 320, 12, C.woodD, 610, 1.1); cut(306, -984, 328, 288, 6, '#C99A64', 611, .3);
  for (let i = 0; i < 3; i++) { cut(330 + i * 100, -940, 80, 100, 4, C.white, 612 + i, .6); P.pin(370 + i * 100, -936, [C.berry, C.ocean, C.sun][i]); }
  person('student', { x: -160, y: 0, s: 1.04, turn: .25, gaze: [-.2, -.8], expr: states(t, [[0, 'curious'], [wt('w7', 5), 'unsure']]), armL: states(t, [[0, 'rest'], [wt('w7', 3), 'think']]), armR: 'rest', noShadow: true }, t);
  person('mentor', { x: 420, y: 0, s: 1.0, turn: -.4, gaze: [-.8, -.2], expr: 'neutral', armL: states(t, [[0, 'rest'], [wt('w7', 8), 'open']]), armR: 'rest', talk: 0, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-760, 240, 5, 400, 1.1, C.ocean, C.oceanD, 620);
  return cam;
}

// ───────── 7. first steps along a college corridor: a minor, an official test booth, the licensure office door
function startCam(t) { return handheld(camAt(t, [[TR[6].t0, -380, -80, 1.06], [wt('w8', 5), -360, -70, 1.04], [wt('w8', 9), 0, -70, 1.04], [wt('w8', 13), 360, -80, 1.02], [DUR, 340, -90, .98]]), t, .6); }
function startScene(t) {
  const cam = startCam(t);
  P.ground(cam, '#E3EAF0', .7); layer(g(), cam, W, FY, 1); wall('#E3EAF0', C.sandD);
  // the minor: a course catalog whose tab sticks out
  const mc = SPR.card(t, wt('w8', 2) - .2);
  if (mc > 0) { g().save(); g().translate(-560, -820); g().rotate(-.05); g().scale(mc, mc); cut(-130, -170, 260, 340, 10, C.ocean, 700); cut(-110, -150, 220, 300, 6, C.white, 701, .3); for (let i = 0; i < 5; i++) { cut(110, -130 + i * 56, 50, 40, 6, [C.leaf, C.sun, C.berry, C.lemon, C.lilac][i], 702 + i, .4, 0, 0); g().fillStyle = 'rgba(43,34,56,.3)'; g().fillRect(-80, -120 + i * 56, 150, 9); } cut(110, -130 + 2 * 56, 90, 40, 6, C.berry, 710, .6, 0, 0); g().restore(); }
  // the test booth: a headset, a microphone, a timer
  cut(-180, -900, 360, 440, 14, C.leaf, 720, 1.1); cut(-160, -880, 320, 400, 8, C.mint, 721, .3);
  const tb = SPR.card(t, wt('w8', 8) - .2);
  if (tb > 0) { g().save(); g().translate(0, -720); g().scale(tb, tb); g().strokeStyle = C.ink; g().lineWidth = 14; g().beginPath(); g().arc(0, 0, 70, Math.PI, 0); g().stroke(); cut(-90, -10, 40, 70, 14, C.ink, 722, .4); cut(50, -10, 40, 70, 14, C.ink, 723, .4); g().strokeStyle = C.berry; g().lineWidth = 6; g().beginPath(); g().arc(0, -140, 40, -Math.PI / 2, -Math.PI / 2 + clamp((t - wt('w8', 9)) / 1.5) * 6.28); g().stroke(); g().restore(); }
  // the licensure office: a door that opens on "ask"
  cut(330, -860, 280, 860, 8, C.sand, 730, 1.1); const op = eo(seg(t, wt('w8', 12), wt('w8', 13) + .3));
  cut(360, -820, 220, 820, 4, '#FFF4DC', 731, .2); g().save(); g().translate(360, 0); g().scale(1 - .7 * op, 1); cut(0, -820, 220, 820, 4, C.berry, 732, .6); cut(180, -420, 22, 22, 11, C.lemon, 733, .2, 0, 0); g().restore();
  if (op > .3) person('mentor', { x: 470, y: 0, s: .96, turn: -.3, gaze: [-.8, -.1], expr: 'pleased', armL: states(t, [[0, 'rest'], [wt('w8', 15), 'wave']]), armR: 'rest', noShadow: true }, t);
  const mv1 = t > wt('w8', 5) && t < wt('w8', 8), mv2 = t > wt('w8', 10) && t < wt('w8', 12);
  person('student', { x: keys(t, [[0, -380], [wt('w8', 5), -380], [wt('w8', 8), -10], [wt('w8', 10), -10], [wt('w8', 12), 220]]), y: 0, s: 1.04, turn: mv1 || mv2 ? .85 : .2, walk: mv1 || mv2 ? { ph: t * 8, amt: 1 } : null,
    gaze: [.5, -.5], expr: states(t, [[0, 'curious'], [wt('w8', 15), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('w8', 2), 'point'], [wt('w8', 5), 'rest'], [VEND('w8') + .3, 'wave']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 4; i++) P.plant(-1000 + i * 620, 120, 1.05, 740 + i, [C.sun, C.ocean][i % 2], '#4E9A6B', '#357A52');
  cut(-1400, 110, 2800, 50, 14, C.leaf, 750, 1.2); cut(-1380, 155, 2760, 900, 6, C.leafD, 751, .6);
  P.books(-380, 110, .9, 752, [C.berry, C.lemon]); P.mug(220, 110, .9, C.berry, 753);
  return cam;
}

// ───────── the silent opening title: two paper strips swing down on strings and are drawn back up before the first line
function openTitle(t) {
  const up = eo(seg(t, VO.w1 - .55, VO.w1 - .1)); if (t < .1 || up >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); P.use(M);
  [['World languages', 390, C.ocean, C.white, .0], ['in K-12 schools', 540, C.ink, C.lemon, .1]].forEach(([txt, y, ink, bg, d], i) => {
    const s = SPR.body(t, .1 + d), yy = lerp(-200, y, Math.min(1.1, s)) - up * (y + 300), sw = (1 - Math.min(1, s)) * .3 * (i ? -1 : 1) + Math.sin(t * 5 + i) * .015 * (1 - up);
    M.save(); M.strokeStyle = 'rgba(43,34,56,.5)'; M.lineWidth = 3; M.beginPath(); M.moveTo(300, 0); M.lineTo(300 + Math.sin(sw) * yy * .2, yy - 60); M.moveTo(780, 0); M.lineTo(780 + Math.sin(sw) * yy * .2, yy - 60); M.stroke(); M.restore();
    M.save(); M.translate(540, yy); M.rotate(sw); M.font = '800 96px Fraunces'; const w = M.measureText(txt).width + 70;
    cut(-w / 2, -68, w, 128, 6, bg, 800 + i); label(txt, 0, 4, 96, ink); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { market: marketScene, interview: interScene, events: eventsScene, mix: mixScene, board: boardScene, tray: trayScene, chart: chartScene, start: startScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'bubble') { const c = marketCam(tr.t0); P.shapeIris(M, A, B, u, bubblePath, (MB.x + 60 - c.x) * c.z + W / 2, (MB.y - c.y) * c.z + FY, c.z, 14); }
    else if (tr.kind === 'peel') P.peel(M, A, B, u, -1);
    else if (tr.kind === 'vblinds') P.blinds(M, A, B, u, 5, true);
    else if (tr.kind === 'page') pageTurn(M, A, B, u);
    else if (tr.kind === 'roll') P.roll(M, A, B, u);
    else if (tr.kind === 'fold') P.fold(M, A, B, u);
    else if (tr.kind === 'strips') P.strips(M, A, B, u, 6, 11);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M); P.grain(M, .2);
  if (!POSTER && t < VO.w1) openTitle(t);
  const te = POSTER ? 1 : eo(seg(t, VEND('w8') + .3, VEND('w8') + .9));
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
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.oceanD; M.fillText('PATHWAYS · TEACH', 540, y0 + 20);
  for (const [txt, y, col, bg, rot] of [['World languages', y0 + 145, C.ocean, C.white, -.03], ['in K-12 schools', y0 + 300, C.ink, C.lemon, .02]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = '800 96px Fraunces'; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.fillRect(-w / 2, -70, w, 130); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink; M.fillText('One official test: the ACTFL Oral Proficiency Interview', 540, y0 + 425);
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
EV.push({ t: .1, type: 'flap', pan: -.2 }, { t: .2, type: 'flap', pan: .2 }, { t: VO.w1 - .55, type: 'title' });
EV.push({ t: wt('w1', 3) - .15, type: 'bubble', n: 2, pan: -.2 }, { t: wt('w1', 5) - .1, type: 'bubble', n: 2, pan: .3 }, { t: wt('w1', 6), type: 'toss', pan: .1 }, { t: wt('w1', 9), type: 'flip', pan: -.5 });
EV.push({ t: TR[0].t0, type: 'grow', d: .75 });
EV.push({ t: wt('w2', 4) - .1, type: 'lift', pan: -.5 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('w2', 4) + i * .12, type: 'dot', i, n: 4, pan: -.5 });
EV.push({ t: wt('w2', 8) - .2, type: 'bubble', n: 2, pan: -.2 }, { t: wt('w2', 8), type: 'pop', pan: .3 }, { t: wt('w2', 10) - .2, type: 'paper', pan: .5 }, { t: wt('w2', 10), type: 'pencil', d: 1.0, pan: .5 });
EV.push({ t: TR[1].t0, type: 'tear', d: .75, pan: -.3 });
EV.push({ t: VO.w3 - .2, type: 'toss', pan: -.6 });
for (let k = 0; k < 4; k++) EV.push({ t: VO.w3 + k * .25, type: 'step', pan: -.6 + k * .1 });
EV.push({ t: wt('w3', 4) - .2, type: 'pop', pan: 0 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('w3', 6) - .2 + i * .1, type: 'flag', i, pan: .4 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('w3', 6) - .1 + i * .12, type: 'ding', pan: .3 + i * .1 });
EV.push({ t: TR[2].t0, type: 'wipe', d: .7, pan: 0 });
EV.push({ t: wt('w4', 5) - .2, type: 'bubble', n: 2, pan: -.4 }, { t: wt('w4', 8) - .2, type: 'bubble', n: 2, pan: .4 }, { t: wt('w4', 11) - .2, type: 'pop', pan: .3 }, { t: VEND('w4') - .3, type: 'paper', pan: -.3 });
EV.push({ t: TR[3].t0, type: 'flip' });
for (let k = 0; k < 6; k++) EV.push({ t: wt('w5', 1) + k * .24, type: 'step', pan: .4 - k * .1 });
EV.push({ t: wt('w5', 8) - .2, type: 'paper', pan: -.2 }, { t: wt('w5', 14), type: 'stamp', pan: -.2 });
EV.push({ t: TR[4].t0, type: 'pull', d: .7 });
EV.push({ t: wt('w6', 7) - .3, type: 'drop', pan: -.3 }, { t: wt('w6', 12), type: 'wobble', d: .5, pan: 0 }, { t: wt('w6', 15), type: 'wobble', d: .5, pan: .3 });
EV.push({ t: TR[5].t0, type: 'flap', pan: 0 }, { t: TR[5].t0 + .5, type: 'pop', pan: -.2 }, { t: wt('w7', 3), type: 'pencil', d: 1.3, pan: -.2 });
EV.push({ t: TR[6].t0, type: 'snip', pan: 0 }, { t: TR[6].t0 + .25, type: 'toss', pan: 0 });
EV.push({ t: wt('w8', 2) - .2, type: 'pop', pan: -.5 }, { t: wt('w8', 8) - .2, type: 'pop', pan: 0 });
for (let i = 0; i < 6; i++) EV.push({ t: wt('w8', 9) + i * .25, type: 'tick', pan: 0 });
for (let k = 0; k < 4; k++) { EV.push({ t: wt('w8', 5) + k * .25, type: 'step', pan: -.4 + k * .1 }); EV.push({ t: wt('w8', 10) + k * .25, type: 'step', pan: 0 + k * .1 }); }
EV.push({ t: wt('w8', 12), type: 'flap', pan: .4 });
EV.push({ t: VEND('w8') + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
