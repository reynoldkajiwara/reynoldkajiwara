// SLS 480, (Alpha) Topics in Second Language Studies (vertical course film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a kite day on a sandy beach, from a breezy morning to sunset. At a beach hut one kite goes up and its face changes pattern
// as it climbs (a course whose topic varies), then a row of kites rises over the dunes, one for each area the entry names, each with
// an icon (a sprout, a magnifier, a chalkboard, a notebook chart, a speech bubble); on the sand two children fly kites, one coached
// by the mentor, and the coached kite climbs faster and higher than the one left to the wind alone; under an awning a kite is built
// from four parts (a frame, a tail chosen to fit the wind, a line that ties a run of speech bubbles together, a knot worked loose);
// and at sunset by the shore three researchers work side by side: one tallies a crowd of many small figures into a chart, one sits
// close with two people and a notebook, one holds a balance with one pan up and one down.
// Care taken: SLS 480 is a topics course; the entry names no theme for any offering, so the film names none and does not say what
// any offering covers. The areas are said only as the entry lists them, with their letters in the captions; on screen they are
// icons, never words or letters. The three ideas are introduced as "ideas linked to this course". No language, country or group is
// named or shown. Speech bubbles carry abstract marks. No English words on screen except the titles and the end-title quote. No
// named scholar, study or number. No logos, brands or real people.
// Scene changes, in this order: a page peeled from the corner, vertical blinds, water rising.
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

const GAP = { s1: 1.6, s2: .6, s3: .6, s4: .6, s5: .6 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 's5';
const DUR = +(VEND(LAST) + 2.6).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'beach', b: 'fly', kind: 'peel', t0: VO.s3 - .6, d: .8 },
  { a: 'fly', b: 'build', kind: 'blinds', t0: VO.s4 - .6, d: .8 },
  { a: 'build', b: 'shore', kind: 'wave', t0: VO.s5 - .6, d: .9 },
];
const SCENE_AT = t => { let s = 'beach'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .4); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { sky: '#BFE0EC', skyL: '#E4F2F2', sea: '#4FA3B8', seaD: '#2F7F96', seaL: '#8CC9D2', foam: '#F4F8F2', sand: '#EED8A8', sandD: '#D9BC82', sandL: '#F6E7C4', dune: '#E3C98E',
  set: '#F2A46A', setL: '#F8CD95', setH: '#B86A8A', sun: '#F7B65C', hut: '#E9E1CE', hutR: '#D2503F', awn1: '#2C8B83', awn2: '#F7F1E6', wood: '#B98050', woodD: '#7A4E2C', woodL: '#D9A86E',
  cream: '#F7F1E6', paper: '#FFFBF1', ink: '#25283A', white: '#FFFDF8', red: '#D2503F', yellow: '#F1BE3C', plum: '#7A4E86', orange: '#E8893A', blue: '#3D6FB0', teal: '#2C8B83', green: '#4E9A6B', pink: '#D9739A' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[2, 3, 3, 2, 3], { 4: ACC.P, 7: ACC.T, 8: ACC.T }],
  s2: [[3, 2, 3, 5, 3, 3, 3, 4], { 4: ACC.T, 8: ACC.R, 13: ACC.B, 16: ACC.P, 19: ACC.T, 23: ACC.R }],
  s3: [[3, 4, 2, 3, 3, 2, 4, 3], { 8: ACC.T, 16: ACC.R, 20: ACC.B, 22: ACC.P }],
  s4: [[3, 2, 2, 5, 2, 2, 3, 2, 2, 3, 2], { 6: ACC.R, 13: ACC.T, 22: ACC.B, 27: ACC.P }],
  s5: [[3, 2, 3, 3, 3, 4, 3, 2, 3], { 3: ACC.B, 9: ACC.B, 13: ACC.T, 22: ACC.T, 25: ACC.R }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F', '#D8A47A'];
const TOPS = [C.red, C.teal, C.yellow, C.plum, C.orange, C.green, C.blue, C.pink];
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round'; g().lineJoin = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'block') { for (let i = 0; i < ww / 34; i++) g().fillRect(x + i * 34, yy - 8, 24 - (i % 2) * 8, 14); }
    else { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } } }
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
function kid(x, y, s, i, t, look = 0) { P.child(x, y, s, SKIN[i % 8], TOPS[i % 8], 300 + i * 3, t, look); }
// icons for the areas the entry names: learning (a sprout), analysis (a magnifier), pedagogy (a chalkboard), research (a notebook
// with a chart), use (a speech bubble)
function icon(kind, x, y, s, k) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); const ink = C.ink;
  if (kind === 0) { cut(-4, -10, 8, 40, 3, C.green, k, .2); blob(-20, -14, 22, 12, C.green, k + 1, .2, 0); blob(20, -24, 22, 12, '#6FB57E', k + 2, .2, 0); cut(-24, 26, 48, 16, 6, C.woodD, k + 3, .2); }
  if (kind === 1) { g().strokeStyle = ink; g().lineWidth = 9; g().beginPath(); g().arc(-8, -8, 24, 0, 6.3); g().stroke(); g().beginPath(); g().moveTo(10, 10); g().lineTo(32, 32); g().stroke(); blob(-8, -8, 18, 18, C.skyL, k, 0, 0); }
  if (kind === 2) { cut(-40, -30, 80, 56, 6, '#2F4A40', k, .2); g().strokeStyle = 'rgba(255,253,248,.8)'; g().lineWidth = 4; g().beginPath(); g().moveTo(-28, -12); g().lineTo(12, -12); g().moveTo(-28, 4); g().lineTo(24, 4); g().stroke(); cut(-6, 26, 12, 14, 2, C.woodD, k + 1, .1); }
  if (kind === 3) { cut(-34, -40, 68, 80, 6, C.white, k, .3); for (let i = 0; i < 3; i++) cut(-22 + i * 18, 20 - (i + 1) * 14, 12, (i + 1) * 14, 2, [C.blue, C.teal, C.red][i], k + 1 + i, .1); g().strokeStyle = ink; g().lineWidth = 3; g().beginPath(); g().moveTo(-26, 22); g().lineTo(28, 22); g().stroke(); }
  if (kind === 4) { const tp = new Path2D(); tp.moveTo(-10, 18); tp.lineTo(-24, 40); tp.lineTo(8, 22); tp.closePath(); P.cutPath(tp, C.white, .3, 0); blob(0, 0, 40, 26, C.white, k, .3, 0); marks('dot', -22, -2, 44, 1, 'rgba(43,34,56,.6)'); }
  g().restore();
}
// a diamond kite at (x, y) with a face pattern p, a tail, and an optional icon in the middle; sway in radians
function kite(x, y, s, col, colB, p, k, sway = 0, tail = 1, ic = -1, ics = 1, t = 0) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(sway); g().scale(s, s);
  if (tail > 0) { g().strokeStyle = 'rgba(43,34,56,.55)'; g().lineWidth = 3; g().beginPath(); g().moveTo(0, 110); for (let i = 1; i <= 8; i++) g().lineTo(Math.sin(i * .9 + t * 4) * 18, 110 + i * 22 * tail); g().stroke();
    for (let i = 1; i <= 3; i++) { const bx = Math.sin(i * 2 * .9 + t * 4) * 18, by = 110 + i * 2 * 22 * tail; g().save(); g().translate(bx, by); g().rotate(.6); cut(-10, -6, 20, 12, 3, [C.red, C.yellow, C.teal][i - 1], k + 10 + i, .1); g().restore(); } }
  const d = new Path2D(); d.moveTo(0, -110); d.lineTo(80, -10); d.lineTo(0, 110); d.lineTo(-80, -10); d.closePath(); P.cutPath(d, col, .7, .2);
  g().save(); g().clip(d);
  if (p === 1) { g().fillStyle = colB; g().fillRect(-80, -110, 80, 120); g().fillRect(0, -10, 80, 120); }
  else if (p === 2) { g().fillStyle = colB; for (let i = -3; i < 4; i++) g().fillRect(-90, -10 + i * 44, 180, 18); }
  else if (p === 3) { g().fillStyle = colB; g().beginPath(); g().arc(0, -10, 44, 0, 6.3); g().fill(); }
  else if (p === 4) { g().fillStyle = colB; g().fillRect(-90, -120, 180, 110); }
  g().restore();
  g().strokeStyle = 'rgba(80,50,30,.55)'; g().lineWidth = 4; g().beginPath(); g().moveTo(0, -110); g().lineTo(0, 110); g().moveTo(-80, -10); g().lineTo(80, -10); g().stroke();
  if (ic >= 0) { blob(0, -8, 50, 50, C.paper, k + 20, .3, 0); icon(ic, 0, -8, .85 * ics, k + 21); }
  g().restore();
}
function line(x0, y0, x1, y1, sag = 60, col = 'rgba(43,34,56,.5)') { g().strokeStyle = col; g().lineWidth = 3; g().beginPath(); g().moveTo(x0, y0); g().quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1); g().stroke(); }
function sea(t, y, col = C.sea) { band(-4000, y, 8000, 400, col, .3); g().strokeStyle = 'rgba(244,248,242,.7)'; g().lineWidth = 6; g().lineCap = 'round'; for (let i = 0; i < 9; i++) { const xx = -1200 + ((i * 310 + t * 40) % 2700), yy = y + 60 + (i % 3) * 70; g().beginPath(); g().moveTo(xx, yy); g().quadraticCurveTo(xx + 40, yy - 14, xx + 80, yy); g().stroke(); } }
function surf(t, y) { const p = new Path2D(); p.moveTo(-4000, y); for (let i = 0; i <= 80; i++) { const x = -4000 + i * 100; p.lineTo(x, y + Math.sin(x * .01 + t * 1.6) * 14); } p.lineTo(4000, y + 80); p.lineTo(-4000, y + 80); p.closePath(); P.cutPath(p, C.foam, .3, .1); }

// ───────── 0. the beach hut in the morning: one kite goes up and its face changes (a variable topic); then a kite for each area
const beachCam = glide('beach', [-40, -250, .92], [30, -220, .99]);
const AREA = [[-400, -1010, C.yellow, C.orange, 1], [-200, -1110, C.teal, C.white, 2], [0, -1040, C.red, C.yellow, 3], [200, -1120, C.blue, C.white, 4], [400, -1020, C.plum, C.pink, 1]];
function beachScene(t) {
  const cam = beachCam(t);
  P.ground(cam, C.sky, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.sky, .3); band(-4000, -1600, 8000, 700, C.skyL, .2);
  for (let i = 0; i < 3; i++) cloud(-900 + ((i * 720 + t * 26) % 2200), -1560 - i * 60, .7, 910 + i * 3);
  layer(g(), cam, W, FY, .6); sea(t, -620); surf(t, -230);
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, C.sand, .45); for (let i = -20; i < 20; i++) { g().fillStyle = 'rgba(160,120,60,.16)'; g().beginPath(); g().ellipse(i * 120 + (i % 3) * 30, -110 + (i % 4) * 60, 30, 6, 0, 0, 6.3); g().fill(); }
  // the beach hut with a striped awning
  cut(-640, -620, 330, 460, 10, C.hut, 500, .7); const rf = new Path2D(); rf.moveTo(-670, -620); rf.lineTo(-475, -760); rf.lineTo(-280, -620); rf.closePath(); P.cutPath(rf, C.hutR, .5, .2);
  for (let i = 0; i < 6; i++) cut(-660 + i * 62, -520, 62, 70, 4, i % 2 ? C.awn2 : C.awn1, 501 + i, .3);
  // the first kite: goes up from the hut and changes its face as it climbs (variable-topic)
  const up = eio(seg(t, wt('s1', 2) - .4, wt('s1', 6))), ch = t < wt('s1', 4) + .2 ? 1 : t < wt('s1', 5) + .2 ? 2 : t < wt('s1', 8) ? 3 : 4;
  const fade = 1 - seg(t, wt('s2', 7), wt('s2', 9));
  if (up > 0 && fade > 0) { g().save(); g().globalAlpha = fade; const kx = lerp(-420, 40, up), ky = lerp(-560, -960, up); line(-470, -300, kx, ky + 100, 80); kite(kx, ky, .9 * (.6 + .4 * up), C.yellow, [C.teal, C.red, C.blue, C.plum][ch - 1], ch, 520, Math.sin(t * 2.3) * .08, 1, -1, 1, t);
    const pf = seg(t, wt('s1', 4) - .1, wt('s1', 4) + .3) + seg(t, wt('s1', 5) - .1, wt('s1', 5) + .3) + seg(t, wt('s1', 8) - .1, wt('s1', 8) + .3);
    if (pf % 1 > 0) { g().strokeStyle = `rgba(255,253,248,${1 - pf % 1})`; g().lineWidth = 6; g().beginPath(); g().arc(kx, ky, 120 + 60 * (pf % 1), 0, 6.3); g().stroke(); } g().restore(); }
  // a kite for each area, each with its icon, rising as it is named
  const at = [8, 13, 16, 19, 23].map(i => wt('s2', i) - .25);
  AREA.forEach(([ax, ay, c1, c2, p], i) => { const u = SPR.card(t, at[i]); if (u <= 0) return; const v = Math.min(1, u), x = ax, y = lerp(-450, ay, eo(v));
    line(-60 + i * 30, -260, x, y + 90, 70); kite(x, y, .78 * Math.min(1.05, u), c1, c2, p, 540 + i * 30, Math.sin(t * 2 + i * 1.3) * .07, 1, i, 1, t); });
  person('mentor', { x: -170, y: 30, s: .86, turn: .25, gaze: [.3, -.9], expr: states(t, [[0, 'neutral'], [wt('s1', 4), 'pleased']]),
    armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s1', 2) - .5, 'raise'], [wt('s1', 9), 'rest'], [wt('s2', 6) - .3, 'point'], [VEND('s2'), 'rest']]) }, t);
  person('student', { x: 300, y: 30, s: .86, turn: -.25, gaze: [-.2, -.9], expr: states(t, [[0, 'curious'], [wt('s1', 8), 'pleased'], [wt('s2', 4), 'curious'], [wt('s2', 25), 'pleased']]),
    armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s2', 12) - .3, 'raise'], [wt('s2', 20), 'rest']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.sandD, .35); blob(-520, 210, 110, 40, C.dune, 590, .4); blob(480, 220, 140, 44, C.dune, 591, .4);
  for (let i = 0; i < 4; i++) { const gx = -560 + i * 26; g().strokeStyle = C.green; g().lineWidth = 5; g().beginPath(); g().moveTo(gx, 200); g().quadraticCurveTo(gx + 10, 120, gx + 30 * Math.sin(t + i), 90); g().stroke(); }
  return cam;
}

// ───────── 1. on the sand: the mentor coaches one child, whose kite climbs faster and higher than one left to the wind alone
const flyCam = glide('fly', [-30, -220, .96], [25, -205, 1.0]);
function flyScene(t) {
  const cam = flyCam(t);
  P.ground(cam, C.sky, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.sky, .3); band(-4000, -1500, 8000, 600, C.skyL, .2);
  for (let i = 0; i < 2; i++) cloud(-700 + ((i * 900 + t * 30) % 1900), -1450 - i * 80, .6, 930 + i * 3);
  layer(g(), cam, W, FY, .6); sea(t, -560); surf(t, -220);
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, C.sand, .45);
  const t0 = span('fly')[0] + .4, tc = wt('s3', 7) - .3;
  // the coached kite (right) climbs faster and higher; the other (left) rises slowly on the wind alone
  const a = eo(seg(t, tc, wt('s3', 20))), b = eio(seg(t, t0, VEND('s3') + .6));
  const ax = lerp(330, 280, a), ay = lerp(-480, -1040, a), bx = lerp(-300, -250, b), by = lerp(-470, -820, b);
  line(-220, -330, bx, by + 90, 60); kite(bx, by, .72, C.orange, C.yellow, 3, 700, Math.sin(t * 1.8) * .12, 1, -1, 1, t);
  // wind lines around the left kite: exposure alone
  for (let i = 0; i < 3; i++) { const wx = -560 + ((t * 120 + i * 160) % 420); g().strokeStyle = 'rgba(255,253,248,.85)'; g().lineWidth = 6; g().lineCap = 'round'; g().beginPath(); g().moveTo(wx, by - 40 + i * 50); g().quadraticCurveTo(wx + 40, by - 60 + i * 50, wx + 90, by - 40 + i * 50); g().stroke(); }
  line(250, -330, ax, ay + 90, 50); kite(ax, ay, .78, C.teal, C.white, 2, 720, Math.sin(t * 2.2) * .07, 1, -1, 1, t);
  // faster: speed lines under the coached kite; further: a dashed marker at its height
  const fs = seg(t, wt('s3', 16) - .3, wt('s3', 16) + .5) * (1 - seg(t, wt('s3', 18), wt('s3', 18) + .4));
  if (fs > 0) { g().save(); g().globalAlpha = fs; g().strokeStyle = ACC.R; g().lineWidth = 6; g().lineCap = 'round'; for (let i = -1; i <= 1; i++) { g().beginPath(); g().moveTo(ax + i * 34, ay + 150); g().lineTo(ax + i * 34, ay + 230); g().stroke(); } g().restore(); }
  const fu = seg(t, wt('s3', 20) - .3, wt('s3', 20) + .2); if (fu > 0) { g().save(); g().globalAlpha = fu; g().strokeStyle = ACC.B; g().lineWidth = 5; g().setLineDash([14, 10]); g().beginPath(); g().moveTo(-440, ay); g().lineTo(440, ay); g().stroke(); g().setLineDash([]); g().restore(); }
  check(ax + 160, ay - 40, Math.min(1, SPR.card(t, wt('s3', 11) + .1)) * 1.1);
  kid(-220, -40, .64, 2, t, .5); kid(250, -40, .64, 5, t, .3);
  person('mentor', { x: 430, y: 30, s: .86, turn: -.3, gaze: [-.4, -.8], expr: states(t, [[0, 'neutral'], [wt('s3', 8), 'pleased']]),
    armL: states(t, [[0, 'rest'], [tc, 'point'], [wt('s3', 12), 'raise'], [wt('s3', 17), 'rest']]), armR: 'rest' }, t);
  person('student', { x: -430, y: 30, s: .86, turn: .3, gaze: [.3, -.85], expr: states(t, [[0, 'curious'], [wt('s3', 21), 'neutral']]), armL: 'rest', armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.sandD, .35); blob(-100, 220, 140, 44, C.dune, 790, .4);
  // a sandcastle and a bucket in the near layer
  cut(380, 130, 160, 80, 6, C.sandL, 791, .5); for (let i = 0; i < 3; i++) cut(380 + i * 60, 100, 40, 40, 4, C.sandL, 792 + i, .5); cut(-560, 120, 90, 90, 14, C.red, 796, .5);
  return cam;
}

// ───────── 2. under an awning a kite is built from four parts: a frame, a tail chosen to fit the wind, a line that ties a run of
// speech bubbles together, and a knot worked loose
const buildCam = glide('build', [-25, -215, 1.0], [25, -200, 1.04]);
function buildScene(t) {
  const cam = buildCam(t);
  P.ground(cam, C.sky, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.sky, .3);
  layer(g(), cam, W, FY, .6); sea(t, -600); surf(t, -240);
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, C.sand, .45);
  // the awning and posts
  cut(-620, -1120, 16, 960, 4, C.woodD, 800, .4); cut(604, -1120, 16, 960, 4, C.woodD, 801, .4);
  for (let i = 0; i < 10; i++) cut(-660 + i * 132, -1160, 132, 70, 6, i % 2 ? C.awn2 : C.awn1, 802 + i, .3);
  // the table
  cut(-480, -340, 960, 34, 8, C.woodL, 820, .8); cut(-450, -306, 24, 150, 4, C.woodD, 821, .4); cut(426, -306, 24, 150, 4, C.woodD, 822, .4);
  const KX = -140, KY = -720;
  // 1. the frame: two sticks laid as a cross (more than grammar: the frame alone is not a kite)
  const fr = SPR.card(t, wt('s4', 4) - .3);
  if (fr > 0) { const o = Math.min(1.05, fr); g().save(); g().translate(KX, KY); g().scale(o, o); cut(-8, -200, 16, 400, 6, C.woodD, 830, .4); cut(-160, -60, 320, 16, 6, C.woodD, 831, .4); g().restore(); }
  const sl = SPR.card(t, wt('s4', 6) + .1);
  if (sl > 0) { g().save(); g().globalAlpha = Math.min(1, sl); g().translate(KX, KY); const d = new Path2D(); d.moveTo(0, -200); d.lineTo(160, -52); d.lineTo(0, 200); d.lineTo(-160, -52); d.closePath(); g().scale(Math.min(1, sl), Math.min(1, sl)); P.cutPath(d, C.red, .6, .2); g().save(); g().clip(d); g().fillStyle = C.yellow; g().fillRect(-170, -52, 170, 260); g().restore(); g().strokeStyle = 'rgba(80,50,30,.55)'; g().lineWidth = 6; g().beginPath(); g().moveTo(0, -200); g().lineTo(0, 200); g().moveTo(-160, -52); g().lineTo(160, -52); g().stroke(); g().restore(); }
  // 2. what fits the situation: a windsock shows the wind, and of two tails the one that suits it is clipped on
  const ws = SPR.card(t, wt('s4', 12) - .4), pick = eio(seg(t, wt('s4', 14) - .2, wt('s4', 15) + .3));
  if (ws > 0) { const o = Math.min(1.05, ws); g().save(); g().translate(330, -820); g().scale(o, o); cut(-6, 0, 12, 470, 3, C.woodD, 840, .3);
    const sock = new Path2D(); const fl = Math.sin(t * 5) * 8; sock.moveTo(0, -20); sock.lineTo(180, -10 + fl); sock.lineTo(180, 30 + fl); sock.lineTo(0, 40); sock.closePath(); P.cutPath(sock, C.orange, .4, .1); for (let i = 1; i < 3; i++) cut(i * 60, -16 + fl * i / 3, 24, 52, 2, C.white, 841 + i, .1); g().restore();
    // two tails on the table: a short one and a long one; the long one moves to the kite
    for (const [i, len] of [[0, 3], [1, 7]]) { const tx = lerp(220 + i * 110, KX, i ? pick : 0), ty = lerp(-420, KY + 200, i ? pick : 0); if (i === 0 && pick > .5) continue;
      g().strokeStyle = 'rgba(43,34,56,.55)'; g().lineWidth = 3; g().beginPath(); g().moveTo(tx, ty); for (let j = 1; j <= len; j++) g().lineTo(tx + Math.sin(j + t * 3) * 14 * (i ? pick : 0), ty + j * 24 * (i ? lerp(.2, 1, pick) : .2)); g().stroke();
      for (let j = 1; j <= len; j += 2) { g().save(); g().translate(tx + Math.sin(j + t * 3) * 14 * (i ? pick : 0), ty + j * 24 * (i ? lerp(.2, 1, pick) : .2)); g().rotate(.6); cut(-9, -5, 18, 10, 3, [C.teal, C.yellow, C.plum][j % 3], 850 + i * 10 + j, .1); g().restore(); } }
    check(KX + 140, KY + 300, Math.min(1, SPR.card(t, wt('s4', 15) + .3))); }
  // 3. keeping a conversation hanging together: a line from the kite carries a run of bubbles, each tied to the next
  const hg = [0, 1, 2].map(i => SPR.card(t, wt('s4', 19) - .3 + i * .22));
  if (hg[0] > 0) { line(KX + 20, KY + 100, 330, -470, 40, 'rgba(43,34,56,.65)'); [[KX + 140, -520], [KX + 300, -500], [KX + 460, -500]].forEach(([bx, by], i) => bubble(bx, by, .36 * Math.min(1.05, Math.max(0, hg[i])), ['wave', 'dot', 'block'][i], C.white, [C.blue, C.teal, C.plum][i], 860 + i, i % 2 ? 1 : -1)); }
  // 4. getting unstuck: a knot on the reel is worked loose
  const un = seg(t, wt('s4', 25) - .2, wt('s4', 27) + .4), rv = SPR.card(t, wt('s4', 19) - .5);
  if (rv > 0) { const o = Math.min(1.05, rv); g().save(); g().translate(-90, -400); g().scale(o, o); blob(0, 0, 50, 50, C.woodL, 870, .4, .1); blob(0, 0, 18, 18, C.woodD, 871, .2, 0);
    g().strokeStyle = 'rgba(43,34,56,.7)'; g().lineWidth = 4; g().beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, x = 50 + u * 160, k = (1 - un) * Math.sin(u * Math.PI); const y = -40 * u + Math.sin(u * 40) * 18 * k + Math.cos(u * 33) * 12 * k; i ? g().lineTo(x, y) : g().moveTo(x, y); } g().stroke(); g().restore();
    check(-90 + 250, -520, Math.min(1, SPR.card(t, wt('s4', 27) + .2)) * 1.1); }
  person('student', { x: -380, y: 30, s: .86, turn: .3, gaze: t < wt('s4', 18) ? [.5, -.8] : [.2, -.5], expr: states(t, [[0, 'curious'], [wt('s4', 6), 'pleased'], [wt('s4', 24), 'unsure'], [wt('s4', 27), 'pleased']]),
    armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s4', 4) - .3, 'point'], [wt('s4', 8), 'rest'], [wt('s4', 24), 'think'], [wt('s4', 27), 'rest']]) }, t);
  person('colleague', { x: 400, y: 30, s: .86, turn: -.3, gaze: [-.6, -.7], expr: states(t, [[0, 'neutral'], [wt('s4', 13), 'curious'], [wt('s4', 16), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('s4', 12) - .3, 'point'], [wt('s4', 16), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.sandD, .35); P.mug(-540, 190, .8, C.teal, 890); cut(380, 120, 200, 70, 10, C.blue, 891, .5); cut(400, 110, 160, 18, 6, C.white, 892, .2);
  return cam;
}

// ───────── 3. sunset by the shore: three researchers side by side (counting many, looking closely at a few, asking who gains)
const shoreCam = glide('shore', [-30, -230, .95], [25, -210, 1.0]);
function shoreScene(t) {
  const cam = shoreCam(t);
  P.ground(cam, C.set, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.setH, .3); band(-4000, -1700, 8000, 800, C.set, .2); band(-4000, -1000, 8000, 1200, C.setL, .2);
  layer(g(), cam, W, FY, .6); sea(t, -640, '#5E8FA8'); surf(t, -230);
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, '#E6C996', .45);
  // 1. counting many: a crowd of small figures along the shore, and a chart that fills
  const cn = seg(t, wt('s5', 3) - .3, wt('s5', 10) + .3);
  const ch = SPR.card(t, wt('s5', 3) - .4);
  if (ch > 0) { const o = Math.min(1.05, ch); g().save(); g().translate(-390, -840); g().scale(o, o); cut(-140, -230, 280, 340, 14, C.paper, 1050, .6);
    for (let i = 0; i < 14; i++) { const u = clamp(cn * 1.5 - i / 14 * .5); if (u <= 0) continue; const fx = -105 + (i % 7) * 35, fy = -190 + Math.floor(i / 7) * 56; g().save(); g().globalAlpha = Math.min(1, u * 3); blob(fx, fy, 10, 10, SKIN[i % 8], 1010 + i, .1, 0); cut(fx - 10, fy + 10, 20, 26, 7, TOPS[i % 8], 1030 + i, .1); g().restore(); } for (let i = 0; i < 4; i++) { const h = [60, 110, 150, 90][i] * clamp(cn * 1.3); cut(-90 + i * 50, 80 - h, 34, h, 3, [C.blue, C.teal, C.blue, C.teal][i], 1051 + i, .1); } g().strokeStyle = C.ink; g().lineWidth = 3; g().beginPath(); g().moveTo(-100, 82); g().lineTo(110, 82); g().stroke(); g().restore(); }
  // 2. looking closely at a few: the student sits with two people, a notebook and a magnifier
  const cl = SPR.card(t, wt('s5', 12) - .3);
  if (cl > 0) { const o = Math.min(1.05, cl); g().save(); g().translate(40, -830); g().scale(o, o); blob(0, 0, 110, 110, C.paper, 1060, .5, .1); g().strokeStyle = C.ink; g().lineWidth = 10; g().beginPath(); g().arc(-10, -10, 70, 0, 6.3); g().stroke(); g().beginPath(); g().moveTo(40, 42); g().lineTo(84, 86); g().stroke();
    blob(-30, -20, 16, 16, SKIN[1], 1061, .1, 0); cut(-44, -2, 28, 36, 8, C.orange, 1062, .1); blob(16, -20, 16, 16, SKIN[4], 1063, .1, 0); cut(2, -2, 28, 36, 8, C.green, 1064, .1); g().restore(); }
  // 3. asking who gains and who loses: a balance, one pan up and one down
  const bl = SPR.card(t, wt('s5', 19) - .3), tip = eio(seg(t, wt('s5', 22) - .2, wt('s5', 25) + .2)) * .32 + Math.sin(t * 1.7) * .02;
  if (bl > 0) { const o = Math.min(1.05, bl); g().save(); g().translate(310, -800); g().scale(o * .9, o * .9); cut(-8, -60, 16, 200, 4, C.woodD, 1070, .4); cut(-70, 130, 140, 20, 6, C.woodD, 1071, .3);
    g().save(); g().translate(0, -60); g().rotate(-tip); cut(-150, -8, 300, 16, 6, C.bronze || '#C98E3E', 1072, .4);
    for (const [sx, k] of [[-140, 0], [140, 1]]) { g().save(); g().translate(sx, 0); g().rotate(tip); g().strokeStyle = 'rgba(43,34,56,.6)'; g().lineWidth = 3; g().beginPath(); g().moveTo(0, 0); g().lineTo(-40, 80); g().moveTo(0, 0); g().lineTo(40, 80); g().stroke();
      const pan = new Path2D(); pan.moveTo(-56, 80); pan.quadraticCurveTo(0, 120, 56, 80); pan.closePath(); P.cutPath(pan, '#C98E3E', .4, .1); for (let j = 0; j < (k ? 1 : 4); j++) blob(-24 + (j % 2) * 30 + (k ? 12 : 0), 66 - Math.floor(j / 2) * 22, 12, 12, [C.yellow, C.teal][k], 1080 + j + k * 5, .1, 0); g().restore(); }
    g().restore(); g().restore(); }
  person('colleague', { x: -400, y: 30, s: .86, turn: .25, gaze: [0, -.8], expr: states(t, [[0, 'neutral'], [wt('s5', 8), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('s5', 3) - .3, 'raise'], [wt('s5', 10), 'rest']]), armR: 'rest', prop: { type: 'tablet', hand: 'R' } }, t);
  person('student', { x: 20, y: 30, s: .86, turn: 0, gaze: [0, -.4], expr: states(t, [[0, 'curious'], [wt('s5', 14), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s5', 12) - .3, 'hold'], [wt('s5', 18), 'rest']]), prop: { type: 'book', hand: 'R' } }, t);
  person('mentor', { x: 430, y: 30, s: .86, turn: -.25, gaze: [-.2, -.9], expr: states(t, [[0, 'neutral'], [wt('s5', 20), 'curious'], [wt('s5', 25), 'neutral']]), armL: states(t, [[0, 'rest'], [wt('s5', 19) - .3, 'think'], [VEND('s5') + .3, 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, '#CBAA74', .35); blob(-520, 220, 120, 40, C.dune, 1090, .4); blob(540, 210, 130, 44, C.dune, 1091, .4);
  for (let i = 0; i < 3; i++) blob(-120 + i * 80, 190 + (i % 2) * 12, 18, 12, ['#F4D7D0', '#F7F1E6', '#E8C4B0'][i], 1092 + i, .3, 0);
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 480', C.white, C.teal, -.02, 96], ['(Alpha) Topics in', C.ink, C.yellow, .02, 64], ['Second Language Studies', C.white, C.blue, -.015, 60]];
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
const SCN = { beach: beachScene, fly: flyScene, build: buildScene, shore: shoreScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'peel') P.peel(M, A, B, u, -1);
    else if (tr.kind === 'blinds') P.blinds(M, A, B, u, 7, true);
    else if (tr.kind === 'wave') P.wave(M, A, B, u, 4);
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
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.teal; M.fillText('COURSES · SLS 480', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['(Alpha) Topics in', y0 + 130, C.ink, C.yellow, -.03, 60], ['Second Language Studies', y0 + 240, C.white, C.blue, .02, 56]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: “A variable-topic', 'course in special areas of Second Language', 'Studies.”', '', 'To see when SLS 480 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 480 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: VO.s1 - .5, type: 'title' });
EV.push({ t: wt('s1', 2) - .4, type: 'lift', pan: -.3 }); for (const i of [4, 5, 8]) EV.push({ t: wt('s1', i) - .1, type: 'flap', pan: 0 });
[8, 13, 16, 19, 23].forEach((w, i) => EV.push({ t: wt('s2', w) - .25, type: 'kite', i, pan: -.4 + i * .2 }, { t: wt('s2', w) - .25, type: 'flap', pan: -.4 + i * .2 }));
EV.push({ t: TR[0].t0, type: 'tear', d: .7, pan: 0 });
EV.push({ t: wt('s3', 7) - .3, type: 'grow', d: 1.2, pan: .3 }, { t: wt('s3', 11) + .1, type: 'ding', pan: .3 }, { t: wt('s3', 16) - .3, type: 'whip', d: .4, pan: .3 });
EV.push({ t: TR[1].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('s4', 4) - .3, type: 'land', pan: -.1 }, { t: wt('s4', 6) + .1, type: 'paper', pan: -.1 }, { t: wt('s4', 14) - .2, type: 'toss', pan: .2 }, { t: wt('s4', 15) + .3, type: 'ding', pan: 0 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('s4', 19) - .3 + i * .22, type: 'pop', pan: -.2 + i * .2 }); EV.push({ t: wt('s4', 25) - .2, type: 'spin', d: .6, pan: -.3 }, { t: wt('s4', 27) + .2, type: 'ding', pan: -.2 });
EV.push({ t: TR[2].t0, type: 'splash', pan: 0 });
for (let i = 0; i < 6; i++) EV.push({ t: wt('s5', 3) - .2 + i * .35, type: 'dot', i, n: 6, pan: -.4 });
EV.push({ t: wt('s5', 7) - .3, type: 'land', pan: -.4 }, { t: wt('s5', 12) - .3, type: 'pop', pan: 0 }, { t: wt('s5', 19) - .3, type: 'land', pan: .4 }, { t: wt('s5', 22) - .2, type: 'tick', pan: .4 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
