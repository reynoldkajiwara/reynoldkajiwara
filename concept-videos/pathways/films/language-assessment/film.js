// Language assessment and test development (vertical pathway film, 1080 x 1920, 30 fps), in a warm cut-paper look:
// flat paper shapes with soft drop shadows on a textured paper ground, characters animated "on twos" (12 poses a second) like
// stop motion while the camera moves smoothly, captions in ink on strips of paper tape.
// Scene changes: the test paper slides along one long desk (a follow move), a torn-paper wipe, a vertical whip, a page turn,
// the score card grows into the next wall, the doorway's light floods into the next scene, a whip to the last desk.
import { clamp, lerp, seg, eio, eo, back, pop, settle, h1, rng, keys, states, onTwos } from './kit/util.js';
import { drawPerson } from './kit/cast.js';
import { camAt, handheld, layer, makeCanvas, whip, fillWith, tornWipe, pageTurn } from './kit/camera.js';
import { buildChunks, drawCaptions } from './kit/captions.js';

const W = innerWidth, H = innerHeight, FY = 840;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const M = cv.getContext('2d'); let g = M;
await document.fonts.load('800 80px Fraunces'); await document.fonts.load('600 40px Fraunces');
const DURS = await (await fetch('vo/dur.json')).json(), WORDS = await (await fetch('vo/words.json')).json(), LINES = await (await fetch('vo/lines.json')).json();
const POSTER = new URLSearchParams(location.search).has('poster');

const GAP = { a1: .35, a2: .5, a3: .55, a4: .35, a5: .6, a6: .55, a7: .6, a8: .55 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const DUR = +(VEND('a8') + 3.0).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
// palette: cream and kraft paper, tomato, mustard, teal, ink
const C = { cream: '#F4EAD5', kraft: '#D8B98E', kraftD: '#B8956A', tomato: '#E2553E', mustard: '#F0B23A', teal: '#2C8B83', tealD: '#1E655F', ink: '#2B2238', sky: '#9CCFD9', pink: '#F2A99E', cork: '#C99A64', white: '#FFFBF1', plum: '#7E4E8C' };
const ACC = { R: '#C8402B', T: '#1E7A72', P: '#7E4E8C' };
const CAP = {
  a1: [[4, 3, 3, 3], { 1: ACC.R, 7: ACC.T, 8: ACC.T, 12: ACC.R }],
  a2: [[3, 4], { 2: ACC.R, 3: ACC.R, 5: ACC.T, 6: ACC.T }],
  a3: [[3, 3, 3, 4], { 1: ACC.T, 5: ACC.R, 6: ACC.R, 8: ACC.T, 10: ACC.T, 11: ACC.T }],
  a4: [[3, 3, 3, 3], { 1: ACC.R, 3: ACC.R, 4: ACC.R, 7: ACC.T, 11: ACC.T }],
  a5: [[3, 3, 4, 4, 3], { 2: ACC.R, 3: ACC.R, 6: ACC.T, 7: ACC.T, 11: ACC.R, 12: ACC.R, 15: ACC.R, 16: ACC.R }],
  a6: [[2, 3, 3, 3, 3], { 2: ACC.T, 3: ACC.T, 7: ACC.R, 8: ACC.R, 12: ACC.T, 13: ACC.T }],
  a7: [[2, 3, 4, 3, 3, 4, 3], { 5: ACC.R, 6: ACC.R, 11: ACC.R, 13: ACC.R, 16: ACC.T, 20: ACC.P, 21: ACC.P }],
  a8: [[2, 3, 3, 3, 3], { 3: ACC.R, 4: ACC.R, 8: ACC.T, 13: ACC.T }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const TR = [
  { a: 'desk', b: 'title', kind: 'torn', t0: VO.a2 - .45, d: .75 },
  { a: 'title', b: 'board', kind: 'vwhip', t0: VO.a3 - .4, d: .45 },
  { a: 'board', b: 'raters', kind: 'page', t0: VO.a5 - .5, d: .8 },
  { a: 'raters', b: 'home', kind: 'card', t0: VO.a6 - .45, d: .75 },
  { a: 'home', b: 'field', kind: 'door', t0: VO.a7 - .5, d: .75 },
  { a: 'field', b: 'study', kind: 'whip', t0: VO.a8 - .4, d: .42 },
];
const SCENE_AT = t => { let s = 'desk'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };

// ───────── paper helpers
const NOISE = (() => { const c = makeCanvas(256, 256), x = c.getContext('2d'), R = rng(77), im = x.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) { const v = 200 + R() * 55 - (R() < .02 ? 60 : 0); im.data[i * 4] = v; im.data[i * 4 + 1] = v * .97; im.data[i * 4 + 2] = v * .9; im.data[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); return c; })();
let PAT = null;
let BOIL = 0;     // changes 12 times a second: cut shapes shift a hair, like stop motion
const jit = (k, a = 1) => (h1(k * 13.1 + BOIL * 7.7) - .5) * a;
function shadowOn(d = 1) { g.shadowColor = 'rgba(70,40,18,.3)'; g.shadowBlur = 10 * d; g.shadowOffsetX = 3 * d; g.shadowOffsetY = 6 * d; }
function cut(x, y, w, h, r, col, k = 0, d = 1, rot = 0) {     // a cut-paper rounded rectangle with its shadow
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot + jit(k, .008)); shadowOn(d); g.fillStyle = col; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, r); g.fill(); g.restore();
}
function cutPath(p, col, d = 1) { g.save(); shadowOn(d); g.fillStyle = col; g.fill(p); g.restore(); }
function blob(x, y, rx, ry, col, k = 0, d = 1) { g.save(); g.translate(x, y); shadowOn(d); g.fillStyle = col; g.beginPath();
  for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.2832, r = 1 + .06 * Math.sin(a * 3 + k) + jit(k + i, .02); i ? g.lineTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r) : g.moveTo(Math.cos(a) * rx * r, Math.sin(a) * ry * r); } g.closePath(); g.fill(); g.restore(); }
function ground(cam, col, depth = 1) {    // the paper ground, textured, moving with its layer
  layer(g, cam, W, FY, depth); if (!PAT) PAT = g.createPattern(NOISE, 'repeat');
  g.fillStyle = col; g.fillRect(-4000, -4000, 8000, 8000);
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .35; g.fillStyle = PAT; g.fillRect(-4000, -4000, 8000, 8000); g.restore();
}
function label(text, x, y, size, col = C.ink, rot = 0, s = 1, weight = 800) { if (s <= .001) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.font = `${weight} ${size}px Fraunces`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }
function tape(x, y, w, rot, s = 1) { if (s <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = 'rgba(255,246,214,.78)'; g.fillRect(-w / 2, -16, w, 32); g.restore(); }
function pin(x, y, col = C.tomato) { g.save(); shadowOn(.6); g.fillStyle = col; g.beginPath(); g.arc(x, y, 13, 0, 6.3); g.fill(); g.restore(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x - 4, y - 4, 4, 0, 6.3); g.fill(); }
function itemCard(x, y, s, k, filled = -1, rot = 0) {     // a test item: a prompt line and four answer bubbles
  if (s <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  cut(-110, -140, 220, 280, 10, C.white, k);
  g.fillStyle = 'rgba(43,34,56,.55)'; g.fillRect(-80, -110, 160, 12); g.fillRect(-80, -86, 120, 12);
  for (let i = 0; i < 4; i++) { g.strokeStyle = C.ink; g.lineWidth = 4; g.beginPath(); g.arc(-62, -30 + i * 44, 13, 0, 6.3); g.stroke(); g.fillStyle = 'rgba(43,34,56,.35)'; g.fillRect(-36, -36 + i * 44, 90 - i * 10, 10);
    if (i === filled) { g.fillStyle = C.ink; g.beginPath(); g.arc(-62, -30 + i * 44, 10, 0, 6.3); g.fill(); } }
  g.restore();
}
function pencil(x, y, rot, s = 1) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); shadowOn(.6); g.fillStyle = C.mustard; g.fillRect(-90, -11, 150, 22); g.restore();
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = '#F6D7A8'; g.beginPath(); g.moveTo(60, -11); g.lineTo(92, 0); g.lineTo(60, 11); g.fill(); g.fillStyle = C.ink; g.beginPath(); g.moveTo(82, -4); g.lineTo(92, 0); g.lineTo(82, 4); g.fill(); g.fillStyle = C.pink; g.fillRect(-104, -11, 16, 22); g.restore(); }
const person = (id, p, t) => drawPerson(g, id, p, onTwos(t), 'paper');

// ───────── scene 1: the exam desk, and who made the test
const SLIDE = [wt('a1', 6) - .1, wt('a1', 9) + .2];      // "built by someone": the test paper slides along the desk to its maker
function deskCam(t) { return handheld(camAt(t, [[0, 0, -230, 1.3], [SLIDE[0], 30, -240, 1.25], [SLIDE[1] + .2, 1150, -250, 1.2], [VEND('a1'), 1180, -260, 1.3], [TR[0].t0 + TR[0].d, 1180, -300, 1.5]]), t, .7); }
function deskScene(t) {
  const cam = deskCam(t);
  ground(cam, C.cream, .6);
  layer(g, cam, W, FY, .6);
  // a far wall with a window strip and a clock
  for (let i = 0; i < 6; i++) cut(-700 + i * 520, -1250, 300, 380, 22, C.sky, i, .7);
  layer(g, cam, W, FY, 1);
  // floor
  g.fillStyle = C.kraft; g.fillRect(-1500, 0, 4000, 1200); g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .3; g.fillStyle = PAT; g.fillRect(-1500, 0, 4000, 1200); g.restore();
  // one long desk from the exam seat to the developer's bench
  cut(-200, -230, 1700, 40, 14, C.teal, 1); cut(-170, -195, 30, 195, 8, C.tealD, 2); cut(1420, -195, 30, 195, 8, C.tealD, 3); cut(640, -195, 30, 195, 8, C.tealD, 4);
  // the student, sitting the test
  const look = t < SLIDE[0] ? [.3, .9] : t < SLIDE[1] ? [.9, .1] : [.9, -.2];
  person('student', { x: -40, y: -10, s: 1.0, sit: 1, turn: keys(t, [[0, .5], [SLIDE[0], .5], [SLIDE[0] + .4, .9]]), gaze: look, noShadow: true,
    expr: states(t, [[0, 'unsure'], [SLIDE[0] + .1, 'curious']]), armR: states(t, [[0, 'type'], [SLIDE[0] - .2, 'open']]), armL: states(t, [[0, 'type'], [SLIDE[0], 'rest']]) }, t);
  cut(-340, -460, 90, 250, 30, C.tomato, 5); cut(-350, -220, 200, 26, 12, C.tomato, 6);   // chair (in front of the far leg)
  // the test paper: on the desk, then sliding along it
  const u = eio(seg(t, SLIDE[0], SLIDE[1])), px = lerp(150, 1020, u), py = -262 - Math.sin(u * Math.PI) * 90;
  g.save(); g.translate(px, py); g.rotate(lerp(-.08, .1, u) + Math.sin(u * 9) * .05 * (u > 0 && u < 1)); g.scale(1, .45); itemCard(0, 0, 1.1, 9, t < SLIDE[0] ? 1 : -1); g.restore();
  if (t < SLIDE[0]) pencil(210, -280, -.5 + Math.sin(onTwos(t) * 12) * .05, .8);
  // the developer at her bench: cards, scissors, a pinned test draft
  for (let i = 0; i < 3; i++) itemCard(880 + i * 150, -760 + (i % 2) * 30, .7, 20 + i, i, -.06 + i * .05);
  person('mentor', { x: 1180, y: 0, s: 1.04, turn: keys(t, [[0, -.5], [SLIDE[1], -.5], [SLIDE[1] + .4, -.1]]), gaze: t < SLIDE[1] ? [-.9, .5] : [0, 0],
    expr: states(t, [[0, 'curious'], [SLIDE[1], 'pleased']]), armL: states(t, [[0, 'hold'], [SLIDE[1] - .1, 'present'], [wt('a1', 11), 'wave']]), armR: 'rest',
    prop: t < SLIDE[1] - .1 ? { type: 'paper', hand: 'L', rot: .1 } : null }, t);
  return cam;
}

// ───────── scene 2: the title card with the cast
function titleCam(t) { return handheld(camAt(t, [[TR[0].t0, 0, -420, 1.0], [VO.a2 + 1.5, 0, -430, 1.12], [TR[1].t0 + .4, 0, -440, 1.15]]), t, .6); }
function titleScene(t) {
  const cam = titleCam(t);
  ground(cam, '#EFC9A0', 1);
  layer(g, cam, W, FY, 1);
  for (let i = 0; i < 9; i++) blob(-560 + i * 140, -1180 + (i % 2) * 60, 120, 90, i % 2 ? C.pink : '#F6D3B4', i, .6);
  const st = VO.a2 - .1;
  const strips = [['Language', -930, C.tomato, -.03, 0], ['assessment', -800, C.ink, .02, .12], ['and test', -650, C.teal, -.02, wt('a2', 4) - VO.a2 - .2], ['development', -520, C.plum, .025, wt('a2', 6) - VO.a2 - .2]];
  for (const [txt, y, col, rot, d] of strips) {
    const s = settle(t, st + d, .55); if (s <= 0) continue;
    g.save(); g.translate(0, y); g.rotate(rot + jit(y, .01)); g.scale(s, s); g.font = '800 92px Fraunces'; const w = g.measureText(txt).width + 64;
    cut(-w / 2, -62, w, 118, 6, col === C.ink ? C.mustard : C.white, y); label(txt, 0, 2, 92, col === C.ink ? C.ink : col); g.restore();
    tape(-g.measureText(txt).width / 2 - 30, y - 50, 90, -.5, s);
  }
  // the cast peeks up from below, one by one
  const ids = [['colleague', -300, .2], ['student', 0, 0], ['mentor', 300, .35]];
  for (const [id, x, d] of ids) { const u = settle(t, VO.a2 + .6 + d, .6); if (u <= 0) continue;
    person(id, { x, y: 300 - 420 * u, s: .78, turn: x / -800, gaze: [0, -.2], expr: 'pleased', armR: id === 'student' ? 'wave' : 'rest', armL: id === 'mentor' ? 'wave' : 'rest', noShadow: true }, t); }
  cut(-700, -250, 1400, 1100, 40, '#E48C5E', 30, 1.4);   // a paper hill they stand behind
  return cam;
}

// ───────── scenes 3-4: the corkboard (definition → tasks and rules → items, try-outs, item analysis)
function boardCam(t) {
  return handheld(camAt(t, [[TR[1].t0, -60, -500, 1.25], [VO.a3 + .4, -60, -480, 1.18], [wt('a3', 6), 120, -470, 1.08], [wt('a3', 12) + .3, 140, -470, 1.06],
    [VO.a4 + .4, 700, -470, 1.12], [wt('a4', 5), 820, -460, 1.1], [wt('a4', 7), 1000, -470, 1.06], [VO.a5 - .4, 1020, -480, 1.12]]), t, .8);
}
const ITEM_H = [.62, .48, .7, .18, .55];       // illustrative item results: one item performs badly and gets flagged
function boardScene(t) {
  const cam = boardCam(t);
  ground(cam, '#E9DCC0', .7);
  layer(g, cam, W, FY, 1);
  cut(-560, -1180, 2080, 860, 26, C.kraftD, 1, 1.4); cut(-530, -1150, 2020, 800, 18, C.cork, 2, .5);
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .25; g.fillStyle = PAT; g.fillRect(-530, -1150, 2020, 800); g.restore();
  g.fillStyle = C.kraft; g.fillRect(-1500, 0, 4000, 1200);
  // "a definition of language ability": a cloud
  const cs = settle(t, wt('a3', 4) - .1, .6);
  if (cs > 0) { g.save(); g.translate(-250, -900); g.scale(cs, cs); for (const [x, y, r] of [[-90, 10, 80], [0, -30, 100], [100, 0, 85], [10, 50, 90]]) blob(x, y, r, r * .85, C.white, x, .8);
    label('language', 0, -10, 44, C.teal); label('ability', 0, 40, 44, C.teal); g.restore(); pin(-250, -1010); }
  // tasks and scoring rules, joined to it with yarn
  const yarn = (x0, y0, x1, y1, u) => { if (u <= 0) return; g.strokeStyle = C.tomato; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 70, lerp(x0, x1, u), lerp(y0, y1, u)); g.stroke(); };
  const t1 = wt('a3', 8), t2 = wt('a3', 10);
  yarn(-150, -880, 150, -980, eo(seg(t, t1 - .3, t1 + .2))); yarn(-150, -860, 150, -640, eo(seg(t, t2 - .3, t2 + .2)));
  const ts = settle(t, t1, .55); if (ts > 0) { g.save(); g.translate(250, -980); g.scale(ts, ts); cut(-110, -80, 220, 160, 12, C.mustard, 3); label('tasks', 0, -38, 40, C.ink);
    g.fillStyle = C.white; g.beginPath(); g.roundRect(-70, -8, 80, 52, 16); g.fill(); g.beginPath(); g.roundRect(14, 0, 60, 44, 6); g.fill(); g.restore(); pin(250, -1050); }
  const rs = settle(t, t2, .55); if (rs > 0) { g.save(); g.translate(250, -680); g.scale(rs, rs); cut(-130, -80, 260, 160, 12, C.sky, 4); label('scoring', 0, -42, 38, C.ink);
    for (let i = 0; i < 4; i++) { g.fillStyle = [C.pink, C.mustard, C.teal, C.plum][i]; g.beginPath(); g.roundRect(-100 + i * 52, 0, 44, 44, 8); g.fill(); label(String(i + 1), -78 + i * 52, 24, 30, C.white); } g.restore(); pin(250, -750); }
  // items: written (pencil), tried out (bubbles fill), analyzed (bars)
  const w0 = wt('a4', 1), tr0 = wt('a4', 3), an = wt('a4', 7);
  for (let i = 0; i < 3; i++) { const s = settle(t, w0 - .2 + i * .15, .5); itemCard(640 + i * 230, -860, s * .75, 40 + i, t > tr0 + .3 + i * .2 ? (i * 2 + 1) % 4 : -1, (i - 1) * .04); if (s > 0) pin(640 + i * 230, -955); }
  if (t > w0 - .2 && t < tr0) pencil(640 + Math.sin(onTwos(t) * 9) * 40, -840 + onTwos(t) * 40 % 60, -.6, .75);
  // item analysis: a bar per item, one flagged
  const as = eo(seg(t, an - .2, an + .4));
  if (as > 0) { g.save(); g.translate(1200, -440); cut(-200, -330, 400, 360, 14, C.white, 50); g.strokeStyle = C.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(-160, -20); g.lineTo(170, -20); g.stroke();
    ITEM_H.forEach((h, i) => { const bh = 260 * h * eo(seg(t, an + i * .12, an + .5 + i * .12)); g.fillStyle = i === 3 ? C.tomato : C.teal; g.fillRect(-140 + i * 62, -20 - bh, 44, bh); });
    const fs = pop(t, an + 1.0, .4); if (fs > 0) { g.save(); g.translate(46, -150); g.rotate(.15); g.scale(fs, fs); cut(-40, -40, 80, 80, 6, C.mustard, 51); label('?', 0, 4, 60, C.ink); g.restore(); }
    g.restore(); }
  // the developer at the board
  const mx = keys(t, [[0, -320], [VO.a4 - .3, -320], [VO.a4 + .6, 450], [wt('a4', 7), 950]]), walking = t > VO.a4 - .3 && t < VO.a4 + .6 || t > wt('a4', 5) && t < wt('a4', 7);
  person('mentor', { x: mx, y: 0, s: 1.05, turn: walking ? .85 : keys(t, [[0, .5], [VO.a4 + .7, .4]]), walk: walking ? { ph: t * 8, amt: 1 } : null,
    gaze: [.6, -.8], expr: states(t, [[0, 'neutral'], [wt('a3', 4), 'curious'], [wt('a3', 10), 'pleased'], [an + .9, 'unsure']]),
    armR: walking ? 'rest' : states(t, [[0, 'rest'], [wt('a3', 2), 'point'], [wt('a3', 12), 'rest'], [VO.a4 + .7, 'present'], [wt('a4', 5), 'rest'], [an + .2, 'point']]),
    armL: t > an ? 'hold' : 'rest', prop: t > an ? { type: 'tablet', hand: 'L', s: .8 } : null }, t);
  // test takers trying the items out: a row of paper heads along the bottom
  layer(g, cam, W, FY, 1.25);
  const tryIn = eo(seg(t, tr0 - .3, tr0 + .3)) * (1 - eo(seg(t, an, an + .4)));
  if (tryIn > 0) for (let i = 0; i < 5; i++) { const x = 500 + i * 200, y = 280 - 160 * tryIn + Math.sin(onTwos(t) * 3 + i) * 4; blob(x, y + 110, 110, 80, [C.plum, C.tealD, C.tomato, '#5B4A3A', C.plum][i], i, 1); blob(x, y - 30, 66, 70, ['#7A4A30', '#F0C29E', '#B8774E', '#3A2A22', '#C98E66'][i], i + 7, 1); }
  return cam;
}

// ───────── scene 5: rating scales and two raters
function ratersCam(t) { return handheld(camAt(t, [[TR[2].t0, 0, -820, 1.2], [VO.a5 + 1.2, 0, -800, 1.1], [wt('a5', 6), 0, -420, 1.05], [wt('a5', 11), 0, -400, 1.1], [wt('a5', 13), 0, -420, 1.12], [VO.a6, 0, -420, 1.16]]), t, .8); }
function ratersScene(t) {
  const cam = ratersCam(t);
  ground(cam, '#CFE3DE', .8);
  layer(g, cam, W, FY, 1);
  // the rating scale: six segments land one by one
  const sc0 = wt('a5', 2) - .2;
  cut(-470, -940, 940, 200, 20, C.white, 1, 1.2);
  for (let i = 0; i < 6; i++) { const s = settle(t, sc0 + i * .1, .5); if (s <= 0) continue; g.save(); g.translate(-375 + i * 150, -840); g.scale(s, s);
    cut(-66, -66, 132, 132, 14, [C.pink, '#F4C59A', C.mustard, '#B7D98A', C.teal, C.plum][i], 10 + i); label(String(i + 1), 0, 6, 70, i > 3 ? C.white : C.ink); g.restore(); }
  g.fillStyle = C.kraft; g.fillRect(-1500, 0, 3000, 1200);
  // a response to score: a page with a sound wave, between the two raters
  const resp = settle(t, wt('a5', 9) - .2, .5);
  if (resp > 0) { g.save(); g.translate(0, -470); g.scale(resp, resp); cut(-90, -110, 180, 220, 12, C.white, 20); g.strokeStyle = C.tomato; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i <= 12; i++) { const x = -60 + i * 10, a = 40 * Math.sin(i * 1.3 + onTwos(t) * 10) * Math.sin(i / 12 * Math.PI); i ? g.lineTo(x, a) : g.moveTo(x, a); } g.stroke(); g.restore(); }
  // the table and the two raters behind it
  const same = wt('a5', 14);
  const card = (id, x, turn) => person(id, { x, y: -60, s: 1.0, turn, noShadow: true, gaze: t < same - .4 ? [-Math.sign(x) * .7, .4] : [0, 0],
    expr: states(t, [[0, 'neutral'], [wt('a5', 9), 'curious'], [same, 'pleased']]), armR: states(t, [[0, 'rest'], [same - .25, 'raise', .18]]), armL: states(t, [[0, 'rest'], [wt('a5', 9), 'think'], [same - .4, 'rest']]),
    prop: t > same - .25 ? { type: 'card', hand: 'R', s: 1.25, dy: -100, text: '4', color: C.white, ink: C.teal, font: 'Fraunces', rot: x < 0 ? -.08 : .08 } : null, squash: -.14 * Math.exp(-Math.pow((t - same) / .1, 2)) }, t);
  const trainIn = settle(t, wt('a5', 6) - .3, .6);
  if (trainIn > 0) { g.save(); g.translate(0, (1 - trainIn) * 300); card('mentor', -230, .35); card('colleague', 230, -.35); g.restore(); }
  cut(-560, -240, 1120, 50, 14, C.tomato, 30, 1.2); cut(-520, -195, 1040, 195, 0, '#C8452F', 31, .6);
  // a thread of agreement between the two cards
  const ag = eo(seg(t, same + .2, same + .7));
  if (ag > 0) { g.strokeStyle = C.teal; g.lineWidth = 8; g.setLineDash([18, 14]); g.beginPath(); g.moveTo(-170, -620); g.quadraticCurveTo(0, -700, lerp(-170, 170, ag), -620); g.stroke(); g.setLineDash([]);
    const ck = pop(t, same + .6, .45); if (ck > 0) { g.save(); g.translate(0, -690); g.scale(ck, ck); g.strokeStyle = C.teal; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(-28, 0); g.lineTo(-6, 22); g.lineTo(34, -26); g.stroke(); g.restore(); } }
  return cam;
}
const CARD_COL = '#FFFBF1';

// ───────── scene 6: the way in (part-time rating at home; contract rating or item writing as the door in)
function homeCam(t) { return handheld(camAt(t, [[TR[3].t0, -260, -330, 1.4], [VO.a6 + .6, -260, -300, 1.2], [wt('a6', 7), -180, -300, 1.1], [wt('a6', 10), 120, -300, 1.08], [TR[4].t0 + .2, 470, -420, 1.4]]), t, .8); }
const DOOR = { x: 520, y: -260, w: 230, h: 460 };
function homeScene(t) {
  const cam = homeCam(t);
  ground(cam, CARD_COL, .8);
  layer(g, cam, W, FY, 1);
  g.fillStyle = '#F3D9B6'; g.fillRect(-1500, -1600, 3000, 1600); g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .3; g.fillStyle = PAT; g.fillRect(-1500, -1600, 3000, 1600); g.restore();
  g.fillStyle = C.kraftD; g.fillRect(-1500, 0, 3000, 1200);
  // a wall clock showing a short shift, and a calendar
  const ck = settle(t, wt('a6', 7) - .2, .55);
  if (ck > 0) { g.save(); g.translate(-520, -800); g.scale(ck, ck); g.save(); shadowOn(); g.fillStyle = C.white; g.beginPath(); g.arc(0, 0, 100, 0, 6.3); g.fill(); g.restore();
    g.fillStyle = 'rgba(226,85,62,.45)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 86, -Math.PI / 2, -Math.PI / 2 + Math.PI * .6 * eo(seg(t, wt('a6', 7), wt('a6', 8) + .4))); g.fill();
    g.strokeStyle = C.ink; g.lineWidth = 8; g.lineCap = 'round'; const a = onTwos(t) * 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * 70, -Math.cos(a) * 70); g.stroke(); g.restore(); }
  // the colleague rating speaking responses at home
  cut(-640, -300, 560, 36, 12, C.teal, 2); cut(-610, -264, 28, 264, 8, C.tealD, 3); cut(-140, -264, 28, 264, 8, C.tealD, 4);
  person('colleague', { x: -330, y: -10, s: 1, sit: 1, turn: -.3, noShadow: true, gaze: [-.3, .6], expr: states(t, [[0, 'curious'], [wt('a6', 4), 'pleased']]), armR: 'type', armL: 'type', talk: 0 }, t);
  // the laptop, playing a spoken response
  cut(-650, -450, 190, 135, 10, C.ink, 9); g.fillStyle = C.sky; g.fillRect(-636, -436, 162, 105); cut(-680, -318, 250, 18, 6, '#8C8C9C', 10);
  for (let i = 0; i < 4; i++) { const a = 26 * Math.abs(Math.sin(onTwos(t) * 8 + i)); g.fillStyle = C.tomato; g.fillRect(-615 + i * 34, -385 - a / 2, 18, a); }
  // the door: rater, item writer
  const ds = settle(t, wt('a6', 12) - .3, .6), open = eo(seg(t, wt('a6', 13), wt('a6', 13) + .6));
  if (ds > 0) {
    g.save(); g.translate(DOOR.x, DOOR.y); g.scale(1, ds);
    cut(-DOOR.w / 2 - 24, -DOOR.h / 2 - 24, DOOR.w + 48, DOOR.h + 24, 10, C.kraftD, 60);
    g.fillStyle = '#FFF4C8'; g.fillRect(-DOOR.w / 2, -DOOR.h / 2, DOOR.w, DOOR.h);
    g.save(); shadowOn(); g.fillStyle = C.teal; g.beginPath(); g.moveTo(-DOOR.w / 2, -DOOR.h / 2); g.lineTo(-DOOR.w / 2 + DOOR.w * (1 - .75 * open), -DOOR.h / 2 - 20 * open); g.lineTo(-DOOR.w / 2 + DOOR.w * (1 - .75 * open), DOOR.h / 2 + 20 * open); g.lineTo(-DOOR.w / 2, DOOR.h / 2); g.fill(); g.restore();
    g.restore();
    for (const [txt, dy, d, col] of [['rater', -380, 0, C.mustard], ['item writer', -300, .2, C.pink]]) { const s = pop(t, wt('a6', 12) + d, .45); if (s <= 0) continue;
      g.save(); g.translate(DOOR.x + 40, DOOR.y + dy); g.rotate(-.06 + d * .2); g.scale(s, s); g.font = '800 46px Fraunces'; const w = g.measureText(txt).width + 50; cut(-w / 2, -36, w, 72, 8, col, 70 + d * 10); label(txt, 0, 2, 46); g.restore(); }
  }
  // the student walks to the door
  const w0 = wt('a6', 9), w1 = TR[4].t0 + .1, walking = t > w0 && t < w1;
  if (t > w0 - .1) person('student', { x: lerp(-60, 470, eo(seg(t, w0, w1))), y: 0, s: 1, turn: .85, walk: walking ? { ph: t * 8, amt: 1 } : null, gaze: [.8, -.2], expr: 'curious', armR: 'rest', armL: 'rest' }, t);
  return cam;
}

// ───────── scene 7: the catch, a small field
function fieldCam(t) { return handheld(camAt(t, [[TR[4].t0, 0, -330, 1.6], [VO.a7 + .8, 0, -330, 1.25], [wt('a7', 5), 0, -380, .95], [wt('a7', 14), -40, -420, .92], [wt('a7', 17), 100, -760, 1.02], [VO.a8, 120, -800, 1.06]]), t, .8); }
function fieldScene(t) {
  const cam = fieldCam(t);
  ground(cam, '#FFF4C8', .4);
  layer(g, cam, W, FY, .5);
  for (let i = 0; i < 5; i++) blob(-900 + i * 450, -900 + (i % 2) * 80, 160, 60, C.white, i, .5);
  layer(g, cam, W, FY, 1);
  // the field: a small paper island with a few buildings
  const small = eo(seg(t, wt('a7', 4), wt('a7', 6) + .3));
  blob(0, 80, 520, 120, '#9CC98A', 1, 1.2); blob(0, 130, 470, 90, '#7DB06C', 2, .8);
  for (const [x, w, h, col, d] of [[-330, 130, 170, C.sky, 0], [-150, 110, 120, C.pink, .12], [330, 140, 150, C.mustard, .24]]) { const s = settle(t, wt('a7', 5) + d, .5); if (s <= 0) continue;
    g.save(); g.translate(x, 20); g.scale(1, s); cut(-w / 2, -h, w, h, 8, col, x); g.fillStyle = 'rgba(43,34,56,.3)'; for (let k = 0; k < 4; k++) g.fillRect(-w / 2 + 18 + (k % 2) * (w / 2 - 10), -h + 24 + Math.floor(k / 2) * 46, 26, 26); g.restore(); }
  // contract or seasonal: calendar pages tearing off and fluttering away
  const cs = settle(t, wt('a7', 8) - .2, .5);
  if (cs > 0) { g.save(); g.translate(350, -620); g.scale(cs, cs); cut(-100, -110, 200, 220, 10, C.white, 80); cut(-100, -110, 200, 50, [10, 10, 0, 0], C.tomato, 81); g.restore();
    for (let i = 0; i < 4; i++) { const u = seg(t, wt('a7', 10) + i * .3, wt('a7', 10) + i * .3 + 1.4); if (u <= 0 || u >= 1) continue;
      g.save(); g.translate(350 + u * 420 + Math.sin(u * 8 + i) * 40, -600 - u * 300 + Math.sin(u * 5) * 60); g.rotate(u * 5 + i); g.scale(1 - u * .3, 1 - u * .3); cut(-80, -90, 160, 180, 8, C.white, 90 + i); g.restore(); } }
  // the secure jobs, up a hill, behind a graduate degree
  const gs = settle(t, wt('a7', 16) - .3, .7);
  if (gs > 0) { g.save(); g.translate(0, -700); g.scale(gs, gs);
    blob(0, 120, 380, 110, '#B7D98A', 5, 1); cut(-170, -240, 340, 330, 12, C.plum, 100); g.fillStyle = 'rgba(255,255,255,.25)'; for (let k = 0; k < 6; k++) g.fillRect(-130 + (k % 3) * 95, -200 + Math.floor(k / 3) * 100, 60, 60);
    // the gate, topped by a mortarboard
    cut(-60, -20, 120, 120, 6, C.ink, 101); g.save(); shadowOn(); g.fillStyle = C.ink; g.beginPath(); g.moveTo(-110, -330); g.lineTo(0, -380); g.lineTo(110, -330); g.lineTo(0, -280); g.closePath(); g.fill(); g.restore();
    g.fillStyle = C.ink; g.fillRect(-50, -320, 100, 50); g.strokeStyle = C.mustard; g.lineWidth = 6; g.beginPath(); g.moveTo(0, -330); g.lineTo(80, -300); g.lineTo(80, -250); g.stroke();
    g.restore(); }
  person('student', { x: -40, y: 20, s: lerp(1.0, .7, small), turn: keys(t, [[0, .1], [wt('a7', 8), .1], [wt('a7', 8) + .3, .5], [wt('a7', 15), .2]]), noShadow: true,
    gaze: t < wt('a7', 8) ? [0, .3] : t < wt('a7', 15) ? [.8, -.6] : [.2, -1], expr: states(t, [[0, 'curious'], [wt('a7', 5), 'unsure'], [wt('a7', 16), 'curious']]),
    armL: states(t, [[0, 'rest'], [wt('a7', 5), 'think'], [wt('a7', 14), 'rest']]), armR: states(t, [[0, 'rest'], [wt('a7', 17), 'point']]) }, t);
  return cam;
}

// ───────── scene 8: first steps at the student's desk
function studyCam(t) { return handheld(camAt(t, [[TR[5].t0, 40, -260, 1.3], [VO.a8 + 1.6, 40, -260, 1.22], [wt('a8', 12), 80, -280, 1.25], [VEND('a8') + .5, 40, -300, 1.12], [DUR, 30, -300, 1.08]]), t, .6); }
function studyScene(t) {
  const cam = studyCam(t);
  ground(cam, '#F7DCC4', .8);
  layer(g, cam, W, FY, .8);
  for (let i = 0; i < 4; i++) cut(-900 + i * 600, -1250, 360, 420, 22, C.sky, i, .7);
  layer(g, cam, W, FY, 1);
  g.fillStyle = C.kraft; g.fillRect(-1500, 0, 3000, 1200);
  cut(-140, -230, 760, 40, 14, C.plum, 1); cut(-110, -195, 30, 195, 8, '#5E3A6A', 2); cut(560, -195, 30, 195, 8, '#5E3A6A', 3);
  const b1 = wt('a8', 3), b2 = wt('a8', 7), rT = wt('a8', 13);
  person('student', { x: -150, y: -10, s: 1.02, sit: 1, noShadow: true, turn: keys(t, [[0, .5], [VEND('a8') + .2, .1]]), gaze: t < rT ? [.9, .3] : [.9, -.1],
    expr: states(t, [[0, 'curious'], [b2 + .3, 'pleased']]), armR: states(t, [[0, 'rest'], [b1 - .2, 'present'], [b2 + .5, 'type'], [VEND('a8') + .2, 'wave']]), armL: states(t, [[0, 'rest'], [rT - .2, 'type']]) }, t);
  cut(-430, -460, 90, 250, 30, C.teal, 5); cut(-440, -220, 200, 26, 12, C.teal, 6);
  // two books land on the desk
  const book = (y, txt, col, t0, k) => { const s = settle(t, t0, .5); if (s <= 0) return; g.save(); g.translate(200, y - (1 - Math.min(1, s)) * 200); g.rotate((k ? .03 : -.04) + jit(k, .01)); cut(-230, -30, 460, 60, 8, col, 40 + k); label(txt, 0, 2, 38, C.white, 0, 1, 800); g.restore(); };
  book(-262, 'Language assessment', C.tomato, b1 - .1, 0); book(-322, 'Statistics', C.teal, b2 - .1, 1);
  // the laptop running R, drawing a small chart
  const ls = settle(t, rT - .3, .5);
  if (ls > 0) { g.save(); g.translate(440, -250); g.scale(ls, ls); cut(-130, -190, 260, 180, 12, C.ink, 50); g.fillStyle = '#FFF8E8'; g.fillRect(-114, -174, 228, 148);
    label('R', -84, -140, 44, C.teal); for (let i = 0; i < 5; i++) { const h = 90 * [.5, .7, .35, .8, .6][i] * eo(seg(t, rT + i * .1, rT + .5 + i * .1)); g.fillStyle = i === 2 ? C.tomato : C.teal; g.fillRect(-40 + i * 28, -36 - h, 20, h); }
    cut(-160, -12, 320, 22, 6, '#8C8C9C', 51); g.restore(); }
  return cam;
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { desk: deskScene, title: titleScene, board: boardScene, raters: ratersScene, home: homeScene, field: fieldScene, study: studyScene };
function drawScene(id, t, ctx) { g = ctx; PAT = null; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = C.cream; g.fillRect(0, 0, W, H); const c = SCN[id](t); g.setTransform(1, 0, 0, 1, 0, 0); return c; }
function frame(t) {
  BOIL = Math.floor(t * 12);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d);
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); g = M; M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'torn') tornWipe(M, A, B, u, 4);
    else if (tr.kind === 'vwhip') whip(M, A, B, u, 1, true);
    else if (tr.kind === 'whip') whip(M, A, B, u, 1);
    else if (tr.kind === 'page') pageTurn(M, A, B, u);
    else if (tr.kind === 'card') {    // the colleague's raised score card grows into the next wall
      const c = ratersCam(t), px = (230 + 80 - c.x) * c.z + W / 2, py = (-60 - 520 - c.y) * c.z + FY;
      fillWith(M, A, B, u, (gg, k) => { gg.save(); gg.translate(px, py); gg.scale(k * c.z, k * c.z); gg.rotate(.08); gg.fillStyle = CARD_COL; gg.shadowColor = 'rgba(70,40,18,.3)'; gg.shadowBlur = 20; gg.beginPath(); gg.roundRect(-52, -64, 104, 128, 14); gg.fill(); gg.restore(); }, CARD_COL, 30);
    } else if (tr.kind === 'door') {  // the doorway's light floods into the next scene
      const c = homeCam(t), px = (DOOR.x - c.x) * c.z + W / 2, py = (DOOR.y - c.y) * c.z + FY;
      fillWith(M, A, B, u, (gg, k) => { gg.save(); gg.translate(px, py); gg.scale(k * c.z, k * c.z); gg.fillStyle = '#FFF4C8'; gg.fillRect(-DOOR.w / 2, -DOOR.h / 2, DOOR.w, DOOR.h); gg.restore(); }, '#FFF4C8', 14);
    }
  }
  g = M; M.setTransform(1, 0, 0, 1, 0, 0);
  const vg = M.createRadialGradient(W / 2, H * .45, H * .32, W / 2, H * .5, H * .8); vg.addColorStop(0, 'rgba(60,30,10,0)'); vg.addColorStop(1, 'rgba(60,30,10,.28)'); M.fillStyle = vg; M.fillRect(0, 0, W, H);
  const te = POSTER ? 1 : eo(seg(t, VEND('a8') + .3, VEND('a8') + .9));
  if (te < .2 && !POSTER) drawCaptions(M, t, CHUNKS, 'paper');
  if (te > 0) title(te);
}
function title(a) {
  g = M; M.save(); M.globalAlpha = a;
  if (POSTER) M.translate(0, 500);   // on the poster the title sits under the characters
  M.fillStyle = 'rgba(244,234,213,.55)'; M.fillRect(0, 560, W, 620);
  const k = back(clamp(a * 1.2));
  for (const [txt, y, col, bg, rot] of [['Language', 760, C.tomato, C.white, -.03], ['assessment', 900, C.ink, C.mustard, .02]]) {
    M.save(); M.translate(504, y); M.rotate(rot); M.scale(k, k); M.font = '800 112px Fraunces'; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.fillRect(-w / 2, -76, w, 140); M.shadowColor = 'transparent';
    M.fillStyle = col; M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillText(txt, 0, 4); M.restore();
  }
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '700 50px Fraunces'; M.fillStyle = C.ink; M.fillText('and test development', 504, 1030);
  M.font = '600 36px Fraunces'; M.fillStyle = C.teal; M.fillText('PATHWAYS · BUILD', 504, 610);
  M.restore();
}

// ───────── sound events and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
EV.push({ t: .2, type: 'pencil', d: 1.6, pan: -.2 }, { t: SLIDE[0], type: 'paper', pan: -.3 }, { t: SLIDE[0] + .1, type: 'pull', d: 1.0 }, { t: SLIDE[1] - .1, type: 'land', pan: .4 });
EV.push({ t: TR[0].t0, type: 'tear', d: .7 });
EV.push({ t: VO.a2 - .1, type: 'paper', pan: -.2 }, { t: wt('a2', 4) - .2, type: 'paper', pan: .2 }, { t: wt('a2', 6) - .2, type: 'paper', pan: 0 });
for (const d of [0, .2, .35]) EV.push({ t: VO.a2 + .6 + d, type: 'pop', pan: [-.4, 0, .4][[0, .2, .35].indexOf(d)] });
EV.push({ t: TR[1].t0, type: 'whip', d: .45 });
EV.push({ t: wt('a3', 4) - .1, type: 'pop', pan: -.3 }, { t: wt('a3', 8), type: 'snip', pan: .2 }, { t: wt('a3', 10), type: 'snip', pan: .2 });
EV.push({ t: wt('a4', 1) - .2, type: 'pencil', d: 1.0, pan: .2 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('a4', 3) + .3 + i * .2, type: 'tick', pan: .3 });
for (let i = 0; i < 5; i++) EV.push({ t: wt('a4', 7) + i * .12, type: 'dot', i, n: 5, pan: .4 });
EV.push({ t: wt('a4', 7) + 1.0, type: 'pop', pan: .4 });
for (let k = 0; k < 4; k++) EV.push({ t: VO.a4 - .2 + k * .25, type: 'step', pan: -.2 + k * .1 });
EV.push({ t: TR[2].t0, type: 'flip' });
for (let i = 0; i < 6; i++) EV.push({ t: wt('a5', 2) - .2 + i * .1, type: 'land', pan: -.5 + i * .2 });
EV.push({ t: wt('a5', 9) - .2, type: 'pop', pan: 0 }, { t: wt('a5', 14) - .25, type: 'flip', pan: 0 }, { t: wt('a5', 14) + .6, type: 'ding', pan: 0 });
EV.push({ t: TR[3].t0, type: 'pull', d: .8 });
EV.push({ t: wt('a6', 7) - .2, type: 'pop', pan: -.4 }, { t: wt('a6', 12) - .3, type: 'paper', pan: .4 }, { t: wt('a6', 12), type: 'pop', pan: .4 }, { t: wt('a6', 12) + .2, type: 'pop', pan: .5 });
for (let k = 0; k < 6; k++) EV.push({ t: wt('a6', 9) + .1 + k * .22, type: 'step', pan: -.2 + k * .1 });
EV.push({ t: TR[4].t0, type: 'grow', d: .8 });
EV.push({ t: wt('a7', 5), type: 'land', pan: -.3 }, { t: wt('a7', 5) + .12, type: 'land', pan: 0 }, { t: wt('a7', 5) + .24, type: 'land', pan: .3 });
for (let i = 0; i < 4; i++) EV.push({ t: wt('a7', 10) + i * .3, type: 'tear', d: .25, pan: .4 });
EV.push({ t: wt('a7', 16) - .3, type: 'grow', d: .7 });
EV.push({ t: TR[5].t0, type: 'whip', d: .42 });
EV.push({ t: wt('a8', 3) - .1, type: 'land', pan: .2 }, { t: wt('a8', 7) - .1, type: 'land', pan: .2 }, { t: wt('a8', 13) - .3, type: 'pop', pan: .4 }, { t: VEND('a8') + .3, type: 'title' });
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
