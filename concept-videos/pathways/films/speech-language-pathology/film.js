// Speech-language pathology (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a pop-up book lying open on a walnut desk. Every place in the film is a spread of the book whose pieces stand up from
// the gutter as the page arrives: three buildings for schools, hospitals and clinics; a clinic room; a play corner; a trellis
// of two growing vines; a staircase of credentials; a narrow door and a calendar for the catch; a puzzle and two doors for
// the first steps. Clients are drawn with dignity, as people taking part (a child plays and talks, an adult does an exercise
// and smiles); speech is drawn only as abstract marks, never invented words, and no sign of any real country or agency (no
// red cross: the hospital carries a plain heart).
// Scene changes, in this order: a page turn, falling strips, an iris shaped like a speech bubble, a card flip, a crumple, a
// push through a door. The title is shown in silence first; the end title's note sits on an opaque panel, and the doors behind
// it are folded down before the title fades in.
import { clamp, lerp, seg, eio, eo, h1, states, onTwos } from './kit/util.js';
import { handheld, layer, makeCanvas, pageTurn } from './kit/camera.js';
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

const GAP = { s1: 1.2, s2: .15, s3: .15, s4: .15, s5: .15, s6: .15, s7: .15 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 's7';
const DUR = +(VEND(LAST) + 2.2).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'desk', b: 'clinic', kind: 'turn', t0: VO.s2 - .5, d: .8 },
  { a: 'clinic', b: 'play', kind: 'strips', t0: VO.s3 - .5, d: .75 },
  { a: 'play', b: 'vines', kind: 'bubble', t0: VO.s4 - .5, d: .75 },
  { a: 'vines', b: 'stairs', kind: 'flip', t0: VO.s5 - .5, d: .7 },
  { a: 'stairs', b: 'catch', kind: 'crumple', t0: VO.s6 - .5, d: .8 },
  { a: 'catch', b: 'start', kind: 'zoom', t0: VO.s7 - .5, d: .75 },
];
const SCENE_AT = t => { let s = 'desk'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
// pieces stand up from the gutter when their page arrives
const rise = (id, t) => (d = 0) => SPR.card(t, span(id)[0] + .25 + d);
const CAPY = 400;

const C = { desk: '#5A3A28', deskL: '#6E4A34', page: '#FBF4E4', pageS: '#E9DFC8', floorP: '#EFE4CC', ink: '#2B2238', white: '#FFFBF1',
  sun: '#F2B53A', sunD: '#C98A1E', sky: '#BFDCEB', blue: '#5B8DC9', blueD: '#3A6699', teal: '#2C8B83', tealD: '#1E6660', coral: '#E57A5E', coralD: '#B9543E',
  plum: '#7E4E8C', plumL: '#CDB6DA', leaf: '#5E9C5A', leafD: '#3F7A44', rose: '#E9A0A8', grey: '#9AA0B5', slate: '#6E7690', wood: '#A87148', woodD: '#6E4428', mint: '#CFEADF' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[3, 3, 3, 3], { 2: ACC.T, 5: ACC.P, 6: ACC.T, 7: ACC.P, 8: ACC.T, 10: ACC.P }],
  s2: [[3, 3, 3, 3, 5], { 1: ACC.T, 6: ACC.P, 13: ACC.T, 15: ACC.T, 16: ACC.T }],
  s3: [[2, 3, 3, 4, 3, 4], { 0: ACC.T, 4: ACC.T, 9: ACC.P, 11: ACC.R, 12: ACC.R }],
  s4: [[3, 3, 3, 4], { 2: ACC.T, 4: ACC.P, 9: ACC.T }],
  s5: [[4, 2, 4, 3, 4, 3], { 3: ACC.P, 4: ACC.P, 9: ACC.T, 11: ACC.P, 15: ACC.R, 16: ACC.R }],
  s6: [[2, 5, 2, 4], { 1: ACC.R, 2: ACC.R, 7: ACC.R, 10: ACC.R }],
  s7: [[2, 5, 4, 2, 3, 4], { 4: ACC.T, 6: ACC.T, 12: ACC.P, 15: ACC.B, 18: ACC.B }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F'];
const HAIR = ['#2A1A14', '#5A3A22', '#1C1310', '#3B3040', '#7A4A2A', '#B8B2BE', '#2A1A14'];
function extra(x, y, s, i, top, t = 0, look = 0) {
  const bob = Math.sin(Math.floor(t * 12) / 12 * 2.4 + i) * 3;
  g().save(); g().translate(x, y + bob); g().scale(s, s);
  blob(0, -150, 94, 150, top, 90 + i, 1); cut(-30, -318, 60, 40, 14, SKIN[i % 7], 92 + i, .4, 0, 0);
  blob(0, -380, 62, 70, SKIN[i % 7], 93 + i, 1); blob(look * 6, -426, 66, 34, HAIR[i % 7], 94 + i, .5, 0);
  g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 10, -382, 6.5, 0, 6.3); g().arc(20 + look * 10, -382, 6.5, 0, 6.3); g().fill();
  g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 8, -358, 12, .3, Math.PI - .3); g().stroke();
  g().restore();
}
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else if (kind === 'tick') { for (let i = 0; i < ww / 20; i++) g().fillRect(x + i * 20, yy - 10 + (i % 3) * 4, 6, 18 - (i % 3) * 4); }
    else if (kind === 'loop') { for (let i = 0; i < ww / 24; i++) { g().beginPath(); g().arc(x + i * 24 + 8, yy, 7, 0, 5.2); g().stroke(); } }
    else if (kind === 'scribble') { g().beginPath(); for (let i = 0; i <= 30; i++) { const xx = x + ww * i / 30; const yy2 = yy + Math.sin(i * 2.7 + r) * 12 + Math.cos(i * 1.3) * 6; i ? g().lineTo(xx, yy2) : g().moveTo(xx, yy2); } g().stroke(); }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
function bubble(x, y, s, kind, col = C.white, flip = 1, ink) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s * flip, s); blob(0, 0, 90, 56, col, 7, .7); const tl = new Path2D(); tl.moveTo(-30, 40); tl.lineTo(-60, 86); tl.lineTo(6, 48); P.cutPath(tl, col, .3, 0); g().scale(flip, 1); marks(kind, -58, -12, 116, 2, ink); g().restore(); }
const bubblePath = () => { const p = new Path2D(); p.ellipse(0, 0, 90, 56, 0, 0, 6.2832); p.moveTo(-30, 40); p.lineTo(-60, 86); p.lineTo(6, 48); return p; };
function card(x, y, s, col, k, draw, rot = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); cut(-90, -80, 180, 160, 12, col, k, .8); draw(); g().restore(); }
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function heart(x, y, s, col = C.coral) { g().save(); g().translate(x, y); g().scale(s, s); const p = new Path2D(); p.moveTo(0, 24); p.bezierCurveTo(-50, -10, -26, -50, 0, -22); p.bezierCurveTo(26, -50, 50, -10, 0, 24); P.cutPath(p, col, .3, 0); g().restore(); }
// a pop-up piece: drawn standing on the gutter (y = 0 at its base), scaled up from flat as k goes 0 → 1
function pop(k, x, base, draw) { if (k <= 0) return; g().save(); g().translate(x, base); g().scale(1, Math.min(1.08, k)); draw(); g().restore(); }

// the open book on the desk; the upper page is the wall, the lower page the floor; page edges at the sides
function book(cam, t, wall, floor, open = 1) {
  P.ground(cam, C.desk, .5); layer(g(), cam, W, FY, 1);
  for (let i = 0; i < 8; i++) cut(-1600 + i * 420, -3000, 8, 6000, 0, 'rgba(40,20,10,.25)', 0, 0, 0, 0);
  // page edges (the stack of pages under the open spread)
  for (let i = 4; i > 0; i--) { cut(-540 - i * 6, -1430 + i * 4, 1080 + i * 12, 1880, 8, i % 2 ? C.pageS : '#F3EAD6', 10 + i, .6, 0, 0); }
  cut(-540, -1430, 1080, 1430 * open + 10, 10, wall, 20, .8); tex2(-540, -1430, 1080, 1430);
  cut(-540, 0, 1080, 450, 10, floor, 21, .8);
  // the gutter
  const gr = g().createLinearGradient(0, -40, 0, 40); gr.addColorStop(0, 'rgba(60,40,20,0)'); gr.addColorStop(.5, 'rgba(60,40,20,.28)'); gr.addColorStop(1, 'rgba(60,40,20,0)'); g().fillStyle = gr; g().fillRect(-540, -40, 1080, 80);
}
function tex2(x, y, w, h) { P.tex(x, y, w, h, .35); }
function deskNear(cam, t, k) {
  layer(g(), cam, W, FY, 1.3);
  // near layer on the desk: a pencil cup, a mug, a ribbon bookmark
  cut(-640, 180, 140, 170, 20, C.teal, k, 1.1); for (let i = 0; i < 3; i++) { g().save(); g().translate(-600 + i * 30, 190); g().rotate(-.2 + i * .2); cut(-8, -150, 16, 150, 4, [C.sun, C.coral, C.blue][i], k + 1 + i, .6); g().restore(); }
  P.mug(560, 300, 1.1, C.coral, k + 5); cut(-40, 300, 30, 260, 4, ACC.R, k + 6, .6);
}

// ───────── 0. the book opens: schools, hospitals and clinics stand up; five kinds of disorder as five icons
const deskCam = glide('desk', [0, -150, .96], [0, -125, 1.04]);
const ICONS = [
  (x, y) => { g().strokeStyle = C.ink; g().lineWidth = 7; g().lineCap = 'round'; for (let i = 0; i < 3; i++) { g().beginPath(); g().arc(x - 30, y, 16 + i * 16, -.7, .7); g().stroke(); } blob(x - 40, y, 10, 14, C.coral, 0, 0, 0); },        // speech
  (x, y) => { g().save(); g().translate(x, y); g().scale(.5, .5); blob(0, 0, 90, 56, C.white, 0, .3); marks('loop', -58, -12, 116, 2, C.plum); g().restore(); },                                                     // language
  (x, y) => { g().strokeStyle = C.teal; g().lineWidth = 8; g().lineCap = 'round'; g().beginPath(); for (let i = 0; i <= 20; i++) { const xx = x - 50 + i * 5; i ? g().lineTo(xx, y + Math.sin(i * .9) * 22 * Math.sin(i / 20 * Math.PI)) : g().moveTo(xx, y); } g().stroke(); }, // voice
  (x, y) => { g().strokeStyle = C.blue; g().lineWidth = 12; g().lineCap = 'round'; g().beginPath(); g().moveTo(x - 50, y + 10); g().bezierCurveTo(x - 20, y - 30, x + 20, y + 30, x + 50, y - 10); g().stroke(); },         // fluency
  (x, y) => { cut(x - 26, y - 34, 52, 64, 10, 'rgba(191,220,235,.9)', 0, .3, 0, 0); cut(x - 22, y - 6, 44, 32, 8, C.blue, 0, 0, 0, 0); },                                                                  // swallowing
];
function deskScene(t) {
  const cam = deskCam(t), open = POSTER ? 1 : eo(seg(t, .15, .9));
  book(cam, t, '#E8F1F4', C.floorP, open);
  g().save(); g().beginPath(); g().rect(-540, -1430, 1080, 1880); g().clip();
  // sky on the wall page, clouds drifting
  for (let i = 0; i < 3; i++) blob(-380 + ((i * 360 + t * 20) % 1080) - 100, -1100 + i * 90, 110, 34, C.white, 30 + i, .3, 0);
  // the three buildings: a school (bell), a hospital (plain heart), a clinic (round window)
  const r = rise('desk', t);
  pop(r(0), -330, 0, () => { cut(-140, -420, 280, 420, 8, C.sun, 40, 1); const rf = new Path2D(); rf.moveTo(-160, -420); rf.lineTo(0, -520); rf.lineTo(160, -420); rf.closePath(); P.cutPath(rf, C.coralD, .6, .2); blob(0, -470, 22, 24, C.sunD, 41, .2, 0); for (let i = 0; i < 4; i++) cut(-110 + (i % 2) * 140, -370 + Math.floor(i / 2) * 120, 80, 70, 6, C.white, 42 + i, .3); cut(-30, -110, 60, 110, 6, C.woodD, 46, .3); });
  pop(r(.15), 0, 0, () => { cut(-130, -560, 260, 560, 8, C.white, 50, 1); cut(-130, -560, 260, 40, 6, C.blue, 51, .3); blob(0, -470, 44, 44, C.white, 52, .2, 0); heart(0, -470, .9); for (let i = 0; i < 6; i++) cut(-100 + (i % 2) * 130, -390 + Math.floor(i / 2) * 110, 70, 70, 6, C.sky, 53 + i, .3); cut(-40, -130, 80, 130, 6, C.blueD, 59, .3); });
  pop(r(.3), 330, 0, () => { cut(-130, -380, 260, 380, 30, C.teal, 60, 1); blob(0, -270, 60, 60, C.mint, 61, .3, 0); cut(-35, -130, 70, 130, 30, C.tealD, 62, .3); });
  // the five icons, one on each word
  [6, 7, 8, 9, 11].forEach((w, i) => { const s = SPR.card(t, wt('s1', w) - .2); if (s <= 0) return; const x = -400 + i * 200, y = -900 + (i % 2) * 70; g().save(); g().translate(x, y); g().scale(s * .8, s * .8); blob(0, 0, 76, 76, C.white, 70 + i, .6, 0); ICONS[i](0, 0); g().restore(); });
  g().restore();
  person('student', { x: -200, y: 120, s: .86, turn: .2, gaze: t < wt('s1', 5) ? [.4, -.7] : [-.2, -.9], expr: states(t, [[0, 'curious'], [wt('s1', 9), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s1', 6), 'point'], [wt('s1', 10), 'rest']]), noShadow: true }, t);
  person('mentor', { x: 230, y: 120, s: .9, turn: -.25, gaze: [-.4, -.5], expr: states(t, [[0, 'neutral'], [wt('s1', 3), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s1', 3), 'open'], [wt('s1', 8), 'rest']]), armR: 'rest', noShadow: true }, t);
  deskNear(cam, t, 80);
  return cam;
}

// ───────── 1. the clinic room: an evaluation with a child and with an adult; a decision; a plan of therapy
const clinicCam = glide('clinic', [20, -120, 1.07], [-20, -115, 1.02]);
function clinicScene(t) {
  const cam = clinicCam(t); book(cam, t, C.mint, '#E6D8BC');
  g().save(); g().beginPath(); g().rect(-540, -1430, 1080, 1880); g().clip();
  const r = rise('clinic', t);
  // a window and a shelf of toys stand up from the wall page
  pop(r(0), -330, -620, () => { cut(-150, -330, 300, 300, 12, C.wood, 100, .9); cut(-134, -314, 268, 268, 8, C.sky, 101, .2); blob(60, -230, 36, 36, '#FFE3A0', 102, .2, 0); });
  pop(r(.1), 330, -560, () => { cut(-170, -24, 340, 24, 6, C.woodD, 110, .6); for (let i = 0; i < 4; i++) cut(-150 + i * 80, -84, 60, 60, 8, [C.coral, C.sun, C.blue, C.leaf][i], 111 + i, .4); cut(-170, -224, 340, 24, 6, C.woodD, 116, .6); blob(-90, -270, 40, 40, C.coral, 117, .4, 0); cut(10, -300, 70, 76, 8, C.plum, 118, .4); });
  // decide: a scale weighs, then settles; a plan card with three steps and a check
  const dk = SPR.card(t, wt('s2', 6) - .2); if (dk > 0) { const sw = Math.sin((t - wt('s2', 6)) * 4) * .2 * Math.exp(-(t - wt('s2', 6)) * 1.2); g().save(); g().translate(-20, -880); g().scale(dk * .8, dk * .8); cut(-6, 0, 12, 110, 3, C.woodD, 120, .4); g().rotate(sw); cut(-120, -6, 240, 12, 4, C.sunD, 121, .4); blob(-110, 30, 40, 14, C.sun, 122, .3, 0); blob(110, 30, 40, 14, C.sun, 123, .3, 0); g().restore(); }
  card(240, -880, SPR.card(t, wt('s2', 13) - .25) * .7, C.white, 130, () => { for (let i = 0; i < 3; i++) { blob(-50, -40 + i * 40, 12, 12, [C.coral, C.teal, C.plum][i], 0, .2, 0); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-28, -46 + i * 40, 90 - (i % 2) * 24, 10); } });
  check(320, -960, SPR.card(t, wt('s2', 15) + .1) * .7);
  // the table: the clinician with picture cards; a child, then an adult client, each doing the task
  const ad = t > wt('s2', 4) - .3, kid = SPR.body(t, span('clinic')[0] + .2);
  person('mentor', { x: -330, y: 130, s: .86, sit: 1, turn: .4, gaze: ad ? [.8, -.1] : [.8, .2], talk: t > wt('s2', 13) && t < VEND('s2') ? (Math.sin(t * 18) * .5 + .5) * .5 : 0, expr: states(t, [[0, 'pleased'], [wt('s2', 6), 'curious'], [wt('s2', 12), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'present'], [wt('s2', 7), 'think'], [wt('s2', 12), 'open']]), noShadow: true }, t);
  P.child(lerp(520, 120, clamp(kid)), 130, 1.0, SKIN[4], C.sun, 3, t, -.5);
  person('colleague', { x: lerp(700, 380, clamp(SPR.body(t, wt('s2', 4) - .4))), y: 130, s: .9, turn: -.35, gaze: [-.7, .1], talk: t > wt('s2', 12) && t < wt('s2', 16) ? (Math.sin(t * 16) * .5 + .5) * .5 : 0, expr: states(t, [[0, 'neutral'], [wt('s2', 6), 'curious'], [wt('s2', 14), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s2', 14), 'wave']]), armR: 'rest', noShadow: true }, t);
  cut(-460, 30, 760, 30, 10, C.woodD, 140, 1.1); cut(-440, 60, 720, 90, 6, C.wood, 141, .6);
  for (let i = 0; i < 3; i++) { const fl = SPR.card(t, wt('s2', 1) + i * .18); if (fl <= 0) continue; g().save(); g().translate(-150 + i * 110, 10); g().rotate((i - 1) * .12); g().scale(fl, fl); cut(-40, -50, 80, 100, 8, C.white, 150 + i, .5); if (i === 0) blob(0, -6, 22, 22, C.coral, 0, 0, 0); else if (i === 1) { cut(-18, -24, 36, 44, 8, C.sky, 0, 0, 0, 0); } else blob(0, -6, 26, 20, C.leaf, 0, 0, 0); g().restore(); }
  g().restore();
  deskNear(cam, t, 160);
  return cam;
}

// ───────── 2. the play corner: a child talks in two kinds of marks; a frosted glass blurs them into a scribble; the bilingual clinician sees two languages
const BUB = { x: 160, y: -760 };
const playCam = glide('play', [-25, -112, 1.03], [25, -125, 1.08]);
function playScene(t) {
  const cam = playCam(t); book(cam, t, '#FCE6C8', '#EAD3B0');
  g().save(); g().beginPath(); g().rect(-540, -1430, 1080, 1880); g().clip();
  const r = rise('play', t);
  pop(r(0), -380, -480, () => { for (let i = 0; i < 6; i++) cut(-100 + (i % 3) * 70, -70 - Math.floor(i / 3) * 70, 64, 64, 6, [C.coral, C.sun, C.blue, C.leaf, C.plum, C.teal][i], 200 + i, .5); });
  pop(r(.1), 330, -620, () => { cut(-160, -260, 320, 260, 12, C.white, 210, .8); for (let i = 0; i < 3; i++) blob(-90 + i * 90, -150, 34, 34, [C.coral, C.sun, C.blue][i], 211 + i, .3, 0); });
  // the child's two bubbles: loops for one language, ticks for the other
  const on = t > VO.s3 - .1, k = on ? Math.floor((t - VO.s3) * 1.6) % 2 : 0;
  const b1 = SPR.card(t, wt('s3', 5) - .3), b2 = SPR.card(t, wt('s3', 7) - .2);
  const fog = clamp(seg(t, wt('s3', 10) - .2, wt('s3', 11)) - seg(t, wt('s3', 17), wt('s3', 18) + .3));
  bubble(BUB.x - 110, BUB.y, b1 * .8, 'loop', C.white, -1, C.coralD); bubble(BUB.x + 120, BUB.y - 40, b2 * .8, 'tick', C.white, 1, C.blueD);
  // the frosted glass slides over the bubbles: through it they look like a scribble (the child is unchanged)
  if (fog > 0) { const gx = lerp(560, BUB.x, eio(fog)); g().save(); g().translate(gx, BUB.y - 20); g().globalAlpha = Math.min(1, fog * 1.5); cut(-260, -110, 520, 220, 30, 'rgba(236,240,246,.92)', 220, .6); marks('scribble', -200, -30, 400, 3, 'rgba(90,92,112,.6)', 30); g().restore(); }
  // the clinician lifts the glass away and holds up a card with both kinds of marks side by side
  const tw = SPR.card(t, wt('s3', 17) + .1); if (tw > 0) card(-280, -980, tw * .7, C.white, 230, () => { blob(-40, -10, 44, 30, '#FFF1E6', 0, .2, 0); blob(40, 10, 44, 30, '#E6EEFA', 0, .2, 0); marks('loop', -70, -14, 60, 1, C.coralD); marks('tick', 12, 12, 60, 1, C.blueD); }, -.04);
  g().restore();
  P.child(120, 120, 1.05, SKIN[1], C.teal, 5, t, .4);
  person('student', { x: -280, y: 120, s: .88, sit: .4, turn: .35, gaze: [.7, -.4], expr: states(t, [[0, 'pleased'], [wt('s3', 10), 'curious'], [wt('s3', 17), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s3', 2), 'open'], [wt('s3', 16), 'raise']]), noShadow: true }, t);
  // the child's mouth moves while the bubbles appear
  deskNear(cam, t, 240);
  void k;
  return cam;
}

// ───────── 3. two vines on a trellis: normal bilingual development; a difference is ticked, apart from a disorder
const vinesCam = glide('vines', [20, -125, 1.08], [-20, -115, 1.03]);
function vinesScene(t) {
  const cam = vinesCam(t); book(cam, t, '#E7F2DC', '#DCCDAA');
  g().save(); g().beginPath(); g().rect(-540, -1430, 1080, 1880); g().clip();
  const r = rise('vines', t), gr = seg(t, wt('s4', 2) - .3, wt('s4', 5) + .5);
  pop(r(0), -60, 0, () => { for (let i = 0; i < 4; i++) cut(-250 + i * 160, -1000, 14, 1000, 4, C.woodD, 300 + i, .5); for (let j = 0; j < 5; j++) cut(-270, -220 - j * 190, 500, 10, 3, C.wood, 305 + j, .3);
    // two vines climbing side by side, leaves opening in turn
    for (const [x0, col, ph] of [[-170, C.coral, 0], [50, C.blue, 1.3]]) { g().strokeStyle = C.leafD; g().lineWidth = 9; g().lineCap = 'round'; g().beginPath(); const h = 980 * gr; for (let y = 0; y <= h; y += 20) { const x = x0 + Math.sin(y / 90 + ph) * 40; y ? g().lineTo(x, -y) : g().moveTo(x, 0); } g().stroke();
      for (let k = 1; k < 9; k++) { const y = k * 110; if (y > h) break; const x = x0 + Math.sin(y / 90 + ph) * 40; blob(x + (k % 2 ? 30 : -30), -y, 26, 16, C.leaf, 310 + k, .3, 0); if (k % 3 === 0) blob(x, -y - 10, 14, 14, col, 320 + k, .2, 0); } } });
  // two cards: two languages side by side (a difference) is ticked
  card(-370, -980, SPR.card(t, wt('s4', 9) - .25) * .66, C.white, 330, () => { blob(-34, -10, 40, 28, '#FFF1E6', 0, .2, 0); blob(34, 12, 40, 28, '#E6EEFA', 0, .2, 0); marks('loop', -62, -14, 50, 1, C.coralD); marks('tick', 12, 12, 50, 1, C.blueD); });
  check(-300, -1050, SPR.card(t, wt('s4', 9) + .3) * .7);
  g().restore();
  person('student', { x: 330, y: 120, s: .88, turn: -.35, gaze: t < wt('s4', 8) ? [-.6, -.8] : [-.9, -.6], expr: states(t, [[0, 'curious'], [wt('s4', 9), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s4', 8), 'point']]), armR: 'hold', prop: { type: 'book', hand: 'R', color: C.teal }, noShadow: true }, t);
  P.child(-400, 120, .95, SKIN[1], C.teal, 5, t, .5); P.child(-250, 120, .9, SKIN[6], C.coral, 6, t, .3);
  deskNear(cam, t, 340);
  return cam;
}

// ───────── 4. a staircase of credentials: an accredited master's, a state license, 400 supervised hours
const stairsCam = glide('stairs', [-30, -115, 1.02], [30, -135, 1.07]);
function stairsScene(t) {
  const cam = stairsCam(t); book(cam, t, '#EEE6F5', '#E2D6BC');
  g().save(); g().beginPath(); g().rect(-540, -1430, 1080, 1880); g().clip();
  const r = rise('stairs', t), steps = [[-300, 220, wt('s5', 4)], [0, 440, wt('s5', 9)], [300, 660, wt('s5', 16)]];
  steps.forEach(([x, h, tw], i) => pop(r(i * .12), x, 0, () => { cut(-150, -h, 300, h, 8, [C.plumL, '#D9C6E6', '#E6D8F0'][i], 400 + i, 1); cut(-150, -h, 300, 24, 6, C.plum, 410 + i, .4); }));
  // the credentials appear above their steps
  card(-300, -440 - 20, SPR.card(t, steps[0][2] - .25) * .62, C.white, 420, () => { cut(-70, -24, 140, 48, 24, '#FFF6DE', 0, .3, 0, 0); cut(-10, -26, 20, 52, 3, ACC.R, 0, 0, 0, 0); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; blob(46 + Math.cos(a) * 18, 46 + Math.sin(a) * 18, 9, 9, C.sun, 0, 0, 0); } blob(46, 46, 18, 18, C.sunD, 0, 0, 0); });
  card(0, -660 - 20, SPR.card(t, steps[1][2] - .25) * .62, C.white, 421, () => { cut(-66, -46, 132, 92, 10, C.mint, 0, .2, 0, 0); blob(-30, -6, 20, 22, SKIN[3], 0, 0, 0); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(4, -18, 46, 8); g().fillRect(4, 2, 36, 8); blob(40, 28, 14, 14, C.teal, 0, 0, 0); });
  // 400 hours: a clock whose ring of small dots fills
  const hr = seg(t, wt('s5', 16) - .2, VEND('s5') + .3), hs = SPR.card(t, wt('s5', 15) - .2);
  if (hs > 0) { g().save(); g().translate(-250, -940); g().scale(hs * .8, hs * .8); blob(0, 0, 110, 110, C.white, 430, .7, 0); for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + i / 40 * 6.283; blob(Math.cos(a) * 86, Math.sin(a) * 86, 6, 6, i < hr * 40 ? C.plum : '#E6DDEA', 0, 0, 0); } g().strokeStyle = C.ink; g().lineWidth = 7; g().lineCap = 'round'; const a = t * 3; g().beginPath(); g().moveTo(0, 0); g().lineTo(Math.cos(a) * 60, Math.sin(a) * 60); g().stroke(); g().beginPath(); g().moveTo(0, 0); g().lineTo(0, -40); g().stroke(); g().restore(); }
  g().restore();
  // she climbs one step per credential (her feet on the step tops)
  const lv = t < steps[0][2] ? 0 : t < steps[1][2] ? 1 : t < steps[2][2] ? 2 : 3, prog = SPR.body(t, [0, steps[0][2], steps[1][2], steps[2][2]][lv] - .1);
  const fromX = [-520, -300, 0, 300][Math.max(0, lv - 1)], toX = [-520, -300, 0, 300][lv], fromY = [120, -220, -440, -660][Math.max(0, lv - 1)], toY = [120, -220, -440, -660][lv];
  const px = lv ? lerp(fromX, toX, clamp(prog)) : -480, py = lv ? lerp(fromY, toY, clamp(prog)) - Math.sin(clamp(prog) * Math.PI) * 60 : 120;
  person('student', { x: lv ? px + 40 : px, y: py, s: .7, turn: .4, gaze: [.6, -.5], expr: states(t, [[0, 'curious'], [steps[2][2], 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [steps[2][2], 'raise']]), noShadow: true }, t);
  deskNear(cam, t, 440);
  return cam;
}

// ───────── 5. the catch: a calendar of two more years, a narrow admissions door, two placement chairs for four
const DOOR = { x: 300, y: -330 };
const catchCam = glide('catch', [25, -118, 1.07], [-25, -112, 1.02], .7);
function catchScene(t) {
  const cam = catchCam(t); book(cam, t, '#DCE2EC', '#D6CCB6');
  g().save(); g().beginPath(); g().rect(-540, -1430, 1080, 1880); g().clip();
  const r = rise('catch', t);
  // two years: a calendar whose pages flip
  pop(r(0), -280, -700, () => { cut(-160, -300, 320, 300, 10, C.white, 500, .8); cut(-160, -300, 320, 56, 8, C.coral, 501, .3); const fl = seg(t, wt('s6', 2) - .2, wt('s6', 6) + .3); for (let i = 0; i < 12; i++) cut(-140 + (i % 4) * 72, -226 + Math.floor(i / 4) * 66, 56, 52, 6, i < fl * 24 % 12 || fl >= 1 ? C.slate : '#EEE8DC', 0, .2, 0, 0); blob(120, -270, 26, 26, C.white, 502, .2, 0); g().fillStyle = C.coralD; g().font = '800 34px Fraunces'; g().textAlign = 'center'; g().textBaseline = 'middle'; g().fillText(fl < .5 ? '·' : '··', 120, -272); });
  // the narrow door with a queue
  pop(r(.1), DOOR.x, 0, () => { cut(-140, -560, 280, 560, 8, C.grey, 510, 1); cut(-46, -420, 92, 420, 40, '#2E3550', 511, .4); const op = seg(t, wt('s6', 7) - .2, wt('s6', 8) + .3); cut(-46, -420, 92 * (1 - op * .7), 420, 40, C.blueD, 512, .4); });
  g().restore();
  // two placement chairs; four people for them
  const ch = SPR.card(t, wt('s6', 10) - .3);
  for (const x of [-160, 40]) if (ch > 0) { g().save(); g().translate(x, 120); g().scale(1, ch); cut(-60, -260, 120, 140, 20, C.teal, 520 + x, 1); cut(-70, -130, 140, 30, 10, C.tealD, 521 + x, 1); cut(-60, -100, 16, 100, 4, C.tealD, 0, .4, 0, 0); cut(44, -100, 16, 100, 4, C.tealD, 0, .4, 0, 0); g().restore(); }
  extra(-430, 110, .62, 0, C.coral, t, .5); extra(470, 110, .62, 6, C.plum, t, -.5);
  person('student', { x: -300, y: 130, s: .82, turn: .3, gaze: t < wt('s6', 7) ? [-.5, -.7] : [.7, -.4], expr: states(t, [[0, 'neutral'], [wt('s6', 3), 'unsure'], [wt('s6', 12), 'neutral']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s6', 3), 'think'], [wt('s6', 9), 'rest']]), noShadow: true }, t);
  person('colleague', { x: 260, y: 130, s: .82, turn: -.3, gaze: [-.6, -.3], expr: states(t, [[0, 'neutral'], [wt('s6', 10), 'unsure']]), armL: 'rest', armR: 'rest', noShadow: true }, t);
  deskNear(cam, t, 540);
  return cam;
}

// ───────── 6. first steps: four prerequisite pieces fit a degree puzzle; she shadows a clinician through a school door and a medical door
const startCam = glide('start', [-20, -115, 1.08], [20, -130, .99]);
function startScene(t) {
  const cam = startCam(t); book(cam, t, '#FBF0D6', '#E8DABA');
  const endFade = 1 - eo(seg(t, VEND(LAST) - .1, VEND(LAST) + .3));
  g().save(); g().beginPath(); g().rect(-540, -1430, 1080, 1880); g().clip();
  const r = rise('start', t);
  // the puzzle frame and four pieces: biology, chemistry or physics, a behavioural science, statistics
  g().save(); g().globalAlpha = endFade;
  pop(r(0), 0, -620, () => { cut(-300, -340, 600, 300, 14, C.woodD, 600, .9); cut(-284, -324, 568, 268, 8, '#C99A64', 601, .3); });
  const pcs = [[-210, wt('s7', 4) - .2, C.leaf, (x, y) => { cut(x - 8, y - 30, 16, 30, 4, C.white, 0, 0, 0, 0); const f = new Path2D(); f.moveTo(x - 8, y); f.lineTo(x - 24, y + 30); f.lineTo(x + 24, y + 30); f.lineTo(x + 8, y); P.cutPath(f, C.white, 0, 0); }],
    [-70, wt('s7', 4), C.blue, (x, y) => { g().strokeStyle = C.white; g().lineWidth = 4; for (const a of [0, 1.05, 2.1]) { g().beginPath(); g().ellipse(x, y, 30, 11, a, 0, 6.3); g().stroke(); } blob(x, y, 6, 6, C.white, 0, 0, 0); }],
    [70, wt('s7', 4) + .2, C.coral, (x, y) => { for (let i = 0; i < 3; i++) blob(x - 22 + i * 22, y - 6, 9, 9, C.white, 0, 0, 0); blob(x, y + 18, 30, 10, C.white, 0, 0, 0); }],
    [210, wt('s7', 6) - .1, C.plum, (x, y) => { for (let i = 0; i < 4; i++) cut(x - 28 + i * 15, y + 26 - (10 + i * 12), 11, 10 + i * 12, 2, C.white, 0, 0, 0, 0); }]];
  pcs.forEach(([x, t0, col, ic], i) => { const s = SPR.card(t, t0), y = lerp(-1150, -770, clamp(s)); if (s <= 0) return; cut(x - 62, y - 62, 124, 124, 14, col, 610 + i, .7); blob(x + 62, y, 18, 18, col, 0, 0, 0); ic(x, y); });
  g().restore();
  // the two doors: a school door and a medical door (a plain heart); folded down before the end title
  const dz = Math.min(r(.1), endFade);
  pop(dz, -300, 0, () => { cut(-110, -380, 220, 380, 10, C.sun, 620, 1); blob(0, -330, 18, 20, C.sunD, 621, .2, 0); cut(-60, -280, 120, 280, 50, C.woodD, 622, .3); });
  pop(dz, 300, 0, () => { cut(-110, -380, 220, 380, 10, C.white, 630, 1); cut(-110, -380, 220, 30, 6, C.blue, 631, .3); heart(0, -320, .6); cut(-60, -270, 120, 270, 50, C.blueD, 632, .3); });
  g().restore();
  // the clinician walks from the school door to the medical door; she follows, watching
  const wk = SPR.body(t, wt('s7', 16) - .3), mx = t < wt('s7', 12) ? -180 : lerp(-180, 260, clamp(wk));
  person('mentor', { x: mx, y: 120, s: .84, turn: wk > .02 && wk < .98 ? .45 : .1, gaze: [.6, -.2], expr: states(t, [[0, 'pleased']]), walk: { ph: t * 9, amt: clamp(1 - Math.abs(wk - .5) * 2) }, armL: 'rest', armR: 'rest', prop: { type: 'paper', hand: 'R' }, noShadow: true }, t);
  person('student', { x: mx - 190, y: 130, s: .8, turn: .4, gaze: [.7, -.3], expr: states(t, [[0, 'curious'], [wt('s7', 14), 'pleased']]), walk: { ph: t * 9 + 1, amt: clamp(1 - Math.abs(wk - .5) * 2) }, armL: 'rest', armR: states(t, [[0, 'rest'], [VEND(LAST) + .4, 'wave']]), noShadow: true }, t);
  deskNear(cam, t, 640);
  return cam;
}

// ───────── the silent opening title
function openTitle(t) {
  const out = eo(seg(t, VO.s1 - .5, VO.s1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  const s = SPR.card(t, .15); if (s > 0) { M.save(); M.translate(540, 500); M.rotate(-.02); M.scale(1, Math.min(1.08, s)); M.font = '800 82px Fraunces'; const w = M.measureText('Speech-language').width + 80;
    cut(-w / 2, -120, w, 118, 30, C.plum, 900); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = C.white; M.fillText('Speech-language', 0, -58); M.font = '800 82px Fraunces'; const w2 = M.measureText('pathology').width + 80; cut(-w2 / 2, 10, w2, 118, 30, C.sun, 901); M.fillStyle = C.ink; M.fillText('pathology', 0, 72); M.restore(); }
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { desk: deskScene, clinic: clinicScene, play: playScene, vines: vinesScene, stairs: stairsScene, catch: catchScene, start: startScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.desk; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'turn') pageTurn(M, A, B, u, '#F3E9D2');
    else if (tr.kind === 'strips') P.strips(M, A, B, u, 8, 11);
    else if (tr.kind === 'bubble') { const c = playCam(tr.t0); P.shapeIris(M, A, B, u, bubblePath, (BUB.x - 110 - c.x) * c.z + W / 2, (BUB.y - c.y) * c.z + FY, .8 * c.z, 18); }
    else if (tr.kind === 'flip') P.flip(M, A, B, u);
    else if (tr.kind === 'crumple') P.crumple(M, A, B, u, -1);
    else if (tr.kind === 'zoom') { const c = catchCam(tr.t0); P.zoomThrough(M, A, B, u, (DOOR.x - c.x) * c.z + W / 2, (DOOR.y - 210 - c.y) * c.z + FY, 9); }
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .22); P.grain(M, .2);
  if (!POSTER && t < VO.s1) openTitle(t);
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
  M.fillStyle = POSTER ? C.page : 'rgba(251,244,228,.97)'; M.fillRect(0, y0 - 40, W, 720); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 680, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.plum; M.fillText('PATHWAYS · STUDY', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Speech-language', y0 + 140, C.white, C.plum, -.03, 80], ['pathology', y0 + 262, C.ink, C.sun, .02, 80]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 32px Fraunces'; M.fillStyle = C.ink;
  ['In Hawaiʻi: the Department of Communication', 'Sciences and Disorders at UH Mānoa’s John A.', 'Burns School of Medicine offers an online', 'prerequisite program and the Master of Science.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 46));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
EV.push({ t: .15, type: 'paper', pan: 0 }, { t: .15, type: 'pop', pan: 0 }, { t: VO.s1 - .5, type: 'title' });
for (let i = 0; i < 3; i++) EV.push({ t: span('desk')[0] + .25 + i * .15, type: 'grow', d: .4, pan: -.4 + i * .4 });
for (const w of [6, 7, 8, 9, 11]) EV.push({ t: wt('s1', w) - .2, type: 'pop', pan: -.4 + (w - 6) * .15 });
EV.push({ t: TR[0].t0, type: 'paper', pan: .3 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('s2', 1) + i * .18, type: 'flip', pan: -.2 }); EV.push({ t: wt('s2', 4) - .4, type: 'step', pan: .4 }, { t: wt('s2', 6) - .2, type: 'wobble', d: 1.0, pan: 0 }, { t: wt('s2', 13) - .25, type: 'pop', pan: .3 }, { t: wt('s2', 15) + .1, type: 'tick', pan: .3 });
EV.push({ t: TR[1].t0, type: 'wipe', d: .75, pan: 0 });
EV.push({ t: wt('s3', 5) - .3, type: 'bubble', n: 2, pan: -.2 }, { t: wt('s3', 7) - .2, type: 'bubble', n: 2, pan: .3 }, { t: wt('s3', 10) - .2, type: 'toss', pan: .4 }, { t: wt('s3', 17) + .1, type: 'pop', pan: -.3 });
EV.push({ t: TR[2].t0, type: 'grow', d: .75, pan: 0 });
EV.push({ t: wt('s4', 2) - .3, type: 'stream', d: 1.6, pan: -.2 }, { t: wt('s4', 9) - .25, type: 'pop', pan: -.3 }, { t: wt('s4', 9) + .3, type: 'tick', pan: -.3 });
EV.push({ t: TR[3].t0, type: 'flip', pan: 0 });
for (const w of [4, 9, 16]) EV.push({ t: wt('s5', w) - .25, type: 'pop', pan: -.3 + (w - 4) * .06 }, { t: wt('s5', w) - .1, type: 'step', pan: -.3 + (w - 4) * .06 });
EV.push({ t: wt('s5', 16) - .2, type: 'arc', d: 1.4, pan: .3 });
EV.push({ t: TR[4].t0, type: 'tear', d: .8, pan: 0 });
EV.push({ t: wt('s6', 2) - .2, type: 'flap', pan: -.3 }, { t: wt('s6', 4), type: 'flap', pan: -.3 }, { t: wt('s6', 7) - .2, type: 'servo', d: .4, pitch: .7, pan: .3 }, { t: wt('s6', 10) - .3, type: 'land', pan: 0 });
EV.push({ t: TR[5].t0, type: 'zoom', pan: .3 });
for (const [w, d] of [[4, -.2], [4, 0], [4, .2], [6, -.1]]) EV.push({ t: wt('s7', w) + d, type: 'land', pan: -.3 + w * .05 });
EV.push({ t: wt('s7', 16) - .3, type: 'step', pan: 0 }, { t: wt('s7', 16), type: 'step', pan: .2 });
EV.push({ t: VEND(LAST) + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
