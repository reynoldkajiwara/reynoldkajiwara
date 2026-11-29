// Teaching multilingual learners in K-12 schools (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// Floor low in frame, a near layer (lab bench, benches, tables, a counter) across the bottom third, captions in a slot above the cast.
// Motion uses closed-form springs (kit/paper.js SPR): text and captions damping 1.0, cards and props 0.8, characters 0.5.
// Scene changes: a page turn, a torn-paper wipe, a sideways slide along one wall, a scissor-cut iris from a house's door,
// a dealt sheet, a card fold, a vertical whip.
import { clamp, lerp, seg, eio, eo, back, h1, keys, states, onTwos } from './kit/util.js';
import { camAt, handheld, layer, makeCanvas, whip, tornWipe, pageTurn } from './kit/camera.js';
import { buildChunks, drawCaptions } from './kit/captions.js';
import * as P from './kit/paper.js';

const W = innerWidth, H = innerHeight, FY = 1540;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const M = cv.getContext('2d');
await document.fonts.load('800 80px Fraunces'); await document.fonts.load('600 40px Fraunces');
const DURS = await (await fetch('vo/dur.json')).json(), WORDS = await (await fetch('vo/words.json')).json(), LINES = await (await fetch('vo/lines.json')).json();
const POSTER = new URLSearchParams(location.search).has('poster');
P.init(W, H, FY);
const { cut, blob, band, label, tag, tape, pin, SPR } = P;
const g = () => P.g;

// ───────── timing (all cuts, moves and sound hits are read from these)
const GAP = { k1: .35, k2: .5, k3: .5, k4: .45, k5: .55, k6: .55, k7: .6, k8: .55 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const DUR = +(VEND('k8') + 3.0).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'lab', b: 'hall', kind: 'page', t0: VO.k2 - .5, d: .75 },
  { a: 'hall', b: 'eld', kind: 'torn', t0: VO.k3 - .45, d: .7 },
  { a: 'eld', b: 'tasks', kind: 'slide', t0: VO.k4 - .4, d: .55 },
  { a: 'tasks', b: 'yard', kind: 'iris', t0: VO.k5 - .5, d: .75 },
  { a: 'yard', b: 'license', kind: 'deal', t0: VO.k6 - .5, d: .65 },
  { a: 'license', b: 'catch', kind: 'fold', t0: VO.k7 - .55, d: .8 },
  { a: 'catch', b: 'start', kind: 'vwhip', t0: VO.k8 - .45, d: .45 },
];
const SCENE_AT = t => { let s = 'lab'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;

// palette: chalk mint, cobalt, tangerine, butter, berry, ink
const C = { cream: '#F4EAD5', mint: '#D3EBDD', cobalt: '#3557A6', cobaltD: '#253F7E', tang: '#F08A3C', tangD: '#C2662A', butter: '#F6D86B', berry: '#B4496E', berryD: '#8A3354',
  teal: '#2C8B83', tealD: '#1E655F', ink: '#2B2238', sky: '#BFDDE3', pink: '#F2A99E', white: '#FFFBF1', leaf: '#5FA26C', leafD: '#3F7E4E', kraft: '#D8B98E', kraftD: '#B8956A', board: '#2F5A4E' };
const ACC = { R: '#C8402B', T: '#1E7A72', P: '#7E4E8C' };
const CAP = {
  k1: [[4, 3, 4], { 3: ACC.R, 5: ACC.T, 6: ACC.T }],
  k2: [[2, 3, 3], { 3: ACC.R, 4: ACC.R, 6: ACC.T }],
  k3: [[2, 3, 3, 3], { 2: ACC.R, 3: ACC.R, 4: ACC.R, 9: ACC.T, 10: ACC.T }],
  k4: [[4, 5, 4, 5], { 1: ACC.R, 8: ACC.T, 9: ACC.P, 17: ACC.R }],
  k5: [[2, 3, 4, 3], { 1: ACC.T, 4: ACC.R, 6: ACC.R, 9: ACC.P }],
  k6: [[3, 3, 4], { 6: ACC.R, 8: ACC.T, 9: ACC.T }],
  k7: [[2, 4, 2, 3, 4, 4], { 1: ACC.R, 5: ACC.R, 7: ACC.T, 10: ACC.P, 13: ACC.P, 14: ACC.P }],
  k8: [[2, 5, 2, 5], { 4: ACC.T, 5: ACC.T, 6: ACC.T, 11: ACC.R, 12: ACC.R }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const lift = c => ({ ...c, y: c.y + 100 });   // the floor sits near y 1630 on screen, leaving room for the near layer
const person = (id, p, t) => P.person(id, p, onTwos(t));
function wall(col, floor, top = -2600) { band(-3500, top, 7000, -top, col, .5); band(-3500, 0, 7000, 2000, floor, .5); g().fillStyle = 'rgba(60,35,15,.12)'; g().fillRect(-3500, 0, 7000, 14); }
function desk(x0, x1, col, colD, k, top = -230) { cut(x0, top, x1 - x0, 40, 12, col, k, 1.1); cut(x0 + 20, top + 36, x1 - x0 - 40, -top - 36, 6, colD, k + 1, .7); }
function check(x, y, s, col = C.teal) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 12; g().lineCap = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-4, 18); g().lineTo(26, -20); g().stroke(); g().restore(); }

// ───────── 1. the science room: English and grade-level content at the same time
function labCam(t) { return lift(handheld(camAt(t, [[0, 0, -120, 1.0], [wt('k1', 3), 0, -140, 1.06], [VEND('k1'), 40, -170, 1.16], [TR[0].t0 + TR[0].d, 40, -180, 1.2]]), t, .6)); }
function labScene(t) {
  const cam = labCam(t);
  P.ground(cam, C.mint, .7); layer(g(), cam, W, FY, 1); wall(C.mint, C.kraft);
  // a big paper plant diagram on the board
  cut(-470, -1010, 940, 560, 14, '#7A5A3A', 1, 1.2); cut(-445, -985, 890, 510, 8, C.board, 2, .3);
  const gr = SPR.card(t, wt('k1', 5) - .2);
  g().save(); g().translate(-120, -500); g().scale(1, Math.max(0, gr));
  g().strokeStyle = C.leaf; g().lineWidth = 14; g().beginPath(); g().moveTo(0, 0); g().lineTo(0, -330); g().stroke();
  for (const [a, y] of [[-1, -200], [1, -270], [-1, -320]]) { g().save(); g().translate(0, y); g().rotate(a * .9); const p = new Path2D(); p.ellipse(a * 60, 0, 70, 28, 0, 0, 6.3); P.cutPath(p, C.leaf, .6, .2); g().restore(); }
  g().strokeStyle = '#C9A27A'; g().lineWidth = 7; for (const dx of [-50, 0, 40]) { g().beginPath(); g().moveTo(0, 0); g().quadraticCurveTo(dx, 30, dx * 1.4, 60); g().stroke(); }
  g().restore();
  // word cards pin up beside the parts
  [['leaf', 200, -840, C.butter], ['stem', 200, -720, C.pink], ['root', 200, -580, C.sky]].forEach(([w, x, y, col], i) => {
    const s = SPR.card(t, wt('k1', 3) + i * .2 - .1); if (s <= 0) return; g().save(); g().translate(x, y); g().rotate((i - 1) * .04); g().scale(s, s); cut(-90, -40, 180, 80, 8, col, 10 + i); label(w, 0, 3, 44, C.ink); g().restore();
    const u = eo(seg(t, wt('k1', 5) + i * .15, wt('k1', 5) + .5 + i * .15)); if (u > 0) { g().strokeStyle = C.cream; g().lineWidth = 5; g().setLineDash([12, 10]); g().beginPath(); g().moveTo(x - 95, y); g().lineTo(lerp(x - 95, -80, u), lerp(y, y + 40, u)); g().stroke(); g().setLineDash([]); }
  });
  // "at the same time": both light up together
  const same = wt('k1', 10); const glow = Math.exp(-Math.pow((t - same - .2) / .25, 2));
  if (glow > .02) { g().save(); g().globalAlpha = glow * .5; g().strokeStyle = C.butter; g().lineWidth = 16; g().strokeRect(-445, -985, 890, 510); g().restore(); }
  person('mentor', { x: 400, y: 0, s: 1.04, turn: -.4, gaze: [-.8, -.6], expr: states(t, [[0, 'pleased'], [wt('k1', 5), 'curious'], [same, 'pleased']]), armR: 'rest', armL: states(t, [[0, 'rest'], [wt('k1', 2), 'point'], [same + .3, 'present']]) }, t);
  person('student', { x: -250, y: -6, s: 1.02, sit: 1, turn: .2, noShadow: true, gaze: t < wt('k1', 3) ? [.2, .8] : [.4, -.8], expr: states(t, [[0, 'neutral'], [wt('k1', 3), 'curious'], [same + .2, 'pleased']]), armR: 'type', armL: 'rest' }, t);
  desk(-560, 60, C.tang, C.tangD, 20);
  P.sheet(-260, -244, 160, 60, .04, 1, 21, 3, clamp((t - .5) / 3));
  // near layer: the front lab bench with a seedling and two beakers
  layer(g(), cam, W, FY, 1.3);
  cut(-1100, 80, 2200, 56, 14, C.cobalt, 30, 1.2); cut(-1080, 130, 2160, 900, 6, C.cobaltD, 31, .6);
  P.plant(-420, 70, .8, 2, C.tang, C.leaf, C.leafD);
  for (const [x, col] of [[150, C.sky], [330, C.pink]]) { const p = new Path2D(); p.moveTo(x - 50, 80); p.lineTo(x - 70, -60); p.lineTo(x + 70, -60); p.lineTo(x + 50, 80); p.closePath(); P.cutPath(p, 'rgba(255,251,241,.85)', .8, .1); g().fillStyle = col; g().fillRect(x - 55, 10, 110, 66); }
  return cam;
}

// ───────── 2. the locker hallway: the title
function hallCam(t) { return lift(handheld(camAt(t, [[TR[0].t0, -300, -170, 1.0], [VEND('k2'), 220, -170, 1.0], [TR[1].t0 + .3, 260, -180, 1.04]]), t, .6)); }
function hallScene(t) {
  const cam = hallCam(t);
  P.ground(cam, '#F4E4C9', .7); layer(g(), cam, W, FY, 1); wall('#F4E4C9', '#C9B08E');
  for (let i = 0; i < 16; i++) { const x = -1500 + i * 150, col = [C.cobalt, C.teal, C.tang, C.berry][i % 4];
    cut(x, -900, 140, 880, 6, col, i, .9); g().fillStyle = 'rgba(255,255,255,.25)'; for (let k = 0; k < 4; k++) g().fillRect(x + 30, -860 + k * 14, 80, 6); g().fillStyle = 'rgba(0,0,0,.25)'; g().fillRect(x + 108, -470, 10, 50); }
  // the title on strips of paper taped across the lockers
  [['Teaching multilingual', -760, C.berry, C.white, -.025, 3, -120], ['learners', -630, C.ink, C.butter, .02, 4, 60], ['in K-12 schools', -500, C.cobalt, C.white, -.02, 6, 220]].forEach(([txt, y, ink, bg, rot, wi, x], i) => {
    const s = SPR.text(t, wt('k2', wi) - .3); if (s <= 0) return;
    g().save(); g().translate(x, y); g().rotate(rot + P.jit(i, .01)); g().scale(s, s); g().font = '800 80px Fraunces'; const w = g().measureText(txt).width + 60;
    cut(-w / 2, -54, w, 106, 6, bg, i + 40); label(txt, 0, 4, 80, ink); tape(-w / 2 + 20, -46, 90, -.5); tape(w / 2 - 20, -46, 90, .5); g().restore();
  });
  // the cast walks the hall
  [['student', 0, 0], ['mentor', -330, .2], ['colleague', 330, .1]].forEach(([id, dx, d]) => {
    const x = lerp(-700, 320, eo(seg(t, TR[0].t0 + d, VEND('k2') + d))) + dx, walking = t < VEND('k2') + d;
    person(id, { x, y: 0, s: .98, turn: walking ? .85 : .3, walk: walking ? { ph: t * 7.5 + d * 3, amt: 1 } : null, gaze: [.8, -.1], expr: 'pleased', armL: 'rest', armR: 'rest',
      prop: id === 'student' ? { type: 'book', hand: 'L', color: C.butter } : id === 'mentor' ? { type: 'paper', hand: 'R', rot: .1 } : null }, t);
  });
  // near layer: a bench and backpacks
  layer(g(), cam, W, FY, 1.3);
  cut(-900, 90, 1500, 46, 14, C.tealD, 50, 1.1); cut(-860, 130, 30, 500, 6, '#164D48', 51); cut(540, 130, 30, 500, 6, '#164D48', 52);
  for (const [x, col] of [[-520, C.tang], [-80, C.berry], [400, C.cobalt]]) { blob(x, 40, 110, 100, col, x, 1.1); cut(x - 60, 20, 120, 60, 20, 'rgba(0,0,0,.15)', x + 1, 0); }
  return cam;
}

// ───────── 3. the small group: English language development, toward grade-level content
function eldCam(t) { return lift(handheld(camAt(t, [[TR[1].t0, -160, -160, 1.16], [wt('k3', 4), -200, -160, 1.1], [wt('k3', 8), 200, -160, 1.08], [TR[2].t0 + .3, 300, -160, 1.1]]), t, .7)); }
function eldScene(t) {
  const cam = eldCam(t);
  P.ground(cam, '#F6E9D8', .7); layer(g(), cam, W, FY, 1); wall('#F6E9D8', C.kraft);
  // a sentence frame on chart paper
  const fs = SPR.card(t, wt('k3', 2) - .2);
  if (fs > 0) { g().save(); g().translate(-300, -760); g().scale(fs, fs); cut(-280, -200, 560, 400, 10, C.white, 1, 1.1); label('English language', 0, -140, 38, C.berry, 0, 1, 800); label('development', 0, -96, 38, C.berry, 0, 1, 800);
    label('I think ___', 0, -10, 46, C.ink, 0, 1, 700); label('because ___ .', 0, 60, 46, C.ink, 0, 1, 700); g().restore(); tape(-300, -960, 120, 0); }
  // the grade-level books, and a paper bridge laid from one to the other
  const bs = SPR.card(t, wt('k3', 9) - .2);
  if (bs > 0) { g().save(); g().translate(420, -700); g().scale(bs, bs); P.books(0, 120, 1.1, 30, [C.cobalt, C.leaf, C.tang]); tag('grade-level', 0, -90, 34, C.butter, C.ink, -.04, 1, 34); g().restore(); }
  const br = eo(seg(t, wt('k3', 8) - .1, wt('k3', 9) + .4));
  if (br > 0) { g().save(); g().strokeStyle = C.tang; g().lineWidth = 22; g().lineCap = 'round'; g().beginPath(); g().moveTo(-10, -700); g().quadraticCurveTo(140, -800, lerp(-10, 300, br), lerp(-700, -660, br)); g().stroke();
    g().strokeStyle = C.tangD; g().lineWidth = 6; g().setLineDash([4, 26]); g().stroke(); g().setLineDash([]); g().restore(); }
  person('mentor', { x: -420, y: -6, s: 1.02, sit: 1, turn: .45, noShadow: true, gaze: [.8, .1], expr: 'pleased', talk: t > VO.k3 && t < VEND('k3') ? .6 : 0, armR: states(t, [[0, 'rest'], [wt('k3', 2), 'present'], [wt('k3', 8), 'point']]), armL: 'rest' }, t);
  person('student', { x: 120, y: -6, s: 1.02, sit: 1, turn: -.35, noShadow: true, gaze: t < wt('k3', 8) ? [-.8, -.3] : [.8, -.6], expr: states(t, [[0, 'curious'], [wt('k3', 10), 'pleased']]), armR: 'rest', armL: states(t, [[0, 'rest'], [wt('k3', 6), 'think'], [wt('k3', 10), 'rest']]) }, t);
  desk(-700, 360, C.berry, C.berryD, 40);
  P.sheet(-140, -240, 150, 56, -.05, 1, 41, 3, 1); P.mug(-560, -228, .6, C.teal, 42);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-560, 230, 4, 420, 1.1, C.tang, C.tangD, 60);
  return cam;
}

// ───────── 4. one long wall of the job: screen new students, test yearly with WIDA, co-plan, reach out to families
const ST = { scr: -900, wida: -300, plan: 300, home: 940 };
function tasksCam(t) { return lift(handheld(camAt(t, [[TR[2].t0, ST.scr - 40, -180, 1.08], [wt('k4', 3) + .2, ST.scr, -180, 1.06], [wt('k4', 5), ST.wida, -180, 1.06], [wt('k4', 9) - .1, ST.plan, -180, 1.06],
  [wt('k4', 14) - .1, ST.plan + 150, -180, 1.02], [wt('k4', 18), ST.home - 120, -200, 1.0], [TR[3].t0 + .2, ST.home - 80, -200, 1.06]]), t, .7)); }
function tasksScene(t) {
  const cam = tasksCam(t);
  P.ground(cam, '#E7ECF4', .7); layer(g(), cam, W, FY, 1); wall('#E7ECF4', '#BCA98A');
  // screening: a clipboard with a new student's checklist
  const sc = SPR.card(t, wt('k4', 1) - .25);
  if (sc > 0) { g().save(); g().translate(ST.scr + 220, -760); g().scale(sc, sc); cut(-150, -190, 300, 380, 12, C.kraftD, 1); cut(-130, -165, 260, 335, 6, C.white, 2, .4); cut(-50, -210, 100, 40, 8, '#8C8C9C', 3);
    label('New student', 0, -120, 34, C.ink, 0, 1, 800); for (let i = 0; i < 3; i++) { g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(-90, -50 + i * 70, 130, 10); check(80, -45 + i * 70, SPR.card(t, wt('k4', 2) + i * .2) * .8); } g().restore(); }
  // yearly testing: a laptop marked WIDA and a calendar page turning
  const lp = SPR.card(t, wt('k4', 4) - .2);
  if (lp > 0) { g().save(); g().translate(ST.wida, -680); g().scale(lp, lp); cut(-200, -250, 400, 270, 14, C.ink, 10); g().fillStyle = '#FFF8E8'; g().fillRect(-180, -230, 360, 230);
    label('WIDA', 0, -150, 64, C.cobalt); for (let i = 0; i < 4; i++) { g().fillStyle = [C.pink, C.butter, C.sky, C.leaf][i]; g().fillRect(-140 + i * 75, -90, 55, 55 * (1 + i * .3) * eo(seg(t, wt('k4', 8), wt('k4', 8) + .6))); }
    cut(-240, 14, 480, 26, 8, '#8C8C9C', 11); g().restore();
    const cs = SPR.card(t, wt('k4', 6) - .15); g().save(); g().translate(ST.wida - 330, -900); g().scale(cs, cs); cut(-90, -90, 180, 190, 8, C.white, 12); cut(-90, -90, 180, 50, [8, 8, 0, 0], C.tang, 13); label('every year', 0, 30, 32, C.ink, 0, 1, 700); g().restore(); }
  // co-planning: two plans slide together into one
  const cp = eio(seg(t, wt('k4', 9) + .1, wt('k4', 12) + .2));
  for (const [dx, col, lab] of [[-1, C.butter, 'English'], [1, C.sky, 'Content']]) { const s = SPR.card(t, wt('k4', 9) - .3); if (s <= 0) continue;
    g().save(); g().translate(ST.plan + dx * lerp(200, 40, cp), -760 + dx * 10); g().rotate(dx * .05 * (1 - cp)); g().scale(s, s); cut(-130, -160, 260, 320, 8, col, 20 + dx); label(lab, 0, -110, 34, C.ink, 0, 1, 800);
    g().fillStyle = 'rgba(43,34,56,.35)'; for (let k = 0; k < 4; k++) g().fillRect(-90, -50 + k * 44, 170 - k * 20, 10); g().restore(); }
  if (cp >= 1) check(ST.plan, -560, SPR.card(t, wt('k4', 12) + .3));
  // reaching out: a plain paper house; an envelope flies to its door
  cut(ST.home - 170, -520, 340, 340, 10, C.white, 30, 1.2); const roof = new Path2D(); roof.moveTo(ST.home - 210, -510); roof.lineTo(ST.home, -700); roof.lineTo(ST.home + 210, -510); roof.closePath(); P.cutPath(roof, C.berry, 1.2);
  cut(ST.home - 50, -330, 100, 150, [30, 30, 0, 0], C.tang, 31, .6); cut(ST.home + 70, -460, 70, 70, 6, C.sky, 32, .4); cut(ST.home - 140, -460, 70, 70, 6, C.sky, 33, .4);
  tag('families', ST.home, -780, 36, C.butter, C.ink, .03, SPR.card(t, wt('k4', 18) - .2), 34);
  const ev0 = wt('k4', 14) - .1, eu = eio(seg(t, ev0, ev0 + 1.0));
  if (eu > 0 && eu < 1) { const x = lerp(ST.plan + 260, ST.home, eu), y = lerp(-520, -270, eu) - Math.sin(eu * Math.PI) * 260; g().save(); g().translate(x, y); g().rotate(Math.sin(eu * 9) * .2); cut(-50, -32, 100, 64, 4, C.white, 40); g().strokeStyle = C.kraftD; g().lineWidth = 4; g().beginPath(); g().moveTo(-48, -30); g().lineTo(0, 6); g().lineTo(48, -30); g().stroke(); g().restore(); }
  // the cast: the student tested at the laptop, the teacher moving along the wall, a content teacher co-planning
  person('student', { x: ST.wida - 40, y: -6, s: 1.0, sit: 1, turn: .1, noShadow: true, gaze: [0, -.4], expr: states(t, [[0, 'neutral'], [wt('k4', 6), 'curious']]), armR: 'type', armL: 'type' }, t);
  desk(ST.wida - 330, ST.wida + 280, C.teal, C.tealD, 50);
  const mx = keys(t, [[0, ST.scr - 60], [wt('k4', 4) - .3, ST.scr - 60], [wt('k4', 9) - .2, ST.plan - 220]]), mw = t > wt('k4', 4) - .3 && t < wt('k4', 9) - .2;
  person('mentor', { x: mx, y: 10, s: 1.02, turn: mw ? .85 : .3, walk: mw ? { ph: t * 8, amt: 1 } : null, gaze: [.7, -.3], expr: 'curious',
    armR: mw ? 'rest' : states(t, [[0, 'hold'], [wt('k4', 9) - .1, 'present'], [ev0 - .2, 'raise'], [ev0 + .4, 'rest']]), armL: 'rest', prop: t < wt('k4', 4) ? { type: 'paper', hand: 'R', rot: .08 } : null }, t);
  person('colleague', { x: ST.plan + 230, y: 10, s: 1.0, turn: -.35, gaze: [-.6, -.4], expr: states(t, [[0, 'neutral'], [wt('k4', 11), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('k4', 10), 'present'], [wt('k4', 13), 'rest']]), armR: 'rest' }, t);
  // near layer: a long counter
  layer(g(), cam, W, FY, 1.3);
  cut(-1700, 90, 3400, 56, 14, C.leaf, 60, 1.2); cut(-1680, 140, 3360, 900, 6, C.leafD, 61, .6);
  for (let i = 0; i < 6; i++) P.books(-1300 + i * 520, 90, .7, 62 + i, [[C.cobalt, C.tang], [C.berry, C.butter], [C.teal, C.pink]][i % 3]);
  return cam;
}

// ───────── 5. the schoolyard: students bring Pacific and Asian languages and Pidgin to school
// (speech bubbles hold only abstract marks, never invented words in any language)
const KIDS = [[-380, '#7A4A30', C.cobalt, 0], [380, '#C98E66', C.tang, 1], [620, '#B8774E', C.teal, 2], [140, '#F0C29E', C.berry, 3], [-620, '#5B3A28', C.butter, 4]];
function yardCam(t) { return lift(handheld(camAt(t, [[TR[3].t0, 0, -200, 1.2], [VO.k5 + .8, 0, -170, 1.02], [wt('k5', 9), 0, -170, .98], [TR[4].t0 + .2, 0, -170, 1.02]]), t, .6)); }
function yardScene(t) {
  const cam = yardCam(t);
  P.ground(cam, '#CFE6EE', .45); layer(g(), cam, W, FY, .5);
  for (let i = 0; i < 5; i++) blob(-900 + i * 450, -1450 + (i % 2) * 70, 170, 56, C.white, i, .5);
  layer(g(), cam, W, FY, 1);
  cut(-1500, -900, 3000, 900, 0, '#EED9BE', 1, .6); for (let i = 0; i < 7; i++) cut(-1100 + i * 330, -780, 180, 230, 8, C.sky, 2 + i, .4);
  band(-3000, 0, 6000, 2000, '#B9C79E', .5);
  // the children; each speaks, and bubbles rise
  KIDS.forEach(([x, skin, top, i]) => { const y = 0, bob = Math.sin(onTwos(t) * 3 + i) * 4;
    blob(x, y - 120 + bob, 90, 120, top, 70 + i, 1); blob(x, y - 290 + bob, 66, 72, skin, 80 + i, 1); g().fillStyle = '#1E1626'; g().beginPath(); g().arc(x - 20, y - 296 + bob, 7, 0, 6.3); g().arc(x + 20, y - 296 + bob, 7, 0, 6.3); g().fill();
    g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().beginPath(); g().arc(x, y - 270 + bob, 14, .2, Math.PI - .2); g().stroke(); });
  person('student', { x: -130, y: 20, s: 1.0, turn: .15, gaze: [.3, -.5], expr: 'pleased', talk: t > wt('k5', 2) && t < VEND('k5') ? .5 : 0, armR: states(t, [[0, 'rest'], [wt('k5', 9) - .2, 'wave']]), armL: 'rest' }, t);
  const bub = [[-320, -640, C.white, 'Pacific languages', 4, C.butter], [200, -680, C.white, 'Asian languages', 6, C.pink], [-130, -870, C.white, 'Pidgin', 9, C.sky]];
  bub.forEach(([x, y, col, lab, wi, tc], i) => { const s = SPR.card(t, wt('k5', wi) - .25); if (s <= 0) return; const fl = Math.sin(onTwos(t) * 2 + i) * 6;
    g().save(); g().translate(x, y + fl); g().scale(s, s); cut(-150, -70, 300, 140, 60, col, 90 + i, 1); const tl = new Path2D(); tl.moveTo(-20, 60); tl.lineTo(-50, 120); tl.lineTo(30, 60); tl.closePath(); g().fillStyle = col; g().fill(tl);
    g().strokeStyle = [C.cobalt, C.berry, C.teal][i]; g().lineWidth = 9; g().lineCap = 'round'; for (let k = 0; k < 3; k++) { g().beginPath(); g().moveTo(-100 + k * 70, -10); g().quadraticCurveTo(-75 + k * 70, -30 - 10 * (k % 2), -50 + k * 70, -10); g().stroke(); }
    g().restore(); tag(lab, x + 10, y + 105 + fl, 30, tc, C.ink, (i - 1) * .04, s, 95 + i); });
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 9; i++) blob(-1400 + i * 340, 210 + (i % 2) * 30, 230, 180, i % 2 ? C.leafD : C.leaf, i + 60, 1.1);
  return cam;
}

// ───────── 6. a degree is not a license
function licCam(t) { return lift(handheld(camAt(t, [[TR[4].t0, -200, -180, 1.14], [wt('k6', 6), -120, -180, 1.08], [wt('k6', 9) + .2, 120, -200, 1.02], [TR[5].t0 + .2, 140, -200, 1.06]]), t, .7)); }
const LIC = { x: 330, y: -780 };
function licScene(t) {
  const cam = licCam(t);
  P.ground(cam, '#F1E0CF', .7); layer(g(), cam, W, FY, 1); wall('#F1E0CF', C.kraftD);
  // the degree the student holds, framed on the left; the license on the right
  cut(-470, -960, 330, 280, 10, '#7A5A3A', 1, 1.2); cut(-446, -936, 282, 232, 6, C.white, 2, .3); label('Second Language', -305, -870, 30, C.cobalt, 0, 1, 800); label('Studies', -305, -830, 30, C.cobalt, 0, 1, 800); label('degree', -305, -770, 34, C.ink, 0, 1, 700);
  const ls = SPR.card(t, wt('k6', 8) - .25), on = ls > 0;
  g().save(); g().translate(LIC.x, LIC.y); g().setLineDash([14, 12]); g().strokeStyle = 'rgba(43,34,56,.4)'; g().lineWidth = 5; g().strokeRect(-200, -150, 400, 300); g().setLineDash([]);
  if (on) { g().scale(ls, ls); cut(-200, -150, 400, 300, 14, C.butter, 10, 1.2); label('Teaching license', 0, -80, 40, C.ink, 0, 1, 800); label('Hawaiʻi Teacher', 0, 0, 30, C.cobalt, 0, 1, 700); label('Standards Board', 0, 40, 30, C.cobalt, 0, 1, 700); }
  g().restore();
  // "alone isn't": an equals sign that is struck through, between them
  const ne = SPR.card(t, wt('k6', 6) - .15);
  if (ne > 0) { g().save(); g().translate(-20, -820); g().scale(ne, ne); g().fillStyle = C.ink; g().fillRect(-50, -24, 100, 16); g().fillRect(-50, 10, 100, 16); g().strokeStyle = C.tang; g().lineWidth = 14; g().lineCap = 'round'; g().beginPath(); g().moveTo(30, -50); g().lineTo(-30, 50); g().stroke(); g().restore(); }
  // the path between: a state-approved teacher education program (from the entry)
  const pa = SPR.card(t, wt('k6', 9) + .2);
  if (pa > 0) tag('state-approved teacher education program', 20, -560, 28, C.white, C.ink, -.02, pa, 20);
  person('student', { x: -300, y: 0, s: 1.04, turn: keys(t, [[0, .3], [wt('k6', 8), .55]]), gaze: t < wt('k6', 6) ? [-.4, -.8] : [.9, -.6], expr: states(t, [[0, 'pleased'], [wt('k6', 6), 'unsure'], [wt('k6', 9) + .4, 'curious']]),
    armR: states(t, [[0, 'hold'], [wt('k6', 8), 'point']]), armL: 'rest', prop: t < wt('k6', 8) ? { type: 'diploma', hand: 'R' } : null }, t);
  person('colleague', { x: 380, y: 10, s: 1.0, turn: -.3, gaze: [-.7, -.3], expr: 'neutral', armL: 'rest', armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  P.plant(-640, 280, 1.4, 4, C.cobalt, C.leaf, C.leafD); cut(-200, 100, 1100, 50, 14, C.berry, 40, 1.2); cut(-180, 145, 1060, 900, 6, C.berryD, 41, .6); P.mug(320, 100, .9, C.teal, 42); P.books(620, 100, .8, 43, [C.butter, C.cobalt]);
  return cam;
}

// ───────── 7. the catch: openings come from turnover, not growth; pay against Hawaiʻi's cost of living
function catchCam(t) { return lift(handheld(camAt(t, [[TR[5].t0, -220, -200, 1.16], [wt('k7', 5), -200, -200, 1.1], [wt('k7', 7), 0, -200, 1.06], [wt('k7', 9), 220, -200, 1.06], [TR[6].t0 + .2, 220, -260, 1.1]]), t, .7)); }
function catchScene(t) {
  const cam = catchCam(t);
  P.ground(cam, '#E9E4D6', .7); layer(g(), cam, W, FY, 1); wall('#E9E4D6', '#BCA98A');
  // a classroom door: the name card slides out and a new one slides in (turnover)
  const dx = -380; cut(dx - 170, -760, 340, 760, 8, C.cobalt, 1, 1.2); cut(dx - 145, -735, 290, 735, 4, C.cobaltD, 2, .4); cut(dx - 70, -650, 140, 180, 6, C.sky, 3, .4); g().fillStyle = C.butter; g().beginPath(); g().arc(dx + 110, -360, 14, 0, 6.3); g().fill();
  const sw = eio(seg(t, wt('k7', 5) - .2, wt('k7', 5) + .8));
  for (const [k, col] of [[0, C.white], [1, C.pink]]) { const off = k === 0 ? -sw * 420 : (1 - sw) * 420; if (Math.abs(off) > 400) continue; g().save(); g().beginPath(); g().rect(dx - 160, -860, 320, 110); g().clip(); g().translate(dx + off, -805); cut(-110, -36, 220, 72, 6, col, 10 + k); g().fillStyle = 'rgba(43,34,56,.45)'; g().fillRect(-70, -8, 140, 14); g().restore(); }
  tag('turnover', dx, -920, 36, C.butter, C.ink, -.04, SPR.card(t, wt('k7', 5)), 12);
  // not growth: a flat line
  const fl = SPR.card(t, wt('k7', 7) - .2);
  if (fl > 0) { g().save(); g().translate(40, -820); g().scale(fl, fl); cut(-140, -110, 280, 220, 10, C.white, 20); g().strokeStyle = C.ink; g().lineWidth = 4; g().beginPath(); g().moveTo(-100, 70); g().lineTo(110, 70); g().moveTo(-100, 70); g().lineTo(-100, -80); g().stroke();
    g().strokeStyle = C.tang; g().lineWidth = 10; g().beginPath(); g().moveTo(-90, 10); g().lineTo(lerp(-90, 100, eo(seg(t, wt('k7', 7), wt('k7', 7) + .6))), 10); g().stroke(); label('not growth', 0, -70, 30, C.ink, 0, 1, 700); g().restore(); }
  // a balance: pay on one pan, cost of living on the other, never settling
  const bs = SPR.card(t, wt('k7', 9) - .25);
  if (bs > 0) { g().save(); g().translate(330, -720); g().scale(bs * .9, bs * .9); cut(-12, -20, 24, 300, 6, C.ink, 30); cut(-80, 270, 160, 30, 8, C.ink, 31);
    const a = Math.sin((t - wt('k7', 9)) * 2.6) * .1 * Math.exp(-Math.max(0, t - wt('k7', 9)) * .1) + .03; g().rotate(a); cut(-250, -30, 500, 18, 6, C.kraftD, 32);
    for (const [s, lab, col] of [[-1, 'pay', C.butter], [1, 'cost of living', C.pink]]) { g().save(); g().translate(s * 220, -20); g().rotate(-a); g().strokeStyle = C.ink; g().lineWidth = 3; g().beginPath(); g().moveTo(0, 0); g().lineTo(-60, 110); g().moveTo(0, 0); g().lineTo(60, 110); g().stroke(); cut(-90, 110, 180, 30, 12, col, 33 + s); label(lab, 0, 180, 28, C.ink, 0, 1, 800); g().restore(); }
    g().restore(); }
  person('mentor', { x: -180, y: 0, s: 1.04, turn: .35, gaze: t < wt('k7', 9) ? [-.6, -.6] : [.8, -.5], expr: states(t, [[0, 'neutral'], [wt('k7', 5), 'unsure'], [wt('k7', 9), 'curious'], [wt('k7', 17), 'unsure']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('k7', 9) + .2, 'think']]) }, t);
  person('student', { x: 200, y: 20, s: .98, turn: -.2, gaze: [.6, -.5], expr: states(t, [[0, 'curious'], [wt('k7', 14), 'unsure']]), armL: 'rest', armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-700, 230, 5, 360, 1.12, C.tang, C.tangD, 70);
  return cam;
}

// ───────── 8. first steps: a College of Education advisor, then hours in schools
function startCam(t) { return lift(handheld(camAt(t, [[TR[6].t0, -260, -200, 1.12], [wt('k8', 7), -220, -180, 1.08], [wt('k8', 10), 220, -180, 1.06], [DUR, 160, -200, 1.0]]), t, .6)); }
function startScene(t) {
  const cam = startCam(t);
  P.ground(cam, '#E3EEDC', .7); layer(g(), cam, W, FY, 1); wall('#E3EEDC', C.kraft);
  // the advisor's door sign
  const ss = SPR.card(t, wt('k8', 4) - .3);
  if (ss > 0) { g().save(); g().translate(-330, -880); g().scale(ss, ss); cut(-250, -70, 500, 140, 10, C.cobalt, 1); label('College of Education', 0, -12, 38, C.white, 0, 1, 800); label('advising', 0, 34, 30, C.butter, 0, 1, 700); g().restore(); }
  // hours in schools: a time card filling with tally marks
  const hs = SPR.card(t, wt('k8', 11) - .25);
  if (hs > 0) { g().save(); g().translate(380, -800); g().scale(hs, hs); cut(-190, -160, 380, 320, 10, C.white, 10); label('hours in schools', 0, -110, 32, C.ink, 0, 1, 800);
    const n = Math.floor(clamp((t - wt('k8', 11)) / 2.2) * 12); g().strokeStyle = C.teal; g().lineWidth = 9; g().lineCap = 'round';
    for (let i = 0; i < n; i++) { const grp = Math.floor(i / 5), k = i % 5, x0 = -140 + grp * 100; g().beginPath(); if (k < 4) { g().moveTo(x0 + k * 18, -40); g().lineTo(x0 + k * 18, 40); } else { g().moveTo(x0 - 10, 30); g().lineTo(x0 + 66, -30); } g().stroke(); }
    g().restore(); }
  person('colleague', { x: -470, y: -6, s: 1.0, sit: 1, turn: .4, noShadow: true, gaze: [.8, 0], expr: 'pleased', talk: t > wt('k8', 4) && t < wt('k8', 9) ? .6 : 0, armR: states(t, [[0, 'rest'], [wt('k8', 5), 'present'], [wt('k8', 9), 'rest']]), armL: 'rest' }, t);
  desk(-760, -200, C.teal, C.tealD, 20); P.sheet(-520, -240, 160, 56, .04, 1, 21, 3, 1);
  const sw = t > wt('k8', 9) - .1 && t < wt('k8', 10) + .6;
  person('student', { x: keys(t, [[0, -60], [wt('k8', 9) - .1, -60], [wt('k8', 10) + .6, 230]]), y: 0, s: 1.02, turn: sw ? .85 : keys(t, [[0, -.4], [wt('k8', 9), -.4], [wt('k8', 10) + .7, .2]]), walk: sw ? { ph: t * 8, amt: 1 } : null,
    gaze: t < wt('k8', 9) ? [-.8, 0] : [.5, -.4], expr: states(t, [[0, 'curious'], [wt('k8', 6), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [VEND('k8') + .2, 'wave']]),
    prop: t > wt('k8', 10) + .6 ? { type: 'book', hand: 'L', color: C.tang } : null }, t);
  person('mentor', { x: 560, y: 10, s: .98, turn: -.4, gaze: [-.7, -.2], expr: 'pleased', armR: 'rest', armL: states(t, [[0, 'rest'], [wt('k8', 12), 'open']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1100, 90, 2200, 56, 14, C.butter, 60, 1.2); cut(-1080, 140, 2160, 900, 6, '#D9B94E', 61, .6);
  P.books(-500, 90, .9, 62, [C.cobalt, C.berry, C.teal]); P.mug(120, 90, .9, C.tang, 63); P.plant(560, 90, .8, 64, C.berry);
  return cam;
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { lab: labScene, hall: hallScene, eld: eldScene, tasks: tasksScene, yard: yardScene, license: licScene, catch: catchScene, start: startScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'page') pageTurn(M, A, B, u);
    else if (tr.kind === 'torn') tornWipe(M, A, B, u, 9);
    else if (tr.kind === 'slide') P.slide(M, A, B, u, 1);
    else if (tr.kind === 'deal') P.deal(M, A, B, u, -1);
    else if (tr.kind === 'fold') P.fold(M, A, B, u);
    else if (tr.kind === 'vwhip') whip(M, A, B, u, 1, true);
    else if (tr.kind === 'iris') { const c = tasksCam(t); P.scissorIris(M, A, B, u, (ST.home - c.x) * c.z + W / 2, (-255 - c.y) * c.z + FY, 50); }
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M); P.grain(M, .2);
  const te = POSTER ? 1 : eo(seg(t, VEND('k8') + .3, VEND('k8') + .9));
  if (te < .2 && !POSTER) {
    drawCaptions(M, t, CHUNKS, 'paper', { y: CAPY, grow: (t, t0) => SPR.text(t, t0) });
    const c = CHUNKS.find(c => t >= c.t0 && t < c.t1); if (c) P.QA.cap = { ...P.capRect(M, c, 504, CAPY), text: c.text };
  }
  if (te > 0) title(te);
}
function title(a) {
  M.save(); M.globalAlpha = a; M.setTransform(1, 0, 0, 1, 0, 0);
  const k = POSTER ? 1 : SPR.text(a * .6, 0), y0 = 260;
  M.fillStyle = 'rgba(244,234,213,.9)'; M.fillRect(0, y0 - 40, W, 560); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 520, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.teal; M.fillText('PATHWAYS · TEACH', 540, y0 + 20);
  for (const [txt, y, col, bg, rot] of [['Teaching', y0 + 130, C.berry, C.white, -.03], ['multilingual learners', y0 + 270, C.ink, C.butter, .02]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${txt.length > 12 ? 82 : 104}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.fillRect(-w / 2, -70, w, 130); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '700 52px Fraunces'; M.fillStyle = C.ink; M.fillText('in K-12 schools', 540, y0 + 410);
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
EV.push({ t: .4, type: 'pencil', d: 2.4, pan: -.3 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('k1', 3) + i * .2 - .1, type: 'pop', pan: .3 });
EV.push({ t: wt('k1', 5) - .2, type: 'grow', d: .6, pan: -.1 }, { t: wt('k1', 10) + .1, type: 'ding', pan: 0 });
EV.push({ t: TR[0].t0, type: 'flip' });
for (const wi of [3, 4, 6]) EV.push({ t: wt('k2', wi) - .3, type: 'paper', pan: 0 });
for (let k = 0; k < 12; k++) EV.push({ t: TR[0].t0 + .4 + k * .26, type: 'step', pan: -.4 + k * .07 });
EV.push({ t: TR[1].t0, type: 'tear', d: .7 });
EV.push({ t: wt('k3', 2) - .2, type: 'paper', pan: -.3 }, { t: wt('k3', 8) - .1, type: 'grow', d: .5, pan: .2 }, { t: wt('k3', 9) - .2, type: 'land', pan: .4 });
EV.push({ t: TR[2].t0, type: 'whip', d: .55 });
EV.push({ t: wt('k4', 1) - .25, type: 'land', pan: -.2 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('k4', 2) + i * .2, type: 'tick', pan: .1 });
EV.push({ t: wt('k4', 4) - .2, type: 'pop', pan: 0 }, { t: wt('k4', 6) - .15, type: 'flip', pan: -.3 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('k4', 8) + i * .12, type: 'dot', i, n: 4, pan: 0 });
for (let k = 0; k < 6; k++) EV.push({ t: wt('k4', 4) - .2 + k * .3, type: 'step', pan: -.3 + k * .1 });
EV.push({ t: wt('k4', 9) - .3, type: 'paper', pan: 0 }, { t: wt('k4', 12) + .3, type: 'tick', pan: 0 });
EV.push({ t: wt('k4', 14) - .1, type: 'toss', pan: .2 }, { t: wt('k4', 14) + .9, type: 'land', pan: .4 }, { t: wt('k4', 18) - .2, type: 'pop', pan: .3 });
EV.push({ t: TR[3].t0, type: 'snip', pan: 0 }, { t: TR[3].t0 + .2, type: 'snip', pan: 0 });
for (const wi of [4, 6, 9]) EV.push({ t: wt('k5', wi) - .25, type: 'bubble', n: 3, pan: 0 });
EV.push({ t: TR[4].t0, type: 'toss', pan: 0 }, { t: TR[4].t0 + .5, type: 'land', pan: 0 });
EV.push({ t: wt('k6', 6) - .15, type: 'stamp', pan: -.1 }, { t: wt('k6', 8) - .25, type: 'pop', pan: .3 }, { t: wt('k6', 9) + .2, type: 'paper', pan: 0 });
EV.push({ t: TR[5].t0, type: 'flip' });
EV.push({ t: wt('k7', 5) - .2, type: 'paper', pan: -.4 }, { t: wt('k7', 5) + .4, type: 'paper', pan: -.4 }, { t: wt('k7', 7) - .2, type: 'pop', pan: 0 }, { t: wt('k7', 9) - .25, type: 'land', pan: .4 }, { t: wt('k7', 9) + .4, type: 'wobble', d: 1.6, pan: .4 });
EV.push({ t: TR[6].t0, type: 'whip', d: .45 });
EV.push({ t: wt('k8', 4) - .3, type: 'land', pan: -.3 }, { t: wt('k8', 11) - .25, type: 'pop', pan: .3 });
for (let i = 0; i < 12; i++) EV.push({ t: wt('k8', 11) + (i + 1) / 12 * 2.2, type: 'pencil', d: .12, pan: .3 });
for (let k = 0; k < 3; k++) EV.push({ t: wt('k8', 9) + k * .25, type: 'step', pan: 0 });
EV.push({ t: VEND('k8') + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
