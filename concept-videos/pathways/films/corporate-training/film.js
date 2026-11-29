// Corporate training and intercultural communication (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// Settings new to the series: a hotel front desk, a training studio (design wall, training room, results), a staff room and a
// video call, a hotel seen from its forecourt, an application sent from a laptop, an interview desk, a big umbrella over many
// workplaces, a campus café. Speech bubbles hold icons or abstract marks, never words. Hotels appear because the entry names
// them; nothing in the pictures is a real hotel or brand, and no cultural imagery is drawn.
// Scene changes: a sideways slide, a laptop screen that opens into the next room, window blinds, a dealt sheet, a scissor-cut
// iris from the degree's seal, a vertical whip, a torn wipe. The title is shown once, in silence, before the first line.
import { clamp, lerp, seg, eio, eo, h1, keys, states, onTwos } from './kit/util.js';
import { camAt, handheld, layer, makeCanvas, whip, tornWipe } from './kit/camera.js';
import { buildChunks, drawCaptionsClean } from './kit/captions.js';
import * as P from './kit/paper.js';

const W = innerWidth, H = innerHeight, FY = 1540;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const M = cv.getContext('2d');
await document.fonts.load('800 80px Fraunces'); await document.fonts.load('600 40px Fraunces');
const DURS = await (await fetch('vo/dur.json')).json(), WORDS = await (await fetch('vo/words.json')).json(), LINES = await (await fetch('vo/lines.json')).json();
const POSTER = new URLSearchParams(location.search).has('poster');
P.init(W, H, FY);
const { cut, blob, band, label, tag, tape, SPR } = P;
const g = () => P.g;

// ───────── timing (the gap before c1 holds the silent title)
const GAP = { c1: 1.5, c2: .4, c3: .45, c4: .45, c5: .45, c6: .45, c7: .5, c8: .45 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const DUR = +(VEND('c8') + 2.7).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'desk', b: 'studio', kind: 'slide', t0: VO.c2 - .45, d: .6 },
  { a: 'studio', b: 'staff', kind: 'screen', t0: VO.c3 - .55, d: .75 },
  { a: 'staff', b: 'hotel', kind: 'blinds', t0: VO.c4 - .5, d: .7 },
  { a: 'hotel', b: 'apply', kind: 'deal', t0: VO.c5 - .5, d: .7 },
  { a: 'apply', b: 'interview', kind: 'scissor', t0: VO.c6 - .5, d: .75 },
  { a: 'interview', b: 'umbrella', kind: 'vwhip', t0: VO.c7 - .45, d: .45 },
  { a: 'umbrella', b: 'cafe', kind: 'torn', t0: VO.c8 - .5, d: .7 },
];
const SCENE_AT = t => { let s = 'desk'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;

// palette: lagoon teal, hibiscus coral, sand, slate navy, mango, palm green, cream, ink
const C = { cream: '#F4EAD5', lagoon: '#2E9C9A', lagoonD: '#1F7472', coral: '#E4664F', coralD: '#B44A38', sand: '#EAD7B0', sandD: '#C8B087', slate: '#33456B', slateD: '#243250',
  mango: '#F3A93B', mangoD: '#C9832A', palm: '#4F9A5E', palmD: '#367245', ink: '#2B2238', white: '#FFFBF1', sky: '#BFE0EA', pink: '#F2B6B0', mint: '#CFE7DC', wood: '#9A6A44', woodD: '#744C2E', lilac: '#C9B8E0' };
const ACC = { R: '#C8402B', T: '#1E7A72', P: '#7E4E8C' };
const CAP = {
  c1: [[3, 3, 5], { 0: ACC.T, 4: ACC.R, 10: ACC.P }],
  c2: [[3, 3, 3, 5], { 1: ACC.T, 4: ACC.P, 5: ACC.P, 6: ACC.R, 10: ACC.T, 13: ACC.R }],
  c3: [[3, 2, 3, 4], { 0: ACC.P, 3: ACC.R, 4: ACC.R, 10: ACC.T, 11: ACC.T }],
  c4: [[2, 4, 2, 3, 3], { 1: ACC.T, 2: ACC.R, 6: ACC.P, 7: ACC.P, 10: ACC.T }],
  c5: [[3, 5, 4, 4], { 1: ACC.R, 2: ACC.R, 5: ACC.T, 11: ACC.T, 15: ACC.P }],
  c6: [[4, 3, 2, 2, 3], { 7: ACC.R, 8: ACC.R, 9: ACC.T, 10: ACC.T, 12: ACC.P, 13: ACC.P }],
  c7: [[2, 2, 3, 4, 4], { 1: ACC.R, 4: ACC.T, 5: ACC.T, 8: ACC.R, 12: ACC.P }],
  c8: [[2, 4, 4, 4, 3], { 1: ACC.T, 4: ACC.R, 5: ACC.R, 9: ACC.P, 11: ACC.T }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
function wall(col, floor) { band(-3500, -2600, 7000, 2600, col, .5); band(-3500, 0, 7000, 2000, floor, .5); g().fillStyle = 'rgba(60,35,15,.12)'; g().fillRect(-3500, 0, 7000, 14); }
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F'];
const HAIR = ['#2A1A14', '#5A3A22', '#1C1310', '#3B3040', '#7A4A2A', '#8E8199', '#2A1A14'];
// staff (paper extras): uniform body, collar, name badge, head with hair; feet at (x, y)
function staff(x, y, s, i, top, t = 0, look = 0, talk = 0) {
  const bob = Math.sin(Math.floor(t * 12) / 12 * 2.4 + i) * 3;
  g().save(); g().translate(x, y + bob); g().scale(s, s);
  blob(0, -150, 96, 150, top, 90 + i, 1); const col = new Path2D(); col.moveTo(-40, -290); col.lineTo(0, -240); col.lineTo(40, -290); col.closePath(); g().fillStyle = C.white; g().fill(col);
  cut(30, -240, 44, 26, 4, C.mango, 91 + i, .3, 0, 0); cut(-32, -318, 64, 40, 14, SKIN[i % 7], 92 + i, .4, 0, 0);
  blob(0, -380, 64, 72, SKIN[i % 7], 93 + i, 1); blob(look * 6, -426, 68, 34, HAIR[i % 7], 94 + i, .5, 0);
  g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 10, -382, 6.5, 0, 6.3); g().arc(20 + look * 10, -382, 6.5, 0, 6.3); g().fill();
  const open = talk > 0 ? (.5 + .5 * Math.sin(onTwos(t) * 22 + i)) * talk : 0;
  if (open > .15) { g().fillStyle = '#5A1E2A'; g().beginPath(); g().ellipse(look * 8, -352, 11, 9 * open + 2, 0, 0, 6.3); g().fill(); }
  else { g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 8, -358, 12, .3, Math.PI - .3); g().stroke(); }
  g().restore();
}
// icon bubbles: what a job needs (a key card, a phone, a suitcase), never words
function iconBubble(x, y, s, icon, k, tail = 1) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); cut(-80, -66, 160, 132, 40, C.white, k, 1);
  const tl = new Path2D(); tl.moveTo(tail * 6, 60); tl.lineTo(tail * 36, 100); tl.lineTo(tail * -26, 60); tl.closePath(); g().fillStyle = C.white; g().fill(tl);
  if (icon === 'key') { cut(-46, -30, 92, 60, 8, C.lagoon, k + 1, .3, 0, 0); cut(-30, -10, 40, 10, 3, C.white, 0, 0, 0, 0); }
  else if (icon === 'phone') { cut(-26, -44, 52, 88, 10, C.slate, k + 1, .3, 0, 0); cut(-18, -32, 36, 56, 4, C.sky, 0, 0, 0, 0); }
  else if (icon === 'case') { cut(-44, -26, 88, 62, 8, C.coral, k + 1, .3, 0, 0); g().strokeStyle = C.coralD; g().lineWidth = 7; g().strokeRect(-16, -42, 32, 18); }
  else if (icon === 'check') { g().strokeStyle = C.palm; g().lineWidth = 12; g().lineCap = 'round'; g().beginPath(); g().moveTo(-30, 0); g().lineTo(-8, 22); g().lineTo(34, -24); g().stroke(); }
  g().restore();
}
function suitcase(x, y, s, col, k) { g().save(); g().translate(x, y); g().scale(s, s); cut(-60, -150, 120, 150, 12, col, k, 1); g().strokeStyle = C.ink; g().lineWidth = 8; g().strokeRect(-20, -176, 40, 26); cut(-60, -110, 120, 12, 2, 'rgba(0,0,0,.15)', 0, 0, 0, 0); g().restore(); }
function palmTree(x, y, s, k) { g().save(); g().translate(x, y); g().scale(s, s); cut(-14, -520, 28, 520, 10, C.woodD, k, .8, .04); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * .55 + Math.sin(onTwos(0) + i + k) * .02; g().save(); g().translate(0, -520); g().rotate(a + Math.PI / 2); const p = new Path2D(); p.moveTo(0, 0); p.quadraticCurveTo(-50, -120, 0, -230); p.quadraticCurveTo(40, -120, 0, 0); P.cutPath(p, i % 2 ? C.palm : C.palmD, .6, .2); g().restore(); } g().restore(); }

// ───────── 0. the hotel front desk: the trainer asks staff what they need to be able to do
function deskCam(t) { return handheld(camAt(t, [[0, 0, -130, 1.14], [VO.c1, 0, -90, 1.08], [wt('c1', 6), 40, -80, 1.04], [TR[0].t0 + .3, 80, -80, 1.06]]), t, .6); }
function deskScene(t) {
  const cam = deskCam(t);
  P.ground(cam, '#EFE2CF', .7); layer(g(), cam, W, FY, 1); wall('#EFE2CF', C.sandD);
  // key-box wall behind the desk: pigeonholes with keys
  cut(-560, -1060, 760, 460, 10, C.woodD, 1, 1.1); for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { cut(-536 + c * 104, -1036 + r * 106, 92, 94, 4, C.wood, 2 + r * 7 + c, .2, 0, 0); if ((r * 7 + c) % 3) cut(-500 + c * 104, -1010 + r * 106, 22, 40, 6, C.mango, 0, 0, 0, 0); }
  // three staff behind the desk, each answering with what the job asks of them
  const icons = ['key', 'phone', 'case'];
  [[-460, 0, C.slate], [-260, 3, C.lagoon], [-60, 5, C.coral]].forEach(([x, i, col], k) => { const at = wt('c1', 4) + k * .3; staff(x, 0, .9, i, col, t, .4, t > at && t < at + .7 ? .8 : 0); iconBubble(x + 40, -560, SPR.card(t, at), icons[k], 10 + k * 3, -1); });
  cut(-620, -190, 700, 46, 10, C.lagoon, 20, 1.2); cut(-600, -148, 660, 148, 6, C.lagoonD, 21, .6); cut(-160, -238, 120, 48, 8, C.mango, 22, .6);
  // the trainer with a clipboard: a line is added for each answer
  const a = person('student', { x: 360, y: 0, s: 1.04, turn: -.4, gaze: [-.8, -.2], expr: states(t, [[0, 'curious'], [wt('c1', 9), 'pleased']]), armL: 'hold', armR: states(t, [[0, 'rest'], [VO.c1 + .2, 'open'], [wt('c1', 4), 'type']]), talk: t > VO.c1 && t < wt('c1', 4) ? .6 : 0, noShadow: true }, t);
  g().save(); g().translate(a.handL[0] - 10, a.handL[1] - 60); g().rotate(-.12); cut(-60, -80, 120, 160, 8, C.woodD, 30, .8); cut(-48, -66, 96, 138, 4, C.white, 31, .2, 0, 0);
  for (let i = 0; i < 3; i++) if (t > wt('c1', 4) + i * .3 + .2) { g().fillStyle = 'rgba(43,34,56,.45)'; g().fillRect(-36, -50 + i * 34, 70, 8); g().strokeStyle = C.palm; g().lineWidth = 5; g().beginPath(); g().moveTo(-40, -36 + i * 34); g().lineTo(-34, -30 + i * 34); g().lineTo(-26, -42 + i * 34); g().stroke(); }
  g().restore();
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 120, 2600, 50, 14, C.slate, 40, 1.2); cut(-1280, 165, 2560, 900, 6, C.slateD, 41, .6);
  suitcase(-700, 130, 1.1, C.coral, 42); suitcase(-540, 130, .9, C.mango, 43); P.plant(-80, 120, 1.05, 44, C.lagoon, C.palm, C.palmD); suitcase(520, 130, 1.0, C.lagoon, 45); P.plant(820, 120, 1.0, 46, C.coral, C.palm, C.palmD);
  return cam;
}

// ───────── 1. the studio: design (sticky notes become a module), deliver (a session at a flip chart), check (a results gauge)
const ST = { design: -560, deliver: 0, check: 560 };
const SCREEN = { x: -560, y: -560 };   // the laptop screen that opens into the next scene
function studioCam(t) { return handheld(camAt(t, [[TR[0].t0, -560, -70, 1.04], [wt('c2', 5) + .2, -540, -70, 1.04], [wt('c2', 6) + .1, 0, -70, 1.04], [wt('c2', 10), 520, -80, 1.04], [VEND('c2') + .1, 520, -80, 1.04], [TR[1].t0 + .3, -560, -100, 1.08]]), t, .6); }
function studioScene(t) {
  const cam = studioCam(t);
  P.ground(cam, '#E6EEF0', .7); layer(g(), cam, W, FY, 1); wall('#E6EEF0', '#BBAE95');
  // design: sticky notes on a board rearrange into a row; the laptop shows module blocks filling
  cut(ST.design - 300, -1060, 520, 360, 10, C.white, 100, 1.1);
  for (let i = 0; i < 8; i++) { const u = eio(seg(t, wt('c2', 1) + i * .06, wt('c2', 1) + .6 + i * .06)), x0 = ST.design - 250 + h1(i) * 380, y0 = -1020 + h1(i + 9) * 230, x1 = ST.design - 260 + (i % 4) * 116, y1 = -1000 + Math.floor(i / 4) * 140;
    cut(lerp(x0, x1, u), lerp(y0, y1, u), 90, 90, 4, [C.mango, C.pink, C.sky, C.mint][i % 4], 101 + i, .5, (1 - u) * (h1(i + 3) - .5) * .4); }
  cut(SCREEN.x - 170, -680, 340, 220, 12, C.ink, 110, 1); cut(SCREEN.x - 150, -664, 300, 188, 6, C.sky, 111, .3); cut(SCREEN.x - 210, -462, 420, 22, 8, '#8C8C9C', 112, .6);
  const mf = clamp((t - wt('c2', 4)) / .8); for (let i = 0; i < 4; i++) cut(SCREEN.x - 130 + i * 68, -640, 56, 140 * clamp(mf * 4 - i), 6, [C.lagoon, C.coral, C.mango, C.palm][i], 0, 0, 0, 0);
  person('student', { x: keys(t, [[0, ST.design + 230], [wt('c2', 5), ST.design + 230], [wt('c2', 6) + .2, ST.deliver + 250], [wt('c2', 9), ST.deliver + 250], [wt('c2', 10), ST.check - 200]]), y: 0, s: 1.04,
    turn: (t > wt('c2', 5) && t < wt('c2', 6) + .2) || (t > wt('c2', 9) && t < wt('c2', 10)) ? .85 : t < wt('c2', 5) ? -.4 : -.3,
    walk: (t > wt('c2', 5) && t < wt('c2', 6) + .2) || (t > wt('c2', 9) && t < wt('c2', 10)) ? { ph: t * 9, amt: 1 } : null,
    gaze: [-.7, -.3], expr: 'pleased', armL: states(t, [[0, 'rest'], [wt('c2', 1), 'point'], [wt('c2', 5), 'rest'], [wt('c2', 7), 'present'], [wt('c2', 9), 'rest']]), armR: 'rest', talk: t > wt('c2', 6) && t < wt('c2', 9) ? .6 : 0, noShadow: true }, t);
  // deliver: a flip chart and two seated staff
  cut(ST.deliver - 160, -900, 260, 330, 6, C.white, 120, 1.1); cut(ST.deliver - 40, -570, 16, 570, 4, C.woodD, 121, .4, 0, 0);
  for (let i = 0; i < 4; i++) { const f = clamp((t - wt('c2', 7)) * 3 - i); if (f > 0) cut(ST.deliver - 130, -860 + i * 64, 190 * f * (i % 2 ? .7 : 1), 14, 4, [C.coral, C.lagoon][i % 2], 0, 0, 0, 0); }
  staff(ST.deliver - 130, 0, .76, 1, C.mango, t, .5); staff(ST.deliver + 40, 0, .76, 4, C.palm, t, .5);
  // check: a gauge whose needle swings up on "worked"
  const gs = SPR.card(t, wt('c2', 10) - .2), nd = SPR.body(t, wt('c2', 13) - .1);
  if (gs > 0) { g().save(); g().translate(ST.check + 60, -760); g().scale(gs, gs); cut(-180, -180, 360, 220, 12, C.white, 130, 1.1);
    [C.pink, C.mango, C.palm].forEach((c, i) => { g().strokeStyle = c; g().lineWidth = 34; g().beginPath(); g().arc(0, 10, 120, Math.PI + i * Math.PI / 3 + .04, Math.PI + (i + 1) * Math.PI / 3 - .04); g().stroke(); });
    g().save(); g().translate(0, 10); g().rotate(-Math.PI / 2 - 1.1 + nd * 1.8); cut(-6, -110, 12, 110, 4, C.ink, 131, .4, 0, 0); g().restore(); blob(0, 10, 16, 16, C.ink, 132, .3, 0); g().restore(); }
  layer(g(), cam, W, FY, 1.3);
  cut(-1400, 110, 2800, 50, 14, C.coral, 140, 1.2); cut(-1380, 155, 2760, 900, 6, C.coralD, 141, .6);
  P.mug(-760, 110, .9, C.lagoon, 142); P.books(-300, 110, .85, 143, [C.slate, C.mango]); P.plant(250, 110, 1.05, 144, C.slate, C.palm, C.palmD); P.mug(700, 110, .9, C.mango, 145); P.books(1000, 110, .85, 146, [C.lagoon, C.coral]);
  return cam;
}

// ───────── 2. the staff room: a workplace English class, then a colleague with a suitcase meets a team on a video call
function staffCam(t) { return handheld(camAt(t, [[TR[1].t0, -260, -80, 1.06], [wt('c3', 5), -240, -70, 1.04], [wt('c3', 7) + .1, 260, -80, 1.04], [TR[2].t0 + .3, 300, -90, 1.08]]), t, .6); }
function staffScene(t) {
  const cam = staffCam(t);
  P.ground(cam, '#F1E6DA', .7); layer(g(), cam, W, FY, 1); wall('#F1E6DA', C.wood);
  // class: phrase cards on a board (lines only) and staff around a table
  cut(-620, -1040, 560, 360, 10, C.palmD, 200, 1.1); for (let i = 0; i < 4; i++) { const s = SPR.card(t, wt('c3', 3) - .2 + i * .1); if (s > 0) { g().save(); g().translate(-470 + (i % 2) * 270, -960 + Math.floor(i / 2) * 150); g().scale(s, s); cut(-110, -50, 220, 100, 6, C.white, 201 + i, .6); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-80, -16, 150, 10); g().fillRect(-80, 8, 100, 10); g().restore(); } }
  staff(-560, 0, .78, 0, C.slate, t, .4, t > wt('c3', 3) && t < wt('c3', 5) ? .7 : 0); staff(-380, 0, .78, 2, C.lagoon, t, .4); staff(-200, 0, .78, 6, C.mango, t, .3);
  cut(-640, -150, 560, 36, 10, C.sand, 210, 1.1); cut(-620, -118, 520, 118, 6, C.sandD, 211, .6);
  // video call: a screen with a grid of six faces; the colleague arrives with a suitcase
  const vs = SPR.card(t, wt('c3', 6) - .2);
  if (vs > 0) { g().save(); g().translate(360, -840); g().scale(vs, vs); cut(-260, -170, 520, 340, 14, C.ink, 220, 1.1);
    for (let i = 0; i < 6; i++) { const x = -230 + (i % 3) * 156, y = -146 + Math.floor(i / 3) * 152; cut(x, y, 148, 142, 6, [C.sky, C.mint, C.pink, C.lilac, '#F3DFA8', C.sky][i], 0, 0, 0, 0); blob(x + 74, y + 60, 30, 32, SKIN[(i + 2) % 7], 221 + i, .2, 0); blob(x + 74, y + 126, 50, 30, [C.coral, C.slate, C.palm, C.mango, C.lagoon, C.coral][i], 227 + i, .2, 0); }
    g().restore(); }
  const mv = t > wt('c3', 6) && t < wt('c3', 8) + .2;
  person('colleague', { x: keys(t, [[0, 900], [wt('c3', 6), 900], [wt('c3', 8) + .2, 300]]), y: 0, s: 1.02, turn: mv ? -.85 : -.1, walk: mv ? { ph: t * 8, amt: 1 } : null, gaze: [.3, -.7], expr: states(t, [[0, 'curious'], [wt('c3', 10), 'pleased']]), armL: 'hold', armR: states(t, [[0, 'rest'], [wt('c3', 10), 'wave']]), noShadow: true }, t);
  suitcase(keys(t, [[0, 990], [wt('c3', 6), 990], [wt('c3', 8) + .2, 390]]), 0, .9, C.coral, 240);
  person('student', { x: -10, y: 0, s: 1.02, turn: -.3, gaze: [-.8, -.2], expr: 'pleased', armL: states(t, [[0, 'rest'], [wt('c3', 3), 'present'], [wt('c3', 6), 'rest']]), armR: 'rest', talk: t < wt('c3', 5) ? .6 : 0, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-900, 250, 6, 400, 1.1, C.lagoon, C.lagoonD, 250);
  return cam;
}

// ───────── 3. in Hawaiʻi: a hotel forecourt, guests arriving, the trainer and staff at the entrance
function hotelCam(t) { return handheld(camAt(t, [[TR[2].t0, 0, -260, 1.0], [VO.c4 + .5, 0, -200, .96], [wt('c4', 10), 60, -140, 1.0], [TR[3].t0 + .3, 80, -140, 1.04]]), t, .7); }
function hotelScene(t) {
  const cam = hotelCam(t);
  P.ground(cam, '#BFE0EA', .4); layer(g(), cam, W, FY, .8); band(-3500, -3000, 7000, 3000, '#BFE0EA', .3);
  blob(-500, -1300, 140, 60, C.white, 300, 0, .1); blob(560, -1420, 180, 70, C.white, 301, 0, .1);
  // the hotel: floors of balconies
  cut(-520, -1600, 1040, 1600, 10, C.sand, 302, 1.2);
  for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) { const x = -470 + c * 196, y = -1540 + r * 190; cut(x, y, 160, 120, 6, C.sky, 303 + r * 5 + c, .2, 0, 0); cut(x - 6, y + 120, 172, 16, 4, C.white, 0, .2, 0, 0); }
  layer(g(), cam, W, FY, 1);
  cut(-300, -360, 600, 360, 8, C.lagoon, 340, 1.1); cut(-260, -330, 520, 330, 6, '#FFF4DC', 341, .3); cut(-340, -400, 680, 50, 10, C.coral, 342, 1);
  palmTree(-450, 0, 1.0, 350); palmTree(470, 0, 1.1, 351);
  // guests and their cases arrive; staff greet
  const ar = eo(seg(t, wt('c4', 5) - .3, wt('c4', 7) + .3));
  staff(lerp(-1000, -480, ar), 0, .8, 1, C.pink, t, .5); suitcase(lerp(-880, -360, ar), 0, .85, C.mango, 360); staff(lerp(-1200, -620, ar), 0, .78, 5, C.lilac, t, .5);
  staff(180, 0, .8, 3, C.slate, t, -.4); staff(360, 0, .8, 0, C.slate, t, -.5);
  person('student', { x: -80, y: 0, s: 1.04, turn: -.1, gaze: [-.4, -.2], expr: 'pleased', armL: states(t, [[0, 'rest'], [wt('c4', 2), 'wave'], [wt('c4', 6), 'rest']]), armR: states(t, [[0, 'rest'], [wt('c4', 10), 'open']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 6; i++) blob(-1100 + i * 440, 230, 230, 120, i % 2 ? C.palm : C.palmD, 370 + i, 1.2);
  cut(-1500, 250, 3000, 900, 6, '#E3CFA2', 380, .6); suitcase(520, 260, 1.15, C.lagoon, 381); suitcase(680, 260, .95, C.coral, 382);
  return cam;
}

// ───────── 4. applying: the degree goes into the application and it is sent; the extra certificate stays on the shelf
function applyCam(t) { return handheld(camAt(t, [[TR[3].t0, -40, -90, 1.1], [wt('c5', 7), -20, -70, 1.04], [TR[4].t0 + .3, -60, -90, 1.12]]), t, 1.2); }
const SEAL = { x: -170, y: -820 };   // the seal on the degree, where the next scene is cut open
function applyScene(t) {
  const cam = applyCam(t);
  P.ground(cam, '#EAE6F2', .7); layer(g(), cam, W, FY, 1); wall('#EAE6F2', '#B9AE98');
  // the degree, framed on the wall, with a gold seal
  const dg = SPR.card(t, wt('c5', 1) - .25);
  if (dg > 0) { g().save(); g().translate(-260, -860); g().scale(dg, dg); cut(-170, -130, 340, 260, 8, C.woodD, 400); cut(-150, -110, 300, 220, 6, C.white, 401, .3); for (let i = 0; i < 3; i++) { g().fillStyle = 'rgba(43,34,56,.3)'; g().fillRect(-110, -70 + i * 34, 220 - i * 40, 9); } blob(90, 60, 34, 34, C.mango, 402, .5, 0); g().restore(); }
  // a shelf with further certificates, which are not needed: they stay put and dim
  cut(240, -760, 420, 24, 6, C.woodD, 410, 1); for (let i = 0; i < 3; i++) { g().save(); g().translate(310 + i * 130, -830); g().rotate((i - 1) * .06); g().globalAlpha = 1 - .5 * clamp((t - wt('c5', 12)) / .6); cut(-50, -64, 100, 128, 6, '#FFF4DA', 411 + i, .6); blob(20, 30, 16, 16, C.lilac, 414 + i, .2, 0); g().restore(); }
  // the application on the laptop; on "apply" it folds into an envelope and flies out of frame
  person('student', { x: -300, y: -6, s: 1.02, sit: 1, turn: .35, noShadow: true, gaze: [.7, .3], expr: states(t, [[0, 'curious'], [wt('c5', 11), 'pleased']]), armL: 'type', armR: states(t, [[0, 'type'], [wt('c5', 11), 'raise'], [wt('c5', 13), 'type']]) }, t);
  cut(-140, -380, 300, 190, 10, C.ink, 420, 1); cut(-124, -364, 268, 158, 6, '#FFF8E8', 421, .3); cut(-180, -192, 380, 18, 6, '#8C8C9C', 422, .5);
  const fl = clamp((t - wt('c5', 11)) / .9);
  for (let i = 0; i < 4; i++) cut(-100, -340 + i * 34, 200 * clamp((t - wt('c5', 5)) * 2 - i) * (i % 2 ? .7 : 1), 10, 3, 'rgba(43,34,56,.4)', 0, 0, 0, 0);
  if (fl > 0 && fl < 1) { g().save(); g().translate(lerp(10, 700, eo(fl)), lerp(-300, -1100, eo(fl))); g().rotate(-.3 * fl); cut(-70, -44, 140, 88, 6, C.white, 430, .8); g().strokeStyle = C.sandD; g().lineWidth = 4; g().beginPath(); g().moveTo(-68, -42); g().lineTo(0, 8); g().lineTo(68, -42); g().stroke(); g().restore(); }
  cut(-560, -190, 900, 40, 10, C.slate, 440, 1.1); cut(-540, -154, 860, 154, 6, C.slateD, 441, .6);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 120, 2600, 50, 14, C.mango, 450, 1.2); cut(-1280, 165, 2560, 900, 6, C.mangoD, 451, .6);
  P.plant(-700, 120, 1.05, 452, C.lagoon, C.palm, C.palmD); P.mug(-100, 120, .9, C.coral, 453); P.books(420, 120, .9, 454, [C.slate, C.lagoon, C.pink]); P.plant(900, 120, 1.0, 455, C.coral, C.palm, C.palmD);
  return cam;
}

// ───────── 5. the interview: analyze needs (a magnifier), design instruction (a plan), evaluate results (a chart), in the employer's terms
function interCam(t) { return handheld(camAt(t, [[TR[4].t0, 0, -90, 1.1], [wt('c6', 7), 0, -70, 1.04], [TR[5].t0 + .2, 30, -80, 1.08]]), t, .7); }
function interScene(t) {
  const cam = interCam(t);
  P.ground(cam, '#E4ECE6', .7); layer(g(), cam, W, FY, 1); wall('#E4ECE6', C.sandD);
  windowCity(-640, -1080);
  const cards = [[7, -330, 'mag'], [9, 0, 'plan'], [12, 330, 'chart']];
  cards.forEach(([wi, x, ic], i) => { const s = SPR.card(t, wt('c6', wi) - .2); if (s <= 0) return; g().save(); g().translate(x, -840); g().rotate((i - 1) * .04); g().scale(s, s); cut(-130, -130, 260, 260, 14, [C.sky, C.white, C.mint][i], 500 + i);
    if (ic === 'mag') { g().strokeStyle = C.slate; g().lineWidth = 16; g().beginPath(); g().arc(-16, -16, 52, 0, 6.3); g().stroke(); g().lineCap = 'round'; g().lineWidth = 22; g().beginPath(); g().moveTo(22, 22); g().lineTo(70, 70); g().stroke(); g().fillStyle = 'rgba(255,255,255,.6)'; g().beginPath(); g().arc(-30, -30, 14, 0, 6.3); g().fill(); }
    else if (ic === 'plan') { for (let k = 0; k < 3; k++) { cut(-90, -80 + k * 60, 44, 44, 8, [C.coral, C.mango, C.lagoon][k], 0, 0, 0, 0); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-30, -66 + k * 60, 110 - k * 20, 12); } P.pencil(40, 80, -.5, .6, C.mango); }
    else { for (let k = 0; k < 4; k++) cut(-90 + k * 50, 70 - (k + 1) * 34, 36, (k + 1) * 34, 4, C.palm, 0, 0, 0, 0); g().strokeStyle = C.coral; g().lineWidth = 8; g().lineCap = 'round'; g().beginPath(); g().moveTo(-90, 40); g().lineTo(-30, 0); g().lineTo(20, 10); g().lineTo(90, -70); g().stroke(); }
    g().restore(); });
  person('student', { x: -300, y: -6, s: 1.02, sit: 1, turn: .35, noShadow: true, gaze: [.7, -.1], expr: states(t, [[0, 'curious'], [wt('c6', 12), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('c6', 7), 'present'], [wt('c6', 13) + .3, 'rest']]), talk: t > wt('c6', 7) ? .5 : 0 }, t);
  person('colleague', { x: 330, y: -6, s: 1.02, sit: 1, turn: -.35, noShadow: true, gaze: [-.7, -.2], expr: states(t, [[0, 'neutral'], [wt('c6', 13), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [VO.c6, 'open'], [wt('c6', 6), 'rest']]), prop: { type: 'tablet', hand: 'L', color: C.slate }, talk: t > VO.c6 && t < wt('c6', 6) ? .6 : 0 }, t);
  cut(-500, -165, 1000, 36, 10, C.woodD, 510, 1.1); cut(-480, -132, 960, 132, 6, C.wood, 511, .6); P.mug(80, -165, .7, C.coral, 512);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 120, 2600, 50, 14, C.lagoon, 520, 1.2); cut(-1280, 165, 2560, 900, 6, C.lagoonD, 521, .6);
  P.books(-720, 120, .9, 522, [C.coral, C.mango, C.slate]); P.plant(-60, 120, 1.05, 523, C.mango, C.palm, C.palmD); P.books(640, 120, .85, 524, [C.palm, C.pink]);
  return cam;
}
function windowCity(x, y) { cut(x, y, 300, 400, 8, C.slate, 530, 1); cut(x + 16, y + 16, 268, 368, 4, C.sky, 531, .2); for (let i = 0; i < 4; i++) cut(x + 30 + i * 64, y + 380 - 120 - h1(i) * 140, 52, 120 + h1(i) * 140, 2, ['#9FB6C8', '#8AA4B8'][i % 2], 0, 0, 0, 0); }

// ───────── 6. the catch: one big umbrella of workplace training over many kinds of work; language work is one small corner of it
function umbCam(t) { return handheld(camAt(t, [[TR[5].t0, 0, -160, 1.06], [wt('c7', 7), 0, -150, 1.0], [wt('c7', 12), 40, -130, 1.04], [TR[6].t0 + .3, 80, -120, 1.08]]), t, .8); }
function umbScene(t) {
  const cam = umbCam(t);
  P.ground(cam, '#F2E9DC', .7); layer(g(), cam, W, FY, 1); wall('#F2E9DC', '#B9AE98');
  // the growth arrow rises on "growth"
  const ga = SPR.card(t, wt('c7', 6) - .2);
  if (ga > 0) { g().save(); g().translate(-360, -1000); g().scale(ga, ga); const p = new Path2D(); p.moveTo(-90, 60); p.lineTo(30, -40); p.lineTo(10, -60); p.lineTo(90, -80); p.lineTo(70, 0); p.lineTo(50, -20); p.lineTo(-70, 80); p.closePath(); P.cutPath(p, C.palm, 1, .2); g().restore(); }
  // the umbrella opens on "covers"
  const op = SPR.card(t, wt('c7', 7) - .15);
  g().save(); g().translate(0, -760); cut(-8, 0, 16, 580, 6, C.ink, 600, .6, 0, 0);
  if (op <= 0) { const p = new Path2D(); p.moveTo(-30, 0); p.lineTo(0, -60); p.lineTo(30, 0); p.lineTo(8, 300); p.lineTo(-8, 300); p.closePath(); g().save(); g().translate(0, 280); g().scale(1, -1); g().translate(0, 280); P.cutPath(p, C.coral, .8, .2); g().restore(); }
  if (op > 0) { g().scale(op, op); for (let i = 0; i < 6; i++) { const a0 = Math.PI + i * Math.PI / 6, a1 = a0 + Math.PI / 6, p = new Path2D(); p.moveTo(0, 0); p.arc(0, 0, 450, a0, a1); p.closePath(); P.cutPath(p, i % 2 ? C.coral : C.mango, 1, .25); } }
  g().restore();
  // the kinds of work underneath (icons): hospital, bank, airline, hotel, office; and the small language-work bubble
  const ic = [[-400, 'cross', C.white], [-200, 'bank', C.sand], [0, 'plane', C.sky], [200, 'bed', C.pink], [400, 'office', C.mint]];
  ic.forEach(([x, k, bg], i) => { const s = SPR.card(t, VO.c7 + .1 + i * .07); if (s <= 0) return; g().save(); g().translate(x, -580); g().scale(s * .95, s * .95); cut(-90, -90, 180, 180, 14, bg, 610 + i);
    g().fillStyle = C.ink;
    if (k === 'cross') { g().fillStyle = C.coral; g().fillRect(-16, -54, 32, 108); g().fillRect(-54, -16, 108, 32); }
    else if (k === 'bank') { g().beginPath(); g().moveTo(-60, -20); g().lineTo(0, -60); g().lineTo(60, -20); g().fill(); for (let c = 0; c < 4; c++) g().fillRect(-50 + c * 30, -10, 14, 56); g().fillRect(-62, 50, 124, 10); }
    else if (k === 'plane') { g().fillStyle = C.slate; g().beginPath(); g().ellipse(0, 0, 70, 14, -.4, 0, 6.3); g().fill(); g().beginPath(); g().moveTo(-10, 0); g().lineTo(-40, 46); g().lineTo(10, 0); g().fill(); g().beginPath(); g().moveTo(0, -4); g().lineTo(20, -50); g().lineTo(30, -10); g().fill(); }
    else if (k === 'bed') { cut(-64, -6, 128, 40, 6, C.coralD, 0, 0, 0, 0); cut(-64, -40, 40, 34, 10, C.white, 0, 0, 0, 0); cut(-70, 34, 12, 26, 2, C.ink, 0, 0, 0, 0); cut(58, 34, 12, 26, 2, C.ink, 0, 0, 0, 0); }
    else { cut(-56, -46, 112, 72, 8, C.ink, 0, 0, 0, 0); cut(-48, -38, 96, 56, 4, C.sky, 0, 0, 0, 0); cut(-70, 30, 140, 12, 4, '#8C8C9C', 0, 0, 0, 0); }
    g().restore(); });
  // language work: a small bubble at the edge, ringed on "language work specifically"
  const lb = SPR.card(t, wt('c7', 12) - .2), rg = clamp((t - wt('c7', 12)) / .6);
  if (lb > 0) { g().save(); g().translate(470, -340); g().scale(lb * .7, lb * .7); cut(-70, -44, 140, 88, 40, C.white, 630); g().strokeStyle = C.lagoon; g().lineWidth = 7; g().lineCap = 'round'; for (let i = 0; i < 3; i++) { g().beginPath(); g().moveTo(-44 + i * 32, 0); g().quadraticCurveTo(-32 + i * 32, -12, -20 + i * 32, 0); g().stroke(); } g().restore(); }
  if (rg > 0) { g().strokeStyle = C.coral; g().lineWidth = 8; g().beginPath(); g().ellipse(470, -340, 80, 64, 0, -Math.PI / 2, -Math.PI / 2 + rg * 6.3); g().stroke(); }
  person('student', { x: -300, y: 0, s: 1.02, turn: .3, gaze: [.4, -.8], expr: states(t, [[0, 'curious'], [wt('c7', 12), 'unsure']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('c7', 7), 'raise'], [wt('c7', 11), 'think']]), noShadow: true }, t);
  person('mentor', { x: 260, y: 0, s: 1.0, turn: -.3, gaze: [.6, -.5], expr: 'neutral', armL: 'rest', armR: states(t, [[0, 'rest'], [wt('c7', 12), 'point']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-800, 240, 5, 400, 1.1, C.slate, C.slateD, 640);
  return cam;
}

// ───────── 7. first steps at a campus café: a needs analysis with a co-worker, then a short session plan in three parts
function cafeCam(t) { return handheld(camAt(t, [[TR[6].t0, -60, -70, 1.1], [wt('c8', 9), -40, -60, 1.04], [wt('c8', 11), 180, -70, 1.04], [DUR, 160, -80, .98]]), t, .6); }
function cafeScene(t) {
  const cam = cafeCam(t);
  P.ground(cam, '#F3E4CF', .7); layer(g(), cam, W, FY, 1); wall('#F3E4CF', C.wood);
  // café: a menu board with abstract lines, cups on a shelf, a counter
  cut(-480, -1060, 520, 340, 10, C.ink, 700, 1.1); for (let i = 0; i < 5; i++) { g().fillStyle = 'rgba(255,250,235,.7)'; g().fillRect(-440, -1020 + i * 60, 300 - (i % 2) * 80, 12); g().fillRect(-60, -1020 + i * 60, 60, 12); }
  cut(-480, -640, 520, 20, 6, C.woodD, 701, .8); for (let i = 0; i < 5; i++) P.mug(-430 + i * 100, -640, .6, [C.coral, C.lagoon, C.mango, C.palm, C.pink][i], 702 + i);
  staff(-240, -4, .86, 4, C.palm, t, .5, t > wt('c8', 4) && t < wt('c8', 9) ? .7 : 0);
  cut(-500, -180, 520, 40, 10, C.coral, 710, 1.1); cut(-480, -144, 480, 144, 6, C.coralD, 711, .6);
  iconBubble(-160, -640, SPR.card(t, wt('c8', 5)), 'case', 712, -1);
  // the session plan: three cards in order, then a check on "it"
  [0, 1, 2].forEach(i => { const s = SPR.card(t, wt('c8', 11) - .1 + i * .15); if (s <= 0) return; g().save(); g().translate(220 + i * 190, -860 + (i % 2) * 30); g().rotate((i - 1) * .05); g().scale(s, s); cut(-80, -100, 160, 200, 10, [C.sky, '#F3DFA8', C.mint][i], 720 + i); blob(0, -50, 28, 28, [C.lagoon, C.mango, C.palm][i], 723 + i, .2, 0); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-50, 10, 100, 10); g().fillRect(-50, 36, 70, 10); g().restore(); });
  if (t > wt('c8', 16) - .1) iconBubble(640, -560, SPR.card(t, wt('c8', 16) - .1), 'check', 730, -1);
  const mv = t > wt('c8', 9) && t < wt('c8', 11);
  const a = person('student', { x: keys(t, [[0, 140], [wt('c8', 9), 140], [wt('c8', 11), 380]]), y: 0, s: 1.04, turn: mv ? .85 : t < wt('c8', 9) ? -.35 : -.1, walk: mv ? { ph: t * 8, amt: 1 } : null,
    gaze: t < wt('c8', 9) ? [-.8, -.1] : [.4, -.8], expr: states(t, [[0, 'curious'], [wt('c8', 13), 'pleased']]), armL: t < wt('c8', 9) ? 'hold' : 'rest', armR: states(t, [[0, 'type'], [wt('c8', 9), 'rest'], [wt('c8', 12), 'present'], [VEND('c8') + .3, 'wave']]), noShadow: true }, t);
  if (t < wt('c8', 9)) { g().save(); g().translate(a.handL[0] - 10, a.handL[1] - 50); g().rotate(.1); cut(-50, -66, 100, 132, 6, C.white, 740, .6); for (let i = 0; i < 3; i++) if (t > wt('c8', 4) + i * .3) { g().fillStyle = 'rgba(43,34,56,.45)'; g().fillRect(-34, -44 + i * 30, 66, 8); } g().restore(); }
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 110, 2600, 50, 14, C.lagoon, 750, 1.2); cut(-1280, 155, 2560, 900, 6, C.lagoonD, 751, .6);
  P.mug(-560, 110, .9, C.mango, 752); P.plant(-60, 110, 1.05, 753, C.coral, C.palm, C.palmD); P.books(500, 110, .9, 754, [C.slate, C.mango, C.coral]); P.mug(880, 110, .9, C.coral, 755);
  return cam;
}

// ───────── the silent opening title: strips slide in from opposite sides on a key card, then slide back out
function openTitle(t) {
  const out = eo(seg(t, VO.c1 - .55, VO.c1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); P.use(M);
  [['Corporate training', 400, C.lagoonD, C.white, -.02, -1, 96], ['and intercultural', 540, C.ink, C.mango, .02, 1, 80], ['communication', 660, C.ink, C.mango, -.015, -1, 80]].forEach(([txt, y, ink, bg, rot, side, sz], i) => {
    const s = SPR.text(t, .12 + i * .1), x = 540 + side * ((1 - s) * 900 + out * 1100);
    M.save(); M.translate(x, y); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 64;
    cut(-w / 2, -sz * .7, w, sz * 1.32, 6, bg, 800 + i); label(txt, 0, 4, sz, ink); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { desk: deskScene, studio: studioScene, staff: staffScene, hotel: hotelScene, apply: applyScene, interview: interScene, umbrella: umbScene, cafe: cafeScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function screenPath() { const p = new Path2D(); p.roundRect(-150, -94, 300, 188, 6); return p; }
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'slide') P.slide(M, A, B, u, 1);
    else if (tr.kind === 'screen') { const c = studioCam(tr.t0); P.shapeIris(M, A, B, u, screenPath, (SCREEN.x - c.x) * c.z + W / 2, (SCREEN.y - 10 - c.y) * c.z + FY, c.z, 8); }
    else if (tr.kind === 'blinds') P.blinds(M, A, B, u, 10);
    else if (tr.kind === 'deal') P.deal(M, A, B, u, -1);
    else if (tr.kind === 'scissor') { const c = applyCam(tr.t0); P.scissorIris(M, A, B, u, (SEAL.x - c.x) * c.z + W / 2, (SEAL.y - c.y) * c.z + FY, 30); }
    else if (tr.kind === 'vwhip') whip(M, A, B, u, 1, true);
    else if (tr.kind === 'torn') tornWipe(M, A, B, u, 47);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M); P.grain(M, .2);
  if (!POSTER && t < VO.c1) openTitle(t);
  const te = POSTER ? 1 : eo(seg(t, VEND('c8') + .3, VEND('c8') + .9));
  P.QA.capDrawn = 0;
  if (te < .2 && !POSTER) {
    const c = drawCaptionsClean(M, t, CHUNKS, { y: CAPY, qa: capQA }); P.QA.capDrawn = capQA.drawn;
    if (c) P.QA.cap = { ...P.capRect(M, c, 504, CAPY), text: c.text };
  }
  if (te > 0) title(te);
}
function title(a) {
  M.save(); M.globalAlpha = a; M.setTransform(1, 0, 0, 1, 0, 0);
  const k = POSTER ? 1 : SPR.text(a * .6, 0), y0 = 260;
  M.fillStyle = POSTER ? '#F4EAD5' : 'rgba(244,234,213,.92)'; M.fillRect(0, y0 - 40, W, 560); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 520, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.lagoonD; M.fillText('PATHWAYS · TEACH', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Corporate training', y0 + 140, C.lagoonD, C.white, -.03, 92], ['and intercultural', y0 + 285, C.ink, C.mango, .02, 76], ['communication', y0 + 405, C.ink, C.mango, -.015, 76]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 64;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.fillRect(-w / 2, -sz * .72, w, sz * 1.36); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
EV.push({ t: .12, type: 'toss', pan: -.4 }, { t: .22, type: 'toss', pan: .4 }, { t: .32, type: 'toss', pan: -.4 }, { t: VO.c1 - .55, type: 'whip', d: .4 });
for (let k = 0; k < 3; k++) EV.push({ t: wt('c1', 4) + k * .3, type: 'pop', pan: -.5 + k * .2 }, { t: wt('c1', 4) + k * .3 + .2, type: 'tick', pan: .4 });
EV.push({ t: TR[0].t0, type: 'whip', d: .6 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('c2', 1) + i * .12, type: 'paper', pan: -.3 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('c2', 4) + i * .2, type: 'dot', i, n: 4, pan: -.3 });
for (let k = 0; k < 4; k++) { EV.push({ t: wt('c2', 5) + k * .24, type: 'step', pan: -.2 + k * .1 }); EV.push({ t: wt('c2', 9) + k * .24, type: 'step', pan: .1 + k * .1 }); }
EV.push({ t: wt('c2', 7), type: 'pencil', d: 1.0, pan: 0 }, { t: wt('c2', 10) - .2, type: 'pop', pan: .4 }, { t: wt('c2', 13) - .1, type: 'ding', pan: .4 });
EV.push({ t: TR[1].t0, type: 'zoom', pan: -.3 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('c3', 3) - .2 + i * .1, type: 'pop', pan: -.4 });
EV.push({ t: wt('c3', 6) - .2, type: 'ring', pan: .3 });
for (let k = 0; k < 5; k++) EV.push({ t: wt('c3', 6) + k * .24, type: 'step', pan: .6 - k * .1 });
EV.push({ t: TR[2].t0, type: 'wipe', d: .7, pan: 0 });
for (let k = 0; k < 5; k++) EV.push({ t: wt('c4', 5) - .3 + k * .24, type: 'step', pan: -.5 + k * .1 });
EV.push({ t: wt('c4', 2), type: 'pop', pan: 0 });
EV.push({ t: TR[3].t0, type: 'flap', pan: 0 });
EV.push({ t: wt('c5', 1) - .25, type: 'land', pan: -.3 }, { t: wt('c5', 5), type: 'pencil', d: 1.0, pan: 0 }, { t: wt('c5', 11), type: 'toss', pan: .5 }, { t: wt('c5', 11) + .1, type: 'lift', pan: .5 });
EV.push({ t: TR[4].t0, type: 'snip', pan: -.2 }, { t: TR[4].t0 + .2, type: 'snip', pan: 0 });
for (const wi of [7, 9, 12]) EV.push({ t: wt('c6', wi) - .2, type: 'pop', pan: (wi - 9) * .15 });
EV.push({ t: TR[5].t0, type: 'whip', d: .45 });
EV.push({ t: wt('c7', 6) - .2, type: 'lift', pan: -.3 }, { t: wt('c7', 7) - .15, type: 'grow', d: .4, pan: 0 });
for (let i = 0; i < 5; i++) EV.push({ t: VO.c7 + .1 + i * .07, type: 'dot', i, n: 5, pan: -.4 + i * .2 });
EV.push({ t: wt('c7', 12) - .2, type: 'pop', pan: .5 }, { t: wt('c7', 12), type: 'pencil', d: .6, pan: .5 });
EV.push({ t: TR[6].t0, type: 'tear', d: .7, pan: 0 });
EV.push({ t: wt('c8', 4), type: 'pencil', d: 1.0, pan: -.2 }, { t: wt('c8', 5), type: 'pop', pan: -.3 });
for (let k = 0; k < 4; k++) EV.push({ t: wt('c8', 9) + k * .24, type: 'step', pan: -.2 + k * .1 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('c8', 11) - .1 + i * .15, type: 'land', pan: .1 + i * .15 });
EV.push({ t: wt('c8', 16) - .1, type: 'ding', pan: .4 });
EV.push({ t: VEND('c8') + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
