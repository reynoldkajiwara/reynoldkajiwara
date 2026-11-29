// Curriculum, materials and educational publishing (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// Settings new to the series: a writer's corkboard where texts and tasks are put in order, an editor's desk with a spirit
// level and a small press, a district curriculum office with a standards chart, an office and a kitchen table side by side,
// an editorial assistant's desk, a classroom that leads to a graduate hood, an editors' room with a gently falling line, and a
// first unit tried and revised. Book spines and pages carry lines and shapes, never titles, and no real publisher is shown.
// Scene changes: a page turn, a roll from the press, a dealt sheet, vertical blinds, a peel, a scissor-cut iris from a book's
// seal, and a book-shaped opening. The title is shown once, in silence, before the first line.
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

// ───────── timing (the gap before m1 holds the silent title)
const GAP = { m1: 1.5, m2: .45, m3: .45, m4: .45, m5: .45, m6: .4, m7: .5, m8: .45 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const DUR = +(VEND('m8') + 2.7).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'writer', b: 'editor', kind: 'page', t0: VO.m2 - .5, d: .75 },
  { a: 'editor', b: 'district', kind: 'roll', t0: VO.m3 - .5, d: .7 },
  { a: 'district', b: 'mix', kind: 'deal', t0: VO.m4 - .5, d: .7 },
  { a: 'mix', b: 'assist', kind: 'vblinds', t0: VO.m5 - .5, d: .7 },
  { a: 'assist', b: 'path', kind: 'peel', t0: VO.m6 - .45, d: .7 },
  { a: 'path', b: 'catch', kind: 'scissor', t0: VO.m7 - .5, d: .75 },
  { a: 'catch', b: 'start', kind: 'book', t0: VO.m8 - .5, d: .75 },
];
const SCENE_AT = t => { let s = 'writer'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;

// palette: ink blue, brick red, ochre, sage, plum, paper cream, ink
const C = { cream: '#F4EAD5', blue: '#355C8C', blueD: '#26446B', brick: '#C2553F', brickD: '#963D2D', ochre: '#D9A441', ochreD: '#B0812A', sage: '#7FA37A', sageD: '#5C7F58',
  plum: '#7E4E8C', plumD: '#5C3768', ink: '#2B2238', white: '#FFFBF1', sky: '#C9DCEC', pink: '#F2B6B0', mint: '#CFE7DC', wood: '#9A6A44', woodD: '#744C2E', sand: '#E9D7B5', sandD: '#C9B48D', cork: '#C99A64' };
const ACC = { R: '#C8402B', T: '#1E7A72', P: '#7E4E8C' };
const CAP = {
  m1: [[3, 3, 3, 5], { 0: ACC.P, 1: ACC.P, 4: ACC.R, 8: ACC.T, 11: ACC.R, 13: ACC.T }],
  m2: [[3, 4, 4, 4], { 0: ACC.P, 1: ACC.T, 3: ACC.R, 6: ACC.R, 10: ACC.T, 14: ACC.R }],
  m3: [[2, 3, 2, 5], { 0: ACC.P, 1: ACC.P, 5: ACC.T, 8: ACC.R, 11: ACC.R }],
  m4: [[4, 3, 4, 3], { 2: ACC.T, 5: ACC.R, 8: ACC.P, 13: ACC.T }],
  m5: [[3, 2, 4], { 0: ACC.P, 1: ACC.P, 7: ACC.R, 8: ACC.R }],
  m6: [[4, 4, 3], { 0: ACC.P, 6: ACC.T, 7: ACC.T, 10: ACC.R }],
  m7: [[2, 5, 5, 2], { 1: ACC.R, 9: ACC.R, 10: ACC.R, 11: ACC.R, 13: ACC.P }],
  m8: [[2, 3, 5, 4, 2], { 1: ACC.T, 4: ACC.R, 6: ACC.P, 13: ACC.T, 15: ACC.R }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
function wall(col, floor) { band(-3500, -2600, 7000, 2600, col, .5); band(-3500, 0, 7000, 2000, floor, .5); g().fillStyle = 'rgba(60,35,15,.12)'; g().fillRect(-3500, 0, 7000, 14); }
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
// a book, closed (cover facing us) or as a spine; no titles, only shapes
function bookCover(x, y, s, col, k, rot = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); cut(-90, -120, 180, 240, 8, col, k, 1); cut(-90, -120, 22, 240, 4, 'rgba(0,0,0,.18)', 0, 0, 0, 0); blob(10, -30, 40, 40, C.white, k + 1, .2, 0); cut(-40, 50, 100, 12, 4, 'rgba(255,251,241,.7)', 0, 0, 0, 0); cut(-40, 72, 70, 10, 4, 'rgba(255,251,241,.5)', 0, 0, 0, 0); g().restore(); }
function shelf(x, y, w, n, k, cols) { cut(x, y, w, 22, 6, C.woodD, k, .9); for (let i = 0; i < n; i++) { const bw = 34 + h1(i + k) * 26, bh = 120 + h1(i * 3 + k) * 60; cut(x + 16 + i * (w - 32) / n, y - bh, bw, bh, 4, cols[i % cols.length], k + 1 + i, .5); } }

// ───────── 0. the writer's corkboard: texts and tasks are pinned in order; a learner token walks the path they make
const CARD = [[-420, -980, 'text'], [-150, -900, 'task'], [120, -980, 'text'], [390, -900, 'task']];
function writerCam(t) { return handheld(camAt(t, [[0, 0, -160, 1.12], [VO.m1, 0, -120, 1.04], [wt('m1', 9), 30, -110, 1.02], [TR[0].t0 + .3, 40, -110, 1.06]]), t, .7); }
function writerScene(t) {
  const cam = writerCam(t);
  P.ground(cam, '#EFE4D2', .7); layer(g(), cam, W, FY, 1); wall('#EFE4D2', C.wood);
  cut(-580, -1110, 1160, 420, 14, C.woodD, 1, 1.1); cut(-560, -1090, 1120, 380, 8, C.cork, 2, .35);
  // cards arrive scattered, then line up in order on "in what order"
  const ord = eio(seg(t, wt('m1', 7) - .1, wt('m1', 8) + .3));
  CARD.forEach(([x, y, kind], i) => { const s = SPR.card(t, wt('m1', 2) - .2 + i * .1); if (s <= 0) return; const sx = [120, -420, 390, -150][i], sy = [-900, -980, -980, -900][i], X = lerp(sx, x, ord), Y = lerp(sy, y, ord);
    g().save(); g().translate(X, Y); g().rotate(lerp((h1(i) - .5) * .3, (i % 2 ? .03 : -.03), ord)); g().scale(s, s); cut(-100, -70, 200, 140, 6, kind === 'text' ? C.white : '#FFF1CC', 10 + i, .7);
    if (kind === 'text') { g().fillStyle = 'rgba(43,34,56,.4)'; for (let r = 0; r < 4; r++) g().fillRect(-76, -46 + r * 26, 150 - (r % 2) * 40, 9); }
    else { for (let r = 0; r < 2; r++) { cut(-76, -46 + r * 50, 34, 34, 6, '#E8DFCF', 0, 0, 0, 0); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-30, -36 + r * 50, 100, 10); } }
    g().restore(); P.pin(X, Y - 64, [C.brick, C.blue, C.ochre, C.sage][i]); });
  // arrows of string between the cards once ordered
  if (ord > .5) { g().strokeStyle = C.brick; g().lineWidth = 5; g().setLineDash([12, 8]); g().beginPath(); CARD.forEach(([x, y], i) => i ? g().lineTo(x, y + 80) : g().moveTo(x, y + 80)); g().stroke(); g().setLineDash([]); }
  // the learner token hops card to card on "texts and tasks"
  const hk = keys(t, [[0, 0], [wt('m1', 9), 0], [wt('m1', 13) + .3, 3]], eio), hi = Math.min(2, Math.floor(hk)), hf = hk - hi;
  if (t > wt('m1', 4) - .2) { const [x0, y0] = CARD[hi], [x1, y1] = CARD[hi + 1], tx = lerp(x0, x1, hf), ty = lerp(y0, y1, hf) - 100 - Math.sin(hf * Math.PI) * 60, ts = SPR.card(t, wt('m1', 4) - .2);
    g().save(); g().translate(tx, ty); g().scale(ts * .9, ts * .9); blob(0, -10, 26, 34, C.plum, 30, .6, 0); blob(0, -60, 22, 22, SKIN[2], 31, .4, 0); g().restore(); }
  person('student', { x: -120, y: -6, s: 1.02, sit: 1, turn: .2, noShadow: true, gaze: [.2, -.9], expr: states(t, [[0, 'curious'], [wt('m1', 8), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('m1', 2), 'raise'], [wt('m1', 6), 'point'], [wt('m1', 10), 'rest']]) }, t);
  cut(-520, -160, 900, 36, 10, C.sage, 40, 1.1); cut(-500, -128, 860, 128, 6, C.sageD, 41, .6);
  P.sheet(150, -196, 180, 60, .04, 1, 42, 3, 1); P.pencil(260, -206, -.3, .7, C.ochre); P.mug(-420, -160, .7, C.brick, 43);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 120, 2600, 50, 14, C.blue, 50, 1.2); cut(-1280, 165, 2560, 900, 6, C.blueD, 51, .6);
  P.books(-700, 120, .9, 52, [C.brick, C.ochre, C.sage]); P.plant(-80, 120, 1.05, 53, C.ochre, '#4E9A6B', '#357A52'); P.books(620, 120, .9, 54, [C.plum, C.blue, C.pink]);
  return cam;
}

// ───────── 1. the editor's desk: a draft marked up, a spirit level for level, matching stamps for consistency, then a small press
function editorCam(t) { return handheld(camAt(t, [[TR[0].t0, -160, -80, 1.08], [wt('m2', 6) + .2, -140, -70, 1.04], [wt('m2', 9), 300, -80, 1.04], [TR[1].t0 + .3, 340, -90, 1.08]]), t, .6); }
function editorScene(t) {
  const cam = editorCam(t);
  P.ground(cam, '#E8ECF0', .7); layer(g(), cam, W, FY, 1); wall('#E8ECF0', '#B9AE98');
  // the draft on a board: lines, some struck and moved (shape)
  const dr = SPR.card(t, VO.m2 - .1);
  if (dr > 0) { g().save(); g().translate(-460, -880); g().scale(dr, dr); cut(-150, -190, 300, 380, 8, C.white, 100, 1.1);
    for (let i = 0; i < 7; i++) { const mv = i === 2 ? eio(seg(t, wt('m2', 1), wt('m2', 2))) : 0, y = -150 + i * 46 + mv * 4 * 46 * 0; g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-120 + mv * 20, y, 230 - (i % 3) * 50, 10);
      if (i === 4 && t > wt('m2', 1)) { g().strokeStyle = C.brick; g().lineWidth = 6; g().beginPath(); g().moveTo(-126, y + 5); g().lineTo(-126 + 230 * clamp((t - wt('m2', 1)) * 3), y + 5); g().stroke(); } }
    g().restore(); }
  // a spirit level whose bubble settles in the middle on "level"
  const lv = SPR.card(t, wt('m2', 4) - .2), bub = SPR.body(t, wt('m2', 4));
  if (lv > 0) { g().save(); g().translate(-120, -1000); g().rotate(.06 * (1 - bub)); g().scale(lv, lv); cut(-160, -26, 320, 52, 10, C.ochre, 110, .9); cut(-50, -16, 100, 32, 14, C.mint, 111, .2, 0, 0); blob(lerp(36, 0, bub), 0, 14, 10, C.white, 112, .1, 0); g().fillStyle = C.ink; g().fillRect(-20, -16, 3, 32); g().fillRect(17, -16, 3, 32); g().restore(); }
  // consistency: four identical stamps land in a row
  for (let i = 0; i < 4; i++) { const s = SPR.card(t, wt('m2', 6) - .25 + i * .08); if (s <= 0) continue; g().save(); g().translate(-240 + i * 80, -820); g().scale(s, s); cut(-30, -30, 60, 60, 30, C.plum, 120 + i, .6, 0, 0); cut(-14, -14, 28, 28, 14, C.white, 0, 0, 0, 0); g().restore(); }
  person('mentor', { x: -260, y: -6, s: 1.0, sit: 1, turn: .3, noShadow: true, gaze: t < wt('m2', 7) ? [-.6, -.6] : [.8, -.2], expr: 'pleased', armL: states(t, [[0, 'rest'], [wt('m2', 1), 'type'], [wt('m2', 3), 'raise'], [wt('m2', 6), 'type'], [wt('m2', 8), 'present']]), armR: 'rest' }, t);
  cut(-640, -160, 780, 36, 10, C.brick, 130, 1.1); cut(-620, -128, 740, 128, 6, C.brickD, 131, .6);
  // production: a small press turns out a bound book on "production"
  cut(260, -760, 360, 520, 14, C.blue, 140, 1.1); cut(290, -700, 300, 160, 8, C.blueD, 141, .3); blob(440, -620, 60, 60, '#8C8C9C', 142, .5, 0);
  g().save(); g().translate(440, -620); g().rotate(onTwos(t) * 2); cut(-8, -56, 16, 112, 4, C.ink, 143, .2, 0, 0); g().restore();
  cut(200, -240, 480, 30, 6, '#8C8C9C', 144, .8);
  const pb = clamp((t - wt('m2', 14) + .3) / .9); if (pb > 0) bookCover(lerp(380, 560, eo(pb)), -330, .6 * eo(clamp(pb * 3)), C.sage, 150);
  if (t > wt('m2', 10) - .2) bookCover(lerp(420, 300, eo(seg(t, wt('m2', 10) - .2, wt('m2', 10) + .4))), -330, .6, C.brick, 155);
  layer(g(), cam, W, FY, 1.3);
  cut(-1400, 120, 2800, 50, 14, C.ochre, 160, 1.2); cut(-1380, 165, 2760, 900, 6, C.ochreD, 161, .6);
  P.books(-760, 120, .9, 162, [C.blue, C.brick, C.sage]); P.mug(-200, 120, .9, C.plum, 163); P.plant(380, 120, 1.05, 164, C.brick, '#4E9A6B', '#357A52'); P.books(900, 120, .85, 165, [C.ochre, C.pink]);
  return cam;
}

// ───────── 2. the district curriculum office: a specialist picks books and ties each to rows of a standards chart
function distCam(t) { return handheld(camAt(t, [[TR[1].t0, 0, -90, 1.1], [wt('m3', 5), -20, -80, 1.04], [TR[2].t0 + .3, 20, -90, 1.08]]), t, .7); }
function distScene(t) {
  const cam = distCam(t);
  P.ground(cam, '#EDE7DA', .7); layer(g(), cam, W, FY, 1); wall('#EDE7DA', C.sandD);
  // a school-system building in the window
  cut(-600, -1100, 300, 380, 8, C.wood, 200, 1); cut(-584, -1084, 268, 348, 4, C.sky, 201, .2); cut(-560, -900, 220, 160, 4, C.sand, 202, .2, 0, 0); const rf = new Path2D(); rf.moveTo(-570, -900); rf.lineTo(-450, -980); rf.lineTo(-330, -900); rf.closePath(); P.cutPath(rf, C.brick, .3, 0);
  // the standards chart: rows with boxes
  cut(150, -1100, 420, 470, 10, C.white, 210, 1.1); for (let r = 0; r < 5; r++) { cut(180, -1060 + r * 86, 40, 40, 6, '#E8DFCF', 0, 0, 0, 0); g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(240, -1050 + r * 86, 280 - (r % 2) * 60, 12); g().fillRect(240, -1026 + r * 86, 180, 9); }
  // shelf of books; three are picked (select) and set on the table; strings run to rows (align)
  shelf(-260, -700, 380, 7, 220, [C.blue, C.brick, C.ochre, C.sage, C.plum]);
  const picks = [[0, C.blue, 1], [1, C.ochre, 3], [2, C.plum, 4]];
  picks.forEach(([i, col, row]) => { const u = eo(seg(t, wt('m3', 5) - .2 + i * .15, wt('m3', 6) + .2 + i * .15)); const bx = lerp(-200 + i * 110, -260 + i * 150, u), by = lerp(-760, -260, u);
    bookCover(bx, by, .5, col, 230 + i * 3);
    const al = clamp((t - wt('m3', 8) - i * .2) / .5); if (al > 0) { g().strokeStyle = col; g().lineWidth = 5; g().beginPath(); g().moveTo(bx + 40, by - 40); const ex = 200, ey = -1040 + row * 86; g().lineTo(lerp(bx + 40, ex, al), lerp(by - 40, ey, al)); g().stroke();
      if (al >= 1) { g().strokeStyle = C.sageD; g().lineWidth = 7; g().beginPath(); g().moveTo(186, -1042 + row * 86); g().lineTo(196, -1032 + row * 86); g().lineTo(214, -1054 + row * 86); g().stroke(); } } });
  person('colleague', { x: 320, y: 0, s: 1.02, turn: -.3, gaze: t < wt('m3', 8) ? [-.8, -.2] : [-.3, -.9], expr: states(t, [[0, 'neutral'], [wt('m3', 11), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('m3', 5), 'point'], [wt('m3', 8), 'raise'], [wt('m3', 11) + .3, 'rest']]), armR: 'rest', noShadow: true }, t);
  cut(-360, -180, 540, 36, 10, C.sage, 240, 1.1); cut(-340, -148, 500, 148, 6, C.sageD, 241, .6);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-760, 250, 5, 400, 1.1, C.ochre, C.ochreD, 250);
  return cam;
}

// ───────── 3. in-house desk or freelance kitchen table; and the teacher who walks in from the classroom with a book
function mixCam(t) { return handheld(camAt(t, [[TR[2].t0, -320, -80, 1.04], [wt('m4', 4), -300, -80, 1.04], [wt('m4', 6) + .1, 300, -80, 1.04], [wt('m4', 9), 220, -95, 1.09], [TR[3].t0 + .3, 0, -100, 1.0]]), t, 1.3); }
function mixScene(t) {
  const cam = mixCam(t);
  P.ground(cam, '#E9E1EE', .7); layer(g(), cam, W, FY, 1);
  // left: an office (cool), right: a kitchen (warm), split by a wall seam
  band(-3500, -2600, 3500, 2600, '#DCE5EE', .5); band(0, -2600, 3500, 2600, '#F3E3CF', .5); band(-3500, 0, 7000, 2000, C.wood, .5); cut(-20, -1500, 40, 1500, 4, C.sandD, 300, .8);
  for (let i = 0; i < 3; i++) cut(-760 + i * 230, -1000, 180, 240, 6, C.sky, 301 + i, .4);
  extra(-600, 0, .76, 1, C.blue, t, .4); extra(-380, 0, .76, 4, C.sage, t, .4);
  cut(-760, -150, 560, 36, 8, '#8C8C9C', 310, 1); cut(-740, -118, 520, 118, 6, '#6E6E7C', 311, .5); cut(-760, -250, 90, 100, 6, C.ink, 312, .5); cut(-300, -250, 90, 100, 6, C.ink, 313, .5);
  // the kitchen: a window, a kettle, the freelancer at a table with a laptop
  cut(260, -1000, 320, 280, 8, C.wood, 320, 1); cut(276, -984, 288, 248, 4, C.sky, 321, .2); blob(700, -700, 70, 50, C.brick, 322, .8);
  person('student', { x: 500, y: -6, s: 1.02, sit: 1, turn: -.3, noShadow: true, gaze: [-.5, .4], expr: 'pleased', armL: 'type', armR: 'type' }, t);
  cut(180, -160, 500, 36, 10, C.ochre, 330, 1.1); cut(200, -128, 460, 128, 6, C.ochreD, 331, .6); cut(200, -290, 180, 130, 8, C.ink, 332, .8); cut(212, -278, 156, 104, 4, '#FFF8E8', 333, .2, 0, 0);
  // the classroom door in the middle: a teacher steps out with a book on "classroom"
  const op = eo(seg(t, wt('m4', 9), wt('m4', 11)));
  cut(-180, -820, 340, 820, 10, C.sandD, 340, 1.1); cut(-150, -790, 280, 790, 6, '#FFF4DC', 341, .2);
  if (op > .1) { for (let i = 0; i < 3; i++) { P.child(-110 + i * 90, -60, .5, SKIN[i + 2], [C.brick, C.blue, C.sage][i], i, t, .3); } }
  g().save(); g().translate(-150, 0); g().scale(1 - .75 * op, 1); cut(0, -790, 280, 790, 4, C.blue, 342, .6); cut(230, -420, 20, 20, 10, C.ochre, 343, .2, 0, 0); g().restore();
  const mv = t > wt('m4', 10) && t < wt('m4', 13);
  if (op > .2) person('mentor', { x: keys(t, [[0, 0], [wt('m4', 10), 0], [wt('m4', 13), 120]]), y: 0, s: 1.0, turn: mv ? .7 : .1, walk: mv ? { ph: t * 8, amt: 1 } : null, gaze: [.4, -.2], expr: 'pleased', armL: 'rest', armR: 'hold', prop: { type: 'book', hand: 'R', color: C.brick }, noShadow: true }, t);
  // tags for the two settings, from the entry's own words, appear before their line is spoken
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 120, 2600, 50, 14, C.plum, 350, 1.2); cut(-1280, 165, 2560, 900, 6, C.plumD, 351, .6);
  P.books(-720, 120, .9, 352, [C.blue, C.sky]); P.mug(-200, 120, .9, C.sage, 353); P.plant(360, 120, 1.05, 354, C.brick, '#4E9A6B', '#357A52'); P.mug(820, 120, .9, C.brick, 355);
  return cam;
}

// ───────── 4. the editorial assistant: a degree goes up on the wall above a desk of manuscripts
function assistCam(t) { return handheld(camAt(t, [[TR[3].t0, 0, -90, 1.1], [wt('m5', 7), 0, -80, 1.04], [TR[4].t0 + .3, 20, -100, 1.1]]), t, 1.0); }
function assistScene(t) {
  const cam = assistCam(t);
  P.ground(cam, '#F0E6D8', .7); layer(g(), cam, W, FY, 1); wall('#F0E6D8', C.wood);
  shelf(-600, -660, 480, 9, 400, [C.blue, C.brick, C.ochre, C.sage, C.plum, C.pink]); shelf(-600, -1000, 480, 8, 420, [C.sage, C.blue, C.plum, C.ochre]);
  const dg = SPR.card(t, wt('m5', 7) - .25);
  if (dg > 0) { g().save(); g().translate(300, -880 - 80 * (1 - dg)); g().scale(dg, dg); cut(-170, -120, 340, 240, 8, C.woodD, 430); cut(-150, -100, 300, 200, 6, C.white, 431, .3); for (let i = 0; i < 3; i++) { g().fillStyle = 'rgba(43,34,56,.3)'; g().fillRect(-110, -60 + i * 32, 220 - i * 40, 9); } blob(90, 54, 30, 30, C.ochre, 432, .5, 0); g().restore(); }
  // manuscripts pile up (roles are open): pages drop onto the desk as the line goes
  for (let i = 0; i < 5; i++) { const s = SPR.card(t, VO.m5 + i * .25); if (s <= 0) continue; P.sheet(-120 + (h1(i) - .5) * 30, -230 - i * 10 - (1 - s) * 200, 220, 70, (h1(i + 4) - .5) * .1, 1, 440 + i, 2, 1); }
  person('student', { x: -40, y: 0, s: 1.04, turn: .2, gaze: t < wt('m5', 6) ? [-.4, .5] : [.7, -.6], expr: states(t, [[0, 'curious'], [wt('m5', 7), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('m5', 3), 'open']]), armR: states(t, [[0, 'rest'], [wt('m5', 7) - .3, 'raise'], [wt('m5', 8) + .4, 'rest']]), noShadow: true }, t);
  cut(-420, -200, 580, 36, 10, C.blue, 450, 1.1); cut(-400, -168, 540, 168, 6, C.blueD, 451, .6);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 120, 2600, 50, 14, C.sage, 460, 1.2); cut(-1280, 165, 2560, 900, 6, C.sageD, 461, .6);
  P.plant(-700, 120, 1.05, 462, C.blue, '#4E9A6B', '#357A52'); P.books(-120, 120, .9, 463, [C.brick, C.ochre, C.plum]); P.mug(520, 120, .9, C.ochre, 464);
  return cam;
}

// ───────── 5. authors and specialists: years in a classroom (a stack of lesson plans grows), then a graduate hood
const SEAL = { x: 360, y: -760 };   // the hood's medallion, where the next scene is cut open
function pathCam(t) { return handheld(camAt(t, [[TR[4].t0, -180, -80, 1.08], [wt('m6', 7), -160, -70, 1.04], [wt('m6', 9), 180, -80, 1.04], [TR[5].t0 + .3, 220, -90, 1.08]]), t, .7); }
function pathScene(t) {
  const cam = pathCam(t);
  P.ground(cam, '#E4ECE2', .7); layer(g(), cam, W, FY, 1); wall('#E4ECE2', C.sandD);
  cut(-760, -1040, 560, 340, 12, '#3F5E4E', 500, 1.1); for (let i = 0; i < 4; i++) { g().fillStyle = 'rgba(255,253,240,.6)'; g().fillRect(-720, -990 + i * 70, 400 - (i % 2) * 120, 12); }
  for (let i = 0; i < 3; i++) P.child(-700 + i * 160, 0, .7, SKIN[i], [C.ochre, C.blue, C.pink][i], 10 + i, t, .5);
  // experience: lesson plans stack up beside the teacher
  const n = Math.floor(clamp((t - wt('m6', 6) + .3) / 1.0) * 9);
  for (let i = 0; i < n; i++) cut(-220 + (h1(i) - .5) * 16, -260 - i * 18, 160, 16, 3, [C.white, '#FFF1CC'][i % 2], 510 + i, .4, 0, 0);
  cut(-280, -244, 280, 244, 6, C.wood, 520, .8);
  // the MA: a hood with a medallion lands on "MA"
  const hd = SPR.card(t, wt('m6', 10) - .2);
  if (hd > 0) { g().save(); g().translate(SEAL.x, SEAL.y - 120 * (1 - hd)); g().scale(hd, hd); const p = new Path2D(); p.moveTo(-120, -80); p.quadraticCurveTo(0, 40, 120, -80); p.lineTo(80, 120); p.quadraticCurveTo(0, 170, -80, 120); p.closePath(); P.cutPath(p, C.plum, 1, .3);
    const q = new Path2D(); q.moveTo(-80, -40); q.quadraticCurveTo(0, 50, 80, -40); q.lineTo(50, 80); q.quadraticCurveTo(0, 110, -50, 80); q.closePath(); P.cutPath(q, C.ochre, .5, 0); blob(0, 0, 30, 30, C.white, 531, .3, 0); g().restore(); }
  const mv = t > wt('m6', 8) && t < wt('m6', 10);
  person('mentor', { x: keys(t, [[0, -380], [wt('m6', 8), -380], [wt('m6', 10), 150]]), y: 0, s: 1.0, turn: mv ? .8 : .2, walk: mv ? { ph: t * 8, amt: 1 } : null, gaze: t < wt('m6', 8) ? [-.7, .2] : [.7, -.5], expr: states(t, [[0, 'pleased'], [wt('m6', 10), 'pleased']]),
    armL: states(t, [[0, 'rest'], [VO.m6, 'present'], [wt('m6', 8), 'rest']]), armR: states(t, [[0, 'rest'], [wt('m6', 10) + .2, 'raise']]), noShadow: true }, t);
  person('colleague', { x: 600, y: 0, s: 1.02, turn: -.4, gaze: [-.8, -.3], expr: 'pleased', armL: states(t, [[0, 'rest'], [wt('m6', 10), 'open']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-900, 250, 6, 380, 1.1, C.sage, C.sageD, 540);
  return cam;
}

// ───────── 6. the catch: an editors' room where the line on the wall chart slopes very slightly down
function catchCam(t) { return handheld(camAt(t, [[TR[5].t0, 0, -90, 1.1], [wt('m7', 9), 0, -80, 1.03], [TR[6].t0 + .3, 90, -110, 1.14]]), t, 1.4); }
const BOOK = { x: 380, y: -700 };   // a book on the shelf that opens into the last scene
function catchScene(t) {
  const cam = catchCam(t);
  P.ground(cam, '#E6E4DC', .7); layer(g(), cam, W, FY, 1); wall('#E6E4DC', '#B9AE98');
  const cs = SPR.card(t, wt('m7', 3) - .2);
  if (cs > 0) { g().save(); g().translate(-180, -880); g().scale(cs, cs); cut(-290, -180, 580, 360, 12, C.white, 600, 1.1);
    g().strokeStyle = 'rgba(43,34,56,.5)'; g().lineWidth = 5; g().beginPath(); g().moveTo(-240, -140); g().lineTo(-240, 130); g().lineTo(250, 130); g().stroke();
    const u = clamp((t - wt('m7', 9)) / 1.2); g().strokeStyle = C.brick; g().lineWidth = 12; g().lineCap = 'round'; g().beginPath(); g().moveTo(-220, -10);
    for (let i = 1; i <= 30; i++) { if (i / 30 > u) break; g().lineTo(-220 + i / 30 * 450, -10 + i / 30 * 14); } g().stroke(); g().restore(); }
  // editors at work: two desks
  extra(-420, 0, .8, 3, C.blue, t, .4); cut(-560, -140, 300, 36, 8, C.ochre, 610, 1); cut(-540, -108, 260, 108, 6, C.ochreD, 611, .5); P.sheet(-420, -170, 140, 50, .05, 1, 612, 2, 1);
  shelf(220, -620, 360, 6, 620, [C.brick, C.sage, C.blue, C.plum]); bookCover(BOOK.x, BOOK.y - 90, .45, C.sage, 630);
  person('student', { x: -60, y: 0, s: 1.04, turn: .25, gaze: [-.4, -.8], expr: states(t, [[0, 'curious'], [wt('m7', 11), 'unsure']]), armL: states(t, [[0, 'rest'], [wt('m7', 7), 'think']]), armR: 'rest', noShadow: true }, t);
  person('mentor', { x: 420, y: 0, s: 1.0, turn: -.4, gaze: [-.8, -.3], expr: 'neutral', armL: 'rest', armR: 'rest', prop: { type: 'book', hand: 'R', color: C.blue }, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 120, 2600, 50, 14, C.brick, 640, 1.2); cut(-1280, 165, 2560, 900, 6, C.brickD, 641, .6);
  P.books(-640, 120, .9, 642, [C.sage, C.ochre]); P.mug(-60, 120, .9, C.blue, 643); P.plant(560, 120, 1.05, 644, C.plum, '#4E9A6B', '#357A52');
  return cam;
}

// ───────── 7. first steps: one unit of materials, tried with real learners, marked up and revised into a clean copy
function startCam(t) { return handheld(camAt(t, [[TR[6].t0, -200, -80, 1.1], [wt('m8', 9), -180, -70, 1.04], [wt('m8', 12), 180, -80, 1.04], [DUR, 160, -90, .98]]), t, .6); }
function startScene(t) {
  const cam = startCam(t);
  P.ground(cam, '#EEE6D6', .7); layer(g(), cam, W, FY, 1); wall('#EEE6D6', C.wood);
  // the portfolio: a folder with tabs and one unit inside
  const pf = SPR.card(t, wt('m8', 4) - .2);
  if (pf > 0) { g().save(); g().translate(-440, -860); g().rotate(-.04); g().scale(pf, pf); cut(-150, -160, 300, 320, 10, C.ochre, 700, 1.1); for (let i = 0; i < 3; i++) cut(140, -130 + i * 70, 40, 50, 6, [C.brick, C.blue, C.sage][i], 701 + i, .4, 0, 0);
    cut(-120, -130, 240, 260, 6, C.white, 704, .4); for (let i = 0; i < 5; i++) { g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(-90, -100 + i * 44, 180 - (i % 2) * 50, 10); } g().restore(); }
  // tried with real learners: three learners with the unit's pages
  [[-60, 0], [120, 2], [300, 5]].forEach(([x, i], k) => { const s = SPR.body(t, wt('m8', 10) - .3 + k * .1); if (s <= 0) return; P.child(x, 220 - 220 * Math.min(1, s), .8, SKIN[i], [C.sage, C.plum, C.brick][k], 20 + k, t, -.3); });
  // revised: red marks appear, then a clean copy slides over
  const rv = SPR.card(t, wt('m8', 15) - .2);
  g().save(); g().translate(240, -900); g().rotate(.04); cut(-140, -150, 280, 300, 8, C.white, 720, 1.1); for (let i = 0; i < 5; i++) { g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(-110, -110 + i * 48, 200 - (i % 2) * 60, 10); }
  const mk = clamp((t - wt('m8', 12)) / .8); if (mk > 0) { g().strokeStyle = C.brick; g().lineWidth = 6; g().lineCap = 'round'; g().beginPath(); g().moveTo(-116, -58); g().lineTo(-116 + 190 * clamp(mk * 2), -58); g().stroke(); if (mk > .5) { g().beginPath(); g().ellipse(40, 38, 70, 24, 0, 0, 6.3 * clamp(mk * 2 - 1)); g().stroke(); } }
  g().restore();
  if (rv > 0) { g().save(); g().translate(lerp(700, 280, rv), -880); g().rotate(-.03); cut(-140, -150, 280, 300, 8, '#FFF8EC', 730, 1.1); for (let i = 0; i < 5; i++) { g().fillStyle = 'rgba(43,34,56,.45)'; g().fillRect(-110, -110 + i * 48, 210 - (i % 3) * 40, 10); } g().restore(); }
  const mv = t > wt('m8', 9) && t < wt('m8', 11);
  person('student', { x: keys(t, [[0, -360], [wt('m8', 9), -360], [wt('m8', 11), -250]]), y: 0, s: 1.04, turn: mv ? .8 : .3, walk: mv ? { ph: t * 8, amt: 1 } : null, gaze: t < wt('m8', 9) ? [-.4, -.8] : [.8, -.1], expr: states(t, [[0, 'curious'], [wt('m8', 15), 'pleased']]),
    armL: 'rest', armR: states(t, [[0, 'rest'], [wt('m8', 4), 'raise'], [wt('m8', 8), 'rest'], [wt('m8', 11), 'present'], [VEND('m8') + .3, 'wave']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 120, 2600, 50, 14, C.sage, 740, 1.2); cut(-1280, 165, 2560, 900, 6, C.sageD, 741, .6);
  P.books(-720, 120, .9, 742, [C.ochre, C.brick, C.blue]); P.mug(-140, 120, .9, C.plum, 743); P.plant(480, 120, 1.05, 744, C.blue, '#4E9A6B', '#357A52'); P.books(900, 120, .85, 745, [C.plum, C.pink]);
  return cam;
}

// ───────── the silent opening title: typeset as strips that drop into a printing frame one by one
function openTitle(t) {
  const out = eo(seg(t, VO.m1 - .5, VO.m1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['Curriculum, materials', 380, C.blue, C.white, -.02, 84], ['and educational', 510, C.ink, C.ochre, .02, 84], ['publishing', 630, C.ink, C.ochre, -.015, 84]].forEach(([txt, y, ink, bg, rot, sz], i) => {
    const s = SPR.card(t, .1 + i * .14); if (s <= 0) return;
    M.save(); M.translate(540, y - (1 - s) * 160); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 64;
    cut(-w / 2, -sz * .7, w, sz * 1.32, 6, bg, 800 + i); label(txt, 0, 4, sz, ink); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { writer: writerScene, editor: editorScene, district: distScene, mix: mixScene, assist: assistScene, path: pathScene, catch: catchScene, start: startScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function bookPath() { const p = new Path2D(); p.roundRect(-90, -120, 180, 240, 8); return p; }
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'page') pageTurn(M, A, B, u);
    else if (tr.kind === 'roll') P.roll(M, A, B, u);
    else if (tr.kind === 'deal') P.deal(M, A, B, u, 1);
    else if (tr.kind === 'vblinds') P.blinds(M, A, B, u, 7, true);
    else if (tr.kind === 'peel') P.peel(M, A, B, u, 1);
    else if (tr.kind === 'scissor') { const c = pathCam(tr.t0); P.scissorIris(M, A, B, u, (SEAL.x - c.x) * c.z + W / 2, (SEAL.y - c.y) * c.z + FY, 30); }
    else if (tr.kind === 'book') { const c = catchCam(tr.t0); P.shapeIris(M, A, B, u, bookPath, (BOOK.x - c.x) * c.z + W / 2, (BOOK.y - 90 - c.y) * c.z + FY, .45 * c.z, 10); }
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M); P.grain(M, .2);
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
  const k = POSTER ? 1 : SPR.text(a * .6, 0), y0 = 260;
  M.fillStyle = POSTER ? '#F4EAD5' : 'rgba(244,234,213,.92)'; M.fillRect(0, y0 - 40, W, 620); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 580, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.blueD; M.fillText('PATHWAYS · BUILD', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Curriculum, materials', y0 + 140, C.blue, C.white, -.03, 84], ['and educational', y0 + 270, C.ink, C.ochre, .02, 76], ['publishing', y0 + 385, C.ink, C.ochre, -.015, 76]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 64;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.fillRect(-w / 2, -sz * .72, w, sz * 1.36); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 32px Fraunces'; M.fillStyle = C.ink; M.fillText('In Hawaiʻi: the National Foreign Language Resource Center', 540, y0 + 480); M.fillText('at UH Mānoa develops materials; check what it offers now', 540, y0 + 524);
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
for (let i = 0; i < 3; i++) EV.push({ t: .1 + i * .14, type: 'stamp', pan: 0 });
EV.push({ t: VO.m1 - .5, type: 'title' });
for (let i = 0; i < 4; i++) EV.push({ t: wt('m1', 2) - .2 + i * .1, type: 'pop', pan: -.4 + i * .25 });
EV.push({ t: wt('m1', 7) - .1, type: 'paper', pan: 0 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('m1', 9) + i * (wt('m1', 13) + .3 - wt('m1', 9)) / 3, type: 'step', pan: -.3 + i * .3 });
EV.push({ t: TR[0].t0, type: 'flip' });
EV.push({ t: VO.m2 - .1, type: 'paper', pan: -.4 }, { t: wt('m2', 1), type: 'pencil', d: .4, pan: -.4 }, { t: wt('m2', 4) - .2, type: 'land', pan: -.1 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('m2', 6) - .25 + i * .08, type: 'stamp', pan: -.2 + i * .1 });
EV.push({ t: wt('m2', 10) - .2, type: 'hum', d: 1.6, pan: .4 }, { t: wt('m2', 14) - .3, type: 'land', pan: .5 });
EV.push({ t: TR[1].t0, type: 'pull', d: .7 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('m3', 5) - .2 + i * .15, type: 'lift', pan: -.3 + i * .1 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('m3', 8) + i * .2 + .5, type: 'tick', pan: .4 });
EV.push({ t: TR[2].t0, type: 'flap', pan: 0 });
EV.push({ t: wt('m4', 9), type: 'flap', pan: 0 });
for (let k = 0; k < 4; k++) EV.push({ t: wt('m4', 10) + k * .25, type: 'step', pan: k * .1 });
EV.push({ t: TR[3].t0, type: 'wipe', d: .7, pan: 0 });
for (let i = 0; i < 5; i++) EV.push({ t: VO.m5 + i * .25, type: 'paper', pan: -.1 });
EV.push({ t: wt('m5', 7) - .25, type: 'pop', pan: .4 });
EV.push({ t: TR[4].t0, type: 'tear', d: .7, pan: .3 });
for (let i = 0; i < 9; i++) EV.push({ t: wt('m6', 6) - .3 + i / 9, type: 'tick', pan: -.3 });
for (let k = 0; k < 4; k++) EV.push({ t: wt('m6', 8) + k * .25, type: 'step', pan: -.3 + k * .15 });
EV.push({ t: wt('m6', 10) - .2, type: 'ding', pan: .4 });
EV.push({ t: TR[5].t0, type: 'snip', pan: .3 }, { t: TR[5].t0 + .2, type: 'snip', pan: .2 });
EV.push({ t: wt('m7', 3) - .2, type: 'pop', pan: -.2 }, { t: wt('m7', 9), type: 'pencil', d: 1.2, pan: -.2 });
EV.push({ t: TR[6].t0, type: 'grow', d: .75 });
EV.push({ t: wt('m8', 4) - .2, type: 'land', pan: -.4 });
for (let k = 0; k < 3; k++) EV.push({ t: wt('m8', 10) - .3 + k * .1, type: 'pop', pan: k * .2 });
EV.push({ t: wt('m8', 12), type: 'pencil', d: .8, pan: .3 }, { t: wt('m8', 15) - .2, type: 'paper', pan: .4 });
EV.push({ t: VEND('m8') + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
