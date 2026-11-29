// UX research and content design (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// Its world is the everyday places where people meet a product: a station hall with a ticket machine, a clinic lobby with a
// check-in kiosk, a bank's teller windows, a public office, a corridor pinboard, a review room, and a campus quad at golden
// hour. Every interface is drawn with icons, shapes and lines, never words, so no on-screen label repeats the caption; no
// real bank, health system, agency or company is shown.
// Scene changes: a long sideways slide (like a train), the clinic clock's hand sweeping round, a peel from the right corner, a
// turning paper box, an opening through a speech bubble, and doors swinging open. The title is shown in silence first.
import { clamp, lerp, seg, eio, eo, h1, keys, states, onTwos } from './kit/util.js';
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

// ───────── timing (the gap before m1 holds the silent title)
const GAP = { m1: 1.3, m2: .22, m3: .22, m4: .22, m5: .22, m6: .22, m7: .22 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 'm7';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'station', b: 'clinic', kind: 'slide', t0: VO.m2 - .45, d: .6 },
  { a: 'clinic', b: 'bank', kind: 'clock', t0: VO.m3 - .5, d: .75 },
  { a: 'bank', b: 'office', kind: 'peel', t0: VO.m4 - .5, d: .7 },
  { a: 'office', b: 'corridor', kind: 'cube', t0: VO.m5 - .5, d: .7 },
  { a: 'corridor', b: 'review', kind: 'bubble', t0: VO.m6 - .5, d: .75 },
  { a: 'review', b: 'quad', kind: 'barn', t0: VO.m7 - .5, d: .75 },
];
const SCENE_AT = t => { let s = 'station'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;

// palette: public interiors. mustard, tomato, forest, tile blue, cream, charcoal, blush, terrazzo
const C = { cream: '#F6EEDD', mustard: '#E4B23A', mustardD: '#B98A20', tomato: '#E0583E', tomatoD: '#B0412D', forest: '#2F6B4F', forestD: '#22503B', tile: '#A9CFE0', tileD: '#86B3C8',
  char: '#34363F', blush: '#F2C4B8', terr: '#E9E1D2', terrD: '#CFC4B0', ink: '#2B2238', white: '#FFFBF1', wood: '#9A6A44', woodD: '#744C2E', sky: '#CFE6EE', lilac: '#B8A6D9' };
const ACC = { R: '#C8402B', T: '#1E7A72', P: '#7E4E8C' };
const CAP = {
  m1: [[2, 4, 4, 4, 5], { 1: ACC.P, 2: ACC.T, 4: ACC.T, 12: ACC.R, 15: ACC.R }],
  m2: [[2, 3, 3, 3, 2, 3], { 1: ACC.P, 4: ACC.P, 7: ACC.T, 11: ACC.T, 12: ACC.T, 14: ACC.R }],
  m3: [[4, 3, 4, 5], { 4: ACC.T, 9: ACC.T, 10: ACC.T, 14: ACC.R }],
  m4: [[3, 5, 4, 5], { 2: ACC.R, 6: ACC.R, 11: ACC.P, 16: ACC.T }],
  m5: [[3, 2, 4, 4, 4], { 2: ACC.P, 4: ACC.T, 6: ACC.T, 8: ACC.T, 12: ACC.R }],
  m6: [[2, 4, 3, 4, 3], { 1: ACC.R, 4: ACC.R, 8: ACC.R, 10: ACC.P, 15: ACC.P }],
  m7: [[2, 4, 4, 4, 4], { 1: ACC.T, 4: ACC.P, 9: ACC.T, 16: ACC.R, 17: ACC.R }],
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
// ───────── interface pieces: icons, shapes and lines only
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)') {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * 30, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
function warn(x, y, s) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); const p = new Path2D(); p.moveTo(0, -46); p.lineTo(52, 40); p.lineTo(-52, 40); p.closePath(); P.cutPath(p, C.tomato, .5, 0); g().fillStyle = C.white; g().fillRect(-5, -18, 10, 36); g().beginPath(); g().arc(0, 28, 6, 0, 6.3); g().fill(); g().restore(); }
function arrowIcon(x, y, s, col = C.white) { g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 8; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-18, 0); g().lineTo(18, 0); g().moveTo(4, -14); g().lineTo(18, 0); g().lineTo(4, 14); g().stroke(); g().restore(); }
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function bubble(x, y, s, kind, col = C.white, flip = 1) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s * flip, s); blob(0, 0, 90, 56, col, 7, .7); const tl = new Path2D(); tl.moveTo(-30, 40); tl.lineTo(-60, 86); tl.lineTo(6, 48); P.cutPath(tl, col, .3, 0); g().scale(flip, 1); marks(kind, -58, -12, 116, 2); g().restore(); }
function wallClock(x, y, r, t) { blob(x, y, r, r, C.white, 3, 1); g().strokeStyle = C.char; g().lineWidth = 8; g().beginPath(); g().arc(x, y, r, 0, 6.3); g().stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g().fillStyle = C.char; g().fillRect(x + Math.sin(a) * r * .82 - 4, y - Math.cos(a) * r * .82 - 4, 8, 8); }
  g().lineWidth = 10; g().lineCap = 'round'; g().beginPath(); g().moveTo(x, y); g().lineTo(x + Math.sin(t * .05 + 2) * r * .5, y - Math.cos(t * .05 + 2) * r * .5); g().stroke(); g().lineWidth = 4; g().strokeStyle = C.tomato; g().beginPath(); g().moveTo(x, y); g().lineTo(x + Math.sin(t * 1.05) * r * .75, y - Math.cos(t * 1.05) * r * .75); g().stroke(); }
function floorTiles(col = C.terr, colD = C.terrD) { band(-4000, 0, 8000, 2400, col, .45); g().fillStyle = 'rgba(60,35,15,.12)'; g().fillRect(-4000, 0, 8000, 12); for (let i = -30; i < 30; i++) { g().fillStyle = colD; g().fillRect(i * 160, 12, 4, 400); } for (let i = 0; i < 40; i++) blob((h1(i) - .5) * 2400, 40 + h1(i * 3) * 200, 6, 4, [C.tomato, C.forest, C.mustard][i % 3], 0, 0, 0); }

// ───────── 0. the station hall: a traveller confused at a ticket machine; a researcher interviews, observes and reports
function stationCam(t) { return handheld(camAt(t, [[0, 0, -100, 1.12], [VO.m1, 0, -100, 1.08], [wt('m1', 10), -30, -100, 1.04], [TR[0].t0 + .3, -60, -110, 1.05]]), t, .6); }
function stationScene(t) {
  const cam = stationCam(t);
  P.ground(cam, C.tile, .7); layer(g(), cam, W, FY, 1);
  band(-4000, -2600, 8000, 2600, C.tile, .4); for (let r = 0; r < 18; r++) for (let i = -14; i < 14; i++) if ((r + i) % 2) cut(i * 120, -2160 + r * 120, 118, 118, 0, C.tileD, 0, 0, 0, 0);
  // arched windows with a train sliding past behind them
  const tx = lerp(1600, -2600, seg(t, .2, TR[0].t0 + .4));
  for (let i = -2; i < 3; i++) { const x = i * 420; g().save(); const ap = new Path2D(); ap.moveTo(x - 150, -700); ap.lineTo(x - 150, -1150); ap.arc(x, -1150, 150, Math.PI, 0); ap.lineTo(x + 150, -700); ap.closePath(); g().clip(ap); band(x - 160, -1320, 320, 640, C.sky, .3);
    cut(tx - 900, -1060, 1800, 300, 40, C.forest, 30, .6); for (let k = 0; k < 8; k++) cut(tx - 860 + k * 220, -1020, 150, 110, 10, C.white, 0, .2, 0, 0); g().restore(); g().strokeStyle = C.char; g().lineWidth = 16; g().stroke(ap); }
  cut(-4000, -650, 8000, 30, 4, C.char, 40, .6);
  wallClock(380, -1440, 90, t);
  // the ticket machine
  cut(-430, -840, 330, 840, 24, C.mustard, 50, 1.2); cut(-400, -800, 270, 340, 12, C.char, 51, .3);
  const err = t > wt('m1', 11) && t < wt('m1', 14) + .4;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const on = r === 1 && c === 1 && Math.floor(t * 4) % 2 && t > wt('m1', 9); cut(-385 + c * 130, -780 + r * 100, 110, 80, 12, on ? C.tomato : [C.tile, C.blush, C.lilac][r], 52 + r * 2 + c, .2, 0, 0); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-365 + c * 130, -746 + r * 100, 60, 10); }
  if (err) warn(-265, -630, SPR.card(t, wt('m1', 11)) * 1.1);
  cut(-330, -400, 130, 26, 10, C.char, 60, .3, 0, 0); cut(-300, -300, 70, 90, 8, C.white, 61, .3, 0, 0);
  person('colleague', { x: -110, y: 0, s: .98, turn: -.45, gaze: [-.8, -.6], expr: states(t, [[0, 'curious'], [wt('m1', 9), 'unsure'], [wt('m1', 16), 'neutral']]),
    armL: states(t, [[0, 'rest'], [VO.m1 + .2, 'point'], [wt('m1', 6), 'rest'], [wt('m1', 10), 'point']]), armR: states(t, [[0, 'rest'], [wt('m1', 12), 'think']]), noShadow: true }, t);
  // the researcher: a speech bubble on "interview", notes while observing, a report of what to change
  bubble(-20, -720, SPR.card(t, wt('m1', 2) - .1) * (t < wt('m1', 4) + .3 ? 1 : Math.max(0, 1 - (t - wt('m1', 4) - .3) * 4)), 'dot', C.white, 1);
  const rp = SPR.card(t, wt('m1', 15) - .2);
  if (rp > 0) { g().save(); g().translate(250, -820); g().rotate(.04); g().scale(rp, rp); cut(-130, -110, 260, 220, 8, C.white, 70, 1); cut(-100, -60, 60, 50, 8, C.tomato, 71, .2, 0, 0); cut(40, -60, 60, 50, 8, C.forest, 72, .2, 0, 0); arrowIcon(0, -35, .9, C.char); g().fillStyle = 'rgba(43,34,56,.4)'; for (let i = 0; i < 3; i++) g().fillRect(-100, 20 + i * 26, 200 - (i % 2) * 60, 9); g().restore(); }
  person('student', { x: 300, y: 0, s: .98, turn: -.35, gaze: t < wt('m1', 4) ? [-.7, -.4] : [-.9, -.5], expr: states(t, [[0, 'curious'], [wt('m1', 15), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m1', 15), 'present']]), armR: 'hold', prop: { type: 'paper', hand: 'R' }, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  floorTiles(); for (const x of [-700, 700]) { cut(x - 260, 60, 520, 40, 10, C.woodD, 80, 1.1); cut(x - 240, 100, 30, 140, 6, C.char, 81, .7); cut(x + 210, 100, 30, 140, 6, C.char, 82, .7); }
  cut(-60, 40, 120, 220, 24, C.forest, 85, 1.1); cut(-80, 30, 160, 30, 10, C.forestD, 86, .8);
  return cam;
}

// ───────── 1. the clinic lobby: a content designer sets buttons, labels, instructions and an error message on a kiosk
const HUB = { x: 380, y: -1080 };
function clinicCam(t) { return handheld(camAt(t, [[TR[0].t0, -40, -110, 1.06], [wt('m2', 10), -20, -100, 1.03], [TR[1].t0 + .3, 40, -130, 1.07]]), t, .6); }
function clinicScene(t) {
  const cam = clinicCam(t);
  P.ground(cam, '#E6F0EA', .7); layer(g(), cam, W, FY, 1);
  band(-4000, -2600, 8000, 2600, '#E6F0EA', .45); cut(-4000, -560, 8000, 560, 0, '#CFE3D8', 0, .3, 0, .3); cut(-4000, -580, 8000, 24, 4, C.forest, 100, .6);
  wallClock(HUB.x, HUB.y, 100, t);
  // the kiosk: a tall paper screen on a stand
  cut(-420, -1200, 520, 1200, 28, C.char, 110, 1.2); cut(-390, -1170, 460, 760, 14, C.white, 111, .2);
  const B = SPR.card(t, wt('m2', 11) - .15), L = SPR.card(t, wt('m2', 12) - .15), I = SPR.card(t, wt('m2', 13) - .15), E = SPR.card(t, wt('m2', 14) - .15);
  // labels beside two fields
  for (let i = 0; i < 2; i++) { cut(-230, -1080 + i * 110, 270, 60, 10, '#EDE6D8', 0, .2, 0, 0); if (L > 0) { g().save(); g().translate(-300, -1050 + i * 110); g().scale(L, L); cut(-50, -12, 100, 24, 8, C.forest, 120 + i, .2, 0, 0); g().restore(); } }
  // instructions: numbered dots and lines
  for (let i = 0; i < 3; i++) { const s = I * clamp(1 - i * .2 + (I > .99 ? 1 : 0)); if (s <= 0) continue; g().save(); g().translate(-350, -830 + i * 50); g().scale(s, s); for (let k = 0; k <= i; k++) { g().fillStyle = C.mustardD; g().beginPath(); g().arc(k * 14, 0, 6, 0, 6.3); g().fill(); } g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(50, -5, 240 - i * 40, 10); g().restore(); }
  // the error message
  if (E > 0) { g().save(); g().translate(-160, -620); g().scale(E, E); cut(-210, -50, 420, 100, 12, '#FDE3DC', 130, .4); warn(-160, 0, .7); g().fillStyle = 'rgba(176,65,45,.6)'; g().fillRect(-110, -16, 260, 10); g().fillRect(-110, 6, 180, 10); g().restore(); }
  // the buttons: pills with arrow icons
  for (let i = 0; i < 2; i++) { const s = B * (i ? SPR.card(t, wt('m2', 11) + .05) : 1); if (s <= 0) continue; g().save(); g().translate(-260 + i * 220, -490); g().scale(s, s); cut(-90, -36, 180, 72, 36, i ? C.white : C.forest, 140 + i, .6); arrowIcon(0, 0, 1, i ? C.forest : C.white); if (i) { g().strokeStyle = C.forest; g().lineWidth = 5; g().beginPath(); g().roundRect(-90, -36, 180, 72, 36); g().stroke(); } g().restore(); }
  // the words in the interface: cut-out pieces fly from the designer's hand on "write the words"
  const fw = seg(t, wt('m2', 5), wt('m2', 10) + .3); if (fw > 0 && fw < 1) for (let i = 0; i < 3; i++) { const u = clamp(fw * 1.6 - i * .3); if (u <= 0 || u >= 1) continue; const x = lerp(300, -200, eio(u)), y = lerp(-500, -1000 + i * 150, eio(u)) - Math.sin(u * Math.PI) * 120; cut(x - 40, y - 12, 80, 24, 8, [C.mustard, C.forest, C.tomato][i], 150 + i, .4, 0, 0); }
  person('mentor', { x: 300, y: 0, s: .98, turn: -.4, gaze: [-.8, -.5], expr: states(t, [[0, 'curious'], [wt('m2', 7), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('m2', 5), 'present'], [wt('m2', 11), 'point']]), armR: 'rest', noShadow: true }, t);
  extra(560, 0, .9, 3, C.white, t, -.4);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-760, 250, 4, 500, 1.1, C.forest, C.forestD, 160); P.plant(0, 150, .9, 170, C.mustard, '#4E9A6B', '#357A52');
  return cam;
}

// ───────── 2. the bank: two customers read the same form; one reads in a second language; the researcher looks closely
const BUB = { x: 230, y: -880 };
function bankCam(t) { return handheld(camAt(t, [[TR[1].t0, -40, -110, 1.08], [wt('m3', 9), 0, -100, 1.03], [TR[2].t0 + .3, 60, -120, 1.07]]), t, .7); }
function bankScene(t) {
  const cam = bankCam(t);
  P.ground(cam, '#EFE5D3', .7); layer(g(), cam, W, FY, 1);
  band(-4000, -2600, 8000, 2600, '#EFE5D3', .45);
  for (let i = -3; i < 4; i++) { const x = i * 380; cut(x - 150, -1300, 300, 560, 12, C.woodD, 200 + i, 1); cut(x - 130, -1280, 260, 380, 120, C.sky, 210 + i, .2); cut(x - 30, -1100, 60, 60, 30, C.mustard, 0, .2, 0, 0); }
  cut(-4000, -740, 8000, 60, 6, C.wood, 220, 1.1); cut(-4000, -680, 8000, 680, 6, C.woodD, 221, .6); for (let i = -10; i < 10; i++) cut(i * 190 - 70, -640, 140, 580, 8, '#86593A', 0, .3, 0, 0);
  // two customers with the same form: block marks for one; for the other, a bubble shows they read in a second language
  extra(-380, 20, .86, 5, C.lilac, t, .4); P.sheet(-330, -170, 150, 110, -.1, 1, 230, 4, 1);
  extra(160, 20, .86, 2, C.tomato, t, .3); P.sheet(210, -170, 150, 110, .08, 1, 231, 4, 1);
  bubble(BUB.x, BUB.y, SPR.card(t, wt('m3', 13) - .2), 'wave', C.white, 1);
  // close attention: a magnifier over one line of the form, then over the second reader's
  const mg = eio(seg(t, wt('m3', 3) - .2, wt('m3', 4) + .3)), mv = eio(seg(t, wt('m3', 11), wt('m3', 13)));
  if (mg > 0) { g().save(); g().translate(lerp(-330, 210, mv), -190 - 40 * (1 - mg)); g().globalAlpha = mg; g().strokeStyle = C.char; g().lineWidth = 12; g().beginPath(); g().arc(0, 0, 56, 0, 6.3); g().stroke(); g().fillStyle = 'rgba(207,230,238,.4)'; g().fill(); g().lineWidth = 16; g().beginPath(); g().moveTo(40, 40); g().lineTo(90, 90); g().stroke(); g().restore(); }
  person('student', { x: -80, y: 30, s: .96, turn: lerp(-.4, .4, mv), gaze: [lerp(-.8, .8, mv), .2], expr: states(t, [[0, 'curious'], [wt('m3', 10), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('m3', 3), 'point'], [wt('m3', 11), 'rest']]), armR: states(t, [[0, 'rest'], [wt('m3', 11), 'point']]), noShadow: true }, t);
  person('colleague', { x: 440, y: 30, s: .9, turn: -.3, gaze: [-.8, -.2], expr: 'neutral', armL: 'rest', armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  floorTiles('#E4D6BE', '#C9B898'); for (let i = 0; i < 4; i++) { const x = -780 + i * 520; cut(x - 18, -80, 36, 300, 14, C.mustardD, 240 + i, 1); blob(x, -80, 30, 30, C.mustard, 244 + i, .4, 0); } g().strokeStyle = C.tomatoD; g().lineWidth = 10; g().beginPath(); for (let i = 0; i < 3; i++) { const x = -780 + i * 520; g().moveTo(x, -60); g().quadraticCurveTo(x + 260, 10, x + 520, -60); } g().stroke();
  return cam;
}

// ───────── 3. a public office: an empty frame where a license would hang; three different degrees; a portfolio opens
function officeCam(t) { return handheld(camAt(t, [[TR[2].t0, 40, -110, 1.08], [wt('m4', 8), 0, -100, 1.03], [TR[3].t0 + .3, -40, -120, 1.07]]), t, .7); }
function officeScene(t) {
  const cam = officeCam(t);
  P.ground(cam, '#E3E6EE', .7); layer(g(), cam, W, FY, 1);
  band(-4000, -2600, 8000, 2600, '#E3E6EE', .45); band(-4000, 0, 8000, 2000, '#B9B0A0', .5); g().fillStyle = 'rgba(60,35,15,.12)'; g().fillRect(-4000, 0, 8000, 14);
  // a queue display with numbers ticking (digits only)
  cut(230, -1060, 260, 130, 12, C.char, 300, .9); g().fillStyle = C.mustard; g().font = '800 80px Fraunces'; g().textAlign = 'center'; g().textBaseline = 'middle'; g().fillText(String(40 + Math.floor(t / 2.5) % 10).padStart(3, '0'), 360, -992);
  // the empty frame: no license
  const nl = SPR.card(t, wt('m4', 2) - .2);
  if (nl > 0) { g().save(); g().translate(-330, -1060); g().scale(nl, nl); cut(-150, -110, 300, 220, 8, C.woodD, 310, 1); cut(-126, -86, 252, 172, 4, '#ECE6DA', 311, .2); g().strokeStyle = 'rgba(43,34,56,.4)'; g().lineWidth = 5; g().setLineDash([14, 10]); g().strokeRect(-96, -56, 192, 112); g().setLineDash([]); g().restore(); }
  // no single required degree: three different scrolls on a shelf
  cut(80, -760, 420, 22, 6, C.woodD, 320, .9); for (let i = 0; i < 3; i++) { const s = SPR.card(t, wt('m4', 5) - .2 + i * .1); if (s <= 0) continue; g().save(); g().translate(150 + i * 130, -790); g().rotate((i - 1) * .15); g().scale(s, s); cut(-50, -18, 100, 36, 18, [C.white, '#FFF1CC', '#E6F2EA'][i], 321 + i, .6); cut(-8, -20, 16, 40, 4, [C.tomato, C.forest, C.lilac][i], 0, .2, 0, 0); g().restore(); }
  // the portfolio: a case opens and fans out a study with a chart and two writing samples
  const pf = SPR.card(t, wt('m4', 11) - .2), fan = eo(seg(t, wt('m4', 12), wt('m4', 16) + .3));
  if (pf > 0) { g().save(); g().translate(-40, -470); g().scale(pf, pf); cut(-200, -40, 400, 260, 16, C.tomato, 330, 1); cut(-30, -70, 60, 40, 10, C.tomatoD, 331, .5);
    [[-.35, 0], [0, 1], [.35, 2]].forEach(([r, k]) => { g().save(); g().translate(0, -30); g().rotate(r * fan); g().translate(0, -150 * fan); cut(-90, -110, 180, 220, 8, C.white, 335 + k, .8);
      if (k === 0) { for (let i = 0; i < 4; i++) cut(-60 + i * 34, 60 - (30 + i * 22), 26, 30 + i * 22, 3, [C.forest, C.mustard, C.tomato, C.lilac][i], 0, .2, 0, 0); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-60, -80, 120, 10); }
      else marks(k === 1 ? 'block' : 'dot', -66, -70, 132, 5); g().restore(); });
    g().restore(); }
  person('student', { x: 300, y: 0, s: .98, turn: -.4, gaze: t < wt('m4', 10) ? [-.8, -.6] : [-.7, -.1], expr: states(t, [[0, 'curious'], [wt('m4', 11), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('m4', 2), 'point'], [wt('m4', 8), 'rest'], [wt('m4', 11), 'present']]), armR: 'rest', noShadow: true }, t);
  person('mentor', { x: -390, y: 0, s: .94, turn: .4, gaze: [.8, -.2], expr: states(t, [[0, 'neutral'], [wt('m4', 13), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('m4', 15), 'open']]), noShadow: true }, t);
  cut(-280, -190, 480, 34, 10, C.wood, 340, 1.1); cut(-260, -160, 440, 160, 6, C.woodD, 341, .6);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-700, 250, 3, 700, 1.1, C.mustard, C.mustardD, 350); P.plant(-350, 150, .9, 360, C.forest, '#4E9A6B', '#357A52'); P.books(350, 150, .9, 361, [C.tomato, C.tile, C.lilac]);
  return cam;
}

// ───────── 4. a corridor pinboard: a microphone, a survey, two bubbles for pragmatics; a degree card turns to its blank back
const PRAG = { x: 300, y: -1000 };
function corrCam(t) { return handheld(camAt(t, [[TR[3].t0, -60, -110, 1.08], [wt('m5', 8), 0, -100, 1.03], [TR[4].t0 + .3, 60, -120, 1.07]]), t, .7); }
function corrScene(t) {
  const cam = corrCam(t);
  P.ground(cam, '#F1E4D6', .7); layer(g(), cam, W, FY, 1);
  band(-4000, -2600, 8000, 2600, '#F1E4D6', .45); band(-4000, 0, 8000, 2000, '#C9A98A', .5); cut(-4000, -560, 8000, 24, 4, C.tomatoD, 400, .6);
  cut(-520, -1260, 1040, 560, 14, C.woodD, 401, 1.1); cut(-500, -1240, 1000, 520, 8, '#C99A64', 402, .35);
  // interviewing: a microphone card
  const mi = SPR.card(t, wt('m5', 4) - .2); if (mi > 0) { g().save(); g().translate(-330, -990); g().scale(mi, mi); cut(-110, -150, 220, 300, 10, C.white, 410, .8); P.pin(0, -136, C.tomato); g().save(); g().rotate(-.3); cut(-14, -10, 28, 120, 10, C.char, 0, .3, 0, 0); blob(0, -40, 44, 50, '#9AA0B5', 411, .4, 0); g().restore(); g().restore(); }
  // survey design: a clipboard of tick boxes
  const sv = SPR.card(t, wt('m5', 5) - .2); if (sv > 0) { g().save(); g().translate(-20, -990); g().scale(sv, sv); cut(-110, -150, 220, 300, 10, '#FFF1CC', 420, .8); P.pin(0, -136, C.forest); for (let i = 0; i < 4; i++) { g().strokeStyle = 'rgba(43,34,56,.55)'; g().lineWidth = 5; g().strokeRect(-80, -90 + i * 56, 26, 26); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-40, -82 + i * 56, 110 - (i % 2) * 30, 10); if (i < 2 && t > wt('m5', 6) + i * .2) check(-67, -78 + i * 56, .5); } g().restore(); }
  // pragmatics: the same request said two ways, one blunt, one softened
  const pg = SPR.card(t, wt('m5', 8) - .2); if (pg > 0) { g().save(); g().translate(PRAG.x, PRAG.y); g().scale(pg, pg); cut(-110, -140, 220, 300, 10, '#E6F2EA', 430, .8); P.pin(0, -126, C.lilac); g().restore();
    bubble(PRAG.x - 10, PRAG.y - 50, pg * .7, 'block', C.white, 1); bubble(PRAG.x + 10, PRAG.y + 70, pg * .7, 'wave', C.blush, -1); }
  // the degree card turns round: employers will not recognize it by name
  const fl = eio(seg(t, wt('m5', 11) - .1, wt('m5', 13) + .2)), kx = Math.cos(fl * Math.PI);
  const dg = SPR.card(t, wt('m5', 0) - .2); if (dg > 0) { g().save(); g().translate(-80, -480); g().scale(dg * Math.max(.02, Math.abs(kx)), dg); cut(-140, -90, 280, 180, 10, kx > 0 ? C.white : '#E8E2D6', 440, .8);
    if (kx > 0) { blob(80, 40, 26, 26, C.mustard, 0, .2, 0); g().fillStyle = 'rgba(43,34,56,.4)'; for (let i = 0; i < 3; i++) g().fillRect(-110, -60 + i * 34, 180 - i * 30, 10); } g().restore(); }
  person('student', { x: -380, y: 0, s: .95, turn: .4, gaze: t < wt('m5', 10) ? [.7, -.7] : [.8, -.2], expr: states(t, [[0, 'pleased'], [wt('m5', 12), 'unsure']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('m5', 3), 'present'], [wt('m5', 9), 'rest']]), noShadow: true }, t);
  person('colleague', { x: 340, y: 0, s: .94, turn: -.4, gaze: [-.8, -.2], expr: states(t, [[0, 'neutral'], [wt('m5', 12), 'curious']]), armL: states(t, [[0, 'rest'], [wt('m5', 11), 'think']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 120, 2600, 50, 14, C.forest, 450, 1.2); cut(-1280, 165, 2560, 900, 6, C.forestD, 451, .6); P.plant(-500, 120, 1.0, 452, C.tomato, '#4E9A6B', '#357A52'); P.mug(80, 120, .9, C.mustard, 453); P.books(560, 120, .9, 454, [C.lilac, C.tile]);
  return cam;
}

// ───────── 5. the catch: a review room; the frames for a license and a degree stay empty, and the portfolio makes the case
function reviewCam(t) { return handheld(camAt(t, [[TR[4].t0, 0, -110, 1.08], [wt('m6', 9), 0, -100, 1.03], [TR[5].t0 + .3, 0, -120, 1.08]]), t, .9); }
function reviewScene(t) {
  const cam = reviewCam(t);
  P.ground(cam, '#E7E0EE', .7); layer(g(), cam, W, FY, 1);
  band(-4000, -2600, 8000, 2600, '#E7E0EE', .45); band(-4000, 0, 8000, 2000, '#A89BB5', .5);
  for (let i = 0; i < 2; i++) { const s = SPR.card(t, wt('m6', i ? 7 : 3) - .2); if (s <= 0) continue; g().save(); g().translate(-260 + i * 520, -990); g().scale(s, s); cut(-130, -90, 260, 180, 8, C.woodD, 500 + i, 1); cut(-110, -70, 220, 140, 4, '#EEE8F2', 502 + i, .2); g().strokeStyle = 'rgba(43,34,56,.4)'; g().lineWidth = 5; g().setLineDash([12, 9]); g().strokeRect(-80, -44, 160, 88); g().setLineDash([]); g().restore(); }
  // the panel at a long table
  extra(-440, -10, .78, 4, C.forest, t, .4); extra(-160, -10, .78, 0, C.mustard, t, .4);
  person('mentor', { x: -300, y: 10, s: .82, turn: .3, gaze: [.8, -.2], expr: states(t, [[0, 'neutral'], [wt('m6', 13), 'pleased']]), armL: 'rest', armR: 'rest', noShadow: true }, t);
  cut(-560, -150, 560, 30, 10, C.char, 510, 1.1); cut(-540, -120, 520, 120, 6, '#4A4C58', 511, .6);
  // the portfolio on an easel, its pages turning to make the case
  cut(140, -1000, 16, 1000, 6, C.woodD, 520, .7); cut(420, -1000, 16, 1000, 6, C.woodD, 521, .7); cut(120, -820, 340, 420, 10, C.tomato, 522, 1);
  const pgN = Math.floor(clamp((t - wt('m6', 10)) / 1.4) * 3 + .001);
  cut(140, -800, 300, 380, 6, C.white, 523, .4); if (pgN === 0) marks('block', 170, -760, 240, 6); else if (pgN === 1) { for (let i = 0; i < 4; i++) cut(180 + i * 60, -480 - (40 + i * 40), 44, 40 + i * 40, 4, [C.forest, C.mustard, C.tomato, C.lilac][i], 0, .2, 0, 0); } else { marks('dot', 170, -760, 240, 3); cut(180, -620, 220, 140, 10, C.tile, 0, .2, 0, 0); arrowIcon(290, -550, 1.2, C.char); }
  const ck = SPR.card(t, wt('m6', 14)); check(290, -880, ck * 1.3);
  person('student', { x: 70, y: 20, s: .96, turn: .35, gaze: t < wt('m6', 10) ? [-.7, -.4] : [.7, -.4], expr: states(t, [[0, 'neutral'], [wt('m6', 9), 'curious'], [wt('m6', 14), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('m6', 10), 'present']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-760, 250, 4, 500, 1.1, C.lilac, '#8E79BF', 530);
  return cam;
}

// ───────── 6. first steps: a campus quad at golden hour; a usability study of a website on a big board, written up as a case study
function quadCam(t) { return handheld(camAt(t, [[TR[5].t0, 0, -110, 1.1], [wt('m7', 9), -20, -100, 1.04], [DUR, 30, -130, .97]]), t, .6); }
function quadScene(t) {
  const cam = quadCam(t);
  P.ground(cam, '#F6D7AE', .6); band(-4000, -3200, 8000, 3200, '#F6D7AE', .35); blob(-350, -1350, 130, 130, '#F7B86A', 600, .2, .2);
  for (let i = -4; i < 5; i++) { const x = i * 420; cut(x - 170, -1100, 340, 700, 8, i % 2 ? '#D9A78A' : '#C99A80', 601 + i, .5); for (let k = 0; k < 3; k++) cut(x - 120 + k * 90, -1000, 60, 90, 30, '#F3E3C8', 0, .2, 0, 0); }
  layer(g(), cam, W, FY, 1); band(-4000, -400, 8000, 2800, '#9FC48C', .45); for (let i = -4; i < 5; i++) { cut(i * 420 + 190, -660, 28, 300, 8, '#7A5236', 610 + i, .8); blob(i * 420 + 204, -760, 130, 110, i % 2 ? '#5E9C6A' : '#4C8458', 620 + i, .9); }
  // the website board on an easel: a nav bar, a hero block and three tiles
  cut(-470, -420, 16, 420, 6, C.woodD, 630, .7); cut(-170, -420, 16, 420, 6, C.woodD, 631, .7); cut(-520, -1000, 400, 600, 14, C.char, 632, 1.1); cut(-500, -980, 360, 560, 8, C.white, 633, .2);
  cut(-500, -980, 360, 60, 0, C.forest, 0, .2, 0, 0); cut(-480, -900, 320, 150, 8, C.tile, 0, .2, 0, 0); for (let i = 0; i < 3; i++) cut(-480 + i * 110, -730, 100, 120, 8, [C.mustard, C.blush, C.lilac][i], 0, .2, 0, 0);
  const tap = seg(t, wt('m7', 8) - .2, wt('m7', 9) + .4); if (tap > 0 && tap < 1) { g().strokeStyle = `rgba(224,88,62,${1 - tap})`; g().lineWidth = 8; g().beginPath(); g().arc(-320, -670, 20 + 70 * tap, 0, 6.3); g().stroke(); }
  person('colleague', { x: -130, y: 0, s: .94, turn: -.3, gaze: [-.7, -.6], expr: states(t, [[0, 'curious'], [wt('m7', 9) + .3, 'unsure'], [wt('m7', 13), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('m7', 7), 'point'], [wt('m7', 10), 'rest']]), armR: 'rest', noShadow: true }, t);
  // the case study: a booklet that fans its pages on "case study"
  const cs = SPR.card(t, wt('m7', 15) - .25), fan = eo(seg(t, wt('m7', 16), wt('m7', 17) + .4));
  if (cs > 0) { g().save(); g().translate(220, -820); g().scale(cs, cs); for (let k = 2; k >= 0; k--) { g().save(); g().rotate((k - 1) * .2 * fan); cut(-100, -130, 200, 260, 8, k ? C.white : C.mustard, 640 + k, .8); if (!k) { cut(-70, -90, 140, 80, 8, C.white, 0, .2, 0, 0); g().fillStyle = 'rgba(43,34,56,.45)'; g().fillRect(-70, 20, 140, 12); g().fillRect(-70, 44, 100, 12); } else marks('block', -76, -96, 152, 6); g().restore(); } g().restore(); }
  person('student', { x: 300, y: 0, s: .96, turn: -.35, gaze: t < wt('m7', 11) ? [-.8, -.5] : [-.3, -.8], expr: states(t, [[0, 'curious'], [wt('m7', 15), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m7', 11), 'raise'], [wt('m7', 15) + .4, 'rest']]), armR: states(t, [[0, 'hold'], [VEND(LAST) + .3, 'wave']]), prop: t < VEND(LAST) + .2 ? { type: 'paper', hand: 'R' } : null, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  for (let i = -3; i < 4; i++) blob(i * 380, 260, 260, 160, i % 2 ? '#5E9C6A' : '#6FAE78', 650 + i, 1); P.books(-560, 150, .9, 660, [C.forest, C.mustard]); P.mug(560, 150, .9, C.tomato, 661);
  return cam;
}

// ───────── the silent opening title: strips pressed in like interface buttons
function openTitle(t) {
  const out = eo(seg(t, VO.m1 - .5, VO.m1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['UX research', 420, C.white, C.forest, -.02, 92], ['and content design', 550, C.ink, C.mustard, .02, 80]].forEach(([txt, y, ink, bg, rot, sz], i) => {
    const s = SPR.card(t, .12 + i * .16); if (s <= 0) return; const press = 1 - .06 * Math.sin(clamp((t - .7 - i * .15) / .25) * Math.PI);
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(s * press, s * press); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .72, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { station: stationScene, clinic: clinicScene, bank: bankScene, office: officeScene, corridor: corrScene, review: reviewScene, quad: quadScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function bubblePath() { const p = new Path2D(); p.ellipse(0, 0, 90, 56, 0, 0, 6.3); return p; }
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'slide') P.slide(M, A, B, u, 1);
    else if (tr.kind === 'clock') { const c = clinicCam(tr.t0); P.clockWipe(M, A, B, u, (HUB.x - c.x) * c.z + W / 2, (HUB.y - c.y) * c.z + FY); }
    else if (tr.kind === 'peel') P.peel(M, A, B, u, 1);
    else if (tr.kind === 'cube') P.cube(M, A, B, u, -1);
    else if (tr.kind === 'bubble') { const c = corrCam(tr.t0); P.shapeIris(M, A, B, u, bubblePath, (PRAG.x - 10 - c.x) * c.z + W / 2, (PRAG.y - 50 - c.y) * c.z + FY, .7 * c.z, 24); }
    else if (tr.kind === 'barn') P.barnDoor(M, A, B, u);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .22); P.grain(M, .2);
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
  const k = POSTER ? 1 : SPR.text(a * .6, 0), y0 = 270;
  M.fillStyle = POSTER ? C.cream : 'rgba(246,238,221,.94)'; M.fillRect(0, y0 - 40, W, 560); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 520, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.forest; M.fillText('PATHWAYS · BUILD', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['UX research', y0 + 140, C.white, C.forest, -.03, 90], ['and content design', y0 + 270, C.ink, C.mustard, .02, 78]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .72); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 32px Fraunces'; M.fillStyle = C.ink; M.fillText('Also: rewrite a confusing form or app flow', 540, y0 + 400); M.fillText('and document your reasoning', 540, y0 + 444);
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
for (let i = 0; i < 2; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: 0 }, { t: .7 + i * .15, type: 'blink', pan: 0 });
EV.push({ t: VO.m1 - .5, type: 'title' }, { t: .2, type: 'dive', d: 2.5 });
EV.push({ t: wt('m1', 2) - .1, type: 'bubble', n: 3, pan: 0 }, { t: wt('m1', 9), type: 'blink', pan: -.4 }, { t: wt('m1', 11), type: 'wobble', d: .8, pan: -.4 }, { t: wt('m1', 15) - .2, type: 'paper', pan: .3 });
EV.push({ t: TR[0].t0, type: 'whip', d: .6 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('m2', 5) + i * .3, type: 'toss', pan: .2 - i * .2 });
for (const i of [11, 12, 13, 14]) EV.push({ t: wt('m2', i) - .15, type: i === 14 ? 'flag' : 'pop', i: 0, pan: -.3 });
EV.push({ t: TR[1].t0, type: 'spin', d: .75, pan: .3 });
EV.push({ t: wt('m3', 3) - .2, type: 'lift', pan: -.3 }, { t: wt('m3', 11), type: 'toss', pan: .1 }, { t: wt('m3', 13) - .2, type: 'bubble', n: 2, pan: .3 });
EV.push({ t: TR[2].t0, type: 'tear', d: .7, pan: .3 });
EV.push({ t: wt('m4', 2) - .2, type: 'land', pan: -.3 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('m4', 5) - .2 + i * .1, type: 'pop', pan: .2 + i * .1 });
EV.push({ t: wt('m4', 11) - .2, type: 'lock', pan: 0 }, { t: wt('m4', 12), type: 'paper', pan: 0 });
EV.push({ t: TR[3].t0, type: 'wipe', d: .7, pan: 0 });
EV.push({ t: wt('m5', 0) - .2, type: 'pop', pan: 0 }, { t: wt('m5', 4) - .2, type: 'pop', pan: -.3 }, { t: wt('m5', 5) - .2, type: 'pop', pan: 0 }, { t: wt('m5', 6), type: 'pencil', d: .4, pan: 0 }, { t: wt('m5', 8) - .2, type: 'bubble', n: 2, pan: .3 }, { t: wt('m5', 11) - .1, type: 'flip', pan: 0 });
EV.push({ t: TR[4].t0, type: 'grow', d: .75 });
EV.push({ t: wt('m6', 3) - .2, type: 'land', pan: -.3 }, { t: wt('m6', 7) - .2, type: 'land', pan: .3 });
for (let i = 0; i < 2; i++) EV.push({ t: wt('m6', 10) + (i + 1) * 1.4 / 3, type: 'flip', pan: .3 });
EV.push({ t: wt('m6', 14), type: 'ding', pan: .2 });
EV.push({ t: TR[5].t0, type: 'split', pan: 0 });
EV.push({ t: wt('m7', 8) - .2, type: 'blink', pan: -.3 }, { t: wt('m7', 11), type: 'pencil', d: .9, pan: .3 }, { t: wt('m7', 15) - .25, type: 'land', pan: .2 }, { t: wt('m7', 16), type: 'paper', pan: .2 });
EV.push({ t: VEND(LAST) + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
