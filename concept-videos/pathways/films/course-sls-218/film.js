// SLS 218, Introduction to Second Language Learning and Technology (vertical course film, 1080 x 1920, 30 fps), cut-paper look
// (kit/paper.js).
// World: an evening fair of machines, from the gate at dusk to the big ride after dark. At the gate a wheel turns with one
// language technology in each car (a book, a cassette player, a screen, a phone, a video call, a chat); at a weighing stall a
// new app and an older machine sit on the pans of a balance while plus and minus tokens drop on both; in a project tent four
// learners build a paper bridge together with a partner class on a tablet; at a fortune-machine booth an automaton marks a
// learner's bubble and hands out the next card (a tutor); across the fairground two learners talk through two screens and the
// screens judge nothing (a tool); two identical stalls hold the same voice recorder, one used and answered, one left in its
// cobweb; and at the big ride a line of learners, each with a phone, passes further gates for skills, support and language
// coverage.
// Care taken: technologies are drawn as plain icons, never real products, logos or brands. Speech and writing are abstract marks
// only (waves, dots, blocks, zigzags). Learners of varied skin tones are drawn as ordinary fairgoers with no cultural costume.
// Scene changes, in this order: the wheel's spoke sweeping round, stall doors swinging open, booth curtains, flipping tiles, a
// sideways slide, a fold. The title is shown in silence first; the end title is an opaque panel legible from its first frame.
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

const GAP = { t1: 1.3, t2: .2, t3: .2, t4: .2, t5: .2, t6: .2 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 't6';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'gate', b: 'weigh', kind: 'clock', t0: VO.t2 - .5, d: .85 },
  { a: 'weigh', b: 'build', kind: 'barn', t0: VO.t3 - .5, d: .8 },
  { a: 'build', b: 'tutor', kind: 'curtain', t0: VO.t4 - .55, d: .9 },
  { a: 'tutor', b: 'tool', kind: 'tiles', t0: wt('t4', 16) - .35, d: .7 },
  { a: 'tool', b: 'same', kind: 'slide', t0: VO.t5 - .5, d: .75 },
  { a: 'same', b: 'gates', kind: 'fold', t0: VO.t6 - .5, d: .8 },
];
const SCENE_AT = t => { let s = 'gate'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const scr = (cam, x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + FY];
const CAPY = 400;

const C = { sky: '#3F3A72', skyM: '#6A4F86', skyL: '#C9799A', glow: '#F2B27E', grass: '#3E5C52', grassD: '#2E463F', path: '#C9A27A', pathD: '#A9825E',
  cream: '#F6EEDD', white: '#FFFBF1', ink: '#2B2238', red: '#C8413A', redD: '#952C2A', stripe: '#F3E3C4', teal: '#2A8C88', tealD: '#1D6461',
  sun: '#F2B53A', sunD: '#C98A1E', plum: '#7A4E92', blue: '#4A6CB0', blueD: '#33508A', mint: '#7FC6A4', rose: '#E58A7A', wood: '#A87148', woodD: '#6E4428',
  canvas: '#EBD8B4', canvasD: '#D3B98E', steel: '#9AA3B5', steelD: '#6D7689', bulb: '#FFE39A' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  t1: [[2, 3, 3, 3], { 6: ACC.T, 10: ACC.R }],
  t2: [[3, 3, 4, 4], { 3: ACC.T, 5: ACC.R, 8: ACC.B, 12: ACC.P }],
  t3: [[4, 4, 3, 3], { 3: ACC.R, 8: ACC.T, 10: ACC.P }],
  t4: [[5, 4, 3, 3, 4, 3, 4], { 9: ACC.R, 12: ACC.R, 19: ACC.T, 25: ACC.T }],
  t5: [[5, 3, 4, 4, 6], { 2: ACC.T, 5: ACC.R, 13: ACC.B, 19: ACC.P }],
  t6: [[4, 5, 4, 5], { 3: ACC.B, 7: ACC.R, 9: ACC.T, 10: ACC.T, 12: ACC.P, 13: ACC.P }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F', '#D8A47A'];
const HAIR = ['#2A1A14', '#5A3A22', '#1C1310', '#3B3040', '#7A4A2A', '#B8B2BE', '#2A1A14', '#4A3024'];
function extra(x, y, s, i, top, t = 0, look = 0, walk = 0) {
  const bob = walk ? -Math.abs(Math.sin(t * 7 + i)) * 14 : Math.sin(Math.floor(t * 12) / 12 * 2.4 + i) * 3;
  g().save(); g().translate(x, y + bob); g().scale(s, s);
  if (walk) for (const sd of [-1, 1]) cut(sd * 30 - 14 + Math.sin(t * 7 + i + (sd > 0 ? 3.1 : 0)) * 14, -40, 28, 60, 10, '#3B3551', 0, .4, 0, 0);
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
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
function bubble(x, y, s, kind, col = C.white, ink = 'rgba(43,34,56,.6)', k = 0, tail = -1, rows = 2) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s);
  const tp = new Path2D(); tp.moveTo(-20 * tail, 40); tp.lineTo(-70 * tail, 100); tp.lineTo(30 * tail, 46); tp.closePath(); P.cutPath(tp, col, .5, 0);
  blob(0, 0, 120, 70, col, k, .6, .2); marks(kind, -76, -18 - (rows - 2) * 14, 152, rows, ink, 30);
  g().restore();
}
function check(x, y, s, col = ACC.T, lw = 10) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = lw; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function cross(x, y, s, col = C.red, lw = 10) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = lw; g().lineCap = 'round'; g().beginPath(); g().moveTo(-18, -18); g().lineTo(18, 18); g().moveTo(18, -18); g().lineTo(-18, 18); g().stroke(); g().restore(); }
function star(x, y, s, col = C.sun) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 22 : 54; i ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); P.cutPath(p, col, .6, 0); g().restore(); }
// a plus or minus token (a paper disc)
function token(x, y, s, plus, k = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); blob(0, 0, 34, 34, plus ? C.mint : C.rose, k, .5, 0); g().fillStyle = plus ? '#1D5A44' : '#7A2626'; g().fillRect(-17, -5, 34, 10); if (plus) g().fillRect(-5, -17, 10, 34); g().restore(); }
// technology icons, plain paper shapes (no brands)
function icon(kind, x, y, s, k = 0, lit = 1) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s);
  if (kind === 'book') { cut(-60, -40, 120, 80, 6, C.teal, k, .5); cut(-54, -34, 52, 68, 4, C.white, 0, .2, 0, 0); cut(2, -34, 52, 68, 4, C.white, 0, .2, 0, 0); marks('wave', -46, -18, 36, 3, 'rgba(43,34,56,.4)', 16); marks('wave', 10, -18, 36, 3, 'rgba(43,34,56,.4)', 16); }
  else if (kind === 'tape') { cut(-70, -44, 140, 88, 10, C.sunD, k, .5); cut(-50, -30, 100, 40, 6, C.ink, 0, .2, 0, 0); for (const sx of [-26, 26]) { g().fillStyle = C.white; g().beginPath(); g().arc(sx, -10, 12, 0, 6.3); g().fill(); } cut(-40, 20, 80, 14, 4, C.stripe, 0, 0, 0, 0); }
  else if (kind === 'screen') { cut(-70, -54, 140, 96, 8, C.steelD, k, .5); cut(-60, -46, 120, 78, 4, lit ? '#BFE3EA' : '#5A6474', 0, 0, 0, 0); cut(-14, 42, 28, 18, 2, C.steelD, 0, 0, 0, 0); cut(-40, 58, 80, 10, 4, C.steelD, 0, 0, 0, 0); if (lit) marks('block', -48, -26, 96, 3, 'rgba(43,34,56,.4)', 22); }
  else if (kind === 'phone') { cut(-34, -64, 68, 128, 14, C.ink, k, .5); cut(-27, -52, 54, 100, 6, lit ? '#BFE3EA' : '#4A5262', 0, 0, 0, 0); if (lit) for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 2; c2++) cut(-21 + c2 * 24, -44 + r * 30, 18, 22, 5, [C.red, C.teal, C.sun, C.plum, C.blue, C.mint][r * 2 + c2], 0, 0, 0, 0); }
  else if (kind === 'call') { cut(-74, -54, 148, 100, 10, C.ink, k, .5); cut(-66, -46, 64, 84, 6, '#F3C9A8', 0, 0, 0, 0); cut(2, -46, 64, 84, 6, '#CFE0F0', 0, 0, 0, 0); blob(-34, -8, 18, 20, SKIN[0], 0, 0, 0); blob(34, -8, 18, 20, SKIN[3], 0, 0, 0); }
  else if (kind === 'chat') { blob(-18, -12, 54, 34, C.white, k, .5, 0); blob(26, 22, 46, 28, C.mint, k + 1, .5, 0); marks('dot', -48, -14, 56, 1, 'rgba(43,34,56,.5)'); marks('block', 2, 22, 46, 1, 'rgba(43,34,56,.5)'); }
  else if (kind === 'gear') { const p = new Path2D(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = i % 2 ? 40 : 54; i ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(r, 0); } p.closePath(); P.cutPath(p, C.steel, .5, 0); blob(0, 0, 16, 16, C.ink, 0, 0, 0); }
  else if (kind === 'hand') { blob(0, 10, 40, 34, '#D8A47A', k, .5, 0); for (let i = 0; i < 4; i++) cut(-34 + i * 18, -44 + Math.abs(i - 1.5) * 6, 16, 50, 8, '#D8A47A', 0, .2, 0, 0); cut(28, -6, 40, 16, 8, '#D8A47A', 0, .2, -.5, 0); }
  else if (kind === 'langs') { const kk = ['wave', 'dot', 'block', 'zig']; kk.forEach((m, i) => { const xx = -78 + i * 52; cut(xx - 22, -26, 44, 52, 8, i < lit ? C.white : '#8A8494', 0, .3, 0, 0); marks(m, xx - 14, -8, 28, 2, i < lit ? 'rgba(43,34,56,.6)' : 'rgba(43,34,56,.25)', 16); }); }
  g().restore();
}
// a string of fair lights between two points, sagging; bulbs twinkle on twos
function lights(x0, y0, x1, y1, sag, n, t, k = 0, on = 1) {
  g().save(); g().strokeStyle = 'rgba(43,34,56,.6)'; g().lineWidth = 3; g().beginPath();
  const pt = u => [lerp(x0, x1, u), lerp(y0, y1, u) + Math.sin(u * Math.PI) * sag];
  for (let i = 0; i <= 20; i++) { const [x, y] = pt(i / 20); i ? g().lineTo(x, y) : g().moveTo(x, y); } g().stroke();
  for (let i = 1; i < n; i++) { const [x, y] = pt(i / n), tw = .7 + .3 * Math.sin(Math.floor(t * 12) * .9 + i * 2.3 + k), col = ['#FFE39A', '#FF9C8A', '#9FE3D0', '#FFD06A'][i % 4];
    if (on > 0) { g().globalAlpha = .35 * tw * on; g().fillStyle = col; g().beginPath(); g().arc(x, y + 14, 26, 0, 6.3); g().fill(); }
    g().globalAlpha = 1; g().fillStyle = on > 0 ? col : '#8A8494'; g().beginPath(); g().arc(x, y + 14, 11, 0, 6.3); g().fill(); }
  g().restore();
}
// the dusk sky and fairground, shared by the outdoor scenes
function dusk(cam, t, k = 0, dark = 0) {
  P.ground(cam, C.sky, .4); layer(g(), cam, W, FY, .4);
  band(-6000, -6000, 12000, 4650, dark ? '#2E2A58' : C.sky, .3);
  band(-6000, -1350, 12000, 260, C.skyM, .3); band(-6000, -1090, 12000, 200, C.skyL, .3); band(-6000, -890, 12000, 2000, C.glow, .3);
  for (let i = 0; i < 14; i++) { const x = -1400 + h1(i + k) * 2800, y = -1600 + h1(i * 3 + k) * 300; g().fillStyle = 'rgba(255,246,214,' + (.5 + .4 * Math.sin(t * 2 + i)) + ')'; g().beginPath(); g().arc(x, y, 5, 0, 6.3); g().fill(); }
}
function tent(x, y, w, h, col, k, t) {   // a striped fair tent seen from the front
  const p = new Path2D(); p.moveTo(x - w / 2, y); p.lineTo(x - w / 2, y - h * .55); p.lineTo(x, y - h); p.lineTo(x + w / 2, y - h * .55); p.lineTo(x + w / 2, y); p.closePath(); P.cutPath(p, C.stripe, .7, .25);
  g().save(); g().clip(p); for (let i = 0; i < 8; i++) { if (i % 2) continue; g().fillStyle = col; g().beginPath(); g().moveTo(x, y - h); g().lineTo(x - w / 2 + i * w / 8, y + 10); g().lineTo(x - w / 2 + (i + 1) * w / 8, y + 10); g().closePath(); g().fill(); } g().restore();
  cut(x - 4, y - h - 70, 8, 74, 2, C.woodD, 0, .3, 0, 0); const f = new Path2D(); f.moveTo(x + 4, y - h - 70); f.lineTo(x + 60 + Math.sin(t * 4 + k) * 6, y - h - 52); f.lineTo(x + 4, y - h - 36); f.closePath(); P.cutPath(f, C.sun, .3, 0);
}

// ───────── 0. the gate at dusk: a wheel turns with one language technology in each car
const gateCam = glide('gate', [-40, -150, 1.0], [30, -168, 1.07]);
const WHEEL = { x: 250, y: -1080, r: 430 };
const CARS = ['book', 'tape', 'screen', 'phone', 'call', 'chat'];
function gateScene(t) {
  const cam = gateCam(t);
  dusk(cam, t, 1); layer(g(), cam, W, FY, .7);
  tent(-900, -1080, 560, 520, C.blue, 3, t); tent(1100, -1060, 520, 480, C.red, 4, t);
  layer(g(), cam, W, FY, 1);
  band(-4000, -980, 8000, 4000, C.grass, .35);
  // the wheel: rim, spokes and six cars, each lighting on "technology"
  const rot = t * .22, lit = seg(t, wt('t1', 6) - .3, wt('t1', 6) + .9);
  const legs = new Path2D(); legs.moveTo(WHEEL.x - 300, -820); legs.lineTo(WHEEL.x, WHEEL.y); legs.lineTo(WHEEL.x + 300, -820); legs.lineTo(WHEEL.x + 260, -820); legs.lineTo(WHEEL.x, WHEEL.y + 60); legs.lineTo(WHEEL.x - 260, -820); legs.closePath(); P.cutPath(legs, C.steelD, .5, .2);
  g().save(); g().strokeStyle = C.white; g().lineWidth = 12; g().beginPath(); g().arc(WHEEL.x, WHEEL.y, WHEEL.r, 0, 6.3); g().stroke(); g().lineWidth = 5;
  for (let i = 0; i < 12; i++) { const a = rot + i * Math.PI / 6; g().beginPath(); g().moveTo(WHEEL.x, WHEEL.y); g().lineTo(WHEEL.x + Math.cos(a) * WHEEL.r, WHEEL.y + Math.sin(a) * WHEEL.r); g().stroke(); }
  g().restore();
  for (let i = 0; i < 12; i++) { const a = rot + i * Math.PI / 6; g().fillStyle = lit * 12 > i ? C.bulb : '#8A8494'; g().beginPath(); g().arc(WHEEL.x + Math.cos(a) * WHEEL.r, WHEEL.y + Math.sin(a) * WHEEL.r, 12, 0, 6.3); g().fill(); }
  blob(WHEEL.x, WHEEL.y, 40, 40, C.red, 5, .4, 0);
  CARS.forEach((kind, i) => { const a = rot + i * Math.PI / 3, cx = WHEEL.x + Math.cos(a) * WHEEL.r, cy = WHEEL.y + Math.sin(a) * WHEEL.r, on = clamp(lit * 6 - i);
    cut(cx - 4, cy, 8, 30, 2, C.ink, 0, 0, 0, 0); cut(cx - 92, cy + 26, 184, 150, 22, [C.teal, C.sun, C.plum, C.red, C.blue, C.mint][i], 10 + i, .6);
    if (on > 0) { g().save(); g().globalAlpha = .3 * on; g().fillStyle = C.bulb; g().beginPath(); g().arc(cx, cy + 100, 120, 0, 6.3); g().fill(); g().restore(); }
    cut(cx - 74, cy + 40, 148, 120, 16, C.cream, 20 + i, .3); icon(kind, cx, cy + 100, .8 + .08 * on, 30 + i); });
  // the gate arch with its lights
  for (const x of [-480, 0]) { cut(x - 30, -900, 60, 900, 10, C.red, 40 + x, .8); for (let k = 0; k < 6; k++) cut(x - 30, -880 + k * 150, 60, 50, 0, C.stripe, 0, 0, 0, 0); }
  const arch = new Path2D(); arch.moveTo(-520, -880); arch.quadraticCurveTo(-240, -1060, 40, -880); arch.lineTo(40, -820); arch.quadraticCurveTo(-240, -990, -520, -820); arch.closePath(); P.cutPath(arch, C.sun, .7, .2);
  lights(-500, -860, 20, -860, 70, 9, t, 1, 1);
  band(-4000, -60, 8000, 2400, C.path, .4);
  // the student walks in through the gate; the mentor waits by the wheel
  const wu = eo(seg(t, .3, 2.6)), sx = lerp(-760, -240, wu);
  person('student', { x: sx, y: 30, s: .88, turn: wu < 1 ? .6 : .3, walk: { ph: t * 9, amt: 1 - seg(t, 2.1, 2.6) }, gaze: t < wt('t1', 6) ? [.6, -.3] : [.7, -.8], expr: states(t, [[0, 'curious'], [wt('t1', 7), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('t1', 6), 'point'], [wt('t1', 9), 'rest']]), noShadow: true }, t);
  person('mentor', { x: 330, y: 30, s: .86, turn: -.35, gaze: [-.7, -.3], expr: states(t, [[0, 'neutral'], [wt('t1', 2), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('t1', 2), 'open'], [wt('t1', 9), 'present']]), armR: 'rest', talk: t > wt('t1', 8) && t < VEND('t1') ? (Math.sin(t * 17) * .5 + .5) * .4 : 0, noShadow: true }, t);
  // "second language learning": two bubbles of two kinds of mark
  const b1 = SPR.card(t, wt('t1', 8) - .2), b2 = SPR.card(t, wt('t1', 9) - .1);
  bubble(-200, -700, Math.min(1, b1) * .85, 'wave', C.white, 'rgba(149,44,42,.7)', 60, -1);
  bubble(170, -790, Math.min(1, b2) * .85, 'dot', C.white, 'rgba(29,100,97,.75)', 61, 1);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 170, 8000, 2400, C.grassD, .35); P.plant(-560, 210, .85, 70, C.red, '#5E8A5A', '#3E6A44'); P.plant(600, 220, .8, 71, C.sun, '#5E8A5A', '#3E6A44'); cut(-120, 120, 300, 60, 14, C.pathD, 72, 1);
  return cam;
}

// ───────── 1. the weighing stall: a new app and an older machine on a balance; plus and minus tokens on both pans
const weighCam = glide('weigh', [30, -160, 1.08], [-25, -150, 1.02]);
function weighScene(t) {
  const cam = weighCam(t);
  P.ground(cam, C.canvas, .5); layer(g(), cam, W, FY, 1);
  // the stall: back wall, an awning, two lamps
  band(-4000, -3200, 8000, 3200, C.canvas, .4);
  for (let i = 0; i < 12; i++) cut(-1100 + i * 200, -1060, 100, 2000, 0, i % 2 ? C.canvasD : C.canvas, 0, 0, 0, .2);
  const aw = new Path2D(); aw.moveTo(-1100, -1040); aw.lineTo(1100, -1040); aw.lineTo(1100, -930); for (let i = 10; i >= 0; i--) aw.quadraticCurveTo(-1100 + i * 220 + 110, -870, -1100 + i * 220, -930); aw.closePath(); P.cutPath(aw, C.red, .8, .2);
  lights(-900, -900, 900, -900, 50, 14, t, 3, 1);
  // the balance on a table
  cut(-420, -300, 840, 40, 10, C.woodD, 100, 1); cut(-400, -260, 800, 260, 6, C.wood, 101, .6);
  const land1 = SPR.card(t, wt('t2', 8) - .3), land2 = SPR.card(t, wt('t2', 12) - .3);
  const pro = [wt('t2', 3) - .3, wt('t2', 3) - .1], con = [wt('t2', 5) - .3, wt('t2', 5) - .1];
  const tilt = (Math.min(1, land1) - Math.min(1, land2)) * .08 * Math.cos(t * 3) + Math.sin(t * 2.3) * .015 * (1 - seg(t, VEND('t2'), VEND('t2') + 1));
  g().save(); g().translate(0, -240); g().scale(1.25, 1.25); g().translate(0, 300);
  cut(-14, -770, 28, 480, 6, C.ink, 110, .5); cut(-90, -320, 180, 30, 8, C.ink, 111, .6);
  g().save(); g().translate(0, -770); g().rotate(tilt); cut(-260, -12, 520, 24, 8, C.sunD, 112, .6);
  for (const [sx, side] of [[-240, 0], [240, 1]]) {
    g().strokeStyle = C.ink; g().lineWidth = 4; g().beginPath(); g().moveTo(sx, 0); g().lineTo(sx - 90, 190); g().moveTo(sx, 0); g().lineTo(sx + 90, 190); g().stroke();
    g().save(); g().translate(sx, 200); g().rotate(-tilt); blob(0, 0, 120, 18, C.sun, 113 + side, .5, 0);
    // tokens rest on each pan (pros green, cons red), then the item lands on top
    for (let k = 0; k < 2; k++) { const dp = SPR.card(t, pro[k] + side * .08), dc = SPR.card(t, con[k] + side * .08);
      token(-70 + k * 40, -20 - (1 - Math.min(1, dp)) * 260, Math.min(1, dp) * .8, true, 120 + k + side * 4);
      token(30 + k * 40, -20 - (1 - Math.min(1, dc)) * 260, Math.min(1, dc) * .8, false, 130 + k + side * 4); }
    const lu = side ? land2 : land1; if (lu > 0) { const yy = -110 - (1 - Math.min(1, lu)) * 300; if (side) { icon('tape', -10, yy + 30, .9, 140); icon('book', 20, yy - 50, .7, 141); } else icon('phone', 0, yy, 1, 142); }
    g().restore();
  }
  g().restore();
  blob(0, -770, 22, 22, C.red, 115, .4, 0); g().restore();
  person('colleague', { x: 400, y: 30, s: .86, turn: -.35, gaze: t < wt('t2', 10) ? [-.7, -.4] : [-.8, -.5], expr: states(t, [[0, 'neutral'], [wt('t2', 3), 'pleased'], [wt('t2', 5), 'curious'], [wt('t2', 12), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('t2', 3) - .4, 'present'], [wt('t2', 7), 'rest'], [wt('t2', 11) - .3, 'present']]), armR: 'rest', noShadow: true }, t);
  person('student', { x: -400, y: 30, s: .86, turn: .35, gaze: t < wt('t2', 10) ? [.7, -.6] : [.8, -.4], expr: states(t, [[0, 'curious'], [wt('t2', 8), 'pleased'], [wt('t2', 13), 'curious']]), armL: 'rest', armR: states(t, [[0, 'think'], [wt('t2', 7), 'rest'], [wt('t2', 8), 'open']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#8E6A46', .35); cut(-700, 60, 1400, 70, 12, C.redD, 150, 1); for (let i = 0; i < 7; i++) cut(-690 + i * 200, 60, 100, 70, 0, C.stripe, 0, 0, 0, 0);
  return cam;
}

// ───────── 2. the project tent: four learners build a paper bridge together; a partner class on a tablet; bubbles link up
const buildCam = glide('build', [-30, -150, 1.05], [30, -162, 1.1]);
function buildScene(t) {
  const cam = buildCam(t);
  P.ground(cam, C.stripe, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.stripe, .4); for (let i = 0; i < 14; i++) { if (i % 2) continue; const p = new Path2D(); p.moveTo(0, -1900); p.lineTo(-1400 + i * 200, 0); p.lineTo(-1200 + i * 200, 0); p.closePath(); P.cutPath(p, C.teal, 0, .2); }
  lights(-800, -1000, 800, -1000, 90, 12, t, 5, 1);
  band(-4000, -60, 8000, 2400, '#B98E62', .4);
  // the two builders behind the table, then the table
  extra(-150, -300, .55, 2, C.plum, t, .4); extra(150, -300, .55, 6, C.sun, t, -.4);
  cut(-600, -330, 1200, 36, 10, C.woodD, 200, 1.1);
  // the bridge goes up section by section on "project-based"
  const bs = seg(t, wt('t3', 3) - .3, wt('t3', 3) + 1.2);
  for (let i = 0; i < 6; i++) { const f = clamp(bs * 6 - i); if (f <= 0) continue; const x = -330 + i * 110, arc = Math.sin((i + .5) / 6 * Math.PI) * 110;
    g().save(); g().translate(x, -340 - arc - (1 - eo(f)) * 80); g().rotate((i - 2.5) * -.12); cut(-55, -14, 110, 28, 4, [C.red, C.sun, C.teal, C.plum, C.blue, C.mint][i], 210 + i, .5); g().restore();
    cut(x - 6, -340 - arc + 8, 12, arc, 2, C.woodD, 0, .2, 0, 0); }
  // the partner class on a tablet, on "through technology"
  const tb = SPR.card(t, wt('t3', 12) - .3);
  if (tb > 0) { const o = Math.min(1, tb); g().save(); g().translate(330, -560); g().scale(o * .9, o * .9); cut(-130, -100, 260, 180, 16, C.ink, 220, .7); cut(-118, -88, 236, 156, 8, '#CFE0F0', 0, 0, 0, 0);
    for (let k = 0; k < 3; k++) { blob(-70 + k * 70, -10, 26, 28, SKIN[[1, 4, 7][k]], 0, 0, 0); blob(-70 + k * 70, -36, 28, 14, HAIR[k + 2], 0, 0, 0); blob(-70 + k * 70, 50, 34, 26, [C.red, C.teal, C.sun][k], 0, 0, 0); }
    g().restore(); cut(322, -420, 16, 90, 4, C.ink, 221, .4); }
  // "multilingual and multicultural": bubbles of four kinds rise and link into one garland
  const kinds = [['wave', 'rgba(149,44,42,.7)'], ['dot', 'rgba(29,100,97,.75)'], ['block', 'rgba(51,80,138,.7)'], ['zig', 'rgba(122,78,146,.75)']];
  const bx = [-360, -120, 120, 360], link = eio(seg(t, wt('t3', 10) - .2, wt('t3', 11) + .4));
  kinds.forEach(([k, col], i) => { const s = SPR.card(t, wt('t3', 8) - .3 + i * .12); bubble(bx[i] * lerp(1, .82, link), lerp(-760 - (i % 2) * 90, -800, link), Math.min(1, s) * .72, k, C.white, col, 230 + i, i < 2 ? 1 : -1); });
  if (link > 0) { g().save(); g().strokeStyle = C.sunD; g().lineWidth = 6; g().setLineDash([14, 12]); g().beginPath(); g().moveTo(-320, -800); g().lineTo(lerp(-320, 320, link), -800); g().stroke(); g().restore(); }
  person('student', { x: -410, y: 30, s: .86, turn: .35, gaze: t < wt('t3', 12) ? [.6, -.5] : [.8, -.3], expr: states(t, [[0, 'pleased'], [wt('t3', 8), 'curious'], [wt('t3', 11), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('t3', 3) - .2, 'present'], [wt('t3', 8), 'raise'], [wt('t3', 12), 'rest']]), noShadow: true }, t);
  person('colleague', { x: 170, y: 30, s: .86, turn: .25, gaze: t < wt('t3', 12) ? [-.5, -.6] : [.9, -.3], expr: states(t, [[0, 'neutral'], [wt('t3', 4), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('t3', 3), 'present'], [wt('t3', 12), 'point']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#8E6A46', .35); P.books(-560, 230, .85, 240, [C.red, C.sun, C.teal]); P.mug(560, 230, .9, C.plum, 241); cut(-200, 120, 420, 70, 14, C.canvasD, 242, 1);
  return cam;
}

// ───────── 3. the fortune-machine booth: an automaton judges a learner's bubble and hands out the next card (a tutor)
const tutorCam = glide('tutor', [40, -155, 1.1], [-20, -150, 1.04]);
function tutorScene(t) {
  const cam = tutorCam(t);
  P.ground(cam, '#5A3F6E', .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#5A3F6E', .4); for (let i = 0; i < 9; i++) cut(-1000 + i * 240, -1500, 140, 1500, 0, '#4E3662', 0, 0, 0, .15);
  band(-4000, -60, 8000, 2400, '#7A5A4A', .4);
  // the machine: a cabinet with a round face screen, bulbs, a slot for the bubble and a card slot
  const X = 200; cut(X - 230, -1040, 460, 1000, 30, C.redD, 300, 1); cut(X - 200, -1000, 400, 920, 24, C.red, 301, .5);
  for (let i = 0; i < 10; i++) { const on = .6 + .4 * Math.sin(Math.floor(t * 12) * .8 + i); g().fillStyle = `rgba(255,227,154,${on})`; g().beginPath(); g().arc(X - 180 + i * 40, -1010, 9, 0, 6.3); g().fill(); }
  blob(X, -790, 130, 130, C.ink, 302, .5, 0); blob(X, -790, 112, 112, '#BFE3EA', 303, 0, 0);
  const judge = t > wt('t4', 12) - .1, ok = SPR.card(t, wt('t4', 12)), no = SPR.card(t, wt('t4', 14) - .05);
  // the face: two eyes that look at the slot, then the verdict on the screen
  const look = t > wt('t4', 9) ? 1 : 0; g().fillStyle = C.ink; for (const sx of [-36, 36]) { g().beginPath(); g().ellipse(X + sx + look * -8, -820 + look * 10, 12, judge ? 4 : 14, 0, 0, 6.3); g().fill(); }
  check(X - 40, -740, Math.min(1, ok) * 1.1, ACC.T); cross(X + 44, -742, Math.min(1, no) * 1.1, C.red);
  cut(X - 120, -560, 240, 28, 10, C.ink, 304, .3);            // the bubble slot
  cut(X - 100, -300, 200, 22, 8, C.ink, 305, .3);             // the card slot
  // the next card slides out on "language" (guides practice)
  const cd = eo(seg(t, wt('t4', 15) - .1, wt('t4', 15) + .5)); if (cd > 0) { g().save(); g().translate(X, -290 + cd * 120); cut(-86, -10, 172, 110, 8, C.white, 306, .6); marks('block', -64, 24, 128, 2, 'rgba(43,34,56,.5)', 30); g().restore(); }
  // the student's two bubbles go into the slot one after the other
  for (let k = 0; k < 2; k++) { const t0 = wt('t4', 11) - .5 + k * .5, u = eio(seg(t, t0, t0 + .5)), s = SPR.card(t, VO.t4 + .6 + k * .4);
    if (u < 1) bubble(lerp(-280, X, u), lerp(-760 + k * 110, -560, u), Math.min(1, s) * lerp(.8, .12, u), k ? 'dot' : 'wave', C.white, 'rgba(43,34,56,.6)', 310 + k, 1); }
  person('student', { x: -360, y: 30, s: .88, turn: .4, gaze: t < wt('t4', 11) ? [.6, -.6] : [.8, -.4], talk: t > VO.t4 + .5 && t < wt('t4', 10) ? (Math.sin(t * 17) * .5 + .5) * .4 : 0, expr: states(t, [[0, 'curious'], [wt('t4', 12), 'pleased'], [wt('t4', 14), 'unsure'], [wt('t4', 15) + .3, 'curious']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('t4', 11) - .5, 'present'], [wt('t4', 15), 'rest']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#5E4436', .35); P.chairBacks(-560, 270, 2, 1120, 1.1, C.teal, C.tealD, 320); P.plant(0, 230, .7, 322, C.sun, '#5E8A5A', '#3E6A44');
  return cam;
}

// ───────── 4. across the fairground: two learners talk through two screens; the screens judge nothing (a tool)
const toolCam = glide('tool', [-30, -165, 1.0], [25, -158, 1.05]);
function toolScene(t) {
  const cam = toolCam(t);
  dusk(cam, t, 7, 1); layer(g(), cam, W, FY, .7);
  tent(0, -1060, 620, 540, C.teal, 8, t);
  layer(g(), cam, W, FY, 1);
  band(-4000, -980, 8000, 4000, C.grass, .35);
  // two little booths, one on each side
  for (const [x, col, k] of [[-430, C.blue, 400], [430, C.sun, 410]]) { cut(x - 260, -900, 520, 860, 12, C.canvas, k, .8); cut(x - 280, -940, 560, 70, 10, col, k + 1, .8); lights(x - 240, -870, x + 240, -870, 30, 6, t, k, 1); }
  band(-4000, -60, 8000, 2400, C.path, .4);
  // the two screens on stands; each shows the other learner, and nothing else
  const on = SPR.card(t, TR[3].t0 + .5);
  for (const [x, other, k] of [[-260, 3, 420], [260, 0, 421]]) { cut(x - 10, -500, 20, 300, 4, C.ink, k, .4); g().save(); g().translate(x, -560); const o = Math.min(1, Math.max(0, on)); g().scale(o, o);
    cut(-110, -80, 220, 150, 14, C.ink, k + 2, .7); cut(-98, -68, 196, 126, 8, '#CFE0F0', 0, 0, 0, 0); blob(0, -8, 30, 34, other ? SKIN[2] : SKIN[0], 0, 0, 0); blob(0, -40, 34, 16, HAIR[other ? 1 : 2], 0, 0, 0); blob(0, 52, 46, 28, other ? C.sun : C.red, 0, 0, 0); g().restore(); }
  // bubbles travel back and forth along the line between the screens
  const lk = eio(seg(t, TR[3].t0 + .6, TR[3].t0 + 1.2));
  if (lk > 0) { g().save(); g().strokeStyle = 'rgba(255,227,154,.9)'; g().lineWidth = 6; g().setLineDash([10, 14]); g().lineDashOffset = -t * 60; g().beginPath(); g().moveTo(-260, -640); g().quadraticCurveTo(0, -980, lerp(-260, 260, lk), -640); g().stroke(); g().restore(); }
  for (let k = 0; k < 3; k++) { const ph = clamp((t - TR[3].t0 - 1 - k * .9) / 1.3); if (ph <= 0 || ph >= 1) continue; const dir = k % 2 ? -1 : 1, u = dir > 0 ? ph : 1 - ph, x = lerp(-260, 260, u), y = -640 - Math.sin(u * Math.PI) * 170 - 40;
    bubble(x, y, .55 * Math.sin(ph * Math.PI) + .12, dir > 0 ? 'wave' : 'dot', C.white, dir > 0 ? 'rgba(149,44,42,.7)' : 'rgba(29,100,97,.75)', 430 + k, -dir); }
  const talkL = Math.sin(t * 17) * .5 + .5;
  person('student', { x: -440, y: 30, s: .86, turn: .35, gaze: [.7, -.5], talk: t > TR[3].t0 + .9 && t < VEND('t4') ? talkL * .45 : 0, expr: states(t, [[0, 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [TR[3].t0 + .8, 'open']]), noShadow: true }, t);
  person('colleague', { x: 440, y: 30, s: .86, turn: -.35, gaze: [-.7, -.5], talk: t > TR[3].t0 + 1.8 && t < VEND('t4') + .3 ? (1 - talkL) * .45 : 0, expr: states(t, [[0, 'pleased']]), armL: states(t, [[0, 'rest'], [TR[3].t0 + 1.6, 'wave'], [TR[3].t0 + 2.6, 'rest']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 170, 8000, 2400, C.grassD, .35); P.plant(0, 220, .85, 440, C.blue, '#5E8A5A', '#3E6A44'); cut(-700, 120, 300, 60, 14, C.pathD, 441, 1); cut(420, 130, 300, 60, 14, C.pathD, 442, 1);
  return cam;
}

// ───────── 5. two identical stalls with the same voice recorder: one used and answered, one left in its cobweb
const sameCam = glide('same', [-50, -150, 1.06], [40, -160, 1.02]);
function recorder(x, y, s, on, k, t) {
  g().save(); g().translate(x, y); g().scale(s, s); cut(-90, -120, 180, 120, 16, C.steelD, k, .7); cut(-74, -104, 90, 88, 10, '#3A4152', 0, 0, 0, 0);
  for (let r = 0; r < 4; r++) for (let c2 = 0; c2 < 4; c2++) { g().fillStyle = '#7A8294'; g().beginPath(); g().arc(-58 + c2 * 20, -88 + r * 20, 5, 0, 6.3); g().fill(); }
  blob(48, -60, 26, 26, on ? '#FF5A4A' : '#8A3A36', k + 1, .3, 0);
  if (on) { g().save(); g().globalAlpha = .4 + .3 * Math.sin(t * 9); g().fillStyle = '#FF9C8A'; g().beginPath(); g().arc(48, -60, 40, 0, 6.3); g().fill(); g().restore(); }
  g().restore();
}
function sameScene(t) {
  const cam = sameCam(t);
  P.ground(cam, C.canvas, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#E1C9A0', .4);
  for (const [x, col, k] of [[-300, C.teal, 500], [300, C.teal, 510]]) {
    cut(x - 280, -980, 560, 980, 10, C.canvas, k, .7); const aw = new Path2D(); aw.moveTo(x - 300, -990); aw.lineTo(x + 300, -990); aw.lineTo(x + 300, -900); for (let i = 4; i >= 0; i--) aw.quadraticCurveTo(x - 300 + i * 120 + 60, -850, x - 300 + i * 120, -900); aw.closePath(); P.cutPath(aw, col, .8, .2);
    cut(x - 260, -340, 520, 40, 10, C.woodD, k + 1, 1); cut(x - 240, -300, 480, 300, 6, C.wood, k + 2, .5);
  }
  cut(-12, -1000, 24, 1000, 4, C.ink, 520, .5);
  // left: the student records; her classmate answers; a star on "actually do it"
  const rec = t > wt('t5', 13) - .2;
  recorder(-300, -340, 1, rec, 530, t);
  for (let k = 0; k < 3; k++) { const w = seg(t, wt('t5', 13) + k * .3, wt('t5', 13) + k * .3 + 1.2); if (w <= 0 || w >= 1) continue; g().save(); g().strokeStyle = `rgba(200,65,58,${1 - w})`; g().lineWidth = 6; g().beginPath(); g().arc(-252, -400, 50 + w * 120, -1.2, .2); g().stroke(); g().restore(); }
  const b1 = SPR.card(t, wt('t5', 14) - .1), b2 = SPR.card(t, wt('t5', 17) - .1);
  bubble(-400, -780, Math.min(1, b1) * .75, 'wave', C.white, 'rgba(149,44,42,.7)', 540, -1); bubble(-150, -880, Math.min(1, b2) * .72, 'dot', C.white, 'rgba(29,100,97,.75)', 541, 1);
  star(-300, -560, SPR.card(t, wt('t5', 19) - .2) * .7, C.sun);
  // right: the same recorder under a cobweb and dust; a passer-by walks on
  recorder(300, -340, 1, false, 550, t);
  const fade = 1 - seg(t, VEND('t5'), VEND('t5') + .3);
  g().save(); g().globalAlpha = .55 * fade; g().strokeStyle = C.white; g().lineWidth = 2; for (let i = 0; i < 6; i++) { const a = Math.PI + i * .3; g().beginPath(); g().moveTo(390, -460); g().lineTo(390 + Math.cos(a) * 110, -460 + Math.sin(-a + Math.PI) * 110); g().stroke(); }
  for (let r = 1; r < 4; r++) { g().beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI + i * .3; const xx = 390 + Math.cos(a) * r * 34, yy = -460 + Math.sin(-a + Math.PI) * r * 34; i ? g().lineTo(xx, yy) : g().moveTo(xx, yy); } g().stroke(); } g().restore();
  for (let i = 0; i < 8; i++) { g().fillStyle = 'rgba(255,251,241,.5)'; g().beginPath(); g().arc(210 + h1(i) * 180, -470 + h1(i + 9) * 30 + Math.sin(t * 1.5 + i) * 8, 4, 0, 6.3); g().fill(); }
  const pw = seg(t, VO.t5 + .4, VEND('t5') + .6); extra(lerp(150, 780, pw), 0, .82, 5, C.plum, t, .6, 1);
  person('student', { x: -440, y: 30, s: .86, turn: .3, gaze: t < wt('t5', 13) ? [.5, -.6] : [.6, -.8], talk: t > wt('t5', 13) && t < wt('t5', 16) ? (Math.sin(t * 17) * .5 + .5) * .45 : 0, expr: states(t, [[0, 'curious'], [wt('t5', 13), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('t5', 12), 'point'], [wt('t5', 15), 'rest']]), noShadow: true }, t);
  extra(-120, 10, .78, 3, C.blue, t, -.5);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#8E6A46', .35); cut(-640, 80, 1280, 60, 12, C.tealD, 560, 1); P.plant(-560, 230, .8, 561, C.red, '#5E8A5A', '#3E6A44'); P.mug(560, 230, .85, C.sun, 562);
  return cam;
}

// ───────── 6. the big ride after dark: everyone in line has a phone; further gates for skills, support and language coverage
// the camera walks along the line and stops at each gate as it is named
const GATES = [[-620, 'phone', 3], [-210, 'gear', 9], [210, 'hand', 10], [620, 'langs', 12]];
const gatesCam = t => { const [t0, t1] = span('gates'); const K = [[t0, -560], [wt('t6', 3), -560], [wt('t6', 9) - .2, -300], [wt('t6', 10) - .1, 60], [wt('t6', 12) - .1, 380], [wt('t6', 15), 440], [t1, 470]];
  let x = K[K.length - 1][1]; for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) { x = lerp(K[i][1], K[i + 1][1], eio(seg(t, K[i][0], K[i + 1][0]))); break; }
  if (t < K[0][0]) x = K[0][1]; return handheld({ x, y: lerp(-150, -170, seg(t, t0, t1)), z: lerp(1.0, 1.04, seg(t, t0, t1)), r: 0 }, t, .5); };
function gatesScene(t) {
  const cam = gatesCam(t);
  dusk(cam, t, 11, 1); layer(g(), cam, W, FY, .6);
  // the big wheel far off, lighting up at the end on "who actually benefits"
  const fin = seg(t, wt('t6', 15) - .2, wt('t6', 17) + .4);
  g().save(); g().strokeStyle = fin > 0 ? C.bulb : '#8A8494'; g().lineWidth = 10; g().beginPath(); g().arc(900, -1500, 520, 0, 6.3); g().stroke(); g().lineWidth = 4; for (let i = 0; i < 10; i++) { const a = t * .2 + i * .628; g().beginPath(); g().moveTo(900, -1500); g().lineTo(900 + Math.cos(a) * 520, -1500 + Math.sin(a) * 520); g().stroke(); } g().restore();
  for (let i = 0; i < 20; i++) { const a = t * .2 + i * .314; g().fillStyle = fin * 20 > i ? C.bulb : '#6A6480'; g().beginPath(); g().arc(900 + Math.cos(a) * 520, -1500 + Math.sin(a) * 520, 16, 0, 6.3); g().fill(); }
  layer(g(), cam, W, FY, 1);
  band(-4000, -980, 8000, 4000, C.grass, .35); band(-4000, -60, 8000, 2400, C.path, .4);
  lights(-900, -980, 900, -980, 80, 16, t, 13, 1);
  // four gates, each with a sign that lights as it is named
  GATES.forEach(([x, kind, w], i) => { const on = eo(seg(t, wt('t6', w) - .35, wt('t6', w) + .15));
    cut(x - 160, -700, 26, 700, 6, C.red, 600 + i, .7); cut(x + 134, -700, 26, 700, 6, C.red, 610 + i, .7); cut(x - 170, -760, 340, 70, 12, C.redD, 620 + i, .8);
    cut(x - 110, -920, 220, 170, 16, on > 0 ? C.cream : '#B9AFA0', 630 + i, .7); if (on > 0) { g().save(); g().globalAlpha = .4 * on; g().fillStyle = C.bulb; g().beginPath(); g().arc(x, -835, 150, 0, 6.3); g().fill(); g().restore(); }
    icon(kind, x, -835, .9 + .1 * on, 640 + i, kind === 'langs' ? (t > wt('t6', 13) ? 4 : t > wt('t6', 12) - .2 ? 2 : 0) : 1); });
  // learners in line, every one with a phone (the first layer); the student passes each gate as it lights
  for (let k = 0; k < 4; k++) { const x = -980 + k * 130; extra(x, -10, .6, [1, 4, 6, 7][k], [C.blue, C.sun, C.plum, C.teal][k], t, .5); icon('phone', x + 50, -230, .45, 650 + k); }
  const pass = [[wt('t6', 7) - .2, -620], [wt('t6', 9) - .1, -210], [wt('t6', 10), 210], [wt('t6', 13) - .1, 620], [wt('t6', 16), 760]];
  let sx = -760, moving = 0; for (let i = 0; i < pass.length; i++) { const u = eio(seg(t, pass[i][0] - .2, pass[i][0] + .6)); if (u > 0) { sx = lerp(i ? pass[i - 1][1] + 60 : -760, pass[i][1] + 60, u); moving = u > 0 && u < 1 ? 1 : moving; } }
  // the colleague shows the skills; the mentor lends a hand at the support gate
  person('colleague', { x: -400, y: -50, s: .78, turn: .3, gaze: [.6, -.3], expr: states(t, [[0, 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('t6', 9) - .3, 'present']]), noShadow: true }, t);
  person('mentor', { x: 360, y: -50, s: .78, turn: -.3, gaze: [-.6, -.3], expr: states(t, [[0, 'neutral'], [wt('t6', 10), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('t6', 10) - .2, 'open'], [VEND(LAST) + .3, 'wave']]), armR: 'rest', noShadow: true }, t);
  icon('phone', sx + 70, -260, .5, 660);
  person('student', { x: sx, y: 30, s: .84, turn: .5, walk: { ph: t * 9, amt: moving }, gaze: [.8, -.4], expr: states(t, [[0, 'curious'], [wt('t6', 10) + .2, 'pleased']]), armL: 'rest', armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 170, 8000, 2400, C.grassD, .35); for (let i = 0; i < 5; i++) P.plant(-1000 + i * 520, 220, .75, 670 + i, [C.red, C.teal, C.sun, C.plum, C.blue][i], '#5E8A5A', '#3E6A44');
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 218', C.white, C.redD, -.02, 84], ['Introduction to Second', C.ink, C.sun, .02, 58], ['Language Learning', C.white, C.tealD, -.01, 58], ['and Technology', C.ink, C.mint, .015, 58]];
function openTitle(t) {
  const out = eo(seg(t, VO.t1 - .5, VO.t1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  TITLE.forEach(([txt, ink, bg, rot, sz], i) => { const y = [400, 520, 625, 730][i];
    const s = SPR.card(t, .12 + i * .14); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540, y + dy); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { gate: gateScene, weigh: weighScene, build: buildScene, tutor: tutorScene, tool: toolScene, same: sameScene, gates: gatesScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'clock') { const [x, y] = scr(gateCam(tr.t0), WHEEL.x, WHEEL.y); P.clockWipe(M, A, B, u, x, y); }
    else if (tr.kind === 'barn') P.barnDoor(M, A, B, u);
    else if (tr.kind === 'curtain') P.curtain(M, A, B, u, '#7A3E8E', '#552A66');
    else if (tr.kind === 'tiles') P.tiles(M, A, B, u, 5, 9, false);
    else if (tr.kind === 'slide') P.slide(M, A, B, u, 1);
    else if (tr.kind === 'fold') P.fold(M, A, B, u);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .2); P.grain(M, .2);
  if (!POSTER && t < VO.t1) openTitle(t);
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
  M.fillStyle = C.cream; M.fillRect(0, y0 - 40, W, 900); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 860, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.redD; M.fillText('COURSES · SLS 218', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Introduction to Second', y0 + 125, C.white, C.redD, -.03, 58], ['Language Learning', y0 + 230, C.ink, C.sun, .02, 58], ['and Technology', y0 + 335, C.white, C.tealD, -.015, 58]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: weighs the pros', 'and cons of specific new applications and of', 'established technologies.', '', 'To see when SLS 218 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 490 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 218 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 4; i++) EV.push({ t: .12 + i * .14, type: 'pop', pan: -.3 + i * .2 });
EV.push({ t: VO.t1 - .5, type: 'title' });
for (let i = 0; i < 4; i++) EV.push({ t: .4 + i * .5, type: 'step', pan: -.5 + i * .1 });
for (let i = 0; i < 6; i++) EV.push({ t: wt('t1', 6) - .3 + i * .18, type: 'tick', pan: -.2 + i * .1 });
EV.push({ t: wt('t1', 8) - .2, type: 'bubble', pan: -.2 }, { t: wt('t1', 9) - .1, type: 'bubble', pan: .2 });
EV.push({ t: TR[0].t0, type: 'wipe', d: .85, pan: .2 });
for (let k = 0; k < 2; k++) EV.push({ t: wt('t2', 3) - .3 + k * .2, type: 'drop', pan: -.3 + k * .6 }, { t: wt('t2', 5) - .3 + k * .2, type: 'drop', pan: .3 - k * .6 });
EV.push({ t: wt('t2', 8) - .3, type: 'land', pan: -.3 }, { t: wt('t2', 12) - .3, type: 'land', pan: .3 });
EV.push({ t: TR[1].t0, type: 'whip', d: .8 });
for (let i = 0; i < 6; i++) EV.push({ t: wt('t3', 3) - .3 + i * .25, type: 'snip', pan: -.4 + i * .16 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('t3', 8) - .3 + i * .12, type: 'bubble', pan: -.45 + i * .3 });
EV.push({ t: wt('t3', 12) - .3, type: 'pop', pan: .4 });
EV.push({ t: TR[2].t0, type: 'wipe', d: .9, pan: -.2 });
EV.push({ t: wt('t4', 11) - .5, type: 'servo', d: .5, pitch: 1.1, pan: .1 }, { t: wt('t4', 12), type: 'ding', pan: .2 }, { t: wt('t4', 14) - .05, type: 'stamp', pan: .25 }, { t: wt('t4', 15) - .1, type: 'pull', d: .5, pan: .2 });
EV.push({ t: TR[3].t0, type: 'flip', d: .7 });
for (let k = 0; k < 3; k++) EV.push({ t: TR[3].t0 + 1 + k * .9, type: 'bubble', pan: k % 2 ? .4 : -.4 });
EV.push({ t: TR[4].t0, type: 'whip', d: .75 });
EV.push({ t: wt('t5', 13) - .2, type: 'blink', pan: -.3 }, { t: wt('t5', 14) - .1, type: 'bubble', pan: -.4 }, { t: wt('t5', 17) - .1, type: 'bubble', pan: -.1 }, { t: wt('t5', 19) - .2, type: 'ding', pan: -.3 });
EV.push({ t: TR[5].t0, type: 'paper', pan: 0 });
for (const [, , w] of GATES) EV.push({ t: wt('t6', w) - .35, type: 'pop', pan: 0 });
for (let i = 0; i < 5; i++) EV.push({ t: wt('t6', 15) - .2 + i * .14, type: 'tick', pan: .2 + i * .1 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
