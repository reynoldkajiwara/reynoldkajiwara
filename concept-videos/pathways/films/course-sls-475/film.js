// SLS 475, Practicum for Future Language Professionals (vertical course film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a building site where a new schoolhouse goes up, through one week. On the first morning the student comes in at the site
// gate, the mentor teacher meets her at the finished wing and hands her a book, and the classroom windows fill with speech in many
// kinds of mark; in the site office a blueprint (theory) and the real wall (practice) meet as the crane lowers a beam onto the line
// drawn for it, and a toolbox opens with tools from other courses; in the finished classroom the student sits at the back with a
// clipboard and tallies who talks, the questions asked and how errors are handled; at a doorway the colleague builds an arch over
// wooden centering that the student sets to fit the gap and then takes away piece by piece until the arch stands on its own; and at
// the finished school in the late afternoon a sign that allowed only one colour of speech comes down, and the children's own
// colours, used on purpose, hold up the new one.
// Care taken: no language, country or group is named or shown; languages are colours and marks, and every colour of speech is
// treated alike. Speech bubbles carry abstract marks. No English words on screen except the titles. No named scholar, study or
// number. No logos, brands or real people.
// Scene changes, in this order: a sideways slide, a sign swinging down (hinge), a grid of flipping tiles, a split down the middle.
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
  { a: 'site', b: 'plan', kind: 'slide', t0: VO.s2 - .55, d: .75 },
  { a: 'plan', b: 'class', kind: 'hinge', t0: VO.s3 - .6, d: .8 },
  { a: 'class', b: 'arch', kind: 'tiles', t0: VO.s4 - .6, d: .8 },
  { a: 'arch', b: 'yard', kind: 'split', t0: VO.s5 - .6, d: .8 },
];
const SCENE_AT = t => { let s = 'site'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .4); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const CAPY = 400;

const C = { sky: '#CFE3EA', skyL: '#EAF3F1', gold: '#F3C98B', goldL: '#F8E2B8', goldH: '#E9A877', earth: '#C9A97C', earthD: '#A9875A', gravel: '#D8C7A8',
  cream: '#F7F1E6', paper: '#FFFBF1', wallS: '#F2E4C8', wallSD: '#DCC9A4', trim: '#2C8B83', roof: '#B5523C', roofD: '#8E3B2B', brick: '#C4643F', brickD: '#9E4A2C', brickL: '#DB8460',
  wood: '#B98050', woodD: '#7A4E2C', woodL: '#D9A86E', steel: '#E0A93A', steelD: '#B07E22', blue: '#3D6FB0', blueD: '#274E86', blueL: '#9DBDE6', print: '#2F5E9C',
  glass: '#A9CBD6', board: '#2F4A40', ink: '#25283A', white: '#FFFDF8', red: '#D2503F', yellow: '#F1BE3C', plum: '#7A4E86', orange: '#E8893A', teal: '#2C8B83', green: '#4E9A6B' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
// languages as colours: the new (target) language is blue; the learners' other languages are orange, green and plum
const LANG = [C.blue, C.orange, C.green, C.plum];
const CAP = {
  s1: [[3, 2, 2, 2, 2, 2, 2], { 4: ACC.T, 6: ACC.T, 7: ACC.B, 13: ACC.P }],
  s2: [[3, 3, 3, 2, 3, 3, 3, 4], { 3: ACC.B, 5: ACC.R, 13: ACC.T }],
  s3: [[3, 2, 4, 3, 2, 2, 3, 3], { 6: ACC.B, 10: ACC.T, 12: ACC.R, 14: ACC.P, 19: ACC.R }],
  s4: [[1, 3, 3, 3, 3, 3, 3, 3, 3], { 9: ACC.T, 10: ACC.T, 16: ACC.B, 20: ACC.R, 24: ACC.P }],
  s5: [[3, 3, 3, 3, 3, 3, 3, 3, 3], { 3: ACC.R, 7: ACC.B, 20: ACC.T, 23: ACC.P, 25: ACC.T }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F', '#D8A47A'];
const TOPS = [C.red, C.teal, C.yellow, C.plum, C.orange, C.green, C.blue, '#C46A8A'];
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round'; g().lineJoin = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'block') { for (let i = 0; i < ww / 34; i++) g().fillRect(x + i * 34, yy - 8, 24 - (i % 2) * 8, 14); }
    else if (kind === 'zig') { g().beginPath(); for (let i = 0; i <= 10; i++) { const xx = x + ww * i / 10; i ? g().lineTo(xx, yy + (i % 2 ? -9 : 9)) : g().moveTo(xx, yy); } g().stroke(); }
    else { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } } }
  g().restore();
}
const KINDS = ['wave', 'dot', 'block', 'zig'];
function bubble(x, y, s, kind, col = C.white, ink = 'rgba(43,34,56,.6)', k = 0, tail = -1, rows = 2) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s);
  const tp = new Path2D(); tp.moveTo(-20 * tail, 40); tp.lineTo(-70 * tail, 100); tp.lineTo(30 * tail, 46); tp.closePath(); P.cutPath(tp, col, .5, 0);
  blob(0, 0, 120, 70, col, k, .6, .2); marks(kind, -76, -18 - (rows - 2) * 14, 152, rows, ink, 30);
  g().restore();
}
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function cross(x, y, s, col = ACC.R, w = 9) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = w; g().lineCap = 'round'; g().beginPath(); g().moveTo(-20, -20); g().lineTo(20, 20); g().moveTo(20, -20); g().lineTo(-20, 20); g().stroke(); g().restore(); }
function cloud(x, y, s, k, col = C.white) { g().save(); g().translate(x, y); g().scale(s, s); blob(0, 0, 120, 46, col, k, .3, .2); blob(-80, 14, 70, 34, col, k + 1, .3, 0); blob(90, 12, 80, 36, col, k + 2, .3, 0); g().restore(); }
function kid(x, y, s, i, t, look = 0) { P.child(x, y, s, SKIN[i % 8], TOPS[i % 8], 300 + i * 3, t, look); }
// a brick at (x, y), w x h, rotated
function brick(x, y, w, h, k, rot = 0, s = 1, col = C.brick) { if (s <= 0) return; g().save(); g().translate(x, y); g().rotate(rot); g().scale(s, s); cut(-w / 2, -h / 2, w, h, 4, (k % 3) ? col : C.brickL, k, .35, 0, .25); g().restore(); }
// a hard-hat shape (an icon on the site sign and the toolbox)
function hat(x, y, s, col = C.steel) { g().save(); g().translate(x, y); g().scale(s, s); const p = new Path2D(); p.moveTo(-50, 0); p.bezierCurveTo(-50, -60, 50, -60, 50, 0); p.closePath(); P.cutPath(p, col, .4, .1); cut(-66, -4, 132, 16, 8, C.steelD, 1, .3); g().restore(); }

// the schoolhouse: a finished left wing with windows and a door, a right wing still in brick under scaffolding
function school(t, k0, built = 0, winFill = 0, lit = 0) {
  // finished wing
  cut(-560, -880, 560, 720, 6, C.wallS, k0, .7); const rf = new Path2D(); rf.moveTo(-600, -880); rf.lineTo(-280, -1070); rf.lineTo(40, -880); rf.closePath(); P.cutPath(rf, C.roof, .6, .2);
  cut(-560, -890, 600, 22, 6, C.roofD, k0 + 1, .3);
  for (let i = 0; i < 2; i++) { const wx = -500 + i * 180; cut(wx, -760, 130, 150, 10, lit ? '#FFE3A6' : C.glass, k0 + 2 + i, .3); cut(wx - 6, -616, 142, 14, 4, C.trim, k0 + 6 + i, .2); }
  cut(-150, -420, 120, 260, 50, C.trim, k0 + 9, .5); blob(-54, -290, 8, 8, C.yellow, k0 + 10, .1, 0);
  // the new wing in brick: rows built up to `built` (0..1)
  const rows = 12, bw = 92, bh = 54;
  for (let r = 0; r < rows; r++) { if (r / rows > built) break; for (let c = 0; c < 6; c++) brick(40 + c * bw + (r % 2 ? bw / 2 : 0) + bw / 2 - 10, -190 - r * bh, bw - 8, bh - 8, k0 + 20 + r * 7 + c); }
  // windows: speech in many kinds of mark fills them
  for (let i = 0; i < 2; i++) { const s = clamp(winFill * 2.2 - i * .4); if (s > 0) { g().save(); g().translate(-435 + i * 180, -690); g().scale(Math.min(1, s), Math.min(1, s)); for (let j = 0; j < 2; j++) bubble(-22 + j * 44, -16 + j * 26, .32, KINDS[(i * 2 + j) % 4], C.white, LANG[(i * 2 + j + 1) % 4], k0 + 100 + i * 4 + j, j ? 1 : -1); g().restore(); } }
}
function scaffold(x0, x1, y0, y1, k0) {
  for (let x = x0; x <= x1; x += (x1 - x0) / 3) cut(x - 7, y1, 14, y0 - y1, 4, C.steel, k0 + x, .35);
  for (let y = y0 - 180; y > y1; y -= 220) cut(x0 - 20, y, x1 - x0 + 40, 18, 4, C.woodL, k0 + 50 + y, .45);
  g().strokeStyle = C.steelD; g().lineWidth = 6; g().beginPath(); for (let y = y0; y > y1 + 220; y -= 220) { g().moveTo(x0, y); g().lineTo(x1, y - 220); } g().stroke();
}
function crane(x, y, t, swing, hookY) {
  cut(x - 18, y - 1500, 36, 1500, 4, C.steel, 400, .5); for (let i = 0; i < 14; i++) { g().strokeStyle = C.steelD; g().lineWidth = 4; g().beginPath(); g().moveTo(x - 18, y - i * 105); g().lineTo(x + 18, y - i * 105 - 105); g().stroke(); }
  cut(x - 900, y - 1520, 1100, 30, 4, C.steel, 401, .5); cut(x + 120, y - 1560, 80, 80, 6, C.steelD, 402, .4);
  const hx = x - 520 + swing; g().strokeStyle = 'rgba(40,40,40,.8)'; g().lineWidth = 3; g().beginPath(); g().moveTo(hx, y - 1490); g().lineTo(hx, hookY); g().stroke();
  return hx;
}

// ───────── 0. the first morning on site: the student arrives, the mentor teacher meets her and hands her a book; the windows fill
const siteCam = glide('site', [-60, -250, .9], [-10, -215, .96]);
function siteScene(t) {
  const cam = siteCam(t);
  P.ground(cam, C.sky, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.sky, .3); band(-4000, -1700, 8000, 600, C.skyL, .2);
  for (let i = 0; i < 3; i++) cloud(-900 + ((i * 760 + t * 22) % 2200), -1520 - i * 60, .7, 910 + i * 3);
  layer(g(), cam, W, FY, .6); for (let i = 0; i < 5; i++) { cut(-1300 + i * 560, -700, 380, 700, 8, ['#D7CBB8', '#CBD7CE', '#E0CFC0'][i % 3], 950 + i, .3); for (let j = 0; j < 3; j++) cut(-1250 + i * 560 + j * 110, -620, 60, 80, 6, '#B9CDD5', 960 + i * 3 + j, .1); }
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, C.earth, .45); g().fillStyle = 'rgba(120,90,50,.18)'; for (let i = -30; i < 30; i++) g().fillRect(i * 90 + (i % 2) * 30, -120 + (i % 3) * 50, 40, 8);
  const hx = crane(820, -160, t, Math.sin(t * .9) * 30, -1090);
  brick(hx, -1060, 150, 50, 410, Math.sin(t * .9) * .05, 1, C.brickD);
  school(t, 500, .55, seg(t, wt('s1', 12) - .3, wt('s1', 14) + .4), 0);
  scaffold(40, 600, -160, -880, 520);
  // the site gate the student walks through, with a hard-hat sign
  cut(-640, -560, 26, 560, 6, C.woodD, 530, .4); cut(-440, -560, 26, 560, 6, C.woodD, 531, .4); cut(-660, -620, 260, 90, 12, C.yellow, 532, .5); hat(-530, -560, .5, C.white);
  // assisting: the mentor hands the student a book
  const give = wt('s1', 6) - .2;
  const walk = seg(t, .2, wt('s1', 3)), sx = lerp(-560, -360, eio(walk));
  person('mentor', { x: -30, y: 30, s: .86, turn: -.3, gaze: [-.6, -.5], expr: states(t, [[0, 'neutral'], [wt('s1', 3), 'pleased']]), armL: 'rest',
    armR: states(t, [[0, 'rest'], [wt('s1', 3), 'wave'], [give - .5, 'present'], [give + .6, 'rest']]), prop: t < give + .1 ? { type: 'book', hand: 'R' } : null }, t);
  person('student', { x: sx, y: 30, s: .86, turn: .3, walk: { ph: t * 6, amt: 1 - walk > .02 ? 1 : 0 }, gaze: t < wt('s1', 12) ? [.6, -.5] : [.4, -.9], expr: states(t, [[0, 'curious'], [give + .3, 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('s1', 4) - .3, 'hold'], [VEND('s1'), 'rest']]), armR: states(t, [[0, 'rest'], [give - .3, 'hold'], [give + .6, 'rest']]),
    prop: t >= give + .1 ? { type: 'book', hand: 'R' } : { type: 'paper', hand: 'L' } }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.earthD, .35);
  for (let i = 0; i < 4; i++) cut(-520 + i * 30, 150 - i * 4, 180, 50, 6, i % 2 ? C.brick : C.brickD, 560 + i, .5, (i - 1.5) * .02);
  for (let i = 0; i < 3; i++) { const cx = 380 + i * 120; const cn = new Path2D(); cn.moveTo(cx - 40, 190); cn.lineTo(cx, 60); cn.lineTo(cx + 40, 190); cn.closePath(); P.cutPath(cn, C.orange, .5, .1); cut(cx - 26, 110, 52, 16, 4, C.white, 570 + i, .1); }
  return cam;
}

// ───────── 1. the site office: the blueprint (theory) and the real wall (practice) meet as the beam is lowered onto its line;
// then a toolbox opens with tools from other courses
const planCam = glide('plan', [-30, -205, 1.0], [30, -190, 1.04]);
function planScene(t) {
  const cam = planCam(t);
  P.ground(cam, C.sky, .4); layer(g(), cam, W, FY, .4); band(-4000, -3400, 8000, 3400, C.sky, .3); band(-4000, -1500, 8000, 500, C.skyL, .2);
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, C.gravel, .45);
  const meet = wt('s2', 6), th = SPR.card(t, wt('s2', 3) - .4), pr = seg(t, wt('s2', 4) - .3, meet + .1);
  // theory: the blueprint on an easel, with a dashed line where the beam goes
  if (th > 0) { const o = Math.min(1.05, th); g().save(); g().translate(-300, -560); g().scale(o, o); cut(-14, 120, 18, 300, 4, C.woodD, 600, .4); cut(150, 120, 18, 300, 4, C.woodD, 601, .4);
    cut(-200, -260, 420, 400, 10, C.print, 602, .7); g().strokeStyle = 'rgba(255,253,248,.85)'; g().lineWidth = 5; g().strokeRect(-150, -120, 140, 220); g().strokeRect(40, -120, 140, 220);
    g().setLineDash([14, 10]); g().beginPath(); g().moveTo(-170, -160); g().lineTo(200, -160); g().stroke(); g().setLineDash([]);
    const glow = seg(t, meet - .1, meet + .5) * (1 - seg(t, meet + 1.2, meet + 1.8)); if (glow > 0) { g().strokeStyle = `rgba(241,190,60,${glow})`; g().lineWidth = 12; g().beginPath(); g().moveTo(-170, -160); g().lineTo(200, -160); g().stroke(); }
    g().restore(); }
  // practice: the real wall, two piers and a beam lowered by the crane onto them
  const wx = 300; for (let r = 0; r < 7; r++) for (const px of [-150, 150]) brick(wx + px, -190 - r * 54, 100, 46, 620 + r * 3 + (px > 0), 0, 1);
  const by = lerp(-1250, -600, eo(pr)), sway = (1 - pr) * Math.sin(t * 3) * 20;
  g().strokeStyle = 'rgba(40,40,40,.8)'; g().lineWidth = 3; g().beginPath(); g().moveTo(wx + sway, -1700); g().lineTo(wx + sway, by - 30); g().stroke();
  cut(wx - 230 + sway, by - 30, 460, 60, 6, C.woodL, 640, .7); cut(wx - 230 + sway, by + 18, 460, 12, 4, C.woodD, 641, .3);
  if (t > meet) { const sp = seg(t, meet, meet + .7); g().save(); g().globalAlpha = 1 - sp; for (let i = 0; i < 6; i++) { const a = i * 1.05; blob(wx - 200 + Math.cos(a) * 60 * sp * 2, -600 + Math.sin(a) * 40 * sp * 2, 10, 10, C.yellow, 650 + i, .1, 0); blob(wx + 200 - Math.cos(a) * 60 * sp * 2, -600 + Math.sin(a) * 40 * sp * 2, 10, 10, C.yellow, 656 + i, .1, 0); } g().restore(); }
  check(wx + 300, -700, Math.min(1, SPR.card(t, meet + .3)) * 1.1);
  // apply what they have learned: a toolbox opens and tools come out, each with a tab in its own colour
  const tb = SPR.card(t, wt('s2', 12) - .4), op = seg(t, wt('s2', 13) - .2, wt('s2', 14) + .2);
  if (tb > 0) { const o = Math.min(1.05, tb); g().save(); g().translate(-40, -90); g().scale(o, o); cut(-130, -70, 260, 90, 10, C.red, 670, .6); g().save(); g().translate(-130, -70); g().rotate(-1.2 * op); cut(0, -24, 260, 26, 8, '#A63A2E', 671, .4); g().restore(); hat(0, -16, .4, C.yellow); g().restore();
    const tools = [['trowel', C.teal], ['level', C.yellow], ['tape', C.plum], ['square', C.orange]];
    tools.forEach(([kind, col], i) => { const u = SPR.card(t, wt('s2', 15) - .2 + i * .3); if (u <= 0) return; const v = Math.min(1, u), tx = lerp(-40, -260 + i * 170, eo(v)), ty = lerp(-150, -760 - (i % 2) * 70, eo(v));
      g().save(); g().translate(tx, ty); g().rotate(Math.sin(t * 2 + i) * .06); g().scale(Math.min(1.05, u), Math.min(1.05, u));
      if (kind === 'trowel') { const p = new Path2D(); p.moveTo(-50, 0); p.lineTo(40, -30); p.lineTo(40, 30); p.closePath(); P.cutPath(p, '#B8BEC8', .4, .1); cut(40, -8, 60, 16, 6, C.woodD, 680, .3); }
      if (kind === 'level') { cut(-70, -18, 140, 36, 8, C.yellow, 681, .4); cut(-20, -10, 40, 20, 8, '#9FD9A5', 682, .1); }
      if (kind === 'tape') { blob(0, 0, 44, 44, C.plum, 683, .4, .1); blob(0, 0, 16, 16, C.white, 684, .1, 0); cut(30, 24, 50, 12, 3, C.yellow, 685, .2); }
      if (kind === 'square') { cut(-50, -50, 18, 100, 3, C.orange, 686, .3); cut(-50, 32, 100, 18, 3, C.orange, 687, .3); }
      cut(-24, 46, 48, 14, 6, col, 690 + i, .2); g().restore(); }); }
  person('student', { x: -360, y: 30, s: .86, turn: .25, gaze: t < meet ? [.5, -.8] : [.3, -.5], expr: states(t, [[0, 'curious'], [meet, 'pleased'], [wt('s2', 15), 'curious'], [VEND('s2') - .5, 'pleased']]),
    armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s2', 3) - .3, 'point'], [meet + .3, 'rest'], [wt('s2', 18), 'open'], [VEND('s2'), 'rest']]) }, t);
  person('mentor', { x: 380, y: 30, s: .86, turn: -.25, gaze: t < meet ? [-.3, -.9] : [-.6, -.5], expr: states(t, [[0, 'neutral'], [meet, 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s2', 5) - .3, 'raise'], [meet + .6, 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.earthD, .35); P.mug(-560, 180, .8, C.teal, 700); for (let i = 0; i < 3; i++) cut(420 + i * 40, 120 - i * 50, 220, 50, 6, i % 2 ? C.brickL : C.brick, 710 + i, .5);
  return cam;
}

// ───────── 2. the classroom: the student sits at the back with a clipboard and tallies who talks, the questions, how errors are handled
const classCam = glide('class', [-30, -200, 1.0], [25, -188, 1.04]);
function tally(x, y, n, col = C.ink) { g().save(); g().strokeStyle = col; g().lineWidth = 6; g().lineCap = 'round'; for (let i = 0; i < Math.floor(n); i++) { const grp = Math.floor(i / 5), j = i % 5, gx = x + grp * 92;
  g().beginPath(); if (j < 4) { g().moveTo(gx + j * 16, y - 22); g().lineTo(gx + j * 16, y + 22); } else { g().moveTo(gx - 8, y + 16); g().lineTo(gx + 58, y - 16); } g().stroke(); } g().restore(); }
function classScene(t) {
  const cam = classCam(t);
  P.ground(cam, C.wallS, .4); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3060, C.wallS, .4); band(-4000, -260, 8000, 100, C.wallSD, .3);
  // the board with abstract marks and a window
  cut(-620, -1040, 560, 360, 14, C.board, 800, .6); marks('wave', -580, -980, 220, 3, 'rgba(255,253,248,.7)', 50); marks('block', -320, -960, 220, 3, 'rgba(255,253,248,.7)', 50);
  cut(300, -1080, 240, 300, 20, C.glass, 801, .3); cut(410, -1080, 16, 300, 2, C.white, 802, .1);
  band(-4000, -160, 8000, 2400, '#CDB892', .45);
  // learners at their desks, with speech in their own colours now and then
  const kidsX = [-200, 30, 260]; kidsX.forEach((kx, i) => kid(kx, -150, .62, i + 1, t, -.6));
  kidsX.forEach((kx, i) => { cut(kx - 100, -230, 200, 26, 6, C.woodL, 810 + i, .5); cut(kx - 90, -204, 14, 60, 3, C.woodD, 813 + i, .3); cut(kx + 76, -204, 14, 60, 3, C.woodD, 816 + i, .3); });
  const talkT = [wt('s3', 11) - .1, wt('s3', 12), wt('s3', 13) + .3];
  kidsX.forEach((kx, i) => { const u = seg(t, talkT[i], talkT[i] + .25) * (1 - seg(t, talkT[i] + 1.4, talkT[i] + 1.7)); bubble(kx + 40, -520, .45 * u, KINDS[i], C.white, LANG[i + 1], 820 + i, 1); });
  // the mentor teacher at the board asks a question; an error is handled with a gentle repeat
  const q = seg(t, wt('s3', 14) - .2, wt('s3', 14) + .1) * (1 - seg(t, wt('s3', 17), wt('s3', 17) + .3));
  if (q > 0) { bubble(-260, -760, .5 * q, 'dot', C.white, 'rgba(43,34,56,.6)', 830, 1, 1); g().save(); g().globalAlpha = q; g().font = '800 70px Fraunces'; g().fillStyle = ACC.P; g().textAlign = 'center'; g().fillText('?', -260, -770); g().restore(); }
  // the student's clipboard, large in the frame: three rows (who talks, questions, errors handled), tallied as she watches
  const cb = SPR.card(t, wt('s3', 6) - .3);
  if (cb > 0) { const o = Math.min(1.05, cb); g().save(); g().translate(190, -770); g().rotate(.03); g().scale(o, o);
    cut(-200, -230, 400, 420, 14, C.woodL, 840, .7); cut(-180, -200, 360, 370, 6, C.paper, 841, .3); cut(-50, -250, 100, 40, 10, '#9AA0AA', 842, .3);
    const rows = [[-130, 'talk', seg(t, wt('s3', 10), wt('s3', 12) + .8) * 7], [-20, 'ask', seg(t, wt('s3', 13) - .1, wt('s3', 16) + .6) * 4], [90, 'fix', seg(t, wt('s3', 18) - .1, wt('s3', 21) + .6) * 3]];
    rows.forEach(([y, kind, n], i) => { if (kind === 'talk') { blob(-125, y, 30, 22, C.white, 850, .3, 0); g().strokeStyle = C.ink; g().lineWidth = 3; g().beginPath(); g().ellipse(-125, y, 30, 22, 0, 0, 6.3); g().stroke(); }
      if (kind === 'ask') { g().font = '800 52px Fraunces'; g().fillStyle = ACC.P; g().textAlign = 'center'; g().textBaseline = 'middle'; g().fillText('?', -125, y + 2); }
      if (kind === 'fix') { cross(-140, y, .45); g().strokeStyle = ACC.T; g().lineWidth = 6; g().beginPath(); g().arc(-115, y, 14, -2.5, 1.8); g().stroke(); }
      tally(-70, y, n, [ACC.B, ACC.P, ACC.T][i]); g().fillStyle = 'rgba(43,34,56,.12)'; g().fillRect(-170, y + 46, 340, 3); });
    g().restore(); }
  person('mentor', { x: -440, y: 30, s: .86, turn: .35, gaze: [.6, -.4], expr: states(t, [[0, 'neutral'], [wt('s3', 13), 'curious'], [wt('s3', 19), 'pleased']]),
    armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s3', 13) - .3, 'open'], [wt('s3', 17), 'rest'], [wt('s3', 19) - .2, 'point'], [VEND('s3'), 'rest']]), talk: t > wt('s3', 13) && t < wt('s3', 16) ? 1 : 0 }, t);
  person('student', { x: 385, y: 30, s: .86, turn: -.3, gaze: t < wt('s3', 10) ? [-.7, -.3] : [-.4, -.7], expr: states(t, [[0, 'curious'], [wt('s3', 12), 'neutral'], [VEND('s3') - .4, 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('s3', 6) - .3, 'hold'], [VEND('s3') + .3, 'rest']]), armR: 'rest', prop: { type: 'paper', hand: 'L' } }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-620, 210, 5, 300, 1, C.teal, '#1E6A62', 870); P.books(420, 170, .9, 880);
  return cam;
}

// ───────── 3. a doorway arch: the colleague builds over wooden centering the student sets to fit the gap, then takes away piece by
// piece until the arch stands alone
const archCam = glide('arch', [-25, -230, .96], [25, -215, 1.0]);
function archScene(t) {
  const cam = archCam(t);
  P.ground(cam, C.sky, .4); layer(g(), cam, W, FY, .4); band(-4000, -3400, 8000, 3400, C.sky, .3); band(-4000, -1500, 8000, 500, C.skyL, .2);
  for (let i = 0; i < 2; i++) cloud(-600 + ((i * 900 + t * 30) % 1800), -1380 - i * 80, .6, 930 + i * 3);
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, C.earth, .45);
  const R = 260, CY = -620, alone = wt('s4', 12), help = wt('s4', 9), gap = wt('s4', 16), wd = wt('s4', 19), over = wt('s4', 23);
  // piers: built alone, up to a dashed line
  // each course drops into place, so the longer opening of s4 never holds still
  const p0 = span('arch')[0] + .4;
  for (let r = 0; r < 8; r++) { const tl = p0 + (alone - p0) * r / 8, u = seg(t, tl - .6, tl); if (t > tl - .6) for (const px of [-R - 40, R + 40]) brick(px, -190 - r * 54 - (1 - u * u) * 520, 96, 46, 900 + r * 2 + (px > 0), 0, 1); }
  const dl = seg(t, alone - .5, alone); if (dl > 0) { g().save(); g().globalAlpha = dl; g().strokeStyle = ACC.R; g().lineWidth = 5; g().setLineDash([14, 10]); g().beginPath(); g().moveTo(-R - 120, CY + 30); g().lineTo(R + 120, CY + 30); g().stroke(); g().setLineDash([]); g().restore(); }
  // the centering: a wooden half-round on props, set to fit the gap
  const cen = SPR.card(t, help - .3), outs = [0, 1, 2].map(i => seg(t, wd - .2 + i * .45, wd + .25 + i * .45));
  if (cen > 0) { const drop = Math.min(1, cen); g().save(); g().translate(0, (1 - drop) * -300); g().globalAlpha = Math.min(1, cen * 2);
    if (outs[2] < 1) { g().save(); g().translate(outs[2] * 700, outs[2] * 120); const p = new Path2D(); p.moveTo(-R + 10, CY); p.arc(0, CY, R - 10, Math.PI, 0); p.closePath(); P.cutPath(p, C.woodL, .6, .2); g().strokeStyle = C.woodD; g().lineWidth = 5; for (let i = 1; i < 5; i++) { const a = Math.PI + i * Math.PI / 5; g().beginPath(); g().moveTo(0, CY); g().lineTo(Math.cos(a) * (R - 14), CY + Math.sin(a) * (R - 14)); g().stroke(); } g().restore(); }
    for (const [i, px] of [[0, -R + 40], [1, R - 40]]) if (outs[i] < 1) cut(px - 12 + (i ? 1 : -1) * outs[i] * 600, CY + outs[i] * 80, 24, -160 - CY, 4, C.woodD, 960 + i, .4);
    g().restore(); }
  // fits that gap: a bracket across the opening
  const br = seg(t, gap - .3, gap + .1) * (1 - seg(t, wd - .6, wd - .2)); if (br > 0) { g().save(); g().globalAlpha = br; g().strokeStyle = ACC.B; g().lineWidth = 6; g().beginPath(); g().moveTo(-R, CY + 90); g().lineTo(-R, CY + 120); g().lineTo(R, CY + 120); g().lineTo(R, CY + 90); g().stroke(); g().restore(); }
  // the arch stones: laid from both sides with help, the last ones laid by the colleague once the centering is gone
  const nV = 9; for (let i = 0; i < nV; i++) { const side = i < 4 ? i : (i > 4 ? nV - 1 - i : 4), tl = i === 4 ? over : help + .4 + side * .45;
    const s = SPR.card(t, tl); if (s <= 0) continue; const a = Math.PI + (i + .5) * Math.PI / nV; brick(Math.cos(a) * (R + 38), CY + Math.sin(a) * (R + 38), 78, 64, 970 + i, a + Math.PI / 2, Math.min(1.05, s), i === 4 ? C.brickD : C.brick); }
  check(0, CY - R - 150, Math.min(1, SPR.card(t, over + .5)) * 1.2);
  // the helper (student) sets the centering, passes stones, then takes the centering away; the learner (colleague) builds
  person('colleague', { x: -420, y: 30, s: .86, turn: .3, gaze: t < wd ? [.6, -.6] : [.5, -.9], expr: states(t, [[0, 'neutral'], [alone, 'unsure'], [help + .6, 'curious'], [over + .2, 'pleased']]),
    armL: states(t, [[0, 'rest'], [help + .3, 'raise'], [wt('s4', 16), 'rest'], [over - .4, 'raise'], [VEND('s4') + .2, 'rest']]), armR: 'rest' }, t);
  person('student', { x: 425, y: 30, s: .86, turn: -.3, gaze: [-.6, -.6], expr: states(t, [[0, 'curious'], [help, 'pleased'], [wd, 'neutral'], [over + .3, 'pleased']]),
    armL: states(t, [[0, 'rest'], [help - .4, 'present'], [help + .7, 'rest'], [wd - .3, 'open'], [wd + 1.3, 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.earthD, .35); for (let i = 0; i < 3; i++) cut(-600 + i * 50, 150 - i * 40, 200, 46, 6, i % 2 ? C.brickL : C.brick, 990 + i, .5);
  P.plant(560, 170, .8, 995, C.orange);
  return cam;
}

// ───────── 4. the finished school in the late afternoon: the one-colour sign comes down; the children's own colours hold up the new one
const yardCam = glide('yard', [-30, -230, .95], [25, -210, 1.0]);
function yardScene(t) {
  const cam = yardCam(t);
  P.ground(cam, C.gold, .35); layer(g(), cam, W, FY, .35); band(-4000, -3400, 8000, 3400, C.goldH, .3); band(-4000, -1800, 8000, 900, C.gold, .2); band(-4000, -1000, 8000, 1200, C.goldL, .2);
  blob(-160, -760 + 60 * seg(t, span('yard')[0], DUR), 80, 80, '#F7A35C', 1001, .1, 0);
  layer(g(), cam, W, FY, .75);
  { // the finished school: both wings plastered, windows lit
    cut(-760, -820, 1180, 660, 6, C.wallS, 1010, .7); const rf = new Path2D(); rf.moveTo(-800, -820); rf.lineTo(-170, -1000); rf.lineTo(460, -820); rf.closePath(); P.cutPath(rf, C.roof, .6, .2); cut(-760, -830, 1180, 22, 6, C.roofD, 1011, .3);
    for (let i = 0; i < 5; i++) { const wx = -700 + i * 220; cut(wx, -720, 130, 150, 10, '#FFE3A6', 1012 + i, .3); cut(wx - 6, -576, 142, 14, 4, C.trim, 1017 + i, .2); g().fillStyle = 'rgba(122,78,44,.35)'; g().fillRect(wx + 63, -720, 4, 150); }
    cut(300, -440, 120, 280, 50, C.trim, 1028, .5); }
  layer(g(), cam, W, FY, 1);
  band(-4000, -160, 8000, 2400, '#D9C49A', .45);
  // the old rule: a sign allowing only the blue bubble, the others crossed out; it swings down and is taken away
  const fall = eio(seg(t, wt('s5', 12) - .2, wt('s5', 14) + .3)), away = seg(t, wt('s5', 15), wt('s5', 17));
  if (away < 1) { g().save(); g().translate(-330 - away * 600, -160); g().rotate(-fall * 1.35); cut(-12, -620, 24, 620, 4, C.woodD, 1100, .4);
    cut(-170, -900, 340, 290, 14, C.paper, 1101, .6); bubble(-60, -800, .38, 'wave', LANG[0], 'rgba(255,253,248,.8)', 1102, 1); check(70, -810, .9);
    [1, 2].forEach(i => { bubble(-90 + (i - 1) * 140, -690, .3, KINDS[i], LANG[i], 'rgba(255,253,248,.8)', 1103 + i, 1); cross(-90 + (i - 1) * 140, -690, .9); }); g().restore(); }
  // the learners' other languages, used on purpose: their bubbles appear, are compared with the new one, and hold it up
  const ap = [0, 1, 2].map(i => SPR.card(t, wt('s5', 19) - .2 + i * .2)), lift = eo(seg(t, wt('s5', 24) - .3, wt('s5', 26) + .3)), cmp = seg(t, wt('s5', 22) - .2, wt('s5', 23) + .2);
  const BX = 120, BY = -760 - 200 * lift;
  [0, 1, 2].forEach(i => { const s = Math.min(1.05, ap[i]); if (s <= 0) return; const fx = [-170, 60, 270][i], fy = -560, tx = BX, ty = BY + 92 + i * 64;
    const x = lerp(fx, tx, lift), y = lerp(fy, ty, lift); if (lift > .05) cut(x - 70, y - 30, 140, 60, 10, LANG[i + 1], 1110 + i, .5); else bubble(x, y, .42 * s, KINDS[i + 1], C.white, LANG[i + 1], 1110 + i, 1); });
  const nb = SPR.card(t, wt('s5', 20) - .1); if (nb > 0) bubble(BX, BY, .55 * Math.min(1.05, nb), 'wave', LANG[0], 'rgba(255,253,248,.85)', 1120, -1);
  if (cmp > 0 && lift < .2) { g().save(); g().globalAlpha = Math.min(1, cmp * 2) * (1 - lift * 5); g().strokeStyle = ACC.T; g().lineWidth = 6; g().setLineDash([12, 10]); g().beginPath(); g().moveTo(-100, -600); g().quadraticCurveTo(0, -760, BX - 40, BY + 40); g().stroke(); g().setLineDash([]); g().restore(); }
  check(BX + 170, BY - 60, Math.min(1, SPR.card(t, wt('s5', 26) + .1)) * 1.1);
  kid(-170, -40, .62, 4, t, .5); kid(60, -40, .62, 5, t, 0); kid(270, -40, .62, 6, t, -.5);
  person('student', { x: 430, y: 30, s: .86, turn: -.3, gaze: [-.6, -.7], expr: states(t, [[0, 'curious'], [wt('s5', 19), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s5', 24) - .3, 'raise'], [VEND('s5') + .2, 'rest']]), armR: 'rest' }, t);
  person('mentor', { x: -420, y: 30, s: .86, turn: .3, gaze: [.6, -.6], expr: states(t, [[0, 'neutral'], [wt('s5', 14), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('s5', 12) - .3, 'open'], [wt('s5', 16), 'rest']]), armR: states(t, [[0, 'rest'], [wt('s5', 22) - .3, 'point'], [VEND('s5'), 'rest']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, '#B9A276', .35); P.plant(-560, 170, .85, 1130, C.red); P.plant(560, 170, .8, 1131, C.teal); P.books(380, 175, .8, 1132);
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 475', C.white, C.teal, -.02, 96], ['Practicum for Future', C.ink, C.yellow, .02, 62], ['Language Professionals', C.white, C.brick, -.015, 62]];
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
const SCN = { site: siteScene, plan: planScene, class: classScene, arch: archScene, yard: yardScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'slide') P.slide(M, A, B, u, -1);
    else if (tr.kind === 'hinge') P.hinge(M, A, B, u);
    else if (tr.kind === 'tiles') P.tiles(M, A, B, u, 6, 10, true);
    else if (tr.kind === 'split') P.split(M, A, B, u);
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
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.teal; M.fillText('COURSES · SLS 475', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Practicum for Future', y0 + 130, C.ink, C.yellow, -.03, 58], ['Language Professionals', y0 + 240, C.white, C.brick, .02, 58]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: “Students observe', 'and assist mentor teachers at cooperating', 'schools in multilingual settings.”', '', 'To see when SLS 475 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 475 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: VO.s1 - .5, type: 'title' });
for (let i = 0; i < 4; i++) EV.push({ t: .3 + i * .45, type: 'step', pan: -.4 });
EV.push({ t: wt('s1', 6) - .2, type: 'paper', pan: -.1 }, { t: wt('s1', 12) - .3, type: 'bubble', n: 3, pan: -.3 });
EV.push({ t: TR[0].t0, type: 'whip', d: .75, pan: 0 });
EV.push({ t: wt('s2', 3) - .4, type: 'flip', pan: -.3 }, { t: wt('s2', 4) - .3, type: 'lift', pan: .3 }, { t: wt('s2', 6), type: 'land', pan: .3 }, { t: wt('s2', 6) + .3, type: 'ding', pan: .3 });
EV.push({ t: wt('s2', 13) - .2, type: 'flap', pan: 0 }); for (let i = 0; i < 4; i++) EV.push({ t: wt('s2', 15) - .2 + i * .3, type: 'toss', pan: -.3 + i * .2 });
EV.push({ t: TR[1].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('s3', 6) - .3, type: 'land', pan: .3 }); for (let i = 0; i < 14; i++) { const a = [[wt('s3', 10), wt('s3', 12) + .8, 7], [wt('s3', 13) - .1, wt('s3', 16) + .6, 4], [wt('s3', 18) - .1, wt('s3', 21) + .6, 3]]; let k = i; for (const [t0, t1, n] of a) { if (k < n) { EV.push({ t: t0 + (k + 1) / n * (t1 - t0), type: 'pencil', d: .12, pan: .3 }); break; } k -= n; } }
EV.push({ t: TR[2].t0, type: 'split', pan: 0 });
EV.push({ t: wt('s4', 9) - .3, type: 'drop', pan: 0 }); for (let i = 0; i < 8; i++) { const side = i < 4 ? i : 7 - i; EV.push({ t: wt('s4', 9) + .4 + side * .45 + (i >= 4 ? .02 : 0), type: 'tick', pan: i < 4 ? -.3 : .3 }); }
for (let i = 0; i < 3; i++) EV.push({ t: wt('s4', 19) - .2 + i * .45, type: 'toss', pan: .4 }); EV.push({ t: wt('s4', 23), type: 'land', pan: 0 }, { t: wt('s4', 23) + .5, type: 'ding', pan: 0 });
EV.push({ t: TR[3].t0, type: 'wipe', d: .8, pan: 0 });
EV.push({ t: wt('s5', 12) - .2, type: 'toss', pan: -.3 }, { t: wt('s5', 14) + .2, type: 'land', pan: -.3 });
for (let i = 0; i < 3; i++) EV.push({ t: wt('s5', 19) - .2 + i * .2, type: 'pop', pan: -.3 + i * .3 }); EV.push({ t: wt('s5', 20) - .1, type: 'pop', pan: 0 }, { t: wt('s5', 24) - .3, type: 'grow', d: .8, pan: 0 }, { t: wt('s5', 26) + .1, type: 'ding', pan: .2 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
