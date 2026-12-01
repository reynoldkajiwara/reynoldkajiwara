// SLS 430, Pidgin and Creole English in Hawaiʻi (vertical course film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: one island bus route through a day, from a roadside shelter in the morning to a school stop in the late afternoon. At
// the shelter the bus pulls in and its destination sign lights three pictures in turn: an hourglass (history), a magnifier (how
// linguists describe it) and a little chalkboard (teaching); on the ride, a route strip lights stop by stop while the windows show
// many kinds of speech coming together into one new kind (pidgin and creole languages), one bubble whose marks change as the road
// goes on (linguistic change), the same marks in three colours (language variation) and, over the sea, bubbles rising in three
// windows (Hawaiian, Asian and Pacific issues); at a stop by the library the student records two neighbours talking (actual language
// data), and the recordings become cards that the mentor and the student sort onto the stop's timetable board, one column for each
// Pidgin word for "not" (the concept file's own examples; describing the rules speakers follow); and at the school stop a child's
// home-language bubble becomes the base that a second bubble is built on, while the teacher puts her red pencil away.
// Care taken: Pidgin is treated as a full language with a grammar, never as broken English. The voice speaks English only and
// imitates no Pidgin. The only Pidgin on screen is the four phrases of the concept file `descriptive-vs-prescriptive-grammar`
// (its example, verbatim), shown as data, never voiced, and none shares a word with the caption showing. Speech bubbles carry
// abstract marks. "Hawaiʻi" keeps its ʻokina on screen. No flags, seals, logos, real buses or real people; no cultural costume.
// Scene changes, in this order: a long sideways slide (the bus pulls away), a torn wipe, a card fold.
// The title is shown in silence first; the end title is an opaque panel legible from its first frame.
import { clamp, lerp, seg, eio, eo, h1, states, onTwos } from './kit/util.js';
import { handheld, layer, makeCanvas, tornWipe } from './kit/camera.js';
import { buildChunks, drawCaptionsClean } from './kit/captions.js';
import * as P from './kit/paper.js';
import { CAST } from './kit/cast.js';

// The two neighbours at the library stop are full characters, drawn by the kit's own character builder (two cast entries added
// here, in this film only; kit/ is unchanged): an older man with grey hair in a plum cardigan, and a woman with a brown bob in an
// orange sweater. They talk with each other, and each data card on the board comes out of its speaker's own speech bubble.
CAST.uncle = { skin: '#D8A47A', skinD: '#A8744E', hair: '#C9C3CF', hairL: '#E4E0E8', style: 'short', top: '#7A4E86', topD: '#583466', inner: '#F6EFDF',
  pants: '#4A4A3A', pantsD: '#30301F', shoe: '#3A2A22', shoeD: '#22160F', h: 1.0, w: 1.04, glasses: false, seed: 61, cheek: '#E08A70' };
CAST.auntie = { skin: '#A0663F', skinD: '#764628', hair: '#5A3A22', hairL: '#7A5A40', style: 'bob', top: '#E8893A', topD: '#B8642A', trim: '#F6C890',
  pants: '#3B3551', pantsD: '#26213A', shoe: '#6B3D2E', shoeD: '#45261C', h: .96, w: .98, glasses: false, seed: 67, cheek: '#C0705A' };

const W = innerWidth, H = innerHeight, FY = 1540;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const M = cv.getContext('2d');
await document.fonts.load('800 80px Fraunces'); await document.fonts.load('600 40px Fraunces');
const DURS = await (await fetch('vo/dur.json')).json(), WORDS = await (await fetch('vo/words.json')).json(), LINES = await (await fetch('vo/lines.json')).json();
const POSTER = new URLSearchParams(location.search).has('poster');
P.init(W, H, FY);
const { cut, blob, band, SPR } = P;
const g = () => P.g;

const GAP = { s1: 1.4, s2: .45, s3: .45, s4: .45, s5: .45 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 's5';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'stop', b: 'ride', kind: 'slide', t0: VO.s2 - .5, d: .8 },
  { a: 'ride', b: 'bench', kind: 'torn', t0: VO.s3 - .5, d: .8 },
  { a: 'bench', b: 'school', kind: 'fold', t0: VO.s5 - .5, d: .8 },
];
const SCENE_AT = t => { let s = 'stop'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .4); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { sky: '#F6E3B4', skyL: '#FBF0D2', noon: '#CFE5EC', noonL: '#E6F2F2', dusk: '#F4C79A', duskL: '#F9DEC0', sea: '#4FA3B5', seaD: '#2F7F94', seaL: '#8CCAD2',
  hill: '#7FB07A', hillD: '#5C8F5E', grass: '#9CC27A', grassD: '#6E9A50', road: '#6E6A72', roadL: '#8E8A90', curb: '#D8CDBA', walk: '#E5D9C2', walkD: '#CBBDA3',
  bus: '#2C8B83', busD: '#1E6660', busL: '#5FB3A8', bodyCream: '#FFF6E2', glass: '#BFE0E4', glassD: '#93C4CC', tyre: '#2B2730', hub: '#C9C2B4',
  wall: '#F3E6CB', wallD: '#E0CFAD', wood: '#B07A48', woodD: '#7A5030', woodL: '#CF9A62', paper: '#FFFBF1', cream: '#F7F1E6', ink: '#25283A', white: '#FFFDF8',
  red: '#D2503F', yellow: '#F1BE3C', plum: '#7A4E86', orange: '#E8893A', blue: '#3D6FB0', teal: '#2C8B83', pink: '#E68AA0', glow: '#FFE7A8', pole: '#E9B84A', stone: '#C9BBA4' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[3, 3, 3, 3, 4, 4, 2], { 4: ACC.T, 6: ACC.P, 8: ACC.P, 14: ACC.B, 21: ACC.R }],
  s2: [[2, 4, 2, 3, 3, 2, 4], { 2: ACC.P, 4: ACC.P, 7: ACC.T, 10: ACC.B, 13: ACC.R, 15: ACC.T, 16: ACC.T, 18: ACC.T }],
  s3: [[3, 3], { 3: ACC.R, 5: ACC.R }],
  s4: [[2, 3, 4, 3, 4, 3, 3], { 6: ACC.B, 8: ACC.T, 11: ACC.T, 17: ACC.P, 21: ACC.R }],
  s5: [[1, 4, 5, 3, 2, 3, 3, 3], { 3: ACC.T, 8: ACC.T, 12: ACC.B, 13: ACC.B, 20: ACC.P }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F', '#D8A47A'];
const HAIR = ['#2A1A14', '#5A3A22', '#1C1310', '#3B3040', '#7A4A2A', '#B8B2BE', '#2A1A14', '#4A3024'];
// a plain paper neighbour (no costume)
function extra(x, y, s, i, top, t = 0, look = 0) {
  const bob = Math.sin(Math.floor(t * 12) / 12 * 2.4 + i) * 3;
  g().save(); g().translate(x, y + bob); g().scale(s, s);
  blob(0, -150, 94, 150, top, 90 + i, 1); cut(-30, -318, 60, 40, 14, SKIN[i % 8], 92 + i, .4, 0, 0);
  blob(0, -380, 62, 70, SKIN[i % 8], 93 + i, 1); blob(look * 6, -426, 66, 34, HAIR[i % 8], 94 + i, .5, 0);
  g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 10, -382, 6.5, 0, 6.3); g().arc(20 + look * 10, -382, 6.5, 0, 6.3); g().fill();
  g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 8, -358, 12, .3, Math.PI - .3); g().stroke();
  g().restore();
}
// abstract writing: rows of waves, dots, blocks or zigzags, never words
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round'; g().lineJoin = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else if (kind === 'zig') { g().beginPath(); for (let i = 0; i <= 12; i++) { const xx = x + ww * i / 12; i ? g().lineTo(xx, yy + (i % 2 ? -7 : 7)) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'loop') { g().beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 8, xx = x + ww * i / 40 + Math.cos(a) * 6; i ? g().lineTo(xx, yy + Math.sin(a) * 7) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'mix') { for (let i = 0; i < ww / 26; i++) { if (i % 3 === 2) { g().beginPath(); g().arc(x + i * 26 + 9, yy, 5, 0, 6.3); g().fill(); } else g().fillRect(x + i * 26, yy - 6, 18, 11); } }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
// a speech bubble holding marks of one kind (tail: -1 left, 1 right)
function bubble(x, y, s, kind, col = C.white, ink = 'rgba(43,34,56,.6)', k = 0, tail = -1, rows = 2) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s);
  const tp = new Path2D(); tp.moveTo(-20 * tail, 40); tp.lineTo(-70 * tail, 100); tp.lineTo(30 * tail, 46); tp.closePath(); P.cutPath(tp, col, .5, 0);
  blob(0, 0, 120, 70, col, k, .6, .2); marks(kind, -76, -18 - (rows - 2) * 14, 152, rows, ink, 30);
  g().restore();
}
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function cloud(x, y, s, k) { g().save(); g().translate(x, y); g().scale(s, s); blob(0, 0, 120, 46, C.white, k, .3, .2); blob(-80, 14, 70, 34, C.white, k + 1, .3, 0); blob(90, 12, 80, 36, C.white, k + 2, .3, 0); g().restore(); }
function sun(x, y, r, col = C.yellow) { blob(x, y, r, r, col, 900, .1, 0); }
// the three pictures on the destination sign
function icon(kind, x, y, s, lit) {
  g().save(); g().translate(x, y); g().scale(s, s); const ink = lit > .5 ? C.ink : 'rgba(255,253,248,.35)';
  if (lit > 0) { g().save(); g().globalAlpha = clamp(lit) * .9; blob(0, 0, 46, 40, C.glow, 0, 0, 0); g().restore(); }
  g().strokeStyle = ink; g().fillStyle = ink; g().lineWidth = 6; g().lineCap = 'round'; g().lineJoin = 'round';
  if (kind === 0) { g().beginPath(); g().moveTo(-20, -28); g().lineTo(20, -28); g().lineTo(-20, 28); g().lineTo(20, 28); g().closePath(); g().stroke(); g().beginPath(); g().moveTo(-8, 20); g().lineTo(8, 20); g().lineTo(0, 8); g().closePath(); g().fill(); }
  else if (kind === 1) { g().beginPath(); g().arc(-6, -6, 18, 0, 6.3); g().stroke(); g().lineWidth = 9; g().beginPath(); g().moveTo(7, 7); g().lineTo(24, 24); g().stroke(); }
  else { g().strokeRect(-28, -22, 56, 38); g().lineWidth = 4; g().beginPath(); g().moveTo(-18, -8); g().lineTo(10, -8); g().moveTo(-18, 4); g().lineTo(2, 4); g().moveTo(-14, 16); g().lineTo(-20, 30); g().moveTo(14, 16); g().lineTo(20, 30); g().stroke(); }
  g().restore();
}
// a plain town bus seen from the side, front to the left; sign: 0..1 brightness of each of the three pictures
function bus(x, y, s, k, t, sign = [0, 0, 0], doorOpen = 0, roll = 0) {
  g().save(); g().translate(x, y + Math.sin(t * 9) * 1.5 * roll); g().scale(s, s);
  cut(-460, -440, 920, 390, 46, C.bus, k, .8); cut(-460, -170, 920, 44, 0, C.bodyCream, k + 1, .2, 0, .2); cut(-460, -110, 920, 40, 18, C.busD, k + 2, .3, 0, .1);
  // windscreen and windows
  cut(-450, -420, 90, 230, 30, C.glass, k + 3, .2, 0, .1);
  for (let i = 0; i < 5; i++) cut(-310 + i * 150, -410, 130, 190, 14, C.glass, k + 4 + i, .2, 0, .1);
  g().fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 5; i++) g().fillRect(-296 + i * 150, -400, 18, 170);
  // door (front, slides open)
  cut(-350, -400, 30, 300, 6, C.busD, k + 10, .2); const dw = 70 * (1 - doorOpen); cut(-345, -390, dw, 280, 6, C.glassD, k + 11, .2);
  // destination sign over the windscreen
  cut(-450, -520, 420, 110, 16, '#2B2730', k + 12, .5); for (let i = 0; i < 3; i++) icon(i, -380 + i * 140, -465, 1.05, sign[i]);
  // wheels
  for (const wx of [-300, 300]) { const a = -t * 6 * roll; blob(wx, -60, 66, 66, C.tyre, k + 20, .7, 0); blob(wx, -60, 30, 30, C.hub, k + 21, .2, 0); g().strokeStyle = C.tyre; g().lineWidth = 5; g().beginPath(); g().moveTo(wx + Math.cos(a) * 26, -60 + Math.sin(a) * 26); g().lineTo(wx - Math.cos(a) * 26, -60 - Math.sin(a) * 26); g().stroke(); }
  blob(-458, -150, 16, 12, C.yellow, k + 22, .2, 0);
  g().restore();
}
function sea(y, k, t, col = C.sea) { band(-4000, y, 8000, 900, col, .25); g().strokeStyle = 'rgba(255,255,255,.45)'; g().lineWidth = 4; for (let i = 0; i < 8; i++) { const xx = -900 + ((i * 260 + t * 40) % 1900), yy = y + 40 + (i % 3) * 50; g().beginPath(); g().moveTo(xx, yy); g().quadraticCurveTo(xx + 30, yy - 10, xx + 60, yy); g().stroke(); } }
function island(x, y, w, h, k, col = C.hillD) { const p = new Path2D(); p.moveTo(x - w / 2, y); p.quadraticCurveTo(x - w * .2, y - h * 1.4, x + w * .1, y - h); p.quadraticCurveTo(x + w * .3, y - h * .7, x + w / 2, y); p.closePath(); P.cutPath(p, col, .2, .2); }

// ───────── 0. a roadside shelter in the morning: the bus pulls in; its sign lights an hourglass, a magnifier and a chalkboard
const stopCam = glide('stop', [-60, -200, .98], [30, -185, 1.04]);
function stopScene(t) {
  const cam = stopCam(t);
  P.ground(cam, C.sky, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.sky, .3); band(-4000, -1700, 8000, 600, C.skyL, .2); sun(-300, -1280 + 30 * Math.sin(t * .3), 90);
  for (let i = 0; i < 3; i++) cloud(-800 + ((i * 700 + t * 30) % 2100), -1480 - i * 50, .8, 910 + i * 3);
  layer(g(), cam, W, FY, .6); sea(-860, 20, t);
  island(-420, -850, 520, 150, 30); island(380, -850, 360, 90, 31, C.hill);
  layer(g(), cam, W, FY, 1);
  band(-4000, -620, 8000, 120, C.grass, .4); band(-4000, -520, 8000, 360, C.road, .3); g().fillStyle = 'rgba(255,253,245,.6)'; for (let i = -12; i < 12; i++) g().fillRect(i * 220 - (t * 0) % 220, -350, 110, 12);
  cut(-4000, -170, 8000, 34, 0, C.curb, 40, .3, 0, .2); band(-4000, -140, 8000, 2400, C.walk, .4);
  // the bus rolls in from the right and stops; the door opens
  const arr = eio(seg(t, .2, 2.4)), bx = lerp(1400, 140, arr);
  bus(bx, -180, .92, 60, t, [SPR.card(t, wt('s1', 4) - .3), SPR.card(t, wt('s1', 14) - .3), SPR.card(t, wt('s1', 21) - .3)].map(v => clamp(v)), eio(seg(t, 2.6, 3.2)), 1 - arr);
  // the shelter
  cut(-560, -720, 300, 26, 8, C.woodD, 70, .6); cut(-545, -700, 18, 560, 4, C.woodD, 71, .4); cut(-290, -700, 18, 560, 4, C.woodD, 72, .4); cut(-550, -470, 270, 20, 6, C.woodL, 73, .4);
  // the islands on the sea light softly as Pidgin and Creole English in Hawaiʻi are named
  const isl = seg(t, wt('s1', 6) - .2, wt('s1', 11) + .3);
  if (isl > 0 && isl < 1) { layer(g(), cam, W, FY, .6); g().save(); g().globalAlpha = .4 * Math.sin(isl * Math.PI); blob(-420, -900, 300, 90, C.glow, 0, 0, 0); g().restore(); layer(g(), cam, W, FY, 1); }
  person('mentor', { x: -380, y: 30, s: .86, turn: .35, gaze: t < 2.4 ? [.8, -.3] : [.6, -.8], expr: states(t, [[0, 'neutral'], [wt('s1', 4), 'curious'], [wt('s1', 14), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s1', 13) - .3, 'present'], [wt('s1', 17), 'rest']]), prop: { type: 'book', hand: 'L' } }, t);
  person('student', { x: 250, y: 30, s: .86, turn: -.25, gaze: t < wt('s1', 4) ? [.3, -.8] : [-.4, -.8], expr: states(t, [[0, 'curious'], [wt('s1', 21), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s1', 4) - .3, 'point'], [wt('s1', 9), 'rest'], [wt('s1', 20) - .3, 'wave'], [VEND('s1'), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.walkD, .35); P.plant(-500, 160, .85, 80, C.orange); P.plant(500, 170, .8, 81, C.teal); blob(-360, 160, 90, 40, C.grassD, 82, .5);
  return cam;
}

// ───────── 1. on the ride: the route strip lights stop by stop; the windows show the topics as speech marks
const rideCam = glide('ride', [-30, -195, 1.0], [30, -180, 1.05]);
function rideScene(t) {
  const cam = rideCam(t); cam.r += Math.sin(t * 1.7) * .006;
  P.ground(cam, C.wall, .4); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3060, C.wall, .4); band(-4000, -1260, 8000, 70, C.busL, .3);
  // three big windows with the island going by
  const WX = [-330, 0, 330];
  WX.forEach((wx, i) => { cut(wx - 150, -1170, 300, 380, 24, C.busD, 100 + i, .6); g().save(); g().beginPath(); g().roundRect(wx - 136, -1156, 272, 352, 16); g().clip();
    band(wx - 136, -1156, 272, 352, C.noon, 0); band(wx - 136, -1000, 272, 200, C.sea, .2);
    for (let j = 0; j < 4; j++) { const ix = wx - 300 + ((j * 230 - t * 120 + i * 90) % 920 + 920) % 920; island(ix, -1000, 160, 50, 110 + j, j % 2 ? C.hill : C.hillD); }
    g().restore(); });
  // the topics in the windows
  const tp1 = seg(t, wt('s2', 2) - .2, wt('s2', 5) + .4), tp1o = 1 - seg(t, wt('s2', 6) - .3, wt('s2', 6) + .1);
  if (tp1 > 0 && tp1o > 0) { g().save(); g().globalAlpha = tp1o; g().beginPath(); g().roundRect(WX[0] - 136, -1156, 272, 352, 16); g().clip();   // many kinds of mark come together into one new kind
    const m = eio(tp1); ['wave', 'blocks', 'dot'].forEach((k, j) => { const a = j * 2.1 + .6; bubble(WX[0] + Math.cos(a) * 70 * (1 - m), -1000 + Math.sin(a) * 80 * (1 - m), .55 * (1 - m * .7), k, C.white, 'rgba(43,34,56,.6)', 120 + j); });
    bubble(WX[0], -1000, .95 * clamp(m * 1.6 - .5), 'mix', C.glow, 'rgba(43,34,56,.7)', 125); g().restore(); }
  const tp2 = seg(t, wt('s2', 6) - .2, wt('s2', 7) + 1.0), tp2o = 1 - seg(t, wt('s2', 9) - .2, wt('s2', 9) + .2);
  if (tp2 > 0 && tp2o > 0) { g().save(); g().globalAlpha = tp2o * clamp(tp2 * 4); const s0 = .95, ch = eio(seg(t, wt('s2', 7) - .1, wt('s2', 7) + .7));   // one bubble whose marks change
    g().save(); g().translate(WX[1], -1000); g().scale(s0, s0); blob(0, 0, 120, 70, C.white, 130, .6, .2); g().globalAlpha *= 1 - ch; marks('wave', -76, -18, 152, 2); g().globalAlpha = tp2o * ch; marks('loop', -76, -18, 152, 2); g().restore(); g().restore(); }
  const tp3 = seg(t, wt('s2', 9) - .2, wt('s2', 10) + .5), tp3o = 1 - seg(t, wt('s2', 14) - .3, wt('s2', 14) + .1);
  if (tp3 > 0 && tp3o > 0) { g().save(); g().globalAlpha = tp3o; g().beginPath(); g().roundRect(WX[2] - 136, -1156, 272, 352, 16); g().clip();   // the same marks in three colours
    [[C.white, -60, -1070], [C.duskL, 50, -990], [C.seaL, -40, -900]].forEach(([col, dx, y], j) => bubble(WX[2] + dx * .8, y, .55 * clamp(SPR.card(t, wt('s2', 9) - .2 + j * .2)), 'dot', col, 'rgba(43,34,56,.6)', 140 + j, j % 2 ? 1 : -1)); g().restore(); }
  // Hawaiian, Asian and Pacific: a bubble rises over the sea in each window in turn, each with its own kind of mark
  ['wave', 'blocks', 'zig'].forEach((k, j) => { const s0 = SPR.card(t, wt('s2', 15 + j + (j > 1 ? 1 : 0)) - .2); if (s0 <= 0) return; g().save(); g().beginPath(); g().roundRect(WX[j] - 136, -1156, 272, 352, 16); g().clip(); bubble(WX[j], -1030 + Math.sin(t * 2 + j) * 6, .85 * Math.min(1.05, s0), k, [C.glow, C.white, C.duskL][j], 'rgba(43,34,56,.65)', 150 + j, 0); g().restore(); });
  // the route strip under the windows: a line with four stops that light in turn
  cut(-470, -760, 940, 60, 14, C.paper, 160, .4); g().strokeStyle = C.busD; g().lineWidth = 8; g().beginPath(); g().moveTo(-420, -730); g().lineTo(420, -730); g().stroke();
  const ST = [wt('s2', 2), wt('s2', 6), wt('s2', 9), wt('s2', 15)], SC = [C.plum, C.teal, C.blue, C.orange];
  ST.forEach((ts, i) => { const x = -360 + i * 240, on = clamp(SPR.card(t, ts - .25)); blob(x, -730, 20, 20, C.white, 161 + i, .3, 0); if (on > 0) blob(x, -730, 16 * Math.min(1.1, on), 16 * Math.min(1.1, on), SC[i], 165 + i, .2, 0); });
  const bead = (() => { let k = 0; while (k < 3 && t > ST[k + 1] - .25) k++; const u = t < ST[0] - .25 ? 0 : 1; return -360 + k * 240 * u; })();
  blob(bead, -770, 14, 10, C.red, 170, .3, 0);
  // poles and straps
  for (const px of [-470, 470]) cut(px - 10, -1260, 20, 1300, 8, C.pole, 175, .4);
  cut(-470, -1250, 940, 16, 6, C.pole, 176, .3);
  for (let i = 0; i < 4; i++) { const sx = -330 + i * 220, sw = Math.sin(t * 1.7 + i) * .06; g().save(); g().translate(sx, -1240); g().rotate(sw); g().strokeStyle = C.woodD; g().lineWidth = 6; g().beginPath(); g().moveTo(0, 0); g().lineTo(0, 120); g().stroke(); g().lineWidth = 8; g().beginPath(); g().arc(0, 140, 20, 0, 6.3); g().stroke(); g().restore(); }
  band(-4000, -140, 8000, 2400, C.wallD, .4); g().fillStyle = 'rgba(70,40,18,.12)'; for (let i = -20; i < 20; i++) g().fillRect(i * 160, -140, 6, 2400);
  person('colleague', { x: -300, y: 30, s: .86, turn: .3, lean: Math.sin(t * 1.7) * .02, gaze: t < wt('s2', 9) ? [.2, -.9] : [.7, -.7], expr: states(t, [[0, 'neutral'], [wt('s2', 6), 'curious'], [wt('s2', 15), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s2', 2) - .3, 'point'], [wt('s2', 6), 'rest']]) }, t);
  person('student', { x: 300, y: 30, s: .86, turn: -.3, lean: Math.sin(t * 1.7 + .4) * .02, gaze: t < wt('s2', 15) ? [-.4, -.9] : [-.6, -.7], expr: states(t, [[0, 'curious'], [wt('s2', 10), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s2', 15) - .3, 'point'], [VEND('s2'), 'rest']]), armR: 'raise' }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-640, 210, 5, 320, 1, C.bus, C.busD, 180);
  return cam;
}

// ───────── 2. a stop by the library in the afternoon: the student records two neighbours; the recordings become cards sorted onto
// the timetable board, one column for each Pidgin word for "not"
const benchCam = glide('bench', [-40, -200, 1.0], [30, -185, 1.05]);
// the concept file's own example (descriptive-vs-prescriptive-grammar), verbatim; [phrase, negating word]
const DATA = [['She no like go', 'no'], ['I neva see um', 'neva'], ['Nomo rice', 'Nomo'], ['He nat da boss', 'nat']];
const DCOL = [C.red, C.blue, C.orange, C.plum];
function card(x, y, s, i, k) {
  if (s <= 0) return; const [txt, neg] = DATA[i]; g().save(); g().translate(x, y); g().scale(s, s);
  cut(-200, -52, 400, 104, 14, C.paper, k, .6); cut(-200, -52, 22, 104, 8, DCOL[i], k + 1, .2, 0, 0);
  g().font = '800 44px Fraunces'; const w = g().measureText(txt).width, pre = txt.indexOf(neg), pw = g().measureText(txt.slice(0, pre)).width, nw = g().measureText(neg).width;
  P.label(txt, 12, 2, 44, C.ink); g().fillStyle = DCOL[i]; g().fillRect(12 - w / 2 + pw, 30, nw, 7);
  g().restore();
}
function benchScene(t) {
  const cam = benchCam(t);
  P.ground(cam, C.noon, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.noon, .3); band(-4000, -1700, 8000, 500, C.noonL, .2);
  for (let i = 0; i < 2; i++) cloud(-700 + ((i * 900 + t * 28) % 2000), -1500 - i * 70, .8, 920 + i * 3);
  layer(g(), cam, W, FY, .6);
  // the library behind: a low building with columns and windows
  cut(-900, -1240, 1800, 560, 10, C.wall, 200, .5); cut(-940, -1290, 1880, 70, 10, C.wallD, 201, .5); for (let i = 0; i < 7; i++) { cut(-780 + i * 260, -1180, 40, 500, 6, C.white, 202 + i, .3); cut(-700 + i * 260, -1120, 120, 160, 10, C.glassD, 210 + i, .2); }
  layer(g(), cam, W, FY, 1);
  band(-4000, -560, 8000, 400, C.grass, .4); cut(-4000, -170, 8000, 34, 0, C.curb, 230, .3, 0, .2); band(-4000, -140, 8000, 2400, C.walk, .4);
  // the timetable board on two posts: four columns, one for each word for "not"
  const bd = SPR.card(t, wt('s4', 5) - .4), bo = Math.min(1, Math.max(0, bd));
  cut(-440, -1160, 20, 1000, 6, C.woodD, 240, .5); cut(420, -1160, 20, 1000, 6, C.woodD, 241, .5);
  cut(-470, -1180, 940, 480, 20, C.busD, 242, .8); cut(-450, -1160, 900, 440, 14, '#F4ECDA', 243, .3);
  if (bo > 0) { g().save(); g().globalAlpha = bo; [[-220, -1050], [220, -1050], [-220, -830], [220, -830]].forEach(([x, y], i) => { g().strokeStyle = DCOL[i]; g().lineWidth = 5; g().setLineDash([14, 10]); g().beginPath(); g().roundRect(x - 210, y - 62, 420, 124, 16); g().stroke(); }); g().setLineDash([]); g().restore(); }
  else { marks('blocks', -380, -1060, 300, 4, 'rgba(43,34,56,.3)', 50); marks('blocks', 80, -1060, 300, 4, 'rgba(43,34,56,.3)', 50); }
  // s3: the neighbours talk, the student records, and rows of marks gather in her notebook
  const rec = seg(t, wt('s3', 1) - .3, VEND('s3') + .2);
  // every variety has a real grammar: the board glows and gets a check
  const rg = seg(t, wt('s4', 16) - .2, wt('s4', 21) + .5);
  if (rg > 0) { g().save(); g().globalAlpha = .35 * Math.sin(Math.min(1, rg) * Math.PI); g().strokeStyle = C.glow; g().lineWidth = 26; g().beginPath(); g().roundRect(-470, -1180, 940, 480, 20); g().stroke(); g().restore(); }
  check(380, -1170, Math.min(1, SPR.card(t, wt('s4', 21) - .1)) * 1.4);
  // s3: the two neighbours talk with each other; s4: each sentence card comes out of its speaker's bubble and is pinned in its
  // column (cards 0 and 2 from him, 1 and 3 from her), and they smile as the board is checked
  const CT = DATA.map((d, i) => wt('s4', 8) - .25 + i * .38), bIn = span('bench')[0] + .5;
  const spk = (j, t0, t1) => t > t0 && t < t1, tk = j => [[wt('s3', 0) - .1, wt('s3', 3)], [wt('s3', 3), VEND('s3') + .3]][j];
  const said = j => CT.some((c, i) => i % 2 === j && t > c - .4 && t < c + .2);
  const NBR = [['uncle', -370, .4, 'dot', -620], ['auntie', -175, .3, 'wave', -540]].map(([id, x, turn, kind, by], j) => {
    const a = person(id, { x, y: 30, s: .84, turn: t < CT[0] - .5 ? (j ? -turn : turn) : turn,
      gaze: t < CT[0] - .5 ? [j ? -.9 : .9, -.2] : t < CT[3] + .6 ? [.4, -1] : [.8, -.3],
      talk: spk(j, ...tk(j)) || said(j) ? (Math.sin(t * 18 + j) * .5 + .5) * .55 : 0,
      expr: states(t, [[0, 'neutral'], [tk(j)[0], 'curious'], [tk(j)[1], 'pleased'], [CT[0], 'neutral'], [wt('s4', 20), 'pleased']]),
      armL: j ? states(t, [[0, 'rest'], [tk(1)[0], 'open'], [tk(1)[1], 'rest']]) : 'rest',
      armR: j ? 'rest' : states(t, [[0, 'rest'], [tk(0)[0], 'open'], [tk(0)[1], 'rest'], [CT[0] - .3, 'present'], [CT[2] + .4, 'rest']]), noShadow: true }, t);
    const last = CT[j + 2], pulse = DATA.reduce((m, d, i) => i % 2 === j ? Math.max(m, Math.max(0, 1 - Math.abs(t - CT[i]) / .2)) : m, 0);
    const bs = .8 * clamp(SPR.card(t, bIn + j * .5)) * (1 - seg(t, last + .2, last + .5)) * (1 + .12 * pulse);
    const bx = a.head[0] + 80, byy = by;
    bubble(bx, byy, bs, kind, C.white, 'rgba(43,34,56,.6)', 250 + j, 1);
    return [bx, byy];
  });
  if (rec > 0 && rec < 1) for (let i = 0; i < 6; i++) { const u = (rec * 3 + i / 6) % 1, x = lerp(-200, 140, u), y = lerp(-520, -480, u) - Math.sin(u * Math.PI) * 60; blob(x, y, 7, 7, C.glow, 0, 0, 0); }
  const SL = [[-220, -1050], [220, -1050], [-220, -830], [220, -830]];
  DATA.forEach((d, i) => { const t0 = CT[i], u = eio(seg(t, t0, t0 + .55)); if (u <= 0) return; const [bx, byy] = NBR[i % 2];
    const x = lerp(bx, SL[i][0], u), y = lerp(byy, SL[i][1], u) - Math.sin(u * Math.PI) * 80; card(x, y, lerp(.45, 1, u), i, 260 + i * 3); });
  person('student', { x: 130, y: 30, s: .86, turn: -.3, gaze: t < wt('s4', 5) ? [-.8, -.3] : [-.3, -.9], expr: states(t, [[0, 'curious'], [wt('s4', 8), 'neutral'], [wt('s4', 16), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s4', 8) - .3, 'present'], [wt('s4', 12), 'rest']]), armR: states(t, [[0, 'hold'], [wt('s4', 6), 'rest']]), prop: t < wt('s4', 6) ? { type: 'mic', hand: 'R' } : undefined }, t);
  const mIn = eio(seg(t, wt('s4', 0) - .6, wt('s4', 5)));
  person('mentor', { x: lerp(620, 380, mIn), y: 30, s: .86, turn: -.3, walk: mIn > 0 && mIn < 1 ? { ph: t * 9, amt: 1 } : undefined, gaze: [-.5, -.85], expr: states(t, [[0, 'neutral'], [wt('s4', 6), 'curious'], [wt('s4', 17), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s4', 6) - .3, 'point'], [wt('s4', 12), 'rest'], [wt('s4', 17) - .3, 'present'], [VEND('s4'), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.walkD, .35); P.books(-560, 170, .9, 290); P.plant(520, 160, .8, 295, C.red);
  return cam;
}

// ───────── 3. the school stop in the late afternoon: a child's home-language bubble becomes the base a second one is built on; the
// teacher puts her red pencil away
const schoolCam = glide('school', [-30, -195, 1.0], [30, -180, 1.05]);
function schoolScene(t) {
  const cam = schoolCam(t);
  P.ground(cam, C.dusk, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.dusk, .3); band(-4000, -1800, 8000, 500, C.duskL, .2); sun(380, -1260 + 60 * seg(t, span('school')[0], DUR), 100, '#F7A35C');
  layer(g(), cam, W, FY, .6);
  // the school behind, and the bus waiting at its stop
  cut(-1000, -1220, 1300, 520, 12, '#F1D9B0', 300, .5); const roof = new Path2D(); roof.moveTo(-1040, -1220); roof.lineTo(-350, -1400); roof.lineTo(340, -1220); roof.closePath(); P.cutPath(roof, C.red, .4, .2);
  for (let i = 0; i < 4; i++) cut(-900 + i * 300, -1130, 180, 160, 10, C.glassD, 301 + i, .2);
  bus(400, -700, .62, 310, t, [0, 0, 0], 0, 0);
  layer(g(), cam, W, FY, 1);
  band(-4000, -620, 8000, 460, C.grass, .4); cut(-4000, -170, 8000, 34, 0, C.curb, 330, .3, 0, .2); band(-4000, -140, 8000, 2400, C.walk, .4);
  // a little table with a cup for pencils
  cut(-560, -330, 240, 26, 8, C.woodL, 340, .6); cut(-540, -304, 18, 170, 4, C.woodD, 341, .4); cut(-360, -304, 18, 170, 4, C.woodD, 342, .4); cut(-470, -420, 60, 90, 10, C.teal, 343, .5);
  // the child's home-language bubble, then a second bubble built on top of it
  const hb = SPR.card(t, span('school')[0] + .6), base = eio(seg(t, wt('s5', 6) - .2, wt('s5', 9) + .3)), add = SPR.card(t, wt('s5', 12) - .25);
  const CX = 20;
  if (base > 0) { cut(CX - 200 * base, -680, 400 * base, 30, 10, C.woodL, 350, .5); }
  bubble(CX, -560 - 20 * base, 1.0 * Math.min(1, Math.max(0, hb)), 'wave', C.glow, 'rgba(43,34,56,.7)', 351, -1);
  bubble(CX + 20, -830, .95 * Math.min(1.05, Math.max(0, add)), 'blocks', C.white, 'rgba(43,34,56,.65)', 352, 0);
  if (add > .3) { g().save(); g().strokeStyle = C.woodD; g().lineWidth = 8; g().lineCap = 'round'; for (const dx of [-50, 50]) { g().beginPath(); g().moveTo(CX + dx, -660); g().lineTo(CX + dx + 6, -740); g().stroke(); } g().restore(); }
  check(CX + 230, -620, Math.min(1, SPR.card(t, wt('s5', 20) - .1)) * 1.3);
  P.child(CX - 10, 20, .62, '#A0663F', C.yellow, 360, t, .4);
  // the teacher: her red pencil goes into the cup on "without being taught"
  const put = eio(seg(t, wt('s5', 15) - .2, wt('s5', 17) + .2));
  const tch = person('mentor', { x: -300, y: 30, s: .86, turn: .35, gaze: t < wt('s5', 15) ? [.6, -.5] : t < wt('s5', 18) ? [-.6, -.2] : [.6, -.5], expr: states(t, [[0, 'neutral'], [wt('s5', 3), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'hold'], [wt('s5', 12) - .3, 'present'], [wt('s5', 15) - .3, 'hold'], [wt('s5', 18), 'rest']]) }, t);
  if (put < 1) { const [hx, hy] = tch.handR; P.pencil(lerp(hx, -440, put), lerp(hy, -440, put), lerp(-.6, -1.5, put), .8, C.red); }
  else P.pencil(-440, -440, -1.5, .8, C.red);
  cut(-470, -420, 60, 50, 10, C.teal, 344, .4);
  person('student', { x: 330, y: 30, s: .86, turn: -.35, gaze: t < wt('s5', 12) ? [-.6, -.6] : [-.4, -.9], expr: states(t, [[0, 'curious'], [wt('s5', 8), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s5', 8) - .3, 'present'], [wt('s5', 13), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.walkD, .35); P.plant(-520, 160, .85, 380, C.blue); blob(500, 170, 110, 46, C.grassD, 381, .5); P.books(380, 175, .8, 382);
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 430', C.white, C.teal, -.02, 96], ['Pidgin and Creole', C.ink, C.yellow, .02, 66], ['English in Hawaiʻi', C.white, C.red, -.015, 66]];
function openTitle(t) {
  const out = eo(seg(t, VO.s1 - .5, VO.s1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  TITLE.forEach(([txt, ink, bg, rot, sz], i) => { const y = [420, 570, 700][i];
    const s = SPR.card(t, .12 + i * .16); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540 + Math.sin(t * 1.3 + i) * 5, y + dy + Math.sin(t * 2.2 + i * 2) * 5); M.rotate(rot + Math.sin(t * 1.7 + i) * .012); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { stop: stopScene, ride: rideScene, bench: benchScene, school: schoolScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'slide') P.slide(M, A, B, u, 1, false);
    else if (tr.kind === 'torn') tornWipe(M, A, B, u, 7);
    else if (tr.kind === 'fold') P.fold(M, A, B, u);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .2); P.grain(M, .2);
  if (!POSTER && t < VO.s1) openTitle(t);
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
  const y0 = 210 - (POSTER ? 0 : (1 - eo(a)) * 90), k = POSTER ? 1 : SPR.text(t - TSTART(), 0);
  M.globalAlpha = POSTER ? 1 : Math.min(1, a * 3);
  M.fillStyle = C.cream; M.fillRect(0, y0 - 40, W, 860); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 820, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.teal; M.fillText('COURSES · SLS 430', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Pidgin and Creole', y0 + 130, C.ink, C.yellow, -.03, 62], ['English in Hawaiʻi', y0 + 245, C.white, C.red, .02, 62]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: “Students', 'work with actual language data.”', '', 'To see when SLS 430 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 430 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: .2, type: 'pull', d: 2.2 }, { t: 2.6, type: 'split', pan: .2 });
EV.push({ t: VO.s1 - .5, type: 'title' });
EV.push({ t: wt('s1', 4) - .3, type: 'flag', i: 0, pan: .1 }, { t: wt('s1', 14) - .3, type: 'flag', i: 1, pan: .15 }, { t: wt('s1', 21) - .3, type: 'flag', i: 2, pan: .2 });
EV.push({ t: TR[0].t0, type: 'whip', d: .8, pan: 0 });
EV.push({ t: wt('s2', 2) - .2, type: 'bubble', n: 3, pan: -.4 }, { t: wt('s2', 7) - .1, type: 'grow', d: .7, pan: 0 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('s2', 9) - .2 + i * .2, type: 'dot', i, n: 3, pan: .4 });
[15, 16, 18].forEach((w, j) => EV.push({ t: wt('s2', w) - .2, type: 'pop', pan: -.4 + j * .4 }));
for (let i = 0; i < 4; i++) EV.push({ t: [wt('s2', 2), wt('s2', 6), wt('s2', 9), wt('s2', 15)][i] - .25, type: 'tick', pan: -.4 + i * .27 });
EV.push({ t: TR[1].t0, type: 'tear', d: .7, pan: 0 });
EV.push({ t: wt('s3', 1) - .3, type: 'stream', d: 1.8, pan: -.2 });
EV.push({ t: wt('s4', 0) - .6, type: 'step', pan: .4 }, { t: wt('s4', 0) - .2, type: 'step', pan: .35 }, { t: wt('s4', 0) + .2, type: 'step', pan: .3 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('s4', 8) - .25 + i * .38 + .5, type: 'land', pan: i % 2 ? .3 : -.3 });
EV.push({ t: wt('s4', 21) - .1, type: 'ding', pan: .3 });
EV.push({ t: TR[2].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('s5', 6) - .2, type: 'land', pan: 0 }, { t: wt('s5', 12) - .25, type: 'pop', pan: 0 }, { t: wt('s5', 15) - .2, type: 'toss', pan: -.4 }, { t: wt('s5', 17) + .2, type: 'land', pan: -.4 }, { t: wt('s5', 20) - .1, type: 'ding', pan: .2 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
