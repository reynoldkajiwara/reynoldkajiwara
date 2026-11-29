// Teaching English to adults in the US (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// The floor sits low in the frame and a near layer (desk fronts, chair backs, hedges, a table) fills the bottom third;
// captions sit in a slot above the cast. Scene changes: a card fold, a dealt sheet, a long sideways slide, a scissor-cut iris
// from the diploma, a vertical slide up to the campus, a whip pan to the community room.
import { clamp, lerp, seg, eio, eo, back, pop, settle, h1, keys, states, onTwos } from './kit/util.js';
import { camAt, handheld, layer, makeCanvas, whip } from './kit/camera.js';
import { buildChunks, drawCaptions } from './kit/captions.js';
import * as P from './kit/paper.js';

const W = innerWidth, H = innerHeight, FY = 1540;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const M = cv.getContext('2d');
await document.fonts.load('800 80px Fraunces'); await document.fonts.load('600 40px Fraunces');
const DURS = await (await fetch('vo/dur.json')).json(), WORDS = await (await fetch('vo/words.json')).json(), LINES = await (await fetch('vo/lines.json')).json();
const POSTER = new URLSearchParams(location.search).has('poster');
P.init(W, H, FY);

const GAP = { e1: .35, e2: .5, e3: .35, e4: .55, e5: .55, e6: .6, e7: .55, e8: .55 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const DUR = +(VEND('e8') + 3.0).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
// palette: warm wall, navy, coral, mustard, sage, ink
const C = { cream: '#F4EAD5', wall: '#F1D9BC', navy: '#2F3E6B', navyD: '#22305A', coral: '#E9674F', coralD: '#B9432F', mustard: '#F0B23A', sage: '#8DB596', sageD: '#5E8C6C',
  teal: '#2C8B83', tealD: '#1E655F', ink: '#2B2238', sky: '#BFDDE3', pink: '#F2A99E', white: '#FFFBF1', plum: '#7E4E8C', board: '#2E5E5A', kraft: '#D8B98E', kraftD: '#B8956A' };
const ACC = { R: '#C8402B', T: '#1E7A72', P: '#7E4E8C' };
const CAP = {
  e1: [[4, 4, 2, 4], { 7: ACC.R, 12: ACC.T, 13: ACC.T }],
  e2: [[3, 4, 3], { 3: ACC.R, 4: ACC.R, 6: ACC.T, 9: ACC.T }],
  e3: [[3, 2, 3, 4], { 3: ACC.T, 4: ACC.T, 5: ACC.R, 6: ACC.R, 7: ACC.R, 9: ACC.P, 10: ACC.P, 11: ACC.P }],
  e4: [[2, 3, 3, 3, 2], { 2: ACC.R, 5: ACC.T, 8: ACC.P, 12: ACC.R }],
  e5: [[2, 4, 3, 3], { 0: ACC.T, 1: ACC.T, 4: ACC.R, 5: ACC.R, 10: ACC.P, 11: ACC.P }],
  e6: [[2, 3, 2, 3, 2, 3], { 1: ACC.R, 4: ACC.R, 11: ACC.T }],
  e7: [[2, 4, 5], { 1: ACC.T, 4: ACC.R }],
  e8: [[2, 2, 4, 4, 2, 4], { 2: ACC.R, 8: ACC.T, 14: ACC.P, 16: ACC.P }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const TR = [
  { a: 'room', b: 'street', kind: 'fold', t0: VO.e2 - .5, d: .8 },
  { a: 'street', b: 'office', kind: 'deal', t0: VO.e4 - .5, d: .7 },
  { a: 'office', b: 'hall', kind: 'slide', t0: VO.e5 - .45, d: .6 },
  { a: 'hall', b: 'catch', kind: 'iris', t0: VO.e6 - .5, d: .75 },
  { a: 'catch', b: 'campus', kind: 'vslide', t0: VO.e7 - .5, d: .65 },
  { a: 'campus', b: 'start', kind: 'whip', t0: VO.e8 - .4, d: .42 },
];
const SCENE_AT = t => { let s = 'room'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;        // caption slot: above the cast in every scene (the cast stands low, the floor near y 1400)
const person = (id, p, t) => P.person(id, p, onTwos(t));
const { cut, blob, band, label, tag, tape, pin } = P;
// a desk seen from the front: its panel hides the legs of whoever sits behind it
function desk(x0, x1, col, colD, k, top = -230) { cut(x0, top, x1 - x0, 40, 12, col, k, 1.1); cut(x0 + 20, top + 36, x1 - x0 - 40, -top - 36, 6, colD, k + 1, .7); }
function wallFloor(wall, floor, floorY = 0) { band(-3000, -2600, 6000, 2600 + floorY, wall, .5); band(-3000, floorY, 6000, 2000, floor, .5); g().fillStyle = 'rgba(60,35,15,.12)'; g().fillRect(-3000, floorY, 6000, 14); }
const g = () => P.g;

// ───────── scene 1: one classroom, two ends of the range (basic literacy ⟷ academic English)
const TRUCK = [wt('e1', 8) - .25, wt('e1', 10) + .35];
function roomCam(t) { return handheld(camAt(t, [[0, -430, -40, 1.12], [TRUCK[0], -400, -40, 1.14], [TRUCK[1], 430, -40, 1.14], [TR[0].t0 + TR[0].d, 470, -60, 1.22]]), t, .7); }
function roomScene(t) {
  const cam = roomCam(t);
  P.ground(cam, C.wall, .7); layer(g(), cam, W, FY, 1);
  wallFloor(C.wall, C.kraft);
  // two boards, headed with the two ends of the range
  for (const [x, col, head] of [[-430, C.board, 'Basic literacy'], [430, C.navy, 'Academic English']]) {
    cut(x - 330, -930, 660, 430, 14, '#7A5A3A', x, 1.2); cut(x - 305, -905, 610, 380, 8, col, x + 1, .3);
    label(head, x, -860, 40, C.cream, 0, 1, 700);
  }
  // left board: letters arrive, as if being written for a first class
  const L0 = wt('e1', 6) - .1;
  [['Aa', -560], ['Bb', -430], ['Cc', -300]].forEach(([s, x], i) => label(s, x, -700, 92, C.cream, jit2(i), settle(t, L0 + i * .18, .5)));
  // right board: a written paragraph appears line by line
  const R0 = wt('e1', 9) - .1;
  for (let i = 0; i < 5; i++) { const u = eo(seg(t, R0 + i * .14, R0 + .4 + i * .14)); if (u <= 0) continue; g().fillStyle = 'rgba(244,234,213,.8)'; g().fillRect(220 + (i === 0 ? 40 : 0), -800 + i * 52, (i === 4 ? 220 : 380 - (i === 0 ? 40 : 0)) * u, 14); }
  // the instructor between the boards
  const side = t < TRUCK[0] ? -1 : 1;
  person('mentor', { x: 0, y: 0, s: 1.0, turn: keys(t, [[0, -.55], [TRUCK[0], -.55], [TRUCK[0] + .4, .55]]), gaze: [side * .8, -.4],
    expr: states(t, [[0, 'pleased'], [L0, 'curious'], [TRUCK[1], 'pleased']]), armL: states(t, [[0, 'rest'], [L0 - .3, 'point'], [TRUCK[0], 'rest']]), armR: states(t, [[0, 'rest'], [TRUCK[0] + .2, 'present']]), talk: 0 }, t);
  // two adult learners at their desks
  person('colleague', { x: -470, y: -6, s: .98, sit: 1, turn: -.35, gaze: [-.4, -.7], noShadow: true, expr: states(t, [[0, 'curious'], [L0 + .6, 'pleased']]), armR: 'type', armL: 'rest' }, t);
  desk(-760, -170, C.coral, C.coralD, 3);
  P.sheet(-420, -262, 170, 120, -.06, 1, 5, 3, clamp((t - L0) / 1.2), 'rgba(43,34,56,.6)');
  person('student', { x: 470, y: -6, s: 1.0, sit: 1, turn: .35, gaze: [.5, -.6], noShadow: true, expr: states(t, [[0, 'neutral'], [R0, 'curious']]), armL: 'type', armR: 'rest' }, t);
  desk(170, 760, C.mustard, '#C98E2A', 7);
  P.books(560, -232, .55, 4, [C.navy, C.teal, C.coral]);
  // near layer: chair backs of the front row fill the bottom of the frame
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-720, 230, 5, 360, 1.15, C.navy, C.navyD, 50);
  return cam;
}
const jit2 = i => (h1(i * 5.1) - .5) * .12;

// ───────── scene 2: the title, then the three kinds of program as three buildings on one street
function streetCam(t) { return handheld(camAt(t, [[TR[0].t0, 0, -60, 1.04], [VO.e3, 0, -60, 1.0], [wt('e3', 3), -80, -120, .86], [wt('e3', 9), 60, -140, .84], [TR[1].t0 + .3, 60, -160, .9]]), t, .6); }
const BLD = [[-420, 300, 560, C.coral, 'Community', 'college', 3], [0, 300, 660, C.teal, 'Intensive English', 'program', 5], [420, 300, 520, C.plum, 'Public', 'adult school', 9]];
function streetScene(t) {
  const cam = streetCam(t);
  P.ground(cam, C.sky, .45);
  layer(g(), cam, W, FY, .5);
  for (let i = 0; i < 6; i++) blob(-1100 + i * 460, -1500 + (i % 2) * 90, 170, 60, C.white, i, .5);
  layer(g(), cam, W, FY, 1);
  band(-3000, -40, 6000, 2000, '#BFC4A6', .5);
  // the three buildings rise as each is named
  for (const [x, w, h, col, l1, l2, wi] of BLD) {
    const s = settle(t, wt('e3', wi) - .35, .6); if (s <= 0) continue;
    g().save(); g().translate(x, -40); g().scale(1, s);
    cut(-w / 2, -h, w, h, 10, col, x, 1.1); g().fillStyle = 'rgba(255,251,241,.55)';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) if (h - 140 - r * 110 > 60) g().fillRect(-w / 2 + 36 + c * 82, -h + 150 + r * 110, 52, 64);
    cut(-50, -130, 100, 130, [30, 30, 0, 0], C.ink, x + 3, .6); g().restore();
    const ts = pop(t, wt('e3', wi), .45);
    tag(l1, x, -40 - h - 74, 38, C.white, C.ink, (h1(x) - .5) * .08, ts, x + 7); if (l2) tag(l2, x, -40 - h - 20, 38, C.white, C.ink, (h1(x + 1) - .5) * .08, ts, x + 8);
  }
  // the title: strips of paper, pinned up as the line is spoken, lifted away as the buildings arrive
  const out = eio(seg(t, VO.e3 - .2, VO.e3 + .5));
  [['Teaching English', -800, C.coral, C.white, -.03, 3], ['to adults', -670, C.ink, C.mustard, .025, 6], ['in the US', -540, C.navy, C.white, -.02, 9]].forEach(([txt, y, ink, bg, rot, wi], i) => {
    const s = settle(t, wt('e2', wi) - .25, .5) * (1 - out); if (s <= 0) return;
    g().save(); g().translate(0, y - out * 500); g().rotate(rot + P.jit(i, .01)); g().scale(s, s); g().font = '800 86px Fraunces'; const w = g().measureText(txt).width + 64;
    cut(-w / 2, -58, w, 112, 6, bg, i + 40); label(txt, 0, 4, 86, ink); tape(-w / 2 + 20, -48, 90, -.5); g().restore();
  });
  // the cast walks in along the pavement and stops to look
  const arrive = [VO.e2 - .1, VO.e2 + 2.0];
  [['colleague', -330, 0], ['student', 0, .15], ['mentor', 330, .3]].forEach(([id, x, d]) => {
    const u = eo(seg(t, arrive[0] + d, arrive[1] + d)), walking = u > 0 && u < 1;
    person(id, { x: lerp(x - 900, x, u), y: 60, s: .92, turn: walking ? .85 : .1 * Math.sign(x), walk: walking ? { ph: t * 8, amt: 1 } : null,
      gaze: t > VO.e3 ? [Math.sign(x) * -.2, -.9] : [.6, 0], expr: t > VO.e3 + .3 ? 'curious' : 'pleased', armL: id === 'student' && !walking ? states(t, [[0, 'rest'], [wt('e3', 3), 'point']]) : 'rest',
      armR: 'rest', prop: id === 'colleague' ? { type: 'book', hand: 'R', color: C.mustard } : null }, t);
  });
  // near layer: a low hedge along the bottom
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 9; i++) blob(-1400 + i * 340, 200 + (i % 2) * 30, 230, 180, i % 2 ? C.sageD : C.sage, i + 60, 1.1);
  return cam;
}

// ───────── scene 3: the rest of the job (place students, track progress, adapt curriculum, advise)
function officeCam(t) {
  return handheld(camAt(t, [[TR[1].t0, -360, -60, 1.18], [wt('e4', 2) + .3, -380, -60, 1.12], [wt('e4', 5) - .2, 0, -60, 1.12], [wt('e4', 8) - .2, 380, -60, 1.12],
    [wt('e4', 11) - .2, 60, -20, 1.04], [TR[2].t0 + .2, 80, -20, 1.06]]), t, .8);
}
function officeScene(t) {
  const cam = officeCam(t);
  P.ground(cam, '#D9EBE3', .7); layer(g(), cam, W, FY, 1);
  wallFloor('#D9EBE3', C.kraftD);
  // placement: three level pockets; a new student's card drops into one
  const pl = wt('e4', 2);
  for (let i = 0; i < 3; i++) { cut(-690 + i * 150, -760, 130, 190, 10, [C.pink, C.mustard, C.sage][i], 20 + i, .8); label('Level ' + (i + 1), -625 + i * 150, -600, 26, C.ink, 0, 1, 700); }
  const cd = eo(seg(t, pl - .2, pl + .45)), cx = -475, cyy = lerp(-1150, -700, cd);
  if (cd > 0) { g().save(); g().translate(cx, cyy); g().rotate((1 - cd) * .5); cut(-46, -60, 92, 120, 8, C.white, 30); g().fillStyle = C.coral; g().beginPath(); g().arc(0, -18, 18, 0, 6.3); g().fill(); g().fillRect(-26, 8, 52, 24); g().restore(); }
  cut(-690, -640, 430, 50, 8, C.kraftD, 24, .5);   // pocket fronts over the card
  for (let i = 0; i < 3; i++) label('Level ' + (i + 1), -625 + i * 150, -615, 26, C.white, 0, 1, 700);
  // progress: a line climbs across a chart
  const pr = wt('e4', 5);
  cut(-170, -880, 340, 300, 12, C.white, 40); g().strokeStyle = C.ink; g().lineWidth = 4; g().beginPath(); g().moveTo(-130, -620); g().lineTo(140, -620); g().moveTo(-130, -620); g().lineTo(-130, -850); g().stroke();
  const pts = [[-110, -640], [-50, -680], [10, -670], [70, -740], [130, -800]], pu = eo(seg(t, pr - .1, pr + 1.0)) * (pts.length - 1);
  g().strokeStyle = C.teal; g().lineWidth = 9; g().lineCap = 'round'; g().beginPath();
  for (let i = 0; i <= Math.floor(pu) && i < pts.length; i++) { const [x, y] = pts[i]; i ? g().lineTo(x, y) : g().moveTo(x, y); }
  const fi = Math.floor(pu); if (fi < pts.length - 1 && pu > 0) g().lineTo(lerp(pts[fi][0], pts[fi + 1][0], pu - fi), lerp(pts[fi][1], pts[fi + 1][1], pu - fi)); g().stroke();
  for (let i = 0; i <= Math.min(fi, pts.length - 1) && pu > 0; i++) { g().fillStyle = C.coral; g().beginPath(); g().arc(pts[i][0], pts[i][1], 10, 0, 6.3); g().fill(); }
  // curriculum: three unit cards change places
  const ad = eio(seg(t, wt('e4', 8) - .1, wt('e4', 8) + .7));
  const order = [[0, 2], [1, 0], [2, 1]];   // card i moves from slot a to slot b
  order.forEach(([i, b]) => { const a = i, x = 260 + lerp(a, b, ad) * 150, y = -730 - Math.sin(ad * Math.PI) * (i === 0 ? 120 : -40);
    g().save(); g().translate(x, y); g().rotate((i - 1) * .04 + Math.sin(ad * Math.PI) * .1); cut(-62, -90, 124, 180, 10, [C.sky, C.pink, '#F7E3A6'][i], 50 + i);
    label('Unit', 0, -50, 26, C.ink, 0, 1, 700); label(String(i + 1), 0, 10, 64, C.navy); g().restore(); });
  // the instructor at her desk; a student comes for advice
  const adv = wt('e4', 11);
  person('mentor', { x: -180, y: -6, s: 1.02, sit: 1, turn: keys(t, [[0, -.3], [pr - .3, .1], [adv - .4, .5]]), noShadow: true, gaze: t < adv - .4 ? [-.3, -.6] : [.9, 0],
    expr: states(t, [[0, 'curious'], [pr + .4, 'pleased'], [adv, 'neutral']]), talk: t > adv && t < VEND('e4') ? .7 : 0,
    armR: states(t, [[0, 'rest'], [pl - .3, 'point'], [pl + .6, 'rest'], [wt('e4', 8) - .3, 'present'], [adv - .5, 'open']]), armL: 'rest' }, t);
  const sIn = eo(seg(t, adv - 1.0, adv - .1));
  if (sIn > 0) person('student', { x: lerp(820, 330, sIn), y: 0, s: 1.0, turn: sIn < 1 ? -.85 : -.45, walk: sIn > 0 && sIn < 1 ? { ph: t * 8, amt: 1 } : null, gaze: [-.9, 0], expr: 'curious', armL: 'rest', armR: 'rest' }, t);
  desk(-520, 160, C.navy, C.navyD, 60);
  P.mug(-420, -232, .7, C.coral, 61); P.sheet(-80, -255, 150, 110, .08, 1, 62, 4, 1);
  if (t > adv) { const b = pop(t, adv, .4); g().save(); g().translate(150, -530); g().scale(b * .9, b * .9); cut(-90, -60, 180, 120, 40, C.white, 70); g().fillStyle = C.white; g().beginPath(); g().moveTo(-20, 55); g().lineTo(-60, 100); g().lineTo(20, 55); g().fill();
    label('?', -36, 4, 70, C.coral); label('→', 34, 0, 64, C.teal); g().restore(); }
  // near layer: a plant and a bag on the floor
  layer(g(), cam, W, FY, 1.3);
  band(-3000, 240, 6000, 900, '#A88158', .5); P.plant(-560, 260, 1.35, 3); P.books(520, 300, 1.25, 9, [C.mustard, C.teal, C.coral, C.navy]);
  return cam;
}

// ───────── scene 4: who hires, and the degree they ask for
function hallCam(t) { return handheld(camAt(t, [[TR[2].t0, -420, -80, 1.12], [wt('e5', 2), -400, -80, 1.1], [wt('e5', 4), 380, -80, 1.1], [wt('e5', 9) - .3, 0, -170, .92], [TR[3].t0 + .3, 0, -200, 1.0]]), t, .8); }
const DIP = { x: 0, y: -960 };
function hallScene(t) {
  const cam = hallCam(t);
  P.ground(cam, '#EED6C4', .7); layer(g(), cam, W, FY, 1);
  wallFloor('#EED6C4', '#C9A27A');
  for (const [x, col, l1, l2, wi] of [[-420, C.coral, 'Community', 'college', 0], [420, C.teal, 'Intensive English', 'program', 4]]) {
    cut(x - 150, -560, 300, 560, 8, col, x, 1.2); cut(x - 125, -535, 250, 535, 4, '#FFF4DC', x + 1, .3);
    cut(x - 125, -535, 250 * (1 - .15), 535, 4, col, x + 2, .8); g().fillStyle = C.mustard; g().beginPath(); g().arc(x + 60, -270, 12, 0, 6.3); g().fill();
    const s = pop(t, wt('e5', wi) - .1, .45); tag(l1, x, -660, 34, C.white, C.ink, -.03, s, x + 3); tag(l2, x, -610, 34, C.white, C.ink, .03, s, x + 4);
  }
  // the master's degree, framed, with the fields named in the entry
  const ds = settle(t, wt('e5', 10) - .35, .6);
  if (ds > 0) { g().save(); g().translate(DIP.x, DIP.y); g().scale(ds, ds); cut(-200, -140, 400, 280, 10, '#7A5A3A', 80, 1.2); cut(-176, -116, 352, 232, 6, C.white, 81, .3);
    label("Master's", 0, -50, 56, C.navy); label('degree', 0, 6, 34, C.ink, 0, 1, 700); g().fillStyle = C.coral; g().beginPath(); g().arc(110, 70, 26, 0, 6.3); g().fill(); g().restore(); }
  for (const [txt, x, y, col, d] of [['TESOL', -250, -800, C.mustard, 0], ['Second Language Studies', 0, -770, C.pink, .15], ['Applied linguistics', 250, -800, C.sky, .3]]) {
    tag(txt, x, y + (txt.length > 20 ? 70 : 0), 28, col, C.ink, (h1(x) - .5) * .1, pop(t, wt('e5', 11) + d, .45), 90 + d * 10);
  }
  // the student walks the hall, past both doors, and looks up
  const w0 = VO.e5 - .2, w1 = wt('e5', 7), walking = t > w0 && t < w1;
  person('student', { x: lerp(-620, 120, eo(seg(t, w0, w1))), y: 0, s: 1.0, turn: walking ? .85 : .2, walk: walking ? { ph: t * 8, amt: 1 } : null,
    gaze: t < w1 ? [.8, -.3] : [0, -1], expr: states(t, [[0, 'neutral'], [wt('e5', 10), 'curious']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e5', 10) + .2, 'think']]) }, t);
  // near layer: a bench and a plant
  layer(g(), cam, W, FY, 1.3);
  cut(-760, 140, 820, 46, 14, C.navy, 100, 1.1); cut(-720, 180, 30, 300, 6, C.navyD, 101); cut(-10, 180, 30, 300, 6, C.navyD, 102); cut(-740, 20, 780, 40, 14, C.navy, 103); cut(-740, 70, 780, 40, 14, C.navy, 104);
  P.plant(560, 300, 1.4, 7, C.mustard);
  return cam;
}

// ───────── scene 5: the catch (the weakest market among the pathways, part-time work common)
function catchCam(t) { return handheld(camAt(t, [[TR[3].t0, 0, -200, 1.25], [VO.e6 + .8, 0, -120, 1.06], [wt('e6', 10), 120, -110, 1.04], [TR[4].t0 + .2, 140, -160, 1.12]]), t, .8); }
function catchScene(t) {
  const cam = catchCam(t);
  P.ground(cam, '#E6E1D3', .7); layer(g(), cam, W, FY, 1);
  wallFloor('#E6E1D3', '#B9A27E');
  // a jobs board with few notices
  cut(-560, -1000, 700, 520, 16, '#7A5A3A', 1, 1.3); cut(-535, -975, 650, 470, 8, '#C99A64', 2, .3);
  label('Jobs', -210, -920, 46, C.white);
  const notes = [[-420, -790, C.white, -.06], [-60, -650, '#F7E3A6', .05]];
  notes.forEach(([x, y, col, r], i) => { g().save(); g().translate(x, y); g().rotate(r); cut(-80, -70, 160, 140, 6, col, 10 + i); g().fillStyle = 'rgba(43,34,56,.4)'; for (let k = 0; k < 3; k++) g().fillRect(-55, -36 + k * 26, 100 - k * 20, 9); g().restore(); pin(x, y - 60); });
  // "weakest": a projection card, the line stepping down (the entry: BLS projects a 14 percent decline, 2025 to 2035)
  const ws = settle(t, wt('e6', 4) - .25, .6);
  if (ws > 0) { g().save(); g().translate(390, -760); g().scale(ws, ws); cut(-230, -210, 460, 400, 14, C.white, 30, 1.2);
    label('Projected jobs', 0, -160, 34, C.ink, 0, 1, 700); label('2025 to 2035', 0, -118, 28, C.teal, 0, 1, 700);
    const u = eo(seg(t, wt('e6', 5), wt('e6', 9))); g().strokeStyle = C.coral; g().lineWidth = 12; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-170, -50);
    const L = [[-170, -50], [-60, -30], [40, 20], [170, 80]]; let acc = 0; for (let i = 1; i < L.length; i++) { const f = clamp(u * 3 - (i - 1)); if (f <= 0) break; g().lineTo(lerp(L[i - 1][0], L[i][0], f), lerp(L[i - 1][1], L[i][1], f)); } g().stroke();
    if (u >= 1) { label('down 14%', 60, 140, 46, C.coralD, -.03, pop(t, wt('e6', 9), .4)); } label('BLS', -170, 150, 24, C.ink, 0, 1, 600); g().restore(); }
  // part-time: a notice pins up, a clock half filled
  const pt = wt('e6', 11);
  const ps = pop(t, pt - .15, .45); if (ps > 0) { g().save(); g().translate(-250, -620); g().rotate(-.08); g().scale(ps, ps); cut(-130, -55, 260, 110, 6, C.pink, 40); label('part-time', 0, 4, 44, C.ink); g().restore(); pin(-250, -670, C.teal); }
  // the student, the instructor beside her
  person('student', { x: -200, y: 0, s: 1.0, turn: .3, gaze: t < pt ? [.7, -.6] : [-.5, -.6], expr: states(t, [[0, 'curious'], [wt('e6', 4), 'unsure']]), armL: states(t, [[0, 'rest'], [wt('e6', 6), 'think']]), armR: 'rest' }, t);
  person('mentor', { x: 300, y: 10, s: 1.02, turn: -.35, gaze: [-.6, -.1], expr: states(t, [[0, 'neutral'], [pt, 'unsure']]), armR: states(t, [[0, 'rest'], [wt('e6', 4), 'present'], [pt + .3, 'rest']]), armL: 'rest', talk: 0 }, t);
  // near layer: a counter with leaflets
  layer(g(), cam, W, FY, 1.3);
  cut(-1000, 90, 2000, 60, 14, C.sage, 50, 1.2); cut(-980, 140, 1960, 900, 4, C.sageD, 51, .6);
  for (let i = 0; i < 4; i++) P.sheet(-520 + i * 300, 70, 170, 110, (h1(i) - .5) * .3, 1, 52 + i, 3, 1);
  return cam;
}

// ───────── scene 6: Hawaiʻi; the department's own two English programs (plain campus building, no cultural imagery)
function campusCam(t) { return handheld(camAt(t, [[TR[4].t0, 0, -500, 1.2], [VO.e7 + .9, 0, -320, .96], [wt('e7', 5), 0, -300, .9], [TR[5].t0 + .2, 40, -300, .94]]), t, .6); }
function campusScene(t) {
  const cam = campusCam(t);
  P.ground(cam, '#CDE6EA', .4); layer(g(), cam, W, FY, .5);
  for (let i = 0; i < 5; i++) blob(-900 + i * 450, -1500 + (i % 2) * 70, 170, 56, C.white, i, .5);
  blob(-1200, -500, 700, 260, '#9CC08E', 9, .6); blob(1100, -480, 760, 280, '#86B07A', 10, .6);
  layer(g(), cam, W, FY, 1);
  band(-3000, -30, 6000, 2000, '#A9C79A', .5);
  // one building, two banners that drop as the programs are counted
  cut(-520, -1000, 1040, 970, 12, '#F2E2C6', 1, 1.3); cut(-560, -1040, 1120, 70, 10, C.coral, 2, 1);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) cut(-460 + c * 160, -900 + r * 200, 90, 120, 6, C.sky, 10 + r * 6 + c, .4);
  cut(-70, -260, 140, 230, [40, 40, 0, 0], C.navy, 40, .6);
  const b0 = wt('e7', 5);
  [['English Language', 'Institute', -270, C.teal, 0], ['Hawaiʻi English', 'Language Program', 270, C.plum, .3]].forEach(([a, b, x, col, d]) => {
    const u = settle(t, b0 + d - .1, .6); if (u <= 0) return;
    g().save(); g().translate(x, -960); g().scale(1, u); cut(-180, 0, 360, 330, 6, col, x + 50, 1.1); g().restore();
    if (u > .7) { label(a, x, -880, 34, C.white, 0, 1, 800); label(b, x, -836, 34, C.white, 0, 1, 800); }
  });
  [['colleague', -360, .1], ['student', 0, 0], ['mentor', 360, .2]].forEach(([id, x, d]) => person(id, { x, y: 40, s: .86, turn: x / -900, gaze: [0, -.8], expr: t > b0 + .5 ? 'pleased' : 'curious',
    armR: id === 'student' ? states(t, [[0, 'rest'], [b0 + .3, 'point']]) : 'rest', armL: id === 'mentor' ? states(t, [[0, 'rest'], [b0 + .6, 'wave']]) : 'rest' }, t));
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 8; i++) blob(-1300 + i * 380, 220 + (i % 2) * 40, 250, 190, i % 2 ? C.sageD : C.sage, i + 70, 1.1);
  return cam;
}

// ───────── scene 7: first steps, in a community English class
function startCam(t) { return handheld(camAt(t, [[TR[5].t0, -200, -60, 1.18], [wt('e8', 4), -200, -60, 1.12], [wt('e8', 8), 200, -60, 1.1], [wt('e8', 13), 120, -120, 1.04], [DUR, 60, -150, .98]]), t, .6); }
function startScene(t) {
  const cam = startCam(t);
  P.ground(cam, '#F6E3C8', .7); layer(g(), cam, W, FY, 1);
  wallFloor('#F6E3C8', C.kraft);
  // a checklist of the three first steps, ticked as each is said
  const steps = [['Volunteer', 2], ['Observe a class', 8], ['Assessment and', 14, 'curriculum courses']];
  steps.forEach(([a, wi, b], i) => { const s = settle(t, wt('e8', wi) - .25, .5); if (s <= 0) return; const x = -150 + i * 300, y = -900 + (i % 2) * 50;
    g().save(); g().translate(x, y); g().rotate((i - 1) * .04); g().scale(s, s); cut(-170, -100, 340, 200, 8, ['#F7E3A6', C.pink, C.sky][i], 20 + i);
    label(a, 0, b ? -30 : -10, 34, C.ink, 0, 1, 800); if (b) label(b, 0, 14, 30, C.ink, 0, 1, 700);
    const ck = pop(t, wt('e8', wi) + .5, .4); if (ck > 0) { g().save(); g().translate(120, 60); g().scale(ck, ck); g().strokeStyle = C.teal; g().lineWidth = 12; g().lineCap = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-4, 18); g().lineTo(26, -20); g().stroke(); g().restore(); }
    g().restore(); tape(x, y - 100, 90, (i - 1) * .2); });
  // the instructor teaching at a small board (the class the student observes)
  cut(380, -640, 400, 300, 10, C.board, 30, 1.1); label('Hello', 580, -520, 54, C.cream, 0, settle(t, wt('e8', 8), .5)); label('My name is', 580, -440, 36, C.cream, 0, settle(t, wt('e8', 9), .5), 700);
  person('mentor', { x: 240, y: -10, s: .98, turn: -.25, gaze: [-.6, -.2], expr: 'pleased', talk: t > wt('e8', 8) && t < VEND('e8') ? .6 : 0, armR: states(t, [[0, 'rest'], [wt('e8', 8) + .2, 'present']]), armL: 'rest' }, t);
  // an adult learner at the table, and the student volunteering beside him, then taking notes
  person('colleague', { x: -380, y: -4, s: .98, sit: 1, turn: .25, noShadow: true, gaze: t < wt('e8', 8) ? [.2, .7] : [.8, -.3], expr: states(t, [[0, 'curious'], [wt('e8', 5), 'pleased']]), armR: 'type', armL: 'rest' }, t);
  desk(-640, -150, C.sage, C.sageD, 58); P.sheet(-430, -236, 170, 56, .03, 1, 59, 3, clamp((t - VO.e8) / 2), 'rgba(43,34,56,.55)');
  person('student', { x: -110, y: 0, s: 1.0, turn: keys(t, [[0, -.4], [wt('e8', 8) - .2, -.4], [wt('e8', 8) + .3, .5]]), gaze: t < wt('e8', 8) ? [-.7, .8] : [.9, -.2],
    expr: states(t, [[0, 'pleased'], [wt('e8', 8), 'curious'], [wt('e8', 14), 'pleased']]), armL: states(t, [[0, 'point'], [wt('e8', 8) - .2, 'rest']]),
    armR: states(t, [[0, 'rest'], [wt('e8', 8), 'hold'], [VEND('e8'), 'wave']]), prop: t > wt('e8', 8) && t < VEND('e8') ? { type: 'paper', hand: 'R', rot: .1 } : null }, t);
  // near layer: the long table the class sits at
  layer(g(), cam, W, FY, 1.2);
  cut(-1100, 60, 2200, 60, 16, C.coral, 60, 1.2); cut(-1080, 115, 2160, 900, 6, C.coralD, 61, .7);
  P.sheet(-420, 50, 220, 140, -.05, 1, 62, 4, clamp((t - VO.e8) / 2), 'rgba(43,34,56,.55)'); P.mug(260, 80, .9, C.teal, 63); P.books(620, 80, .8, 64, [C.navy, C.mustard]);
  return cam;
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { room: roomScene, street: streetScene, office: officeScene, hall: hallScene, catch: catchScene, campus: campusScene, start: startScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'fold') P.fold(M, A, B, u);
    else if (tr.kind === 'deal') P.deal(M, A, B, u, 1);
    else if (tr.kind === 'slide') P.slide(M, A, B, u, 1);
    else if (tr.kind === 'vslide') P.slide(M, A, B, u, -1, true);
    else if (tr.kind === 'whip') whip(M, A, B, u, 1);
    else if (tr.kind === 'iris') { const c = hallCam(t), z = c.z; P.scissorIris(M, A, B, u, (DIP.x - c.x) * z + W / 2, (DIP.y - c.y) * z + FY, 60); }
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M); P.grain(M, .2);
  const te = POSTER ? 1 : eo(seg(t, VEND('e8') + .3, VEND('e8') + .9));
  if (te < .2 && !POSTER) {
    drawCaptions(M, t, CHUNKS, 'paper', { y: CAPY });
    const c = CHUNKS.find(c => t >= c.t0 && t < c.t1); if (c) P.QA.cap = { ...P.capRect(M, c, 504, CAPY), text: c.text };
  }
  if (te > 0) title(te);
}
function title(a) {
  M.save(); M.globalAlpha = a; M.setTransform(1, 0, 0, 1, 0, 0);
  const k = back(clamp(a * 1.2)), y0 = POSTER ? 300 : 260;
  M.fillStyle = 'rgba(244,234,213,.9)'; M.fillRect(0, y0 - 40, W, 540); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 500, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.teal; M.fillText('PATHWAYS · TEACH', 540, y0 + 20);
  for (const [txt, y, col, bg, rot] of [['Teaching English', y0 + 140, C.coral, C.white, -.03], ['to adults', y0 + 280, C.ink, C.mustard, .02]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = '800 104px Fraunces'; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.fillRect(-w / 2, -72, w, 134); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '700 52px Fraunces'; M.fillStyle = C.ink; M.fillText('in the US', 540, y0 + 410);
  M.restore();
}

// ───────── sound events and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
EV.push({ t: .2, type: 'pencil', d: 1.4, pan: -.3 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('e1', 6) - .1 + i * .18, type: 'chalk', d: .3, pan: -.3 });
EV.push({ t: TRUCK[0], type: 'pull', d: .9 });
for (let i = 0; i < 5; i++) EV.push({ t: wt('e1', 9) - .1 + i * .14, type: 'chalk', d: .2, pan: .3 });
EV.push({ t: TR[0].t0, type: 'flip' });
for (const wi of [3, 6, 9]) EV.push({ t: wt('e2', wi) - .25, type: 'paper', pan: 0 });
for (let k = 0; k < 8; k++) EV.push({ t: VO.e2 - .1 + k * .25, type: 'step', pan: -.4 + k * .1 });
EV.push({ t: VO.e3 - .2, type: 'pull', d: .7 });
for (const [x, , , , , , wi] of BLD) { EV.push({ t: wt('e3', wi) - .35, type: 'grow', d: .5, pan: x / 800 }); EV.push({ t: wt('e3', wi), type: 'pop', pan: x / 800 }); }
EV.push({ t: TR[1].t0, type: 'toss', pan: 0 }, { t: TR[1].t0 + .55, type: 'land', pan: 0 });
EV.push({ t: wt('e4', 2) - .2, type: 'toss', pan: -.4 }, { t: wt('e4', 2) + .4, type: 'land', pan: -.4 });
EV.push({ t: wt('e4', 5) - .1, type: 'arc', d: 1.0, pan: 0 });
EV.push({ t: wt('e4', 8) - .1, type: 'paper', pan: .4 }, { t: wt('e4', 8) + .5, type: 'paper', pan: .4 });
for (let k = 0; k < 4; k++) EV.push({ t: wt('e4', 11) - 1.0 + k * .22, type: 'step', pan: .4 - k * .1 });
EV.push({ t: wt('e4', 11), type: 'pop', pan: 0 });
EV.push({ t: TR[2].t0, type: 'whip', d: .6 });
for (let k = 0; k < 9; k++) EV.push({ t: VO.e5 - .2 + k * .3, type: 'step', pan: -.4 + k * .09 });
EV.push({ t: wt('e5', 0) - .1, type: 'pop', pan: -.4 }, { t: wt('e5', 4) - .1, type: 'pop', pan: .4 });
EV.push({ t: wt('e5', 10) - .35, type: 'stamp', pan: 0 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('e5', 11) + i * .15, type: 'pop', pan: -.4 + .4 * i });
EV.push({ t: TR[3].t0, type: 'snip', pan: 0 }, { t: TR[3].t0 + .2, type: 'snip', pan: 0 });
EV.push({ t: wt('e6', 4) - .25, type: 'land', pan: .3 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('e6', 5) + i * .35, type: 'dot', i: 2 - i, n: 3, pan: .3 });
EV.push({ t: wt('e6', 9), type: 'stamp', pan: .3 }, { t: wt('e6', 11) - .15, type: 'pop', pan: -.3 });
EV.push({ t: TR[4].t0, type: 'pull', d: .7 });
EV.push({ t: wt('e7', 5) - .1, type: 'flap', pan: -.3 }, { t: wt('e7', 5) + .2, type: 'flap', pan: .3 }, { t: wt('e7', 5) + .6, type: 'ding', pan: 0 });
EV.push({ t: TR[5].t0, type: 'whip', d: .42 });
for (const wi of [2, 8, 14]) { EV.push({ t: wt('e8', wi) - .25, type: 'paper', pan: 0 }); EV.push({ t: wt('e8', wi) + .5, type: 'tick', pan: .2 }); }
EV.push({ t: wt('e8', 8), type: 'chalk', d: .8, pan: .4 }, { t: VEND('e8') + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);   // each sound lands one frame after its picture event
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
