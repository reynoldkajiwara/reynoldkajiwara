// Immigrant services and language access (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a community garden and its neighbourhood centre through one growing year. Neighbours come in at the garden gate;
// classes meet under a vine pergola; a potting shed holds the case desk and the volunteer roster; the garden fence carries one
// notice in many kinds of marks; a harvest table, an autumn wind, a porch hat rack and a year of weekly visits round the tree
// carry the rest. Speech is drawn only as abstract marks, never words in any real language. The neighbours are drawn as
// ordinary people taking part (reading, answering, nodding), never as a problem; no flag or symbol of any country or agency.
// Scene changes, in this order: a flower-shaped iris, flipping tiles, a turning box, a fold, a gust of leaves (new,
// kit/paper.js), a clock wipe, a roll. The title is shown in silence first; on the end title the calendar behind the note is
// cleared before the title fades in and the note sits on an opaque panel.
import { clamp, lerp, seg, eio, eo, h1, states, onTwos } from './kit/util.js';
import { handheld, layer, makeCanvas } from './kit/camera.js';
import { buildChunks, drawCaptionsClean } from './kit/captions.js';
import * as P from './kit/paper.js';
import { CAST } from './kit/cast.js';

// Two neighbours drawn as full characters by the kit's own character builder (two entries added to its cast table here, in
// this film only; kit/ is unchanged): a woman with a dark bob in a blue sweater, and an older man with grey hair, glasses and
// an olive cardigan. They act and speak: she explains her case and is understood at the gate, the case desk and the fence;
// he speaks the community language with the student at the harvest table and greets her through the year.
CAST.neighbour = { skin: '#644029', skinD: '#43291A', hair: '#1C1310', hairL: '#4A3A30', style: 'bob', top: '#4E6FA8', topD: '#344F82', trim: '#BFD3EE',
  pants: '#6E4428', pantsD: '#4A2C18', shoe: '#2A2A33', shoeD: '#16161C', h: .97, w: 1.0, glasses: false, seed: 37, cheek: '#8E4E3C' };
CAST.elder = { skin: '#C98E66', skinD: '#9A6440', hair: '#C9C3CF', hairL: '#E4E0E8', style: 'short', top: '#6E7A3E', topD: '#4E5A2A', inner: '#F6EFDF',
  pants: '#3B3551', pantsD: '#26213A', shoe: '#6B3D2E', shoeD: '#45261C', h: 1.0, w: 1.04, glasses: true, seed: 41, cheek: '#E08A70' };

const W = innerWidth, H = innerHeight, FY = 1540;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const M = cv.getContext('2d');
await document.fonts.load('800 80px Fraunces'); await document.fonts.load('600 40px Fraunces');
const DURS = await (await fetch('vo/dur.json')).json(), WORDS = await (await fetch('vo/words.json')).json(), LINES = await (await fetch('vo/lines.json')).json();
const POSTER = new URLSearchParams(location.search).has('poster');
P.init(W, H, FY);
const { cut, blob, band, SPR } = P;
const g = () => P.g;

// ───────── timing (the gap before m1 holds the silent title)
const GAP = { m1: 1.2, m2: .15, m3: .15, m4: .15, m5: .15, m6: .15, m7: .15 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 'm7';
const DUR = +(VEND(LAST) + 2.2).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'gate', b: 'pergola', kind: 'flower', t0: VO.m2 - .5, d: .75 },
  { a: 'pergola', b: 'shed', kind: 'tiles', t0: wt('m2', 6) - .45, d: .7 },
  { a: 'shed', b: 'fence', kind: 'cube', t0: VO.m3 - .5, d: .7 },
  { a: 'fence', b: 'harvest', kind: 'fold', t0: VO.m4 - .5, d: .75 },
  { a: 'harvest', b: 'storm', kind: 'gust', t0: VO.m5 - .5, d: .8 },
  { a: 'storm', b: 'porch', kind: 'clock', t0: VO.m6 - .5, d: .75 },
  { a: 'porch', b: 'year', kind: 'roll', t0: VO.m7 - .5, d: .75 },
];
const SCENE_AT = t => { let s = 'gate'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { cream: '#F6EEDD', sky: '#FBE7C2', skyB: '#CFE6E2', leaf: '#5E9C5A', leafD: '#3F7A44', leafL: '#8DBE6E', soil: '#8A5A3C', soilD: '#5E3A24', wood: '#A87148', woodD: '#6E4428',
  coral: '#E57A5E', coralD: '#B9543E', sun: '#F2B53A', sunD: '#C98A1E', teal: '#2C8B83', tealD: '#1E6660', plum: '#7E4E8C', plumL: '#C9B2D6', ink: '#2B2238', white: '#FFFBF1',
  rust: '#C46A3A', ochre: '#E8B04A', blue: '#4E6FA8', blueL: '#BFD3EE', storm: '#7C7F95', stormD: '#5A5C70', rose: '#E9A0A8' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E' };
const CAP = {
  m1: [[4, 5, 3, 2, 3], { 0: ACC.T, 5: ACC.P, 10: ACC.T, 12: ACC.P, 13: ACC.P, 15: ACC.T }],
  m2: [[3, 3, 3, 2, 3], { 4: ACC.T, 8: ACC.P, 10: ACC.T, 13: ACC.P }],
  m3: [[3, 4, 3, 4], { 1: ACC.T, 13: ACC.T }],
  m4: [[5, 3, 4, 4, 2], { 1: ACC.P, 14: ACC.T, 15: ACC.T, 17: ACC.R }],
  m5: [[2, 4, 4, 4], { 1: ACC.R, 5: ACC.R, 9: ACC.R, 12: ACC.P }],
  m6: [[4, 4, 4, 3, 5], { 4: ACC.T, 8: ACC.P, 17: ACC.T, 19: ACC.T }],
  m7: [[2, 2, 3, 4, 5], { 3: ACC.T, 5: ACC.P, 9: ACC.T, 10: ACC.T, 14: ACC.P }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F'];
const HAIR = ['#2A1A14', '#5A3A22', '#1C1310', '#3B3040', '#7A4A2A', '#B8B2BE', '#2A1A14'];
// neighbours: simple cut-paper people (not the main cast), each with their own look; they read, answer and nod
function extra(x, y, s, i, top, t = 0, look = 0, o = {}) {
  const bob = Math.sin(Math.floor(t * 12) / 12 * 2.4 + i) * 3, nod = o.nod ? Math.sin(t * 7) * 6 * o.nod : 0;
  g().save(); g().translate(x, y + bob); g().scale(s, s);
  blob(0, -150, 94, 150, top, 90 + i, 1); cut(-30, -318, 60, 40, 14, SKIN[i % 7], 92 + i, .4, 0, 0);
  g().translate(0, nod);
  if (o.hair === 'long') { blob(0, -400, 80, 78, HAIR[i % 7], 94 + i, .5, 0); cut(-80, -410, 30, 120, 12, HAIR[i % 7], 0, .3, 0, 0); cut(50, -410, 30, 120, 12, HAIR[i % 7], 0, .3, 0, 0); }
  blob(0, -380, 62, 70, SKIN[i % 7], 93 + i, 1);
  if (o.hair === 'long') blob(look * 6, -436, 64, 26, HAIR[i % 7], 95 + i, .3, 0);
  else if (o.hair === 'wrap') { blob(look * 4, -430, 72, 46, o.wrap || C.teal, 94 + i, .5, 0); cut(-70, -440, 140, 30, 14, o.wrap || C.teal, 0, .3, 0, 0); }
  else blob(look * 6, -426, 66, 34, HAIR[i % 7], 94 + i, .5, 0);
  if (o.glasses) { g().strokeStyle = '#3B3040'; g().lineWidth = 4; g().beginPath(); g().arc(-20 + look * 10, -382, 15, 0, 6.3); g().moveTo(35 + look * 10, -382); g().arc(20 + look * 10, -382, 15, 0, 6.3); g().stroke(); }
  g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 10, -382, 6.5, 0, 6.3); g().arc(20 + look * 10, -382, 6.5, 0, 6.3); g().fill();
  g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 8, -358, o.talk ? 9 + Math.abs(Math.sin(t * 18)) * 5 : 12, .3, Math.PI - .3); g().stroke();
  g().restore();
}
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else if (kind === 'tick') { for (let i = 0; i < ww / 20; i++) g().fillRect(x + i * 20, yy - 10 + (i % 3) * 4, 6, 18 - (i % 3) * 4); }
    else if (kind === 'loop') { for (let i = 0; i < ww / 24; i++) { g().beginPath(); g().arc(x + i * 24 + 8, yy, 7, 0, 5.2); g().stroke(); } }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
function bubble(x, y, s, kind, col = C.white, flip = 1, ink) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s * flip, s); blob(0, 0, 90, 56, col, 7, .7); const tl = new Path2D(); tl.moveTo(-30, 40); tl.lineTo(-60, 86); tl.lineTo(6, 48); P.cutPath(tl, col, .3, 0); g().scale(flip, 1); marks(kind, -58, -12, 116, 2, ink); g().restore(); }
// a speech bubble that comes from a speaker's head (a: the anchors drawPerson returns); side 1 puts it up and right, -1 up and left
function says(a, s, kind, ink, side = 1) { bubble(a.head[0] + side * 92, a.head[1] - 150, s, kind, C.white, side, ink); }
const talking = (t, t0, t1, k = .6) => t > t0 && t < t1 ? (Math.sin(t * 19) * .5 + .5) * k : 0;
function card(x, y, s, col, k, draw, rot = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); cut(-90, -80, 180, 160, 12, col, k, .8); draw(); g().restore(); }
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
const ICON = {
  book() { cut(-56, -40, 54, 74, 6, C.teal, 0, .2, 0, 0); cut(2, -40, 54, 74, 6, C.tealD, 0, .2, 0, 0); g().fillStyle = 'rgba(255,251,241,.8)'; for (let i = 0; i < 3; i++) { g().fillRect(-46, -26 + i * 18, 36, 6); g().fillRect(12, -26 + i * 18, 36, 6); } },
  folder() { cut(-60, -40, 50, 20, 6, C.sunD, 0, .2, 0, 0); cut(-60, -28, 120, 76, 8, C.sun, 0, .2, 0, 0); g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(-40, -6, 80, 7); g().fillRect(-40, 12, 56, 7); },
  headset() { g().strokeStyle = C.ink; g().lineWidth = 9; g().lineCap = 'round'; g().beginPath(); g().arc(0, 6, 40, Math.PI, 0); g().stroke(); cut(-52, 0, 24, 40, 9, C.plum, 0, .2, 0, 0); cut(28, 0, 24, 40, 9, C.plum, 0, .2, 0, 0); g().lineWidth = 5; g().beginPath(); g().moveTo(-40, 34); g().quadraticCurveTo(-30, 56, 0, 54); g().stroke(); },
  booklet() { cut(-44, -54, 88, 108, 8, C.blue, 0, .3, 0, 0); blob(0, -10, 22, 22, C.blueL, 0, 0, 0); g().fillStyle = 'rgba(255,251,241,.7)'; g().fillRect(-26, 26, 52, 6); },
};
function sunflower(x, y, h, s, k, t) { cut(x - 6, y - h, 12, h, 4, C.leafD, k, .4, 0, 0); for (const sd of [-1, 1]) { const lf = new Path2D(); lf.moveTo(x, y - h * .45); lf.quadraticCurveTo(x + sd * 80, y - h * .55, x + sd * 110, y - h * .42); lf.quadraticCurveTo(x + sd * 60, y - h * .38, x, y - h * .45); P.cutPath(lf, C.leaf, .4, 0); }
  g().save(); g().translate(x, y - h); g().rotate(Math.sin(t * .9 + k) * .06); g().scale(s, s); for (let i = 0; i < 14; i++) { g().save(); g().rotate(i / 14 * 6.283); blob(0, -62, 18, 38, i % 2 ? C.sun : '#F6C64E', k + i, .3, 0); g().restore(); } blob(0, 0, 40, 40, C.soilD, k + 20, .4, 0); g().restore(); }
const flowerPath = () => { const p = new Path2D(); for (let i = 0; i <= 64; i++) { const a = i / 64 * 6.2832, r = 70 + 22 * Math.cos(a * 7); i ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); return p; };
function bed(x, y, w, k, t, rows = 3, col = C.leaf) { cut(x, y - 40, w, 70, 14, C.soil, k, .8); for (let i = 0; i < w / 60; i++) { const sx = x + 30 + i * 60, sw = Math.sin(t * 1.2 + i + k) * .08; g().save(); g().translate(sx, y - 40); g().rotate(sw); for (let j = 0; j < rows; j++) { const lf = new Path2D(); lf.moveTo(0, 0); lf.quadraticCurveTo(-30 + j * 30, -40, -16 + j * 16, -70 - (i % 2) * 14); lf.quadraticCurveTo(-4 + j * 8, -34, 0, 0); P.cutPath(lf, j % 2 ? C.leafL : col, .3, 0); } g().restore(); } }

// ───────── 0. the garden gate in the morning: neighbours arrive; three kinds of help appear over the gate
const FLOWER = { x: 400, y: -900 };
const gateCam = glide('gate', [-30, -115, 1.0], [20, -125, 1.06]);
function gateScene(t) {
  const cam = gateCam(t);
  P.ground(cam, C.sky, .5); layer(g(), cam, W, FY, .5);
  blob(-360, -2000, 120, 120, '#FFE3A0', 1, .2, 0); for (let i = 0; i < 4; i++) blob(-1200 + i * 700 + t * 8, -1800 + (i % 2) * 120, 160, 50, '#FFF6E4', 2 + i, .2, 0);
  layer(g(), cam, W, FY, .8);
  // the neighbourhood centre behind the garden: a plain house, no sign or emblem
  band(-4000, -900, 8000, 3000, '#CDE0B0', .35); for (let i = 0; i < 6; i++) blob(-1100 + i * 420, -880, 260, 120, i % 2 ? C.leafD : C.leaf, 10 + i, .4, .2);
  cut(120, -1250, 520, 380, 10, C.teal, 20, 1); const rf = new Path2D(); rf.moveTo(90, -1250); rf.lineTo(380, -1430); rf.lineTo(670, -1250); rf.closePath(); P.cutPath(rf, C.coralD, .6, .2); cut(340, -1060, 90, 190, 8, C.woodD, 21, .4); cut(170, -1180, 110, 90, 8, '#FFF1C8', 22, .2); cut(480, -1180, 110, 90, 8, '#FFF1C8', 23, .2);
  layer(g(), cam, W, FY, 1);
  band(-4000, -640, 8000, 3000, '#BFD69A', .35);
  const path = new Path2D(); path.moveTo(-200, 300); path.lineTo(-90, -640); path.lineTo(60, -640); path.lineTo(240, 300); path.closePath(); P.cutPath(path, '#EAD9B6', .3, .2);
  bed(-620, -420, 360, 30, t); bed(260, -420, 380, 40, t, 3, C.leafD);
  // the gate arch with a blank plank and climbing roses
  for (const x of [-480, -160]) cut(x - 18, -880, 36, 880, 8, C.wood, 50 + x, 1);
  const ar = new Path2D(); ar.moveTo(-500, -860); ar.quadraticCurveTo(-320, -1010, -140, -860); ar.lineTo(-140, -830); ar.quadraticCurveTo(-320, -970, -500, -830); ar.closePath(); P.cutPath(ar, C.woodD, .8, .2);
  for (let i = 0; i < 12; i++) blob(-490 + (i % 6) * 70, -840 - Math.sin((i % 6) / 5 * Math.PI) * 110 + (i > 5 ? 40 : 0), 22, 18, i % 3 ? C.leaf : C.rose, 60 + i, .3, 0);
  // three cards over the garden: classes, case management, interpreter coordination
  [[-330, wt('m1', 10), ICON.book], [-80, wt('m1', 12), ICON.folder], [170, wt('m1', 15), ICON.headset]].forEach(([x, t0, ic], i) => card(x, -1020, SPR.card(t, t0 - .25) * .7, C.white, 70 + i, ic, (i - 1) * .05));
  sunflower(FLOWER.x, 0, 900, 1, 80, t); sunflower(520, 20, 700, .8, 90, t);
  // neighbours come in through the gate; the student greets them in their own marks
  // she walks in first and explains what she needs (her own marks); the student answers in the same marks and she smiles
  const inA = SPR.body(t, .4), inB = SPR.body(t, 1.0), wIn = eio(seg(t, .2, 1.5));
  extra(lerp(-760, -410, clamp(inA)), 0, .8, 5, C.plum, t, .5, { glasses: true, nod: t > wt('m1', 6) && t < wt('m1', 9) ? 1 : 0 });
  const nb = person('neighbour', { x: lerp(-640, -200, wIn), y: 0, s: .88, turn: .4, gaze: t < wt('m1', 5) ? [.8, -.2] : [.9, -.1], walk: { ph: t * 9, amt: wIn > 0 && wIn < 1 ? .7 : 0 },
    talk: talking(t, wt('m1', 1) - .1, wt('m1', 4) + .2), expr: states(t, [[0, 'neutral'], [wt('m1', 1), 'curious'], [wt('m1', 6), 'pleased']]),
    armL: 'rest', armR: states(t, [[0, 'rest'], [wt('m1', 1), 'open'], [wt('m1', 4) + .2, 'present'], [wt('m1', 8), 'rest']]), noShadow: true }, t);
  P.child(lerp(-660, -380, clamp(inB)), 0, .82, SKIN[2], C.blue, 7, t, .6);
  says(nb, SPR.card(t, wt('m1', 1) - .2) * (1 - seg(t, wt('m1', 5), wt('m1', 5) + .3)) * .75, 'loop', C.plum, 1);
  const gs = person('student', { x: 220, y: 0, s: .94, turn: -.4, gaze: [-.8, -.2], talk: t > wt('m1', 5) && t < wt('m1', 8) ? (Math.sin(t * 19) * .5 + .5) * .6 : 0, expr: states(t, [[0, 'pleased'], [wt('m1', 6), 'neutral'], [wt('m1', 10), 'pleased']]), armL: states(t, [[0, 'wave'], [VO.m1 + .4, 'open'], [wt('m1', 9), 'rest']]), armR: 'rest', noShadow: true }, t);
  says(gs, SPR.card(t, wt('m1', 5) - .1) * (1 - seg(t, wt('m1', 9), wt('m1', 9) + .3)) * .75, 'loop', C.teal, -1);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 130, 8000, 2400, '#A8C487', .35); for (let i = 0; i < 9; i++) blob(-660 + i * 170, 170, 90, 50, i % 2 ? C.leafD : C.leaf, 100 + i, .5, .1); P.plant(-520, 180, 1, 110, C.coral, C.leaf, C.leafD); cut(380, 80, 200, 90, 20, C.blue, 111, 1);
  return cam;
}

// ───────── 1. classes under the vine pergola: English and a citizenship class at one board
const pergolaCam = glide('pergola', [20, -115, 1.08], [-20, -110, 1.03]);
function pergolaScene(t) {
  const cam = pergolaCam(t);
  P.ground(cam, '#F7E2B8', .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 2600, '#E7EFCF', .35); band(-4000, -600, 8000, 3000, '#C9D9A6', .35);
  // the pergola's beams with hanging vines that sway
  cut(-700, -1080, 1400, 40, 10, C.woodD, 200, 1); for (let i = 0; i < 8; i++) cut(-640 + i * 180, -1110, 30, 100, 6, C.wood, 201 + i, .6);
  for (const x of [-560, 560]) cut(x - 20, -1060, 40, 1060, 8, C.wood, 210 + x, 1);
  for (let i = 0; i < 14; i++) { const x = -600 + i * 90, L = 120 + h1(i) * 160, sw = Math.sin(t * 1.1 + i) * 8; for (let j = 0; j < 4; j++) blob(x + sw * j / 3, -1040 + j * L / 4, 18, 14, j % 2 ? C.leaf : C.leafL, 220 + i * 4 + j, .2, 0); }
  // the board: marks for the English class, a booklet for the citizenship class on its word
  cut(120, -900, 380, 300, 12, C.white, 240, 1); cut(300, -600, 16, 600, 6, C.woodD, 241, .6); marks('block', 160, -850, 200, 3, 'rgba(43,34,56,.5)', 40);
  const bk = SPR.card(t, wt('m2', 4) - .25); if (bk > 0) { g().save(); g().translate(420, -770); g().scale(bk * .9, bk * .9); ICON.booklet(); g().restore(); }
  for (let i = 0; i < 3; i++) if (t > wt('m2', 1) + i * .35) blob(170 + i * 70, -660, 12, 12, [C.coral, C.teal, C.sun][i], 0, .2, 0);
  // learners of different ages on benches, notebooks open
  extra(-420, -60, .78, 0, C.teal, t, .6, { nod: t > wt('m2', 2) ? .6 : 0 }); extra(-230, -60, .78, 5, C.rust, t, .6, { glasses: true }); extra(-40, -60, .78, 3, C.blue, t, .5, { hair: 'long' });
  cut(-540, -120, 600, 40, 10, C.woodD, 250, 1); for (const x of [-420, -230, -40]) P.sheet(x + 20, -140, 90, 40, .1, 1, 251 + x, 2, 1);
  person('mentor', { x: 300, y: 10, s: .9, turn: -.35, gaze: t < wt('m2', 3) ? [-.7, -.2] : [.6, -.7], talk: t > VO.m2 && t < VEND('m2') ? (Math.sin(t * 18) * .5 + .5) * .5 : 0, expr: states(t, [[0, 'pleased'], [wt('m2', 3), 'curious']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('m2', 1), 'open'], [wt('m2', 4), 'point']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-700, 40, 900, 60, 14, C.wood, 260, 1.2); for (const x of [-600, -100]) cut(x, 100, 40, 200, 8, C.woodD, 261 + x, .8); P.plant(460, 160, 1, 265, C.sun, C.leaf, C.leafD);
  return cam;
}

// ───────── 2. the potting shed: one client's case, the volunteer roster, an interpreter booked
const shedCam = glide('shed', [-20, -110, 1.03], [25, -120, 1.08]);
function shedScene(t) {
  const cam = shedCam(t);
  P.ground(cam, '#C9A27A', .5); layer(g(), cam, W, FY, 1);
  for (let i = -10; i < 10; i++) cut(i * 120, -3200, 112, 3200, 4, i % 2 ? '#C9A27A' : '#BF9670', 0, .4, 0, 0);
  band(-4000, -40, 8000, 2400, '#8A6A50', .4);
  // shelves of pots, a window of the garden
  cut(-560, -1080, 300, 260, 10, C.woodD, 300, .9); band(-544, -1064, 268, 228, '#D7EBC4', .2); for (let i = 0; i < 4; i++) blob(-500 + i * 70, -860, 40, 50, C.leaf, 301 + i, .2, 0);
  for (let r = 0; r < 2; r++) { cut(-560, -760 + r * 150, 300, 16, 4, C.woodD, 310 + r, .6); for (let i = 0; i < 4; i++) cut(-540 + i * 72, -820 + r * 150, 50, 60, 10, C.rust, 312 + r * 4 + i, .4); }
  // the roster: a week of slots; volunteer tokens drop in on "coordinate volunteers", an interpreter token on "arrange interpreters"
  cut(60, -1080, 460, 330, 12, '#E9D8B4', 320, 1);
  for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) cut(90 + c * 84, -1040 + r * 96, 70, 80, 8, '#F7EEDC', 0, .2, 0, 0);
  const vol = seg(t, wt('m2', 9) - .2, wt('m2', 10) + .6), slots = [[0, 0], [2, 1], [4, 0], [1, 2], [3, 2]];
  slots.forEach(([c, r], i) => { if (vol * 5 > i) { const dy = (1 - clamp((vol * 5 - i) * 2)) * -60; blob(125 + c * 84, -1000 + r * 96 + dy, 26, 26, [C.coral, C.teal, C.sun, C.plum, C.blue][i], 330 + i, .4, 0); blob(125 + c * 84, -1004 + r * 96 + dy, 12, 12, SKIN[i], 0, 0, 0); } });
  const ip = SPR.card(t, wt('m2', 12) - .2); if (ip > 0) { g().save(); g().translate(125 + 3 * 84, -1000 + 96); g().scale(ip * .55, ip * .55); blob(0, 0, 56, 56, C.white, 340, .4, 0); ICON.headset(); g().restore(); }
  // the case desk: the student and her client, one folder between them that fills and ticks
  person('student', { x: -330, y: -20, s: .88, sit: 1, turn: .4, gaze: t < wt('m2', 9) ? [.8, .1] : [.5, -.8], expr: states(t, [[0, 'neutral'], [wt('m2', 7), 'curious'], [wt('m2', 12), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'type'], [wt('m2', 9), 'point'], [VEND('m2'), 'rest']]), noShadow: true }, t);
  // the client explains her case; each point she makes is written into the folder and ticked
  const cl = person('neighbour', { x: 140, y: -20, s: .86, sit: 1, turn: -.4, gaze: t < wt('m2', 10) ? [-.8, -.1] : [-.5, -.7],
    talk: talking(t, wt('m2', 6) - .2, wt('m2', 9)), expr: states(t, [[0, 'neutral'], [wt('m2', 6), 'curious'], [wt('m2', 9), 'neutral'], [wt('m2', 12), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m2', 6) - .2, 'open'], [wt('m2', 9), 'rest']]), armR: 'rest', noShadow: true }, t);
  says(cl, SPR.card(t, wt('m2', 6) - .3) * (1 - seg(t, wt('m2', 9), wt('m2', 9) + .3)) * .72, 'loop', C.plum, -1);
  cut(-460, -160, 780, 30, 10, C.woodD, 350, 1.1); cut(-440, -130, 740, 130, 6, C.wood, 351, .6);
  const f = seg(t, wt('m2', 6), wt('m2', 8) + .4); g().save(); g().translate(-110, -192); cut(-90, -26, 180, 52, 6, C.sun, 352, .5); g().fillStyle = 'rgba(43,34,56,.4)'; for (let i = 0; i < 3; i++) if (f * 3 > i) { g().fillRect(-70, -14 + i * 12, 90, 5); check(50, -10 + i * 12, .3); } g().restore();
  layer(g(), cam, W, FY, 1.3);
  cut(-700, 120, 1400, 40, 10, C.woodD, 360, 1.1); for (let i = 0; i < 5; i++) cut(-560 + i * 260, 30, 110, 110, 16, i % 2 ? C.rust : C.coralD, 361 + i, 1); for (let i = 0; i < 5; i++) blob(-505 + i * 260, 10, 60, 50, C.leaf, 370 + i, .4, 0);
  return cam;
}

// ───────── 3. the garden fence: one notice posted in many kinds of marks; each neighbour reads their own
const NOTE_K = ['wave', 'dot', 'tick', 'loop', 'block'];
const fenceCam = glide('fence', [30, -120, 1.07], [-30, -115, 1.02]);
function fenceScene(t) {
  const cam = fenceCam(t);
  P.ground(cam, C.skyB, .5); layer(g(), cam, W, FY, .7);
  band(-5000, -1300, 10000, 4000, '#BCD49A', .35); for (let i = 0; i < 9; i++) blob(-1500 + i * 380, -1280, 240, 130, i % 2 ? C.leaf : C.leafD, 400 + i, .3, .2);
  layer(g(), cam, W, FY, 1);
  band(-4000, -560, 8000, 3000, '#CFE0A8', .35);
  // the fence
  for (let i = -8; i < 9; i++) { cut(i * 90 - 34, -1020, 68, 1000, 6, i % 2 ? '#E8D1A8' : '#E0C79C', 410 + i, .7); const tp = new Path2D(); tp.moveTo(i * 90 - 34, -1020); tp.lineTo(i * 90, -1060); tp.lineTo(i * 90 + 34, -1020); tp.closePath(); P.cutPath(tp, '#E0C79C', .4, 0); }
  cut(-800, -900, 1600, 26, 6, C.woodD, 430, .6); cut(-800, -260, 1600, 26, 6, C.woodD, 431, .6);
  // five copies of one notice: the same picture (a house, a clock), the text in five kinds of marks
  const ps = seg(t, VO.m3 - .2, wt('m3', 7) + .2);
  NOTE_K.forEach((k, i) => { if (ps * 5 <= i) return; const x = -440 + i * 220, y = -760 + (i % 2) * 70, r = (h1(i) - .5) * .1; const s = clamp((ps * 5 - i) * 2);
    g().save(); g().translate(x, y); g().rotate(r); g().scale(s, s); cut(-90, -110, 180, 220, 8, C.white, 440 + i, .7); cut(-60, -86, 50, 40, 4, C.teal, 0, 0, 0, 0); const hp = new Path2D(); hp.moveTo(-66, -86); hp.lineTo(-35, -110); hp.lineTo(-4, -86); hp.closePath(); g().fillStyle = C.coralD; g().fill(hp);
    blob(42, -66, 26, 26, C.sun, 0, 0, 0); g().strokeStyle = C.ink; g().lineWidth = 4; g().beginPath(); g().moveTo(42, -66); g().lineTo(42, -82); g().moveTo(42, -66); g().lineTo(54, -60); g().stroke(); marks(k, -66, -10, 132, 4, 'rgba(43,34,56,.6)', 28); g().restore(); P.pin(x, y - 100, [ACC.R, C.teal, C.sun, C.plum, C.blue][i]); });
  // the neighbours each read their own copy and nod; checks on "understand"
  // she finds her own copy (the loop marks), points to it and tells the coordinator; he answers in the same marks
  const und = wt('m3', 13) - .2, ask = wt('m3', 6), rep = wt('m3', 8);
  extra(-410, -20, .78, 1, C.blue, t, .2, { nod: t > und ? 1 : 0 }); extra(-200, -20, .78, 6, C.rust, t, .2, { glasses: true, nod: t > und + .2 ? 1 : 0 });
  for (const [x, d] of [[-410, 0], [-200, .2]]) check(x + 70, -480, SPR.card(t, und + d) * .8);
  const fn = person('neighbour', { x: 110, y: -10, s: .88, turn: t < ask ? 0 : .35, gaze: t < ask ? [.3, -1] : [.9, -.2],
    talk: talking(t, ask, rep), expr: states(t, [[0, 'curious'], [ask, 'neutral'], [und, 'pleased']]),
    armL: 'rest', armR: states(t, [[0, 'rest'], [wt('m3', 3), 'raise'], [ask, 'open'], [rep + .3, 'rest']]), noShadow: true }, t);
  says(fn, SPR.card(t, ask - .1) * (1 - seg(t, rep - .1, rep + .2)) * .88, 'loop', C.plum, 1);
  check(fn.head[0] - 100, fn.head[1] - 60, SPR.card(t, und + .4) * .8);
  const co = person('colleague', { x: 370, y: 10, s: .92, turn: -.35, gaze: t < wt('m3', 7) ? [-.6, -.7] : [-.7, -.1], talk: talking(t, rep, und + .1, .5), expr: states(t, [[0, 'neutral'], [wt('m3', 13), 'pleased']]), armL: states(t, [[0, 'rest'], [VO.m3, 'raise'], [wt('m3', 7), 'rest'], [rep, 'open'], [und + .3, 'rest']]), armR: 'hold', prop: { type: 'paper', hand: 'R' }, noShadow: true }, t);
  says(co, SPR.card(t, rep + .1) * (1 - seg(t, und + .3, und + .6)) * .88, 'loop', C.teal, -1);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 140, 8000, 2400, '#A8C487', .35); bed(-700, 230, 600, 450, t); bed(160, 230, 560, 460, t, 3, C.leafD); P.plant(560, 170, .9, 470, C.teal, C.leaf, C.leafD);
  return cam;
}

// ───────── 4. the harvest table: a bachelor's degree for most roles; a shared community language often decides
const harvestCam = glide('harvest', [-20, -120, 1.02], [20, -112, 1.08]);
function harvestScene(t) {
  const cam = harvestCam(t);
  P.ground(cam, '#F6D9A8', .5); layer(g(), cam, W, FY, .7);
  band(-5000, -5000, 10000, 3800, '#F4C98E', .3); blob(380, -1700, 140, 140, '#FFE0A0', 500, .2, 0);
  band(-5000, -1200, 10000, 4000, '#C9D59A', .35); for (let i = 0; i < 8; i++) blob(-1400 + i * 400, -1190, 230, 110, i % 2 ? '#A6B86A' : '#8EA85C', 501 + i, .3, .2);
  layer(g(), cam, W, FY, 1);
  band(-4000, -560, 8000, 3000, '#D8D49E', .35);
  // string lights between two poles
  for (const x of [-560, 560]) cut(x - 12, -1060, 24, 1060, 6, C.woodD, 510 + x, .8);
  g().strokeStyle = C.woodD; g().lineWidth = 3; g().beginPath(); g().moveTo(-560, -1040); g().quadraticCurveTo(0, -900, 560, -1040); g().stroke();
  for (let i = 0; i < 11; i++) { const u = i / 10, x = lerp(-560, 560, u), y = -1040 + 4 * 140 * u * (1 - u) * .5 * 2 - 0; blob(x, y + 16 - (1 - Math.pow(2 * u - 1, 2)) * -0, 12, 14, (i + Math.floor(t * 3)) % 3 ? '#FFE8A0' : '#FFF6D0', 0, .2, 0); }
  // the degree card, then two role cards ticked
  card(-330, -760, SPR.card(t, wt('m4', 1) - .25) * .68, C.white, 520, () => { cut(-70, -24, 140, 48, 24, '#FFF6DE', 0, .3, 0, 0); cut(-10, -26, 20, 52, 3, ACC.R, 0, 0, 0, 0); });
  card(-110, -760, SPR.card(t, wt('m4', 7) - .25) * .68, C.white, 521, ICON.folder, .04);
  card(110, -760, SPR.card(t, wt('m4', 9) - .25) * .68, C.white, 522, () => { for (let i = 0; i < 3; i++) { blob(-40 + i * 40, -10, 18, 18, SKIN[i * 2], 0, 0, 0); blob(-40 + i * 40, 30, 22, 16, [C.coral, C.teal, C.sun][i], 0, 0, 0); } }, -.04);
  for (const [x, w] of [[-330, 4], [-110, 10], [110, 10]]) check(x + 50, -820, SPR.card(t, wt('m4', w) + .2) * .6);
  // the community language: she and an elder speak in the same marks; a ribbon of matching marks joins them
  // the elder speaks first, in the community language; the student answers in the same marks
  const e0 = wt('m4', 13) - .2, e1 = wt('m4', 15);
  const el = person('elder', { x: -360, y: -10, s: .86, turn: .4, gaze: [.9, -.2], talk: talking(t, e0, e1 + .1, .55),
    expr: states(t, [[0, 'neutral'], [e0, 'curious'], [wt('m4', 16), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [e0, 'open'], [wt('m4', 17), 'rest']]), noShadow: true }, t);
  says(el, SPR.card(t, wt('m4', 13) - .25) * .85, 'tick', C.coralD, 1); bubble(250, -500, SPR.card(t, wt('m4', 15) - .1) * .7, 'tick', C.white, 1, C.coralD);
  const dc = SPR.card(t, wt('m4', 17) - .2); if (dc > 0) { g().save(); g().translate(40, -600); g().scale(dc, dc); blob(0, 0, 40, 40, C.white, 530, .5, 0); check(0, 0, .9, ACC.R); g().restore(); }
  person('student', { x: 350, y: 0, s: .92, turn: -.4, gaze: t < wt('m4', 12) ? [-.4, -.8] : [-.8, -.1], talk: t > wt('m4', 15) && t < VEND('m4') ? (Math.sin(t * 19) * .5 + .5) * .6 : 0, expr: states(t, [[0, 'curious'], [wt('m4', 5), 'neutral'], [wt('m4', 16), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('m4', 15), 'open']]), armR: 'rest', noShadow: true }, t);
  person('mentor', { x: -20, y: -60, s: .82, turn: .1, gaze: [.3, -.6], expr: states(t, [[0, 'neutral'], [wt('m4', 3), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('m4', 1), 'present'], [wt('m4', 6), 'rest']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  // the harvest table in front, with baskets of produce
  cut(-640, 40, 1280, 40, 12, C.woodD, 540, 1.2); cut(-620, 80, 1240, 500, 6, C.wood, 541, .6);
  for (const [x, col] of [[-420, C.coral], [-120, C.sun], [200, C.leaf], [460, C.plum]]) { blob(x, 10, 110, 50, C.soilD, 550 + x, .6, 0); for (let i = 0; i < 5; i++) blob(x - 60 + i * 30, -20 - (i % 2) * 16, 26, 24, col, 560 + x + i, .4, 0); }
  return cam;
}

// ───────── 5. the catch: an autumn wind; a nearly empty coin jar, seedlings under a shaking umbrella, a weathervane that turns
const stormCam = glide('storm', [20, -120, 1.04], [-25, -112, 1.09], .9);
function stormScene(t) {
  const cam = stormCam(t);
  P.ground(cam, C.storm, .5); layer(g(), cam, W, FY, .6);
  band(-5000, -5000, 10000, 3800, '#9497AC', .3); for (let i = 0; i < 5; i++) blob(-1400 + ((i * 700 + t * 90) % 3500), -1900 + (i % 2) * 160, 320, 90, '#B3B5C6', 600 + i, .3, 0);
  band(-5000, -1150, 10000, 4000, '#A8A86E', .35);
  layer(g(), cam, W, FY, 1);
  band(-4000, -560, 8000, 3000, '#B8A66E', .35);
  // the shed and its weathervane: it swings round on "follows federal policy"
  cut(80, -1000, 480, 440, 10, '#8C6A4E', 610, 1); const rf = new Path2D(); rf.moveTo(50, -1000); rf.lineTo(320, -1140); rf.lineTo(590, -1000); rf.closePath(); P.cutPath(rf, C.stormD, .6, .2);
  cut(316, -1300, 10, 170, 3, C.ink, 611, .3); const va = lerp(.3, 3.4, eio(seg(t, wt('m5', 11) - .3, wt('m5', 13) + .3))) + Math.sin(t * 5) * .12;
  g().save(); g().translate(321, -1290); g().scale(Math.cos(va), 1); const ar = new Path2D(); ar.moveTo(-90, -10); ar.lineTo(60, -10); ar.lineTo(60, -26); ar.lineTo(96, 0); ar.lineTo(60, 26); ar.lineTo(60, 10); ar.lineTo(-90, 10); ar.closePath(); P.cutPath(ar, C.ink, .3, 0); g().restore();
  // the coin jar on the sill: two coins on "the pay is low"
  cut(120, -760, 200, 16, 4, C.woodD, 620, .5); const jr = SPR.card(t, wt('m5', 3) - .25);
  if (jr > 0) { g().save(); g().translate(220, -770); g().scale(jr, jr); cut(-50, -120, 100, 120, 20, 'rgba(225,235,245,.55)', 621, .4); cut(-56, -130, 112, 20, 8, C.plumL, 622, .3); cut(-36, -26, 72, 14, 6, C.sun, 0, .2, 0, 0); cut(-30, -40, 60, 14, 6, C.sunD, 0, .2, 0, 0); g().restore(); }
  // seedlings under an umbrella that shakes on "fragile"
  bed(-520, -220, 340, 630, t * 3, 2, C.leafL); const fr = t > wt('m5', 8) - .2 ? Math.sin(t * 24) * .1 * clamp((t - wt('m5', 8)) * 3) : 0;
  const su = person('student', { x: -240, y: 0, s: .92, turn: -.3, gaze: t < wt('m5', 11) ? [-.6, -.6] : [.8, -.9], expr: states(t, [[0, 'neutral'], [wt('m5', 4), 'unsure']]), armL: 'raise', armR: 'rest', lean: -.06, noShadow: true }, t);
  g().save(); g().translate(su.handL[0] - 20, su.handL[1] - 200); g().rotate(-.15 + fr); const um = new Path2D(); um.moveTo(-170, 0); um.quadraticCurveTo(0, -150, 170, 0); for (let i = 0; i < 4; i++) um.quadraticCurveTo(170 - 85 * i - 42, -30, 170 - 85 * (i + 1), 0); um.closePath(); P.cutPath(um, C.coral, .7, .2); cut(-4, -20, 8, 230, 3, C.ink, 0, 0, 0, 0); g().restore();
  person('mentor', { x: 420, y: 10, s: .9, turn: -.35, gaze: [-.5, -.6], expr: states(t, [[0, 'unsure']]), armL: 'hold', prop: { type: 'paper', hand: 'L' }, armR: 'rest', lean: -.05, noShadow: true }, t);
  // leaves blowing across
  for (let i = 0; i < 26; i++) { const x = ((h1(i) * 1800 + t * (420 + h1(i + 3) * 300)) % 1800) - 900, y = -1100 + h1(i + 7) * 1100 + Math.sin(t * 3 + i) * 40; g().save(); g().translate(x, y); g().rotate(t * 4 + i); g().fillStyle = [C.rust, C.ochre, C.coralD, C.sun][i % 4]; g().beginPath(); g().ellipse(0, 0, 18, 9, 0, 0, 6.3); g().fill(); g().restore(); }
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 140, 8000, 2400, '#9C8E5A', .35); for (let i = 0; i < 8; i++) { const x = -640 + i * 180, sw = Math.sin(t * 3 + i) * 30; const gr = new Path2D(); gr.moveTo(x - 40, 200); gr.quadraticCurveTo(x + sw, 60, x + 16 + sw * 1.3, 0); gr.quadraticCurveTo(x + 10, 80, x + 30, 200); gr.closePath(); P.cutPath(gr, i % 2 ? '#8A8A4A' : '#6E7A3E', .4, 0); }
  return cam;
}

// ───────── 6. the porch hat rack: one person, several jobs; a grant arrives and waters the garden
const HATS = [[C.teal, ICON.book], [C.sun, ICON.folder], [C.coral, null], [C.plum, ICON.headset]];
const porchCam = glide('porch', [-25, -115, 1.08], [25, -120, 1.02]);
function porchScene(t) {
  const cam = porchCam(t);
  P.ground(cam, '#F3E3C4', .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#E9D3A8', .35); for (let i = -12; i < 12; i++) cut(i * 110, -3200, 6, 3200, 0, 'rgba(110,68,40,.15)', 0, 0, 0, 0);
  band(-4000, -40, 8000, 2400, '#A8805A', .4);
  // the hat rack: four hats, each with its icon pin
  cut(-520, -1000, 22, 1000, 6, C.woodD, 700, .8); cut(-600, -1010, 180, 24, 8, C.woodD, 701, .6);
  const swap = seg(t, wt('m6', 4) - .1, wt('m6', 11) + .1), cur = t < wt('m6', 4) - .1 ? -1 : Math.min(3, Math.floor(swap * 4));
  HATS.forEach(([col], i) => { if (i === cur) return; const x = -600 + (i % 2) * 160, y = -980 + Math.floor(i / 2) * 150; hat(x + 10, y + 40, .7, i); });
  // the envelope of grant money: it drops on "grants" and pours into a watering can over the bed
  const ev = SPR.card(t, wt('m6', 17) - .3), pour = seg(t, wt('m6', 18), VEND('m6') + .4);
  if (ev > 0 && pour < .15) { g().save(); g().translate(lerp(600, 260, clamp(ev)), lerp(-1100, -800, clamp(ev))); g().rotate(.1); cut(-80, -50, 160, 100, 8, C.white, 710, .7); const fl = new Path2D(); fl.moveTo(-80, -50); fl.lineTo(0, 10); fl.lineTo(80, -50); g().strokeStyle = 'rgba(43,34,56,.4)'; g().lineWidth = 4; g().stroke(fl); blob(0, 10, 16, 16, ACC.R, 711, .2, 0); g().restore(); }
  
    bed(-10, -150, 260, 730, t, 3, pour > .3 ? C.leafL : C.leaf);
  // the student, wearing each hat in turn
  const a = person('student', { x: -250, y: 0, s: .94, turn: .2, gaze: cur < 0 ? [-.4, -.6] : [.3, -.3], expr: states(t, [[0, 'curious'], [wt('m6', 5), 'pleased'], [wt('m6', 11), 'neutral'], [wt('m6', 18), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('m6', 4), 'raise'], [wt('m6', 12), 'rest']]), armR: 'rest', noShadow: true }, t);
  if (cur >= 0) hat(a.top[0], a.top[1] + 54, .94, cur, (t - (wt('m6', 4) + cur * (wt('m6', 11) - wt('m6', 4)) / 4)));
  const ca = person('colleague', { x: 420, y: 0, s: .92, turn: -.4, gaze: t < wt('m6', 15) ? [-.8, -.2] : [-.6, .4], expr: states(t, [[0, 'neutral'], [wt('m6', 8), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('m6', 17), 'present']]), armR: 'rest', noShadow: true }, t);
  { const tilt = -.5 * clamp(pour * 3); g().save(); g().translate(ca.handL[0] - 60, ca.handL[1] + 40); g().rotate(tilt); cut(-90, -70, 180, 140, 30, C.blue, 720, 1); cut(70, -110, 80, 20, 8, C.blue, 721, .6); g().save(); g().translate(-80, -40); g().rotate(-.5); cut(-150, -10, 150, 20, 8, C.blue, 722, .6); g().restore(); g().restore();
    if (pour > .1) for (let i = 0; i < 10; i++) { const u = (t * 2 + i / 10) % 1, sx = ca.handL[0] - 60 - 210; blob(sx - u * 30 - (i % 3) * 10, ca.handL[1] - 10 + u * 300, 5, 9, '#9FD0E8', 0, 0, 0); } }
  layer(g(), cam, W, FY, 1.3);
  cut(-700, 110, 1400, 36, 10, C.woodD, 740, 1.1); for (let i = 0; i < 8; i++) cut(-660 + i * 180, 140, 26, 300, 8, C.wood, 741 + i, .8); P.plant(520, 170, 1, 760, C.coral, C.leaf, C.leafD); P.mug(-480, 110, .9, C.teal, 761);
  return cam;
}
// a cap with an icon pin (0 classes, 1 cases, 2 volunteers, 3 interpreters); dt>0 makes it bounce as it lands
function hat(x, y, s, i, dt = 1) {
  const [col, ic] = HATS[i], b = dt < .3 ? Math.sin(dt / .3 * Math.PI) * -24 : 0;
  g().save(); g().translate(x, y + b); g().scale(s, s); const p = new Path2D(); p.moveTo(-90, 0); p.quadraticCurveTo(-90, -110, 0, -110); p.quadraticCurveTo(90, -110, 90, 0); p.closePath(); P.cutPath(p, col, .6, .2); cut(-110, -12, 220, 24, 12, col, 0, .4, 0, 0);
  blob(0, -56, 34, 34, C.white, 0, .2, 0); g().save(); g().translate(0, -56); g().scale(.42, .42); if (ic) ic(); else { for (let k = 0; k < 3; k++) blob(-40 + k * 40, 0, 18, 18, SKIN[k * 2], 0, 0, 0); } g().restore(); g().restore();
}

// ───────── 7. first steps: a year of weekly visits round the garden tree; then a grant-writing workshop card
const yearCam = glide('year', [20, -118, 1.07], [-20, -130, 1.0]);
function yearScene(t) {
  const cam = yearCam(t);
  const yr = seg(t, wt('m7', 2) - .2, wt('m7', 10) + .4), season = yr * 4;
  const sky = ['#FBE7C2', '#CFE8F2', '#F4C98E', '#D9DEE8', '#FBE7C2'], gr = ['#C9DCA0', '#A9CC7E', '#D8C27E', '#E4E6EA', '#C9DCA0'];
  const si = Math.min(3, Math.floor(season)), sf = season - si, mix = (a, b, u) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = [16, 8, 0].map(s => Math.round(lerp(pa >> s & 255, pb >> s & 255, u))); return `rgb(${c[0]},${c[1]},${c[2]})`; };
  P.ground(cam, mix(sky[si], sky[si + 1], sf), .5); layer(g(), cam, W, FY, 1);
  band(-4000, -560, 8000, 3000, mix(gr[si], gr[si + 1], sf), .35);
  // the end title's note sits over the tree's crown and the ring of weeks, so both clear before the title fades in
  const endFade = 1 - eo(seg(t, VEND(LAST) - .1, VEND(LAST) + .3));
  // the tree through the seasons
  cut(-40, -760, 80, 760, 16, C.woodD, 800, 1); for (const s of [-1, 1]) { g().save(); g().translate(0, -600); g().rotate(s * .6); cut(-12, -220, 24, 220, 8, C.woodD, 801, .6); g().restore(); }
  const crown = [C.rose, C.leaf, C.rust, null, C.rose];
  g().save(); g().globalAlpha = endFade;
  for (let i = 0; i < 10; i++) { const a = i / 9 * 6.283, x = i === 9 ? 0 : Math.cos(a) * 190, y = i === 9 ? -900 : -900 + Math.sin(a) * 110; const c0 = crown[si], c1 = crown[si + 1], amt = c0 && c1 ? 1 : c0 ? 1 - sf : c1 ? sf : 0; if (amt > .02) blob(x, y, 120 * amt, 90 * amt, c0 && c1 ? mix(c0, c1, sf) : (c0 || c1), 810 + i, .5, .2); }
  // a ring of 52 weeks round the tree, filling one dot a week
  for (let w = 0; w < 52; w++) { const a = -Math.PI / 2 + w / 52 * 6.283, x = Math.cos(a) * 330, y = -880 + Math.sin(a) * 250; blob(x, y, 11, 11, w < yr * 52 ? [C.rose, C.leaf, C.rust, '#9AA6C0'][Math.floor(w / 13)] : 'rgba(255,251,241,.75)', 0, .2, 0); }
  g().restore();
  if (si === 3) snowDots(t);
  // the grant-writing workshop card: a pencil writing on an envelope
  card(360, -640, SPR.card(t, wt('m7', 14) - .3) * .75, C.white, 830, () => { cut(-64, -40, 128, 80, 6, '#FFF6DE', 0, .3, 0, 0); const fl = new Path2D(); fl.moveTo(-64, -40); fl.lineTo(0, 6); fl.lineTo(64, -40); g().strokeStyle = 'rgba(43,34,56,.4)'; g().lineWidth = 4; g().stroke(fl); P.pencil(26, 34, -.7, .6); }, .05);
  // she arrives each week: a short walk in, a wave to the neighbours, a turn of the soil
  const wk = (yr * 52) % 1;
  person('student', { x: lerp(-380, -250, Math.sin(wk * Math.PI)), y: 0, s: .92, turn: .3, gaze: [.5, -.5], expr: states(t, [[0, 'pleased']]), walk: { ph: t * 9, amt: yr > 0 && yr < 1 ? .6 : 0 }, armL: states(t, [[0, 'rest'], [wt('m7', 2), 'wave'], [wt('m7', 11), 'rest'], [VEND(LAST) + .4, 'wave']]), armR: states(t, [[0, 'rest'], [wt('m7', 13), 'point'], [VEND(LAST), 'rest']]), noShadow: true }, t);
  // the elder waves back each week and has a word with her, in the marks they share
  const y0 = wt('m7', 4), y1 = wt('m7', 9);
  P.child(220, -10, .82, SKIN[2], C.blue, 9, t, -.4);
  const ye = person('elder', { x: 400, y: -10, s: .86, turn: -.4, gaze: [-.9, -.2], talk: talking(t, y0, y1, .55), expr: states(t, [[0, 'pleased'], [y0, 'curious'], [y1, 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m7', 2), 'wave'], [y0, 'open'], [y1 + .3, 'rest']]), armR: 'rest', noShadow: true }, t);
  says(ye, SPR.card(t, y0 - .15) * (1 - seg(t, y1, y1 + .3)) * .85 * endFade, 'tick', C.coralD, -1);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 140, 8000, 2400, '#B9C98E', .35); bed(-700, 240, 520, 850, t); bed(220, 240, 520, 860, t, 3, C.leafD); cut(-140, 160, 260, 70, 16, C.wood, 870, 1);
  return cam;
}
function snowDots(t) { g().fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 30; i++) { const x = h1(i) * 1400 - 700, y = ((h1(i + 4) * 1600 + t * 90) % 1600) - 1500; g().beginPath(); g().arc(x, y, 5, 0, 6.3); g().fill(); } }

// ───────── the silent opening title
function openTitle(t) {
  const out = eo(seg(t, VO.m1 - .5, VO.m1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['Immigrant services', 430, C.white, C.tealD, -.02, 82, -1], ['and language access', 560, C.ink, C.sun, .02, 70, 1]].forEach(([txt, y, ink, bg, rot, sz, dir], i) => {
    const s = SPR.card(t, .12 + i * .16); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 120 * dir;
    M.save(); M.translate(540, y + dy); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { gate: gateScene, pergola: pergolaScene, shed: shedScene, fence: fenceScene, harvest: harvestScene, storm: stormScene, porch: porchScene, year: yearScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'flower') { const c = gateCam(tr.t0); P.shapeIris(M, A, B, u, flowerPath, (FLOWER.x - c.x) * c.z + W / 2, (FLOWER.y - c.y) * c.z + FY, .8 * c.z, 16); }
    else if (tr.kind === 'tiles') P.tiles(M, A, B, u, 6, 10, true);
    else if (tr.kind === 'cube') P.cube(M, A, B, u, -1);
    else if (tr.kind === 'fold') P.fold(M, A, B, u);
    else if (tr.kind === 'gust') P.gust(M, A, B, u, 4);
    else if (tr.kind === 'clock') P.clockWipe(M, A, B, u);
    else if (tr.kind === 'roll') P.roll(M, A, B, u);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .2); P.grain(M, .2);
  if (!POSTER && t < VO.m1) openTitle(t);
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
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.tealD; M.fillText('PATHWAYS · SERVE', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Immigrant services', y0 + 140, C.white, C.tealD, -.03, 76], ['and language access', y0 + 262, C.ink, C.sun, .02, 64]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 32px Fraunces'; M.fillStyle = C.ink;
  ['In Hawaiʻi: Pacific Gateway Center runs immigrant', 'services and the Hawaiʻi Language Bank;', 'Hawaiʻi Literacy runs free adult English classes;', 'the state Office of Language Access trains', 'state and state-funded agencies.'].forEach((s, i) => M.fillText(s, 540, y0 + 390 + i * 46));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
for (let i = 0; i < 2; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: i ? .3 : -.3 });
EV.push({ t: VO.m1 - .5, type: 'title' }, { t: .4, type: 'step', pan: -.5 }, { t: 1.0, type: 'step', pan: -.4 });
EV.push({ t: wt('m1', 1) - .2, type: 'bubble', n: 2, pan: -.3 }, { t: wt('m1', 5) - .1, type: 'bubble', n: 2, pan: .3 });
for (const [w, pn] of [[10, -.4], [12, 0], [15, .3]]) EV.push({ t: wt('m1', w) - .25, type: 'pop', pan: pn });
EV.push({ t: TR[0].t0, type: 'grow', d: .75, pan: .3 });
EV.push({ t: wt('m2', 4) - .25, type: 'pop', pan: .4 });
EV.push({ t: TR[1].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('m2', 6), type: 'pencil', d: 1.0, pan: -.2 }); for (let i = 0; i < 5; i++) EV.push({ t: wt('m2', 9) - .2 + i * (wt('m2', 10) + .8 - wt('m2', 9)) / 5, type: 'land', pan: .3 }); EV.push({ t: wt('m2', 12) - .2, type: 'pop', pan: .4 });
EV.push({ t: TR[2].t0, type: 'wipe', d: .7, pan: 0 });
for (let i = 0; i < 5; i++) EV.push({ t: VO.m3 - .2 + i * (wt('m3', 7) + .4 - VO.m3) / 5, type: 'paper', pan: -.4 + i * .2 });
for (const d of [0, .2, .4]) EV.push({ t: wt('m3', 13) - .2 + d, type: 'tick', pan: -.3 + d });
EV.push({ t: TR[3].t0, type: 'paper', pan: 0 });
for (const w of [1, 7, 9]) EV.push({ t: wt('m4', w) - .25, type: 'pop', pan: -.3 + w * .05 }); EV.push({ t: wt('m4', 13) - .25, type: 'bubble', n: 2, pan: -.3 }, { t: wt('m4', 15) - .1, type: 'bubble', n: 2, pan: .3 }, { t: wt('m4', 17) - .2, type: 'ding', pan: 0 });
EV.push({ t: TR[4].t0, type: 'tear', d: .8, pan: 0 }, { t: TR[4].t0, type: 'dive', d: 1.2 });
EV.push({ t: wt('m5', 3) - .25, type: 'drop', pan: .2 }, { t: wt('m5', 8) - .2, type: 'wobble', d: 1.0, pan: -.3 }, { t: wt('m5', 11) - .3, type: 'spin', d: .8, pan: .3 });
EV.push({ t: TR[5].t0, type: 'wipe', d: .75, pan: 0 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('m6', 4) - .1 + i * (wt('m6', 11) - wt('m6', 4) + .2) / 4, type: 'pop', pan: -.3 });
EV.push({ t: wt('m6', 17) - .3, type: 'toss', pan: .4 }, { t: wt('m6', 18), type: 'stream', d: 1.2, pan: 0 });
EV.push({ t: TR[6].t0, type: 'flap', pan: 0 });
for (let i = 0; i < 8; i++) EV.push({ t: wt('m7', 2) - .2 + i * (wt('m7', 10) + .6 - wt('m7', 2)) / 8, type: 'tick', pan: -.2 + i * .05 });
EV.push({ t: wt('m7', 14) - .3, type: 'pop', pan: .4 }, { t: wt('m7', 14), type: 'pencil', d: .8, pan: .4 });
EV.push({ t: VEND(LAST) + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
