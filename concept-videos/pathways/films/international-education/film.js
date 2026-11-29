// International education and study abroad (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// A neighbour of the two teaching-abroad films (a desk with a globe and map pin; an academy at night), so this one lives in
// air travel at the turn of the day: a departure lounge at sunset with planes lifting off, an arrivals hall with a moving
// baggage belt, an aircraft cabin with oval windows over the clouds, a split-flap departures board, a gate arch, the airfield
// at dusk, and a campus lawn under a big tree in the morning. Boards and documents carry icons and lines, never words; no
// airline, airport, university or country is shown.
// Scene changes (new to the series in this order): a whip pan, an opening through an oval cabin window, flipping tiles like a
// split-flap board, the whole frame flipping like a card, a roll-up blind, a card fold. The title is shown in silence first;
// the end title's note sits on an opaque panel over open sky.
import { clamp, lerp, seg, eio, eo, h1, states, onTwos } from './kit/util.js';
import { camAt, handheld, layer, makeCanvas, whip } from './kit/camera.js';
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

// ───────── timing (the gap before e1 holds the silent title)
const GAP = { e1: 1.25, e2: .18, e3: .18, e4: .18, e5: .18, e6: .18, e7: .18 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 'e7';
const DUR = +(VEND(LAST) + 2.2).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'lounge', b: 'arrive', kind: 'whip', t0: VO.e2 - .45, d: .6 },
  { a: 'arrive', b: 'cabin', kind: 'oval', t0: VO.e3 - .5, d: .75 },
  { a: 'cabin', b: 'board', kind: 'tiles', t0: VO.e4 - .5, d: .8 },
  { a: 'board', b: 'gate', kind: 'flip', t0: VO.e5 - .45, d: .65 },
  { a: 'gate', b: 'field', kind: 'roll', t0: VO.e6 - .5, d: .75 },
  { a: 'field', b: 'lawn', kind: 'fold', t0: VO.e7 - .5, d: .8 },
];
const SCENE_AT = t => { let s = 'lounge'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;

// palette: air travel at the turn of the day. sunset orange and rose, airline navy, sky teal, lilac clouds, cream, brass
const C = { cream: '#F6EEDD', sun: '#F49A4B', sunL: '#FBC98A', rose: '#E8786E', navy: '#26335E', navyD: '#18213F', sky: '#9CCFD6', skyL: '#CFE8EA', lilac: '#C4B5DE', lilacD: '#9A86C2',
  ink: '#2B2238', white: '#FFFBF1', brass: '#D9A441', grey: '#B8BCC8', greyD: '#8E93A3', teal: '#2C8B83', green: '#5E9C6A', greenD: '#3E7A54', tarmac: '#4A4E5E' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#5B4A9E' };
const CAP = {
  e1: [[3, 4, 3, 3, 3], { 0: ACC.P, 1: ACC.P, 6: ACC.T, 9: ACC.T, 12: ACC.R, 15: ACC.R }],
  e2: [[3, 3, 4, 3, 4], { 0: ACC.P, 4: ACC.T, 8: ACC.R, 9: ACC.R, 15: ACC.T }],
  e3: [[3, 5, 4], { 0: ACC.T, 1: ACC.T, 2: ACC.T, 7: ACC.P, 9: ACC.R, 11: ACC.P }],
  e4: [[4, 4, 3, 3, 4], { 0: ACC.T, 2: ACC.T, 8: ACC.P, 10: ACC.P, 14: ACC.T, 16: ACC.T }],
  e5: [[3, 3, 3, 4, 5], { 0: ACC.P, 6: ACC.T, 7: ACC.T, 8: ACC.T, 12: ACC.R, 13: ACC.R, 15: ACC.R, 16: ACC.R, 17: ACC.R }],
  e6: [[2, 4, 4, 4], { 1: ACC.R, 3: ACC.R, 5: ACC.R, 9: ACC.R, 11: ACC.P, 13: ACC.R }],
  e7: [[2, 2, 4, 3, 3], { 1: ACC.T, 3: ACC.P, 8: ACC.T, 9: ACC.T, 13: ACC.P }],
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
function plane(x, y, s, rot = 0, col = C.white) { g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s);
  const b = new Path2D(); b.moveTo(-150, -14); b.quadraticCurveTo(120, -30, 160, 0); b.quadraticCurveTo(120, 26, -150, 16); b.closePath(); P.cutPath(b, col, .6, 0);
  const w = new Path2D(); w.moveTo(-10, 0); w.lineTo(-70, 90); w.lineTo(-30, 90); w.lineTo(50, 4); w.closePath(); P.cutPath(w, C.grey, .4, 0);
  const tl = new Path2D(); tl.moveTo(-140, -10); tl.lineTo(-170, -70); tl.lineTo(-130, -70); tl.lineTo(-100, -12); tl.closePath(); P.cutPath(tl, C.rose, .4, 0);
  for (let i = 0; i < 6; i++) blob(-70 + i * 30, -6, 5, 5, C.navy, 0, 0, 0); g().restore(); }
function suitcase(x, y, s, col, k = 0, stickers = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); cut(-70, -110, 140, 110, 14, col, k, 1); cut(-26, -136, 52, 30, 10, C.navyD, k + 1, .4, 0, 0); cut(-30, -126, 60, 14, 6, col, 0, 0, 0, 0);
  for (let i = 0; i < stickers; i++) blob(-40 + (i % 3) * 38, -80 + Math.floor(i / 3) * 40, 14, 12, [C.sun, C.teal, C.rose, C.lilac, C.brass][i % 5], k + 10 + i, .2, 0); g().restore(); }
function passport(x, y, s, open = 0, stamps = 0, rot = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s);
  if (open < .5) { cut(-60, -80, 120, 160, 10, C.navy, 7, .8); blob(0, -10, 30, 30, C.brass, 0, .1, 0); g().strokeStyle = C.navyD; g().lineWidth = 4; g().beginPath(); g().arc(0, -10, 18, 0, 6.3); g().stroke(); }
  else { cut(-130, -80, 260, 160, 8, C.white, 7, .8); cut(-2, -80, 4, 160, 0, C.greyD, 0, 0, 0, 0); for (let i = 0; i < stamps; i++) { g().save(); g().translate(-80 + (i % 4) * 54 + (i > 1 && i < 4 ? 14 : 0), -36 + Math.floor(i / 4) * 64); g().rotate((h1(i) - .5) * .6); g().strokeStyle = [C.rose, C.teal, C.lilacD, C.sun][i % 4]; g().lineWidth = 4; if (i % 2) { g().beginPath(); g().arc(0, 0, 22, 0, 6.3); g().stroke(); } else g().strokeRect(-22, -16, 44, 32); g().restore(); } }
  g().restore(); }
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function cloud(x, y, s, col = C.white, k = 0) { g().save(); g().translate(x, y); g().scale(s, s); blob(-60, 0, 80, 44, col, k, .3, .1); blob(30, -20, 90, 56, col, k + 1, .3, .1); blob(110, 6, 64, 38, col, k + 2, .3, .1); g().restore(); }

// ───────── 0. the departure lounge at sunset: three program cards, a suitcase packed, a plane lifting off, a photo journal after
function loungeCam(t) { return handheld(camAt(t, [[0, 0, -110, .98], [VO.e1, 0, -110, 1.0], [wt('e1', 8), -20, -100, 1.04], [TR[0].t0 + .3, -40, -110, 1.06]]), t, .6); }
function loungeScene(t) {
  const cam = loungeCam(t);
  P.ground(cam, C.navy, .5); layer(g(), cam, W, FY, .7);
  // sky through the window: a gradient of sunset bands and a low sun
  band(-4000, -4000, 8000, 1500, '#B78BB8', .3); band(-4000, -2500, 8000, 700, C.rose, .3); band(-4000, -1800, 8000, 700, C.sun, .3); band(-4000, -1100, 8000, 600, C.sunL, .3);
  blob(260, -820, 130, 130, '#FFE3A8', 1, .1, 0); cloud(250, -2100, 1.1, '#F7C7B4', 2); cloud(-600, -1700, .9, '#F8D7B8', 5);
  // a plane lifts off on "go"
  const go = seg(t, wt('e1', 8) - .6, VEND('e1') + .6); if (go > 0 && go < 1) plane(lerp(-600, 700, go), lerp(-700, -1250, eio(go)), .8, -.3 * clamp(go * 3));
  band(-4000, -620, 8000, 120, '#6D6A7A', .3); cut(-4000, -640, 8000, 30, 0, '#5A5868', 0, .3, 0, 0);
  layer(g(), cam, W, FY, 1);
  // window mullions and the lounge floor
  for (let i = -5; i < 6; i++) cut(i * 300 - 14, -2600, 28, 2600, 4, C.navyD, 10 + i, .8); cut(-4000, -2600, 8000, 40, 0, C.navyD, 0, .6, 0, 0);
  band(-4000, -40, 8000, 2400, '#3A4470', .4); for (let i = -20; i < 20; i++) cut(i * 120, 0, 4, 2400, 0, '#323B63', 0, 0, 0, 0);
  // the advisor fans three program cards (each a different kind of place: hills, a city, the sea)
  const fan = SPR.card(t, wt('e1', 5) - .25), pick = t > wt('e1', 6) + .2;
  for (let i = 0; i < 3; i++) { if (fan <= 0) break; g().save(); g().translate(-180, -760); g().rotate((i - 1) * .3 * Math.min(1, fan)); g().translate(0, -110); const lift = pick && i === 2 ? -60 * SPR.card(t, wt('e1', 6) + .2) : 0; g().translate(0, lift); g().scale(fan, fan);
    cut(-70, -100, 140, 200, 10, [C.white, '#FFF1CC', '#E6F2EA'][i], 20 + i, .8); cut(-56, -84, 112, 90, 6, [C.skyL, '#F5D6B4', C.sky][i], 0, .2, 0, 0);
    if (i === 0) for (let k = 0; k < 2; k++) blob(-30 + k * 50, -44, 40, 26, C.green, 0, 0, 0); else if (i === 1) for (let k = 0; k < 4; k++) cut(-48 + k * 26, -76 + (k % 2) * 20, 20, 70 - (k % 2) * 20, 2, C.navy, 0, 0, 0, 0); else { g().strokeStyle = C.teal; g().lineWidth = 5; g().beginPath(); for (let k = 0; k < 6; k++) g().lineTo(-50 + k * 20, -30 + (k % 2) * 10); g().stroke(); }
    g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-50, 30, 100, 9); g().fillRect(-50, 54, 70, 9); g().restore(); }
  // afterward: a photo journal opens with snapshots
  const jr = SPR.card(t, wt('e1', 13) - .25);
  if (jr > 0) { g().save(); g().translate(230, -860); g().scale(jr, jr); g().rotate(.05); cut(-150, -90, 300, 180, 10, C.brass, 30, 1); cut(-140, -82, 136, 164, 6, C.white, 31, .2); cut(4, -82, 136, 164, 6, C.white, 32, .2);
    for (let i = 0; i < 4; i++) { const s = SPR.card(t, wt('e1', 14) + i * .12 - .2); if (s <= 0) continue; g().save(); g().translate(i < 2 ? -72 : 72, i % 2 ? 36 : -30); g().rotate((h1(i) - .5) * .3); g().scale(s, s); cut(-50, -34, 100, 68, 4, C.white, 33 + i, .5); cut(-42, -26, 84, 44, 2, [C.sky, C.sunL, C.lilac, C.green][i], 0, 0, 0, 0); g().restore(); } g().restore(); }
  person('mentor', { x: -330, y: 0, s: .96, turn: .35, gaze: [.6, -.4], expr: states(t, [[0, 'curious'], [wt('e1', 6), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e1', 4), 'present'], [wt('e1', 8), 'rest'], [wt('e1', 12), 'open']]), noShadow: true }, t);
  // the student packs: a suitcase pops up beside her on "prepare"
  suitcase(130, 0, SPR.card(t, wt('e1', 6) - .1) * .9, C.rose, 40, Math.floor(seg(t, wt('e1', 13), wt('e1', 15) + .3) * 5));
  person('student', { x: 300, y: 0, s: .96, turn: -.35, gaze: t < wt('e1', 8) ? [-.8, -.4] : t < wt('e1', 12) ? [-.4, -.9] : [-.5, -.6], expr: states(t, [[0, 'curious'], [wt('e1', 6), 'pleased'], [wt('e1', 12), 'curious'], [wt('e1', 15), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('e1', 7), 'point'], [wt('e1', 10), 'rest']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  for (let i = -3; i < 4; i++) { const x = i * 300; cut(x - 120, 40, 240, 180, 30, C.teal, 50 + i, 1.2); cut(x - 130, 200, 260, 34, 10, '#1F6B64', 60 + i, .8); cut(x - 100, 234, 20, 120, 6, '#1F6B64', 0, .4, 0, 0); cut(x + 80, 234, 20, 120, 6, '#1F6B64', 0, .4, 0, 0); }
  return cam;
}

// ───────── 1. the arrivals hall: a moving baggage belt; visa rules (a passport stamped), the records kept right, keys to settle in
function arriveCam(t) { return handheld(camAt(t, [[TR[0].t0, 40, -110, 1.07], [wt('e2', 8), 0, -100, 1.03], [TR[1].t0 + .3, -20, -110, 1.06]]), t, .6); }
function arriveScene(t) {
  const cam = arriveCam(t);
  P.ground(cam, '#EDE3D2', .6); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#E6DCCB', .4); for (let i = -10; i < 10; i++) cut(i * 240, -1700, 8, 1700, 0, '#D6CAB4', 0, 0, 0, 0);
  // a high ribbon of skylights and a welcome sign of icons (a wave of the hand and a heart)
  for (let i = -4; i < 5; i++) cut(i * 240 - 90, -1720, 180, 90, 40, C.skyL, 70 + i, .4);
  // the baggage belt along the back, bags gliding by
  cut(-4000, -560, 8000, 90, 20, C.greyD, 80, 1); cut(-4000, -500, 8000, 26, 6, '#6E7384', 0, .3, 0, 0);
  for (let i = 0; i < 9; i++) { const x = ((i * 260 + t * 90) % 2340) - 1170; suitcase(x, -560, .55, [C.rose, C.teal, C.lilacD, C.sun, C.navy][i % 5], 90 + i, i % 3); }
  // visa rules: the passport opens and is stamped
  const pp = SPR.card(t, wt('e2', 3) - .3), op = seg(t, wt('e2', 4) - .1, wt('e2', 4) + .3), stp = t > wt('e2', 5) ? 2 : t > wt('e2', 4) + .25 ? 1 : 0;
  passport(-230, -900, pp * .9, op, stp, -.05);
  // the records: a folder with lines ticked, kept accurate
  const rc = SPR.card(t, wt('e2', 9) - .25);
  if (rc > 0) { g().save(); g().translate(250, -930); g().scale(rc, rc); cut(-110, -90, 220, 180, 10, C.brass, 110, 1); cut(-100, -110, 90, 30, 8, C.brass, 111, .5); cut(-96, -74, 192, 150, 6, C.white, 112, .2);
    for (let i = 0; i < 4; i++) { g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-60, -54 + i * 34, 130 - (i % 2) * 30, 9); check(-80, -50 + i * 34, SPR.card(t, wt('e2', 10) - .1 + i * .12) * .45); } g().restore(); }
  // settle in: a key on a tag
  const ky = SPR.card(t, wt('e2', 15) - .2);
  if (ky > 0) { g().save(); g().translate(20, -1060); g().rotate(Math.sin(t * 3) * .12); g().scale(ky, ky); g().strokeStyle = C.brassD || '#A9782A'; g().strokeStyle = '#A9782A'; g().lineWidth = 10; g().beginPath(); g().arc(0, 0, 26, 0, 6.3); g().moveTo(0, 26); g().lineTo(0, 110); g().moveTo(0, 80); g().lineTo(22, 80); g().moveTo(0, 100); g().lineTo(18, 100); g().stroke(); cut(-60, -80, 70, 46, 8, C.rose, 120, .4, -.2); g().restore(); }
  // the advisor greets a new arrival with a suitcase
  extra(-430, 0, .84, 1, C.lilacD, t, .4); suitcase(-290, 0, .7, C.teal, 130, 0);
  person('colleague', { x: 300, y: 0, s: .98, turn: -.35, gaze: [-.8, -.3], expr: states(t, [[0, 'pleased'], [wt('e2', 4), 'curious'], [wt('e2', 15), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('e2', 0) + .1, 'wave'], [wt('e2', 3), 'present'], [wt('e2', 8), 'rest'], [wt('e2', 14), 'open']]), armR: 'rest', noShadow: true }, t);
  person('student', { x: -90, y: 10, s: .92, turn: .3, gaze: [.7, -.4], expr: states(t, [[0, 'curious'], [wt('e2', 16), 'pleased']]), armL: 'rest', armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 120, 8000, 2400, '#CFC2AA', .4); for (let i = -3; i < 4; i++) { cut(i * 360 - 20, 80, 40, 260, 14, '#8E93A3', 140 + i, 1); blob(i * 360, 80, 34, 34, C.grey, 150 + i, .4, 0); }
  g().strokeStyle = C.navy; g().lineWidth = 14; g().beginPath(); for (let i = -3; i < 3; i++) { const x = i * 360; g().moveTo(x, 100); g().quadraticCurveTo(x + 180, 170, x + 360, 100); } g().stroke();
  return cam;
}

// ───────── 2. the cabin over the clouds: two kinds of marks for a second language, stamps for time abroad, weight with employers
const WIN = { x: 0, y: -930 };
function cabinCam(t) { return handheld(camAt(t, [[TR[1].t0, 0, -110, 1.08], [wt('e3', 6), 0, -100, 1.04], [TR[2].t0 + .3, 20, -110, 1.07]]), t, .6); }
function ovalPath(rx = 110, ry = 150) { const p = new Path2D(); p.roundRect(-rx, -ry, rx * 2, ry * 2, rx); return p; }
function cabinScene(t) {
  const cam = cabinCam(t);
  P.ground(cam, '#E9E4EE', .6); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#E4DEEA', .4);
  // overhead bins and the curved cabin wall
  cut(-4000, -1700, 8000, 260, 30, '#D4CDE0', 200, 1); for (let i = -6; i < 7; i++) cut(i * 300 - 140, -1660, 280, 190, 20, '#DED8E8', 0, .3, 0, 0);
  // oval windows: clouds drift past outside
  for (let i = -1; i < 2; i++) { const x = i * 380 + WIN.x, y = WIN.y; g().save(); g().translate(x, y); const op = ovalPath(); g().save(); g().clip(op); band(-200, -200, 400, 400, C.sky, .2); for (let k = 0; k < 3; k++) cloud(((k * 260 - t * 120 + i * 90) % 780 + 780) % 780 - 390, -40 + k * 70, .6, C.white, 210 + k); g().restore(); g().strokeStyle = '#B9B2C8'; g().lineWidth = 22; g().stroke(op); g().restore(); }
  // a second language: two kinds of marks in two bubbles
  const sl = SPR.card(t, wt('e3', 0) - .2);
  if (sl > 0) for (const [x, kind, col] of [[-370, 0, C.teal], [-150, 1, C.lilacD]]) { g().save(); g().translate(x, -700); g().scale(sl * 1.15, sl * 1.15); blob(0, 0, 84, 52, C.white, 220 + x, .6); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round';
    for (let r = 0; r < 2; r++) { if (!kind) { g().beginPath(); for (let i = 0; i <= 12; i++) { const xx = -54 + i * 9; i ? g().lineTo(xx, -10 + r * 26 + Math.sin(i * 1.3) * 5) : g().moveTo(xx, -10 + r * 26); } g().stroke(); } else for (let i = 0; i < 7; i++) { g().beginPath(); g().arc(-48 + i * 16, -10 + r * 26, 4.5, 0, 6.3); g().fill(); } } g().restore(); }
  // time abroad: stamps land one by one on an open passport
  passport(220, -660, SPR.card(t, wt('e3', 4) - .25) * .9, 1, Math.floor(seg(t, wt('e3', 5), wt('e3', 7) + .4) * 6.99), .06);
  // count heavily: a weight with a passport on it drops onto a tray beside a briefcase
  const wd = SPR.card(t, wt('e3', 9) - .3), land = t > wt('e3', 9);
  if (wd > 0) { g().save(); g().translate(330, lerp(-1300, -420, clamp(wd))); const p = new Path2D(); p.moveTo(-60, 40); p.lineTo(60, 40); p.lineTo(40, -40); p.lineTo(-40, -40); p.closePath(); P.cutPath(p, C.navy, .8, .3); blob(0, -50, 30, 18, C.navyD, 0, .2, 0); passport(0, 4, .3, 0); g().restore(); }
  const bc = SPR.card(t, wt('e3', 11) - .25); if (bc > 0) { g().save(); g().translate(-330, -420); g().scale(bc, bc); cut(-70, -50, 140, 100, 12, '#7A5236', 240, 1); cut(-24, -70, 48, 24, 8, '#5E3A22', 241, .4, 0, 0); check(0, -110, land ? 1 : 0); g().restore(); }
  // the student in a window seat, the advisor across the aisle
  cut(-190, -560, 300, 520, 60, C.navy, 245, 1); cut(-170, -540, 260, 80, 24, C.skyL, 0, .3, 0, 0); cut(-220, -230, 360, 170, 40, '#323F70', 246, 1);
  person('student', { x: -40, y: -60, s: .94, turn: .2, sit: 1, gaze: t < wt('e3', 4) ? [-.6, -.5] : t < wt('e3', 9) ? [.7, -.4] : [-.6, -.2], expr: states(t, [[0, 'curious'], [wt('e3', 6), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e3', 5), 'present'], [wt('e3', 8), 'rest']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  // the seat backs in the near layer
  for (const x of [-520, -40, 440]) { cut(x - 170, 120, 340, 420, 60, C.navy, 250 + x, 1.2); cut(x - 140, 140, 280, 70, 20, C.skyL, 0, .3, 0, 0); cut(x - 60, 280, 120, 90, 12, C.navyD, 0, .3, 0, 0); }
  return cam;
}

// ───────── 3. a split-flap departures board: each row an icon for a role and an icon for the degree it usually asks for
function boardCam(t) { const u = seg(t, TR[2].t0, TR[3].t0 + .3); return handheld({ x: lerp(-30, 30, u), y: lerp(-110, -100, u), z: lerp(1.08, 1.02, u), r: 0 }, t, .6); }   // one slow move, never at rest
function roleIcon(k, x, y) { g().save(); g().translate(x, y);
  if (k === 0) { cut(-22, -30, 44, 58, 6, C.brass, 0, .2, 0, 0); cut(-14, -20, 28, 38, 3, C.white, 0, 0, 0, 0); cut(-10, -38, 20, 12, 4, C.grey, 0, 0, 0, 0); }
  else if (k === 1) { for (const d of [-14, 14]) { blob(d, -16, 12, 12, C.skyL, 0, 0, 0); blob(d, 16, 18, 14, C.skyL, 0, 0, 0); } }
  else if (k === 2) { blob(0, -4, 34, 24, C.white, 0, 0, 0); const tl = new Path2D(); tl.moveTo(-10, 14); tl.lineTo(-20, 32); tl.lineTo(6, 18); P.cutPath(tl, C.white, 0, 0); g().fillStyle = C.navy; for (let i = 0; i < 3; i++) { g().beginPath(); g().arc(-14 + i * 14, -4, 4, 0, 6.3); g().fill(); } }
  else { const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 14 : 32; i ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); P.cutPath(p, C.sun, 0, 0); }
  g().restore(); }
function degIcon(k, x, y) { g().save(); g().translate(x, y);
  if (k === 0) { const p = new Path2D(); p.moveTo(-38, -6); p.lineTo(0, -24); p.lineTo(38, -6); p.lineTo(0, 12); p.closePath(); P.cutPath(p, C.white, 0, 0); cut(-20, 2, 40, 22, 6, C.white, 0, 0, 0, 0); g().strokeStyle = C.sun; g().lineWidth = 4; g().beginPath(); g().moveTo(30, -4); g().lineTo(30, 24); g().stroke(); }
  else { const p = new Path2D(); p.moveTo(-28, -26); p.lineTo(28, -26); p.quadraticCurveTo(32, 12, 0, 34); p.quadraticCurveTo(-32, 12, -28, -26); P.cutPath(p, C.lilac, 0, 0); cut(-28, -30, 56, 10, 4, C.white, 0, 0, 0, 0); }
  g().restore(); }
function boardScene(t) {
  const cam = boardCam(t);
  P.ground(cam, '#DCD6CC', .6); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#D7D0C4', .4); for (let i = -10; i < 10; i++) cut(i * 200, -3200, 6, 3200, 0, '#CBC3B5', 0, 0, 0, 0);
  // the board: four rows, each flips through blank flaps and settles on its word's beat
  cut(-500, -1110, 1000, 640, 18, C.navyD, 300, 1.2);
  const rows = [[0, 0, wt('e4', 0)], [1, 0, wt('e4', 2)], [2, 1, wt('e4', 14)], [3, 1, wt('e4', 16)]];
  rows.forEach(([role, deg, tw], r) => { const y = -1040 + r * 150;
    for (let c = 0; c < 6; c++) { const x = -440 + c * 150, settle = tw + .25 + c * .06, flipping = t > tw - .2 && t < settle, ph = flipping ? (t * 14 + c) % 1 : 0;
      cut(x, y, 130, 120, 8, '#2E3A66', 0, .3, 0, 0); g().fillStyle = 'rgba(0,0,0,.35)'; g().fillRect(x, y + 58, 130, 4);
      if (flipping) { g().save(); g().translate(x + 65, y + 60); g().scale(1, Math.abs(Math.cos(ph * Math.PI))); g().fillStyle = '#3A4A80'; g().fillRect(-65, -60, 130, 60); g().restore(); }
      else if (t >= settle) { if (c === 0) roleIcon(role, x + 65, y + 60); else if (c === 2) degIcon(deg, x + 65, y + 60); else if (c === 4) { g().fillStyle = 'rgba(255,251,241,.55)'; g().fillRect(x + 20, y + 54, 90, 10); } else if (c === 5) blob(x + 65, y + 60, 16, 16, r < 2 ? C.green : C.sun, 0, 0, 0); } }
  });
  // the master's: a hood lifted by the advisor on "a master's"
  const hd = SPR.card(t, wt('e4', 10) - .25);
  if (hd > 0) { g().save(); g().translate(-170, -380); g().scale(hd * 1.6, hd * 1.6); degIcon(1, 0, 0); g().restore(); }
  const bd = SPR.card(t, wt('e4', 8) - .25);
  if (bd > 0) { g().save(); g().translate(170, -380); g().scale(bd * 1.6, bd * 1.6); degIcon(0, 0, 0); g().restore(); }
  person('mentor', { x: -330, y: 30, s: .9, turn: .3, gaze: t < wt('e4', 10) ? [.5, -.8] : [.3, -.4], expr: states(t, [[0, 'neutral'], [wt('e4', 12), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e4', 10), 'raise'], [wt('e4', 17), 'rest']]), noShadow: true }, t);
  person('student', { x: 330, y: 30, s: .92, turn: -.3, gaze: t < wt('e4', 8) ? [-.5, -.8] : [-.3, -.5], expr: states(t, [[0, 'curious'], [wt('e4', 8), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('e4', 8), 'raise'], [wt('e4', 10), 'rest']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 120, 8000, 2400, '#BFB6A6', .4); for (let i = -2; i < 3; i++) suitcase(i * 420 + 60, 200, .9, [C.rose, C.teal, C.lilacD, C.sun, C.navy][(i + 5) % 5], 320 + i, (i + 3) % 3);
  return cam;
}

// ───────── 4. the gate arch: Designated School Officials pass with a citizen's passport or a permanent resident's card
function gateCam(t) { const u = seg(t, TR[3].t0, TR[4].t0 + .3); return handheld({ x: lerp(20, -20, u), y: lerp(-100, -125, u), z: lerp(1.02, 1.09, u), r: 0 }, t, .6); }   // a slow push in, never at rest
function gateScene(t) {
  const cam = gateCam(t);
  P.ground(cam, '#E4E9EE', .6); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#DCE5EB', .4); band(-4000, -40, 8000, 2400, '#C9CFD8', .4);
  // the arch
  cut(-260, -980, 70, 980, 20, C.grey, 400, 1.1); cut(190, -980, 70, 980, 20, C.grey, 401, 1.1); cut(-260, -1040, 520, 90, 30, C.greyD, 402, 1.1);
  const ok = t > wt('e5', 12) - .1; blob(0, -995, 22, 22, ok ? '#7FE0A6' : '#E7B0A8', 0, .2, 0);
  // the badge on a lanyard: designated school official (a shield and a star, no words)
  const bg = SPR.card(t, wt('e5', 6) - .25);
  if (bg > 0) { g().save(); g().translate(-60, -720); g().scale(bg, bg); const sh = new Path2D(); sh.moveTo(-50, -60); sh.lineTo(50, -60); sh.quadraticCurveTo(54, 30, 0, 70); sh.quadraticCurveTo(-54, 30, -50, -60); P.cutPath(sh, C.teal, .8, .2); const st = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 10 : 24; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } st.closePath(); P.cutPath(st, C.brass, 0, 0); g().restore(); }
  // the two documents that open the gate: a passport (citizen) and a resident card (permanent resident)
  passport(-380, -1000, SPR.card(t, wt('e5', 14) - .25) * .8, 0, 0, -.1);
  const rc = SPR.card(t, wt('e5', 17) - .25);
  if (rc > 0) { g().save(); g().translate(380, -1000); g().rotate(.08); g().scale(rc * .85, rc * .85); cut(-90, -58, 180, 116, 12, '#CFE8D6', 410, .8); blob(-46, -4, 26, 30, SKIN[0], 0, .2, 0); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-6, -26, 70, 9); g().fillRect(-6, -4, 56, 9); g().fillRect(-6, 18, 64, 9); cut(-90, -58, 180, 18, 8, C.green, 0, 0, 0, 0); g().restore(); }
  // the advisor walks through the arch
  const wk = eio(seg(t, wt('e5', 9) - .2, wt('e5', 12) + .4));
  person('colleague', { x: lerp(-60, 60, wk), y: 0, s: .96, turn: 0, walk: { ph: t * 9, amt: Math.sin(wk * Math.PI) }, gaze: [0, -.1], expr: states(t, [[0, 'neutral'], [wt('e5', 12), 'pleased']]), armL: 'rest', armR: 'hold', prop: { type: 'paper', hand: 'R' }, noShadow: true }, t);
  person('student', { x: -400, y: 10, s: .9, turn: .4, gaze: [.7, -.5], expr: states(t, [[0, 'curious'], [wt('e5', 18), 'neutral']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e5', 14), 'raise'], [wt('e5', 17), 'rest']]), noShadow: true }, t);
  person('mentor', { x: 400, y: 10, s: .9, turn: -.4, gaze: [-.7, -.5], expr: 'neutral', armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e5', 17), 'raise'], [VEND('e5'), 'rest']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  for (let i = -3; i < 4; i++) { cut(i * 330 - 18, 80, 36, 260, 14, '#8E93A3', 420 + i, 1); blob(i * 330, 80, 30, 30, C.grey, 430 + i, .4, 0); }
  g().strokeStyle = C.teal; g().lineWidth = 14; g().beginPath(); for (let i = -3; i < 3; i++) { const x = i * 330; g().moveTo(x, 100); g().quadraticCurveTo(x + 165, 160, x + 330, 100); } g().stroke();
  return cam;
}

// ───────── 5. the catch: the airfield at dusk; a slim purse; fewer planes land as enrollment falls
function fieldCam(t) { return handheld(camAt(t, [[TR[4].t0, 0, -120, 1.08], [wt('e6', 8), 0, -110, 1.03], [TR[5].t0 + .3, 0, -120, 1.06]]), t, .7); }
function fieldScene(t) {
  const cam = fieldCam(t);
  P.ground(cam, '#3B3A66', .6); layer(g(), cam, W, FY, .6);
  band(-4000, -4000, 8000, 1800, '#3B3A66', .3); band(-4000, -2200, 8000, 900, '#6A4E7E', .3); band(-4000, -1300, 8000, 700, '#C2707A', .3); band(-4000, -600, 8000, 400, '#F0A070', .3);
  for (let i = 0; i < 14; i++) blob((h1(i) - .5) * 3000, -3400 + h1(i * 3) * 1400, 5, 5, '#FFF3C8', 0, 0, 0);
  // planes coming in to land: five at first, then fewer as it falls
  const fall = seg(t, wt('e6', 10) - .2, wt('e6', 13) + .6);
  for (let i = 0; i < 5; i++) { if (i >= Math.round(5 - fall * 3)) continue; const u = ((t * .09 + i * .2) % 1); plane(lerp(1500, -1500, u), -1500 + i * 120 + u * 260, .55, .1, '#EDE6F2'); blob(lerp(1500, -1500, u) - 30, -1500 + i * 120 + u * 260 + 30, 6, 6, '#FF6A5A', 0, 0, 0); }
  layer(g(), cam, W, FY, 1);
  band(-4000, -200, 8000, 2600, C.tarmac, .4); for (let i = -10; i < 10; i++) cut(i * 240, -110, 120, 14, 4, '#E9E1C8', 0, 0, 0, 0);
  for (let i = -8; i < 9; i++) blob(i * 160, -190, 10, 10, i % 2 ? '#7FB8F0' : '#F6D873', 0, 0, 0);
  // the terminal edge at the left with a glowing window
  cut(-700, -900, 360, 700, 10, '#2A2950', 500, 1); cut(-660, -860, 280, 300, 8, '#F4C98A', 501, .2);
  // entry pay is modest: a slim purse with a few coins
  const pu = SPR.card(t, wt('e6', 3) - .25);
  if (pu > 0) { g().save(); g().translate(-200, -860); g().scale(pu, pu); cut(-80, -50, 160, 100, 26, C.rose, 510, 1); cut(-80, -60, 160, 30, 14, '#C25E56', 511, .5); for (let i = 0; i < 2; i++) blob(-20 + i * 40, -78 - i * 10, 20, 18, C.brass, 0, .3, 0); g().restore(); }
  // the shrinking field: a row of office doors on a strip that narrows
  const sk = 1 - .45 * seg(t, wt('e6', 9) - .2, wt('e6', 9) + .8);
  g().save(); g().translate(250, -860); g().scale(sk, sk); cut(-210, -70, 420, 140, 12, '#E6E0EE', 520, .9); for (let i = 0; i < 4; i++) cut(-180 + i * 95, -50, 70, 100, 6, [C.teal, C.sun, C.lilacD, C.rose][i], 0, .3, 0, 0); g().restore();
  person('colleague', { x: -300, y: 0, s: .96, turn: .3, gaze: [.4, -.8], expr: states(t, [[0, 'neutral'], [wt('e6', 4), 'unsure']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e6', 3), 'think']]), noShadow: true }, t);
  person('student', { x: 260, y: 10, s: .92, turn: -.3, gaze: [-.3, -.9], expr: states(t, [[0, 'curious'], [wt('e6', 10), 'unsure']]), armL: states(t, [[0, 'rest'], [wt('e6', 11), 'point'], [wt('e6', 13) + .4, 'rest']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, '#2E3040', .4); cut(-4000, 140, 8000, 30, 0, '#F6D873', 0, .2, 0, 0); for (let i = -3; i < 4; i++) { cut(i * 380 - 60, 180, 120, 160, 10, '#F08A3C', 530 + i, 1); cut(i * 380 - 60, 210, 120, 24, 0, C.white, 0, 0, 0, 0); }
  return cam;
}

// ───────── 6. first steps: a campus lawn under a big tree in the morning; back from abroad, she advises the next group
function lawnCam(t) { return handheld(camAt(t, [[TR[5].t0, 0, -120, 1.1], [wt('e7', 8), -20, -110, 1.04], [DUR, 30, -150, .98]]), t, .6); }
function lawnScene(t) {
  const cam = lawnCam(t);
  P.ground(cam, C.skyL, .6); band(-4000, -3600, 8000, 3600, C.skyL, .35); blob(-380, -2050, 110, 110, '#FFE8A0', 600, .2, .2); cloud(200, -1950, .9, C.white, 601);
  layer(g(), cam, W, FY, .85);
  for (let i = -4; i < 5; i++) cut(i * 420 - 170, -980, 340, 600, 8, i % 2 ? '#E3D2BC' : '#D9C6AE', 610 + i, .5);
  layer(g(), cam, W, FY, 1);
  band(-4000, -400, 8000, 2800, '#A8CF92', .45);
  // the big tree
  cut(500, -1000, 70, 1000, 20, '#7A5236', 620, 1); for (const [x, y, r] of [[400, -1050, 200], [600, -1120, 230], [520, -1300, 200]]) blob(x, y, r, r * .7, (x + y) % 3 ? C.green : C.greenD, 621 + x, .8, .3);
  // the welcome table and the next group's suitcases
  const ng = k => SPR.body(t, wt('e7', 11) - .3 + k * .15);
  for (let k = 0; k < 3; k++) { const s = ng(k); if (s <= 0) continue; const x = 140 + k * 135; extra(x, lerp(40, 0, clamp(s)), .66, k + 3, [C.lilacD, C.sun, C.rose][k], t, -.6); suitcase(x + 60, 0, .45 * Math.min(1, s), [C.navy, C.teal, C.lilacD][k], 640 + k, 0); }
  person('mentor', { x: -400, y: -30, s: .86, turn: .3, gaze: [.6, -.3], expr: states(t, [[0, 'neutral'], [wt('e7', 8), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e7', 8), 'open']]), noShadow: true }, t);
  cut(-570, -230, 340, 30, 10, C.teal, 630, 1); cut(-555, -200, 310, 200, 6, '#24736C', 631, .6); P.sheet(-460, -255, 110, 50, -.05, 1, 632, 2, 1);
  // she comes back with a stickered suitcase on "study abroad", then puts on a peer advisor badge
  const back = SPR.body(t, wt('e7', 2) - .3), bx = lerp(-700, -130, clamp(back));
  suitcase(bx - 110, 0, .62, C.rose, 650, Math.floor(seg(t, wt('e7', 2), wt('e7', 4)) * 6));
  const bd = SPR.card(t, wt('e7', 8) - .25);
  const a = person('student', { x: bx, y: 0, s: .96, turn: t < wt('e7', 5) ? .5 : .35, walk: { ph: t * 9, amt: clamp(1 - Math.abs(back - .5) * 2) }, gaze: t < wt('e7', 10) ? [.6, -.4] : [.8, -.2], expr: states(t, [[0, 'pleased'], [wt('e7', 9), 'curious'], [wt('e7', 12), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('e7', 9), 'present'], [VEND(LAST) + .3, 'wave']]), noShadow: true }, t);
  if (bd > 0) { g().save(); g().translate(a.head[0] + 18, a.head[1] + 150); g().scale(bd * .55, bd * .55); g().strokeStyle = C.teal; g().lineWidth = 6; g().beginPath(); g().moveTo(-40, -90); g().lineTo(0, -10); g().lineTo(40, -90); g().stroke(); cut(-40, -12, 80, 60, 8, C.white, 660, .5); blob(0, 18, 14, 14, C.sun, 0, 0, 0); g().restore(); }
  layer(g(), cam, W, FY, 1.3);
  for (let i = -3; i < 4; i++) blob(i * 380, 260, 260, 150, i % 2 ? '#5E9C6A' : '#6FAE78', 670 + i, 1); P.books(-560, 150, .9, 680, [C.teal, C.sun]); P.mug(560, 150, .9, C.rose, 681);
  return cam;
}

// ───────── the silent opening title: two strips like luggage tags
function openTitle(t) {
  const out = eo(seg(t, VO.e1 - .5, VO.e1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['International education', 420, C.white, C.navy, -.02, 72], ['and study abroad', 540, C.ink, C.sunL, .02, 72]].forEach(([txt, y, ink, bg, rot, sz], i) => {
    const s = SPR.card(t, .12 + i * .16); if (s <= 0) return; const sw = Math.sin(Math.max(0, t - .12 - i * .16) * 5) * .05 * Math.exp(-(t - .12) * 2);
    M.save(); M.translate(540, y); M.rotate(rot + sw); M.scale(s, s); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 110;
    cut(-w / 2, -sz * .78, w, sz * 1.5, 16, bg, 900 + i); M.fillStyle = C.cream; M.beginPath(); M.arc(-w / 2 + 30, 0, 11, 0, 6.3); M.fill();
    M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 14, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { lounge: loungeScene, arrive: arriveScene, cabin: cabinScene, board: boardScene, gate: gateScene, field: fieldScene, lawn: lawnScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'whip') whip(M, A, B, u, 1);
    else if (tr.kind === 'oval') P.shapeIris(M, A, B, u, () => ovalPath(), W / 2, H * .45, .35, 16);
    else if (tr.kind === 'tiles') P.tiles(M, A, B, u, 6, 10, true);
    else if (tr.kind === 'flip') P.flip(M, A, B, u);
    else if (tr.kind === 'roll') P.roll(M, A, B, u);
    else if (tr.kind === 'fold') P.fold(M, A, B, u);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .22); P.grain(M, .2);
  if (!POSTER && t < VO.e1) openTitle(t);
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
  // an opaque panel over the morning sky, so the note never sits on the tree or the people
  M.fillStyle = POSTER ? C.cream : 'rgba(246,238,221,.97)'; M.fillRect(0, y0 - 40, W, 640); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 600, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.navy; M.fillText('PATHWAYS · SERVE', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['International education', y0 + 140, C.white, C.navy, -.03, 70], ['and study abroad', y0 + 258, C.ink, C.sunL, .02, 70]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .76, w, sz * 1.5, 16); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 32px Fraunces'; M.fillStyle = C.ink;
  ['Also: attend a regional event of NAFSA,', 'the field’s main professional association,', 'as a student.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 44));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
for (let i = 0; i < 2; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: 0 });
EV.push({ t: VO.e1 - .5, type: 'title' }, { t: .2, type: 'dive', d: 2.2 });
EV.push({ t: wt('e1', 5) - .25, type: 'flap', pan: -.3 }, { t: wt('e1', 6) - .1, type: 'land', pan: .2 }, { t: wt('e1', 8) - .6, type: 'pull', d: 1.6 }, { t: wt('e1', 13) - .25, type: 'paper', pan: .3 });
EV.push({ t: TR[0].t0, type: 'whip', d: .6 });
EV.push({ t: wt('e2', 4) + .25, type: 'stamp', pan: -.3 }, { t: wt('e2', 5), type: 'stamp', pan: -.3 }, { t: wt('e2', 9) - .25, type: 'land', pan: .3 }); for (let i = 0; i < 4; i++) EV.push({ t: wt('e2', 10) - .1 + i * .12, type: 'tick', pan: .3 }); EV.push({ t: wt('e2', 15) - .2, type: 'ring', pan: 0 });
EV.push({ t: TR[1].t0, type: 'grow', d: .75 });
EV.push({ t: wt('e3', 0) - .2, type: 'bubble', n: 2, pan: -.4 }); for (let i = 0; i < 6; i++) EV.push({ t: wt('e3', 5) + i * (wt('e3', 7) + .4 - wt('e3', 5)) / 7, type: 'stamp', pan: .3 }); EV.push({ t: wt('e3', 9), type: 'drop', pan: .4 }, { t: wt('e3', 11) - .25, type: 'pop', pan: -.4 });
EV.push({ t: TR[2].t0, type: 'flip', pan: 0 });
for (const w of [0, 2, 14, 16]) for (let c = 0; c < 3; c++) EV.push({ t: wt('e4', w) - .2 + c * .1, type: 'tick', pan: -.4 + c * .3 }); EV.push({ t: wt('e4', 8) - .25, type: 'pop', pan: .4 }, { t: wt('e4', 10) - .25, type: 'pop', pan: -.4 });
EV.push({ t: TR[3].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('e5', 6) - .25, type: 'pop', pan: 0 }, { t: wt('e5', 12) - .1, type: 'ding', pan: 0 }, { t: wt('e5', 14) - .25, type: 'land', pan: -.4 }, { t: wt('e5', 17) - .25, type: 'land', pan: .4 });
EV.push({ t: TR[4].t0, type: 'wipe', d: .75, pan: 0 });
EV.push({ t: wt('e6', 3) - .25, type: 'land', pan: -.3 }, { t: wt('e6', 9) - .2, type: 'servo', d: .8, pitch: .8, pan: .3 }, { t: wt('e6', 10), type: 'pull', d: 1.2 });
EV.push({ t: TR[5].t0, type: 'split', d: .8 });
EV.push({ t: wt('e7', 2) - .3, type: 'step', pan: -.4 }, { t: wt('e7', 8) - .25, type: 'pop', pan: -.1 }); for (let k = 0; k < 3; k++) EV.push({ t: wt('e7', 11) - .3 + k * .15, type: 'step', pan: .3 });
EV.push({ t: VEND(LAST) + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
