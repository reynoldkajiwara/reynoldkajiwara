// Academic advising and student affairs (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// Its world is a giant board game, because advising is about keeping students on a path to graduation: a winding track of
// squares up a hill to a cap on a flag, with pop-up campus buildings; an advisor's square with a queue of pawns and an audit
// scroll; a tutoring and learning center laid out on a checkerboard; a posting board read with a magnifier; a fork in the track
// where a separate gated branch leads to a school; a desk where the caseload stacks up beside a raised square; and a sunny
// courtyard where a long audit is laid out as a track to walk along. Cards and boards carry icons and lines, never words; no
// real university, college or game is shown.
// Scene changes (new to the series in this order): flipping tiles, a sign swinging on its hinge, a dealt sheet, an opening in
// the shape of a game pawn, the frame crumpled into a ball, the frame flipping like a card. The title is shown in silence
// first; the end title's note sits on an opaque panel, and the busy props behind it fade as it comes in.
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

// ───────── timing (the gap before v1 holds the silent title)
const GAP = { v1: 1.25, v2: .2, v3: .2, v4: .2, v5: .2, v6: .2, v7: .2 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 'v7';
const DUR = +(VEND(LAST) + 2.2).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'track', b: 'desk', kind: 'tiles', t0: VO.v2 - .5, d: .8 },
  { a: 'desk', b: 'center', kind: 'hinge', t0: VO.v3 - .5, d: .75 },
  { a: 'center', b: 'post', kind: 'deal', t0: VO.v4 - .45, d: .6 },
  { a: 'post', b: 'fork', kind: 'pawn', t0: VO.v5 - .5, d: .75 },
  { a: 'fork', b: 'load', kind: 'crumple', t0: VO.v6 - .55, d: .85 },
  { a: 'load', b: 'yard', kind: 'flip', t0: VO.v7 - .45, d: .65 },
];
const SCENE_AT = t => { let s = 'track'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;
const END = t => POSTER ? 1 : eo(seg(t, VEND(LAST) + .05, VEND(LAST) + .5));   // busy props fade as the end title comes in

// palette: a board game. felt green, cream squares, the four pawn colours, a box-lid blue, wood
const C = { cream: '#F6EEDD', felt: '#7FB77E', feltD: '#5E9A62', sq: '#F4EAD2', red: '#E0533D', redD: '#B23D2B', blue: '#3C6FB4', blueD: '#2A5089', yel: '#F2C14E', yelD: '#C8962A', pur: '#8E6AA8', purD: '#6A4C82',
  lid: '#D8E6F2', lidD: '#B6CCE0', ink: '#2B2238', white: '#FFFBF1', wood: '#A0703F', woodD: '#7A5230', sky: '#CFE8F0', leaf: '#5E9C6A', leafD: '#3E7A54' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#6A4C9E' };
const CAP = {
  v1: [[2, 3, 2, 5, 3, 4], { 1: ACC.P, 6: ACC.T, 9: ACC.R, 11: ACC.R, 16: ACC.T }],
  v2: [[3, 4, 3, 3, 3, 4], { 3: ACC.T, 6: ACC.T, 8: ACC.P, 9: ACC.P, 12: ACC.T, 14: ACC.R, 19: ACC.R }],
  v3: [[4, 3, 3, 3, 3, 3], { 0: ACC.T, 1: ACC.T, 2: ACC.T, 6: ACC.P, 9: ACC.P, 11: ACC.P, 15: ACC.T, 17: ACC.T }],
  v4: [[4, 3, 2, 3], { 1: ACC.R, 3: ACC.T, 7: ACC.P, 8: ACC.P, 11: ACC.T }],
  v5: [[3, 3, 5], { 1: ACC.T, 3: ACC.P, 4: ACC.P, 5: ACC.P, 7: ACC.R, 8: ACC.R }],
  v6: [[2, 3, 4, 3], { 1: ACC.R, 2: ACC.R, 4: ACC.R, 6: ACC.P, 10: ACC.P, 11: ACC.P }],
  v7: [[2, 4, 4, 4, 4], { 1: ACC.T, 4: ACC.P, 5: ACC.P, 9: ACC.T, 16: ACC.R, 17: ACC.R }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F'];
// a game pawn (a waiting student in the queue), with a face
function pawn(x, y, s, col, k = 0, t = 0, look = 0) { const bob = Math.sin(Math.floor(t * 12) / 12 * 2.6 + k) * 3; g().save(); g().translate(x, y + bob); g().scale(s, s);
  const b = new Path2D(); b.moveTo(-100, 0); b.quadraticCurveTo(-90, -60, -40, -120); b.quadraticCurveTo(-60, -200, 0, -210); b.quadraticCurveTo(60, -200, 40, -120); b.quadraticCurveTo(90, -60, 100, 0); b.closePath(); P.cutPath(b, col, .9, .3);
  blob(0, -270, 66, 66, SKIN[k % 7], 300 + k, .9); g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 10, -272, 6.5, 0, 6.3); g().arc(20 + look * 10, -272, 6.5, 0, 6.3); g().fill();
  g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 8, -250, 12, .3, Math.PI - .3); g().stroke(); g().restore(); }
function pawnPath() { const p = new Path2D(); p.moveTo(-100, 140); p.quadraticCurveTo(-90, 80, -40, 20); p.quadraticCurveTo(-60, -60, 0, -70); p.quadraticCurveTo(60, -60, 40, 20); p.quadraticCurveTo(90, 80, 100, 140); p.closePath(); p.ellipse(0, -130, 66, 66, 0, 0, 6.3); return p; }
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function cardIcon(kind, x, y, s, col, k = 0, rot = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); cut(-60, -84, 120, 168, 10, C.white, k, .8); cut(-48, -72, 96, 70, 6, col, 0, .2, 0, 0);
  g().fillStyle = C.white; g().strokeStyle = C.white; g().lineWidth = 6; g().lineCap = 'round';
  if (kind === 0) { cut(-26, -58, 52, 40, 4, C.white, 0, 0, 0, 0); g().fillStyle = col; g().fillRect(-2, -58, 4, 40); }
  else if (kind === 1) { g().beginPath(); g().moveTo(-10, -62); g().lineTo(-10, -40); g().lineTo(-24, -14); g().lineTo(24, -14); g().lineTo(10, -40); g().lineTo(10, -62); g().stroke(); }
  else { g().beginPath(); g().arc(-10, -22, 10, 0, 6.3); g().fill(); g().fillRect(-2, -64, 5, 42); g().fillRect(0, -64, 22, 6); }
  g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-44, 18, 88, 9); g().fillRect(-44, 42, 60, 9); g().restore(); }
// a pop-up building that rises from flat on its cue (an icon on its front: book, heart, pencil)
function popup(x, y, s, u, col, kind, k) { if (u <= 0) return; g().save(); g().translate(x, y); g().scale(s, s * clamp(u, 0, 1.2)); cut(-90, -180, 180, 180, 8, col, k, 1); const r = new Path2D(); r.moveTo(-110, -170); r.lineTo(0, -250); r.lineTo(110, -170); r.closePath(); P.cutPath(r, C.redD, .6, .2);
  blob(0, -100, 40, 40, C.white, 0, .2, 0); g().fillStyle = col; g().strokeStyle = col; g().lineWidth = 6;
  if (kind === 0) { cut(-22, -116, 44, 32, 3, col, 0, 0, 0, 0); g().fillStyle = C.white; g().fillRect(-1, -116, 2, 32); }
  else if (kind === 1) { g().beginPath(); g().moveTo(0, -84); g().bezierCurveTo(-36, -106, -18, -132, 0, -116); g().bezierCurveTo(18, -132, 36, -106, 0, -84); g().fill(); }
  else { g().save(); g().translate(0, -100); g().rotate(-.7); g().fillRect(-24, -6, 40, 12); g().beginPath(); g().moveTo(16, -6); g().lineTo(30, 0); g().lineTo(16, 6); g().fill(); g().restore(); }
  cut(-26, -60, 52, 60, 20, C.woodD, 0, .3, 0, 0); g().restore(); }
// a row of board squares along a path (pts: [[x, y], ...]), each a cream tile with a coloured stripe
function squares(pts, w = 120, cols = [C.red, C.blue, C.yel, C.pur], k0 = 0, lit = -1) { pts.forEach(([x, y], i) => { cut(x - w / 2, y - w * .32, w, w * .5, 10, i <= lit ? '#FFF6C8' : C.sq, k0 + i, .5, 0, .2); cut(x - w / 2, y - w * .32, w, 12, 6, cols[i % cols.length], 0, 0, 0, 0); }); }
function felt(cam, col = C.felt) { P.ground(cam, C.lid, .6); }

// ───────── 0. the board: a track up a hill to the cap; course cards; pop-up campus resources
const CAPF = { x: 300, y: -1080 };
function trackCam(t) { const u = seg(t, 0, TR[0].t0 + .3); return handheld({ x: lerp(-20, 30, u), y: lerp(-120, -150, u), z: lerp(.97, 1.07, eio(u)), r: 0 }, t, .6); }
function trackScene(t) {
  const cam = trackCam(t);
  felt(cam); layer(g(), cam, W, FY, .8);
  // the box lid behind: pale blue with a dotted border, and the hill of felt
  band(-4000, -4000, 8000, 4000, C.lid, .35); g().strokeStyle = C.lidD; g().lineWidth = 10; g().setLineDash([4, 26]); g().lineCap = 'round'; g().strokeRect(-640, -2600, 1280, 2400); g().setLineDash([]);
  const hill = new Path2D(); hill.moveTo(-2000, 0); hill.quadraticCurveTo(-300, -1500, 400, -1150); hill.quadraticCurveTo(1100, -800, 2000, -600); hill.lineTo(2000, 400); hill.lineTo(-2000, 400); hill.closePath(); P.cutPath(hill, C.felt, .8, .3);
  layer(g(), cam, W, FY, 1);
  // the track winding up to the cap on a flag
  const pts = []; for (let i = 0; i < 12; i++) { const u = i / 11; pts.push([lerp(-380, 300, u) + Math.sin(u * 7) * 160, lerp(-40, -960, Math.pow(u, .9))]); }
  const step = Math.floor(seg(t, wt('v1', 7) - .2, wt('v1', 11) + .3) * 5.99);
  squares(pts, 120, [C.red, C.blue, C.yel, C.pur], 10, step);
  cut(CAPF.x - 6, -1260, 12, 220, 4, C.woodD, 30, .6); const fl = new Path2D(); fl.moveTo(CAPF.x + 6, -1260); fl.lineTo(CAPF.x + 120, -1230); fl.lineTo(CAPF.x + 6, -1200); fl.closePath(); P.cutPath(fl, C.red, .5, 0);
  { const p = new Path2D(); p.moveTo(CAPF.x - 70, -1040); p.lineTo(CAPF.x, -1076); p.lineTo(CAPF.x + 70, -1040); p.lineTo(CAPF.x, -1004); p.closePath(); P.cutPath(p, C.ink, .6, 0); cut(CAPF.x - 38, -1036, 76, 36, 8, C.ink, 31, .4); g().strokeStyle = C.yel; g().lineWidth = 6; g().beginPath(); g().moveTo(CAPF.x + 56, -1040); g().lineTo(CAPF.x + 56, -996); g().stroke(); }
  // the campus resources pop up along the track on "campus resources"
  [[-420, -520, 0, C.blue], [420, -640, 1, C.pur], [-120, -880, 2, C.yel]].forEach(([x, y, kind, col], i) => popup(x, y, .62, SPR.body(t, wt('v1', 15) - .2 + i * .15), col, kind, 40 + i * 3));
  // course cards fanned in the advisor's hand; one is chosen
  const cc = SPR.card(t, wt('v1', 5) - .25);
  for (let i = 0; i < 3; i++) { const ch = i === 1 && t > wt('v1', 6) ? SPR.card(t, wt('v1', 6)) : 0; cardIcon(i, -250 + (i - 1) * 110 + ch * 60, -820 - Math.abs(i - 1) * -20 - ch * 70, cc * .75, [C.red, C.blue, C.yel][i], 50 + i, (i - 1) * .2 * (1 - ch)); }
  person('mentor', { x: -330, y: 0, s: .92, turn: .35, gaze: [.6, -.5], expr: states(t, [[0, 'curious'], [wt('v1', 6), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('v1', 5) - .2, 'present'], [wt('v1', 8), 'rest'], [wt('v1', 14), 'open']]), noShadow: true }, t);
  // the student hops square by square on "stay on track to graduate"
  // (she moves forward a square on each hop, in front of the track, so she never crosses the advisor)
  const hopU = ((t - wt('v1', 7) + .2) * 3) % 1, hopping = t > wt('v1', 7) - .2 && t < wt('v1', 11) + .3, k = clamp((step + 1) / 6);
  const sx = lerp(80, 300, k), sy = -lerp(0, 50, k);
  person('student', { x: sx, y: sy, s: .9, turn: -.2, gaze: t < wt('v1', 11) ? [-.3, -.8] : [.3, -.9], hop: hopping ? .45 * Math.sin(hopU * Math.PI) : 0, expr: states(t, [[0, 'curious'], [wt('v1', 6), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('v1', 11), 'raise'], [wt('v1', 14), 'rest']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 120, 8000, 2400, C.feltD, .4);
  // dice and spare pawns in the near layer
  for (const [x, r, col] of [[-560, .2, C.white], [-400, -.3, C.white]]) { g().save(); g().translate(x, 200); g().rotate(r); cut(-60, -60, 120, 120, 22, col, 60, 1.1); g().fillStyle = C.ink; for (const [a, b] of [[-26, -26], [0, 0], [26, 26]]) { g().beginPath(); g().arc(a, b, 10, 0, 6.3); g().fill(); } g().restore(); }
  pawn(420, 330, .7, C.blue, 2, t, -.4); pawn(560, 340, .62, C.yel, 4, t, -.5);
  return cam;
}

// ───────── 1. the advisor's square: a queue of pawns, one at a time; an audit scroll ticks; a rule card; a pawn in trouble
function deskCam(t) { const u = seg(t, TR[0].t0, TR[1].t0 + .3); return handheld({ x: lerp(30, -20, u), y: lerp(-110, -120, u), z: lerp(1.08, 1.02, eio(u)), r: 0 }, t, .6); }
function deskScene(t) {
  const cam = deskCam(t);
  felt(cam); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#E8EEF4', .4); for (let r = 0; r < 12; r++) for (let i = -8; i < 8; i++) if ((r + i) % 2) cut(i * 130, -1700 + r * 130, 130, 130, 0, '#DDE6EE', 0, 0, 0, 0);
  band(-4000, -40, 8000, 2400, C.felt, .45); squares([[-460, 40], [-330, 40], [-200, 40], [-70, 40], [60, 40], [190, 40], [320, 40], [450, 40]], 126, [C.red, C.blue, C.yel, C.pur], 100);
  // the audit scroll unrolls on the wall: rows with ticks and a few empty boxes
  const au = eio(seg(t, wt('v2', 8) - .3, wt('v2', 9) + .5));
  cut(-150, -1080, 300, 40, 18, C.wood, 110, .8);
  if (au > 0) { cut(-130, -1050, 260, 520 * au, 6, C.white, 111, .6); g().save(); g().beginPath(); g().rect(-130, -1050, 260, 520 * au); g().clip();
    for (let i = 0; i < 7; i++) { const y = -1010 + i * 70; g().strokeStyle = 'rgba(43,34,56,.5)'; g().lineWidth = 4; g().strokeRect(-104, y - 14, 28, 28); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-60, y - 6, 150 - (i % 3) * 30, 9); if (i !== 2 && i !== 5) check(-90, y + 2, SPR.card(t, wt('v2', 9) + i * .1) * .5); } g().restore(); cut(-150, -560 + 520 * (au - 1), 300, 34, 16, C.wood, 112, .8); }
  // the rule card on "explain the rules": numbered icons drawn as dots, one, two and three
  const rl = SPR.card(t, wt('v2', 11) - .25);
  if (rl > 0) { g().save(); g().translate(330, -900); g().rotate(.05); g().scale(rl * .9, rl * .9); cut(-110, -130, 220, 260, 12, '#FFF1CC', 120, .9); for (let i = 0; i < 3; i++) { for (let k = 0; k <= i; k++) blob(-80 + k * 18, -80 + i * 70, 7, 7, C.red, 0, 0, 0); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-20, -86 + i * 70, 110 - i * 20, 10); } g().restore(); }
  // the desk with the advisor and one student; the queue waits one at a time
  person('mentor', { x: 20, y: -20, s: .9, turn: .1, gaze: t < wt('v2', 13) ? [-.2, .1] : [-.9, .1], expr: states(t, [[0, 'pleased'], [wt('v2', 8), 'curious'], [wt('v2', 14), 'unsure']]), armL: states(t, [[0, 'rest'], [wt('v2', 7), 'present'], [wt('v2', 10), 'open'], [wt('v2', 14), 'raise']]), armR: 'rest', noShadow: true }, t);
  cut(-190, -250, 420, 34, 10, C.woodD, 130, 1.1); cut(-170, -216, 380, 216, 6, C.wood, 131, .7); P.sheet(30, -270, 150, 60, .04, 1, 132, 2, 1);
  person('student', { x: 330, y: 10, s: .9, turn: -.35, gaze: [-.8, -.3], expr: states(t, [[0, 'curious'], [wt('v2', 12), 'pleased']]), armL: 'rest', armR: 'rest', noShadow: true }, t);
  // the queue of pawns on squares at the left; the last one gets a little storm cloud on "trouble"
  const q = seg(t, wt('v2', 3) - .2, wt('v2', 6) + .3);
  for (let i = 0; i < 3; i++) pawn(-450 + i * 95 - q * 20, 40, .55, [C.blue, C.yel, C.red][i], i + 1, t, .5);
  const tr = SPR.card(t, wt('v2', 19) - .3);
  if (tr > 0) { g().save(); g().translate(-450 - q * 20, -300); g().scale(tr * .7, tr * .7); blob(-30, 0, 60, 36, '#7C8196', 140, .5, 0); blob(30, -10, 56, 40, '#7C8196', 141, .5, 0); g().strokeStyle = C.yel; g().lineWidth = 8; g().beginPath(); g().moveTo(0, 30); g().lineTo(-14, 60); g().lineTo(8, 60); g().lineTo(-6, 90); g().stroke(); g().restore(); }
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 140, 8000, 2400, C.feltD, .4); P.plant(-520, 170, 1, 150, C.red, '#4E9A6B', '#357A52'); P.mug(480, 170, .9, C.blue, 151); P.books(140, 170, .8, 152, [C.yel, C.pur, C.red]);
  return cam;
}

// ───────── 2. a tutoring and learning center on a checkerboard: two kinds of marks for many languages; an international student
function centerCam(t) { const u = seg(t, TR[1].t0, TR[2].t0 + .3); return handheld({ x: lerp(-30, 30, u), y: lerp(-120, -105, u), z: lerp(1.02, 1.08, u), r: 0 }, t, .6); }
function centerScene(t) {
  const cam = centerCam(t);
  felt(cam); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#F3E6CF', .4);
  // a high window band and a hanging lamp over each table
  for (let i = -2; i < 3; i++) { cut(i * 380 - 130, -1500, 260, 220, 16, C.sky, 200 + i, .5); g().strokeStyle = C.ink; g().lineWidth = 5; g().beginPath(); g().moveTo(i * 380, -1700); g().lineTo(i * 380, -820); g().stroke(); }
  band(-4000, -40, 8000, 2400, '#EAD9B8', .45); for (let r = 0; r < 4; r++) for (let i = -10; i < 10; i++) if ((r + i) % 2) cut(i * 120, r * 120, 120, 120, 0, '#D8C39A', 0, 0, 0, 0);
  for (const x of [-380, 380]) { const lp = new Path2D(); lp.moveTo(x - 70, -760); lp.lineTo(x + 70, -760); lp.lineTo(x + 40, -830); lp.lineTo(x - 40, -830); lp.closePath(); P.cutPath(lp, C.yel, .5, .1); }
  // bubbles: multilingual (several kinds of marks) on "multilingual", a suitcase tag for international
  const ml = SPR.card(t, wt('v3', 9) - .25);
  [[-380, -820, 0, C.red], [-120, -900, 1, C.blue], [140, -830, 2, C.pur]].forEach(([x, y, kind, col], i) => { const s = ml * (1 - i * .05); if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s * 1.15, s * 1.15); blob(0, 0, 80, 46, C.white, 210 + i, .6); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round';
    for (let r = 0; r < 2; r++) { if (kind === 0) { g().beginPath(); for (let k = 0; k <= 12; k++) { const xx = -50 + k * 8.5; k ? g().lineTo(xx, -8 + r * 22 + Math.sin(k * 1.3) * 5) : g().moveTo(xx, -8 + r * 22); } g().stroke(); } else if (kind === 1) for (let k = 0; k < 7; k++) { g().beginPath(); g().arc(-46 + k * 15, -8 + r * 22, 4.5, 0, 6.3); g().fill(); } else for (let k = 0; k < 4; k++) g().fillRect(-50 + k * 26, -14 + r * 22, 18, 12); } g().restore(); });
  // tutoring: a tutor and a student at a table, a book open between them
  const tu = SPR.card(t, wt('v3', 15) - .25);
  person('colleague', { x: 250, y: 0, s: .92, turn: -.4, gaze: [-.7, .2], expr: states(t, [[0, 'neutral'], [wt('v3', 15), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('v3', 15), 'point']]), armR: 'rest', noShadow: true }, t);
  person('student', { x: -250, y: 0, s: .9, turn: .4, gaze: [.7, .1], expr: states(t, [[0, 'curious'], [wt('v3', 17), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('v3', 6), 'present'], [wt('v3', 9), 'rest']]), noShadow: true }, t);
  cut(-120, -150, 300, 30, 10, C.blue, 220, 1); cut(-100, -120, 260, 120, 6, C.blueD, 221, .6);
  if (tu > 0) { g().save(); g().translate(30, -170); g().scale(tu, tu); cut(-80, -30, 78, 50, 4, C.white, 222, .6); cut(2, -30, 78, 50, 4, C.white, 223, .6); g().fillStyle = 'rgba(43,34,56,.4)'; for (let i = 0; i < 3; i++) { g().fillRect(-70, -20 + i * 12, 56, 5); g().fillRect(12, -20 + i * 12, 56, 5); } g().restore(); }
  // an international student arrives at the door with a small suitcase on "international"
  const is = SPR.body(t, wt('v3', 11) - .4);
  if (is > 0) { const x = lerp(700, 470, clamp(is)); pawn(x, 0, .62, C.pur, 5, t, -.5); cut(x - 120, -110, 80, 70, 10, C.red, 230, .8); cut(x - 100, -126, 40, 20, 8, C.redD, 0, .3, 0, 0); }
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-620, 280, 2, 380, 1.1, C.red, C.redD, 240); P.books(420, 170, .9, 245, [C.blue, C.yel, C.pur]);
  return cam;
}

// ───────── 3. a posting board: three postings from three campuses, each different; a magnifier reads the minimums
const POSTK = { x: 0, y: -860 };
function postCam(t) { const u = seg(t, TR[2].t0, TR[3].t0 + .3); return handheld({ x: lerp(20, -20, u), y: lerp(-110, -125, u), z: lerp(1.08, 1.03, u), r: 0 }, t, .6); }
function postScene(t) {
  const cam = postCam(t);
  felt(cam); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#E7DDEE', .4); band(-4000, -40, 8000, 2400, C.felt, .45); squares([[-420, 40], [-280, 40], [-140, 40], [0, 40], [140, 40], [280, 40], [420, 40]], 130, [C.pur, C.yel, C.blue, C.red], 300);
  cut(-500, -1130, 1000, 600, 16, C.woodD, 310, 1.1); cut(-484, -1114, 968, 568, 8, '#C99A64', 311, .3);
  // the three postings, each topped by a different campus icon (a tree, a tower, a dome) and a different set of lines
  [[-320, 0, 5, C.red], [0, 1, 3, C.blue], [320, 2, 6, C.yel]].forEach(([x, kind, n, col], i) => { const s = SPR.card(t, wt('v4', 1) - .2 + i * .14); if (s <= 0) return; g().save(); g().translate(x, -830); g().rotate((i - 1) * .04); g().scale(s, s); cut(-130, -250, 260, 500, 10, C.white, 320 + i, .8); P.pin(0, -234, col);
    cut(-100, -210, 200, 110, 8, C.lid, 0, .2, 0, 0); if (kind === 0) { cut(-8, -160, 16, 50, 3, C.woodD, 0, 0, 0, 0); blob(0, -170, 40, 30, C.leaf, 0, 0, 0); } else if (kind === 1) { cut(-20, -200, 40, 90, 3, C.redD, 0, 0, 0, 0); const r = new Path2D(); r.moveTo(-26, -200); r.lineTo(0, -230); r.lineTo(26, -200); r.closePath(); P.cutPath(r, C.redD, 0, 0); } else { g().fillStyle = C.blueD; g().beginPath(); g().arc(0, -110, 50, Math.PI, 0); g().fill(); }
    for (let k = 0; k < n; k++) { g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-90, -60 + k * 40, 180 - (k % 3) * 40, 10); } g().restore(); });
  // the magnifier reads the minimum qualifications of one posting; lines highlight and tick
  const mg = eio(seg(t, wt('v4', 6) - .3, wt('v4', 8) + .2)), mv = seg(t, wt('v4', 8), wt('v4', 11) + .4);
  if (mg > 0) { const my = -870 + mv * 140; for (let k = 0; k < 3; k++) if (mv * 3 > k) { g().fillStyle = 'rgba(242,193,78,.45)'; g().fillRect(-95, -890 + k * 40 + (k ? 0 : 0) - 2 + 0, 190, 20); check(-110, -880 + k * 40, .45); }
    g().save(); g().translate(40, my); g().globalAlpha = mg; g().strokeStyle = C.ink; g().lineWidth = 12; g().beginPath(); g().arc(0, 0, 64, 0, 6.3); g().stroke(); g().fillStyle = 'rgba(207,232,240,.35)'; g().fill(); g().lineWidth = 18; g().beginPath(); g().moveTo(46, 46); g().lineTo(100, 100); g().stroke(); g().restore(); }
  person('student', { x: -300, y: 0, s: .92, turn: .35, gaze: [.6, -.8], expr: states(t, [[0, 'curious'], [wt('v4', 9), 'neutral'], [wt('v4', 11), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('v4', 5), 'raise'], [wt('v4', 11), 'rest']]), noShadow: true }, t);
  person('mentor', { x: 330, y: 0, s: .9, turn: -.35, gaze: [-.5, -.8], expr: states(t, [[0, 'neutral'], [wt('v4', 3), 'curious']]), armL: states(t, [[0, 'rest'], [wt('v4', 1), 'open'], [wt('v4', 4), 'rest']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, C.feltD, .4); P.mug(-480, 170, .9, C.pur, 340); P.plant(460, 180, 1, 341, C.blue, '#4E9A6B', '#357A52');
  return cam;
}

// ───────── 4. a fork in the track: the college path goes on; a separate, gated branch with its own licence leads to a school
function forkCam(t) { const u = seg(t, TR[3].t0, TR[4].t0 + .3); return handheld({ x: lerp(-20, 20, u), y: lerp(-130, -150, u), z: lerp(.98, 1.05, u), r: 0 }, t, .6); }
function forkScene(t) {
  const cam = forkCam(t);
  felt(cam); layer(g(), cam, W, FY, .85);
  band(-4000, -4000, 8000, 4000, C.lid, .35); const hill = new Path2D(); hill.moveTo(-2000, 0); hill.quadraticCurveTo(-500, -900, 0, -800); hill.quadraticCurveTo(600, -700, 2000, -900); hill.lineTo(2000, 400); hill.lineTo(-2000, 400); hill.closePath(); P.cutPath(hill, C.felt, .8, .3);
  layer(g(), cam, W, FY, 1);
  // the college branch to the left (our track) and the school branch to the right in other colours
  squares([[-50, -10], [-120, -120], [-190, -230], [-250, -340], [-300, -450]], 110, [C.red, C.blue, C.yel, C.pur], 400);
  const sb = SPR.card(t, wt('v5', 6) - .3);
  squares([[80, -60], [150, -170], [210, -280], [260, -390], [300, -500]], 110, [C.leafD, C.leafD, C.leafD, C.leafD], 410, sb > .5 ? 4 : -1);
  // the college at the end of the left branch (a dome) and the school at the right (a small house with a bell)
  g().save(); g().translate(-330, -560); g().scale(.68, .68); cut(-120, -200, 240, 200, 8, '#E9E1F2', 420, 1); g().fillStyle = C.blueD; g().beginPath(); g().arc(0, -200, 90, Math.PI, 0); g().fill(); for (let i = 0; i < 4; i++) cut(-100 + i * 56, -170, 30, 170, 6, '#D6CCE4', 0, .3, 0, 0); g().restore();
  const sc = SPR.card(t, wt('v5', 1) - .3);
  if (sc > 0) { g().save(); g().translate(330, -610); g().scale(sc * .68, sc * .68); cut(-130, -220, 260, 220, 8, '#F7E3B5', 430, 1); const r = new Path2D(); r.moveTo(-160, -210); r.lineTo(0, -330); r.lineTo(160, -210); r.closePath(); P.cutPath(r, C.redD, .6, .2); blob(0, -260, 24, 24, C.yel, 0, .2, 0); cut(-40, -110, 80, 110, 30, C.leafD, 0, .3, 0, 0); g().restore(); }
  // the gate across the school branch and its licence card on "licensed"
  const gt = SPR.card(t, wt('v5', 7) - .3);
  cut(90, -330, 14, 260, 6, C.woodD, 440, .8); cut(250, -400, 14, 260, 6, C.woodD, 441, .8);
  if (gt > 0) { g().save(); g().translate(172, -330); g().rotate(-.42); g().scale(1, gt); for (let i = 0; i < 3; i++) cut(-95, -90 + i * 50, 190, 20, 6, C.white, 442 + i, .6); g().restore(); }
  const lc = SPR.card(t, wt('v5', 7) - .1);
  if (lc > 0) { g().save(); g().translate(300, -960); g().rotate(.06); g().scale(lc * .85, lc * .85); cut(-100, -64, 200, 128, 12, C.white, 450, .9); cut(-100, -64, 200, 28, 10, C.leafD, 0, 0, 0, 0); blob(-50, 10, 26, 30, SKIN[3], 0, .2, 0); g().fillStyle = 'rgba(43,34,56,.4)'; for (let i = 0; i < 3; i++) g().fillRect(-12, -6 + i * 22, 90 - i * 16, 9); g().restore(); }
  person('student', { x: -300, y: 40, s: .92, turn: .3, gaze: t < wt('v5', 3) ? [-.6, -.7] : [.7, -.7], expr: states(t, [[0, 'curious'], [wt('v5', 6), 'neutral']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('v5', 3), 'point'], [wt('v5', 7), 'rest']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, C.feltD, .4); pawn(-470, 340, .6, C.red, 1, t, .4); for (const [x, r] of [[460, -.2]]) { g().save(); g().translate(x, 210); g().rotate(r); cut(-60, -60, 120, 120, 22, C.white, 460, 1.1); g().fillStyle = C.ink; for (const [a, b] of [[-26, -26], [26, -26], [-26, 26], [26, 26]]) { g().beginPath(); g().arc(a, b, 10, 0, 6.3); g().fill(); } g().restore(); }
  return cam;
}

// ───────── 5. the catch: the caseload stacks up on the desk; the raised square needs a master's hood to step up
function loadCam(t) { const u = seg(t, TR[4].t0, TR[5].t0 + .3); return handheld({ x: lerp(20, -20, u), y: lerp(-120, -110, u), z: lerp(1.09, 1.02, u), r: 0 }, t, .7); }
function loadScene(t) {
  const cam = loadCam(t);
  felt(cam); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#E6E1D6', .4); band(-4000, -40, 8000, 2400, C.felt, .45);
  cut(80, -1100, 420, 320, 16, C.wood, 490, .9); cut(100, -1080, 380, 280, 8, C.sky, 491, .2); cut(284, -1080, 12, 280, 0, C.wood, 0, .2, 0, 0); blob(-300, -980, 80, 80, C.white, 492, .8, 0); g().strokeStyle = C.ink; g().lineWidth = 7; g().lineCap = 'round'; g().beginPath(); g().moveTo(-300, -980); g().lineTo(-300 + Math.sin(t * .4) * 50, -980 - Math.cos(t * .4) * 50); g().moveTo(-300, -980); g().lineTo(-300 + Math.sin(t * 2.4) * 64, -980 - Math.cos(t * 2.4) * 64); g().stroke();
  // the folders: they stack higher and higher on "caseloads are heavy"
  const n = Math.floor(seg(t, wt('v6', 2) - .2, wt('v6', 4) + .5) * 13.99) + 2;
  cut(-520, -260, 520, 34, 10, C.woodD, 500, 1.1); cut(-500, -226, 480, 226, 6, C.wood, 501, .7);
  for (let i = 0; i < n; i++) { const sw = Math.sin(t * 2 + i) * (i > 10 ? 4 : 1); cut(-420 + sw + (h1(i) - .5) * 20, -300 - i * 40, 200, 38, 6, [C.red, C.blue, C.yel, C.pur, C.white][i % 5], 510 + i, .6, (h1(i * 3) - .5) * .06); }
  person('mentor', { x: -120, y: -10, s: .9, turn: -.2, gaze: t < wt('v6', 6) ? [-.6, -.6] : [.7, -.6], expr: states(t, [[0, 'neutral'], [wt('v6', 3), 'unsure'], [wt('v6', 8), 'curious']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('v6', 4), 'think'], [wt('v6', 6), 'rest']]), noShadow: true }, t);
  // the raised square for promotion, with a gap only a master's hood fits
  const rs = SPR.card(t, wt('v6', 6) - .3);
  if (rs > 0) { g().save(); g().translate(330, 0); g().scale(1, rs); cut(-150, -420, 300, 420, 10, C.lidD, 520, 1); cut(-150, -440, 300, 40, 10, '#FFF6C8', 521, .6); cut(-150, -440, 300, 12, 6, C.pur, 0, 0, 0, 0); for (let i = 0; i < 3; i++) cut(-150 + 0, -320 + i * 100, 300, 8, 0, '#A2B8CE', 0, 0, 0, 0); g().restore(); }
  const hd = SPR.card(t, wt('v6', 10) - .25);
  if (hd > 0) { g().save(); g().translate(330, -620); g().scale(hd * 1.3, hd * 1.3); const p = new Path2D(); p.moveTo(-50, -50); p.lineTo(50, -50); p.quadraticCurveTo(56, 22, 0, 62); p.quadraticCurveTo(-56, 22, -50, -50); P.cutPath(p, C.ink, .7, .2); const q = new Path2D(); q.moveTo(-34, -40); q.lineTo(34, -40); q.quadraticCurveTo(36, 10, 0, 42); q.quadraticCurveTo(-36, 10, -34, -40); P.cutPath(q, C.pur, .2, 0); cut(-50, -56, 100, 14, 6, C.cream, 0, 0, 0, 0); g().restore(); }
  if (rs > .6) pawn(330, -440, .55, C.yel, 3, t, -.3);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, C.feltD, .4); P.chairBacks(-560, 280, 1, 300, 1.1, C.blue, C.blueD, 540); P.mug(160, 170, .9, C.red, 545); P.plant(500, 180, 1, 546, C.yel, '#4E9A6B', '#357A52');
  return cam;
}

// ───────── 6. first steps: a sunny courtyard; a peer advisor badge; a working advisor walks her along a degree audit laid out as a track
function yardCam(t) { const u = seg(t, TR[5].t0, DUR); return handheld({ x: lerp(-60, 60, u), y: lerp(-120, -150, u), z: lerp(1.08, .98, eio(u)), r: 0 }, t, .6); }
function yardScene(t) {
  const cam = yardCam(t), fade = 1 - END(t);
  felt(cam); layer(g(), cam, W, FY, .85);
  band(-4000, -4000, 8000, 4000, C.sky, .35); blob(400, -2050, 110, 110, '#FFE8A0', 600, .2, .2);
  for (let i = -4; i < 5; i++) { cut(i * 420 - 170, -1000, 340, 620, 8, i % 2 ? '#F0D9C0' : '#E8CDB0', 610 + i, .5); for (let k = 0; k < 2; k++) cut(i * 420 - 110 + k * 120, -900, 80, 120, 40, '#F8EEDC', 0, .2, 0, 0); }
  layer(g(), cam, W, FY, 1);
  band(-4000, -400, 8000, 2800, '#EBD9B6', .45);
  g().save(); g().globalAlpha = fade; cut(-520, -980, 60, 700, 20, '#7A5236', 630, 1); for (const [x, y, r] of [[-560, -1020, 170], [-420, -1080, 150], [-500, -1200, 140]]) blob(x, y, r, r * .75, (x % 3) ? C.leaf : C.leafD, 631 + x, .8, .3); g().restore();
  cut(260, -330, 320, 30, 10, C.wood, 635, 1); cut(280, -300, 20, 120, 6, C.woodD, 0, .4, 0, 0); cut(540, -300, 20, 120, 6, C.woodD, 0, .4, 0, 0);
  // the degree audit as a long track of squares: each is ticked as they pass
  const pts = []; for (let i = 0; i < 9; i++) pts.push([-560 + i * 140, -60 - Math.sin(i * .7) * 30]);
  const walkU = eio(seg(t, wt('v7', 12) - .3, VEND(LAST) + .4)), lit = Math.floor(walkU * 8.99) - 1;
  squares(pts, 128, [C.red, C.blue, C.yel, C.pur], 620, lit);
  pts.forEach(([x, y], i) => { if (i <= lit && i !== 5) check(x, y - 18, .5); if (i === 5 && i <= lit) { g().strokeStyle = C.red; g().lineWidth = 6; g().strokeRect(x - 18, y - 34, 36, 32); } });
  // the cap at the end of the audit track, faded under the end-title note
  g().save(); g().globalAlpha = fade; cut(540, -360, 12, 300, 4, C.woodD, 640, .6); const p = new Path2D(); p.moveTo(480, -380); p.lineTo(546, -414); p.lineTo(612, -380); p.lineTo(546, -346); p.closePath(); P.cutPath(p, C.ink, .5, 0); g().restore();
  const wx = lerp(-380, 120, walkU);
  person('mentor', { x: wx + 270, y: 0, s: .92, turn: .2, walk: { ph: t * 9, amt: clamp(walkU * 8) * clamp((1 - walkU) * 8) }, gaze: t < wt('v7', 12) ? [-.7, -.2] : [.5, .4], expr: states(t, [[0, 'neutral'], [wt('v7', 9), 'pleased']]), armR: states(t, [[0, 'rest'], [wt('v7', 12), 'point'], [VEND(LAST), 'rest']]), armL: 'rest', noShadow: true }, t);
  const bd = SPR.card(t, wt('v7', 4) - .25);
  const a = person('student', { x: wx, y: 0, s: .92, turn: .25, walk: { ph: t * 9 + 1, amt: clamp(walkU * 8) * clamp((1 - walkU) * 8) }, gaze: t < wt('v7', 7) ? [-.2, -.6] : [.7, -.3], expr: states(t, [[0, 'curious'], [wt('v7', 4), 'pleased'], [wt('v7', 13), 'curious'], [wt('v7', 17), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('v7', 7), 'raise'], [wt('v7', 10), 'rest']]), armR: states(t, [[0, 'rest'], [VEND(LAST) + .3, 'wave']]), noShadow: true }, t);
  if (bd > 0) { g().save(); g().translate(a.head[0] + 14, a.head[1] + 150); g().scale(bd * .55, bd * .55); g().strokeStyle = C.blue; g().lineWidth = 6; g().beginPath(); g().moveTo(-40, -90); g().lineTo(0, -10); g().lineTo(40, -90); g().stroke(); cut(-40, -12, 80, 60, 8, C.white, 650, .5); blob(0, 18, 14, 14, C.yel, 0, 0, 0); g().restore(); }
  layer(g(), cam, W, FY, 1.3);
  for (let i = -3; i < 4; i++) blob(i * 380, 260, 260, 150, i % 2 ? '#5E9C6A' : '#6FAE78', 660 + i, 1); P.books(-560, 150, .9, 670, [C.red, C.blue]); P.mug(560, 150, .9, C.yel, 671);
  return cam;
}

// ───────── the silent opening title: two strips placed like game cards
function openTitle(t) {
  const out = eo(seg(t, VO.v1 - .5, VO.v1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['Academic advising', 420, C.white, C.blue, -.03, 80], ['and student affairs', 545, C.ink, C.yel, .03, 74]].forEach(([txt, y, ink, bg, rot, sz], i) => {
    const s = SPR.card(t, .12 + i * .16); if (s <= 0) return; const fl = Math.cos(Math.min(1, s) * Math.PI / 2) ;
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(Math.max(.02, s * (1 - fl * .3)), s); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    cut(-w / 2, -sz * .76, w, sz * 1.5, 18, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { track: trackScene, desk: deskScene, center: centerScene, post: postScene, fork: forkScene, load: loadScene, yard: yardScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'tiles') P.tiles(M, A, B, u, 6, 10, false);
    else if (tr.kind === 'hinge') P.hinge(M, A, B, u);
    else if (tr.kind === 'deal') P.deal(M, A, B, u, 1);
    else if (tr.kind === 'pawn') { const c = postCam(tr.t0); P.shapeIris(M, A, B, u, pawnPath, (POSTK.x - c.x) * c.z + W / 2, (POSTK.y - c.y) * c.z + FY, .6, 18); }
    else if (tr.kind === 'crumple') P.crumple(M, A, B, u, -1);
    else if (tr.kind === 'flip') P.flip(M, A, B, u);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .22); P.grain(M, .2);
  if (!POSTER && t < VO.v1) openTitle(t);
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
  // an opaque panel over the sky; the props under it fade out as it comes in
  M.fillStyle = POSTER ? C.cream : 'rgba(246,238,221,.97)'; M.fillRect(0, y0 - 40, W, 700); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 660, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.blueD; M.fillText('PATHWAYS · SERVE', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Academic advising', y0 + 140, C.white, C.blue, -.03, 80], ['and student affairs', y0 + 262, C.ink, C.yel, .02, 74]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .76, w, sz * 1.5, 18); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 32px Fraunces'; M.fillStyle = C.ink;
  ['In Hawaiʻi: university academic advisor and', 'student services specialist are both on the', 'department’s list of careers held by its', 'bachelor’s alumni.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 44));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
for (let i = 0; i < 2; i++) EV.push({ t: .12 + i * .16, type: 'flip', pan: 0 });
EV.push({ t: VO.v1 - .5, type: 'title' }, { t: .2, type: 'dive', d: 2.2 });
EV.push({ t: wt('v1', 5) - .25, type: 'flap', pan: -.3 }, { t: wt('v1', 6), type: 'pop', pan: -.2 }); for (let i = 0; i < 5; i++) EV.push({ t: wt('v1', 7) - .2 + (i + 1) * (wt('v1', 11) + .5 - wt('v1', 7)) / 6, type: 'step', pan: 0 }); for (let i = 0; i < 3; i++) EV.push({ t: wt('v1', 15) - .2 + i * .15, type: 'lift', pan: -.4 + i * .4 });
EV.push({ t: TR[0].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('v2', 8) - .3, type: 'paper', pan: 0 }); for (let i = 0; i < 5; i++) EV.push({ t: wt('v2', 9) + i * .1, type: 'tick', pan: 0 }); EV.push({ t: wt('v2', 11) - .25, type: 'pop', pan: .4 }, { t: wt('v2', 19) - .3, type: 'wobble', d: .7, pan: -.4 });
EV.push({ t: TR[1].t0, type: 'flap', pan: -.2 });
EV.push({ t: wt('v3', 9) - .25, type: 'bubble', n: 3, pan: -.3 }, { t: wt('v3', 11) - .4, type: 'step', pan: .5 }, { t: wt('v3', 15) - .25, type: 'paper', pan: 0 });
EV.push({ t: TR[2].t0, type: 'paper', pan: 0 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('v4', 1) - .2 + i * .14, type: 'land', pan: -.4 + i * .4 }); EV.push({ t: wt('v4', 6) - .3, type: 'lift', pan: 0 }); for (let k = 0; k < 3; k++) EV.push({ t: wt('v4', 8) + (k + .5) * (wt('v4', 11) + .4 - wt('v4', 8)) / 3, type: 'tick', pan: 0 });
EV.push({ t: TR[3].t0, type: 'grow', d: .75 });
EV.push({ t: wt('v5', 1) - .3, type: 'pop', pan: .4 }, { t: wt('v5', 7) - .3, type: 'lock', pan: .3 });
EV.push({ t: TR[4].t0, type: 'whip', d: .85 });
for (let i = 0; i < 6; i++) EV.push({ t: wt('v6', 2) - .2 + i * (wt('v6', 4) + .7 - wt('v6', 2)) / 6, type: 'land', pan: -.4 }); EV.push({ t: wt('v6', 6) - .3, type: 'lift', pan: .4 }, { t: wt('v6', 10) - .25, type: 'pop', pan: .4 });
EV.push({ t: TR[5].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('v7', 4) - .25, type: 'pop', pan: -.1 }); for (let i = 0; i < 8; i++) EV.push({ t: wt('v7', 12) - .3 + (i + 1) * (VEND(LAST) + .7 - wt('v7', 12)) / 9, type: 'tick', pan: -.4 + i * .1 });
EV.push({ t: VEND(LAST) + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
