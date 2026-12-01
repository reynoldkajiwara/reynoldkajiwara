// SLS 304, Sociolinguistics of Multilingualism (vertical course film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a small radio station on a hill above a town, through one evening. The mast sends its signal over windows lit with
// talk in many kinds of marks; inside, four big meters on the studio wall light for the four themes; a wall of call-in
// windows shows listeners working things through; in the hallway outside the studio, a bench of listeners in faintly tinted
// visors link two guests' ways of talking to tags and the studio door opens for one of them and not the other; and at the end
// of the night the host turns the station's dial to answer each caller in a different style.
// Care taken: no English word appears on screen except the titles; speech is abstract marks. The two guests in the hallway are
// drawn alike and with composure, so that the only difference between them is how they talk; the unfairness is shown as the
// listeners' tinted visors and the door, never as a fault in either speaker. No language, accent, country or group is named or
// shown. No logos, brands or real people.
// Scene changes, in this order: a push through the studio's lit window, a split down the middle, stage curtains (the studio's
// sound curtains), a sweep round the dial. The title is shown in silence first; the end title is an opaque panel.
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

const GAP = { s1: 1.3, s2: .25, s3: .25, s4: .25 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 's4';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'tower', b: 'meters', kind: 'zoom', t0: wt('s1', 13) - .55, d: .8 },
  { a: 'meters', b: 'calls', kind: 'split', t0: VO.s2 - .4, d: .75 },
  { a: 'calls', b: 'hall', kind: 'curtain', t0: VO.s3 - .4, d: .9 },
  { a: 'hall', b: 'dial', kind: 'clock', t0: VO.s4 - .4, d: .8 },
];
const SCENE_AT = t => { let s = 'tower'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const scr = (cam, x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + FY];
const CAPY = 400;

const C = { dusk: '#F0B98A', duskL: '#F7D9B0', night: '#2E3263', nightD: '#1F2247', hill: '#5B5A86', hillD: '#43426E', town: '#3A3A62', win: '#FFD88A', winD: '#E8B65A',
  wall: '#E7D8C6', wallD: '#CDB79E', foam: '#4B4F7A', foamD: '#383C64', floor: '#8C6A52', floorD: '#664A38', desk: '#3B3F5C', deskD: '#2A2D45', red: '#D9473B', redD: '#9E2F27',
  teal: '#2E8C84', tealL: '#BFE3DC', mustard: '#E2A93B', plum: '#7A4E86', plumL: '#E3D3EA', navy: '#2C3E6B', cream: '#F7F1E6', white: '#FFFDF8', ink: '#25283A', door: '#A0683F', doorD: '#6E4428', sky: '#C9D8EC', guest: '#A0663F' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[3, 2, 3, 3, 2, 2, 2, 3, 4], { 3: ACC.T, 14: ACC.P, 16: ACC.B, 19: ACC.R, 23: ACC.T }],
  s2: [[4, 3, 3, 4], { 6: ACC.T, 9: ACC.B, 10: ACC.R }],
  s3: [[3, 2, 4, 3, 5, 5, 4, 3, 4], { 6: ACC.P, 10: ACC.T, 18: ACC.B, 27: ACC.R, 32: ACC.R }],
  s4: [[4, 2, 5, 4, 3, 3, 2, 4], { 3: ACC.T, 5: ACC.B, 17: ACC.P, 19: ACC.R, 20: ACC.R, 22: ACC.R, 26: ACC.T }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F', '#D8A47A'];
const TOPS = [C.red, C.navy, C.mustard, C.plum, C.teal, '#E07A5F', '#3D7A5A'];

function marks(kind, x, y, w, rows, col = 'rgba(37,40,58,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round'; g().lineJoin = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else if (kind === 'zig') { g().beginPath(); for (let i = 0; i <= 12; i++) { const xx = x + ww * i / 12; i ? g().lineTo(xx, yy + (i % 2 ? -8 : 8)) : g().moveTo(xx, yy); } g().stroke(); }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
const KINDS = ['wave', 'dot', 'block', 'zig'];
function bubPath(w, h, tail) { const p = new Path2D(); p.roundRect(-w / 2, -h / 2, w, h, h / 2.4); if (tail) { p.moveTo(tail * w * .12, h / 2 - 4); p.lineTo(tail * w * .34, h / 2 + 46); p.lineTo(tail * w * .3, h / 2 - 4); p.closePath(); } return p; }
function bub(x, y, w, h, col, s, kind, tail = -1, rows = 2) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); P.cutPath(bubPath(w, h, tail), col, .7, .2); if (kind) marks(kind, -w / 2 + 34, -(rows - 1) * 15, w - 68, rows); g().restore(); }
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
// a radio mast: a lattice triangle with a blinking light and rings of signal
function mast(x, y, h, t, rings = 0) {
  g().save(); g().strokeStyle = C.ink; g().lineWidth = 7; g().lineJoin = 'round'; g().beginPath(); g().moveTo(x - 60, y); g().lineTo(x, y - h); g().lineTo(x + 60, y); g().stroke();
  g().lineWidth = 4; g().beginPath(); for (let i = 1; i < 8; i++) { const f = i / 8, w = 60 * (1 - f); g().moveTo(x - w, y - h * f); g().lineTo(x + 60 * (1 - (i + 1) / 8), y - h * (i + 1) / 8); g().moveTo(x + w, y - h * f); g().lineTo(x - 60 * (1 - (i + 1) / 8), y - h * (i + 1) / 8); } g().stroke();
  blob(x, y - h - 6, 14, 14, Math.sin(t * 4) > 0 ? C.red : C.redD, 0, .4, 0);
  if (rings > 0) for (let k = 0; k < 3; k++) { const u = (t * .6 + k / 3) % 1; g().strokeStyle = `rgba(255,216,138,${.8 * (1 - u) * rings})`; g().lineWidth = 7; for (const d of [-1, 1]) { g().beginPath(); g().arc(x, y - h - 6, 40 + u * 360, d < 0 ? Math.PI * .8 : -Math.PI * .2, d < 0 ? Math.PI * 1.2 : Math.PI * .2); g().stroke(); } }
  g().restore();
}
// a simple listener: a paper figure (head and shoulders when clipped in a window), optional tinted visor
function listener(x, y, s, i, t, visor = 0) { P.child(x, y, s, SKIN[i % 8], TOPS[i % 7], 700 + i, t, ((i * 5) % 3) - 1);
  if (visor > 0) { g().save(); g().translate(x, y + Math.sin(Math.floor(t * 12) / 12 * 3 + 700 + i) * 4); g().scale(s, s); g().fillStyle = `rgba(122,78,134,${.42 * visor})`; g().beginPath(); g().roundRect(-60, -300, 120, 40, 18); g().fill();
    g().fillStyle = `rgba(255,255,255,${.5 * visor})`; g().fillRect(-44, -294, 30, 7); g().restore(); } }
// the four theme icons: tinted glasses, three different waves, a patterned cloth, a face in a mirror
function themeIcon(kind, s) {
  g().save(); g().scale(s, s); g().strokeStyle = C.ink; g().lineWidth = 7; g().lineCap = 'round'; g().lineJoin = 'round';
  if (kind === 0) { g().fillStyle = 'rgba(122,78,134,.55)'; for (const d of [-1, 1]) { g().beginPath(); g().roundRect(d * 30 - 24, -18, 48, 36, 14); g().fill(); g().stroke(); } g().beginPath(); g().moveTo(-6, -4); g().lineTo(6, -4); g().stroke(); }
  else if (kind === 1) { g().lineWidth = 6; marks('wave', -50, -22, 100, 1, C.teal); marks('zig', -50, 0, 100, 1, C.red); marks('dot', -50, 22, 100, 1, C.navy); }
  else if (kind === 2) { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g().fillStyle = [C.red, C.mustard, C.teal, C.plum][(r + c) % 4]; g().fillRect(-40 + c * 20, -40 + r * 20, 17, 17); } }
  else { g().fillStyle = C.tealL; g().beginPath(); g().ellipse(0, 0, 36, 46, 0, 0, 6.3); g().fill(); g().stroke(); blob(0, -10, 14, 14, C.ink, 0, 0, 0); g().fillStyle = C.ink; g().beginPath(); g().ellipse(0, 22, 22, 13, 0, Math.PI, 0); g().fill(); }
  g().restore();
}

// ───────── 0. the hill at dusk: the mast sends its signal over a town of windows lit with talk in many kinds of marks
const towerCam = glide('tower', [-30, -360, .82], [40, -330, .9]);
const WINS = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) WINS.push([-760 + c * 150 + (r % 2) * 60, -560 + r * 120, (r * 6 + c) % 4, r * 6 + c]);
function towerScene(t) {
  const cam = towerCam(t);
  P.ground(cam, C.dusk, .4); layer(g(), cam, W, FY, .4); band(-4000, -3200, 8000, 1500, C.night, .3); band(-4000, -1700, 8000, 500, '#7C6A9A', .3);
  g().save(); g().fillStyle = 'rgba(255,250,220,.85)'; for (let i = 0; i < 26; i++) { g().beginPath(); g().arc(-1300 + 2600 * h1(i * 2.7), -2700 + 1100 * h1(i * 4.3), 3 + 3 * h1(i), 0, 6.3); g().fill(); } g().restore();
  layer(g(), cam, W, FY, .7); { const p = new Path2D(); p.moveTo(-3000, 400); for (let x = -1600; x <= 1600; x += 160) p.lineTo(x, -380 - 140 * (.5 + .5 * Math.sin(x * .002 + 1))); p.lineTo(3000, 400); p.closePath(); P.cutPath(p, C.hillD, .5, .3); }
  layer(g(), cam, W, FY, 1);
  // the town below, windows lighting with talk in different marks on "multilingual settings"
  cut(-860, -640, 1000, 700, 10, C.town, 10, .6);
  WINS.forEach(([x, y, k, i]) => { const on = t > lerp(wt('s1', 8) - .4, wt('s1', 12), h1(i * 3.3)); cut(x, y, 90, 80, 6, on ? C.win : '#2A2B4D', 20 + i, .3); if (on) { g().save(); g().globalAlpha = .7; marks(KINDS[k], x + 14, y + 30, 62, 2, 'rgba(37,40,58,.6)', 22); g().restore(); } });
  // the station on the hill: a small building and the mast
  band(-4000, -120, 8000, 2400, C.hill, .4);
  cut(160, -470, 380, 360, 12, C.wall, 40, .9); cut(150, -500, 400, 40, 8, C.desk, 41, .7); cut(220, -400, 120, 110, 8, C.win, 42, .4); cut(390, -330, 90, 220, 8, C.door, 43, .5);
  mast(440, -500, 780, t, seg(t, wt('s1', 4) - .5, wt('s1', 4)));
  // the host and the student walk up the path to the station
  const wk = seg(t, .4, wt('s1', 11)), sx = lerp(-400, -150, eio(wk)), walking = wk > 0 && wk < 1;
  person('mentor', { x: sx + 140, y: 30, s: .82, turn: .5, walk: walking ? { ph: t * 6, amt: 1 } : null, gaze: walking ? [.8, -.3] : [.5, -.9], expr: states(t, [[0, 'neutral'], [wt('s1', 11), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s1', 11), 'point']]) }, t);
  person('student', { x: sx - 100, y: 30, s: .82, turn: .5, walk: walking ? { ph: t * 6 + 1.5, amt: 1 } : null, gaze: walking ? [.8, -.4] : [.3, -.9], expr: states(t, [[0, 'curious'], [wt('s1', 12), 'pleased']]), armL: 'rest', armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 170, 8000, 2400, C.hillD, .35); P.plant(-600, 260, .9, 60, C.navy, '#5E8C4A', '#3F6B34'); P.plant(620, 270, .8, 61, C.red, '#5E8C4A', '#3F6B34');
  return cam;
}

// ───────── 1. the studio wall: four big meters light for the four themes
const metersCam = glide('meters', [-30, -230, 1.06], [30, -215, 1.0]);
const METERS = [[14, -330, C.plum], [16, -110, C.teal], [19, 110, C.mustard], [23, 330, C.red]];
function metersScene(t) {
  const cam = metersCam(t);
  P.ground(cam, C.foam, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.foam, .4); for (let r = 0; r < 20; r++) for (let c = 0; c < 16; c++) blob(-1200 + c * 160 + (r % 2) * 80, -2600 + r * 130, 40, 30, C.foamD, 0, 0, 0);
  // the meter panel
  cut(-470, -1080, 940, 380, 20, C.desk, 100, 1); cut(-450, -1060, 900, 340, 14, C.deskD, 101, .3);
  METERS.forEach(([w, x, col], i) => { const on = seg(t, wt('s1', w) - .3, wt('s1', w) + .2), [t0] = span('meters');
    blob(x, -900, 92, 92, C.cream, 110 + i, .6); g().save(); if (on > 0) { g().fillStyle = `rgba(255,216,138,${.55 * on})`; g().beginPath(); g().arc(x, -900, 100, 0, 6.3); g().fill(); }
    g().strokeStyle = 'rgba(37,40,58,.4)'; g().lineWidth = 4; for (let k = 0; k <= 6; k++) { const a = Math.PI * (1.15 + .7 * k / 6); g().beginPath(); g().moveTo(x + Math.cos(a) * 70, -900 + Math.sin(a) * 70); g().lineTo(x + Math.cos(a) * 82, -900 + Math.sin(a) * 82); g().stroke(); }
    const a = Math.PI * (1.15 + .7 * (.1 + .75 * eo(on) + .05 * Math.sin(t * 3 + i) * on)); g().strokeStyle = col; g().lineWidth = 7; g().lineCap = 'round'; g().beginPath(); g().moveTo(x, -880); g().lineTo(x + Math.cos(a) * 74, -880 + Math.sin(a) * 74); g().stroke(); g().restore();
    g().save(); g().translate(x, -770); themeIcon(i, .95 + .25 * eo(on) * (1 + .15 * Math.sin((t - wt('s1', w)) * 8) * Math.exp(-(t - wt('s1', w)) * 3) * (t > wt('s1', w) ? 1 : 0))); g().restore(); });
  // two standing mics; the host and the student in headsets
  band(-4000, -120, 8000, 2400, C.floor, .4);
  for (const x of [-230, 250]) { cut(x - 6, -560, 12, 560, 4, C.ink, 120, .4); blob(x, -580, 26, 36, '#59607E', 121, .5); cut(x - 50, -10, 100, 16, 6, C.ink, 122, .4); }
  person('mentor', { x: -390, y: 30, s: .86, turn: .4, talk: .4 + .4 * Math.sin(t * 19), prop: { type: 'headset' }, gaze: [.6, -.8], expr: 'pleased', armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s1', 14) - .2, 'present'], [VEND('s1'), 'rest']]) }, t);
  person('student', { x: 400, y: 30, s: .86, turn: -.4, prop: { type: 'headset' }, gaze: [-.5, -.8], expr: states(t, [[0, 'curious'], [wt('s1', 19), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s1', 23) - .2, 'raise']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 180, 8000, 2400, C.floorD, .35); cut(-640, 140, 1280, 70, 14, C.desk, 130, 1); for (let i = 0; i < 10; i++) cut(-560 + i * 120, 156, 40, 30, 6, [C.red, C.mustard, C.teal, C.cream][i % 4], 131 + i, .3, 0, 0);
  return cam;
}

// ───────── 2. the call-in wall: listeners in their own windows, working things through
const callsCam = glide('calls', [20, -225, 1.02], [-20, -210, 1.06]);
const CALLS = [[-250, -990, 6, 0], [250, -990, 6, 1], [-250, -700, 9, 2], [250, -700, 9, 3]];
function callsScene(t) {
  const cam = callsCam(t);
  P.ground(cam, C.night, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.nightD, .4);
  CALLS.forEach(([x, y, w, i]) => { const on = SPR.card(t, wt('s2', w) - .3 + (i % 2) * .25);
    cut(x - 210, y - 130, 420, 260, 12, C.desk, 200 + i, .8); g().save(); const p = new Path2D(); p.roundRect(x - 195, y - 115, 390, 230, 8); g().clip(p);
    g().fillStyle = on > 0 ? ['#F7D9B0', '#DCEBDD', '#E7DDF0', '#F4D6CF'][i] : '#2A2B4D'; g().fillRect(x - 200, y - 120, 400, 240);
    if (on > 0) { listener(x - 70, y + 260, .82, i * 2 + 1, t); g().save(); g().globalAlpha = Math.min(1, on); bub(x + 100, y - 40, 150, 76, C.white, .9, KINDS[i], -1, 1);
      // grapple: a tangled thread in a thought cloud that slowly comes loose
      const gr = seg(t, wt('s2', 10) - .2, VEND('s2') + .8); if (gr > 0) { g().strokeStyle = C.ink; g().lineWidth = 4; g().beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * 6.283 * 3, r = 22 * (1 - gr * .7) + 6 * Math.sin(a * 1.7 + i); const xx = x + 100 + Math.cos(a) * r + (k / 40 - .5) * 90 * gr, yy = y + 50 + Math.sin(a) * r * .6; k ? g().lineTo(xx, yy) : g().moveTo(xx, yy); } g().stroke(); }
      g().restore(); }
    g().restore(); });
  band(-4000, -150, 8000, 2400, C.floor, .4);
  person('student', { x: -60, y: 30, s: .86, turn: .1, prop: { type: 'headset' }, gaze: [Math.sin(t * .9) * .7, -.9], expr: states(t, [[0, 'curious'], [wt('s2', 10), 'neutral'], [VEND('s2'), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s2', 3), 'think'], [wt('s2', 9), 'rest']]) }, t);
  cut(-150, -560, 12, 560, 4, C.ink, 220, .4); blob(-150, -580, 26, 36, '#59607E', 221, .5);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 180, 8000, 2400, C.floorD, .35); cut(-640, 140, 1280, 70, 14, C.desk, 230, 1); P.mug(-480, 150, .7, C.mustard, 231); P.books(470, 150, .7, 232, [C.teal, C.red, C.plum]);
  return cam;
}

// ───────── 3. the hallway: a bench of listeners in faintly tinted visors ties two ways of talking to two tags; the door opens for one
const hallCam = glide('hall', [-30, -230, 1.1], [20, -215, 1.14]);
function hallScene(t) {
  const cam = hallCam(t);
  P.ground(cam, C.wall, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.wall, .4); cut(-4000, -560, 8000, 20, 4, C.wallD, 300, .3);
  // the studio door with its lamp
  const open = eio(seg(t, wt('s3', 27) - .2, wt('s3', 28) + .3));
  cut(250, -700, 220, 700, 10, C.doorD, 310, .8); g().save(); g().fillStyle = `rgba(255,216,138,${open})`; g().fillRect(264, -686, 192, 686); g().restore();
  g().save(); g().translate(264, -686); g().scale(1 - .75 * open, 1); cut(0, 0, 192, 686, 6, C.door, 311, .6); blob(164, 340, 12, 12, C.mustard, 0, .3, 0); g().restore();
  blob(360, -780, 34, 34, open > .1 ? C.red : '#9C8F86', 312, .5); if (open > .1) { g().save(); g().fillStyle = `rgba(217,71,59,${.3 * open})`; g().beginPath(); g().arc(360, -780, 70, 0, 6.3); g().fill(); g().restore(); }
  // the bench of listeners behind, their visors faint ("mostly unnoticed") with a glint passing along them on "unnoticed"
  cut(-520, -330, 620, 36, 10, C.door, 320, .7);
  const vis = .35 + .65 * seg(t, wt('s3', 10) - .2, wt('s3', 10) + .3) * (1 - .55 * seg(t, wt('s3', 11), wt('s3', 12)));
  for (let i = 0; i < 4; i++) listener(-440 + i * 150, -300, .6, i + 3, t, vis);
  // shared: one faint tint across the whole bench
  { const sh = seg(t, wt('s3', 8) - .2, wt('s3', 8) + .3) * (1 - seg(t, wt('s3', 9), wt('s3', 10))); if (sh > 0) { g().save(); g().strokeStyle = `rgba(122,78,134,${.6 * sh})`; g().lineWidth = 6; g().setLineDash([10, 10]); g().beginPath(); g().moveTo(-500, -470); g().lineTo(60, -470); g().stroke(); g().restore(); } }
  band(-4000, -120, 8000, 2400, C.floor, .4);
  // the light from the open door falls on the guest nearest it
  if (open > 0) { g().save(); g().fillStyle = `rgba(255,216,138,${.35 * open})`; g().beginPath(); g().moveTo(264, -686); g().lineTo(264, 0); g().lineTo(-40, 60); g().lineTo(200, -686); g().fill(); g().restore(); }
  // two guests drawn alike, each speaking in their own way
  const gA = 80, gB = -260, sp = SPR.card(t, wt('s3', 13) - .2);
  P.child(gA, 30, 1.3, C.guest, C.teal, 711, t, -1); P.child(gB, 30, 1.3, C.guest, C.navy, 712, t, 1);
  bub(gA, -700, 220, 100, C.white, Math.min(1, sp), 'wave', -1, 2); bub(gB, -620, 220, 100, C.white, Math.min(1, SPR.card(t, wt('s3', 16) - .2)), 'zig', 1, 2);
  // "tie ways of talking to kinds of people": threads from each bubble to a tag
  const tie = eio(seg(t, wt('s3', 18) - .1, wt('s3', 25)));
  if (tie > 0) { for (const [bx, by, tx, ty, col, i] of [[gA + 60, -750, gA + 120, -930, C.mustard, 0], [gB - 40, -670, gB - 60, -900, '#8C8A96', 1]]) {
    g().save(); g().strokeStyle = C.plum; g().lineWidth = 5; g().setLineDash([8, 8]); g().beginPath(); g().moveTo(bx, by); g().lineTo(lerp(bx, tx, tie), lerp(by, ty, tie)); g().stroke(); g().restore();
    const ts = SPR.card(t, wt('s3', 23) - .2 + i * .25); if (ts > 0) { g().save(); g().translate(tx, ty); g().rotate((i ? .08 : -.06)); g().scale(Math.min(1, ts), Math.min(1, ts)); cut(-50, -36, 100, 72, 10, col, 330 + i, .6);
      if (!i) { g().fillStyle = C.white; g().beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 11 : 26; k ? g().lineTo(Math.cos(a) * r, Math.sin(a) * r) : g().moveTo(Math.cos(a) * r, Math.sin(a) * r); } g().fill(); }
      else { blob(-10, 2, 22, 14, '#C9C6CF', 0, 0, 0); blob(10, -4, 18, 14, '#C9C6CF', 0, 0, 0); }
      g().restore(); } } }
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 180, 8000, 2400, C.floorD, .35); P.plant(-620, 270, .85, 340, C.teal, '#5E8C4A', '#3F6B34'); cut(420, 160, 240, 110, 10, C.desk, 341, 1);
  return cam;
}

// ───────── 4. the dial: listeners share one tuning; the host turns the dial to answer each caller in the way that fits
const dialCam = glide('dial', [50, -255, 1.12], [-40, -205, 1.0]);
const DIALX = 0, DIALY = -900, BANDS = [[19, -.9, 'wave', '#E3F1E8', C.teal], [20, 0, 'dot', '#FCE7C8', C.mustard], [22, .9, 'zig', '#E9E1F1', C.plum]];
function dialScene(t) {
  const cam = dialCam(t);
  P.ground(cam, C.foam, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.foam, .4); for (let r = 0; r < 20; r++) for (let c = 0; c < 16; c++) blob(-1200 + c * 160 + (r % 2) * 80, -2600 + r * 130, 40, 30, C.foamD, 0, 0, 0);
  // the big dial
  blob(DIALX, DIALY, 190, 190, C.desk, 400, 1); blob(DIALX, DIALY, 170, 170, C.cream, 401, .3);
  BANDS.forEach(([w, a, k, bg, col]) => { const ang = -Math.PI / 2 + a; g().save(); g().translate(DIALX + Math.cos(ang) * 120, DIALY + Math.sin(ang) * 120); g().fillStyle = col; g().beginPath(); g().arc(0, 0, 18, 0, 6.3); g().fill(); g().restore(); });
  let ang = -1.6 + .12 * Math.sin(t * 1.9); for (const [w, a] of BANDS) ang = lerp(ang, a, eio(seg(t, wt('s4', w) - .35, wt('s4', w) + .1)));
  g().save(); g().strokeStyle = C.red; g().lineWidth = 12; g().lineCap = 'round'; g().beginPath(); g().moveTo(DIALX, DIALY); g().lineTo(DIALX + Math.cos(-Math.PI / 2 + ang) * 130, DIALY + Math.sin(-Math.PI / 2 + ang) * 130); g().stroke(); g().restore(); blob(DIALX, DIALY, 30, 30, C.ink, 402, .4);
  band(-4000, -150, 8000, 2400, C.floor, .4);
  // the community: listeners in a row, each with a little dial set the same way ("shares norms"), who nod together
  const nod = seg(t, wt('s4', 4) - .2, wt('s4', 5) + .2) * (1 - seg(t, wt('s4', 11), wt('s4', 12)));
  // callers in turn: the host's bubble changes its marks to fit each one
  let cur = -1; BANDS.forEach(([w], i) => { if (t >= wt('s4', w) - .1) cur = i; });
  person('mentor', { x: -335, y: 30, s: .86, turn: .4, gaze: [.6, -.5], expr: states(t, [[0, 'neutral'], [wt('s4', 19), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s4', 19) - .2, 'wave'], [wt('s4', 20), 'rest']]), squash: nod * .05 * Math.sin(t * 9) }, t);
  person('colleague', { x: 345, y: 30, s: .86, turn: -.4, gaze: [-.6, -.5], expr: states(t, [[0, 'neutral'], [wt('s4', 20), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s4', 20) - .2, 'wave'], [wt('s4', 22), 'rest']]), armR: 'rest', squash: nod * .05 * Math.sin(t * 9 + 1) }, t);
  listener(185, -170, .55, 14, t); listener(-185, -170, .55, 15, t);
  // shared norms: each listener's little dial badge points the same way
  const nb = SPR.card(t, wt('s4', 5) - .2);
  if (nb > 0) for (const [x, y] of [[-335, -640], [345, -680], [185, -420], [-185, -420]]) { g().save(); g().translate(x, y); const s = Math.min(1, nb) * 1.15; g().scale(s, s); blob(0, 0, 30, 30, C.cream, 410, .4); g().strokeStyle = C.red; g().lineWidth = 6; g().lineCap = 'round'; g().beginPath(); g().moveTo(0, 0); g().lineTo(14, -18); g().stroke(); g().restore(); }
  if (cur >= 0) { const [w, , k, bg] = BANDS[cur], s = SPR.card(t, wt('s4', w) - .1); bub(-20, -690, 240, 104, bg, Math.min(1, s), k, cur === 1 ? 1 : (cur === 0 ? -1 : 1), 2); }
  const fit = SPR.card(t, wt('s4', 24) - .1); check(130, -790, Math.min(1, fit) * 1.3);
  person('student', { x: 0, y: 30, s: .86, turn: 0, prop: { type: 'headset' }, talk: t > wt('s4', 19) - .1 && t < VEND('s4') ? .5 + .5 * Math.sin(t * 20) : 0, gaze: cur === 0 ? [-.8, -.3] : cur === 1 ? [.8, -.3] : [0, -.2],
    expr: states(t, [[0, 'neutral'], [wt('s4', 17), 'curious'], [wt('s4', 24), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s4', 17) - .3, 'raise'], [VEND('s4'), 'wave']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 180, 8000, 2400, C.floorD, .35); cut(-640, 140, 1280, 70, 14, C.desk, 430, 1); for (let i = 0; i < 10; i++) cut(-560 + i * 120, 156, 40, 30, 6, [C.teal, C.mustard, C.plum, C.cream][i % 4], 431 + i, .3, 0, 0);
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 304', C.white, C.night, -.02, 92], ['Sociolinguistics', C.ink, C.mustard, .02, 66], ['of Multilingualism', C.white, C.plum, -.015, 62]];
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
const SCN = { tower: towerScene, meters: metersScene, calls: callsScene, hall: hallScene, dial: dialScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'zoom') { const [x, y] = scr(towerCam(tr.t0), 280, -345); P.zoomThrough(M, A, B, u, x, y, 9); }
    else if (tr.kind === 'split') P.split(M, A, B, u);
    else if (tr.kind === 'curtain') P.curtain(M, A, B, u, '#4B4F7A', '#2E3263');
    else if (tr.kind === 'clock') { const [x, y] = scr(dialCam(tr.t0 + tr.d), DIALX, DIALY); P.clockWipe(M, A, B, u, x, y); }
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
  const y0 = 170 - (POSTER ? 0 : (1 - eo(a)) * 90), k = POSTER ? 1 : SPR.text(t - TSTART(), 0);
  M.globalAlpha = POSTER ? 1 : Math.min(1, a * 3);
  M.fillStyle = C.cream; M.fillRect(0, y0 - 40, W, 1010); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 970, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.night; M.fillText('COURSES · SLS 304', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Sociolinguistics', y0 + 130, C.white, C.night, -.03, 64], ['of Multilingualism', y0 + 245, C.ink, C.mustard, .02, 60]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 33px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: explores sociolinguistic', 'themes that matter in second language and', 'multilingual settings: language ideology, language', 'variation, language and culture, and language and', 'identity. Looks at how second language users and', 'multilingual people grapple with these issues.', '', 'To see when SLS 304 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 390 + i * 48));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 304 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: VO.s1 - .5, type: 'title' });
EV.push({ t: wt('s1', 4) - .5, type: 'hum', d: 2.0 });
for (let i = 0; i < 5; i++) EV.push({ t: lerp(wt('s1', 8) - .4, wt('s1', 12), i / 4), type: 'tick', pan: -.5 + i * .1 });
EV.push({ t: TR[0].t0, type: 'zoom', pan: .2 });
METERS.forEach(([w, x]) => EV.push({ t: wt('s1', w) - .3, type: 'servo', d: .35, pitch: 1 + x / 1000, pan: x / 700 }));
EV.push({ t: TR[1].t0, type: 'split', pan: 0 });
CALLS.forEach(([x, , w, i]) => EV.push({ t: wt('s2', w) - .3 + (i % 2) * .25, type: 'ding', pan: x / 600 }));
EV.push({ t: TR[2].t0, type: 'wipe', d: .9, pan: 0 });
EV.push({ t: wt('s3', 10) - .2, type: 'lift', pan: -.2 }, { t: wt('s3', 13) - .2, type: 'bubble', n: 2, pan: -.3 }, { t: wt('s3', 16) - .2, type: 'bubble', n: 2, pan: 0 }, { t: wt('s3', 18) - .1, type: 'pencil', d: 1.2, pan: -.1 });
EV.push({ t: wt('s3', 23) - .2, type: 'pop', pan: -.2 }, { t: wt('s3', 23) + .05, type: 'pop', pan: .1 }, { t: wt('s3', 27) - .2, type: 'arrive', pan: .4 });
EV.push({ t: TR[3].t0, type: 'whip', d: .5, pan: 0 });
EV.push({ t: wt('s4', 5) - .2, type: 'pop', pan: 0 });
BANDS.forEach(([w, a]) => EV.push({ t: wt('s4', w) - .35, type: 'spin', d: .4, pan: a * .4 }));
EV.push({ t: wt('s4', 24) - .1, type: 'ding', pan: 0 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
