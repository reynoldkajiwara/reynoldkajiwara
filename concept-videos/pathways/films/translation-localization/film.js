// Translation and localization (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// One of three neighbouring tech films, so its world is a river town and its water, not a screen: an attic over a canal
// where pages cross from one script to another, a quay where boats carry software, a game and a website to a market across
// the water, a water mill that turns out drafts a person checks, a footbridge with a lantern at each end, a boathouse exam
// room with a three-hour clock, a measuring post in a lock, a harbour at dusk with choppy water, and a ferry at sunrise.
// Scripts are drawn as abstract marks (waves, dots, blocks), never real writing in any language; no language or culture is
// singled out, and no company or game is shown.
// Scene changes: water rising over the frame, a page turn, the mill wheel sweeping round like a clock hand, boathouse doors
// swinging open, a roll-up blind, snipped strips, and a card fold. The title is shown in silence before the first line.
import { clamp, lerp, seg, eio, eo, h1, keys, states, onTwos } from './kit/util.js';
import { camAt, handheld, layer, makeCanvas, pageTurn } from './kit/camera.js';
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

// ───────── timing (the gap before m1 holds the silent title)
const GAP = { m1: 1.3, m2: .3, m3: .3, m4: .3, m5: .3, m6: .3, m7: .3, m8: .3 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const DUR = +(VEND('m8') + 2.5).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'attic', b: 'quay', kind: 'wave', t0: VO.m2 - .5, d: .75 },
  { a: 'quay', b: 'mill', kind: 'page', t0: VO.m3 - .5, d: .75 },
  { a: 'mill', b: 'bridge', kind: 'clock', t0: VO.m4 - .5, d: .8 },
  { a: 'bridge', b: 'exam', kind: 'barn', t0: VO.m5 - .5, d: .75 },
  { a: 'exam', b: 'lock', kind: 'roll', t0: VO.m6 - .45, d: .65 },
  { a: 'lock', b: 'harbour', kind: 'strips', t0: VO.m7 - .45, d: .7 },
  { a: 'harbour', b: 'ferry', kind: 'fold', t0: VO.m8 - .5, d: .75 },
];
const SCENE_AT = t => { let s = 'attic'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;

// palette: a river town. navy, canal teal, foam, sail coral, lamp ochre, brick, stone, dusk violet, cream
const C = { cream: '#F5ECDA', navy: '#22385C', navyD: '#172743', water: '#3E8EA0', waterD: '#2C6B7C', foam: '#D8EEF0', coral: '#E8735A', coralD: '#BC5340', ochre: '#F0B544', ochreD: '#C98E25',
  brick: '#B5523B', brickD: '#8E3D2B', stone: '#D9CBB2', stoneD: '#B5A488', dusk: '#6B5B8E', duskD: '#4E4170', sage: '#8DB38A', ink: '#2B2238', white: '#FFFBF1', wood: '#9A6A44', woodD: '#744C2E', sky: '#CFE3EA' };
const ACC = { R: '#C8402B', T: '#1E7A72', P: '#7E4E8C' };
const CAP = {
  m1: [[3, 2, 3, 4], { 0: ACC.P, 4: ACC.T, 11: ACC.R }],
  m2: [[2, 2, 3, 3, 3], { 0: ACC.P, 3: ACC.T, 4: ACC.T, 6: ACC.T, 9: ACC.R, 12: ACC.P }],
  m3: [[2, 3, 3, 3, 4], { 1: ACC.P, 4: ACC.T, 11: ACC.R, 14: ACC.R }],
  m4: [[3, 2, 4, 4], { 1: ACC.P, 2: ACC.P, 7: ACC.R, 11: ACC.T }],
  m5: [[3, 4, 4, 3, 3], { 2: ACC.T, 5: ACC.P, 9: ACC.R, 10: ACC.R, 16: ACC.T }],
  m6: [[4, 4], { 5: ACC.R, 6: ACC.R }],
  m7: [[2, 4, 3, 3, 3, 3], { 1: ACC.R, 5: ACC.R, 8: ACC.T, 17: ACC.P }],
  m8: [[2, 3, 4, 4, 5], { 1: ACC.T, 4: ACC.P, 8: ACC.R, 12: ACC.P, 15: ACC.T }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F'];
const HAIR = ['#2A1A14', '#5A3A22', '#1C1310', '#3B3040', '#7A4A2A', '#8E8199', '#2A1A14'];
function extra(x, y, s, i, top, t = 0, look = 0) {
  const bob = Math.sin(Math.floor(t * 12) / 12 * 2.4 + i) * 3;
  g().save(); g().translate(x, y + bob); g().scale(s, s);
  blob(0, -150, 94, 150, top, 90 + i, 1); cut(-30, -318, 60, 40, 14, SKIN[i % 7], 92 + i, .4, 0, 0);
  blob(0, -380, 62, 70, SKIN[i % 7], 93 + i, 1); blob(look * 6, -426, 66, 34, HAIR[i % 7], 94 + i, .5, 0);
  g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 10, -382, 6.5, 0, 6.3); g().arc(20 + look * 10, -382, 6.5, 0, 6.3); g().fill();
  g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 8, -358, 12, .3, Math.PI - .3); g().stroke();
  g().restore();
}
// ───────── river-town pieces (original shapes); scripts are abstract marks: 'wave', 'dot', 'block'
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)') {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * 30, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
function page(x, y, s, kind, rot = 0, k = 0, col = C.white) { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); cut(-60, -76, 120, 152, 6, col, k, .7); marks(kind, -42, -46, 84, 4); g().restore(); }
function water(y0, t, col = C.water, colD = C.waterD, amp = 1) {
  band(-4000, y0, 8000, 3000, col, .35);
  for (let r = 0; r < 6; r++) { const yy = y0 + 30 + r * 56, ph = onTwos(t) * (1.4 + r * .2) + r; g().strokeStyle = r % 2 ? 'rgba(216,238,240,.55)' : colD; g().lineWidth = 6; g().lineCap = 'round';
    for (let i = -14; i < 14; i++) { const x = i * 300 + ((ph * 60) % 300) * (r % 2 ? 1 : -1); g().beginPath(); g().moveTo(x, yy); g().quadraticCurveTo(x + 40, yy - 12 * amp, x + 80, yy); g().stroke(); } }
}
function boat(x, y, s, hull, k, t, sail = null) { g().save(); g().translate(x, y + Math.sin(t * 2.2 + k) * 6); g().rotate(Math.sin(t * 1.7 + k) * .03); g().scale(s, s);
  const p = new Path2D(); p.moveTo(-220, -60); p.lineTo(220, -60); p.lineTo(170, 20); p.lineTo(-170, 20); p.closePath(); P.cutPath(p, hull, 1, .3); cut(-200, -70, 400, 16, 6, C.white, k + 1, .3, 0, 0);
  if (sail) { cut(-6, -380, 12, 320, 4, C.woodD, k + 2, .5, 0, 0); const q = new Path2D(); q.moveTo(10, -370); q.lineTo(10, -90); q.lineTo(170, -90); q.closePath(); P.cutPath(q, sail, .7, .2); }
  g().restore(); }
function lantern(x, y, s, col, on) { g().save(); g().translate(x, y); g().scale(s, s); if (on > 0) { const gr = g().createRadialGradient(0, 0, 10, 0, 0, 150); gr.addColorStop(0, col.replace(')', `,${.55 * on})`).replace('rgb', 'rgba')); gr.addColorStop(1, 'rgba(255,220,140,0)'); g().fillStyle = gr; g().beginPath(); g().arc(0, 0, 150, 0, 6.3); g().fill(); }
  cut(-30, -60, 60, 16, 6, C.ink, 0, .4, 0, 0); cut(-34, -46, 68, 92, 14, on > .5 ? C.ochre : '#C9BFA8', 0, .6, 0, 0); cut(-30, 46, 60, 14, 6, C.ink, 0, .3, 0, 0); g().restore(); }
function postOn(x, y, h, col = C.woodD) { cut(x - 20, y - h, 40, h + 200, 10, col, 0, .8); }
function rail(x0, x1, y, col = C.woodD) { cut(x0, y - 120, x1 - x0, 16, 6, col, 0, .6); for (let x = x0; x <= x1; x += 140) cut(x - 8, y - 120, 16, 120, 4, col, 0, .5, 0, 0); }
function check(x, y, s, col = ACC.T) { g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
const rgb = h => `rgb(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)})`;

// ───────── 0. the attic: a translator moves pages from one script to another; envelopes from clients arrive
function atticCam(t) { return handheld(camAt(t, [[0, 0, -90, 1.24], [VO.m1, 0, -80, 1.2], [TR[0].t0 + .3, 30, -70, 1.15]]), t, .6); }
function atticScene(t) {
  const cam = atticCam(t);
  P.ground(cam, '#E9DCC4', .7); layer(g(), cam, W, FY, 1);
  band(-4000, -2600, 8000, 2600, '#EADCC2', .5); band(-4000, 0, 8000, 2000, C.wood, .5);
  // sloping beams of the attic
  for (const sd of [-1, 1]) { g().save(); g().translate(sd * 700, -1500); g().rotate(sd * -.6); cut(-40, 0, 80, 1600, 8, C.woodD, 10 + sd, 1); g().restore(); }
  cut(-4000, -1320, 8000, 60, 6, C.woodD, 12, .8);
  // the round window: canal, bridge, a boat going by
  g().save(); g().beginPath(); g().arc(260, -760, 190, 0, 6.3); g().clip(); band(0, -1000, 600, 500, C.sky, .3); water(-730, t, C.water, C.waterD, .6);
  const br = new Path2D(); br.moveTo(60, -760); br.quadraticCurveTo(260, -910, 460, -760); br.lineTo(460, -730); br.quadraticCurveTo(260, -860, 60, -730); br.closePath(); P.cutPath(br, C.brick, .5, .2);
  boat(lerp(560, 0, seg(t, 0, TR[0].t0)), -660, .35, C.coral, 20, t, C.white); g().restore();
  g().strokeStyle = C.woodD; g().lineWidth = 26; g().beginPath(); g().arc(260, -760, 194, 0, 6.3); g().stroke();
  g().strokeStyle = C.ink; g().lineWidth = 4; g().beginPath(); g().moveTo(-300, -1400); g().lineTo(-300, -900 + Math.sin(t * 1.2) * 6); g().stroke(); const lp = new Path2D(); lp.moveTo(-370, -830); lp.lineTo(-230, -830); lp.lineTo(-270, -910); lp.lineTo(-330, -910); lp.closePath(); P.cutPath(lp, C.ochre, .7, .2);
  for (let i = 0; i < 2; i++) { cut(-640, -660 + i * 200, 300, 20, 4, C.woodD, 15 + i, .7); for (let k = 0; k < 5; k++) cut(-620 + k * 52, -660 + i * 200 - 90 - h1(k + i) * 30, 40, 90 + h1(k + i) * 30, 3, [C.navy, C.coral, C.ochre, C.sage, C.dusk][(k + i) % 5], 17 + k, .4, 0, 0); }
  // the stacks: waves on the left, blocks on the right
  for (let i = 0; i < 6; i++) page(-400, -170 - i * 8, .9, 'wave', (h1(i) - .5) * .1, 30 + i);
  const moved = Math.floor(clamp((t - wt('m1', 3)) / (wt('m1', 10) - wt('m1', 3))) * 4 + .001);
  for (let i = 0; i < moved; i++) page(300, -170 - i * 8, .9, 'block', (h1(i + 9) - .5) * .1, 40 + i);
  // one page in flight: its marks turn from waves to blocks half way
  const fl = (t - wt('m1', 3)) / ((wt('m1', 10) - wt('m1', 3)) / 4), fi = Math.floor(fl), ff = fl - fi;
  if (fl > 0 && fi < 4) { const u = eio(ff); page(lerp(-400, 300, u), -230 - Math.sin(u * Math.PI) * 220, .9, u < .5 ? 'wave' : 'block', Math.sin(u * 6.28) * .2, 50 + fi); }
  person('mentor', { x: -60, y: 20, s: 1.0, sit: 1, turn: .1, noShadow: true, gaze: fl > 0 && fi < 4 ? [lerp(-.8, .8, eio(ff)), -.4] : [.3, .4], expr: states(t, [[0, 'curious'], [wt('m1', 4), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m1', 2), 'present'], [wt('m1', 10), 'type']]), armR: states(t, [[0, 'rest'], [wt('m1', 4), 'open'], [wt('m1', 10), 'type']]) }, t);
  cut(-640, -130, 1280, 34, 10, C.wood, 60, 1.1); cut(-620, -100, 1240, 100, 6, C.woodD, 61, .6);
  // freelance: envelopes from three clients slide in on "freelance"
  for (let i = 0; i < 3; i++) { const s = SPR.card(t, wt('m1', 11) - .25 + i * .14); if (s <= 0) continue; g().save(); g().translate(lerp([-900, 900, 0][i], [-200, 120, -40][i], Math.min(1, s)), lerp([-300, -300, -1200][i], -160 - i * 6, Math.min(1, s))); g().rotate((i - 1) * .15);
    cut(-70, -44, 140, 88, 6, [C.ochre, C.sky, C.coral][i], 70 + i, .6); g().strokeStyle = 'rgba(43,34,56,.4)'; g().lineWidth = 4; g().beginPath(); g().moveTo(-70, -44); g().lineTo(0, 6); g().lineTo(70, -44); g().stroke(); g().restore(); }
  P.mug(470, -130, .7, C.navy, 80);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-900, 260, 2, 1800, 1.1, C.coral, C.coralD, 90); P.books(-260, 120, .9, 95, [C.navy, C.ochre, C.sage]); P.plant(300, 120, 1.0, 96, C.brick, '#4E9A6B', '#357A52');
  return cam;
}

// ───────── 1. the quay: boats carry software, a game and a website across; their tags are changed to suit the far market
const CRATES = ['gear', 'pad', 'web'];
function quayCam(t) { return handheld(camAt(t, [[TR[0].t0, -220, -110, 1.04], [wt('m2', 7), 0, -110, 1.02], [TR[1].t0 + .3, 140, -120, 1.06]]), t, .8); }
function crateIcon(kind, s) { g().save(); g().scale(s, s); g().fillStyle = C.navy; g().strokeStyle = C.navy; g().lineWidth = 8;
  if (kind === 'gear') { for (let i = 0; i < 8; i++) { g().save(); g().rotate(i * Math.PI / 4); g().fillRect(-7, -34, 14, 14); g().restore(); } g().beginPath(); g().arc(0, 0, 24, 0, 6.3); g().fill(); g().fillStyle = C.stone; g().beginPath(); g().arc(0, 0, 9, 0, 6.3); g().fill(); }
  else if (kind === 'pad') { g().beginPath(); g().roundRect(-40, -18, 80, 36, 18); g().fill(); g().fillStyle = C.stone; g().fillRect(-26, -4, 18, 6); g().fillRect(-20, -10, 6, 18); g().beginPath(); g().arc(18, -4, 5, 0, 6.3); g().arc(28, 6, 5, 0, 6.3); g().fill(); }
  else { g().strokeRect(-36, -26, 72, 52); g().fillRect(-36, -26, 72, 12); g().fillStyle = C.stone; for (let i = 0; i < 2; i++) g().fillRect(-26, -2 + i * 14, 40 - i * 12, 6); }
  g().restore(); }
function quayScene(t) {
  const cam = quayCam(t);
  P.ground(cam, C.sky, .65); band(-4000, -3000, 8000, 3000, C.sky, .3); blob(-300, -1500, 110, 110, C.ochre, 100, .3, .2);
  // far bank: a market of stalls whose signs are pennants
  for (let i = -6; i < 7; i++) { const x = i * 260; cut(x - 110, -1020, 220, 340, 8, [C.stone, '#E6D7BD', '#CDBB9E'][(i + 9) % 3], 110 + i, .6); const aw = [C.coral, C.ochre, C.sage, C.dusk][(i + 8) % 4];
    for (let k = 0; k < 4; k++) cut(x - 110 + k * 55, -1060, 55, 70, 0, k % 2 ? C.white : aw, 0, .3, 0, 0); const pn = new Path2D(); pn.moveTo(x - 40, -1180); pn.lineTo(x + 40, -1180); pn.lineTo(x, -1110); pn.closePath(); P.cutPath(pn, aw, .4, 0); cut(x - 3, -1220, 6, 50, 2, C.ink, 0, 0, 0, 0); }
  band(-4000, -690, 8000, 60, C.stoneD, .4);
  layer(g(), cam, W, FY, 1); water(-630, t);
  // boats with crates; as each passes the specialist, its square tag becomes a pennant in the market's colour
  CRATES.forEach((kind, i) => { const t0 = VO.m2 - .4 + i * .45, bx = lerp(-1100, 1300, clamp((t - t0) / 6.2)); if (t < t0) return;
    boat(bx, -420, .7, [C.navy, C.brick, C.duskD][i], 120 + i * 5, t);
    g().save(); g().translate(bx, -510 + Math.sin(t * 2.2 + 120 + i * 5) * 6); g().scale(.85, .85); cut(-90, -90, 180, 120, 8, C.wood, 130 + i, .8); crateIcon(kind, 1.2);
    const swapped = bx > 60, sw = SPR.card(t, t0 + (60 + 1100) / 2400 * 6.2);
    if (!swapped) cut(60, -140, 70, 60, 6, C.white, 135 + i, .5); else { g().save(); g().translate(95, -110); g().scale(sw, sw); const pn = new Path2D(); pn.moveTo(-40, -36); pn.lineTo(40, -36); pn.lineTo(0, 34); pn.closePath(); P.cutPath(pn, [C.coral, C.ochre, C.sage][i], .5, 0); g().restore(); }
    g().restore(); });
  // the near quay
  cut(-4000, -120, 8000, 40, 6, C.stoneD, 140, 1.1); band(-4000, -90, 8000, 2400, C.stone, .5); for (let i = -16; i < 16; i++) cut(i * 180, -86, 170, 70, 4, '#CFC0A5', 0, .2, 0, 0);
  person('colleague', { x: 60, y: 0, s: .98, turn: -.2, gaze: [-.6, -.4], expr: states(t, [[0, 'neutral'], [wt('m2', 8), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m2', 2), 'point'], [wt('m2', 7), 'raise']]), armR: states(t, [[0, 'rest'], [wt('m2', 9), 'present']]), noShadow: true }, t);
  person('student', { x: 420, y: 10, s: .96, turn: -.4, gaze: [-.8, -.3], expr: states(t, [[0, 'curious'], [wt('m2', 11), 'pleased']]), armL: 'rest', armR: 'hold', prop: { type: 'paper', hand: 'R' }, noShadow: true }, t);
  // the project manager's ticks, one per crate
  for (let i = 0; i < 3; i++) { const s = SPR.card(t, VO.m2 - .4 + i * .45 + 3.4); if (s > 0) check(330 + i * 60, -560, .8 * s); }
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 3; i++) { const x = -760 + i * 760; cut(x - 22, -20, 44, 220, 14, C.navyD, 150 + i, 1); blob(x, -20, 40, 22, C.navy, 153 + i, .4, 0); }
  cut(-1400, 150, 2800, 900, 6, C.stoneD, 156, .6); P.plant(-380, 150, .95, 157, C.coral, '#4E9A6B', '#357A52'); P.plant(380, 150, .95, 158, C.ochre, '#4E9A6B', '#357A52');
  return cam;
}

// ───────── 2. the water mill: the wheel turns out drafts, a person checks each one and fixes what the machine got wrong
const HUB = { x: -330, y: -760 };
function millCam(t) { return handheld(camAt(t, [[TR[1].t0, -60, -110, 1.06], [wt('m3', 8), 0, -100, 1.02], [TR[2].t0 + .3, -40, -120, 1.06]]), t, .7); }
function millScene(t) {
  const cam = millCam(t);
  P.ground(cam, C.sky, .65); band(-4000, -3000, 8000, 3000, '#D6E8EC', .3); blob(400, -1600, 100, 100, C.ochre, 200, .3, .2);
  layer(g(), cam, W, FY, 1);
  // the mill house
  cut(-180, -1240, 760, 1240, 8, C.stone, 210, 1.1); const rf = new Path2D(); rf.moveTo(-230, -1230); rf.lineTo(200, -1480); rf.lineTo(630, -1230); rf.closePath(); P.cutPath(rf, C.brick, 1, .3);
  for (let i = 0; i < 2; i++) cut(-80 + i * 420, -1150, 140, 160, 70, C.sky, 211 + i, .3);
  water(-240, t);
  // the wheel turns
  g().save(); g().translate(HUB.x, HUB.y); g().rotate(t * .9); g().strokeStyle = C.woodD; g().lineWidth = 26; g().beginPath(); g().arc(0, 0, 300, 0, 6.3); g().stroke();
  for (let i = 0; i < 12; i++) { g().save(); g().rotate(i * Math.PI / 6); cut(-8, -300, 16, 300, 4, C.wood, 0, .3, 0, 0); cut(-40, -330, 80, 60, 6, C.woodD, 220 + i, .5, 0, 0); g().restore(); } g().restore();
  blob(HUB.x, HUB.y, 50, 50, C.ink, 230, .6, 0);
  // a chute; drafts slide out onto the table, one comes out with a jagged red mark
  cut(-120, -720, 260, 40, 8, C.woodD, 240, .8);
  const n = 5;
  for (let i = 0; i < n; i++) { const t0 = VO.m3 + i * 1.05, u = clamp((t - t0) / .6); if (u <= 0) continue; const bad = i === 3, x = lerp(-60, 180 + (i % 2) * 30, eo(u)), y = lerp(-740, -240 - i * 8, eo(u));
    g().save(); g().translate(x, y); g().rotate(eo(u) * (h1(i) - .5) * .3); cut(-60, -40, 120, 80, 6, C.white, 250 + i, .6); marks('block', -44, -18, 88, 2);
    if (bad) { const fx = eo(seg(t, wt('m3', 13), wt('m3', 14) + .4)); g().strokeStyle = ACC.R; g().lineWidth = 6; g().beginPath(); g().moveTo(-44, 16); for (let k = 1; k <= 8; k++) g().lineTo(-44 + k * 11, 16 + (k % 2 ? -10 : 8) * (1 - fx)); g().stroke(); if (fx > .9) check(30, -10, .6); }
    g().restore(); }
  cut(40, -230, 460, 36, 10, C.wood, 260, 1.1); cut(60, -198, 420, 198, 6, C.woodD, 261, .6);
  person('mentor', { x: 300, y: 0, s: 1.0, turn: -.35, gaze: [-.6, .3], expr: states(t, [[0, 'curious'], [wt('m3', 11), 'unsure'], [wt('m3', 14) + .3, 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m3', 4), 'type'], [wt('m3', 9), 'point'], [wt('m3', 12), 'type']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1400, 120, 2800, 40, 8, C.stoneD, 270, 1.1); cut(-1400, 150, 2800, 900, 6, '#A89778', 271, .6); rail(-700, 700, 120, C.woodD);
  return cam;
}

// ───────── 3. the footbridge: a degree, then a lantern lights at each end on "two languages"
function bridgeCam(t) { return handheld(camAt(t, [[TR[2].t0, 0, -60, 1.1], [wt('m4', 4), 0, -90, 1.05], [TR[3].t0 + .3, 0, -140, 1.02]]), t, .6); }
function bridgeScene(t) {
  const cam = bridgeCam(t);
  P.ground(cam, '#F2C9A6', .65); band(-4000, -3000, 8000, 3000, '#F2C9A6', .3); blob(0, -1300, 140, 140, C.ochre, 300, .3, .2);
  for (let i = -6; i < 7; i++) cut(i * 260 - 90, -880 - h1(i) * 200, 180, 600, 6, i % 2 ? '#C9A2A0' : '#B793A6', 301 + i, .4);
  layer(g(), cam, W, FY, 1); water(-300, t, '#5A93A6', '#3F7387');
  // the arch of the bridge
  const ar = new Path2D(); ar.moveTo(-700, -260); ar.quadraticCurveTo(0, -620, 700, -260); ar.lineTo(700, -200); ar.quadraticCurveTo(0, -540, -700, -200); ar.closePath(); P.cutPath(ar, C.brick, 1.1, .3);
  for (let i = -6; i <= 6; i++) { const x = i * 100, y = -260 - (1 - (x / 700) ** 2) * 180; cut(x - 6, y - 110, 12, 110, 3, C.brickD, 0, .3, 0, 0); }
  g().strokeStyle = C.brickD; g().lineWidth = 12; g().beginPath(); g().moveTo(-700, -370); g().quadraticCurveTo(0, -730, 700, -370); g().stroke();
  const on1 = SPR.text(t, wt('m4', 11) - .1), on2 = SPR.text(t, wt('m4', 12) - .1);
  postOn(-400, -380, 200, C.brickD); lantern(-400, -660, 1, rgb(C.coral), on1); postOn(400, -380, 200, C.brickD); lantern(400, -660, 1, rgb(C.ochre), on2);
  const top = -260 - 180;
  person('student', { x: 0, y: top + 70, s: .98, turn: 0, gaze: t < wt('m4', 11) ? [0, -.3] : [lerp(-.8, .8, seg(t, wt('m4', 11), wt('m4', 12) + .2)), -.4], expr: states(t, [[0, 'curious'], [wt('m4', 2), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m4', 9), 'open'], [wt('m4', 11), 'point']]), armR: states(t, [[0, 'rest'], [wt('m4', 1), 'raise'], [wt('m4', 5), 'hold'], [wt('m4', 9), 'open'], [wt('m4', 12), 'point']]),
    prop: t > wt('m4', 1) - .1 && t < wt('m4', 9) ? { type: 'diploma', hand: 'R' } : null, noShadow: true }, t);
  boat(lerp(-900, 900, seg(t, TR[2].t0, TR[3].t0 + 1)), -150, .7, C.navy, 310, t, C.white);
  layer(g(), cam, W, FY, 1.3);
  cut(-1400, 120, 2800, 40, 8, C.stoneD, 320, 1.1); cut(-1400, 150, 2800, 900, 6, '#A89778', 321, .6); P.plant(-640, 150, 1.0, 322, C.navy, '#4E9A6B', '#357A52'); P.plant(640, 150, 1.0, 323, C.coral, '#4E9A6B', '#357A52');
  return cam;
}

// ───────── 4. the boathouse exam room: a three-hour clock, a candidate, a card showing one pair and one direction
function examCam(t) { return handheld(camAt(t, [[TR[3].t0, 0, -120, 1.12], [wt('m5', 8), 20, -100, 1.06], [wt('m5', 12), -20, -100, 1.04], [TR[4].t0 + .3, -40, -110, 1.08]]), t, .7); }
function examScene(t) {
  const cam = examCam(t);
  P.ground(cam, '#DCE6E4', .7); layer(g(), cam, W, FY, 1);
  band(-4000, -2600, 8000, 2600, '#DCE6E4', .45); for (let i = -12; i < 12; i++) cut(i * 140, -2600, 8, 2600, 0, 'rgba(60,80,90,.12)', 0, 0, 0, 0); band(-4000, 0, 8000, 2000, C.wood, .5);
  cut(-4000, -1350, 8000, 50, 6, C.navy, 400, .8);
  // the clock: three of twelve hours fill in on "three hours"
  const CX = -260, CY = -1000; blob(CX, CY, 170, 170, C.white, 410, 1); g().strokeStyle = C.ink; g().lineWidth = 8; g().beginPath(); g().arc(CX, CY, 170, 0, 6.3); g().stroke();
  const fh = eio(seg(t, wt('m5', 9) - .1, wt('m5', 10) + .4)); if (fh > 0) { g().fillStyle = 'rgba(232,115,90,.55)'; g().beginPath(); g().moveTo(CX, CY); g().arc(CX, CY, 150, -Math.PI / 2, -Math.PI / 2 + fh * Math.PI / 2); g().closePath(); g().fill(); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g().fillStyle = C.ink; g().fillRect(CX + Math.sin(a) * 140 - 4, CY - Math.cos(a) * 140 - 4, 8, 8); }
  const ha = -Math.PI / 2 + fh * Math.PI / 2 + Math.sin(t * .5) * .02; g().strokeStyle = C.ink; g().lineWidth = 12; g().lineCap = 'round'; g().beginPath(); g().moveTo(CX, CY); g().lineTo(CX + Math.cos(ha) * 100, CY + Math.sin(ha) * 100); g().stroke(); g().beginPath(); g().moveTo(CX, CY); g().lineTo(CX + Math.cos(t * 2) * 130, CY + Math.sin(t * 2) * 130); g().lineWidth = 5; g().stroke();
  // the pair-and-direction card on the wall: a wave page, an arrow one way, a block page
  const pc = SPR.card(t, wt('m5', 12) - .2);
  if (pc > 0) { g().save(); g().translate(250, -1000); g().scale(pc, pc); cut(-230, -130, 460, 260, 12, C.white, 420, 1); page(-130, 0, .9, 'wave', -.05, 421, '#FFF1DC'); page(130, 0, .9, 'block', .05, 422, '#E6F2F0');
    const ar = eo(seg(t, wt('m5', 16) - .3, wt('m5', 16) + .3)); if (ar > 0) { g().strokeStyle = ACC.T; g().lineWidth = 12; g().lineCap = 'round'; g().beginPath(); g().moveTo(-50, 0); g().lineTo(-50 + 100 * ar, 0); g().stroke(); g().beginPath(); g().moveTo(-50 + 100 * ar - 20, -20); g().lineTo(-50 + 100 * ar, 0); g().lineTo(-50 + 100 * ar - 20, 20); g().stroke(); }
    g().restore(); }
  // the candidate at a desk, the proctor at the side
  person('colleague', { x: -120, y: 30, s: 1.0, sit: 1, turn: .15, noShadow: true, gaze: t < wt('m5', 9) ? [.2, .6] : [-.6, -.7], expr: states(t, [[0, 'neutral'], [wt('m5', 10), 'curious']]), armL: 'type', armR: states(t, [[0, 'type'], [wt('m5', 9), 'think'], [wt('m5', 11), 'type']]) }, t);
  cut(-380, -120, 520, 34, 10, C.wood, 430, 1.1); cut(-360, -90, 480, 90, 6, C.woodD, 431, .6); P.sheet(-140, -150, 200, 54, .03, 1, 432, 3, clamp((t - VO.m5) / 7));
  person('mentor', { x: 380, y: 0, s: .96, turn: -.3, gaze: [-.8, -.2], expr: 'neutral', armL: 'hold', armR: states(t, [[0, 'rest'], [wt('m5', 9), 'raise'], [wt('m5', 11) + .2, 'rest']]), prop: { type: 'book', hand: 'L', color: C.navy }, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-760, 250, 4, 500, 1.1, C.navy, C.navyD, 440);
  return cam;
}

// ───────── 5. the lock: a measuring post with five equal bands; the water stays inside the lowest one
function lockCam(t) { return handheld(camAt(t, [[TR[4].t0, 0, -110, 1.0], [VEND('m6'), 0, -130, 1.05], [TR[5].t0 + .3, 0, -140, 1.07]]), t, .7); }
function lockScene(t) {
  const cam = lockCam(t);
  P.ground(cam, C.sky, .65); band(-4000, -3000, 8000, 3000, C.sky, .3);
  layer(g(), cam, W, FY, 1);
  cut(-4000, -1100, 3600, 1100, 6, C.stoneD, 500, 1); cut(400, -1100, 3600, 1100, 6, C.stoneD, 501, 1); for (let r = 0; r < 8; r++) for (let i = -8; i < 8; i++) cut(i * 170 + (r % 2) * 85, -1100 + r * 130, 160, 120, 4, r % 2 ? '#C7B797' : '#BFAF8F', 0, .15, 0, 0);
  // gates and water in the lock
  const lv = eo(seg(t, VO.m6, wt('m6', 7) + .3)), wl = lerp(-120, -330, lv);
  g().save(); g().beginPath(); g().rect(-400, -1100, 800, 1200); g().clip(); band(-400, -1100, 800, 1200, '#DCE6E4', .3); water(wl, t, C.water, C.waterD, .7); g().restore();
  // the post: five bands of equal height; the lowest is marked with a ribbon
  const PB = 160, p0 = -200;
  cut(-60, p0 - PB * 5, 120, PB * 5 + 200, 8, C.white, 510, 1.1);
  for (let i = 0; i < 5; i++) { cut(-60, p0 - (i + 1) * PB, 120, 6, 2, C.ink, 0, 0, 0, 0); g().fillStyle = 'rgba(43,34,56,.35)'; for (let k = 1; k < 4; k++) g().fillRect(-60, p0 - i * PB - k * PB / 4, 36, 4); }
  const rb = SPR.card(t, wt('m6', 3) - .15); if (rb > 0) { g().save(); g().translate(80, p0 - PB); g().scale(rb, rb); const p = new Path2D(); p.moveTo(0, -20); p.lineTo(120, -20); p.lineTo(100, 0); p.lineTo(120, 20); p.lineTo(0, 20); p.closePath(); P.cutPath(p, C.coral, .6, 0); g().restore(); }
  g().save(); g().beginPath(); g().rect(-400, -1100, 800, 1200); g().clip(); g().globalAlpha = .55; band(-400, wl, 800, 1400, C.water, 0); g().restore();
  cut(-4000, -60, 8000, 30, 6, C.stoneD, 515, 1.1); band(-4000, -34, 8000, 2400, C.stone, .45); for (let i = -16; i < 16; i++) cut(i * 180, -30, 170, 60, 4, '#CFC0A5', 0, .2, 0, 0);
  person('student', { x: -330, y: 0, s: .92, turn: .4, gaze: [.8, -.5], expr: states(t, [[0, 'curious'], [wt('m6', 6), 'unsure']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('m6', 3), 'point']]), noShadow: true }, t);
  person('colleague', { x: 340, y: 0, s: .9, turn: -.4, gaze: [-.8, -.4], expr: 'neutral', armL: states(t, [[0, 'rest'], [wt('m6', 6), 'think']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1400, 120, 2800, 40, 8, C.stoneD, 520, 1.1); cut(-1400, 150, 2800, 900, 6, '#A89778', 521, .6); rail(-900, 900, 130, C.navyD);
  return cam;
}

// ───────── 6. the catch: a harbour at dusk, stacks of coins rising and falling unevenly, and a bridge with one plank missing
function harbourCam(t) { return handheld(camAt(t, [[TR[5].t0, -40, -110, 1.06], [wt('m7', 6), 0, -100, 1.02], [TR[6].t0 + .3, 30, -120, 1.08]]), t, 1.1); }
function harbourScene(t) {
  const cam = harbourCam(t);
  P.ground(cam, '#B7A3C9', .65); band(-4000, -3000, 8000, 3000, '#B7A3C9', .3); blob(-200, -1150, 120, 120, '#F2A47A', 600, .2, .2);
  for (let i = -6; i < 7; i++) cut(i * 240 - 80, -820 - h1(i + 3) * 220, 160, 600, 6, C.duskD, 601 + i, .4);
  layer(g(), cam, W, FY, 1); water(-560, t, '#4F6E96', '#3A5378', 1.6);
  // posts with coin stacks that go up and down unevenly
  for (let i = 0; i < 5; i++) { const x = -480 + i * 240; postOn(x, -620, 120, C.woodD); const hgt = 2 + Math.round(3 * (.5 + .5 * Math.sin(t * (1.3 + i * .37) + i * 2.1)) * (h1(i) + .4)); const s = SPR.card(t, wt('m7', 2) - .2 + i * .08);
    for (let k = 0; k < hgt && s > 0; k++) cut(x - 46, -760 - k * 24, 92, 22, 10, k % 2 ? C.ochre : C.ochreD, 0, .4, 0, 0); }
  // the bridge to the other bank, with a gap where one plank should be
  cut(-700, -330, 520, 40, 6, C.wood, 620, 1); cut(-80, -330, 780, 40, 6, C.wood, 621, 1); for (const x of [-660, -240, 0, 400, 660]) cut(x - 12, -300, 24, 260, 4, C.woodD, 0, .6, 0, 0);
  const gp = SPR.card(t, wt('m7', 13) - .1); if (gp > 0) { g().save(); g().globalAlpha = gp; g().strokeStyle = ACC.R; g().lineWidth = 6; g().setLineDash([16, 10]); g().strokeRect(-180, -330, 100, 40); g().setLineDash([]); g().restore(); }
  // a student with a lantern in each hand on the near end
  const a = person('student', { x: -330, y: -290, s: .82, turn: .3, gaze: t < wt('m7', 12) ? [-.2, -.6] : [.8, .3], expr: states(t, [[0, 'curious'], [wt('m7', 13), 'unsure']]), armL: states(t, [[0, 'rest'], [wt('m7', 9), 'open']]), armR: states(t, [[0, 'rest'], [wt('m7', 10), 'open']]), noShadow: true }, t);
  if (t > wt('m7', 9) - .1) lantern(a.handL[0], a.handL[1] + 50, .6, rgb(C.coral), SPR.text(t, wt('m7', 9))); if (t > wt('m7', 10) - .1) lantern(a.handR[0], a.handR[1] + 50, .6, rgb(C.ochre), SPR.text(t, wt('m7', 10)));
  person('mentor', { x: 330, y: -290, s: .82, turn: -.3, gaze: [-.8, .2], expr: 'neutral', armL: states(t, [[0, 'rest'], [wt('m7', 14), 'point']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1400, 120, 2800, 40, 8, C.stoneD, 640, 1.1); cut(-1400, 150, 2800, 900, 6, '#8F8090', 641, .6); for (let i = 0; i < 3; i++) { const x = -700 + i * 700; cut(x - 26, -40, 52, 200, 14, C.navyD, 642 + i, 1); }
  return cam;
}

// ───────── 7. first steps on a ferry at sunrise: two honest gauges, then a working translator marks up a sample
function ferryCam(t) { return handheld(camAt(t, [[TR[6].t0, -40, -110, 1.08], [wt('m8', 9), 0, -100, 1.04], [DUR, 30, -130, .97]]), t, .6); }
function ferryScene(t) {
  const cam = ferryCam(t);
  P.ground(cam, '#F6D3B4', .65); band(-4000, -3000, 8000, 3000, '#F6D3B4', .3); blob(300, -1100, 160, 160, '#F7B86A', 700, .2, .2);
  // the far bank slides by as the ferry crosses
  const sh = -t * 40; for (let i = -10; i < 14; i++) cut(sh + i * 250 - 90, -760 - h1(i + 7) * 200, 180, 500, 6, i % 2 ? '#D9A8A0' : '#C9A0B0', 701 + (i + 10), .4);
  layer(g(), cam, W, FY, 1); water(-420, t, '#5C98AC', '#417C90');
  // the deck
  cut(-4000, -200, 8000, 40, 6, C.white, 710, 1.1); band(-4000, -170, 8000, 2400, '#E8DCC6', .4); rail(-900, 900, -160, C.navy);
  // two gauges: honest levels, not equal
  const gauge = (x, col, lvl, t0) => { cut(x - 40, -1080, 80, 420, 40, C.white, 0, 1); const f = eo(seg(t, t0, t0 + .8)) * lvl; cut(x - 26, -680 - 360 * f, 52, 360 * f + 6, 26, col, 0, .3, 0, 0); for (let k = 1; k < 5; k++) cut(x + 20, -680 - k * 72, 18, 4, 2, C.ink, 0, 0, 0, 0); };
  gauge(-380, C.coral, .82, wt('m8', 5) - .1); gauge(-240, C.ochre, .58, wt('m8', 7) - .1);
  // the sample, then red marks from the translator
  const sp = SPR.card(t, wt('m8', 15) - .4);
  if (sp > 0) { g().save(); g().translate(150, -880); g().rotate(-.04); g().scale(sp, sp); cut(-130, -160, 260, 320, 8, C.white, 720, 1); marks('dot', -100, -110, 200, 7);
    const mk = clamp((t - wt('m8', 16)) / 1.0); if (mk > 0) { g().strokeStyle = ACC.R; g().lineWidth = 6; g().lineCap = 'round'; g().beginPath(); g().ellipse(-20, -50, 70, 22, 0, 0, 6.3 * clamp(mk * 2)); g().stroke(); if (mk > .5) { g().beginPath(); g().moveTo(-100, 70); g().lineTo(-100 + 150 * clamp(mk * 2 - 1), 70); g().stroke(); } }
    g().restore(); }
  person('student', { x: -110, y: 0, s: .98, turn: .3, gaze: t < wt('m8', 9) ? [-.8, -.6] : [.8, -.4], expr: states(t, [[0, 'curious'], [wt('m8', 8), 'neutral'], [VEND('m8'), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m8', 3), 'point'], [wt('m8', 9), 'rest']]), armR: states(t, [[0, 'rest'], [wt('m8', 10), 'present'], [wt('m8', 13), 'rest'], [VEND('m8') + .3, 'wave']]), noShadow: true }, t);
  person('mentor', { x: 380, y: 0, s: .95, turn: -.35, gaze: [-.6, -.6], expr: states(t, [[0, 'neutral'], [wt('m8', 13), 'curious'], [VEND('m8'), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m8', 15), 'raise']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1400, 110, 2800, 50, 10, C.navy, 730, 1.2); cut(-1400, 150, 2800, 900, 6, C.navyD, 731, .6); for (let i = 0; i < 3; i++) blob(-640 + i * 640, 200, 70, 70, i % 2 ? C.coral : C.white, 732 + i, 1); for (let i = 0; i < 3; i++) blob(-640 + i * 640, 200, 34, 34, C.navy, 0, .2, 0);
  return cam;
}

// ───────── the silent opening title: two strips float up out of the water line
function openTitle(t) {
  const out = eo(seg(t, VO.m1 - .5, VO.m1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['Translation and', 420, C.white, C.navy, -.02, 86], ['localization', 550, C.ink, C.ochre, .02, 86]].forEach(([txt, y, ink, bg, rot, sz], i) => {
    const s = SPR.card(t, .1 + i * .16); if (s <= 0) return;
    M.save(); M.translate(540, y + (1 - s) * 200 + Math.sin(t * 2 + i) * 6); M.rotate(rot + Math.sin(t * 1.6 + i) * .01); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 64;
    cut(-w / 2, -sz * .7, w, sz * 1.32, 6, bg, 800 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { attic: atticScene, quay: quayScene, mill: millScene, bridge: bridgeScene, exam: examScene, lock: lockScene, harbour: harbourScene, ferry: ferryScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'wave') P.wave(M, A, B, u, 2);
    else if (tr.kind === 'page') pageTurn(M, A, B, u);
    else if (tr.kind === 'clock') { const c = millCam(tr.t0); P.clockWipe(M, A, B, u, (HUB.x - c.x) * c.z + W / 2, (HUB.y - c.y) * c.z + FY); }
    else if (tr.kind === 'barn') P.barnDoor(M, A, B, u);
    else if (tr.kind === 'roll') P.roll(M, A, B, u);
    else if (tr.kind === 'strips') P.strips(M, A, B, u, 6, 5);
    else if (tr.kind === 'fold') P.fold(M, A, B, u);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .24); P.grain(M, .2);
  if (!POSTER && t < VO.m1) openTitle(t);
  const te = POSTER ? 1 : eo(seg(t, VEND('m8') + .3, VEND('m8') + .9));
  P.QA.capDrawn = 0;
  if (te < .2 && !POSTER) {
    const c = drawCaptionsClean(M, t, CHUNKS, { y: CAPY, qa: capQA }); P.QA.capDrawn = capQA.drawn;
    if (c) P.QA.cap = { ...P.capRect(M, c, 504, CAPY), text: c.text };
  }
  if (te > 0) title(te);
}
function title(a) {
  M.save(); M.globalAlpha = a; M.setTransform(1, 0, 0, 1, 0, 0);
  const k = POSTER ? 1 : SPR.text(a * .6, 0), y0 = 270;
  M.fillStyle = POSTER ? C.cream : 'rgba(245,236,218,.93)'; M.fillRect(0, y0 - 40, W, 590); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 550, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.navy; M.fillText('PATHWAYS · BUILD', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Translation and', y0 + 140, C.white, C.navy, -.03, 84], ['localization', y0 + 270, C.ink, C.ochre, .02, 84]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 64;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.fillRect(-w / 2, -sz * .72, w, sz * 1.36); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 32px Fraunces'; M.fillStyle = C.ink; M.fillText('In Hawaiʻi: the ATA has no exam in Hawaiian,', 540, y0 + 390); M.fillText('Ilokano, Tagalog, Chuukese or Marshallese', 540, y0 + 434);
  M.fillText('(American Translators Association)', 540, y0 + 486);
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
for (let i = 0; i < 2; i++) EV.push({ t: .1 + i * .16, type: 'bubble', n: 2, pan: 0 });
EV.push({ t: VO.m1 - .5, type: 'title' });
for (let i = 0; i < 4; i++) EV.push({ t: wt('m1', 3) + i * (wt('m1', 10) - wt('m1', 3)) / 4, type: 'paper', pan: -.4 + i * .25 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('m1', 11) - .25 + i * .14, type: 'toss', pan: [-.5, .5, 0][i] });
EV.push({ t: TR[0].t0, type: 'splash' });
for (let i = 0; i < 3; i++) { const t0 = VO.m2 - .4 + i * .45; EV.push({ t: t0 + (1160 / 2400) * 6.2, type: 'stamp', pan: 0 }, { t: t0 + 3.4, type: 'tick', pan: .4 }); }
EV.push({ t: TR[1].t0, type: 'flip' });
EV.push({ t: VO.m3, type: 'stream', d: 5.5, pan: -.4 });
for (let i = 0; i < 5; i++) EV.push({ t: VO.m3 + i * 1.05, type: 'paper', pan: .1 });
EV.push({ t: wt('m3', 13), type: 'pencil', d: .5, pan: .3 });
EV.push({ t: TR[2].t0, type: 'spin', d: .8, pan: 0 });
EV.push({ t: wt('m4', 1) - .1, type: 'lift', pan: 0 }, { t: wt('m4', 11) - .1, type: 'ring', pan: -.5 }, { t: wt('m4', 12) - .1, type: 'ring', pan: .5 });
EV.push({ t: TR[3].t0, type: 'split', pan: 0 });
EV.push({ t: wt('m5', 9) - .1, type: 'spin', d: .6, pan: -.3 }, { t: wt('m5', 12) - .2, type: 'pop', pan: .3 }, { t: wt('m5', 16) - .3, type: 'pencil', d: .4, pan: .3 });
EV.push({ t: TR[4].t0, type: 'pull', d: .65 });
EV.push({ t: VO.m6, type: 'stream', d: 2.2, pan: 0 }, { t: wt('m6', 3) - .15, type: 'flag', pan: .2 });
EV.push({ t: TR[5].t0, type: 'snip', pan: -.2 }, { t: TR[5].t0 + .25, type: 'snip', pan: .2 });
for (let i = 0; i < 5; i++) EV.push({ t: wt('m7', 2) - .2 + i * .08, type: 'tick', pan: -.4 + i * .2 });
EV.push({ t: wt('m7', 5), type: 'wobble', d: 1.2, pan: 0 }, { t: wt('m7', 9), type: 'ding', pan: -.4 }, { t: wt('m7', 10), type: 'ding', pan: -.2 }, { t: wt('m7', 13) - .1, type: 'pop', pan: 0 });
EV.push({ t: TR[6].t0, type: 'flap', pan: 0 });
EV.push({ t: wt('m8', 5) - .1, type: 'lift', pan: -.4 }, { t: wt('m8', 7) - .1, type: 'lift', pan: -.3 }, { t: wt('m8', 15) - .4, type: 'land', pan: .2 }, { t: wt('m8', 16), type: 'pencil', d: 1.0, pan: .2 });
EV.push({ t: VEND('m8') + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
