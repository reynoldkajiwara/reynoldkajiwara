// Computational linguistics, NLP and AI language data (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// The third of three neighbouring tech films, so its world is a hilltop at night under stars, lamps and string lights: a
// machine on the hill turns a sound ribbon into marks, pages into pages and gives a little paper chatbot a voice; a night
// market where tags are pinned on strips of text and speech; a lamplit hall with a lectern of guidelines and a slot that
// turns out model output to be rated; three raters whose scores come together; stepping stones over a stream to a lit window;
// a balance where language expertise outweighs the rest; a windy hill where the moon runs through its phases; and dawn.
// Scripts are abstract marks; maths and code appear only as symbols ({ }, Σ, √), never words; no company is shown.
// Scene changes: a star-shaped opening, horizontal blinds, a dealt sheet, a torn wipe, a scissor-cut iris from the lit window,
// a vertical slide, and flipping tiles from the right. The title is shown in silence before the first line.
import { clamp, lerp, seg, eio, eo, h1, keys, states, onTwos } from './kit/util.js';
import { camAt, handheld, layer, makeCanvas, tornWipe } from './kit/camera.js';
import { buildChunks, drawCaptionsClean } from './kit/captions.js';
import * as P from './kit/paper.js';

const W = innerWidth, H = innerHeight, FY = 1540;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const M = cv.getContext('2d');
await document.fonts.load('800 80px Jost'); await document.fonts.load('600 40px Jost'); await document.fonts.load('800 80px Fraunces');
const DURS = await (await fetch('vo/dur.json')).json(), WORDS = await (await fetch('vo/words.json')).json(), LINES = await (await fetch('vo/lines.json')).json();
const POSTER = new URLSearchParams(location.search).has('poster');
P.init(W, H, FY);
const { cut, blob, band, SPR } = P;
const g = () => P.g;

// ───────── timing (the gap before m1 holds the silent title)
const GAP = { m1: 1.3, m2: .25, m3: .25, m4: .25, m5: .25, m6: .25, m7: .25 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 'm7';
const DUR = +(VEND(LAST) + 2.4).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'hill', b: 'market', kind: 'star', t0: VO.m2 - .5, d: .75 },
  { a: 'market', b: 'hall', kind: 'blinds', t0: wt('m2', 6) - .45, d: .65 },
  { a: 'hall', b: 'raters', kind: 'deal', t0: VO.m3 - .5, d: .7 },
  { a: 'raters', b: 'stream', kind: 'torn', t0: VO.m4 - .5, d: .75 },
  { a: 'stream', b: 'balance', kind: 'scissor', t0: VO.m5 - .5, d: .75 },
  { a: 'balance', b: 'wind', kind: 'vslide', t0: VO.m6 - .45, d: .6 },
  { a: 'wind', b: 'dawn', kind: 'tiles', t0: VO.m7 - .5, d: .8 },
];
const SCENE_AT = t => { let s = 'hill'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;

// palette: a hilltop at night. indigo, night, starlight, lamp, moss, teal, rose, violet, paper
const C = { cream: '#F3EAD8', night: '#1E2347', indigo: '#2A2F5C', indigoL: '#3C4378', star: '#FFF3C4', lamp: '#F7C35C', lampD: '#D39A2E', moss: '#5E8C6A', mossD: '#40684D',
  teal: '#3FA7A0', tealD: '#2B7A75', rose: '#E27D8C', roseD: '#B85A6A', violet: '#8C6BC2', violetD: '#6A4E9A', ink: '#2B2238', white: '#FFFBF1', wood: '#8A5E3E', woodD: '#66432B', hill: '#3B5D58', hillD: '#2C4844' };
const ACC = { R: '#C8402B', T: '#1E7A72', P: '#7E4E8C' };
const CAP = {
  m1: [[3, 3, 4, 5], { 0: ACC.P, 5: ACC.T, 7: ACC.T, 9: ACC.T, 12: ACC.R, 14: ACC.R }],
  m2: [[2, 4, 4, 4, 4], { 0: ACC.P, 2: ACC.R, 7: ACC.T, 9: ACC.R, 17: ACC.P }],
  m3: [[4, 5, 3, 3], { 2: ACC.T, 3: ACC.T, 8: ACC.R, 14: ACC.P }],
  m4: [[2, 5, 4, 4, 4], { 1: ACC.P, 9: ACC.R, 13: ACC.T, 14: ACC.T, 18: ACC.P }],
  m5: [[3, 2, 3, 4], { 1: ACC.P, 4: ACC.R, 7: ACC.T, 11: ACC.T }],
  m6: [[2, 3, 4, 3, 3], { 1: ACC.R, 2: ACC.R, 9: ACC.R, 14: ACC.P }],
  m7: [[2, 4, 4, 3, 3], { 1: ACC.T, 3: ACC.P, 5: ACC.P, 9: ACC.R, 13: ACC.T, 15: ACC.T }],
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
// ───────── night pieces (original shapes)
function starPath(r = 1) { const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2 ? .45 : 1) * 60 * r; i ? p.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : p.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } p.closePath(); return p; }
function sky(t, col = C.night, n = 40, k = 0) { band(-4000, -3600, 8000, 3600, col, .35);
  for (let i = 0; i < n; i++) { const x = (h1(i + k) - .5) * 3000, y = -600 - h1(i * 3 + k) * 2200, tw = .6 + .4 * Math.sin(onTwos(t) * 3 + i * 1.7), r = (6 + h1(i * 7) * 10) * tw; g().fillStyle = C.star; g().beginPath(); g().arc(x, y, r * .5, 0, 6.3); g().fill(); } }
function bigStar(x, y, s, t) { g().save(); g().translate(x, y); g().rotate(Math.sin(t * .8) * .1); g().scale(s * (1 + .05 * Math.sin(t * 3)), s * (1 + .05 * Math.sin(t * 3))); P.cutPath(starPath(1), C.star, .5, 0); g().restore(); }
function moon(x, y, r, ph = 1) { blob(x, y, r, r, C.star, 5, .4, .2); if (ph < 1) { g().fillStyle = C.night; g().beginPath(); g().arc(x + r * 2 * ph - r * .2, y - r * .1, r * 1.02, 0, 6.3); g().fill(); } }
function hills(col, colD, y = -200, k = 0) { for (let i = -5; i < 6; i++) blob(i * 520, y + h1(i + k) * 80, 420, 260, i % 2 ? col : colD, k + i, .5); band(-4000, y, 8000, 3000, colD, .4); }
function strand(x0, x1, y, sag, t, k = 0) { g().strokeStyle = C.ink; g().lineWidth = 3; g().beginPath(); g().moveTo(x0, y); g().quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y); g().stroke();
  for (let i = 1; i < 12; i++) { const u = i / 12, x = lerp(x0, x1, u), yy = y + sag * 4 * u * (1 - u) * 1, on = .7 + .3 * Math.sin(t * 4 + i + k); const gr = g().createRadialGradient(x, yy + 14, 2, x, yy + 14, 40); gr.addColorStop(0, `rgba(247,195,92,${.5 * on})`); gr.addColorStop(1, 'rgba(247,195,92,0)'); g().fillStyle = gr; g().beginPath(); g().arc(x, yy + 14, 40, 0, 6.3); g().fill(); blob(x, yy + 14, 10, 13, [C.lamp, C.rose, C.teal][i % 3], 0, .3, 0); } }
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)') {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * 30, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
function sym(kind, x, y, s, col = C.star) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round';
  if (kind === 'brace') { for (const sd of [-1, 1]) { g().beginPath(); g().moveTo(sd * 12, -40); g().quadraticCurveTo(sd * 30, -40, sd * 30, -20); g().lineTo(sd * 30, -8); g().lineTo(sd * 42, 0); g().lineTo(sd * 30, 8); g().lineTo(sd * 30, 20); g().quadraticCurveTo(sd * 30, 40, sd * 12, 40); g().stroke(); } }
  else if (kind === 'sigma') { g().beginPath(); g().moveTo(26, -36); g().lineTo(-26, -36); g().lineTo(6, 0); g().lineTo(-26, 36); g().lineTo(26, 36); g().stroke(); }
  else if (kind === 'root') { g().beginPath(); g().moveTo(-36, 4); g().lineTo(-22, -4); g().lineTo(-6, 34); g().lineTo(12, -36); g().lineTo(44, -36); g().stroke(); }
  else if (kind === 'curve') { g().beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20 * 2 - 1, yy = 30 - 64 * Math.exp(-u * u * 4); i ? g().lineTo(u * 46, yy) : g().moveTo(u * 46, yy); } g().stroke(); }
  else if (kind === 'dice') { g().strokeRect(-30, -30, 60, 60); for (const [a, b] of [[-14, -14], [14, 14], [0, 0]]) { g().beginPath(); g().arc(a, b, 6, 0, 6.3); g().fill(); } }
  else if (kind === 'grid') { g().lineWidth = 7; for (let i = 0; i < 3; i++) { g().beginPath(); g().moveTo(-30, -30 + i * 30); g().lineTo(30, -30 + i * 30); g().moveTo(-30 + i * 30, -30); g().lineTo(-30 + i * 30, 30); g().stroke(); } }
  g().restore(); }
function tagFlag(x, y, s, col, rot = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); g().strokeStyle = C.ink; g().lineWidth = 4; g().beginPath(); g().moveTo(0, 0); g().lineTo(0, -60); g().stroke(); const p = new Path2D(); p.moveTo(0, -60); p.lineTo(46, -48); p.lineTo(0, -34); p.closePath(); P.cutPath(p, col, .4, 0); g().restore(); }
function scoreCard(x, y, s, n, col = C.white, rot = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); cut(-60, -70, 120, 140, 10, col, 0, .7); for (let i = 0; i < 5; i++) { g().fillStyle = i < n ? C.violet : 'rgba(43,34,56,.15)'; g().beginPath(); g().arc(-40 + i * 20, 0, 8, 0, 6.3); g().fill(); } g().restore(); }
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function lampGlow(x, y, r, a = .5) { const gr = g().createRadialGradient(x, y, 10, x, y, r); gr.addColorStop(0, `rgba(247,195,92,${a})`); gr.addColorStop(1, 'rgba(247,195,92,0)'); g().fillStyle = gr; g().beginPath(); g().arc(x, y, r, 0, 6.3); g().fill(); }

// ───────── 0. the hill at night: a machine turns a sound ribbon into marks, a page into a page, and gives a chatbot a voice
const STAR = { x: -320, y: -1060 };
function hillCam(t) { return handheld(camAt(t, [[0, 0, -60, 1.12], [VO.m1, 0, -80, 1.08], [wt('m1', 10), 10, -110, 1.04], [TR[0].t0 + .3, 20, -130, 1.04]]), t, .6); }
function hillScene(t) {
  const cam = hillCam(t);
  P.ground(cam, C.night, .6); sky(t, C.night, 50, 3); moon(330, -1500, 90, .75); bigStar(STAR.x, STAR.y, .9, t);
  layer(g(), cam, W, FY, 1); hills(C.hill, C.hillD, -40, 10);
  // the machine: a long paper box on legs with three windows
  cut(-470, -720, 940, 360, 24, C.indigoL, 20, 1.2); for (let i = 0; i < 3; i++) cut(-430 + i * 300, -680, 260, 200, 14, '#E7E2F2', 21 + i, .3);
  for (const x of [-420, 420]) cut(x - 20, -360, 40, 340, 8, C.ink, 25, .7);
  const gr = onTwos(t); g().save(); g().translate(-470, -470); g().rotate(gr * 2); for (let i = 0; i < 8; i++) { g().save(); g().rotate(i * Math.PI / 4); g().fillStyle = C.lamp; g().fillRect(-8, -46, 16, 16); g().restore(); } blob(0, 0, 34, 34, C.lamp, 26, .4, 0); g().restore();
  // speech recognition: a sound ribbon goes in, marks come out
  const sr = seg(t, wt('m1', 4) - .2, wt('m1', 6)); if (sr > 0) { g().save(); g().beginPath(); g().rect(-430, -680, 260, 200); g().clip(); g().strokeStyle = C.teal; g().lineWidth = 7; g().beginPath(); for (let i = 0; i <= 40; i++) { const x = -430 + i * 6.5, a = Math.sin(i * .9 + t * 8) * 40 * Math.sin(i / 40 * Math.PI); i ? g().lineTo(x, -620 + a) : g().moveTo(x, -620 + a); } g().stroke(); marks('block', -410, -530, 220 * clamp(sr * 1.4), 1); g().restore(); }
  // machine translation: one page in, another out
  const mt = seg(t, wt('m1', 6) - .2, wt('m1', 8)); if (mt > 0) { g().save(); g().beginPath(); g().rect(-130, -680, 260, 200); g().clip(); g().save(); g().translate(lerp(-140, -60, eo(mt)), -590); cut(-46, -60, 92, 120, 6, C.white, 30, .4); marks('wave', -32, -36, 64, 3); g().restore();
    g().save(); g().translate(lerp(60, 140 - 70, eo(mt)), -590); g().globalAlpha = clamp(mt * 2 - .3); cut(-46, -60, 92, 120, 6, '#E6F2F0', 31, .4); marks('dot', -32, -36, 64, 3); g().restore(); g().strokeStyle = C.violet; g().lineWidth = 8; g().beginPath(); g().moveTo(-14, -590); g().lineTo(14, -590); g().stroke(); g().restore(); }
  // a chatbot: a little paper robot head that answers with a bubble
  const cb = SPR.card(t, wt('m1', 9) - .2); if (cb > 0) { g().save(); g().translate(300, -560); g().scale(cb, cb); cut(-60, -50, 120, 100, 20, C.teal, 40, .6); blob(-24, -6, 12, 12, C.star, 0, .2, 0); blob(24, -6, 12, 12, C.star, 0, .2, 0); cut(-20, 22, 40, 8, 4, C.ink, 0, 0, 0, 0); cut(-3, -76, 6, 26, 2, C.ink, 0, 0, 0, 0); blob(0, -80, 10, 10, C.rose, 0, .2, 0);
    const bb = SPR.card(t, wt('m1', 9) + .2); if (bb > 0) { g().save(); g().translate(40, -110); g().scale(bb, bb); blob(0, 0, 54, 36, C.white, 41, .5); for (let i = 0; i < 3; i++) blob(-20 + i * 20, 0, 6, 6, C.ink, 0, .1, 0); g().restore(); } g().restore(); }
  // programming and math: symbols rise out of the machine's chimney
  [['brace', -40, .1], ['sigma', 130, .3], ['root', 300, .5]].forEach(([k, x, d]) => { const s = SPR.card(t, wt('m1', 12) - .2 + d); sym(k, x, -820 - 120 * clamp(t - wt('m1', 12) - d) - 20 * Math.sin(t * 2 + x), s * .9); });
  person('colleague', { x: -260, y: 0, s: .98, turn: .3, gaze: t < wt('m1', 9) ? [.2, -.9] : [.8, -.6], expr: states(t, [[0, 'curious'], [wt('m1', 3), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('m1', 1), 'type'], [wt('m1', 11), 'raise']]), armR: states(t, [[0, 'rest'], [wt('m1', 1), 'type'], [wt('m1', 9), 'point']]), noShadow: true }, t);
  person('mentor', { x: 320, y: 0, s: .95, turn: -.35, gaze: [-.6, -.7], expr: states(t, [[0, 'neutral'], [wt('m1', 10), 'pleased']]), armL: 'hold', armR: 'rest', prop: { type: 'tablet', hand: 'L' }, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  for (let i = -3; i < 4; i++) blob(i * 380, 260, 260, 160, i % 2 ? C.mossD : C.moss, 50 + i, 1); for (let i = 0; i < 6; i++) blob(-560 + i * 230, 150, 18, 18, C.lamp, 60 + i, .3, 0);
  return cam;
}

// ───────── 1. a night market: tags are pinned on strips of text and on a ribbon of speech
function marketCam(t) { return handheld({ x: lerp(-180, 160, eio(seg(t, TR[0].t0, TR[1].t0 + .6))), y: -110, z: 1.06, r: 0 }, t, .7); }
function marketScene(t) {
  const cam = marketCam(t);
  P.ground(cam, C.night, .6); sky(t, C.night, 40, 20); moon(-400, -1550, 70, .75);
  layer(g(), cam, W, FY, 1); hills(C.hill, C.hillD, -260, 30); band(-4000, -60, 8000, 3000, '#3E4A70', .4);
  strand(-900, 900, -1050, 60, t, 1); lampGlow(-300, -500, 500, .25); lampGlow(300, -500, 500, .25);
  // stall canopy and the long table
  for (let i = -3; i < 4; i++) cut(i * 300 - 150, -980, 300, 70, 0, i % 2 ? C.rose : C.white, 70 + i, .6);
  for (const x of [-760, 760]) cut(x - 14, -980, 28, 980, 6, C.woodD, 78, .7);
  extra(-560, -40, .72, 4, C.teal, t, .4); extra(560, -40, .72, 1, C.violet, t, -.4);
  person('student', { x: 0, y: -40, s: .98, turn: 0, gaze: [lerp(-.6, .6, seg(t, VO.m2, wt('m2', 5) + .3)), .7], expr: states(t, [[0, 'curious'], [wt('m2', 3), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m2', 2) - .1, 'type']]), armR: states(t, [[0, 'rest'], [wt('m2', 3) - .1, 'type']]), noShadow: true }, t);
  cut(-820, -130, 1640, 36, 10, C.wood, 80, 1.1); cut(-800, -98, 1600, 98, 6, C.woodD, 81, .6);
  // strips of text marks (left) and a ribbon of speech (right), lying on the table
  for (let r = 0; r < 2; r++) { cut(-700, -226 + r * 50, 520, 44, 6, C.white, 82 + r, .5); marks(r ? 'dot' : 'block', -680, -204 + r * 50, 480, 1); }
  cut(180, -226, 520, 94, 6, '#E6F2F0', 84, .5); g().strokeStyle = C.tealD; g().lineWidth = 6; g().beginPath(); for (let i = 0; i <= 80; i++) { const x = 196 + i * 6, a = Math.sin(i * .7) * 30 * (.4 + .6 * Math.abs(Math.sin(i * .13))); i ? g().lineTo(x, -179 + a) : g().moveTo(x, -179 + a); } g().stroke();
  // tags pinned one by one: on "text" along the strips, on "speech" along the ribbon
  const TAGS = [[-640, -226, C.rose, 3], [-480, -226, C.lamp, 3], [-300, -176, C.teal, 3], [-560, -176, C.violet, 3], [240, -226, C.rose, 5], [400, -226, C.lamp, 5], [580, -226, C.teal, 5]];
  TAGS.forEach(([x, y, col, w], i) => { const t0 = wt('m2', w) - .35 + (i % 4) * .14; tagFlag(x, y, SPR.card(t, t0), col, (h1(i) - .5) * .2); });
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 5; i++) { const x = -900 + i * 450; P.mug(x, 150, .9, [C.teal, C.rose, C.lamp, C.violet, C.teal][i], 90 + i); }
  cut(-1400, 150, 2800, 900, 6, C.indigo, 96, .6);
  return cam;
}

// ───────── 2. the hall: a lectern of guidelines, then model output from a slot, rated with dot paddles, in three scripts
function hallCam(t) { return handheld(camAt(t, [[TR[1].t0, -120, -100, 1.08], [wt('m2', 9), -40, -100, 1.04], [TR[2].t0 + .3, 60, -120, 1.06]]), t, .7); }
function hallScene(t) {
  const cam = hallCam(t);
  P.ground(cam, '#3A3466', .7); layer(g(), cam, W, FY, 1);
  band(-4000, -2600, 8000, 2600, '#3A3466', .45); band(-4000, 0, 8000, 2000, C.woodD, .5);
  for (let i = -3; i < 4; i++) { const x = i * 420; cut(x - 120, -1300, 240, 560, 120, '#29244E', 100 + i, .4); for (let k = 0; k < 5; k++) { g().fillStyle = C.star; g().beginPath(); g().arc(x - 80 + h1(i * 5 + k) * 160, -1220 + h1(k * 3 + i) * 380, 4, 0, 6.3); g().fill(); } }
  lampGlow(-300, -700, 500, .35);
  // the lectern and its guidelines, unrolling with numbered bullets
  const un = eo(seg(t, wt('m2', 6) - .3, wt('m2', 7) + .5));
  cut(-480, -1000, 340, 40 + 420 * un, 6, C.white, 110, 1); cut(-490, -1010, 360, 30, 14, C.lampD, 111, .6); cut(-490, -980 + 420 * un, 360, 30, 14, C.lampD, 112, .6);
  for (let i = 0; i < 5; i++) { const y = -940 + i * 80; if (y > -980 + 420 * un - 20) break; blob(-440, y, 14, 14, C.violet, 0, .2, 0); g().fillStyle = 'rgba(43,34,56,.45)'; g().fillRect(-410, y - 6, 220 - (i % 2) * 70, 12); }
  cut(-400, -560, 180, 560, 10, C.wood, 115, 1); cut(-450, -580, 280, 40, 8, C.woodD, 116, .8);
  // the output slot: a box with a mouth that pushes out cards in three scripts
  cut(120, -900, 360, 300, 22, C.indigoL, 120, 1.1); cut(160, -700, 280, 26, 10, C.ink, 121, .3, 0, 0); blob(300, -820, 40, 40, C.lamp, 122, .4, 0);
  const KINDS = ['block', 'wave', 'dot'];
  for (let i = 0; i < 3; i++) { const t0 = wt('m2', 9) - .2 + (i ? (wt('m2', 14) - wt('m2', 9)) * (.4 + .4 * i) : 0), u = eo(seg(t, t0, t0 + .7)); if (u <= 0) continue;
    g().save(); g().translate(lerp(300, -10 + i * 110, u), lerp(-690, -470 + i * 6, u)); g().rotate((i - 1) * .1 * u); cut(-50, -64, 100, 128, 8, C.white, 130 + i, .7); marks(KINDS[i], -36, -40, 72, 3); g().restore(); }
  person('mentor', { x: 380, y: 0, s: .96, turn: -.4, gaze: [-.8, .1], expr: states(t, [[0, 'neutral'], [wt('m2', 10), 'curious'], [wt('m2', 14), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m2', 10), 'raise']]), armR: 'rest', noShadow: true }, t);
  // the rating paddle the mentor raises
  if (t > wt('m2', 10)) { const s = SPR.card(t, wt('m2', 10)); scoreCard(380 - 120, -720, .8 * s, 4, C.white, -.1); }
  person('student', { x: -120, y: 10, s: .96, turn: .3, gaze: t < wt('m2', 9) ? [-.7, -.6] : [.7, -.2], expr: 'curious', armL: states(t, [[0, 'rest'], [wt('m2', 7), 'point'], [wt('m2', 9), 'rest']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-800, 250, 5, 400, 1.1, C.violet, C.violetD, 140);
  return cam;
}

// ───────── 3. three raters: scores differ, a rating scale is pinned up, and their scores come together on "agree"
function ratersCam(t) { return handheld(camAt(t, [[TR[2].t0, 0, -110, 1.1], [wt('m3', 8), 0, -100, 1.03], [TR[3].t0 + .3, 30, -120, 1.07]]), t, .7); }
function ratersScene(t) {
  const cam = ratersCam(t);
  P.ground(cam, '#2E3A5E', .7); layer(g(), cam, W, FY, 1);
  band(-4000, -2600, 8000, 2600, '#2E3A5E', .45); band(-4000, 0, 8000, 2000, '#4A3B5C', .5); lampGlow(0, -600, 700, .3);
  // the rating scale: five rows, each a row of dots and a line of description
  const sc = SPR.card(t, wt('m3', 2) - .2);
  if (sc > 0) { g().save(); g().translate(-180, -1010); g().scale(sc, sc); cut(-200, -180, 400, 360, 10, C.white, 200, 1); P.pin(0, -166, C.rose);
    for (let r = 0; r < 5; r++) { for (let i = 0; i < 5; i++) { g().fillStyle = i <= 4 - r ? C.violet : 'rgba(43,34,56,.12)'; g().beginPath(); g().arc(-160 + i * 20, -120 + r * 62, 7, 0, 6.3); g().fill(); } g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-40, -126 + r * 62, 200 - (r % 2) * 60, 10); }
    g().restore(); }
  // a test paper from language assessment, pinned beside it
  const tp = SPR.card(t, wt('m3', 13) - .25);
  if (tp > 0) { g().save(); g().translate(250, -1000); g().rotate(.05); g().scale(tp, tp); cut(-120, -150, 240, 300, 8, '#FFF1DC', 210, 1); P.pin(0, -136, C.teal); for (let i = 0; i < 4; i++) { g().strokeStyle = 'rgba(43,34,56,.5)'; g().lineWidth = 4; g().strokeRect(-90, -90 + i * 60, 24, 24); g().fillStyle = 'rgba(43,34,56,.4)'; g().fillRect(-52, -84 + i * 60, 130 - (i % 2) * 40, 10); } g().restore(); }
  // the raters and their cards: 2, 4, 5 at first; all 4 once they agree
  const ag = t > wt('m3', 8) - .1, flip = SPR.card(t, wt('m3', 8) - .1);
  const R = [['student', -330, 2, -.1], ['colleague', 0, 5, 0], ['mentor', 330, 4, .1]];
  R.forEach(([id, x, n, rot], i) => {
    const a = person(id, { x, y: 0, s: .9, turn: -x / 900, gaze: ag ? [-x / 600, -.5] : [0, -.8], expr: ag ? 'pleased' : (i === 1 ? 'unsure' : 'neutral'), armL: 'rest', armR: states(t, [[0, 'rest'], [VO.m3 + .2 + i * .15, 'raise']]), noShadow: true }, t);
    const up = SPR.card(t, VO.m3 + .2 + i * .15); if (up <= 0) return;
    const k = ag ? Math.abs(1 - 2 * clamp(flip)) : 1, show = ag && flip > .5 ? 4 : n;
    g().save(); g().translate(a.handR[0], a.handR[1] - 70); g().scale(Math.max(.02, k), 1); scoreCard(0, 0, .8 * up, show, ag && flip > .5 ? '#E6F2EA' : C.white, rot); g().restore();
  });
  check(0, -880, SPR.card(t, wt('m3', 8) + .3) * 1.4);
  cut(-560, -150, 1120, 36, 10, C.wood, 230, 1.1); cut(-540, -118, 1080, 118, 6, C.woodD, 231, .6);
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 4; i++) P.books(-780 + i * 520, 150, .9, 240 + i, [C.violet, C.teal, C.rose]); cut(-1400, 150, 2800, 900, 6, '#3A2E4E', 248, .6);
  return cam;
}

// ───────── 4. the stream: a degree alone does not reach; stepping stones (code, statistics, probability, calculus, algebra) do
const WINDOW = { x: 360, y: -880 };
function streamCam(t) { return handheld(camAt(t, [[TR[3].t0, -160, -110, 1.08], [wt('m4', 10), -120, -100, 1.04], [wt('m4', 18), 20, -110, 1.04], [TR[4].t0 + .3, 60, -130, 1.08]]), t, .7); }
function streamScene(t) {
  const cam = streamCam(t);
  P.ground(cam, C.night, .6); sky(t, C.night, 40, 40); moon(-200, -1500, 80, .8);
  layer(g(), cam, W, FY, 1);
  // the far bank and its building with a lit window
  hills(C.hill, C.hillD, -700, 50); cut(180, -1100, 420, 440, 10, '#4B4F80', 300, 1); const rf = new Path2D(); rf.moveTo(150, -1090); rf.lineTo(390, -1260); rf.lineTo(630, -1090); rf.closePath(); P.cutPath(rf, C.violetD, .8, .2);
  lampGlow(WINDOW.x, WINDOW.y, 220, .5); cut(WINDOW.x - 60, WINDOW.y - 70, 120, 140, 12, C.lamp, 301, .3); g().fillStyle = C.lampD; g().fillRect(WINDOW.x - 3, WINDOW.y - 70, 6, 140); g().fillRect(WINDOW.x - 60, WINDOW.y - 3, 120, 6);
  // the stream
  band(-4000, -660, 8000, 560, '#33568A', .35); for (let r = 0; r < 6; r++) { const yy = -620 + r * 90; g().strokeStyle = r % 2 ? 'rgba(207,227,234,.45)' : '#25466F'; g().lineWidth = 6; for (let i = -12; i < 12; i++) { const x = i * 300 + ((onTwos(t) * 60 * (1 + r * .2)) % 300); g().beginPath(); g().moveTo(x, yy); g().quadraticCurveTo(x + 40, yy - 10, x + 80, yy); g().stroke(); } }
  band(-4000, -120, 8000, 3000, C.hillD, .4);
  // stones with symbols, appearing on "computational linguistics master's", and planks over them on "bridge"
  const ST = [[-160, -200, 'brace'], [0, -330, 'curve'], [150, -450, 'dice'], [280, -560, 'root'], [390, -650, 'grid']];
  ST.forEach(([x, y, k], i) => { const s = SPR.card(t, wt('m4', 12) - .2 + i * .14); if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); blob(0, 0, 80, 40, '#8A8FA8', 310 + i, 1); sym(k, 0, -6, .45, C.ink); g().restore(); });
  const pl = eo(seg(t, wt('m4', 17) - .2, wt('m4', 18) + .4));
  if (pl > 0) for (let i = 0; i < 4; i++) { const [x0, y0] = ST[i], [x1, y1] = ST[i + 1]; if (pl * 4 < i) break; const u = clamp(pl * 4 - i); g().strokeStyle = C.wood; g().lineWidth = 22; g().lineCap = 'round'; g().beginPath(); g().moveTo(x0, y0 - 30); g().lineTo(lerp(x0, x1, u), lerp(y0, y1, u) - 30); g().stroke(); }
  // the student: degree in hand, stops at the edge on "not enough", then steps onto the first stone
  const hop = t > wt('m4', 18) ? eio(seg(t, wt('m4', 18), wt('m4', 18) + .6)) : 0;
  person('student', { x: lerp(-330, -160, hop), y: lerp(-80, -230, hop) - Math.sin(hop * Math.PI) * 60, s: .9, turn: .4, gaze: t < wt('m4', 11) ? [.6, .3] : [.8, -.6], expr: states(t, [[0, 'curious'], [wt('m4', 8), 'unsure'], [wt('m4', 13), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m4', 13), 'point']]), armR: 'hold', prop: { type: 'diploma', hand: 'R' }, noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  for (let i = -3; i < 4; i++) blob(i * 380, 260, 260, 160, i % 2 ? C.mossD : C.moss, 330 + i, 1); for (let i = 0; i < 5; i++) blob(-600 + i * 300, 170 + (i % 2) * 20, 16, 16, C.lamp, 340 + i, .3, 0);
  return cam;
}

// ───────── 5. a balance in a lamplit tent: three different job cards on a string; language expertise outweighs the rest
function balanceCam(t) { return handheld(camAt(t, [[TR[4].t0, 0, -120, 1.12], [wt('m5', 6), 0, -100, 1.04], [TR[5].t0 + .3, -20, -110, 1.07]]), t, .8); }
function balanceScene(t) {
  const cam = balanceCam(t);
  P.ground(cam, '#5A3E5E', .7); layer(g(), cam, W, FY, 1);
  band(-4000, -2600, 8000, 2600, '#5A3E5E', .45); for (let i = -8; i < 8; i++) { const p = new Path2D(); p.moveTo(i * 260, -1500); p.lineTo(i * 260 + 130, -2600); p.lineTo(i * 260 + 260, -1500); p.closePath(); g().fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; g().fill(p); }
  band(-4000, 0, 8000, 2000, '#6E5240', .5); lampGlow(0, -800, 650, .35);
  // job cards on a string, each laid out differently, wiggling on "differ"
  g().strokeStyle = C.ink; g().lineWidth = 3; g().beginPath(); g().moveTo(-600, -1160); g().quadraticCurveTo(0, -1080, 600, -1160); g().stroke();
  for (let i = 0; i < 3; i++) { const s = SPR.card(t, VO.m5 + i * .15), wig = Math.sin((t - wt('m5', 4)) * 11 + i) * .1 * clamp(1 - Math.abs(t - wt('m5', 4) - .3) * 1.5); if (s <= 0) continue; const x = -300 + i * 300;
    g().save(); g().translate(x, -1110); g().rotate(wig); g().scale(s, s); cut(-70, 0, 140, 170, 8, [C.white, '#E6F2F0', '#FCE3E6'][i], 400 + i, .7); P.pin(0, 6, [C.rose, C.teal, C.lamp][i]); g().fillStyle = 'rgba(43,34,56,.4)';
    if (i === 0) for (let r = 0; r < 4; r++) g().fillRect(-48, 40 + r * 28, 96 - (r % 2) * 30, 9); else if (i === 1) for (let r = 0; r < 3; r++) { g().strokeStyle = 'rgba(43,34,56,.5)'; g().lineWidth = 4; g().strokeRect(-48, 34 + r * 40, 18, 18); g().fillRect(-20, 38 + r * 40, 66, 9); } else { blob(0, 70, 30, 30, C.violet, 0, .2, 0); g().fillRect(-48, 120, 96, 9); }
    g().restore(); }
  // the balance
  const tip = SPR.body(t, wt('m5', 7) - .1) * .22 - .08 * (1 - clamp(t - VO.m5));
  cut(-14, -760, 28, 600, 8, C.lampD, 410, 1); cut(-160, -180, 320, 30, 10, C.lampD, 411, .8); blob(0, -770, 26, 26, C.lamp, 412, .5, 0);
  g().save(); g().translate(0, -760); g().rotate(tip); cut(-380, -12, 760, 24, 10, C.lamp, 413, .9);
  for (const sd of [-1, 1]) { const px = sd * 360; g().save(); g().translate(px, 0); g().rotate(-tip); g().strokeStyle = C.ink; g().lineWidth = 3; g().beginPath(); g().moveTo(0, 0); g().lineTo(-90, 200); g().moveTo(0, 0); g().lineTo(90, 200); g().stroke(); cut(-120, 196, 240, 24, 12, C.lampD, 0, .6, 0, 0);
    if (sd < 0) { cut(-80, 150, 60, 46, 6, C.white, 0, .4, 0, 0); tagFlag(40, 196, 1, C.rose); cut(-30, 170, 100, 26, 4, C.violet, 0, .3, 0, 0); }
    else { const lb = SPR.card(t, wt('m5', 7) - .3); if (lb > 0) { g().save(); g().translate(0, 130 - 160 * (1 - Math.min(1, lb))); blob(0, 0, 110, 70, C.white, 420, .8); marks('wave', -80, -30, 70, 1); marks('dot', 10, -30, 70, 1); marks('block', -70, 10, 140, 1); g().restore(); } }
    g().restore(); }
  g().restore();
  person('colleague', { x: -400, y: 0, s: .94, turn: .4, gaze: [.8, -.6], expr: states(t, [[0, 'neutral'], [wt('m5', 9), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('m5', 2), 'point'], [wt('m5', 6), 'rest']]), noShadow: true }, t);
  person('student', { x: 410, y: 0, s: .94, turn: -.4, gaze: [-.8, -.4], expr: states(t, [[0, 'curious'], [wt('m5', 8), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('m5', 6), 'present']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-760, 250, 3, 760, 1.1, C.rose, C.roseD, 430); P.plant(-380, 150, .9, 440, C.violet, '#4E9A6B', '#357A52'); P.plant(380, 150, .9, 441, C.teal, '#4E9A6B', '#357A52');
  return cam;
}

// ───────── 6. the catch: a windy hill; jars of coins at different levels, postings blowing, the moon running through its phases
function windCam(t) { return handheld(camAt(t, [[TR[5].t0, 0, -120, 1.04], [wt('m6', 9), 0, -110, 1.02], [TR[6].t0 + .3, 0, -140, 1.1]]), t, 1.4); }
function windScene(t) {
  const cam = windCam(t);
  P.ground(cam, C.night, .6); sky(t, '#232853', 50, 60);
  // the field changes fast: the moon goes through its phases across the sky
  const mp = clamp((t - wt('m6', 10)) / 1.8); moon(lerp(-500, 500, mp), -1450 - Math.sin(mp * Math.PI) * 120, 80, mp > 0 ? (1 - ((mp * 3) % 1)) : .75);
  layer(g(), cam, W, FY, 1); hills(C.hill, C.hillD, -80, 70);
  // a weathervane on a post that spins harder as the field changes
  cut(390, -1100, 20, 1100, 6, C.ink, 500, .7); g().save(); g().translate(400, -1100); g().rotate(t * (1 + 6 * mp) + Math.sin(t * 3) * .4); const ar = new Path2D(); ar.moveTo(-110, -10); ar.lineTo(80, -10); ar.lineTo(80, -30); ar.lineTo(120, 0); ar.lineTo(80, 30); ar.lineTo(80, 10); ar.lineTo(-110, 10); ar.closePath(); P.cutPath(ar, C.lamp, .5, 0); g().restore();
  // three jars: pay that differs widely, levels rising and falling
  cut(-330, -420, 660, 40, 8, '#55607E', 505, 1); cut(-310, -380, 620, 380, 6, '#47506C', 506, .8);
  for (let i = 0; i < 3; i++) { const x = -200 + i * 200, s = SPR.card(t, wt('m6', 2) - .2 + i * .1); if (s <= 0) continue; const lv = [.25, .85, .5][i] + Math.sin(t * (1.6 + i * .5) + i) * .12;
    g().save(); g().translate(x, -420); g().scale(s * .85, s * .85); cut(-70, -260, 140, 260, 26, 'rgba(230,242,240,.55)', 510 + i, .5); for (let k = 0; k < Math.round(lv * 9); k++) cut(-50, -30 - k * 24, 100, 22, 10, k % 2 ? C.lamp : C.lampD, 0, .3, 0, 0); cut(-80, -280, 160, 30, 10, C.tealD, 0, .5, 0, 0); g().restore(); }
  // postings blowing across on the wind
  for (let i = 0; i < 4; i++) { const u = ((t - VO.m6 + i * .9) / 3.2) % 1; if (t < VO.m6 - .3) continue; g().save(); g().translate(lerp(-800, 800, u), -800 + i * 90 + Math.sin(u * 9 + i) * 60); g().rotate(u * 7 + i); cut(-40, -50, 80, 100, 6, [C.white, '#FCE3E6', '#E6F2F0', C.white][i], 520 + i, .6); g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(-26, -24, 52, 8); g().fillRect(-26, -4, 40, 8); g().restore(); }
  person('student', { x: -360, y: 40, s: .94, turn: .3, lean: Math.sin(t * 2) * .03 - .04, gaze: t < wt('m6', 10) ? [.6, -.2] : [.2, -.9], expr: states(t, [[0, 'curious'], [wt('m6', 8), 'unsure']]), armL: states(t, [[0, 'rest'], [wt('m6', 11), 'think']]), armR: 'rest', noShadow: true }, t);
  person('mentor', { x: 330, y: 40, s: .92, turn: -.3, lean: Math.sin(t * 2 + 1) * .03 - .04, gaze: [-.6, -.6], expr: 'neutral', armL: states(t, [[0, 'rest'], [wt('m6', 4), 'point'], [wt('m6', 9), 'rest']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  for (let i = -4; i < 5; i++) { const x = i * 260; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * .2 + Math.sin(t * 4 + i + k) * .25; g().strokeStyle = k % 2 ? C.moss : C.mossD; g().lineWidth = 14; g().lineCap = 'round'; g().beginPath(); g().moveTo(x, 260); g().quadraticCurveTo(x + Math.cos(a) * 60, 260 + Math.sin(a) * 90, x + Math.cos(a) * 120 + 30, 260 + Math.sin(a) * 200); g().stroke(); } }
  cut(-1400, 240, 2800, 900, 6, C.hillD, 540, .6);
  return cam;
}

// ───────── 7. first steps at dawn: an easel slate with code braces and a bell curve; two people tag the same card the same way
function dawnCam(t) { return handheld(camAt(t, [[TR[6].t0, 0, -110, 1.1], [wt('m7', 9), -20, -100, 1.04], [DUR, 20, -130, .97]]), t, .6); }
function dawnScene(t) {
  const cam = dawnCam(t);
  P.ground(cam, '#F2B9A0', .6); band(-4000, -3600, 8000, 3600, '#F2B9A0', .35); band(-4000, -1100, 8000, 600, '#F7CFA0', .3); blob(0, -700, 200, 200, '#FBE0A0', 600, .2, .2);
  layer(g(), cam, W, FY, 1); hills('#6E9A84', '#557E6C', -100, 90);
  // the easel slate
  cut(-440, -1080, 20, 1080, 6, C.woodD, 610, .7); cut(-140, -1080, 20, 1080, 6, C.woodD, 611, .7); cut(-480, -1060, 400, 420, 12, '#2F3D3A', 612, 1.1);
  sym('brace', -380, -950, SPR.card(t, wt('m7', 3) - .2) * .9, C.white); g().save(); g().translate(-260, -770); sym('curve', 0, 0, SPR.card(t, wt('m7', 5) - .2) * 1.7, C.white); g().restore();
  person('student', { x: -40, y: 0, s: .96, turn: .2, gaze: t < wt('m7', 7) ? [-.8, -.5] : [.6, .2], expr: states(t, [[0, 'curious'], [wt('m7', 5), 'pleased'], [wt('m7', 9), 'curious'], [wt('m7', 15), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('m7', 3), 'point'], [wt('m7', 7), 'rest']]), armR: states(t, [[0, 'rest'], [wt('m7', 12), 'present'], [VEND(LAST) + .3, 'wave']]), noShadow: true }, t);
  person('colleague', { x: 370, y: 0, s: .92, turn: -.35, gaze: [-.7, .3], expr: states(t, [[0, 'neutral'], [wt('m7', 15), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('m7', 12), 'present']]), armR: 'rest', noShadow: true }, t);
  cut(-60, -180, 460, 30, 10, C.wood, 630, 1);
  // the annotation project: one card, two people tag it, the tags match, a tick on "agreement"
  const cd = SPR.card(t, wt('m7', 9) - .3);
  if (cd > 0) { g().save(); g().translate(160, -215); g().scale(cd, cd); cut(-140, -60, 280, 120, 8, C.white, 620, .8); marks('dot', -110, -20, 220, 2); g().restore(); }
  tagFlag(120, -275, SPR.card(t, wt('m7', 13) - .2), C.teal, -.1); tagFlag(200, -275, SPR.card(t, wt('m7', 13) + .1), C.teal, .1);
  check(160, -420, SPR.card(t, wt('m7', 15)) * 1.3);
  cut(-30, -150, 20, 150, 4, C.woodD, 631, .6); cut(360, -150, 20, 150, 4, C.woodD, 632, .6);
  layer(g(), cam, W, FY, 1.3);
  for (let i = -3; i < 4; i++) blob(i * 380, 260, 260, 160, i % 2 ? '#557E6C' : '#6E9A84', 640 + i, 1); P.books(-560, 150, .9, 650, [C.violet, C.teal]); P.mug(540, 150, .9, C.rose, 651);
  return cam;
}

// ───────── the silent opening title: three strips rise like stars coming out
function openTitle(t) {
  const out = eo(seg(t, VO.m1 - .5, VO.m1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  [['Computational linguistics,', 400, C.white, C.violetD, -.02, 72], ['NLP and AI', 520, C.ink, C.lamp, .02, 80], ['language data', 640, C.white, C.tealD, -.015, 80]].forEach(([txt, y, ink, bg, rot, sz], i) => {
    const s = SPR.card(t, .1 + i * .13); if (s <= 0) return;
    M.save(); M.translate(540, y + (1 - s) * 120); M.rotate(rot); M.globalAlpha = (1 - out) * clamp(s * 1.5); M.font = `800 ${sz}px Jost`; const w = M.measureText(txt).width + 64;
    cut(-w / 2, -sz * .72, w, sz * 1.38, 12, bg, 800 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { hill: hillScene, market: marketScene, hall: hallScene, raters: ratersScene, stream: streamScene, balance: balanceScene, wind: windScene, dawn: dawnScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.night; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'star') { const c = hillCam(tr.t0); P.shapeIris(M, A, B, u, () => starPath(1), (STAR.x - c.x) * c.z * .6 / .6 * 1 + W / 2, (STAR.y - c.y) * c.z + FY, .9 * c.z, 30); }
    else if (tr.kind === 'blinds') P.blinds(M, A, B, u, 9, false);
    else if (tr.kind === 'deal') P.deal(M, A, B, u, -1);
    else if (tr.kind === 'torn') tornWipe(M, A, B, u, 9);
    else if (tr.kind === 'scissor') { const c = streamCam(tr.t0); P.scissorIris(M, A, B, u, (WINDOW.x - c.x) * c.z + W / 2, (WINDOW.y - c.y) * c.z + FY, 40); }
    else if (tr.kind === 'vslide') P.slide(M, A, B, u, 1, true);
    else if (tr.kind === 'tiles') P.tiles(M, A, B, u, 5, 9, true);
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .28); P.grain(M, .2);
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
  const k = POSTER ? 1 : SPR.text(a * .6, 0), y0 = 250;
  M.fillStyle = POSTER ? C.cream : 'rgba(243,234,216,.94)'; M.fillRect(0, y0 - 40, W, 650); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 610, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Jost'; M.fillStyle = C.violetD; M.fillText('PATHWAYS · BUILD', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Computational linguistics,', y0 + 130, C.white, C.violetD, -.03, 70], ['NLP and AI', y0 + 240, C.ink, C.lamp, .02, 78], ['language data', y0 + 355, C.white, C.tealD, -.015, 78]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = `800 ${sz}px Jost`; const w = M.measureText(txt).width + 64;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .72, w, sz * 1.38, 12); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 32px Jost'; M.fillStyle = C.ink; M.fillText('If engineering appeals, map the math and', 540, y0 + 480); M.fillText('computer science prerequisites for a', 540, y0 + 522); M.fillText('computational linguistics master’s', 540, y0 + 564);
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
for (let i = 0; i < 3; i++) EV.push({ t: .1 + i * .13, type: 'dot', i, n: 3, pan: 0 });
EV.push({ t: VO.m1 - .5, type: 'title' });
EV.push({ t: wt('m1', 1), type: 'spin', d: 1.2, pan: -.4 }, { t: wt('m1', 4) - .2, type: 'wobble', d: 1.0, pan: -.3 }, { t: wt('m1', 6) - .2, type: 'paper', pan: 0 }, { t: wt('m1', 9) - .2, type: 'servo', d: .25, pitch: 1.4, pan: .3 }, { t: wt('m1', 9) + .2, type: 'bubble', n: 3, pan: .3 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('m1', 12) - .2 + [.1, .3, .5][i], type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: TR[0].t0, type: 'grow', d: .75 });
for (let i = 0; i < 7; i++) EV.push({ t: wt('m2', i < 4 ? 3 : 5) - .35 + (i % 4) * .14, type: 'flag', i: i % 4, pan: i < 4 ? -.4 : .4 });
EV.push({ t: TR[1].t0, type: 'flip' });
EV.push({ t: wt('m2', 6) - .3, type: 'paper', pan: -.4 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('m2', 9) - .2 + (i ? (wt('m2', 14) - wt('m2', 9)) * (.4 + .4 * i) : 0), type: 'toss', pan: .3 });
EV.push({ t: wt('m2', 10), type: 'pop', pan: .4 });
EV.push({ t: TR[2].t0, type: 'wipe', d: .7, pan: 0 });
for (let i = 0; i < 3; i++) EV.push({ t: VO.m3 + .2 + i * .15, type: 'lift', pan: -.4 + i * .4 });
EV.push({ t: wt('m3', 2) - .2, type: 'paper', pan: -.2 }, { t: wt('m3', 8) - .1, type: 'flip', pan: 0 }, { t: wt('m3', 8) + .3, type: 'ding', pan: 0 }, { t: wt('m3', 13) - .25, type: 'paper', pan: .3 });
EV.push({ t: TR[3].t0, type: 'tear', d: .75, pan: 0 });
for (let i = 0; i < 5; i++) EV.push({ t: wt('m4', 12) - .2 + i * .14, type: 'drop', pan: -.3 + i * .15 });
EV.push({ t: wt('m4', 17) - .2, type: 'stamp', pan: .2 }, { t: wt('m4', 18) + .5, type: 'step', pan: -.2 });
EV.push({ t: TR[4].t0, type: 'snip', pan: .3 }, { t: TR[4].t0 + .2, type: 'snip', pan: .2 });
for (let i = 0; i < 3; i++) EV.push({ t: VO.m5 + i * .15, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: wt('m5', 4), type: 'wobble', d: .6, pan: 0 }, { t: wt('m5', 7) - .1, type: 'land', pan: .3 });
EV.push({ t: TR[5].t0, type: 'whip', d: .6 });
EV.push({ t: VO.m6, type: 'dive', d: 5.5 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('m6', 2) - .2 + i * .1, type: 'land', pan: -.4 + i * .3 });
EV.push({ t: wt('m6', 10), type: 'spin', d: 1.6, pan: .4 });
EV.push({ t: TR[6].t0, type: 'spin', d: .8, pan: 0 });
EV.push({ t: wt('m7', 3) - .2, type: 'chalk', d: .5, pan: -.4 }, { t: wt('m7', 5) - .2, type: 'chalk', d: .6, pan: -.3 }, { t: wt('m7', 9) - .3, type: 'paper', pan: .2 }, { t: wt('m7', 13) - .2, type: 'flag', i: 0, pan: .1 }, { t: wt('m7', 13) + .1, type: 'flag', i: 1, pan: .2 }, { t: wt('m7', 15), type: 'ding', pan: .2 });
EV.push({ t: VEND(LAST) + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
