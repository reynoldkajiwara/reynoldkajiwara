// Hawaiian immersion and Hawaiian-medium teaching (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// Care taken: the film says only what the pathway entry says. Hawaiian names appear on screen spelled as in the entry
// (ʻokina U+02BB, kahakō) and are not spoken, because the English voice would mispronounce them. The pictures stay with
// classrooms, people, books and plain buildings; no Hawaiian cultural imagery is drawn, and speech bubbles hold only abstract marks.
// Floor low in frame, a near layer across the bottom third, captions in a slot above the cast; springs from kit/paper.js.
// Scene changes: a worksheet grows to fill the frame, a scissor-cut iris, a slide up, a torn wipe, a whip, a dealt sheet, a page turn.
import { clamp, lerp, seg, eio, eo, h1, keys, states, onTwos } from './kit/util.js';
import { camAt, handheld, layer, makeCanvas, whip, tornWipe, pageTurn, fillWith } from './kit/camera.js';
import { buildChunks, drawCaptions } from './kit/captions.js';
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

// ───────── timing
const GAP = { h1: .35, h2: .5, h3: .5, h4: .45, h5: .55, h6: .5, h7: .6, h8: .55 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const DUR = +(VEND('h8') + 3.0).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'room', b: 'title', kind: 'torn', t0: VO.h2 - .5, d: .75 },
  { a: 'title', b: 'make', kind: 'whip', t0: VO.h3 - .4, d: .42 },
  { a: 'make', b: 'daily', kind: 'fill', t0: VO.h4 - .5, d: .75 },
  { a: 'daily', b: 'gate', kind: 'vslide', t0: VO.h5 - .5, d: .6 },
  { a: 'gate', b: 'programs', kind: 'deal', t0: VO.h6 - .45, d: .65 },
  { a: 'programs', b: 'catch', kind: 'page', t0: VO.h7 - .55, d: .8 },
  { a: 'catch', b: 'start', kind: 'iris', t0: VO.h8 - .5, d: .7 },
];
const SCENE_AT = t => { let s = 'room'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;
const lift = c => ({ ...c, y: c.y + 200 });   // raises every camera so the floor sits near y 1630 and the near layer shows

// palette: sea-glass green, warm sand, plum, saffron, deep teal, ink
const C = { cream: '#F4EAD5', glass: '#D5EBE3', sand: '#EAD7B5', plum: '#7E4E8C', plumD: '#5E3A6A', saffron: '#EFA93A', saffD: '#C2832A', teal: '#24786F', tealD: '#185A53',
  coral: '#E26D57', coralD: '#B44E3C', ink: '#2B2238', sky: '#C2E0E6', pink: '#F2B1A4', white: '#FFFBF1', leaf: '#5FA26C', leafD: '#3F7E4E', kraft: '#D8B98E', kraftD: '#B8956A' };
const ACC = { R: '#C8402B', T: '#1E7A72', P: '#7E4E8C' };
const CAP = {
  h1: [[3, 4, 2, 3], { 4: ACC.R, 6: ACC.T, 8: ACC.P, 11: ACC.P }],
  h2: [[3, 2, 3], { 3: ACC.R, 4: ACC.R, 6: ACC.T }],
  h3: [[4, 3, 3, 3], { 3: ACC.R, 7: ACC.T, 10: ACC.P, 12: ACC.P }],
  h4: [[3, 3, 3, 3], { 5: ACC.R, 7: ACC.T, 8: ACC.T, 10: ACC.P, 11: ACC.P }],
  h5: [[4, 4, 4, 4], { 1: ACC.R, 3: ACC.T, 6: ACC.R, 7: ACC.R, 14: ACC.P, 15: ACC.P }],
  h6: [[3, 4, 3, 3], { 4: ACC.R, 5: ACC.T, 6: ACC.T, 9: ACC.P, 12: ACC.P }],
  h7: [[2, 3, 4, 4, 2, 3], { 1: ACC.R, 6: ACC.R, 13: ACC.T, 14: ACC.T }],
  h8: [[2, 4, 3, 3], { 3: ACC.T, 5: ACC.R, 7: ACC.R, 10: ACC.P }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
function wall(col, floor) { band(-3500, -2600, 7000, 2600, col, .5); band(-3500, 0, 7000, 2000, floor, .5); g().fillStyle = 'rgba(60,35,15,.12)'; g().fillRect(-3500, 0, 7000, 14); }
function desk(x0, x1, col, colD, k, top = -230) { cut(x0, top, x1 - x0, 40, 12, col, k, 1.1); cut(x0 + 20, top + 36, x1 - x0 - 40, -top - 36, 6, colD, k + 1, .7); }
const KID = [['#7A4A30', C.teal], ['#C98E66', C.saffron], ['#B8774E', C.plum], ['#F0C29E', C.coral], ['#5B3A28', C.leaf], ['#A0663F', C.sky]];
function bubble(x, y, s, col, mark, k) {   // a speech bubble with abstract marks only
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); cut(-110, -55, 220, 110, 50, C.white, k, 1);
  const tl = new Path2D(); tl.moveTo(-14, 48); tl.lineTo(-40, 96); tl.lineTo(26, 48); tl.closePath(); g().fillStyle = C.white; g().fill(tl);
  g().strokeStyle = mark; g().lineWidth = 8; g().lineCap = 'round'; for (let i = 0; i < 3; i++) { g().beginPath(); g().moveTo(-70 + i * 50, 0); g().quadraticCurveTo(-52 + i * 50, -18 - 6 * (i % 2), -34 + i * 50, 0); g().stroke(); }
  g().restore();
}

// ───────── 1. an immersion classroom: all subjects, preschool through grade 12
function roomCam(t) { return lift(handheld(camAt(t, [[0, 0, -260, 1.16], [wt('h1', 4), 0, -230, 1.06], [wt('h1', 8) - .2, 60, -200, .98], [TR[0].t0 + TR[0].d, 80, -200, 1.02]]), t, .6)); }
function roomScene(t) {
  const cam = roomCam(t);
  P.ground(cam, C.glass, .7); layer(g(), cam, W, FY, 1); wall(C.glass, C.kraft);
  // three subject cards (icons only): numbers, science, reading
  const sub = [[-360, C.saffron, 'num'], [0, C.sky, 'sci'], [360, C.pink, 'read']];
  sub.forEach(([x, col, ic], i) => { const s = SPR.card(t, wt('h1', 3) + i * .18 - .2); if (s <= 0) return; g().save(); g().translate(x, -900); g().rotate((i - 1) * .04); g().scale(s, s); cut(-130, -110, 260, 220, 12, col, 10 + i);
    g().strokeStyle = C.ink; g().fillStyle = C.ink; g().lineWidth = 12; g().lineCap = 'round';
    if (ic === 'num') { g().beginPath(); g().moveTo(-70, 0); g().lineTo(-10, 0); g().moveTo(-40, -30); g().lineTo(-40, 30); g().moveTo(20, -10); g().lineTo(80, -10); g().moveTo(20, 14); g().lineTo(80, 14); g().stroke(); }
    else if (ic === 'sci') { const p = new Path2D(); p.moveTo(-26, -60); p.lineTo(-26, -10); p.lineTo(-66, 60); p.lineTo(66, 60); p.lineTo(26, -10); p.lineTo(26, -60); p.closePath(); g().lineWidth = 8; g().stroke(p); g().fillStyle = C.teal; g().fillRect(-50, 30, 100, 26); }
    else { cut(-80, -50, 76, 110, 6, C.white, 20); cut(4, -50, 76, 110, 6, C.white, 21); g().fillStyle = 'rgba(43,34,56,.4)'; for (let k = 0; k < 3; k++) { g().fillRect(-66, -30 + k * 26, 50, 7); g().fillRect(18, -30 + k * 26, 50, 7); } }
    g().restore(); P.tape(x, -1010, 90, (i - 1) * .2); });
  // preschool through grade 12: a growth chart of thirteen steps
  const gs = eo(seg(t, wt('h1', 8) - .2, wt('h1', 11) + .3));
  for (let i = 0; i < 13; i++) { if (gs * 13 < i) break; const x = -540 + i * 84, h = 30 + i * 22; cut(x, -560 - h, 70, h, 6, i % 2 ? C.teal : C.plum, 40 + i, .6); }
  if (gs > 0) tag('preschool', -500, -500, 30, C.white, C.ink, -.03, SPR.card(t, wt('h1', 8)), 60);
  if (gs > .9) tag('grade 12', 470, -900 + 30, 30, C.white, C.ink, .03, SPR.card(t, wt('h1', 11) - .1), 61);
  // the teacher, and children at low tables
  person('mentor', { x: 380, y: 0, s: 1.04, turn: -.35, gaze: [-.7, -.2], expr: states(t, [[0, 'pleased'], [wt('h1', 6), 'curious'], [wt('h1', 9), 'pleased']]), talk: t > .4 && t < VEND('h1') ? .55 : 0,
    armL: states(t, [[0, 'rest'], [wt('h1', 3), 'present'], [wt('h1', 8), 'point']]), armR: 'rest' }, t);
  for (let i = 0; i < 3; i++) P.child(-480 + i * 220, -40, .95, KID[i][0], KID[i][1], i, t, .6);
  desk(-640, 140, C.saffron, C.saffD, 70, -150);
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 4; i++) P.child(-650 + i * 430, 330, 1.25, KID[i + 2][0], KID[i + 2][1], i + 9, t, i % 2 ? .4 : -.4);
  cut(-1100, 180, 2200, 50, 14, C.coral, 80, 1.2); cut(-1080, 225, 2160, 900, 6, C.coralD, 81, .6);
  return cam;
}

// ───────── 2. the title
function titleCam(t) { return lift(handheld(camAt(t, [[TR[0].t0, 0, -280, 1.1], [VEND('h2'), 0, -260, 1.0], [TR[1].t0 + .3, 0, -260, 1.02]]), t, .6)); }
function titleScene(t) {
  const cam = titleCam(t);
  P.ground(cam, C.sand, .7); layer(g(), cam, W, FY, 1); wall(C.sand, C.kraftD);
  [['Hawaiian immersion', -900, C.teal, C.white, -.025, 3], ['and Hawaiian-medium', -770, C.ink, C.saffron, .02, 6], ['teaching', -640, C.plum, C.white, -.02, 8]].forEach(([txt, y, ink, bg, rot, wi], i) => {
    const s = SPR.text(t, wt('h2', wi) - .3); if (s <= 0) return;
    g().save(); g().translate(0, y); g().rotate(rot + P.jit(i, .01)); g().scale(s, s); g().font = '800 78px Fraunces'; const w = g().measureText(txt).width + 60;
    cut(-w / 2, -52, w, 104, 6, bg, i + 40); label(txt, 0, 4, 78, ink); tape(-w / 2 + 20, -44, 90, -.5); g().restore();
  });
  // the language, named as in the entry
  tag('ʻŌlelo Hawaiʻi', -10, -548, 40, C.sky, C.ink, .02, SPR.card(t, wt('h2', 4)), 50);
  [['colleague', -320, .2], ['mentor', 0, 0], ['student', 320, .35]].forEach(([id, x, d]) => { const u = SPR.body(t, VO.h2 + .2 + d); if (u <= 0) return;
    person(id, { x, y: 380 - 380 * u, s: .96, turn: x / -900, gaze: [0, -.6], expr: 'pleased', armR: id === 'student' ? 'wave' : 'rest', armL: 'rest', noShadow: true }, t); });
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 8; i++) blob(-1300 + i * 380, 200 + (i % 2) * 40, 250, 190, i % 2 ? C.leafD : C.leaf, i + 60, 1.1);
  return cam;
}

// ───────── 3. writing their own materials: a thin shelf, then pages made by hand
const QUIZ = { x: 330, y: -760 };
function makeCam(t) { return lift(handheld(camAt(t, [[TR[1].t0, -300, -260, 1.12], [wt('h3', 4), -260, -260, 1.08], [wt('h3', 7), 0, -260, 1.04], [wt('h3', 12), 150, -270, 1.06], [TR[2].t0 + .3, 200, -280, 1.1]]), t, .7)); }
function makeScene(t) {
  const cam = makeCam(t);
  P.ground(cam, '#F3E2CC', .7); layer(g(), cam, W, FY, 1); wall('#F3E2CC', C.kraft);
  // a long shelf holding only two books
  cut(-760, -640, 560, 30, 6, C.kraftD, 1, 1.1); cut(-740, -610, 22, 90, 4, C.kraftD, 2); cut(-240, -610, 22, 90, 4, C.kraftD, 3);
  cut(-700, -790, 44, 150, 6, C.plum, 4, .8); cut(-650, -770, 40, 130, 6, C.teal, 5, .8);
  tag('published resources', -480, -880, 30, C.white, C.ink, -.03, SPR.card(t, wt('h3', 1) - .2), 6);
  const th = SPR.card(t, wt('h3', 3) - .1); if (th > 0) tag('thin', -380, -720, 40, C.pink, C.ink, .05, th, 7);
  // materials stack up as she writes them; then an assessment page
  const nM = Math.floor(clamp((t - wt('h3', 7)) / 1.2) * 5);
  for (let i = 0; i < nM; i++) P.sheet(-30 + i * 6, -820 - i * 26, 230, 160, (h1(i) - .5) * .12, 1, 20 + i, 4, 1);
  if (nM > 0) tag('materials', -20, -1010, 34, C.saffron, C.ink, -.02, SPR.card(t, wt('h3', 10) - .1), 26);
  const qs = SPR.card(t, wt('h3', 12) - .25);
  if (qs > 0) { g().save(); g().translate(QUIZ.x, QUIZ.y); g().rotate(.04); g().scale(qs, qs); cut(-150, -190, 300, 380, 8, C.white, 30); label('assessment', 0, -140, 32, C.plum, 0, 1, 800);
    for (let i = 0; i < 4; i++) { g().strokeStyle = C.ink; g().lineWidth = 4; g().strokeRect(-110, -80 + i * 64, 30, 30); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-60, -70 + i * 64, 150 - i * 16, 10); }
    g().restore(); }
  person('mentor', { x: -140, y: -6, s: 1.02, sit: 1, turn: .25, noShadow: true, gaze: t < wt('h3', 5) ? [-.8, -.4] : [.3, .7], expr: states(t, [[0, 'unsure'], [wt('h3', 7), 'curious'], [wt('h3', 12), 'pleased']]),
    armR: t > wt('h3', 6) ? 'type' : 'rest', armL: states(t, [[0, 'rest'], [wt('h3', 1), 'point'], [wt('h3', 5), 'rest']]) }, t);
  desk(-460, 260, C.teal, C.tealD, 40);
  if (t > wt('h3', 6)) P.pencil(-60 + Math.sin(onTwos(t) * 9) * 30, -250, -.5, .8);
  layer(g(), cam, W, FY, 1.3);
  band(-3000, 240, 6000, 900, '#A88158', .5); P.plant(-620, 260, 1.4, 3, C.plum, C.leaf, C.leafD); P.books(560, 300, 1.3, 9, [C.saffron, C.teal, C.coral, C.plum]);
  return cam;
}

// ───────── 4. part of bringing a language back into daily use (plain street, people talking; bubbles hold no words)
function dailyCam(t) { return lift(handheld(camAt(t, [[TR[2].t0, 0, -260, 1.1], [VO.h4 + .9, 0, -240, .9], [wt('h4', 9), 40, -240, .88], [TR[3].t0 + .2, 40, -300, .92]]), t, .6)); }
function dailyScene(t) {
  const cam = dailyCam(t);
  P.ground(cam, '#FFF3DC', .45); layer(g(), cam, W, FY, .5);
  for (let i = 0; i < 5; i++) blob(-900 + i * 450, -1450 + (i % 2) * 70, 170, 56, C.white, i, .5);
  layer(g(), cam, W, FY, 1);
  // a school on the left, a home and a shop on the right: plain buildings
  cut(-980, -760, 520, 760, 10, '#F2E2C6', 1, 1.2); cut(-1010, -800, 580, 60, 8, C.teal, 2); for (let i = 0; i < 4; i++) cut(-940 + i * 120, -640, 70, 90, 6, C.sky, 3 + i, .4);
  cut(420, -560, 360, 560, 10, C.white, 10, 1.2); const roof = new Path2D(); roof.moveTo(390, -550); roof.lineTo(600, -740); roof.lineTo(810, -550); roof.closePath(); P.cutPath(roof, C.plum, 1.2); cut(560, -240, 90, 240, [30, 30, 0, 0], C.saffron, 11, .6);
  band(-3000, 0, 6000, 2000, '#C9C2A8', .5);
  // people talk: bubbles pass from the classroom door to the street to home
  const b0 = wt('h4', 5);
  [[-560, -560, C.teal, 0], [-60, -640, C.plum, .45], [330, -660, C.coral, .9]].forEach(([x, y, col, d], i) => bubble(x, y + Math.sin(onTwos(t) * 2 + i) * 6, SPR.card(t, b0 + d), col, col, 30 + i));
  // daily use: a day passing, a sun card arcing over
  const du = seg(t, wt('h4', 9), wt('h4', 11) + 1.0); if (du > 0) { g().save(); g().translate(lerp(-500, 500, du), -1000 - Math.sin(du * Math.PI) * 180); blob(0, 0, 70, 70, C.saffron, 40, .8); g().restore(); }
  P.child(-640, 0, .9, KID[0][0], KID[0][1], 20, t, .5);
  person('mentor', { x: -420, y: 0, s: .98, turn: .4, gaze: [.6, -.2], expr: 'pleased', talk: t > b0 && t < b0 + .8 ? .6 : 0, armR: states(t, [[0, 'rest'], [b0, 'wave'], [b0 + 1.2, 'rest']]), armL: 'rest' }, t);
  person('student', { x: 40, y: 10, s: 1.0, turn: .2, gaze: [-.6, -.3], expr: 'pleased', talk: t > b0 + .45 && t < b0 + 1.2 ? .6 : 0, armR: 'rest', armL: 'rest', prop: { type: 'book', hand: 'R', color: C.saffron } }, t);
  person('colleague', { x: 330, y: 10, s: 1.02, turn: -.3, gaze: [-.7, -.2], expr: states(t, [[0, 'neutral'], [b0 + .9, 'pleased']]), talk: t > b0 + .9 && t < b0 + 1.7 ? .6 : 0, armL: states(t, [[0, 'rest'], [b0 + .9, 'open']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 120, 2600, 40, 8, '#8C8C9C', 50, 1.1); band(-3000, 160, 6000, 900, '#B4AC92', .4);
  P.plant(-560, 260, 1.3, 5, C.coral, C.leaf, C.leafD); P.plant(600, 260, 1.2, 6, C.saffron, C.leaf, C.leafD);
  return cam;
}

// ───────── 5. the real gate: high proficiency in Hawaiian; and a public school post also needs a license
function gateCam(t) { return lift(handheld(camAt(t, [[TR[3].t0, 0, -320, 1.12], [VO.h5 + .8, -20, -270, 1.0], [TR[4].t0 + .2, 40, -280, 1.04]]), t, .7)); }
function gateScene(t) {
  const cam = gateCam(t);
  P.ground(cam, '#DDE9EF', .7); layer(g(), cam, W, FY, 1); wall('#DDE9EF', '#BCA98A');
  // a paper gate with its sign
  const gs = SPR.card(t, wt('h5', 6) - .3);
  cut(-440, -900, 60, 900, 8, C.tealD, 1, 1.2); cut(-40, -900, 60, 900, 8, C.tealD, 2, 1.2);
  cut(-460, -920, 500, 40, 10, C.teal, 3, 1.1);   // top beam
  for (let i = 0; i < 6; i++) cut(-360 + i * 58, -880, 24, 880, 6, C.teal, 4 + i, .7);   // pickets
  if (gs > 0) { g().save(); g().translate(-210, -1000); g().scale(gs * .92, gs * .92); cut(-260, -70, 520, 140, 10, C.white, 10, 1.1); label('high proficiency', 0, -16, 38, C.teal, 0, 1, 800); label('in Hawaiian', 0, 30, 34, C.ink, 0, 1, 700); g().restore(); }
  // a public school building, and the license card that lands on it
  cut(150, -820, 440, 820, 10, '#F2E2C6', 20, 1.2); cut(120, -860, 500, 60, 8, C.coral, 21); label('public school', 370, -760, 34, C.ink, 0, 1, 800);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) cut(195 + c * 135, -680 + r * 200, 85, 120, 6, C.sky, 22 + r * 3 + c, .4);
  const ls = SPR.card(t, wt('h5', 14) - .25);
  if (ls > 0) { g().save(); g().translate(370, -330); g().rotate(-.05); g().scale(ls * .9, ls * .9); cut(-170, -90, 340, 180, 12, C.saffron, 30, 1.2); label('teaching', 0, -26, 40, C.ink, 0, 1, 800); label('license', 0, 26, 40, C.ink, 0, 1, 800); g().restore(); }
  person('student', { x: -200, y: 0, s: 1.04, turn: keys(t, [[0, -.1], [wt('h5', 9), -.1], [wt('h5', 10), .5]]), gaze: t < wt('h5', 9) ? [0, -1] : [.9, -.3], expr: states(t, [[0, 'curious'], [wt('h5', 6), 'unsure'], [wt('h5', 12), 'curious']]),
    armL: states(t, [[0, 'rest'], [wt('h5', 4), 'think'], [wt('h5', 9), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-640, 230, 4, 420, 1.12, C.plum, C.plumD, 60);
  return cam;
}

// ───────── 6. two programs that can directly certify immersion teachers
function progCam(t) { return lift(handheld(camAt(t, [[TR[4].t0, 0, -300, 1.08], [wt('h6', 7), 0, -280, .97], [TR[5].t0 + .2, 0, -300, 1.0]]), t, .7)); }
function progScene(t) {
  const cam = progCam(t);
  P.ground(cam, '#F2E5D0', .7); layer(g(), cam, W, FY, 1); wall('#F2E5D0', C.kraftD);
  tag('certify Kaiapuni teachers', 0, -1000, 34, C.white, C.ink, -.02, SPR.card(t, wt('h6', 4) - .1), 1);
  [[-260, 9, C.teal, ['College of Education', 'UH Mānoa']], [260, 12, C.plum, ['Ka Haka ʻUla O Keʻelikōlani', 'UH Hilo']]].forEach(([x, wi, col, lines], i) => {
    const s = SPR.card(t, wt('h6', wi) - .3); if (s <= 0) return;
    g().save(); g().translate(x, -760); g().rotate((i ? .03 : -.03)); g().scale(s, s); cut(-245, -140, 490, 280, 14, col, 10 + i, 1.2);
    label(lines[0], 0, -40, lines[0].length > 22 ? 30 : 36, C.white, 0, 1, 800); label(lines[1], 0, 40, 44, C.saffron, 0, 1, 800); g().restore(); P.tape(x, -900, 100, i ? .1 : -.1);
  });
  person('student', { x: -40, y: 0, s: 1.04, turn: keys(t, [[0, 0], [wt('h6', 8), -.4], [wt('h6', 11), .4]]), gaze: t < wt('h6', 8) ? [0, -.8] : t < wt('h6', 11) ? [-.8, -.7] : [.8, -.7], expr: states(t, [[0, 'curious'], [wt('h6', 12), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('h6', 8), 'point'], [wt('h6', 11), 'rest']]), armR: states(t, [[0, 'rest'], [wt('h6', 11), 'point']]) }, t);
  person('mentor', { x: 420, y: 10, s: 1.0, turn: -.4, gaze: [-.7, -.2], expr: 'pleased', armR: 'rest', armL: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1100, 110, 2200, 50, 14, C.teal, 50, 1.2); cut(-1080, 155, 2160, 900, 6, C.tealD, 51, .6);
  for (let i = 0; i < 3; i++) P.sheet(-460 + i * 420, 90, 200, 120, (h1(i + 3) - .5) * .3, 1, 52 + i, 3, 1);
  return cam;
}

// ───────── 7. the catch: years of study; responsibilities beyond the job description
const DESC = { x: 300, y: -760 };
function catchCam(t) { return lift(handheld(camAt(t, [[TR[5].t0, -200, -300, 1.1], [wt('h7', 6), -220, -280, 1.06], [wt('h7', 12), 200, -280, 1.04], [TR[6].t0 + .2, 260, -300, 1.12]]), t, .7)); }
function catchScene(t) {
  const cam = catchCam(t);
  P.ground(cam, '#E8E3D6', .7); layer(g(), cam, W, FY, 1); wall('#E8E3D6', '#BCA98A');
  // years of study: a tall stack of semester books
  const ny = Math.floor(clamp((t - wt('h7', 5) + .2) / 1.4) * 8);
  for (let i = 0; i < ny; i++) { const w = 300 - (i % 3) * 30; cut(-380 - w / 2 + (h1(i) - .5) * 30, -60 - i * 62, w, 56, 6, [C.teal, C.saffron, C.plum, C.coral][i % 4], 10 + i, .8); }
  if (ny > 2) tag('years of study', -380, -620, 34, C.white, C.ink, -.03, SPR.card(t, wt('h7', 6)), 20);
  // the job description, and responsibilities that reach past its edges
  const js = SPR.card(t, wt('h7', 12) - .3);
  if (js > 0) { g().save(); g().translate(DESC.x, DESC.y); g().scale(js, js); cut(-140, -170, 280, 340, 8, C.white, 30, 1.1); label('job description', 0, -120, 28, C.ink, 0, 1, 800);
    g().fillStyle = 'rgba(43,34,56,.35)'; for (let i = 0; i < 5; i++) g().fillRect(-100, -70 + i * 40, 200 - (i % 2) * 40, 10); g().restore(); }
  const ring = eo(seg(t, wt('h7', 13) - .1, wt('h7', 14) + .5));
  if (ring > 0) { g().save(); g().setLineDash([16, 14]); g().strokeStyle = C.coral; g().lineWidth = 7; g().beginPath(); g().ellipse(DESC.x, DESC.y, 280 * ring, 260 * ring, 0, 0, 6.3); g().stroke(); g().restore();
    tag('families', DESC.x - 200, DESC.y - 250, 32, C.pink, C.ink, -.05, SPR.card(t, wt('h7', 14)), 40); tag('community', DESC.x + 180, DESC.y + 240, 32, C.sky, C.ink, .04, SPR.card(t, wt('h7', 15)), 41); }
  person('student', { x: -160, y: 0, s: 1.02, turn: keys(t, [[0, -.3], [wt('h7', 11), -.3], [wt('h7', 12), .4]]), gaze: t < wt('h7', 11) ? [-.7, -.8] : [.8, -.5], expr: states(t, [[0, 'curious'], [wt('h7', 6), 'unsure'], [wt('h7', 16), 'curious']]), armL: 'rest', armR: 'rest' }, t);
  person('mentor', { x: 560, y: 10, s: .98, turn: -.4, gaze: [-.8, -.3], expr: 'neutral', armL: states(t, [[0, 'rest'], [wt('h7', 12), 'present'], [wt('h7', 16), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-760, 230, 5, 400, 1.1, C.teal, C.tealD, 70);
  return cam;
}

// ───────── 8. first steps: Hawaiian every semester; volunteer in an immersion classroom
function startCam(t) { return lift(handheld(camAt(t, [[TR[6].t0, -240, -280, 1.12], [wt('h8', 6), -240, -260, 1.06], [wt('h8', 8), 200, -260, 1.04], [DUR, 160, -260, .98]]), t, .6)); }
function startScene(t) {
  const cam = startCam(t);
  P.ground(cam, '#F1E6D2', .7); layer(g(), cam, W, FY, 1); wall('#F1E6D2', C.kraft);
  // every semester: a row of eight small cards ticked off
  const n = Math.floor(clamp((t - wt('h8', 3)) / 1.3) * 8);
  for (let i = 0; i < 8; i++) { const x = -610 + i * 100; cut(x - 40, -960, 80, 100, 6, i < n ? C.teal : C.white, 10 + i, .6); if (i < n) { g().strokeStyle = C.white; g().lineWidth = 9; g().lineCap = 'round'; g().beginPath(); g().moveTo(x - 18, -910); g().lineTo(x - 4, -896); g().lineTo(x + 20, -928); g().stroke(); } }
  tag('Hawaiian, every semester', -260, -1040, 32, C.saffron, C.ink, -.02, SPR.card(t, wt('h8', 3) - .2), 20);
  tag('Kaiapuni or Pūnana Leo classroom', 260, -760, 30, C.white, C.ink, .02, SPR.card(t, wt('h8', 10) - .2), 21);
  // the student studying, then helping at a children's table
  const mv = t > wt('h8', 7) - .2 && t < wt('h8', 8) + .5;
  person('student', { x: keys(t, [[0, -360], [wt('h8', 7) - .2, -360], [wt('h8', 8) + .5, 150]]), y: 0, s: 1.02, turn: mv ? .85 : keys(t, [[0, .2], [wt('h8', 8) + .6, .3]]), walk: mv ? { ph: t * 8, amt: 1 } : null,
    gaze: t < wt('h8', 7) ? [.2, .6] : [.7, .5], expr: states(t, [[0, 'curious'], [wt('h8', 9), 'pleased']]), armR: states(t, [[0, 'hold'], [wt('h8', 7) - .2, 'rest'], [wt('h8', 9), 'point'], [VEND('h8') + .2, 'wave']]), armL: 'rest',
    prop: t < wt('h8', 7) - .2 ? { type: 'book', hand: 'R', color: C.teal } : null }, t);
  for (let i = 0; i < 3; i++) P.child(300 + i * 170, -40, .8, KID[i + 1][0], KID[i + 1][1], 30 + i, t, -.4);
  desk(240, 820, C.saffron, C.saffD, 40, -130);
  person('mentor', { x: 680, y: 10, s: .98, turn: -.4, gaze: [-.8, .2], expr: 'pleased', armR: 'rest', armL: states(t, [[0, 'rest'], [wt('h8', 9), 'open']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1100, 110, 2200, 50, 14, C.plum, 50, 1.2); cut(-1080, 155, 2160, 900, 6, C.plumD, 51, .6);
  P.books(-480, 110, 1.0, 52, [C.teal, C.saffron, C.coral]); P.mug(160, 110, .9, C.saffron, 53); P.plant(600, 110, .8, 54, C.teal);
  return cam;
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { room: roomScene, title: titleScene, make: makeScene, daily: dailyScene, gate: gateScene, programs: progScene, catch: catchScene, start: startScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'torn') tornWipe(M, A, B, u, 13);
    else if (tr.kind === 'whip') whip(M, A, B, u, 1);
    else if (tr.kind === 'vslide') P.slide(M, A, B, u, -1, true);
    else if (tr.kind === 'deal') P.deal(M, A, B, u, 1);
    else if (tr.kind === 'page') pageTurn(M, A, B, u);
    else if (tr.kind === 'fill') {   // the assessment page grows until its paper is the next scene's sky
      const c = makeCam(t), px = (QUIZ.x - c.x) * c.z + W / 2, py = (QUIZ.y - c.y) * c.z + FY;
      fillWith(M, A, B, u, (gg, k) => { gg.save(); gg.translate(px, py); gg.scale(k * c.z, k * c.z); gg.rotate(.04); gg.fillStyle = '#FFF3DC'; gg.shadowColor = 'rgba(70,40,18,.3)'; gg.shadowBlur = 20; gg.fillRect(-150, -190, 300, 380); gg.restore(); }, '#FFF3DC', 18);
    } else if (tr.kind === 'iris') { const c = catchCam(t); P.scissorIris(M, A, B, u, (DESC.x - c.x) * c.z + W / 2, (DESC.y - c.y) * c.z + FY, 60); }
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M); P.grain(M, .2);
  const te = POSTER ? 1 : eo(seg(t, VEND('h8') + .3, VEND('h8') + .9));
  if (te < .2 && !POSTER) {
    drawCaptions(M, t, CHUNKS, 'paper', { y: CAPY, grow: (t, t0) => SPR.text(t, t0) });
    const c = CHUNKS.find(c => t >= c.t0 && t < c.t1); if (c) P.QA.cap = { ...P.capRect(M, c, 504, CAPY), text: c.text };
  }
  if (te > 0) title(te);
}
function title(a) {
  M.save(); M.globalAlpha = a; M.setTransform(1, 0, 0, 1, 0, 0);
  const k = POSTER ? 1 : SPR.text(a * .6, 0), y0 = 260;
  M.fillStyle = POSTER ? '#F4EAD5' : 'rgba(244,234,213,.9)'; M.fillRect(0, y0 - 40, W, 560); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 520, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.teal; M.fillText('PATHWAYS · TEACH', 540, y0 + 20);
  for (const [txt, y, col, bg, rot] of [['Hawaiian immersion', y0 + 135, C.teal, C.white, -.03], ['and Hawaiian-medium', y0 + 275, C.ink, C.saffron, .02]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = '800 84px Fraunces'; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.fillRect(-w / 2, -66, w, 124); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '700 52px Fraunces'; M.fillStyle = C.ink; M.fillText('teaching', 540, y0 + 410);
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
for (let i = 0; i < 3; i++) EV.push({ t: wt('h1', 3) + i * .18 - .2, type: 'paper', pan: -.4 + .4 * i });
for (let i = 0; i < 13; i++) EV.push({ t: wt('h1', 8) - .2 + i * (wt('h1', 11) + .5 - wt('h1', 8)) / 13, type: 'dot', i: Math.min(i, 12), n: 13, pan: -.5 + i * .08 });
EV.push({ t: TR[0].t0, type: 'tear', d: .75 });
for (const wi of [3, 6, 8]) EV.push({ t: wt('h2', wi) - .3, type: 'paper', pan: 0 });
EV.push({ t: wt('h2', 4), type: 'pop', pan: 0 });
for (const d of [.2, .4, .55]) EV.push({ t: VO.h2 + d, type: 'pop', pan: [-.4, 0, .4][[.2, .4, .55].indexOf(d)] });
EV.push({ t: TR[1].t0, type: 'whip', d: .42 });
EV.push({ t: wt('h3', 1) - .2, type: 'paper', pan: -.4 }, { t: wt('h3', 3) - .1, type: 'pop', pan: -.3 });
for (let i = 0; i < 5; i++) EV.push({ t: wt('h3', 7) + (i + 1) * .24, type: 'paper', pan: 0 });
EV.push({ t: wt('h3', 6), type: 'pencil', d: 2.0, pan: -.1 }, { t: wt('h3', 12) - .25, type: 'land', pan: .4 });
EV.push({ t: TR[2].t0, type: 'grow', d: .75 });
for (const d of [0, .45, .9]) EV.push({ t: wt('h4', 5) + d, type: 'bubble', n: 3, pan: -.4 + d });
EV.push({ t: wt('h4', 9), type: 'pull', d: 1.4 });
EV.push({ t: TR[3].t0, type: 'whip', d: .6 });
EV.push({ t: wt('h5', 6) - .3, type: 'land', pan: -.3 }, { t: wt('h5', 14) - .25, type: 'stamp', pan: .3 });
EV.push({ t: TR[4].t0, type: 'toss', pan: 0 }, { t: TR[4].t0 + .5, type: 'land', pan: 0 });
EV.push({ t: wt('h6', 4) - .1, type: 'paper', pan: 0 }, { t: wt('h6', 9) - .3, type: 'land', pan: -.3 }, { t: wt('h6', 12) - .3, type: 'land', pan: .3 });
EV.push({ t: TR[5].t0, type: 'flip' });
for (let i = 0; i < 8; i++) EV.push({ t: wt('h7', 5) - .2 + (i + 1) / 8 * 1.4, type: 'land', pan: -.3 });
EV.push({ t: wt('h7', 12) - .3, type: 'paper', pan: .3 }, { t: wt('h7', 13) - .1, type: 'arc', d: .6, pan: .3 }, { t: wt('h7', 14), type: 'pop', pan: .1 }, { t: wt('h7', 15), type: 'pop', pan: .5 });
EV.push({ t: TR[6].t0, type: 'snip', pan: 0 }, { t: TR[6].t0 + .2, type: 'snip', pan: 0 });
for (let i = 0; i < 8; i++) EV.push({ t: wt('h8', 3) + (i + 1) / 8 * 1.3, type: 'tick', pan: -.3 + i * .05 });
for (let k = 0; k < 4; k++) EV.push({ t: wt('h8', 7) - .2 + k * .25, type: 'step', pan: -.2 + k * .15 });
EV.push({ t: wt('h8', 10) - .2, type: 'pop', pan: .3 }, { t: VEND('h8') + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
