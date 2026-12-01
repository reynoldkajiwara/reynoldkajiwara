// SLS 455, Learning and Teaching World Languages (vertical course film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a hot-air balloon meet on a wide plain, from dawn to the evening glow. At dawn a balloon fills beside its basket, a screen
// on a tripod brings two faraway learners into the crew (hybrid), small devices pop up round the basket (technology-intensive), and
// far balloons rise for the world's languages; at mid-morning five balloons go up one by one, each carrying the picture of one
// topic (a laptop with signal arcs, a map with a route, a clipboard with a check, a compass, a tablet with a play mark); on the
// launch field a crew in a tethered basket gets a job card with a target, talks it through, and a tool is handed up only when a
// tangle shows in their talk (grammar and vocabulary as the need arises); in the afternoon a balloon crosses the sky while an
// altimeter is read in flight and the burner is turned up to correct the climb (formative), then it lands on the target cross and
// gets a rosette (summative); and at the evening glow a lesson is drawn up as a blueprint while bubbles pass between the people on
// the field and the faces on the screen (an online or blended course built for talk).
// Care taken: no English word or digit appears on screen except the titles and the end-title quote. Speech bubbles carry abstract
// marks; no language, flag, country or group is named or shown. No named scholar, framework, study or number. No logos, brands or
// real people. Faraway learners are drawn as plain paper faces of varied skin tones.
// Scene changes, in this order: a vertical slide up into the sky, an iris from a balloon, a clock wipe round the altimeter, vertical
// blinds.
// The title is shown in silence first; the end title is an opaque panel legible from its first frame.
import { clamp, lerp, seg, eio, eo, h1, states, onTwos } from './kit/util.js';
import { handheld, layer, makeCanvas, iris } from './kit/camera.js';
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

const GAP = { s1: 1.4, s2: .45, s3: .45, s4: .45, s5: .45 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 's5';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'field', b: 'launch', kind: 'slideUp', t0: VO.s2 - .5, d: .8 },
  { a: 'launch', b: 'task', kind: 'iris', t0: VO.s3 - .5, d: .8 },
  { a: 'task', b: 'flight', kind: 'clock', t0: VO.s4 - .5, d: .8 },
  { a: 'flight', b: 'glow', kind: 'blinds', t0: VO.s5 - .5, d: .9 },
];
const SCENE_AT = t => { let s = 'field'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .4); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { dawn: '#F5D3B8', dawnL: '#FBE6D2', sky: '#BFDDEB', skyL: '#DDEEF4', aft: '#CFE2EE', eve: '#5A5288', eveL: '#8A6E9E', eveH: '#E79A7A',
  plain: '#B9C97A', plainD: '#94A85A', grass: '#A6C46E', grassD: '#7E9E4E', hill: '#8FAE8A', hillD: '#6E8E70', path: '#E2D2A8',
  wick: '#B98A52', wickD: '#8A6238', wickL: '#D6AA70', rope: '#7A5A3A', red: '#D2503F', yellow: '#F1BE3C', plum: '#7A4E86', orange: '#E8893A', blue: '#3D6FB0',
  teal: '#2C8B83', pink: '#E68AA0', green: '#4E9A6B', cream: '#F7F1E6', paper: '#FFFBF1', ink: '#25283A', white: '#FFFDF8', glow: '#FFE7A8', flame: '#F6A33A',
  screen: '#2B2E3E', screenL: '#3E4A66', metal: '#9AA1AE', blueprint: '#3A64A8' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[3, 2, 2, 3, 4, 3, 3], { 4: ACC.T, 5: ACC.B, 9: ACC.P, 17: ACC.R }],
  s2: [[2, 2, 2, 2, 1, 3, 3, 3], { 2: ACC.B, 4: ACC.T, 7: ACC.T, 8: ACC.R, 11: ACC.P, 13: ACC.B }],
  s3: [[2, 3, 3, 3, 3, 5, 3, 3, 4], { 6: ACC.T, 15: ACC.R, 22: ACC.B, 24: ACC.B, 27: ACC.P }],
  s4: [[1, 2, 2, 4, 4, 2, 2, 3], { 1: ACC.T, 4: ACC.T, 12: ACC.T, 13: ACC.R, 15: ACC.R }],
  s5: [[3, 4, 5, 2, 2, 4], { 3: ACC.B, 5: ACC.B, 8: ACC.P, 17: ACC.T, 19: ACC.T }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F', '#D8A47A'];
const HAIR = ['#2A1A14', '#5A3A22', '#1C1310', '#3B3040', '#7A4A2A', '#B8B2BE', '#2A1A14', '#4A3024'];

function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round'; g().lineJoin = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else if (kind === 'tangle') { g().beginPath(); for (let i = 0; i <= 50; i++) { const a = i / 50 * Math.PI * 10, xx = x + ww * .5 + Math.cos(a * .9) * ww * .42 * (.4 + .6 * h1(i)), y2 = yy + Math.sin(a * 1.3) * 12; i ? g().lineTo(xx, y2) : g().moveTo(xx, y2); } g().stroke(); }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
function bubble(x, y, s, kind, col = C.white, ink = 'rgba(43,34,56,.6)', k = 0, tail = -1, rows = 2) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s);
  const tp = new Path2D(); tp.moveTo(-20 * tail, 40); tp.lineTo(-70 * tail, 100); tp.lineTo(30 * tail, 46); tp.closePath(); P.cutPath(tp, col, .5, 0);
  blob(0, 0, 120, 70, col, k, .6, .2); marks(kind, -76, -18 - (rows - 2) * 14, 152, rows, ink, 30);
  g().restore();
}
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function cloud(x, y, s, k, col = C.white) { g().save(); g().translate(x, y); g().scale(s, s); blob(0, 0, 120, 46, col, k, .3, .2); blob(-80, 14, 70, 34, col, k + 1, .3, 0); blob(90, 12, 80, 36, col, k + 2, .3, 0); g().restore(); }
// a topic picture (on a balloon or a card)
function icon(kind, s) {
  g().save(); g().scale(s, s); g().strokeStyle = C.ink; g().fillStyle = C.ink; g().lineWidth = 7; g().lineCap = 'round'; g().lineJoin = 'round';
  if (kind === 0) { g().strokeRect(-40, -22, 80, 50); g().beginPath(); g().moveTo(-54, 36); g().lineTo(54, 36); g().stroke(); for (let i = 1; i < 4; i++) { g().beginPath(); g().arc(0, -24, 14 * i, -2.4, -.74); g().stroke(); } }
  else if (kind === 1) { g().beginPath(); g().moveTo(-50, -34); g().lineTo(-16, -44); g().lineTo(16, -34); g().lineTo(50, -44); g().lineTo(50, 40); g().lineTo(16, 50); g().lineTo(-16, 40); g().lineTo(-50, 50); g().closePath(); g().stroke(); g().setLineDash([8, 8]); g().lineWidth = 5; g().beginPath(); g().moveTo(-36, 30); g().quadraticCurveTo(-10, -20, 30, -14); g().stroke(); g().setLineDash([]); g().beginPath(); g().arc(30, -16, 8, 0, 6.3); g().fill(); }
  else if (kind === 2) { g().strokeRect(-36, -40, 72, 90); g().fillRect(-16, -50, 32, 16); g().lineWidth = 8; g().beginPath(); g().moveTo(-18, 6); g().lineTo(-4, 22); g().lineTo(22, -10); g().stroke(); }
  else if (kind === 3) { g().beginPath(); g().arc(0, 0, 44, 0, 6.3); g().stroke(); g().fillStyle = C.red; g().beginPath(); g().moveTo(0, -36); g().lineTo(10, 0); g().lineTo(-10, 0); g().closePath(); g().fill(); g().fillStyle = C.ink; g().beginPath(); g().moveTo(0, 36); g().lineTo(10, 0); g().lineTo(-10, 0); g().closePath(); g().fill(); }
  else if (kind === 4) { g().strokeRect(-32, -46, 64, 92); g().beginPath(); g().moveTo(-10, -16); g().lineTo(16, 0); g().lineTo(-10, 16); g().closePath(); g().fill(); }
  else if (kind === 5) { g().beginPath(); g().arc(0, 0, 40, 0, 6.3); g().moveTo(-40, 0); g().lineTo(40, 0); g().moveTo(0, -40); g().lineTo(0, 40); g().stroke(); g().beginPath(); g().arc(0, 0, 18, 0, 6.3); g().stroke(); }
  g().restore();
}
// a hot-air balloon: envelope in gores of two colours, mouth, burner flame, ropes and basket; returns nothing
function balloon(x, y, s, k, c1, c2, t, o = {}) {
  if (s <= 0) return; g().save(); g().translate(x, y + Math.sin(t * 1.1 + k) * 6); g().rotate(Math.sin(t * .8 + k) * .02); g().scale(s, s);
  const env = new Path2D(); env.moveTo(-60, 230); env.bezierCurveTo(-280, 110, -270, -270, 0, -270); env.bezierCurveTo(270, -270, 280, 110, 60, 230); env.closePath();
  P.cutPath(env, c1, .8, .25);
  g().save(); g().clip(env); g().fillStyle = c2; for (let i = -3; i <= 3; i += 2) { g().beginPath(); g().ellipse(i * 52, -20, 26 + Math.abs(i) * 4, 280, i * .05, 0, 6.3); g().fill(); }
  if (o.glow) { g().globalAlpha = o.glow * .55; g().fillStyle = C.glow; g().beginPath(); g().ellipse(0, 80, 220, 240, 0, 0, 6.3); g().fill(); }
  g().restore();
  if (o.iconS > 0) { blob(0, -60, 92 * o.iconS, 92 * o.iconS, C.white, k + 5, .4, .1); g().save(); g().translate(0, -60); icon(o.icon, .95 * o.iconS); g().restore(); }
  cut(-62, 222, 124, 26, 8, C.wickD, k + 6, .3);
  if (o.flame > 0) { g().save(); g().globalAlpha = .9; blob(0, 260 - 30 * o.flame, 18 + 12 * o.flame, 34 * o.flame + 10, C.flame, k + 7, 0, 0); blob(0, 266 - 20 * o.flame, 9 + 6 * o.flame, 20 * o.flame + 6, C.glow, k + 8, 0, 0); g().restore(); }
  if (o.basket !== false) { g().strokeStyle = C.rope; g().lineWidth = 4; g().beginPath(); g().moveTo(-58, 244); g().lineTo(-50, 320); g().moveTo(58, 244); g().lineTo(50, 320); g().stroke(); cut(-56, 318, 112, 84, 10, C.wick, k + 9, .6); g().fillStyle = 'rgba(122,90,58,.35)'; for (let i = 0; i < 3; i++) g().fillRect(-56, 336 + i * 22, 112, 5); }
  if (o.rosette > 0) { g().save(); g().translate(70, 350); g().scale(o.rosette, o.rosette); for (let i = 0; i < 10; i++) { const a = i * .628; blob(Math.cos(a) * 26, Math.sin(a) * 26, 18, 18, i % 2 ? C.yellow : C.orange, k + 30 + i, .2, 0); } blob(0, 0, 24, 24, C.red, k + 41, .3, 0); cut(-14, 26, 12, 50, 3, C.red, k + 42, .2); cut(4, 26, 12, 46, 3, C.red, k + 43, .2); g().restore(); }
  g().restore();
}
// a screen on a tripod with faraway learners as paper faces
function screen(x, y, s, k, t, faces = 2, lit = 1) {
  g().save(); g().translate(x, y); g().scale(s, s);
  g().strokeStyle = C.screen; g().lineWidth = 8; g().beginPath(); g().moveTo(0, -40); g().lineTo(-70, 260); g().moveTo(0, -40); g().lineTo(70, 260); g().moveTo(0, -40); g().lineTo(0, 260); g().stroke();
  cut(-170, -250, 340, 220, 18, C.screen, k, .8); cut(-154, -234, 308, 188, 10, lit > .5 ? C.skyL : C.screenL, k + 1, .2);
  if (lit > .2) { g().save(); g().globalAlpha = clamp(lit * 1.5 - .3); for (let i = 0; i < faces; i++) { const fx = faces === 1 ? 0 : -72 + i * 144, sk = SKIN[(k + i * 3) % 8]; cut(fx - 64, -224, 128, 168, 8, ['#F3E3C6', '#DCE9D6', '#E7DDF0'][i % 3], k + 2 + i, .1, 0, 0); blob(fx, -150 + Math.sin(t * 2 + i) * 2, 34, 38, sk, k + 5 + i, .3, 0); blob(fx, -178, 36, 18, HAIR[(k + i) % 8], k + 8 + i, .2, 0); blob(fx, -70, 52, 34, [C.teal, C.orange, C.plum][i % 3], k + 11 + i, .2, 0);
      g().fillStyle = '#1E1626'; g().beginPath(); g().arc(fx - 12, -152, 4.5, 0, 6.3); g().arc(fx + 12, -152, 4.5, 0, 6.3); g().fill(); g().strokeStyle = '#5A1E2A'; g().lineWidth = 4; g().beginPath(); g().arc(fx, -136, 9, .3, Math.PI - .3); g().stroke(); } g().restore(); }
  g().restore();
}
function plainGround(cam, sky, skyL, t, kSeed) {
  P.ground(cam, sky, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, sky, .3); band(-4000, -1600, 8000, 600, skyL, .2);
}

// ───────── 0. dawn on the plain: a balloon fills beside its basket; a screen brings faraway learners into the crew; devices pop up;
// far balloons rise
const fieldCam = glide('field', [-50, -200, .98], [30, -185, 1.04]);
function fieldScene(t) {
  const cam = fieldCam(t);
  plainGround(cam, C.dawn, C.dawnL, t); blob(380, -1150 + 20 * Math.sin(t * .2), 90, 90, '#F7B26A', 901, .1, 0);
  for (let i = 0; i < 2; i++) cloud(-700 + ((i * 900 + t * 25) % 2000), -1450 - i * 60, .8, 910 + i * 3, '#FFF1E4');
  layer(g(), cam, W, FY, .6);
  band(-4000, -820, 8000, 900, C.hillD, .3); const hp = new Path2D(); hp.moveTo(-1400, -820); hp.quadraticCurveTo(-700, -980, 0, -840); hp.quadraticCurveTo(700, -960, 1400, -820); hp.lineTo(1400, -700); hp.lineTo(-1400, -700); hp.closePath(); P.cutPath(hp, C.hill, .2, .2);
  // far balloons rise for the world's languages
  [[-560, C.red, C.yellow], [-260, C.blue, C.white], [300, C.plum, C.pink], [560, C.green, C.yellow]].forEach(([x, a, b], i) => { const r = eio(seg(t, wt('s1', 12) - .3 + i * .2, wt('s1', 12) + 2.2 + i * .2)); if (r > 0) balloon(x, lerp(-760, -1080 - (i % 2) * 70, r), .22, 20 + i * 50, a, b, t, { flame: .6 }); });
  layer(g(), cam, W, FY, 1);
  band(-4000, -700, 8000, 560, C.plain, .4); band(-4000, -160, 8000, 2400, C.grass, .4);
  // the balloon fills beside its basket
  const fill = eio(seg(t, .2, 3.2));
  balloon(40, -1000 + 260 * (1 - fill), lerp(.5, 1.05, fill), 200, C.teal, C.yellow, t, { flame: .4 + .6 * Math.abs(Math.sin(t * 3)) * (1 - fill * .5), basket: false });
  g().strokeStyle = C.rope; g().lineWidth = 5; g().beginPath(); g().moveTo(-20, -740 + 260 * (1 - fill) * 1.05); g().lineTo(-60, -300); g().moveTo(100, -740 + 260 * (1 - fill) * 1.05); g().lineTo(140, -300); g().stroke();
  cut(-90, -320, 260, 170, 14, C.wick, 210, .8); g().fillStyle = 'rgba(122,90,58,.35)'; for (let i = 0; i < 5; i++) g().fillRect(-90, -290 + i * 28, 260, 6);
  // hybrid: the screen on its tripod lights with two faraway learners
  const hy = SPR.card(t, wt('s1', 4) - .3);
  screen(-130, -560, .62, 220, t, 2, clamp(hy));
  // technology-intensive: devices pop round the basket
  [[260, -560, 0], [380, -430, 4], [180, -420, 5]].forEach(([x, y, k], i) => { const s0 = SPR.card(t, wt('s1', 5) - .2 + i * .15); if (s0 <= 0) return; g().save(); g().translate(x, y + Math.sin(t * 2 + i) * 5); blob(0, 0, 56 * Math.min(1.05, s0), 56 * Math.min(1.05, s0), C.white, 230 + i, .4, .1); icon(k, .58 * Math.min(1, s0)); g().restore(); });
  // preparing to teach, and already teaching: a glow behind the student, then behind the mentor
  const pr = seg(t, wt('s1', 9) - .2, wt('s1', 13) + .3), al = seg(t, wt('s1', 17) - .2, VEND('s1') + .3);
  for (const [x, u] of [[310, pr], [-360, al]]) if (u > 0 && u < 1) { g().save(); g().globalAlpha = .45 * Math.sin(u * Math.PI); blob(x, -300, 170, 260, C.glow, 0, 0, 0); g().restore(); }
  person('mentor', { x: -360, y: 30, s: .86, turn: .3, gaze: t < wt('s1', 4) ? [.7, -.8] : [.4, -.6], expr: states(t, [[0, 'neutral'], [wt('s1', 4), 'curious'], [wt('s1', 17), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s1', 17) - .3, 'wave'], [VEND('s1'), 'rest']]), armR: states(t, [[0, 'rest'], [wt('s1', 4) - .3, 'point'], [wt('s1', 7), 'rest']]) }, t);
  person('student', { x: 310, y: 30, s: .86, turn: -.3, gaze: t < 3 ? [-.2, -.95] : [-.5, -.7], expr: states(t, [[0, 'curious'], [wt('s1', 9), 'pleased']]), armL: 'rest', armR: 'rest', prop: { type: 'book', hand: 'L' } }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.grassD, .35); for (let i = 0; i < 6; i++) blob(-620 + i * 250, 170 + (i % 2) * 20, 70, 26, C.plainD, 240 + i, .5); P.plant(-500, 160, .8, 250, C.orange);
  return cam;
}

// ───────── 1. mid-morning: five balloons go up one by one, each with one topic's picture
const launchCam = glide('launch', [-30, -200, 1.0], [30, -190, 1.04]);
const TOP = [[-300, -1060, C.blue, C.white, 0, 2], [40, -1140, C.orange, C.yellow, 1, 4], [330, -1000, C.plum, C.pink, 2, 8], [-200, -780, C.red, C.yellow, 3, 11], [220, -760, C.teal, C.white, 4, 13]];
function launchScene(t) {
  const cam = launchCam(t);
  plainGround(cam, C.sky, C.skyL, t);
  for (let i = 0; i < 3; i++) cloud(-800 + ((i * 700 + t * 30) % 2100), -1350 - i * 140, .7, 920 + i * 3);
  layer(g(), cam, W, FY, .6); band(-4000, -560, 8000, 900, C.hill, .3);
  layer(g(), cam, W, FY, 1);
  band(-4000, -480, 8000, 340, C.plain, .4); band(-4000, -160, 8000, 2400, C.grass, .4);
  TOP.forEach(([x, y, a, b, ic, w], i) => { const t0 = wt('s2', w) - .5, r = eio(seg(t, t0, t0 + 1.4)); if (r <= 0) return;
    const lit = clamp(SPR.card(t, wt('s2', w) - .15)); balloon(x, lerp(-200, y, r), .5, 300 + i * 40, a, b, t, { icon: ic, iconS: lit, flame: r < 1 ? 1 : .4 }); });
  // the crew on the ground watching
  person('colleague', { x: -330, y: 30, s: .86, turn: .25, gaze: [.3, -.95], expr: states(t, [[0, 'curious'], [wt('s2', 8), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s2', 4) - .3, 'point'], [wt('s2', 8), 'rest']]) }, t);
  person('student', { x: 320, y: 30, s: .86, turn: -.25, gaze: [-.3, -.95], expr: states(t, [[0, 'curious'], [wt('s2', 11), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s2', 11) - .3, 'raise'], [VEND('s2'), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.grassD, .35); for (let i = 0; i < 6; i++) blob(-620 + i * 250, 170 + (i % 2) * 20, 70, 26, C.plainD, 340 + i, .5); P.plant(480, 160, .8, 350, C.blue);
  return cam;
}

// ───────── 2. the launch field: a crew in a tethered basket gets a job card; their talk shows a tangle; a tool is handed up just then
const taskCam = glide('task', [-30, -200, 1.0], [30, -185, 1.05]);
function taskScene(t) {
  const cam = taskCam(t);
  plainGround(cam, C.sky, C.skyL, t);
  for (let i = 0; i < 2; i++) cloud(-700 + ((i * 900 + t * 30) % 2000), -1400 - i * 80, .7, 930 + i * 3);
  layer(g(), cam, W, FY, .6); band(-4000, -560, 8000, 900, C.hill, .3);
  // the target cross out on the field
  g().save(); g().translate(560, -520); g().scale(1, .35); g().fillStyle = C.white; g().fillRect(-150, -26, 300, 52); g().fillRect(-26, -150, 52, 300); g().restore();
  layer(g(), cam, W, FY, 1);
  band(-4000, -480, 8000, 340, C.plain, .4); band(-4000, -160, 8000, 2400, C.grass, .4);
  // the tethered balloon over the basket
  balloon(-60, -1040, .95, 400, C.red, C.white, t, { flame: .5 + .3 * Math.abs(Math.sin(t * 2.5)), basket: false });
  g().strokeStyle = C.rope; g().lineWidth = 5; g().beginPath(); g().moveTo(-120, -820); g().lineTo(-300, -180); g().moveTo(0, -820); g().lineTo(190, -180); g().stroke();
  // the job card: a target to reach
  const jc = SPR.card(t, wt('s3', 11) - .3);
  if (jc > 0) { const o = Math.min(1.05, jc); g().save(); g().translate(360, -820); g().rotate(.06); g().scale(o, o); cut(-110, -90, 220, 180, 12, C.paper, 420, .7); g().save(); g().scale(1, .5); g().fillStyle = C.red; g().fillRect(-70, -14, 140, 28); g().fillRect(-14, -70, 28, 140); g().restore(); blob(0, -50, 18, 18, C.teal, 421, .2, 0); g().strokeStyle = C.teal; g().lineWidth = 5; g().setLineDash([8, 8]); g().beginPath(); g().moveTo(-80, 60); g().quadraticCurveTo(-40, -40, 0, -32); g().stroke(); g().setLineDash([]); g().restore(); }
  // their talk: on "with the language" bubbles; on "grammar and vocabulary" one shows a tangle; a tool card goes up and tidies it
  const tk = SPR.card(t, wt('s3', 16) - .3), tg = seg(t, wt('s3', 20) - .2, wt('s3', 20) + .3), fix = eio(seg(t, wt('s3', 25) - .1, wt('s3', 28) + .2));
  const tool = eio(seg(t, wt('s3', 22) - .3, wt('s3', 25) - .1));
  if (tk > 0) { const s0 = .8 * Math.min(1.05, tk);
    bubble(-330, -720, s0, 'dot', C.white, 'rgba(43,34,56,.6)', 430, 1);
    g().save(); g().translate(80, -760); g().scale(s0, s0); const tp = new Path2D(); tp.moveTo(-20, 40); tp.lineTo(-70, 100); tp.lineTo(30, 46); tp.closePath(); P.cutPath(tp, C.white, .5, 0); blob(0, 0, 120, 70, C.white, 431, .6, .2);
    g().globalAlpha = 1 - fix; marks(tg > 0 ? 'tangle' : 'dot', -76, -18, 152, 2); g().globalAlpha = fix; marks('dot', -76, -18, 152, 2); g().restore();
    if (tg > 0 && fix < 1) { g().save(); g().globalAlpha = (1 - fix); g().fillStyle = ACC.R; blob(150, -820, 14, 14, ACC.R, 0, 0, 0); g().restore(); } }
  // the tool card (block marks) is handed up from the mentor's box to the tangled bubble
  const mx = 420, my = -360;
  cut(mx - 70, -230, 140, 80, 10, C.blue, 440, .7); cut(mx - 76, -244, 152, 20, 6, '#2E5590', 441, .4);
  if (tool > 0 && fix < 1) { const x = lerp(mx, 120, tool), y = lerp(-260, -760, tool) - Math.sin(tool * Math.PI) * 120; g().save(); g().translate(x, y); g().rotate((1 - tool) * .6); cut(-56, -36, 112, 72, 8, C.paper, 442, .5); marks('blocks', -42, -8, 84, 2, 'rgba(43,34,56,.6)', 22); g().restore(); }
  check(220, -880, Math.min(1, SPR.card(t, wt('s3', 28))) * 1.2);
  // the crew inside the basket (drawn before its front), and the mentor beside it
  person('colleague', { x: -190, y: 30, s: .86, turn: .3, gaze: t < wt('s3', 11) ? [.5, -.6] : [.8, -.6], expr: states(t, [[0, 'neutral'], [wt('s3', 11), 'curious'], [wt('s3', 28), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s3', 11) - .3, 'point'], [wt('s3', 15), 'rest']]) }, t);
  person('student', { x: 60, y: 30, s: .86, turn: -.1, gaze: t < wt('s3', 20) ? [-.6, -.5] : t < wt('s3', 25) ? [.7, -.5] : [.3, -.8], expr: states(t, [[0, 'curious'], [wt('s3', 20), 'unsure'], [wt('s3', 26), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s3', 24) - .2, 'raise'], [wt('s3', 28), 'rest']]) }, t);
  cut(-330, -170, 540, 210, 22, C.wick, 450, .9); g().fillStyle = 'rgba(122,90,58,.35)'; for (let i = 0; i < 4; i++) g().fillRect(-330, -140 + i * 48, 540, 8); cut(-340, -182, 560, 30, 12, C.wickL, 451, .4);
  person('mentor', { x: 400, y: 30, s: .86, turn: -.35, gaze: t < wt('s3', 22) ? [-.7, -.6] : [-.6, -.8], expr: states(t, [[0, 'neutral'], [wt('s3', 22), 'curious'], [wt('s3', 28), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s3', 22) - .3, 'present'], [wt('s3', 26), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.grassD, .35); for (let i = 0; i < 6; i++) blob(-620 + i * 250, 170 + (i % 2) * 20, 70, 26, C.plainD, 460 + i, .5);
  return cam;
}

// ───────── 3. the afternoon flight: an altimeter read in flight turns the burner up (formative); the landing on the cross earns a
// rosette (summative)
const flightCam = glide('flight', [-20, -200, 1.0], [30, -190, 1.04]);
function flightScene(t) {
  const cam = flightCam(t);
  plainGround(cam, C.aft, C.skyL, t);
  for (let i = 0; i < 3; i++) cloud(-800 + ((i * 700 + t * 30) % 2100), -1380 - i * 120, .7, 940 + i * 3);
  layer(g(), cam, W, FY, .6); band(-4000, -560, 8000, 900, C.hill, .3);
  layer(g(), cam, W, FY, 1);
  band(-4000, -480, 8000, 340, C.plain, .4); band(-4000, -160, 8000, 2400, C.grass, .4);
  // the target cross on the field
  g().save(); g().translate(250, -300); g().scale(1, .32); g().fillStyle = C.white; g().fillRect(-170, -30, 340, 60); g().fillRect(-30, -170, 60, 340); g().restore();
  // the flight path: drifting low, corrected by the burner, then down onto the cross
  const [t0] = span('flight'), corr = eio(seg(t, wt('s4', 9) - .2, wt('s4', 12) + .3)), land = eio(seg(t, wt('s4', 13) - .3, wt('s4', 16) + .2));
  const u = seg(t, t0, wt('s4', 13));
  let bx = lerp(-520, 60, u), by = lerp(-900, -760, u) - 220 * corr;
  bx = lerp(bx, 250, land); by = lerp(by, -500, land);
  const flame = corr > 0 && corr < 1 ? 1 : land > 0 ? .2 : .4;
  balloon(bx, by, .62, 500, C.yellow, C.orange, t, { flame, rosette: clamp(SPR.card(t, wt('s4', 15) - .1)) });
  // the altimeter: read while flying (gathers evidence), its arrow points at the burner (teaching can change)
  const al = SPR.card(t, wt('s4', 1) - .3), alOut = 1 - seg(t, wt('s4', 13) - .4, wt('s4', 13));
  if (al > 0 && alOut > 0) { const o = Math.min(1.05, al) * alOut, ang = -2.2 + 1.2 * seg(t, wt('s4', 3) - .2, wt('s4', 4) + .4) + 1.6 * corr; g().save(); g().translate(360, -1130); g().scale(o * .9, o * .9);
    blob(0, 0, 130, 130, C.white, 510, .7, .1); g().strokeStyle = C.ink; g().lineWidth = 6; for (let i = 0; i < 9; i++) { const a = -2.6 + i * .65; g().beginPath(); g().moveTo(Math.cos(a) * 92, Math.sin(a) * 92); g().lineTo(Math.cos(a) * 112, Math.sin(a) * 112); g().stroke(); }
    g().strokeStyle = ACC.R; g().lineWidth = 10; g().lineCap = 'round'; g().beginPath(); g().moveTo(0, 0); g().lineTo(Math.cos(ang) * 84, Math.sin(ang) * 84); g().stroke(); blob(0, 0, 14, 14, C.ink, 511, 0, 0);
    // evidence dots gather round the dial
    for (let i = 0; i < 5; i++) { const s0 = clamp(SPR.card(t, wt('s4', 4) - .2 + i * .1)); if (s0 > 0) blob(-130 + i * 65, 170, 12 * s0, 12 * s0, C.teal, 512 + i, .2, 0); }
    g().restore();
    const ar = seg(t, wt('s4', 9) - .3, wt('s4', 10)); if (ar > 0) { g().save(); g().globalAlpha = alOut; g().strokeStyle = ACC.T; g().lineWidth = 8; g().lineCap = 'round'; const ex = lerp(250, bx + 30, ar), ey = lerp(-1040, by + 150, ar); g().beginPath(); g().moveTo(250, -1040); g().quadraticCurveTo(150, -900, ex, ey); g().stroke(); g().restore(); } }
  person('mentor', { x: -380, y: 30, s: .86, turn: .3, gaze: [.6, -.8], expr: states(t, [[0, 'neutral'], [wt('s4', 10), 'curious'], [wt('s4', 15), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s4', 2) - .3, 'point'], [wt('s4', 6), 'rest'], [wt('s4', 15) - .3, 'wave'], [VEND('s4'), 'rest']]) }, t);
  person('student', { x: -110, y: 30, s: .86, turn: .2, gaze: t < wt('s4', 13) ? [.2, -.95] : [.7, -.6], expr: states(t, [[0, 'curious'], [wt('s4', 12), 'pleased']]), armL: 'rest', armR: 'rest', prop: { type: 'tablet', hand: 'L' } }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.grassD, .35); for (let i = 0; i < 6; i++) blob(-620 + i * 250, 170 + (i % 2) * 20, 70, 26, C.plainD, 560 + i, .5); P.plant(500, 160, .8, 570, C.red);
  return cam;
}

// ───────── 4. the evening glow: a lesson drawn up as a blueprint; bubbles pass between the people on the field and the screen
const glowCam = glide('glow', [-30, -200, 1.0], [30, -185, 1.05]);
function glowScene(t) {
  const cam = glowCam(t);
  plainGround(cam, C.eve, C.eveL, t); layer(g(), cam, W, FY, .35); band(-4000, -1100, 8000, 400, C.eveH, .2);
  for (let i = 0; i < 18; i++) { const tw = .5 + .5 * Math.sin(t * 3 + i * 1.7); blob(-900 + h1(i) * 1800, -1700 + h1(i + 40) * 700, 4 + 3 * tw, 4 + 3 * tw, C.white, 0, 0, 0); }
  layer(g(), cam, W, FY, .6); band(-4000, -560, 8000, 900, '#4E5A6E', .3);
  [[-560, C.red, C.yellow], [520, C.blue, C.white]].forEach(([x, a, b], i) => balloon(x, -760, .3, 600 + i * 40, a, b, t, { glow: .6 + .4 * Math.abs(Math.sin(t * 2 + i)), flame: .8 }));
  layer(g(), cam, W, FY, 1);
  band(-4000, -480, 8000, 340, '#6E7A52', .4); band(-4000, -160, 8000, 2400, '#7E8E58', .4);
  balloon(0, -1060, .85, 620, C.teal, C.yellow, t, { glow: .5 + .5 * Math.abs(Math.sin(t * 1.6)), flame: .7, basket: false });
  g().strokeStyle = C.rope; g().lineWidth = 5; g().beginPath(); g().moveTo(-50, -860); g().lineTo(-120, -330); g().moveTo(50, -860); g().lineTo(120, -330); g().stroke(); cut(-150, -340, 300, 190, 14, C.wick, 630, .7);
  // built to be online: a blueprint drawn up on the tripod screen's easel
  const bp = SPR.card(t, wt('s5', 8) - .3);
  if (bp > 0) { const o = Math.min(1.05, bp); g().save(); g().translate(-300, -760); g().rotate(-.05); g().scale(o, o); cut(-150, -110, 300, 220, 8, C.blueprint, 640, .7); g().strokeStyle = 'rgba(255,255,255,.25)'; g().lineWidth = 2; for (let i = 1; i < 6; i++) { g().beginPath(); g().moveTo(-150 + i * 50, -110); g().lineTo(-150 + i * 50, 110); g().stroke(); } for (let i = 1; i < 4; i++) { g().beginPath(); g().moveTo(-150, -110 + i * 55); g().lineTo(150, -110 + i * 55); g().stroke(); }
    g().strokeStyle = C.white; g().lineWidth = 5; g().strokeRect(-110, -70, 80, 60); g().beginPath(); g().arc(60, -40, 30, 0, 6.3); g().stroke(); g().beginPath(); g().moveTo(-30, -40); g().lineTo(30, -40); g().moveTo(60, -10); g().lineTo(60, 50); g().lineTo(-70, 50); g().lineTo(-70, -10); g().stroke(); g().restore(); }
  screen(330, -560, .66, 650, t, 2, 1);
  // plenty of chances to talk: bubbles pass between the screen and the people on the field
  for (let i = 0; i < 4; i++) { const t0 = wt('s5', 12) - .3 + i * .45, s0 = SPR.card(t, t0), out = 1 - seg(t, VEND('s5') + .2, VEND('s5') + .5); if (s0 <= 0) continue;
    const from = i % 2 ? [260, -800] : [-360, -560], to = i % 2 ? [-150, -660 - i * 40] : [150, -700 - i * 40], u = eio(seg(t, t0, t0 + .6));
    bubble(lerp(from[0], to[0], u), lerp(from[1], to[1], u), .42 * Math.min(1, s0) * out, ['wave', 'dot', 'blocks', 'wave'][i], [C.white, C.glow, C.white, C.glow][i], 'rgba(43,34,56,.6)', 660 + i, i % 2 ? 1 : -1); }
  person('student', { x: -360, y: 30, s: .86, turn: .3, gaze: t < wt('s5', 12) ? [-.2, -.8] : [.8, -.5], expr: states(t, [[0, 'curious'], [wt('s5', 13), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s5', 8) - .3, 'point'], [wt('s5', 11), 'rest']]), armR: states(t, [[0, 'rest'], [wt('s5', 17) - .3, 'wave'], [VEND('s5'), 'rest']]) }, t);
  person('colleague', { x: 120, y: 30, s: .86, turn: .1, gaze: [.6, -.6], expr: states(t, [[0, 'neutral'], [wt('s5', 15), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s5', 16) - .3, 'open'], [VEND('s5'), 'rest']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, '#5E6E44', .35); for (let i = 0; i < 6; i++) blob(-620 + i * 250, 170 + (i % 2) * 20, 70, 26, '#4E5E38', 680 + i, .5);
  for (let i = 0; i < 5; i++) { const lx = -480 + i * 240; g().strokeStyle = 'rgba(40,30,20,.6)'; g().lineWidth = 3; g().beginPath(); g().moveTo(lx, 120); g().lineTo(lx, 60); g().stroke(); blob(lx, 52, 14, 14, C.glow, 690 + i, .2, 0); }
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 455', C.white, C.teal, -.02, 96], ['Learning and Teaching', C.ink, C.yellow, .02, 60], ['World Languages', C.white, C.red, -.015, 64]];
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
const SCN = { field: fieldScene, launch: launchScene, task: taskScene, flight: flightScene, glow: glowScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'slideUp') P.slide(M, A, B, u, -1, true);
    else if (tr.kind === 'iris') iris(M, A, B, u, 540 + 40, 1540 + (-1140 + 190) - 60, 40);
    else if (tr.kind === 'clock') P.clockWipe(M, A, B, u, 540, 900);
    else if (tr.kind === 'blinds') P.blinds(M, A, B, u, 8, true);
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
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.teal; M.fillText('COURSES · SLS 455', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Learning and Teaching', y0 + 130, C.ink, C.yellow, -.03, 58], ['World Languages', y0 + 245, C.white, C.red, .02, 62]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: “Topics are online', 'learning, curriculum and lesson planning,', 'assessment, language teaching approaches, and', 'technology for learning world languages.”', '', 'To see when SLS 455 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 390 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 455 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: .2, type: 'fire' }, { t: VO.s1 - .5, type: 'title' });
EV.push({ t: wt('s1', 4) - .3, type: 'blink', pan: -.2 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('s1', 5) - .2 + i * .15, type: 'dot', i, n: 3, pan: .2 + i * .1 });
EV.push({ t: wt('s1', 12) - .3, type: 'grow', d: 1.2, pan: 0 }, { t: wt('s1', 17) - .2, type: 'ding', pan: -.3 });
EV.push({ t: TR[0].t0, type: 'whip', d: .8, pan: 0 });
TOP.forEach(([x, , , , , w], i) => EV.push({ t: wt('s2', w) - .5, type: 'fire', pan: x / 600 }, { t: wt('s2', w) - .15, type: 'pop', pan: x / 600 }));
EV.push({ t: TR[1].t0, type: 'zoom', pan: 0 });
EV.push({ t: wt('s3', 11) - .3, type: 'flip', pan: .4 }, { t: wt('s3', 16) - .3, type: 'bubble', n: 2, pan: -.1 }, { t: wt('s3', 20) - .2, type: 'wobble', d: .5, pan: .1 }, { t: wt('s3', 22) - .3, type: 'toss', pan: .3 }, { t: wt('s3', 28), type: 'ding', pan: .2 });
EV.push({ t: TR[2].t0, type: 'wipe', d: .8, pan: 0 });
EV.push({ t: wt('s4', 1) - .3, type: 'pop', pan: -.4 });
for (let i = 0; i < 5; i++) EV.push({ t: wt('s4', 4) - .2 + i * .1, type: 'tick', pan: -.4 + i * .1 });
EV.push({ t: wt('s4', 9) - .2, type: 'fire', pan: 0 }, { t: wt('s4', 16), type: 'land', pan: .3 }, { t: wt('s4', 15) - .1, type: 'ding', pan: .3 });
EV.push({ t: TR[3].t0, type: 'wipe', d: .9, pan: 0 });
EV.push({ t: wt('s5', 8) - .3, type: 'paper', pan: -.3 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('s5', 12) - .3 + i * .45, type: 'bubble', n: 2, pan: i % 2 ? .3 : -.3 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
