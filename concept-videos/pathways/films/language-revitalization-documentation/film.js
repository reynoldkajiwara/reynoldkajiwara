// Language revitalization and documentation (vertical pathway film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// Care taken: the film says only what the pathway entry says. No community, language or culture is depicted or named beyond the
// entry; people, classrooms, recorders, books and plain buildings only, and speech bubbles hold abstract marks, never words.
// Floor low in frame, a near layer across the bottom third, captions in a slot above the cast; springs from kit/paper.js.
// Scene changes: an archive box grows to fill the frame, a page turn, a whip, a torn wipe, a vertical whip, a card fold.
import { clamp, lerp, seg, eio, eo, h1, keys, states, onTwos } from './kit/util.js';
import { camAt, handheld, layer, makeCanvas, whip, tornWipe, pageTurn, fillWith } from './kit/camera.js';
import { buildChunks, drawCaptions } from './kit/captions.js';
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

// ───────── timing
const GAP = { r1: .3, r2: .45, r3: .45, r4: .4, r5: .5, r6: .45, r7: .55, r8: .5 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const DUR = +(VEND('r8') + 3.0).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'record', b: 'title', kind: 'fill', t0: VO.r2 - .5, d: .75 },
  { a: 'title', b: 'new', kind: 'page', t0: VO.r3 - .45, d: .75 },
  { a: 'new', b: 'terms', kind: 'whip', t0: VO.r4 - .4, d: .42 },
  { a: 'terms', b: 'entry', kind: 'torn', t0: VO.r5 - .5, d: .7 },
  { a: 'entry', b: 'catch', kind: 'vwhip', t0: VO.r7 - .45, d: .45 },
  { a: 'catch', b: 'start', kind: 'fold', t0: VO.r8 - .5, d: .8 },
];
const SCENE_AT = t => { let s = 'record'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const CAPY = 400;

// palette: dusk blue, rose, ochre, moss, cream, ink
const C = { cream: '#F4EAD5', dusk: '#3E5C8A', duskD: '#2C4469', rose: '#D9677A', roseD: '#A94B5C', ochre: '#D99A3A', ochreD: '#B07A28', moss: '#6E9A5B', mossD: '#4F7741',
  teal: '#2C8B83', tealD: '#1E655F', ink: '#2B2238', sky: '#C6DCEA', pink: '#F2B6B0', white: '#FFFBF1', plum: '#7E4E8C', kraft: '#D8B98E', kraftD: '#B8956A' };
const ACC = { R: '#C8402B', T: '#1E7A72', P: '#7E4E8C' };
const CAP = {
  r1: [[2, 2, 3, 4], { 0: ACC.T, 2: ACC.R, 4: ACC.R, 6: ACC.R, 9: ACC.P, 10: ACC.P }],
  r2: [[3, 2, 2], { 4: ACC.R, 6: ACC.T }],
  r3: [[2, 3, 2, 2, 5], { 0: ACC.R, 3: ACC.T, 4: ACC.T, 6: ACC.P, 7: ACC.P, 9: ACC.P, 13: ACC.R }],
  r4: [[3, 3, 4], { 5: ACC.T, 9: ACC.R }],
  r5: [[3, 2, 4, 5], { 7: ACC.R, 8: ACC.R, 10: ACC.T, 13: ACC.T }],
  r6: [[4, 2, 4, 3], { 5: ACC.R, 10: ACC.P, 12: ACC.T }],
  r7: [[2, 4, 2, 3, 3], { 1: ACC.R, 2: ACC.R, 7: ACC.R, 11: ACC.P, 13: ACC.P }],
  r8: [[2, 3, 3, 2, 5], { 3: ACC.T, 4: ACC.T, 6: ACC.T, 10: ACC.R, 11: ACC.R, 13: ACC.R }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
function wall(col, floor) { band(-3500, -2600, 7000, 2600, col, .5); band(-3500, 0, 7000, 2000, floor, .5); g().fillStyle = 'rgba(60,35,15,.12)'; g().fillRect(-3500, 0, 7000, 14); }
function desk(x0, x1, col, colD, k, top = -230) { cut(x0, top, x1 - x0, 40, 12, col, k, 1.1); cut(x0 + 20, top + 36, x1 - x0 - 40, -top - 36, 6, colD, k + 1, .7); }
const KID = [['#7A4A30', C.teal], ['#C98E66', C.ochre], ['#B8774E', C.plum], ['#F0C29E', C.rose], ['#5B3A28', C.moss], ['#A0663F', C.sky]];
function bubble(x, y, s, mark, k) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); cut(-100, -50, 200, 100, 46, C.white, k, 1);
  const tl = new Path2D(); tl.moveTo(-14, 44); tl.lineTo(-36, 88); tl.lineTo(24, 44); tl.closePath(); g().fillStyle = C.white; g().fill(tl);
  g().strokeStyle = mark; g().lineWidth = 8; g().lineCap = 'round'; for (let i = 0; i < 3; i++) { g().beginPath(); g().moveTo(-62 + i * 46, 0); g().quadraticCurveTo(-46 + i * 46, -16 - 6 * (i % 2), -30 + i * 46, 0); g().stroke(); }
  g().restore();
}
function box(x, y, s, col, txt, k) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); cut(-110, -80, 220, 160, 8, col, k, 1.1); cut(-120, -96, 240, 36, 6, col === C.kraft ? C.kraftD : C.ink, k + 1, .6); if (txt) label(txt, 0, 20, 30, C.ink, 0, 1, 800); g().restore(); }

// ───────── 1. documentation: record speakers, transcribe, archive, so a record lasts
const BOX = { x: 640, y: -700 };
function recordCam(t) { return handheld(camAt(t, [[0, -280, -60, 1.12], [wt('r1', 3) + .2, -260, -60, 1.08], [wt('r1', 4) - .2, 120, -60, 1.06], [wt('r1', 6) - .2, 420, -70, 1.06], [TR[0].t0 + .3, 560, -90, 1.16]]), t, .6); }
function recordScene(t) {
  const cam = recordCam(t);
  P.ground(cam, '#EDE3D2', .7); layer(g(), cam, W, FY, 1); wall('#EDE3D2', C.kraft);
  // a waveform rises from the recorder as the speaker talks
  const rs = SPR.card(t, wt('r1', 2) - .2);
  if (rs > 0) { g().save(); g().translate(-300, -820); g().scale(rs, rs); cut(-260, -110, 520, 220, 14, C.white, 1, 1.1); g().strokeStyle = C.rose; g().lineWidth = 8; g().lineCap = 'round'; g().beginPath();
    for (let i = 0; i <= 40; i++) { const x = -220 + i * 11, a = 70 * Math.sin(i * .9 + onTwos(t) * 9) * Math.sin(i / 40 * Math.PI) * clamp((t - wt('r1', 2)) * 2); i ? g().lineTo(x, a) : g().moveTo(x, a); } g().stroke();
    g().fillStyle = C.rose; g().beginPath(); g().arc(-225, -80, 12, 0, 6.3); g().fill(); g().restore(); }
  // transcribing: a page fills with lines
  const ts = SPR.card(t, wt('r1', 4) - .25);
  if (ts > 0) P.sheet(150, -780, 280, 330, .03, ts, 10, 6, clamp((t - wt('r1', 4)) / 1.4));
  // archiving: boxes slide onto a shelf; the last is stamped
  cut(400, -560, 560, 26, 6, C.kraftD, 20, 1.1);
  [[540, C.kraft, 'archive', 0], [BOX.x + 160, C.ochre, '', .25]].forEach(([x, col, txt, d], i) => { const u = eo(seg(t, wt('r1', 6) - .2 + d, wt('r1', 6) + .3 + d)); if (u > 0) box(lerp(1100, x, u), -660, 1.15, col, txt, 22 + i * 3); });
  const lasts = SPR.card(t, wt('r1', 10) - .1); if (lasts > 0) { g().save(); g().translate(BOX.x + 160, -650); g().scale(lasts * 1.2, lasts * 1.2); g().strokeStyle = C.teal; g().lineWidth = 12; g().lineCap = 'round'; g().beginPath(); g().moveTo(-22, 10); g().lineTo(-4, 28); g().lineTo(26, -10); g().stroke(); g().restore(); }
  // the speaker and the student recording
  person('colleague', { x: -470, y: -6, s: 1.0, sit: 1, turn: .35, noShadow: true, gaze: [.7, 0], expr: 'pleased', talk: t > wt('r1', 2) && t < wt('r1', 4) + .6 ? .7 : 0, armR: states(t, [[0, 'rest'], [wt('r1', 2), 'open']]), armL: 'rest' }, t);
  person('student', { x: -110, y: -6, s: 1.0, sit: 1, turn: keys(t, [[0, -.4], [wt('r1', 4) - .3, -.4], [wt('r1', 4) + .2, .3]]), noShadow: true, gaze: t < wt('r1', 4) ? [-.8, 0] : [.6, .5], expr: 'curious',
    armL: t < wt('r1', 4) ? 'hold' : 'type', armR: t < wt('r1', 4) ? 'rest' : 'type', prop: t < wt('r1', 4) ? { type: 'mic', hand: 'L' } : null }, t);
  desk(-700, 120, C.dusk, C.duskD, 40);
  if (t > wt('r1', 4) - .3) { cut(-130, -340, 170, 110, 8, C.ink, 42, .8); g().fillStyle = '#FFF8E8'; g().fillRect(-120, -330, 150, 92); cut(-150, -236, 210, 14, 4, '#8C8C9C', 43, .5); }
  layer(g(), cam, W, FY, 1.3);
  P.plant(-640, 100, 1.1, 3, C.rose, C.moss, C.mossD); cut(-400, 110, 1700, 50, 14, C.ochre, 50, 1.2); cut(-380, 155, 1660, 900, 6, C.ochreD, 51, .6);
  P.books(300, 110, .9, 52, [C.dusk, C.rose, C.moss]); P.mug(1100, 110, .9, C.teal, 53);
  box(640, 30, 1.1, C.kraft, 'archive', 54); box(640, -130, .95, C.kraft, '', 57); box(880, 30, 1.1, C.kraft, '', 60); P.plant(1250, 110, 1.0, 63, C.dusk, C.moss, C.mossD);
  return cam;
}

// ───────── 2. the title on an archive wall of drawers
function titleCam(t) { return handheld(camAt(t, [[TR[0].t0, 0, -80, 1.12], [VEND('r2'), 0, -60, 1.0], [TR[1].t0 + .3, 0, -60, 1.02]]), t, .6); }
function titleScene(t) {
  const cam = titleCam(t);
  P.ground(cam, C.ochre, .6); layer(g(), cam, W, FY, 1); wall('#F2E0BE', C.kraftD);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) { const x = -1000 + c * 250, y = -1100 + r * 210; cut(x, y, 230, 190, 6, [C.kraft, '#E4C79C'][(r + c) % 2], 100 + r * 8 + c, .5); cut(x + 85, y + 86, 60, 18, 6, C.kraftD, 200 + r * 8 + c, .3); }
  [['Language', -820, C.rose, C.white, -.025, 3], ['revitalization', -690, C.ink, C.ochre, .02, 4], ['and documentation', -560, C.dusk, C.white, -.02, 6]].forEach(([txt, y, ink, bg, rot, wi], i) => {
    const s = SPR.text(t, wt('r2', wi) - .3); if (s <= 0) return;
    g().save(); g().translate(0, y); g().rotate(rot + P.jit(i, .01)); g().scale(s, s); g().font = '800 84px Fraunces'; const w = g().measureText(txt).width + 60;
    cut(-w / 2, -56, w, 112, 6, bg, i + 40); label(txt, 0, 4, 84, ink); tape(-w / 2 + 20, -46, 90, -.5); g().restore();
  });
  [['colleague', -320, .3], ['student', 0, 0], ['mentor', 320, .15]].forEach(([id, x, d]) => { const u = SPR.body(t, VO.r2 + .1 + d); if (u <= 0) return;
    person(id, { x, y: 420 - 420 * u, s: .96, turn: x / -900, gaze: [0, -.6], expr: 'pleased', armR: id === 'student' ? 'wave' : 'rest', armL: 'rest', noShadow: true }, t); });
  layer(g(), cam, W, FY, 1.3);
  cut(-1100, 90, 2200, 50, 14, C.dusk, 60, 1.2); cut(-1080, 135, 2160, 900, 6, C.duskD, 61, .6);
  for (let i = 0; i < 4; i++) box(-600 + i * 400, 40, .8, C.kraft, '', 62 + i * 3);
  return cam;
}

// ───────── 3. revitalization: new speakers, through classes, immersion programs, materials and support for families
const NX = { cls: -520, imm: -60, mat: 380, fam: 820 };
function newCam(t) { return handheld(camAt(t, [[TR[1].t0, -400, -60, 1.06], [wt('r3', 6) + .2, -420, -60, 1.04], [wt('r3', 7) + .2, NX.imm, -60, 1.02], [wt('r3', 9), NX.mat, -60, 1.02], [wt('r3', 11), NX.fam - 220, -70, 1.0], [TR[2].t0 + .2, NX.fam - 200, -80, 1.04]]), t, .7); }
function newScene(t) {
  const cam = newCam(t);
  P.ground(cam, '#E4EEE3', .7); layer(g(), cam, W, FY, 1); wall('#E4EEE3', C.kraft);
  // classes: a board and children whose speech bubbles appear (new speakers)
  cut(NX.cls - 300, -960, 600, 340, 12, C.mossD, 1, 1.1); tag('classes', NX.cls, -1010, 34, C.white, C.ink, -.03, SPR.card(t, wt('r3', 6) - .2), 2);
  for (let i = 0; i < 3; i++) { P.child(NX.cls - 220 + i * 220, -20, .9, KID[i][0], KID[i][1], i, t, .3); bubble(NX.cls - 220 + i * 220 + 40, -440 - (i % 2) * 40 + Math.sin(onTwos(t) * 2 + i) * 5, SPR.card(t, wt('r3', 3) + i * .2), [C.rose, C.dusk, C.teal][i], 10 + i); }
  // immersion programs: a doorway tagged
  cut(NX.imm - 140, -620, 280, 620, 8, C.dusk, 20, 1.2); cut(NX.imm - 115, -595, 230, 595, 4, '#FFF4DC', 21, .3);
  tag('immersion programs', NX.imm, -690, 32, C.ochre, C.ink, .02, SPR.card(t, wt('r3', 7) - .15), 22);
  // materials: books and cards fan out
  const ms = SPR.card(t, wt('r3', 9) - .2);
  if (ms > 0) { g().save(); g().translate(NX.mat, -560); g().scale(ms, ms); P.books(0, 0, 1.0, 30, [C.rose, C.teal, C.ochre, C.plum]); for (let i = 0; i < 3; i++) P.sheet(-120 + i * 120, -330, 120, 150, (i - 1) * .12, 1, 34 + i, 3, 1); g().restore(); tag('materials', NX.mat, -1010, 34, C.white, C.ink, .03, ms, 37); }
  // support for families: a plain house; the colleague with a child
  cut(NX.fam - 170, -560, 340, 560, 10, C.white, 40, 1.2); const roof = new Path2D(); roof.moveTo(NX.fam - 200, -550); roof.lineTo(NX.fam, -740); roof.lineTo(NX.fam + 200, -550); roof.closePath(); P.cutPath(roof, C.rose, 1.2);
  cut(NX.fam - 50, -230, 100, 230, [30, 30, 0, 0], C.ochre, 41, .6); tag('families', NX.fam, -820, 34, C.sky, C.ink, -.03, SPR.card(t, wt('r3', 13) - .15), 42);
  person('mentor', { x: NX.cls + 330, y: 0, s: 1.0, turn: -.4, gaze: [-.8, -.2], expr: 'pleased', talk: t < wt('r3', 7) ? .5 : 0, armL: states(t, [[0, 'rest'], [wt('r3', 2), 'present']]), armR: 'rest' }, t);
  person('colleague', { x: NX.fam + 250, y: 10, s: 1.0, turn: -.3, gaze: [-.6, .3], expr: states(t, [[0, 'neutral'], [wt('r3', 13), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('r3', 12), 'open']]), armR: 'rest' }, t);
  P.child(NX.fam - 280, 0, .8, KID[3][0], KID[3][1], 9, t, .6);
  layer(g(), cam, W, FY, 1.3);
  for (let i = 0; i < 7; i++) P.child(-1000 + i * 420, 330, 1.25, KID[(i + 2) % 6][0], KID[(i + 2) % 6][1], 20 + i, t, (i % 2 ? .4 : -.4));
  cut(-1500, 180, 3200, 50, 14, C.moss, 50, 1.2); cut(-1480, 225, 3160, 900, 6, C.mossD, 51, .6);
  return cam;
}

// ───────── 4. done with a community, and on its terms
function termsCam(t) { return handheld(camAt(t, [[TR[2].t0, 0, -70, 1.1], [VO.r4 + .6, 0, -60, 1.0], [TR[3].t0 + .3, 0, -80, 1.06]]), t, .6); }
function termsScene(t) {
  const cam = termsCam(t);
  P.ground(cam, '#F3E6D6', .7); layer(g(), cam, W, FY, 1); wall('#F3E6D6', C.kraftD);
  // the community's own sheet on the table; the pen is in the colleague's hand
  const sh = SPR.card(t, wt('r4', 7) - .2);
  if (sh > 0) { g().save(); g().translate(0, -820); g().scale(sh, sh); cut(-230, -150, 460, 300, 10, C.white, 1, 1.1); label('on its terms', 0, -90, 40, C.rose, 0, 1, 800);
    g().fillStyle = 'rgba(43,34,56,.35)'; for (let i = 0; i < 3; i++) g().fillRect(-170, -30 + i * 44, 340 - i * 60, 10); g().restore(); }
  tag('with a community', 0, -1040, 34, C.sky, C.ink, .02, SPR.card(t, wt('r4', 5) - .2), 2);
  P.child(-560, -10, .9, KID[0][0], KID[0][1], 30, t, .5); P.child(560, -10, .9, KID[4][0], KID[4][1], 31, t, -.5);
  person('colleague', { x: -260, y: -6, s: 1.0, sit: 1, turn: .35, noShadow: true, gaze: [.6, .3], expr: 'pleased', talk: t > wt('r4', 6) && t < VEND('r4') ? .6 : 0, armR: states(t, [[0, 'rest'], [wt('r4', 6), 'type']]), armL: 'rest' }, t);
  person('student', { x: 260, y: -6, s: 1.0, sit: 1, turn: -.35, noShadow: true, gaze: [-.7, 0], expr: states(t, [[0, 'curious'], [wt('r4', 8), 'pleased']]), armL: 'rest', armR: 'rest' }, t);
  desk(-560, 560, C.rose, C.roseD, 40);
  P.sheet(-120, -250, 200, 60, -.03, 1, 41, 3, clamp((t - wt('r4', 6)) / 1.2)); if (t > wt('r4', 6)) P.pencil(-150 + Math.sin(onTwos(t) * 7) * 20, -268, -.4, .7, C.teal);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-560, 230, 4, 380, 1.12, C.dusk, C.duskD, 60);
  return cam;
}

// ───────── 5. the way in: community program work, or documentation as an academic career
function entryCam(t) { return handheld(camAt(t, [[TR[3].t0, -360, -70, 1.1], [wt('r5', 8), -340, -60, 1.04], [VO.r6 + .3, 360, -60, 1.04], [TR[4].t0 + .2, 380, -80, 1.08]]), t, .7); }
function entryScene(t) {
  const cam = entryCam(t);
  P.ground(cam, '#E6E8F0', .7); layer(g(), cam, W, FY, 1); wall('#E6E8F0', '#BCA98A');
  // left: community program work, a bachelor's degree and ability in the language
  tag('community program work', -360, -950, 32, C.ochre, C.ink, -.02, SPR.card(t, VO.r5 + .1), 1);
  const bd = SPR.card(t, wt('r5', 7) - .2); if (bd > 0) { g().save(); g().translate(-520, -800); g().scale(bd, bd); cut(-140, -100, 280, 200, 8, '#7A5A3A', 2); cut(-120, -80, 240, 160, 6, C.white, 3, .3); label("bachelor's", 0, -14, 34, C.dusk, 0, 1, 800); label('degree', 0, 28, 28, C.ink, 0, 1, 700); g().restore(); }
  bubble(-200, -820, SPR.card(t, wt('r5', 10) - .2), C.rose, 4); tag('ability in the language', -200, -700, 28, C.white, C.ink, .02, SPR.card(t, wt('r5', 10)), 5);
  // right: documentation, academic, usually a PhD in linguistics
  tag('documentation career', 380, -950, 32, C.sky, C.ink, .02, SPR.card(t, VO.r6 + .1), 10);
  const ph = SPR.card(t, wt('r6', 10) - .25);
  if (ph > 0) { g().save(); g().translate(380, -780); g().scale(ph, ph); cut(-170, -110, 340, 220, 8, '#7A5A3A', 11); cut(-148, -88, 296, 176, 6, C.white, 12, .3); label('PhD', 0, -20, 56, C.plum); label('in linguistics', 0, 36, 30, C.ink, 0, 1, 700);
    g().fillStyle = C.ink; g().beginPath(); g().moveTo(-60, -150); g().lineTo(0, -180); g().lineTo(60, -150); g().lineTo(0, -122); g().closePath(); g().fill(); g().restore(); }
  tag('academic', 600, -590, 30, C.pink, C.ink, -.04, SPR.card(t, wt('r6', 5) - .1), 13);
  const mv = t > VO.r6 - .2 && t < VO.r6 + 1.0;
  person('student', { x: keys(t, [[0, -380], [VO.r6 - .2, -380], [VO.r6 + 1.0, 240]]), y: 0, s: 1.02, turn: mv ? .85 : keys(t, [[0, .1], [VO.r6 + 1.1, .2]]), walk: mv ? { ph: t * 8, amt: 1 } : null,
    gaze: t < VO.r6 ? [.2, -.8] : [.5, -.8], expr: states(t, [[0, 'curious'], [wt('r5', 10), 'pleased'], [wt('r6', 10), 'curious']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('r5', 4), 'point'], [VO.r6 - .3, 'rest']]) }, t);
  person('mentor', { x: 560, y: 10, s: 1.0, turn: -.4, gaze: [-.8, -.2], expr: 'neutral', armL: states(t, [[0, 'rest'], [wt('r6', 10), 'present']]), armR: 'rest', prop: { type: 'book', hand: 'R', color: C.plum } }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1300, 90, 2600, 50, 14, C.moss, 60, 1.2); cut(-1280, 135, 2560, 900, 6, C.mossD, 61, .6);
  P.plant(-700, 90, .9, 62, C.dusk, C.moss, C.mossD); P.books(0, 90, .9, 63, [C.rose, C.ochre]); P.mug(600, 90, .9, C.plum, 64);
  return cam;
}

// ───────── 6. the catch: few jobs come with a salary; many are grant-funded and time-limited
function catchCam(t) { return handheld(camAt(t, [[TR[4].t0, -200, -60, 1.1], [wt('r7', 7), -180, -60, 1.04], [wt('r7', 11), 160, -70, 1.04], [TR[5].t0 + .2, 180, -90, 1.08]]), t, .7); }
function catchScene(t) {
  const cam = catchCam(t);
  P.ground(cam, '#ECE6DA', .7); layer(g(), cam, W, FY, 1); wall('#ECE6DA', '#BCA98A');
  // a jobs board with only one salaried notice
  cut(-560, -1000, 560, 440, 14, '#7A5A3A', 1, 1.2); cut(-536, -976, 512, 392, 8, '#C99A64', 2, .3); label('jobs', -280, -930, 40, C.white);
  const ns = SPR.card(t, wt('r7', 7) - .2); if (ns > 0) { g().save(); g().translate(-280, -760); g().rotate(-.04); g().scale(ns, ns); cut(-110, -80, 220, 160, 6, C.white, 3); label('salary', 0, -30, 34, C.ink, 0, 1, 800); g().fillStyle = 'rgba(43,34,56,.35)'; g().fillRect(-70, 10, 140, 10); g().fillRect(-70, 36, 100, 10); g().restore(); }
  // a grant: an envelope, then the calendar running out
  const gs = SPR.card(t, wt('r7', 11) - .25);
  if (gs > 0) { g().save(); g().translate(300, -880); g().scale(gs, gs); cut(-150, -90, 300, 180, 6, C.white, 10); g().strokeStyle = C.kraftD; g().lineWidth = 5; g().beginPath(); g().moveTo(-148, -88); g().lineTo(0, 10); g().lineTo(148, -88); g().stroke(); label('grant-funded', 0, 60, 30, C.ink, 0, 1, 800); g().restore(); }
  const cs = SPR.card(t, wt('r7', 14) - .25);
  if (cs > 0) { g().save(); g().translate(300, -600); g().scale(cs, cs); cut(-120, -100, 240, 200, 8, C.white, 20); cut(-120, -100, 240, 50, [8, 8, 0, 0], C.rose, 21);
    for (let i = 0; i < 12; i++) { const gone = i < Math.floor(clamp((t - wt('r7', 14)) / 1.2) * 12); g().fillStyle = gone ? 'rgba(43,34,56,.12)' : C.teal; g().fillRect(-96 + (i % 6) * 34, -30 + Math.floor(i / 6) * 50, 24, 34); }
    g().restore(); tag('time-limited', 300, -440, 30, C.pink, C.ink, .03, cs, 22); }
  person('student', { x: -120, y: 0, s: 1.02, turn: .3, gaze: t < wt('r7', 11) ? [-.6, -.7] : [.8, -.6], expr: states(t, [[0, 'curious'], [wt('r7', 7), 'unsure']]), armL: states(t, [[0, 'rest'], [wt('r7', 3), 'think']]), armR: 'rest' }, t);
  person('colleague', { x: 520, y: 10, s: 1.02, turn: -.4, gaze: [-.7, -.3], expr: states(t, [[0, 'neutral'], [wt('r7', 14), 'unsure']]), armL: 'rest', armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  P.chairBacks(-700, 230, 5, 380, 1.1, C.rose, C.roseD, 70);
  return cam;
}

// ───────── 7. first steps: field methods or documentation courses; recording, transcription and archiving tools
function startCam(t) { return handheld(camAt(t, [[TR[5].t0, -240, -60, 1.1], [wt('r8', 7), -220, -60, 1.06], [wt('r8', 10), 180, -60, 1.04], [DUR, 120, -70, .98]]), t, .6); }
function startScene(t) {
  const cam = startCam(t);
  P.ground(cam, '#E9EEF2', .7); layer(g(), cam, W, FY, 1); wall('#E9EEF2', C.kraft);
  // courses: two books land on a shelf
  cut(-660, -700, 520, 26, 6, C.kraftD, 1, 1.1);
  [['Field methods', -520, C.dusk, 3], ['Documentation', -300, C.rose, 6]].forEach(([txt, x, col, wi], i) => { const s = SPR.card(t, wt('r8', wi) - .2); if (s <= 0) return; g().save(); g().translate(x, -700); g().scale(s, s); cut(-90, -260, 180, 260, 8, col, 10 + i, 1);
    g().save(); g().translate(0, -130); g().rotate(-Math.PI / 2); label(txt, 0, 0, 34, C.white, 0, 1, 800); g().restore(); g().restore(); });
  tag('Language Documentation Training Center, UH Mānoa', -180, -1010, 30, C.white, C.ink, -.02, SPR.card(t, wt('r8', 7) - .1), 15);
  // tools: a recorder, a transcription page, an archive box
  [['recording', 40, 10, 'mic'], ['transcription', 290, 11, 'page'], ['archiving', 540, 13, 'box']].forEach(([lab, x, wi, ic], i) => { const s = SPR.card(t, wt('r8', wi) - .25); if (s <= 0) return;
    g().save(); g().translate(x, -820); g().scale(s, s); cut(-110, -130, 220, 260, 12, [C.sky, C.pink, '#F3DFA8'][i], 20 + i);
    if (ic === 'mic') { g().fillStyle = C.ink; g().beginPath(); g().roundRect(-14, -40, 28, 90, 10); g().fill(); g().fillStyle = '#C9CEDC'; g().beginPath(); g().arc(0, -50, 34, 0, 6.3); g().fill(); }
    else if (ic === 'page') P.sheet(0, -10, 130, 160, .04, 1, 25, 5, 1);
    else box(0, 0, .65, C.kraft, '', 26);
    label(lab, 0, 100, 26, C.ink, 0, 1, 800); g().restore(); });
  const mv = t > wt('r8', 8) - .2 && t < wt('r8', 10) + .2;
  person('student', { x: keys(t, [[0, -380], [wt('r8', 8) - .2, -380], [wt('r8', 10) + .2, 220]]), y: 0, s: 1.02, turn: mv ? .85 : keys(t, [[0, .2], [wt('r8', 10) + .3, -.1]]), walk: mv ? { ph: t * 8, amt: 1 } : null,
    gaze: t < wt('r8', 8) ? [-.3, -.8] : [.4, -.8], expr: states(t, [[0, 'curious'], [wt('r8', 13), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('r8', 3), 'point'], [wt('r8', 8) - .3, 'rest'], [VEND('r8') + .2, 'wave']]) }, t);
  person('mentor', { x: 600, y: 10, s: .98, turn: -.4, gaze: [-.8, -.2], expr: 'pleased', armR: 'rest', armL: states(t, [[0, 'rest'], [wt('r8', 11), 'present']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  cut(-1100, 90, 2200, 50, 14, C.teal, 60, 1.2); cut(-1080, 135, 2160, 900, 6, C.tealD, 61, .6);
  P.books(-520, 90, .9, 62, [C.ochre, C.dusk, C.rose]); P.mug(80, 90, .9, C.rose, 63); box(560, 40, .7, C.kraft, '', 64);
  return cam;
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { record: recordScene, title: titleScene, new: newScene, terms: termsScene, entry: entryScene, catch: catchScene, start: startScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'page') pageTurn(M, A, B, u);
    else if (tr.kind === 'whip') whip(M, A, B, u, -1);
    else if (tr.kind === 'torn') tornWipe(M, A, B, u, 21);
    else if (tr.kind === 'vwhip') whip(M, A, B, u, -1, true);
    else if (tr.kind === 'fold') P.fold(M, A, B, u);
    else if (tr.kind === 'fill') {   // the stamped archive box grows until its colour is the next scene's ground
      const c = recordCam(t), px = (BOX.x + 160 - c.x) * c.z + W / 2, py = (-660 - c.y) * c.z + FY;
      fillWith(M, A, B, u, (gg, k) => { gg.save(); gg.translate(px, py); gg.scale(k * c.z * 1.15, k * c.z * 1.15); gg.fillStyle = C.ochre; gg.shadowColor = 'rgba(70,40,18,.3)'; gg.shadowBlur = 20; gg.fillRect(-110, -80, 220, 160); gg.restore(); }, C.ochre, 20);
    }
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M); P.grain(M, .2);
  const te = POSTER ? 1 : eo(seg(t, VEND('r8') + .3, VEND('r8') + .9));
  if (te < .2 && !POSTER) {
    drawCaptions(M, t, CHUNKS, 'paper', { y: CAPY, grow: (t, t0) => SPR.text(t, t0) });
    const c = CHUNKS.find(c => t >= c.t0 && t < c.t1); if (c) P.QA.cap = { ...P.capRect(M, c, 504, CAPY), text: c.text };
  }
  if (te > 0) title(te);
}
function title(a) {
  M.save(); M.globalAlpha = a; M.setTransform(1, 0, 0, 1, 0, 0);
  const k = POSTER ? 1 : SPR.text(a * .6, 0), y0 = 260;
  M.fillStyle = POSTER ? '#F4EAD5' : 'rgba(244,234,213,.9)'; M.fillRect(0, y0 - 40, W, 560); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 520, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.teal; M.fillText('PATHWAYS · SERVE', 540, y0 + 20);
  for (const [txt, y, col, bg, rot] of [['Language', y0 + 135, C.rose, C.white, -.03], ['revitalization', y0 + 275, C.ink, C.ochre, .02]]) {
    M.save(); M.translate(540, y); M.rotate(rot); M.scale(k, k); M.font = '800 96px Fraunces'; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.fillRect(-w / 2, -70, w, 130); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '700 52px Fraunces'; M.fillStyle = C.ink; M.fillText('and documentation', 540, y0 + 410);
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
EV.push({ t: wt('r1', 2) - .2, type: 'pop', pan: -.3 }, { t: wt('r1', 4) - .25, type: 'paper', pan: .1 });
for (let i = 0; i < 6; i++) EV.push({ t: wt('r1', 4) + (i + 1) * .23, type: 'tick', pan: .1 });
EV.push({ t: wt('r1', 6) + .2, type: 'land', pan: .4 }, { t: wt('r1', 6) + .45, type: 'land', pan: .5 }, { t: wt('r1', 10) - .1, type: 'stamp', pan: .5 });
EV.push({ t: TR[0].t0, type: 'grow', d: .75 });
for (const wi of [3, 4, 6]) EV.push({ t: wt('r2', wi) - .3, type: 'paper', pan: 0 });
for (const d of [0, .15, .3]) EV.push({ t: VO.r2 + .1 + d, type: 'pop', pan: [0, .4, -.4][[0, .15, .3].indexOf(d)] });
EV.push({ t: TR[1].t0, type: 'flip' });
for (let i = 0; i < 3; i++) EV.push({ t: wt('r3', 3) + i * .2, type: 'bubble', n: 2, pan: -.4 + i * .2 });
EV.push({ t: wt('r3', 6) - .2, type: 'pop', pan: -.3 }, { t: wt('r3', 7) - .15, type: 'pop', pan: 0 }, { t: wt('r3', 9) - .2, type: 'land', pan: .2 }, { t: wt('r3', 13) - .15, type: 'pop', pan: .4 });
EV.push({ t: TR[2].t0, type: 'whip', d: .42 });
EV.push({ t: wt('r4', 5) - .2, type: 'pop', pan: 0 }, { t: wt('r4', 6), type: 'pencil', d: 1.2, pan: -.1 }, { t: wt('r4', 7) - .2, type: 'paper', pan: 0 });
EV.push({ t: TR[3].t0, type: 'tear', d: .7 });
EV.push({ t: VO.r5 + .1, type: 'pop', pan: -.3 }, { t: wt('r5', 7) - .2, type: 'land', pan: -.4 }, { t: wt('r5', 10) - .2, type: 'bubble', n: 3, pan: -.2 });
for (let k = 0; k < 5; k++) EV.push({ t: VO.r6 - .2 + k * .25, type: 'step', pan: -.3 + k * .15 });
EV.push({ t: VO.r6 + .1, type: 'pop', pan: .3 }, { t: wt('r6', 5) - .1, type: 'pop', pan: .5 }, { t: wt('r6', 10) - .25, type: 'stamp', pan: .3 });
EV.push({ t: TR[4].t0, type: 'whip', d: .45 });
EV.push({ t: wt('r7', 7) - .2, type: 'paper', pan: -.3 }, { t: wt('r7', 11) - .25, type: 'toss', pan: .3 }, { t: wt('r7', 14) - .25, type: 'land', pan: .3 });
for (let i = 0; i < 12; i++) EV.push({ t: wt('r7', 14) + (i + 1) / 12 * 1.2, type: 'tick', pan: .3 });
EV.push({ t: TR[5].t0, type: 'flip' });
EV.push({ t: wt('r8', 3) - .2, type: 'land', pan: -.4 }, { t: wt('r8', 6) - .2, type: 'land', pan: -.3 }, { t: wt('r8', 7) - .1, type: 'paper', pan: -.2 });
for (const wi of [10, 11, 13]) EV.push({ t: wt('r8', wi) - .25, type: 'pop', pan: .3 });
for (let k = 0; k < 5; k++) EV.push({ t: wt('r8', 8) - .2 + k * .25, type: 'step', pan: -.3 + k * .15 });
EV.push({ t: VEND('r8') + .3, type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
