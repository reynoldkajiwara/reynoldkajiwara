// Graduate school, research and academia (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: an archaeological dig in warm sand through one long day. Four finds come out of the strings-and-squares grid (how
// languages are learned, taught, used and tested); a seminar meets under a field tent; a trench's layers give up a thesis
// scroll and a bound dissertation; a stone arch of four doors opens to the MA's key; a deep shaft with a long ladder leads to
// the posts that need a PhD; at dusk a camp of flapping tents stands beside one stone hut that stays shut; and in the morning
// a student and a faculty member dig side by side. Writing is drawn only as lines and marks, never words.
// Scene changes, in this order: tent flaps (curtain), a vertical slide down into the trench, a scissor-cut iris from the
// scroll, barn doors, a torn wipe, a clock wipe from the rising sun. The title is shown in silence first; the end title's note
// sits on an opaque panel, and the poster board behind it is cleared before the title fades in.
import { clamp, lerp, seg, eio, eo, h1, states, onTwos } from './kit/util.js';
import { handheld, layer, makeCanvas, tornWipe } from './kit/camera.js';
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

const GAP = { r1: 1.2, r2: .15, r3: .15, r4: .15, r5: .15, r6: .15 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 'r6';
const DUR = +(VEND(LAST) + 2.2).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'dig', b: 'tent', kind: 'curtain', t0: VO.r2 - .5, d: .9 },
  { a: 'tent', b: 'trench', kind: 'down', t0: wt('r2', 6) - .45, d: .7 },
  { a: 'trench', b: 'arch', kind: 'scissor', t0: VO.r3 - .5, d: .75 },
  { a: 'arch', b: 'shaft', kind: 'barn', t0: VO.r4 - .5, d: .75 },
  { a: 'shaft', b: 'dusk', kind: 'torn', t0: VO.r5 - .5, d: .75 },
  { a: 'dusk', b: 'morning', kind: 'clock', t0: VO.r6 - .5, d: .8 },
];
const SCENE_AT = t => { let s = 'dig'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { sand: '#E9C98E', sandL: '#F2DCAE', sandD: '#C9A066', sky: '#F6D7A0', skyB: '#BFD9E6', l1: '#C8925A', l2: '#A8774A', l3: '#86603C', l4: '#64462C',
  canvas: '#F1E3C6', canvasD: '#D9C49A', terra: '#C8664A', terraD: '#9A4A34', teal: '#2C8B83', tealD: '#1E6660', plum: '#7E4E8C', blue: '#4E6FA8', blueD: '#34507F',
  sun: '#F2B53A', sunD: '#C98A1E', stone: '#C9BBA3', stoneD: '#A8987E', ink: '#2B2238', white: '#FFFBF1', cream: '#F6EEDD', dusk: '#4A3E6A', duskL: '#B07A8A', wood: '#A87148', woodD: '#6E4428', leaf: '#6E9A5A' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  r1: [[3, 3, 3, 3, 5], { 7: ACC.T, 8: ACC.P, 9: ACC.T, 11: ACC.P, 16: ACC.B }],
  r2: [[3, 3, 4, 3, 4], { 3: ACC.T, 5: ACC.P, 9: ACC.T, 14: ACC.B, 16: ACC.B }],
  r3: [[3, 3, 3, 4, 3, 4], { 1: ACC.P, 5: ACC.P, 7: ACC.T, 17: ACC.T, 18: ACC.T, 19: ACC.T }],
  r4: [[3, 3, 3, 3], { 1: ACC.P, 5: ACC.B, 9: ACC.T, 10: ACC.T }],
  r5: [[2, 4, 3, 3, 4, 3, 4], { 1: ACC.R, 6: ACC.R, 12: ACC.R, 15: ACC.R, 18: ACC.R, 21: ACC.P }],
  r6: [[2, 4, 4, 3, 2, 4], { 4: ACC.T, 5: ACC.T, 12: ACC.P, 14: ACC.P, 17: ACC.B }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F'];
const HAIR = ['#2A1A14', '#5A3A22', '#1C1310', '#3B3040', '#7A4A2A', '#B8B2BE', '#2A1A14'];
function extra(x, y, s, i, top, t = 0, look = 0, hat = null) {
  const bob = Math.sin(Math.floor(t * 12) / 12 * 2.4 + i) * 3;
  g().save(); g().translate(x, y + bob); g().scale(s, s);
  blob(0, -150, 94, 150, top, 90 + i, 1); cut(-30, -318, 60, 40, 14, SKIN[i % 7], 92 + i, .4, 0, 0);
  blob(0, -380, 62, 70, SKIN[i % 7], 93 + i, 1); blob(look * 6, -426, 66, 34, HAIR[i % 7], 94 + i, .5, 0);
  if (hat) { cut(-96, -440, 192, 22, 10, hat, 0, .4, 0, 0); blob(0, -462, 60, 36, hat, 0, .4, 0); }
  g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 10, -382, 6.5, 0, 6.3); g().arc(20 + look * 10, -382, 6.5, 0, 6.3); g().fill();
  g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 8, -358, 12, .3, Math.PI - .3); g().stroke();
  g().restore();
}
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
function card(x, y, s, col, k, draw, rot = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); cut(-90, -80, 180, 160, 12, col, k, .8); draw(); g().restore(); }
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function hatOn(a, s, col = '#D9B26A') { g().save(); g().translate(a.top[0], a.top[1] + 52 * s); g().scale(s, s); cut(-110, -10, 220, 22, 11, col, 0, .4, 0, 0); const p = new Path2D(); p.moveTo(-64, 0); p.quadraticCurveTo(-60, -70, 0, -72); p.quadraticCurveTo(60, -70, 64, 0); p.closePath(); P.cutPath(p, col, .4, .2); cut(-64, -16, 128, 12, 4, C.terraD, 0, 0, 0, 0); g().restore(); }
function key(x, y, s, dots, col = C.sun) { g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 16; g().beginPath(); g().arc(-50, 0, 34, 0, 6.3); g().stroke(); cut(-18, -9, 130, 18, 6, col, 0, .4, 0, 0); cut(80, 0, 14, 34, 4, col, 0, 0, 0, 0); cut(104, 0, 14, 24, 4, col, 0, 0, 0, 0); for (let i = 0; i < dots; i++) blob(-50 + (i - (dots - 1) / 2) * 18, 0, 6, 6, C.ink, 0, 0, 0); g().restore(); }
function strata(x0, x1, y0, rows = 4, k = 0) { const cols = [C.l1, C.l2, C.l3, C.l4]; for (let i = 0; i < rows; i++) { const p = new Path2D(); const ya = y0 + i * 120; p.moveTo(x0, ya); for (let x = x0; x <= x1; x += 80) p.lineTo(x, ya + Math.sin(x / 140 + i + k) * 14); p.lineTo(x1, ya + 400); p.lineTo(x0, ya + 400); p.closePath(); P.cutPath(p, cols[i % 4], .4, .25); } }
function brush(x, y, r) { g().save(); g().translate(x, y); g().rotate(r); cut(-6, -70, 12, 70, 4, C.wood, 0, .3, 0, 0); cut(-14, -100, 28, 34, 6, C.terra, 0, .3, 0, 0); g().restore(); }

// ───────── 0. the dig at golden hour: four finds come out of the grid; the professor hands the student a brush
const digCam = glide('dig', [-20, -130, .98], [20, -120, 1.05]);
const FINDS = [[-360, 7, (x, y) => { cut(x - 40, y - 30, 80, 60, 6, C.teal, 0, .3, 0, 0); g().fillStyle = 'rgba(255,251,241,.7)'; g().fillRect(x - 28, y - 16, 56, 6); g().fillRect(x - 28, y, 40, 6); }],
  [-120, 8, (x, y) => { cut(x - 46, y - 32, 92, 62, 6, '#3E5A4A', 0, .3, 0, 0); g().strokeStyle = '#EAF2E8'; g().lineWidth = 4; g().beginPath(); g().moveTo(x - 30, y - 12); g().lineTo(x + 10, y - 12); g().moveTo(x - 30, y + 6); g().lineTo(x + 24, y + 6); g().stroke(); }],
  [120, 9, (x, y) => { g().save(); g().translate(x, y); g().scale(.5, .5); blob(0, 0, 90, 56, C.white, 0, .3); marks('wave', -58, -12, 116, 2, C.plum); g().restore(); }],
  [360, 11, (x, y) => { cut(x - 40, y - 40, 80, 80, 8, C.white, 0, .3, 0, 0); for (let i = 0; i < 3; i++) { g().strokeStyle = C.ink; g().lineWidth = 3; g().strokeRect(x - 26, y - 30 + i * 22, 14, 14); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(x - 4, y - 26 + i * 22, 30, 6); } check(x - 19, y - 22, .3); }]];
function digScene(t) {
  const cam = digCam(t);
  P.ground(cam, C.sky, .5); layer(g(), cam, W, FY, .5);
  blob(380, -2050, 150, 150, '#FFE3A0', 1, .2, 0); for (let i = 0; i < 6; i++) { const x = -1600 + i * 600; const p = new Path2D(); p.moveTo(x - 500, -1200); p.lineTo(x - 120, -1520 - h1(i) * 200); p.lineTo(x + 140, -1480 - h1(i + 3) * 160); p.lineTo(x + 520, -1200); p.closePath(); P.cutPath(p, i % 2 ? '#D8A46E' : '#C98F5C', .4, .25); }
  layer(g(), cam, W, FY, 1);
  band(-4000, -1250, 8000, 4000, C.sand, .4);
  // the grid of squares with strings and pegs
  for (let i = 0; i < 4; i++) { const x = -420 + i * 240; cut(x - 100, -860, 200, 360, 8, C.sandD, 10 + i, .3, 0, 0); band(x - 92, -852, 184, 344, i % 2 ? '#BF935C' : '#C99D66', .3); }
  g().strokeStyle = 'rgba(255,251,241,.85)'; g().lineWidth = 3; for (let i = 0; i < 5; i++) { g().beginPath(); g().moveTo(-540 + i * 240, -880); g().lineTo(-540 + i * 240, -480); g().stroke(); } g().beginPath(); g().moveTo(-560, -870); g().lineTo(560, -870); g().moveTo(-560, -490); g().lineTo(560, -490); g().stroke();
  for (let i = 0; i < 5; i++) { cut(-546 + i * 240, -900, 12, 40, 3, C.woodD, 0, .3, 0, 0); cut(-546 + i * 240, -510, 12, 40, 3, C.woodD, 0, .3, 0, 0); }
  // the four finds rise out of their squares on "learned, taught, used, tested"
  FINDS.forEach(([x, w, draw], i) => { const s = SPR.card(t, wt('r1', w) - .2); if (s <= 0) return; const y = lerp(-640, -720, clamp(s)); g().save(); g().translate(x, y); g().scale(Math.min(1.1, s) * 2.1, Math.min(1.1, s) * 2.1); draw(0, 0); g().restore(); for (let k = 0; k < 5; k++) { const u = clamp((t - wt('r1', w) + .2) * 2), a = k / 5 * 6.28; if (u < 1) blob(x + Math.cos(a) * 60 * u, -650 + Math.sin(a) * 20 * u - 30 * u, 8, 8, C.sandL, 0, 0, 0); } });
  // the professor and the student; the brush is handed over on "next generation"
  const hand = SPR.body(t, wt('r1', 13) - .2);
  const a = person('mentor', { x: -300, y: 40, s: .92, turn: .35, gaze: t < wt('r1', 12) ? [.4, -.6] : [.8, -.1], expr: states(t, [[0, 'neutral'], [wt('r1', 7), 'curious'], [wt('r1', 13), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('r1', 4), 'point'], [wt('r1', 12), 'present']]), noShadow: true }, t); hatOn(a, .92 * 1.0);
  const b = person('student', { x: 300, y: 40, s: .9, turn: -.35, gaze: t < wt('r1', 12) ? [-.3, -.7] : [-.8, -.1], expr: states(t, [[0, 'curious'], [wt('r1', 14), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('r1', 14), 'present']]), armR: 'rest', noShadow: true }, t); hatOn(b, .9 * .94, '#E6C27A');
  brush(lerp(a.handR[0], b.handL[0], clamp(hand)), lerp(a.handR[1], b.handL[1], clamp(hand)), -.5);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, C.sandD, .35); cut(-640, 60, 220, 120, 14, '#7A8A9A', 20, 1); cut(-650, 40, 240, 30, 10, '#5E6E7E', 21, .6); blob(480, 150, 120, 60, C.stoneD, 22, 1, .2); for (let i = 0; i < 3; i++) cut(300 + i * 70, 90, 50, 80, 10, [C.terra, C.teal, C.sun][i], 23 + i, .7);
  return cam;
}

// ───────── 1. a seminar under the field tent, then the student teaching a section
const tentCam = glide('tent', [20, -115, 1.07], [-20, -118, 1.02]);
function tentScene(t) {
  const cam = tentCam(t);
  P.ground(cam, C.canvas, .5); layer(g(), cam, W, FY, 1);
  // the canvas ceiling in stripes, the poles, light through the open side
  for (let i = -10; i < 10; i++) band(i * 120, -3200, 60, 3200, i % 2 ? C.canvasD : C.canvas, .3);
  const roof = new Path2D(); roof.moveTo(-800, -900); roof.lineTo(0, -1250); roof.lineTo(800, -900); roof.lineTo(800, -1300); roof.lineTo(-800, -1300); roof.closePath(); P.cutPath(roof, C.terra, .7, .2);
  for (const x of [-500, 500]) cut(x - 14, -1080, 28, 1080, 8, C.woodD, 30 + x, .8);
  band(-4000, -40, 8000, 2400, '#CDB487', .4);
  const teach = t > wt('r2', 4) - .2;
  // the seminar table and its papers
  if (!teach) {
    extra(-380, -40, .78, 1, C.blue, t, .5); extra(-180, -60, .74, 4, C.plum, t, .2); extra(180, -60, .74, 6, C.leaf, t, -.2);
    person('mentor', { x: 380, y: 0, s: .88, turn: -.35, gaze: [-.6, -.2], talk: (Math.sin(t * 17) * .5 + .5) * .5, expr: 'curious', armL: 'rest', armR: states(t, [[0, 'rest'], [wt('r2', 3), 'open']]), noShadow: true }, t);
  } else {
    // a small section: the student teaches at a folding board
    extra(-380, -40, .78, 0, C.terra, t, .6); extra(-180, -60, .74, 2, C.teal, t, .6); extra(0, -60, .74, 5, C.sun, t, .6);
    cut(190, -760, 300, 220, 10, C.white, 40, .9); marks('block', 220, -720, 220, 3, 'rgba(43,34,56,.5)', 50); cut(330, -540, 14, 540, 4, C.woodD, 41, .5);
    person('student', { x: 330, y: 0, s: .9, turn: -.35, gaze: [-.7, -.2], talk: (Math.sin(t * 18) * .5 + .5) * .5, expr: states(t, [[0, 'curious'], [wt('r2', 5), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'point'], [wt('r2', 5) + .4, 'open']]), noShadow: true }, t);
  }
  cut(-540, -140, 760, 30, 10, C.woodD, 50, 1.1); cut(-520, -110, 720, 110, 6, C.wood, 51, .6); for (let i = 0; i < 4; i++) P.sheet(-440 + i * 180, -160, 110, 46, (i - 2) * .05, 1, 52 + i, 2, 1);
  // a seminar reading stack appears on "seminars"
  const st = SPR.card(t, wt('r2', 3) - .25); if (st > 0 && !teach) { g().save(); g().translate(0, -150); g().scale(st, st); P.books(0, 0, .8, 60, [C.teal, C.terra, C.plum, C.sun]); g().restore(); }
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-620, 260, 3, 360, 1.1, C.terra, C.terraD, 70); P.mug(520, 160, .9, C.teal, 75);
  return cam;
}

// ───────── 2. the trench: research layer by layer; a thesis scroll, then a bound dissertation
const SCROLL = { x: 100, y: -830 };
const trenchCam = glide('trench', [0, -110, 1.08], [0, -125, 1.02]);
function trenchScene(t) {
  const cam = trenchCam(t);
  P.ground(cam, C.l2, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 1800, '#F3D9A8', .3); strata(-4000, 4000, -1400, 4, 1);
  // the finds embedded in the wall: small marks in each layer
  for (let i = 0; i < 9; i++) { const x = -460 + (i % 3) * 330 + h1(i) * 60, y = -1180 + Math.floor(i / 3) * 140; cut(x - 26, y - 14, 52, 28, 8, i % 2 ? C.sandL : C.stone, 100 + i, .4); }
  band(-4000, -40, 8000, 2400, C.l4, .4);
  // the thesis scroll unrolls from the wall on "research", the dissertation rises on its word
  const un = eio(seg(t, wt('r2', 9) - .2, wt('r2', 14) + .2));
  if (un > 0) { cut(SCROLL.x - 30, SCROLL.y - 150, 60, 300, 30, C.sandD, 110, .6); cut(SCROLL.x, SCROLL.y - 130, 320 * un, 260, 6, C.white, 111, .5); g().save(); g().beginPath(); g().rect(SCROLL.x, SCROLL.y - 130, 320 * un, 260); g().clip(); marks('block', SCROLL.x + 30, SCROLL.y - 90, 260, 6, 'rgba(43,34,56,.45)', 34); g().restore(); cut(SCROLL.x + 320 * un - 20, SCROLL.y - 150, 40, 300, 20, C.sandD, 112, .6); }
  const ds = SPR.card(t, wt('r2', 16) - .3);
  if (ds > 0) { g().save(); g().translate(-300, lerp(-300, -760, clamp(ds))); g().rotate(-.05); cut(-110, -140, 220, 280, 12, C.blueD, 120, 1); cut(-96, -128, 190, 256, 8, C.blue, 121, .3); cut(-60, -60, 120, 16, 4, C.sun, 0, 0, 0, 0); cut(-40, -30, 80, 10, 3, C.sun, 0, 0, 0, 0); g().restore(); }
  // the student in the trench with a brush, the colleague holding a lamp
  const a = person('student', { x: -90, y: 0, s: .92, turn: .35, gaze: t < wt('r2', 15) ? [.7, -.3] : [-.8, -.6], expr: states(t, [[0, 'curious'], [wt('r2', 14), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'present'], [wt('r2', 15), 'raise']]), noShadow: true }, t); hatOn(a, .92 * .94, '#E6C27A');
  brush(a.handR[0], a.handR[1], .6 + Math.sin(t * 10) * .2 * (t < wt('r2', 14) ? 1 : 0));
  const b = person('colleague', { x: 400, y: 0, s: .9, turn: -.35, gaze: [-.5, -.4], expr: states(t, [[0, 'neutral'], [wt('r2', 16), 'pleased']]), armL: 'raise', armR: 'rest', noShadow: true }, t);
  blob(b.handL[0], b.handL[1] - 40, 30, 36, '#FFE3A0', 130, .4, 0); cut(b.handL[0] - 6, b.handL[1] - 10, 12, 20, 3, C.woodD, 0, 0, 0, 0);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 140, 8000, 2400, C.l3, .35); for (let i = 0; i < 4; i++) cut(-600 + i * 330, 120, 220, 80, 20, i % 2 ? C.stoneD : C.stone, 140 + i, 1); cut(460, -100, 40, 360, 8, C.woodD, 150, 1); cut(560, -100, 40, 360, 8, C.woodD, 151, 1); for (let k = 0; k < 4; k++) cut(460, -60 + k * 80, 140, 16, 4, C.wood, 152 + k, .6);
  return cam;
}

// ───────── 3. the stone arch: the MA key opens four doors (college teaching, administration, assessment, materials)
const archCam = glide('arch', [-25, -120, 1.06], [25, -115, 1.01]);
const DOORS = [[-390, 7, (x, y) => { cut(x - 26, y - 20, 52, 50, 6, C.wood, 0, .3, 0, 0); cut(x - 34, y - 28, 68, 12, 4, C.woodD, 0, .3, 0, 0); }],
  [-130, 17, (x, y) => { cut(x - 24, y - 32, 48, 64, 6, C.white, 0, .3, 0, 0); cut(x - 12, y - 38, 24, 12, 4, C.ink, 0, 0, 0, 0); g().fillStyle = 'rgba(43,34,56,.4)'; for (let i = 0; i < 3; i++) g().fillRect(x - 14, y - 16 + i * 14, 28, 5); }],
  [130, 18, (x, y) => { cut(x - 28, y - 28, 56, 56, 8, C.white, 0, .3, 0, 0); check(x, y, .7); }],
  [390, 20, (x, y) => { cut(x - 30, y - 24, 28, 50, 4, C.teal, 0, .3, 0, 0); cut(x + 2, y - 24, 28, 50, 4, C.tealD, 0, .3, 0, 0); }]];
function archScene(t) {
  const cam = archCam(t);
  P.ground(cam, C.skyB, .5); layer(g(), cam, W, FY, .6);
  band(-5000, -1300, 10000, 4000, C.sandL, .35); for (let i = 0; i < 5; i++) blob(-1300 + i * 650, -1300, 320, 120, '#E3C48E', 200 + i, .3, .2);
  layer(g(), cam, W, FY, 1);
  // the old wall with four doorways
  band(-4000, -1080, 8000, 1080, C.stone, .45); for (let r = 0; r < 8; r++) for (let i = -6; i < 6; i++) cut(i * 160 + (r % 2) * 80, -1080 + r * 135, 150, 128, 6, r % 2 ? '#CFC2AA' : '#C4B69C', 0, 0, 0, 0);
  band(-4000, -40, 8000, 2400, C.sand, .4);
  DOORS.forEach(([x, w, ic], i) => {
    const p = new Path2D(); p.moveTo(x - 100, -300); p.lineTo(x - 100, -640); p.arc(x, -640, 100, Math.PI, 0); p.lineTo(x + 100, -300); p.closePath(); g().fillStyle = '#3A2E26'; g().fill(p);
    const op = eio(seg(t, wt('r3', w) - .3, wt('r3', w) + .2)); g().save(); g().beginPath(); g().rect(x - 100, -760, 200, 460); g().clip();
    if (op > 0) { g().fillStyle = `rgba(255,227,160,${.8 * op})`; g().fillRect(x - 100, -760, 200, 460); blob(x, -560, 60 * op, 60 * op, C.white, 210 + i, .3, 0); if (op > .3) { g().save(); g().translate(x, -560); g().scale(op, op); ic(0, 0); g().restore(); } }
    g().save(); g().translate(x - 90, 0); g().scale(1 - op * .85, 1); cut(0, -740, 180, 440, 10, C.woodD, 220 + i, .5); cut(14, -720, 152, 400, 8, C.wood, 0, .2, 0, 0); g().restore(); g().restore();
    cut(x - 120, -310, 240, 30, 6, C.stoneD, 230 + i, .6);
  });
  // the student holds up the MA key (two dots); the professor gestures to the doors
  const k = SPR.card(t, VO.r3 - .1);
  const a = person('student', { x: -120, y: 60, s: .9, turn: .2, gaze: [.3, -.7], expr: states(t, [[0, 'curious'], [wt('r3', 7), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [VO.r3, 'raise']]), noShadow: true }, t);
  if (k > 0) key(a.handR[0] + 110, a.handR[1] - 70, .8 * Math.min(1.1, k), 2);
  person('mentor', { x: 300, y: 60, s: .9, turn: -.25, gaze: [-.5, -.6], expr: states(t, [[0, 'neutral'], [wt('r3', 17), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('r3', 14), 'present']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 170, 8000, 2400, C.sandD, .35); blob(-520, 230, 160, 70, C.stoneD, 240, 1, .2); blob(540, 240, 140, 60, C.stone, 241, 1, .2); P.plant(-300, 200, .8, 242, C.terra, C.leaf, '#4E7A44');
  return cam;
}

// ───────── 4. the deep shaft: the PhD key, a long ladder down to two lit chambers (a faculty post, a research scientist's bench)
const shaftCam = glide('shaft', [0, -150, 1.04], [10, -100, 1.08]);
function shaftScene(t) {
  const cam = shaftCam(t);
  P.ground(cam, C.l4, .5); layer(g(), cam, W, FY, 1);
  strata(-4000, 4000, -1500, 4, 3);
  // the shaft and the ladder
  cut(-150, -1500, 300, 1500, 10, '#3A2A1E', 300, .6); for (const x of [-90, 70]) cut(x, -1500, 20, 1500, 6, C.wood, 301 + x, .6); for (let k = 0; k < 16; k++) cut(-90, -1460 + k * 92, 180, 14, 4, C.wood, 0, .3, 0, 0);
  // two chambers lit on their words
  const c1 = SPR.card(t, wt('r4', 6) - .3), c2 = SPR.card(t, wt('r4', 11) - .3);
  for (const [x, s, k, draw] of [[-370, c1, 310, () => { cut(-40, -40, 80, 70, 6, C.wood, 0, .3, 0, 0); cut(-50, -50, 100, 14, 4, C.woodD, 0, .3, 0, 0); cut(-60, -110, 40, 60, 4, C.teal, 0, .3, 0, 0); cut(-14, -110, 40, 60, 4, C.terra, 0, .3, 0, 0); }],
    [370, c2, 320, () => { cut(-8, -100, 16, 90, 4, C.ink, 0, .3, 0, 0); blob(0, -110, 22, 16, C.ink, 0, .2, 0); cut(-50, -14, 100, 18, 6, C.ink, 0, .3, 0, 0); const f = new Path2D(); f.moveTo(30, -60); f.lineTo(20, -10); f.lineTo(60, -10); f.lineTo(50, -60); f.closePath(); P.cutPath(f, C.skyB, .2, 0); }]]) {
    const p = new Path2D(); p.ellipse(x, -560, 190, 160, 0, 0, 6.3); g().fillStyle = '#2A1E16'; g().fill(p);
    if (s > 0) { g().save(); g().globalAlpha = Math.min(1, s); g().fillStyle = 'rgba(255,220,150,.75)'; g().fill(p); g().restore(); g().save(); g().translate(x, -520); g().scale(Math.min(1.1, s) * 1.4, Math.min(1.1, s) * 1.4); draw(); g().restore(); }
  }
  // the PhD key (three dots) glows at the top of the ladder
  const kk = SPR.card(t, VO.r4 - .1); if (kk > 0) { g().save(); g().globalAlpha = .35; blob(260, -1000, 120 * kk, 80 * kk, '#FFE3A0', 330, 0, 0); g().restore(); key(260, -1000, .9 * Math.min(1.1, kk), 3); }
  // she climbs down the ladder
  const dn = eio(seg(t, wt('r4', 4) - .2, VEND('r4') + .2));
  const a = person('student', { x: -10, y: lerp(-620, 0, dn), s: .82, turn: 0, gaze: [0, -.8], expr: states(t, [[0, 'curious'], [wt('r4', 11), 'pleased']]), armL: 'raise', armR: Math.sin(t * 6) > 0 ? 'raise' : 'hold', noShadow: true }, t); hatOn(a, .82 * .94, '#E6C27A');
  cut(-110, -400, 220, 30, 10, C.woodD, 340, .8);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, C.l3, .35); for (let i = 0; i < 4; i++) blob(-560 + i * 380, 190, 150, 50, C.l2, 350 + i, 1, .2);
  return cam;
}

// ───────── 5. the catch at dusk: many flapping tents, one stone hut that stays locked; five layers of years
const duskCam = glide('dusk', [25, -118, 1.07], [-25, -112, 1.01], .8);
function duskScene(t) {
  const cam = duskCam(t);
  P.ground(cam, C.dusk, .5); layer(g(), cam, W, FY, .5);
  band(-5000, -5000, 10000, 3700, '#6A5A8A', .3); blob(-420, -1450, 130, 130, '#F2A27A', 400, .2, 0); band(-5000, -1350, 10000, 4000, '#B88A6A', .3);
  layer(g(), cam, W, FY, 1);
  band(-4000, -700, 8000, 3000, '#C49A6E', .35);
  // the five layers of years in a cut bank on the left, each lighting in turn on "five or more years"
  const yr = seg(t, wt('r5', 12) - .3, wt('r5', 16) + .3);
  for (let i = 0; i < 5; i++) { cut(-560, -1080 + i * 90, 300, 84, 6, [C.l1, C.l2, C.l3, C.l4, '#4E3622'][i], 410 + i, .5); if (yr * 5 > i) blob(-300, -1040 + i * 90, 16, 16, C.sun, 0, .2, 0); }
  // many light tents flapping (contingent), one stone hut (permanent) with a padlock
  const cs = SPR.card(t, wt('r5', 6) - .3);
  for (let i = 0; i < 6; i++) { const x = -150 + (i % 3) * 180, y = -760 + Math.floor(i / 3) * 170, fl = Math.sin(t * 6 + i) * .08; if (cs <= 0) break; g().save(); g().translate(x, y); g().scale(Math.min(1.1, cs) * 1.05, Math.min(1.1, cs) * 1.05); g().rotate(fl); const p = new Path2D(); p.moveTo(-90, 0); p.lineTo(0, -120); p.lineTo(90, 0); p.closePath(); P.cutPath(p, [C.terra, C.teal, C.sun, C.plum, C.blue, C.terra][i], .5, .2); cut(-14, -60, 28, 60, 8, '#2A2030', 0, 0, 0, 0); g().restore(); }
  cut(330, -1000, 200, 220, 10, C.stone, 420, 1); const rf = new Path2D(); rf.moveTo(310, -1000); rf.lineTo(430, -1080); rf.lineTo(550, -1000); rf.closePath(); P.cutPath(rf, C.stoneD, .5, .2); cut(400, -900, 60, 120, 6, C.woodD, 421, .3);
  const lk = SPR.card(t, wt('r5', 19) - .25); if (lk > 0) { g().save(); g().translate(430, -840); g().scale(lk * .55, lk * .55); g().strokeStyle = '#8A8FA0'; g().lineWidth = 12; g().beginPath(); g().arc(0, -30, 30, Math.PI, 0); g().stroke(); cut(-46, -30, 92, 80, 14, C.sun, 422, .6); blob(0, 0, 10, 12, C.ink, 0, 0, 0); g().restore(); }
  person('student', { x: -280, y: 40, s: .9, turn: .3, gaze: t < wt('r5', 12) ? [.6, -.6] : [-.6, -.7], expr: states(t, [[0, 'neutral'], [wt('r5', 6), 'unsure'], [wt('r5', 20), 'neutral']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('r5', 18), 'think']]), noShadow: true }, t);
  person('colleague', { x: 320, y: 40, s: .9, turn: -.3, gaze: [-.6, -.6], expr: states(t, [[0, 'neutral'], [wt('r5', 18), 'unsure']]), armL: 'rest', armR: 'rest', noShadow: true }, t);
  // wind: sand streaks
  for (let i = 0; i < 16; i++) { const x = ((h1(i) * 1600 + t * 500) % 1600) - 800, y = -900 + h1(i + 5) * 900; cut(x, y, 90, 5, 2, 'rgba(255,240,210,.5)', 0, 0, 0, 0); }
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#A8805A', .35); for (let i = 0; i < 6; i++) { const x = -620 + i * 250, sw = Math.sin(t * 3 + i) * 20; const gr = new Path2D(); gr.moveTo(x - 30, 210); gr.quadraticCurveTo(x + sw, 80, x + 10 + sw, 30); gr.quadraticCurveTo(x + 6, 100, x + 26, 210); gr.closePath(); P.cutPath(gr, '#7A6A3E', .4, 0); }
  return cam;
}

// ───────── 6. first steps in the morning: dig with a faculty member; methods and statistics on a board; a funded offer chosen
const SUN = { x: 400, y: -1520 };
const morningCam = glide('morning', [-20, -115, 1.07], [20, -130, .99]);
function morningScene(t) {
  const cam = morningCam(t);
  P.ground(cam, '#F9E3B8', .5); layer(g(), cam, W, FY, .6);
  layer(g(), cam, W, FY, 1);
  blob(SUN.x, SUN.y, 90, 90, '#FFE3A0', 500, .2, 0);
  band(-4000, -700, 8000, 3000, C.sand, .4);
  for (let i = 0; i < 3; i++) { const x = -420 + i * 300; cut(x - 120, -560, 240, 220, 8, C.sandD, 510 + i, .3, 0, 0); band(x - 112, -552, 224, 204, i % 2 ? '#BF935C' : '#C99D66', .3); }
  // the board: a methods diagram and a bar chart; cleared before the end title
  const endFade = 1 - eo(seg(t, VEND(LAST) - .1, VEND(LAST) + .3));
  g().save(); g().globalAlpha = endFade;
  const bd = SPR.card(t, wt('r6', 10) - .3);
  if (bd > 0) { g().save(); g().translate(-260, -1000); g().scale(Math.min(1.08, bd), Math.min(1.08, bd)); cut(-200, -130, 400, 260, 12, C.white, 520, .9); for (let i = 0; i < 3; i++) { cut(-170 + i * 60, -90 + i * 50, 50, 34, 6, [C.teal, C.terra, C.plum][i], 0, .2, 0, 0); } g().strokeStyle = C.ink; g().lineWidth = 4; g().beginPath(); g().moveTo(-120, -73); g().lineTo(-110, -40); g().moveTo(-60, -23); g().lineTo(-50, 10); g().stroke();
    const ch = seg(t, wt('r6', 14) - .3, wt('r6', 14) + .5); cut(20, 100, 160, 4, 2, C.ink, 0, 0, 0, 0); for (let i = 0; i < 4; i++) { const h = [50, 90, 70, 120][i] * ch; cut(34 + i * 36, 100 - h, 26, h, 3, [C.teal, C.sun, C.terra, C.blue][i], 0, .2, 0, 0); } g().restore(); }
  // two offer envelopes; the funded one (with a coin) is ticked
  const of = SPR.card(t, wt('r6', 16) - .3);
  if (of > 0) for (const [x, funded] of [[180, 0], [400, 1]]) { g().save(); g().translate(x, -900); g().scale(of * .9, of * .9); g().rotate(funded ? .05 : -.05); cut(-90, -56, 180, 112, 8, C.white, 530 + funded, .7); const fl = new Path2D(); fl.moveTo(-90, -56); fl.lineTo(0, 10); fl.lineTo(90, -56); g().strokeStyle = 'rgba(43,34,56,.4)'; g().lineWidth = 4; g().stroke(fl); if (funded) { blob(40, 30, 26, 26, C.sun, 532, .4, 0); blob(40, 30, 14, 14, C.sunD, 0, 0, 0); } g().restore(); }
  check(470, -980, SPR.card(t, wt('r6', 17) + .1) * .8);
  g().restore();
  // the student and the professor dig side by side in one square
  const a = person('mentor', { x: -350, y: 20, s: .88, turn: .35, sit: .5, gaze: [.6, .4], expr: states(t, [[0, 'pleased']]), armL: 'rest', armR: states(t, [[0, 'type'], [wt('r6', 10), 'raise'], [wt('r6', 13), 'type']]), noShadow: true }, t); hatOn(a, .88);
  const b = person('student', { x: -80, y: 20, s: .88, turn: -.2, sit: .5, gaze: t < wt('r6', 10) ? [-.6, .4] : t < wt('r6', 15) ? [-.6, -.8] : [.8, -.7], expr: states(t, [[0, 'curious'], [wt('r6', 5), 'pleased'], [wt('r6', 14), 'curious'], [wt('r6', 17), 'pleased']]), armL: states(t, [[0, 'type'], [wt('r6', 16), 'rest'], [VEND(LAST) + .4, 'wave']]), armR: states(t, [[0, 'rest'], [wt('r6', 16), 'point'], [VEND(LAST), 'rest']]), noShadow: true }, t); hatOn(b, .88 * .94, '#E6C27A');
  brush(b.handL[0], b.handL[1], -.4 + Math.sin(t * 9) * .15);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, C.sandD, .35); for (let i = 0; i < 3; i++) cut(320 + i * 80, 80, 60, 90, 10, [C.terra, C.teal, C.sun][i], 540 + i, .7); cut(-640, 60, 220, 120, 14, '#7A8A9A', 545, 1); blob(560, 210, 120, 50, C.stoneD, 546, 1, .2);
  return cam;
}

// ───────── the silent opening title
function openTitle(t) {
  const out = eo(seg(t, VO.r1 - .5, VO.r1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['Graduate school,', 410, C.white, C.terraD, -.02, 78], ['research', 530, C.ink, C.sun, .02, 78], ['and academia', 650, C.white, C.tealD, -.01, 70]].forEach(([txt, y, ink, bg, rot, sz], i) => {
    const s = SPR.card(t, .12 + i * .14); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540, y + dy); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { dig: digScene, tent: tentScene, trench: trenchScene, arch: archScene, shaft: shaftScene, dusk: duskScene, morning: morningScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'curtain') P.curtain(M, A, B, u, C.terra, C.terraD);
    else if (tr.kind === 'down') P.slide(M, A, B, u, 1, true);
    else if (tr.kind === 'scissor') { const c = trenchCam(tr.t0); P.scissorIris(M, A, B, u, (SCROLL.x + 160 - c.x) * c.z + W / 2, (SCROLL.y - c.y) * c.z + FY, 30); }
    else if (tr.kind === 'barn') P.barnDoor(M, A, B, u);
    else if (tr.kind === 'torn') tornWipe(M, A, B, u, 6, '#FBF5E6');
    else if (tr.kind === 'clock') { const c = morningCam(tr.t0 + tr.d); P.clockWipe(M, A, B, u, (SUN.x - c.x) * c.z + W / 2, (SUN.y - c.y) * c.z + FY); }
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .2); P.grain(M, .2);
  if (!POSTER && t < VO.r1) openTitle(t);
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
  M.fillStyle = POSTER ? C.cream : 'rgba(246,238,221,.97)'; M.fillRect(0, y0 - 40, W, 760); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 720, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.terraD; M.fillText('PATHWAYS · STUDY', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Graduate school,', y0 + 130, C.white, C.terraD, -.03, 70], ['research and academia', y0 + 245, C.ink, C.sun, .02, 62]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 32px Fraunces'; M.fillStyle = C.ink;
  ['In Hawaiʻi: the Department of Second Language', 'Studies at UH Mānoa offers the BA, MA and PhD,', 'and a pathway that combines the BA and MA.', 'Ask current students about funding, and', 'present your project at a student conference.'].forEach((s, i) => M.fillText(s, 540, y0 + 380 + i * 46));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .14, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: VO.r1 - .5, type: 'title' }, { t: .2, type: 'dive', d: 2.0 });
for (const w of [7, 8, 9, 11]) EV.push({ t: wt('r1', w) - .2, type: 'pop', pan: -.4 + (w - 7) * .2 }, { t: wt('r1', w) - .15, type: 'chalk', d: .3, pan: -.4 + (w - 7) * .2 });
EV.push({ t: wt('r1', 13) - .2, type: 'toss', pan: 0 });
EV.push({ t: TR[0].t0, type: 'wipe', d: .9, pan: 0 });
EV.push({ t: wt('r2', 3) - .25, type: 'land', pan: 0 });
EV.push({ t: TR[1].t0, type: 'whip', d: .7 });
EV.push({ t: wt('r2', 9) - .2, type: 'tear', d: 1.2, pan: .3 }, { t: wt('r2', 16) - .3, type: 'lift', pan: -.3 }, { t: wt('r2', 9), type: 'chalk', d: 1.6, pan: 0 });
EV.push({ t: TR[2].t0, type: 'snip', pan: 0 });
EV.push({ t: VO.r3 - .1, type: 'ding', pan: -.2 }); for (const w of [7, 17, 18, 20]) EV.push({ t: wt('r3', w) - .3, type: 'servo', d: .4, pitch: .9, pan: -.4 + w * .04 });
EV.push({ t: TR[3].t0, type: 'wipe', d: .75, pan: 0 });
EV.push({ t: VO.r4 - .1, type: 'ding', pan: 0 }, { t: wt('r4', 6) - .3, type: 'pop', pan: -.4 }, { t: wt('r4', 11) - .3, type: 'pop', pan: .4 }); for (let i = 0; i < 6; i++) EV.push({ t: wt('r4', 4) + i * .5, type: 'step', pan: 0 });
EV.push({ t: TR[4].t0, type: 'tear', d: .75, pan: 0 });
EV.push({ t: wt('r5', 6) - .3, type: 'flap', pan: 0 }, { t: wt('r5', 6) - .1, type: 'flap', pan: .2 }); for (let i = 0; i < 5; i++) EV.push({ t: wt('r5', 12) - .3 + i * (wt('r5', 16) + .6 - wt('r5', 12)) / 5, type: 'tick', pan: -.4 }); EV.push({ t: wt('r5', 19) - .25, type: 'lock', pan: .4 }, { t: TR[4].t0 + .8, type: 'hum', d: 4 });
EV.push({ t: TR[5].t0, type: 'wipe', d: .8, pan: .3 });
EV.push({ t: wt('r6', 10) - .3, type: 'pop', pan: -.3 }, { t: wt('r6', 14) - .3, type: 'arc', d: .8, pan: -.3 }, { t: wt('r6', 16) - .3, type: 'paper', pan: .4 }, { t: wt('r6', 17) + .1, type: 'tick', pan: .4 });
EV.push({ t: VEND(LAST) + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
