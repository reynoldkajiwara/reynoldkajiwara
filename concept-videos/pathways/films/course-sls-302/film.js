// SLS 302, Second Language Learning (vertical course film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a frozen lake and its small indoor rink through one winter day. On the shore at morning a warming hut settles onto
// new foundations while a learner steps onto the ice and a coach offers a hand (learned and taught); out on the busy lake the
// learner is surrounded by talk, in speech bubbles of abstract marks; through the rink doors a small class meets one coach,
// and a board compares what the two places supply (input, interaction, a real need to communicate) with icons and bars; at a
// cocoa stand on the ice an order breaks down, is mended and answered at once; and on the long evening track the learner sets
// off holding a rule card, wobbling, and glides fast and steady by the end.
// Care taken: no English word appears on screen except the titles; speech is abstract marks. No logos, brands or real people.
// Scene changes, in this order: a snow flurry, the rink's barn doors, a hanging sign that swings down, a turning paper box.
// The title is shown in silence first; the end title is an opaque panel legible from its first frame.
import { clamp, lerp, seg, eio, eo, h1, states, onTwos } from './kit/util.js';
import { handheld, layer, makeCanvas } from './kit/camera.js';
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

const GAP = { s1: 1.4, s2: .5, s3: .5, s4: .5 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 's4';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'shore', b: 'lake', kind: 'flurry', t0: VO.s2 - .5, d: .9 },
  { a: 'lake', b: 'rink', kind: 'barn', t0: wt('s2', 14) - .35, d: .8 },
  { a: 'rink', b: 'stand', kind: 'hinge', t0: VO.s3 - .5, d: .8 },
  { a: 'stand', b: 'laps', kind: 'cube', t0: VO.s4 - .5, d: .8 },
];
const SCENE_AT = t => { let s = 'shore'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { sky: '#CFE0EE', skyD: '#A9C6DD', dawn: '#F4D9C6', dusk: '#E9B49A', duskD: '#8E7BA6', snow: '#F7FAFC', snowD: '#DCE6EE', ice: '#DDEDF4', iceD: '#B7D2E0', iceL: '#F1F8FB',
  pine: '#2F5D50', pineD: '#1F4238', hill: '#9DB6C9', hillD: '#7F9AB2', wood: '#A0683F', woodD: '#6B4126', red: '#C8473B', redD: '#94302A', navy: '#2C3E6B', navyD: '#1E2B4E',
  mustard: '#E2A93B', plum: '#7A4E86', ink: '#24283A', cream: '#F7F1E6', white: '#FFFDF8', wall: '#E9DCC8', wallD: '#D6C4A8', lamp: '#FFE3A0', teal: '#2E8C84' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[3, 3, 4, 3, 4], { 6: ACC.T, 14: ACC.P, 16: ACC.R }],
  s2: [[3, 2, 5, 3, 5, 4, 4, 4], { 10: ACC.T, 17: ACC.B, 21: ACC.R, 22: ACC.P, 25: ACC.T }],
  s3: [[4, 5, 4, 5, 4, 3, 3], { 2: ACC.P, 3: ACC.P, 6: ACC.T, 11: ACC.R, 12: ACC.R, 16: ACC.B, 21: ACC.P, 24: ACC.T }],
  s4: [[3, 3, 2, 4, 4, 5, 3, 3, 2, 3], { 20: ACC.B, 22: ACC.T, 27: ACC.R, 28: ACC.P, 30: ACC.T }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F', '#D8A47A'];
const TOPS = [C.red, C.navy, C.mustard, C.plum, C.teal, '#E07A5F', '#3D7A5A'];

function marks(kind, x, y, w, rows, col = 'rgba(36,40,58,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round'; g().lineJoin = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
const KINDS = ['wave', 'dot', 'block'];
// a speech bubble of abstract marks; tail: -1 points down-left, 1 down-right
function bub(x, y, w, h, col, s, kind, k = 0, tail = -1, rows = 2) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s);
  const p = new Path2D(); p.roundRect(-w / 2, -h / 2, w, h, h / 2.4); p.moveTo(tail * w * .12, h / 2 - 4); p.lineTo(tail * w * .34, h / 2 + 46); p.lineTo(tail * w * .3, h / 2 - 4); p.closePath();
  P.cutPath(p, col, .7, .2); marks(kind, -w / 2 + 34, -(rows - 1) * 15, w - 68, rows); g().restore();
}
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function pine(x, y, s = 1, k = 0, col = C.pine, colD = C.pineD) {
  g().save(); g().translate(x, y); g().scale(s, s); cut(-14, -60, 28, 70, 4, C.woodD, k, .4);
  for (let i = 0; i < 3; i++) { const w = 170 - i * 40, y0 = -60 - i * 90; const p = new Path2D(); p.moveTo(-w, y0); p.lineTo(0, y0 - 170); p.lineTo(w, y0); p.closePath(); P.cutPath(p, i % 2 ? col : colD, .6, .2);
    const q = new Path2D(); q.moveTo(-w * .32, y0 - 118); q.lineTo(0, y0 - 170); q.lineTo(w * .32, y0 - 118); q.quadraticCurveTo(0, y0 - 104, -w * .32, y0 - 118); P.cutPath(q, C.snow, .2, 0); }
  g().restore();
}
function hills(y, col, k, amp = 120) { const p = new Path2D(); p.moveTo(-4000, 400); for (let x = -4000; x <= 4000; x += 200) p.lineTo(x, y - amp * (.5 + .5 * Math.sin(x * .0021 + k)) - 60 * Math.sin(x * .0057 + k * 2)); p.lineTo(4000, 400); p.closePath(); P.cutPath(p, col, .5, .3); }
function snowfall(t, a = 1, n = 60, seed = 3) { g().save(); g().setTransform(1, 0, 0, 1, 0, 0); g().fillStyle = `rgba(255,255,255,${.85 * a})`;
  for (let i = 0; i < n; i++) { const x = (h1(i + seed) * W + Math.sin(t * .8 + i) * 30 + 2000) % W, y = (h1(i * 3.7 + seed) * H + t * (50 + 60 * h1(i * 1.3))) % H, r = 3 + 6 * h1(i * 7.1); g().beginPath(); g().arc(x, y, r, 0, 6.3); g().fill(); } g().restore(); }
// skate blades under a character standing at (x, y) at scale s
function blades(x, y, s) { g().save(); g().fillStyle = '#5B6274'; for (const d of [-1, 1]) g().fillRect(x + d * 29 * s - 30 * s, y - 2, 60 * s, 7 * s); g().restore(); }
// a paper extra on skates (a simple figure), with a knitted hat
function skater(x, y, s, i, t) { P.child(x, y, s, SKIN[i % 8], TOPS[i % 7], 600 + i, t, (i % 3) - 1); g().save(); g().translate(x, y + Math.sin(Math.floor(t * 12) / 12 * 3 + 600 + i) * 4); g().scale(s, s);
  blob(0, -322, 58, 30, TOPS[(i + 3) % 7], 620 + i, .5, 0); blob(0, -356, 14, 14, C.white, 0, .3, 0); g().restore(); g().fillStyle = '#5B6274'; g().fillRect(x - 50 * s, y - 2, 100 * s, 6 * s); }
function cup(x, y, s, t, col = C.red) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().beginPath(); g().arc(38, -38, 18, -1.3, 1.3); g().stroke(); cut(-36, -80, 72, 80, 10, col, 700, .6);
  g().strokeStyle = 'rgba(255,255,255,.75)'; g().lineWidth = 6; g().lineCap = 'round'; for (let k = 0; k < 2; k++) { g().beginPath(); for (let i = 0; i <= 8; i++) { const yy = -96 - i * 8, xx = -10 + k * 20 + Math.sin(i * .9 + t * 3 + k) * 6; i ? g().lineTo(xx, yy) : g().moveTo(xx, yy); } g().stroke(); } g().restore(); }
function ear(x, y, s, col = C.ink) { g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 9; g().lineCap = 'round'; g().beginPath(); g().arc(0, -8, 26, Math.PI * .95, Math.PI * 2.35); g().quadraticCurveTo(14, 30, -4, 34); g().stroke(); g().beginPath(); g().arc(0, -6, 10, Math.PI, Math.PI * 2.2); g().stroke(); g().restore(); }
function twoBubbles(x, y, s) { g().save(); g().translate(x, y); g().scale(s, s); cut(-40, -36, 50, 34, 14, C.teal, 0, .3, 0, 0); cut(-6, -6, 50, 34, 14, C.mustard, 0, .3, 0, 0); g().restore(); }
function roofIcon(x, y, s, col = C.navy) { g().save(); g().translate(x, y); g().scale(s, s); const p = new Path2D(); p.moveTo(-30, 0); p.lineTo(-30, -26); p.lineTo(0, -50); p.lineTo(30, -26); p.lineTo(30, 0); p.closePath(); P.cutPath(p, col, .3, 0); g().restore(); }

// ───────── 0. the shore at morning: a warming hut settles onto new foundations; a learner steps onto the ice, a coach offers a hand
const shoreCam = glide('shore', [-20, -330, .82], [20, -300, .88]);
function shoreScene(t) {
  const cam = shoreCam(t);
  P.ground(cam, C.dawn, .4); layer(g(), cam, W, FY, .55);
  band(-4000, -2600, 8000, 1400, C.sky, .3); g().save(); g().fillStyle = 'rgba(255,240,200,.8)'; g().beginPath(); g().arc(380, -1000, 90, 0, 6.3); g().fill(); g().restore();
  hills(-600, C.hill, 1, 160); hills(-420, C.hillD, 4, 120);
  layer(g(), cam, W, FY, .8); for (let i = 0; i < 9; i++) pine(-1100 + i * 280 + 60 * h1(i), -150, .7 + .25 * h1(i * 3), 10 + i);
  layer(g(), cam, W, FY, 1);
  band(-4000, -130, 8000, 2400, C.ice, .3); for (let i = 0; i < 9; i++) cut(-900 + i * 230, -40 + 60 * h1(i), 160, 8, 4, C.iceL, 0, 0, 0, 0);
  // the snowy shore and the hut on its foundations
  blob(-520, -110, 420, 90, C.snow, 20, .5); blob(-760, -80, 300, 70, C.snowD, 21, .4);
  const fd = SPR.card(t, wt('s1', 6) - .35), hd = SPR.card(t, wt('s1', 6) + .25);
  for (let i = 0; i < 3; i++) { const h = 150 * Math.min(1.05, fd); if (h > 1) cut(-580 + i * 150 - 18, -120 - h, 36, h, 4, '#8C8C94', 30 + i, .6); }
  if (fd > .1) cut(-600, -280, 340, 26, 6, C.woodD, 33, .6);
  { const dy = (1 - Math.min(1, hd)) * -500, a = clamp(hd * 3); if (a > 0) { g().save(); g().globalAlpha = a; g().translate(0, dy);
    cut(-610, -560, 360, 285, 10, C.red, 34, .9); const p = new Path2D(); p.moveTo(-650, -550); p.lineTo(-430, -700); p.lineTo(-210, -550); p.closePath(); P.cutPath(p, C.redD, .8, .3);
    const q = new Path2D(); q.moveTo(-650, -550); q.lineTo(-430, -700); q.lineTo(-210, -550); q.lineTo(-240, -545); q.lineTo(-430, -672); q.lineTo(-620, -545); q.closePath(); P.cutPath(q, C.snow, .3, 0);
    cut(-480, -470, 90, 195, 8, C.woodD, 35, .5); cut(-590, -500, 80, 70, 6, C.lamp, 36, .4); cut(-340, -500, 70, 70, 6, C.lamp, 37, .4); cut(-330, -690, 40, 90, 4, C.woodD, 38, .5);
    for (let k = 0; k < 3; k++) { const u = (t * .35 + k / 3) % 1; blob(-310 + Math.sin(u * 6 + k) * 20, -720 - u * 220, 26 + u * 30, 20 + u * 24, `rgba(255,255,255,${.75 * (1 - u)})`, 0, 0, 0); }
    g().restore(); } }
  // learned: the student steps onto the ice, wobbling; taught: the coach offers a hand and she steadies
  const step = eio(seg(t, wt('s1', 14) - .5, wt('s1', 14) + .6)), steady = seg(t, wt('s1', 16), wt('s1', 16) + 1);
  const sx = lerp(470, 330, step), wob = Math.sin(t * 7) * .13 * clamp(step * 3) * (1 - steady);
  person('mentor', { x: 60, y: 30, s: .86, turn: .35, gaze: t < wt('s1', 13) ? [-.6, -.6] : [.7, -.4], expr: states(t, [[0, 'neutral'], [wt('s1', 15), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s1', 6) - .2, 'present'], [wt('s1', 9), 'rest'], [wt('s1', 16) - .2, 'open']]) }, t);
  blades(60, 30, .86 * 1.0);
  person('student', { x: sx, y: 30, s: .86, turn: -.3, lean: wob, gaze: t < wt('s1', 6) + .3 ? [-.8, -.6] : [-.6, -.1], expr: states(t, [[0, 'curious'], [wt('s1', 14), 'unsure'], [wt('s1', 16) + .4, 'pleased']]),
    walk: step > 0 && step < 1 ? { ph: t * 7, amt: .4 } : null, armL: states(t, [[0, 'rest'], [wt('s1', 14) - .3, 'open'], [wt('s1', 16) + .5, 'rest']]), armR: states(t, [[0, 'rest'], [wt('s1', 14) - .3, 'open']]) }, t);
  blades(sx, 30, .86 * .94);
  layer(g(), cam, W, FY, 1.3);
  blob(-600, 260, 380, 120, C.snow, 50, .8); blob(560, 280, 420, 120, C.snow, 51, .8); blob(-200, 300, 300, 90, C.snowD, 52, .6);
  cut(420, 150, 220, 30, 8, C.woodD, 53, .8); cut(440, 175, 20, 90, 4, C.woodD, 54, .5); cut(600, 175, 20, 90, 4, C.woodD, 55, .5); P.mug(500, 152, .6, C.navy, 56);
  snowfall(t, .7, 40, 3);
  return cam;
}

// ───────── 1. out on the busy lake: the learner is surrounded by the language, in bubbles of marks all around her
const lakeCam = glide('lake', [0, -260, .92], [0, -250, 1.0]);
const BUBS = [[-330, -760, 1], [320, -820, -1], [-120, -1000, 1], [210, -1040, -1], [-420, -980, 1], [430, -620, -1], [-470, -560, 1], [60, -820, 1]];
function lakeScene(t) {
  const cam = lakeCam(t), [t0] = span('lake');
  P.ground(cam, C.sky, .4); layer(g(), cam, W, FY, .55); band(-4000, -2600, 8000, 1600, C.sky, .3); hills(-560, C.hill, 7, 140); hills(-400, C.hillD, 2, 100);
  layer(g(), cam, W, FY, .8); for (let i = 0; i < 10; i++) pine(-1300 + i * 280, -170, .55 + .2 * h1(i * 5), 80 + i);
  layer(g(), cam, W, FY, 1);
  band(-4000, -200, 8000, 2400, C.ice, .3); for (let i = 0; i < 12; i++) cut(-1100 + i * 200, -150 + 100 * h1(i * 2), 140, 8, 4, C.iceL, 0, 0, 0, 0);
  // skaters glide across behind her, each at their own pace
  for (let i = 0; i < 7; i++) { const dir = i % 2 ? 1 : -1, sp = 60 + 40 * h1(i * 9), x = ((-900 + i * 300 + dir * (t - t0) * sp) % 1900 + 1900) % 1900 - 950, y = -190 + (i % 3) * 25; skater(x, y, .66 + .06 * (i % 3), i, t); }
  // the talk around her: bubbles pop up all round by "surrounded"
  BUBS.forEach(([x, y, tl], i) => { const s = SPR.card(t, lerp(VO.s2 + .3, wt('s2', 10), i / (BUBS.length - 1))); bub(x, y + Math.sin(t * 1.4 + i) * 8, 230, 110, [C.white, '#FCE7C8', '#DDEFE9', '#E9E1F1'][i % 4], Math.min(1, s) * .95, KINDS[i % 3], 40 + i, tl, 2); });
  const sx = lerp(-60, 60, seg(t, t0, span('lake')[1]));
  person('student', { x: sx, y: 30, s: .86, turn: .1, walk: { ph: t * 4, amt: .2 }, gaze: [Math.sin(t * 1.3) * .8, -.7], expr: states(t, [[0, 'curious'], [wt('s2', 10), 'pleased']]), armL: 'rest', armR: 'rest' }, t);
  blades(sx, 30, .86 * .94);
  layer(g(), cam, W, FY, 1.3); blob(-620, 280, 360, 110, C.snow, 90, .8); blob(640, 270, 360, 110, C.snow, 91, .8); pine(-560, 210, .6, 92); pine(600, 220, .55, 93);
  snowfall(t, .5, 30, 9);
  return cam;
}

// ───────── 2. the small indoor rink: one coach, a few learners, and a board of what each place supplies
const rinkCam = glide('rink', [-30, -215, 1.04], [30, -205, 1.0]);
const ROWS = [[21, 'ear', .92, .34], [22, 'talk', .8, .55], [24, 'cup', .95, .3]];
function rinkScene(t) {
  const cam = rinkCam(t);
  P.ground(cam, C.wall, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.wall, .4); for (let i = 0; i < 10; i++) cut(-1000 + i * 220, -3000, 8, 2800, 2, C.wallD, 0, 0, 0, 0);
  // a high window with snow outside, and a clock
  { const x = -420, y = -990; blob(x, y, 58, 58, C.white, 202, .6); g().save(); g().strokeStyle = C.ink; g().lineWidth = 6; g().lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g().beginPath(); g().moveTo(x + Math.cos(a) * 42, y + Math.sin(a) * 42); g().lineTo(x + Math.cos(a) * 50, y + Math.sin(a) * 50); g().stroke(); }
    g().lineWidth = 7; g().beginPath(); g().moveTo(x, y); g().lineTo(x + Math.cos(t * .5 - 1.6) * 36, y + Math.sin(t * .5 - 1.6) * 36); g().moveTo(x, y); g().lineTo(x + 20, y - 14); g().stroke(); g().restore(); }
  // the board: a pine (the lake) and a roof (the rink) head two bars on each row; rows light on their words
  cut(-340, -1090, 690, 390, 16, C.woodD, 210, .9); cut(-325, -1075, 660, 360, 10, '#3E5D58', 211, .3);
  pine(130, -985, .24, 212); roofIcon(270, -990, 1.25, '#F3E7C9');
  ROWS.forEach(([w, kind, a, b], i) => { const s = SPR.card(t, wt('s2', w) - .25); if (s <= 0) return; const y = -920 + i * 92, o = Math.min(1, s);
    g().save(); g().globalAlpha = clamp(s * 2);
    if (kind === 'ear') ear(-270, y, .8 * o, '#F3E7C9'); else if (kind === 'talk') twoBubbles(-268, y + 12, .9 * o); else cup(-270, y + 34, .55 * o, t, C.mustard);
    const gr = eo(seg(t, wt('s2', w), wt('s2', w) + .8)); cut(-200, y - 30, 440 * a * gr, 24, 8, '#7FB37A', 220 + i, .2, 0, 0); cut(-200, y + 4, 440 * b * gr, 24, 8, '#9DB6E0', 223 + i, .2, 0, 0);
    g().restore(); });
  // the rink: boards behind the cast
  band(-4000, -150, 8000, 2400, C.ice, .3); cut(-1200, -300, 2400, 160, 8, C.white, 230, .6); cut(-1200, -310, 2400, 22, 6, C.red, 231, .4);
  P.child(-110, -40, .68, SKIN[4], C.plum, 240, t, 1); P.child(350, -40, .8, SKIN[6], C.teal, 241, t, -1);
  person('mentor', { x: -420, y: 30, s: .86, turn: .4, gaze: t < wt('s2', 20) ? [.5, -.4] : [.6, -.9], expr: states(t, [[0, 'neutral'], [wt('s2', 21), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s2', 18), 'point'], [VEND('s2') + .2, 'present']]) }, t);
  blades(-420, 30, .86);
  person('student', { x: 150, y: 30, s: .86, turn: -.2, gaze: t < wt('s2', 20) ? [-.6, -.3] : [-.3, -.9], expr: states(t, [[0, 'neutral'], [wt('s2', 22), 'curious'], [wt('s2', 27), 'pleased']]), armL: 'rest', armR: 'rest' }, t);
  blades(150, 30, .86 * .94);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 170, 8000, 2400, '#C9B79A', .35); P.books(-560, 240, .85, 250, [C.red, C.mustard, C.navy]); P.mug(-300, 240, .8, C.teal, 251); cut(380, 120, 300, 50, 10, C.navy, 252, 1); cut(400, 150, 260, 100, 10, C.navyD, 253, .8);
  return cam;
}

// ───────── 3. the cocoa stand on the ice: an order breaks down, is mended, and the answer comes back at once
const standCam = glide('stand', [-40, -210, 1.02], [20, -205, 1.06]);
function crackedBubble(x, y, w, h, gap, tape, s, t) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s);
  for (const side of [-1, 1]) { g().save(); const p = new Path2D(); const X0 = side < 0 ? -w : w; p.moveTo(X0, -h); for (let i = 0; i <= 6; i++) p.lineTo((i % 2 ? 16 : -16), -h / 2 - 10 + i * (h + 20) / 6); p.lineTo(X0, h); p.closePath(); g().clip(p);
    g().translate(side * gap, side * gap * .25); g().rotate(side * gap * .003); bub(0, 0, w, h, C.white, 1, 'block', 300, 1, 2); g().restore(); }
  if (tape > 0) { P.tape(0, -22, 110 * tape, .5, 1); P.tape(0, 26, 100 * tape, -.4, 1); }
  g().restore();
}
function standScene(t) {
  const cam = standCam(t);
  P.ground(cam, C.sky, .4); layer(g(), cam, W, FY, .55); band(-4000, -2600, 8000, 1600, C.sky, .3); hills(-560, C.hill, 3, 130);
  layer(g(), cam, W, FY, .8); for (let i = 0; i < 8; i++) pine(-1100 + i * 300, -180, .6 + .2 * h1(i * 7), 330 + i);
  layer(g(), cam, W, FY, 1);
  band(-4000, -210, 8000, 2400, C.ice, .3);
  // the stand: posts, a striped awning, a menu of icons
  cut(30, -980, 30, 1000, 6, C.woodD, 340, .7); cut(560, -980, 30, 1000, 6, C.woodD, 341, .7); cut(30, -720, 560, 420, 8, C.wallD, 342, .3);
  for (let i = 0; i < 7; i++) cut(10 + i * 86, -1000, 86, 100, 6, i % 2 ? C.white : C.red, 343 + i, .6);
  cut(410, -680, 150, 120, 8, C.cream, 350, .4); cup(450, -580, .4, t, C.red); cup(520, -580, .4, t + 1, C.navy);
  cut(30, -110, 560, 120, 4, C.woodD, 359, .4);
  person('colleague', { x: 300, y: -100, s: .86, turn: -.4, gaze: [-.8, -.2], expr: states(t, [[0, 'neutral'], [wt('s3', 10), 'unsure'], [wt('s3', 17), 'curious'], [wt('s3', 21), 'pleased']]),
    armL: states(t, [[0, 'rest'], [VO.s3 + .4, 'wave'], [wt('s3', 5), 'rest'], [wt('s3', 21) - .2, 'present'], [wt('s3', 27), 'rest']]), armR: 'rest' }, t);
  cut(10, -200, 600, 210, 10, C.wood, 360, 1); cut(0, -220, 620, 30, 8, C.woodD, 361, .8); for (let i = 0; i < 3; i++) cut(40 + i * 190, -150, 150, 6, 2, C.woodD, 0, 0, 0, 0);
  // the cup slides across to the edge of the counter once the order is understood
  const cx = lerp(380, 90, eio(seg(t, wt('s3', 25), wt('s3', 27) + .2))); cup(cx, -222, .7, t, C.red);
  // the order: a bubble of marks; it cracks on "breaks down"; mended (taped) on "repair"; answered with the recast and a check
  const o1 = SPR.card(t, wt('s3', 6) - .3), gap = 26 * eo(seg(t, wt('s3', 11) - .1, wt('s3', 11) + .3)) * (1 - eio(seg(t, wt('s3', 16) - .2, wt('s3', 16) + .4))), tp = eo(seg(t, wt('s3', 16) + .1, wt('s3', 16) + .5));
  crackedBubble(-230, -780, 330, 150, gap, tp, Math.min(1, o1), t);
  const q = SPR.card(t, wt('s3', 12)) * (1 - seg(t, wt('s3', 16), wt('s3', 16) + .3));
  if (q > 0) { bub(320, -900, 170, 140, '#FCE7C8', Math.min(1, q), 'dot', 370, 1, 0); g().save(); g().translate(320, -900); g().scale(Math.min(1, q), Math.min(1, q)); g().strokeStyle = C.redD; g().lineWidth = 12; g().lineCap = 'round'; g().beginPath(); g().arc(0, -18, 24, Math.PI * 1.05, Math.PI * 2.4); g().lineTo(0, 14); g().stroke(); g().fillStyle = C.redD; g().beginPath(); g().arc(0, 40, 7, 0, 6.3); g().fill(); g().restore(); }
  const fb = SPR.card(t, wt('s3', 20) - .2);
  if (fb > 0) { const s = Math.min(1, fb); bub(300, -920, 300, 140, '#DDEFE9', s, 'block', 380, 1, 2); g().save(); g().translate(300, -920); g().scale(s, s); g().fillStyle = ACC.T; g().fillRect(-30, -30, 44, 18); g().restore(); check(410, -990, s * 1.1); }
  const sp = seg(t, wt('s3', 24) - .1, wt('s3', 24) + .7);
  if (sp > 0 && sp < 1) { g().save(); g().translate(300, -920); g().strokeStyle = `rgba(226,169,59,${1 - sp})`; g().lineWidth = 8; g().lineCap = 'round'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g().beginPath(); g().moveTo(Math.cos(a) * (170 + sp * 40), Math.sin(a) * (100 + sp * 30)); g().lineTo(Math.cos(a) * (200 + sp * 70), Math.sin(a) * (120 + sp * 50)); g().stroke(); } g().restore(); }
  // she skates up to the stand while the hypothesis is named, and the vendor waves her over
  const arrive = eio(seg(t, VO.s3 - .3, wt('s3', 5))), sx3 = lerp(-560, -280, arrive);
  person('student', { x: sx3, y: 30, s: .86, turn: .4, walk: arrive > 0 && arrive < 1 ? { ph: t * 6, amt: .3 } : null, gaze: t < wt('s3', 20) ? [.7, -.5] : [.8, -.7], expr: states(t, [[0, 'neutral'], [wt('s3', 11), 'unsure'], [wt('s3', 16), 'curious'], [wt('s3', 21), 'pleased']]),
    armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s3', 6) - .2, 'present'], [wt('s3', 11), 'think'], [wt('s3', 15), 'open'], [wt('s3', 19), 'rest'], [wt('s3', 27), 'present']]) }, t);
  blades(sx3, 30, .86 * .94);
  layer(g(), cam, W, FY, 1.3);
  blob(-640, 290, 380, 120, C.snow, 390, .8); blob(560, 300, 420, 120, C.snow, 391, .8);
  cut(-520, 170, 300, 50, 12, C.red, 392, 1); cut(-500, 210, 16, 60, 4, C.woodD, 393, .5); cut(-260, 210, 16, 60, 4, C.woodD, 394, .5); blob(-380, 160, 120, 34, C.mustard, 395, .6);
  snowfall(t, .35, 24, 21);
  return cam;
}

// ───────── 4. the long evening track: she sets off with a rule card, wobbling; practice laps; fast, fluent, automatic
const L0 = TR[3].t0, TEND = () => VEND(LAST) + .2;
const vel = t => { if (t < L0) return 0; let v = lerp(110, 280, eio(seg(t, wt('s4', 22) - .3, wt('s4', 22) + .9))); v = lerp(v, 560, eio(seg(t, wt('s4', 27) - .4, wt('s4', 27) + .6))); return v * (1 - eio(seg(t, TEND(), TEND() + 1.8))); };
const XS = []; { let x = 0; for (let i = 0; i <= 3000; i++) { XS.push(x); x += vel(L0 + i / 120) / 120; } }
const XAT = t => { const f = clamp((t - L0) * 120, 0, 3000), i = Math.floor(f); return lerp(XS[i], XS[Math.min(3000, i + 1)], f - i); };
function lapsScene(t) {
  const X = XAT(t), cam = handheld({ x: X + 120, y: -215, z: 1.0, r: 0 }, t, .4);
  P.ground(cam, C.dusk, .4); layer(g(), cam, W, FY, .35); band(-40000, -2600, 80000, 1500, C.duskD, .3); g().save(); g().fillStyle = 'rgba(255,214,160,.9)'; g().beginPath(); g().arc(X * .35 + 250, -880, 80, 0, 6.3); g().fill(); g().restore();
  layer(g(), cam, W, FY, .5); { const p = new Path2D(); p.moveTo(-40000, 400); for (let x = -2000; x <= 30000; x += 200) p.lineTo(x, -520 - 140 * (.5 + .5 * Math.sin(x * .0018)) - 50 * Math.sin(x * .006)); p.lineTo(40000, 400); p.closePath(); P.cutPath(p, '#8D8AAE', .5, .3); }
  layer(g(), cam, W, FY, .8); { const i0 = Math.floor((cam.x * .8 - 1400) / 260); for (let i = i0; i < i0 + 14; i++) pine(i * 260 + 60 * h1(i), -160, .6 + .25 * h1(i * 3), 500 + (i & 63), '#2C5148', '#1C3A33'); }
  layer(g(), cam, W, FY, 1);
  band(-40000, -150, 80000, 2400, C.ice, .3);
  { const i0 = Math.floor((cam.x - 900) / 240); for (let i = i0; i < i0 + 10; i++) cut(i * 240 + 80 * h1(i), -110 + 120 * h1(i * 2.1), 150, 8, 4, C.iceL, 0, 0, 0, 0); }
  // lamp posts along the track, each one's flag lit once she has skated past it (the practice laps)
  { const i0 = Math.floor((cam.x - 900) / 620); for (let i = i0; i < i0 + 5; i++) { const x = i * 620 + 300; if (x < -200) continue; cut(x - 9, -760, 18, 700, 4, C.navyD, 520 + (i & 31), .5); blob(x, -780, 34, 34, C.lamp, 0, .5, 0);
    const lit = X > x; cut(x + 10, -720, 70, 46, 6, lit ? C.red : '#B9B2C4', 540 + (i & 31), .5); } }
  // her trail on the ice: wobbly at first, smooth by "fluent"
  const steady = seg(t, wt('s4', 22), wt('s4', 28) + .3);
  g().save(); g().strokeStyle = 'rgba(255,255,255,.85)'; g().lineWidth = 5; g().beginPath(); for (let k = 0; k <= 40; k++) { const tk = t - k * .05; if (tk < L0) break; const xk = XAT(tk), st = seg(tk, wt('s4', 22), wt('s4', 28) + .3); const yy = 34 + Math.sin(tk * 9) * 18 * (1 - st); k ? g().lineTo(xk, yy) : g().moveTo(xk, yy); } g().stroke(); g().restore();
  const wob = Math.sin(t * 7) * .15 * (1 - steady), spd = vel(t) / 560;
  // the coach skates alongside, steady
  const mx = X + 360; person('mentor', { x: mx, y: 30, s: .86, turn: -.3, lean: .06 * spd, walk: { ph: t * 5, amt: .25 * clamp(spd * 2) }, gaze: [-.8, -.3], expr: states(t, [[0, 'neutral'], [wt('s4', 22), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s4', 30), 'raise']]), armR: 'rest' }, t);
  blades(mx, 30, .86);
  const card = SPR.card(t, wt('s4', 19) - .4) * (1 - eio(seg(t, wt('s4', 27) - .2, wt('s4', 27) + .3)));
  const a = person('student', { x: X, y: 30, s: .86, turn: .35, lean: wob + .08 * spd, walk: { ph: t * 5, amt: .25 + .1 * spd }, gaze: steady < 1 ? [.2, .2] : [.8, -.4],
    expr: states(t, [[0, 'curious'], [L0 + .6, 'unsure'], [wt('s4', 23), 'neutral'], [wt('s4', 28), 'pleased']]),
    armL: states(t, [[0, 'open'], [wt('s4', 28), 'rest'], [wt('s4', 30), 'wave'], [TEND() + 1.2, 'rest']]), armR: states(t, [[0, 'present'], [wt('s4', 27) + .2, 'open'], [wt('s4', 28) + .2, 'rest']]) }, t);
  blades(X, 30, .86 * .94);
  // the rule card in her hand: a diagram of strokes (two arrows), put away once the skating is fast
  if (card > .01) { const [hx, hy] = a.handR, s = Math.min(1, card); g().save(); g().translate(hx + 10, hy - 70); g().rotate(-.08); g().scale(s, s); cut(-70, -55, 140, 110, 10, C.white, 560, .6);
    for (const d of [-1, 1]) { g().save(); g().translate(d * 22, 8); g().rotate(d * .45); cut(-9, -34, 18, 62, 8, C.navy, 561, .2, 0, 0); g().fillStyle = '#5B6274'; g().fillRect(-14, 30, 28, 5); g().restore(); }
    g().strokeStyle = C.red; g().lineWidth = 5; g().setLineDash([7, 7]); g().beginPath(); g().arc(0, 20, 52, Math.PI * 1.15, Math.PI * 1.85); g().stroke(); g().setLineDash([]); g().restore(); }
  // speed lines once she is fast
  const fl = seg(t, wt('s4', 27), wt('s4', 27) + .4) * (1 - seg(t, TEND(), TEND() + 1.2));
  if (fl > 0) { g().save(); g().strokeStyle = `rgba(255,255,255,${.7 * fl})`; g().lineWidth = 6; g().lineCap = 'round'; for (let i = 0; i < 4; i++) { const y = -340 + i * 70; g().beginPath(); g().moveTo(X - 230 - 30 * i, y); g().lineTo(X - 390 - 50 * i, y); g().stroke(); } g().restore(); }
  layer(g(), cam, W, FY, 1.3);
  { const i0 = Math.floor((cam.x * 1.3 - 1200) / 520); for (let i = i0; i < i0 + 6; i++) blob(i * 520 + 120 * h1(i), 280 + 30 * h1(i * 5), 300, 100, i % 2 ? C.snow : C.snowD, 580 + (i & 31), .8); }
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 302', C.white, C.navy, -.02, 92], ['Second Language', C.ink, C.mustard, .02, 64], ['Learning', C.white, C.red, -.015, 70]];
function openTitle(t) {
  const out = eo(seg(t, VO.s1 - .5, VO.s1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  TITLE.forEach(([txt, ink, bg, rot, sz], i) => { const y = [420, 560, 690][i];
    const s = SPR.card(t, .12 + i * .16); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540, y + dy); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { shore: shoreScene, lake: lakeScene, rink: rinkScene, stand: standScene, laps: lapsScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'flurry') P.flurry(M, A, B, u, 7);
    else if (tr.kind === 'barn') P.barnDoor(M, A, B, u);
    else if (tr.kind === 'hinge') P.hinge(M, A, B, u);
    else if (tr.kind === 'cube') P.cube(M, A, B, u, 1);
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
  M.fillStyle = C.cream; M.fillRect(0, y0 - 40, W, 830); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 790, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.navy; M.fillText('COURSES · SLS 302', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Second Language', y0 + 130, C.white, C.navy, -.03, 64], ['Learning', y0 + 245, C.ink, C.mustard, .02, 66]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: “Lays out the', 'theoretical foundations for how second and', 'foreign languages are learned and taught.”', '', 'To see when SLS 302 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 302 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: VO.s1 - .5, type: 'title' });
EV.push({ t: wt('s1', 6) - .35, type: 'grow', d: .5, pan: -.4 }, { t: wt('s1', 6) + .25, type: 'drop', pan: -.4 });
EV.push({ t: wt('s1', 14) - .5, type: 'wobble', d: 1.4, pan: .3 }, { t: wt('s1', 16) - .2, type: 'ding', pan: .1 });
EV.push({ t: TR[0].t0, type: 'wipe', d: .9, pan: 0 });
BUBS.forEach((b, i) => EV.push({ t: lerp(VO.s2 + .3, wt('s2', 10), i / (BUBS.length - 1)), type: 'pop', pan: b[0] / 900 }));
EV.push({ t: TR[1].t0, type: 'flip', pan: 0 });
for (const [w] of ROWS) EV.push({ t: wt('s2', w) - .25, type: 'pop', pan: -.3 }, { t: wt('s2', w), type: 'grow', d: .6, pan: .1 });
EV.push({ t: TR[2].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('s3', 6) - .3, type: 'bubble', n: 3, pan: -.3 }, { t: wt('s3', 11) - .1, type: 'tear', d: .4, pan: -.3 }, { t: wt('s3', 12), type: 'pop', pan: .3 });
EV.push({ t: wt('s3', 16) + .1, type: 'paper', pan: -.3 }, { t: wt('s3', 20) - .2, type: 'bubble', n: 2, pan: .3 }, { t: wt('s3', 24) - .1, type: 'ding', pan: .3 }, { t: wt('s3', 25), type: 'toss', pan: 0 });
EV.push({ t: TR[3].t0, type: 'zoom', pan: 0 });
EV.push({ t: wt('s4', 19) - .4, type: 'lift', pan: 0 }, { t: L0 + .9, type: 'wobble', d: 2.4, pan: 0 }, { t: wt('s4', 27) - .2, type: 'whip', d: .4, pan: 0 }, { t: wt('s4', 28), type: 'arc', d: .8, pan: .2 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
