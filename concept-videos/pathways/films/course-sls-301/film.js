// SLS 301, Basic Language Concepts for Second Language Learning, Teaching, and Use (vertical course film, 1080 x 1920, 30 fps),
// cut-paper look (kit/paper.js).
// World: a weaver's studio through one afternoon. Along one wall stand four stations for the four domains: a single thread on a
// frame that is plucked and hums (sound), a string of beads (words), a small loom whose row of beads falls into nested groups
// (sentences) and a great hanging cloth of many rows (discourse). At the long worktable a learner's own piece of weaving is
// looked at through a magnifier, its beads sorted into trays and tallied in a notebook beside other learners' samples; at the bead
// board one bead comes apart into three, and pieces snap onto a root to make a new word or to add grammar; at the loom a learner's
// cloth grows with a regular pattern of its own that changes as it rises, beside the pattern book it is not a broken copy of; and
// on the pinboard three bead strings share one ending bead, which the learner has used a bit too widely.
// Care taken: the English examples on screen are the concept files' own (un-help-ful; teach, teacher, teaches; walked and the
// learner's "goed"), shown as notes, never voiced, and never as a joke at a learner's expense; learners are shown working with
// care. Everything else written is abstract marks. No logos, brands or real people.
// Scene changes, in this order: a roll-up, flipping quilt squares, an iris shaped like a bead, a card flip. The title is shown in
// silence first; the end title is an opaque panel legible from its first frame.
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

const GAP = { s1: 1.3, s2: .2, s3: .2, s4: .2, s5: .2 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 's5';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'studio', b: 'table', kind: 'roll', t0: VO.s2 - .5, d: .8 },
  { a: 'table', b: 'beads', kind: 'tiles', t0: VO.s3 - .5, d: .8 },
  { a: 'beads', b: 'cloth', kind: 'bead', t0: VO.s4 - .5, d: .8 },
  { a: 'cloth', b: 'clue', kind: 'flip', t0: VO.s5 - .5, d: .75 },
];
const SCENE_AT = t => { let s = 'studio'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const scr = (cam, x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + FY];
const CAPY = 400;

const C = { linen: '#EFE3CB', linenD: '#D9C7A5', wall: '#E8DCC4', floor: '#B98E62', floorD: '#8E6A46', wood: '#A87148', woodD: '#6E4428', cream: '#F6EEDD', white: '#FFFBF1',
  ink: '#2B2238', indigo: '#3D4F8A', indigoD: '#2A386A', madder: '#B8483A', madderD: '#8A3028', saffron: '#E9A93A', moss: '#7C9A55', mossD: '#5A7A3E', plum: '#7E4E8C',
  teal: '#2C8B83', rose: '#E58A7A', sky: '#CFE3E6', sun: '#F2C35A' };
const BEAD = [C.madder, C.indigo, C.saffron, C.moss, C.plum, C.teal, C.rose];
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[3, 4, 4, 3, 2, 3], { 6: ACC.T, 10: ACC.P, 14: ACC.R, 15: ACC.B, 16: ACC.T, 18: ACC.P }],
  s2: [[3, 3, 3, 2], { 5: ACC.T, 6: ACC.B, 8: ACC.P, 9: ACC.R }],
  s3: [[5, 5, 5, 5, 5], { 9: ACC.P, 15: ACC.T, 18: ACC.T, 21: ACC.B, 23: ACC.B }],
  s4: [[3, 2, 4, 2, 4, 4], { 8: ACC.T, 9: ACC.P, 13: ACC.R }],
  s5: [[3, 4, 4, 3, 3], { 2: ACC.R, 8: ACC.T, 11: ACC.P, 12: ACC.P }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F', '#D8A47A'];
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round'; g().lineJoin = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function cross(x, y, s, col = '#C0392B') { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().beginPath(); g().moveTo(-18, -18); g().lineTo(18, 18); g().moveTo(18, -18); g().lineTo(-18, 18); g().stroke(); g().restore(); }
function magnifier(x, y, s, k = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = C.ink; g().lineWidth = 12; g().beginPath(); g().arc(0, 0, 70, 0, 6.3); g().stroke(); g().fillStyle = 'rgba(207,227,230,.45)'; g().fill(); cut(44, 44, 26, 100, 8, C.woodD, k, .3, -.8, 0); g().restore(); }
// a bead: a rounded paper lozenge, optionally with a short word piece on it (the concept files' examples only)
function bead(x, y, w, col, k = 0, txt = null, s = 1, size = 40) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); cut(-w / 2, -42, w, 84, 40, col, k, .8); g().fillStyle = 'rgba(255,255,255,.28)'; g().fillRect(-w / 2 + 20, -30, w - 40, 10);
  if (txt) P.label(txt, 0, 4, size, C.white, 0, 1, 800); g().restore();
}
// a strip of woven cloth: rows of little squares in a pattern function (r, i) -> colour index or -1 for a hole
function cloth(x, y, cols, rows, sz, pat, k = 0, shown = rows) {
  for (let r = 0; r < Math.min(rows, Math.ceil(shown)); r++) for (let i = 0; i < cols; i++) { const c = pat(r, i); if (c < 0) continue; const f = clamp(shown - r);
    g().save(); g().globalAlpha = f; g().fillStyle = BEAD[c % BEAD.length]; g().fillRect(x + i * sz, y - (r + 1) * sz, sz - 3, sz - 3); g().restore(); }
}

// ───────── 0. the studio wall: four stations, each lit on its word (sound, words, sentences, discourse)
const studioCam = glide('studio', [0, -330, .8], [0, -300, .86]);
const ST = [[-480, 14], [-160, 15], [160, 16], [480, 18]];
function studioScene(t) {
  const cam = studioCam(t);
  P.ground(cam, C.wall, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.wall, .4);
  cut(-760, -1700, 1520, 240, 20, C.sky, 10, .4); for (let i = 0; i < 4; i++) cut(-760 + i * 380, -1700, 14, 240, 2, C.white, 0, 0, 0, 0);
  band(-4000, -60, 8000, 2400, C.floor, .4);
  const on = ST.map(([, w]) => eo(seg(t, wt('s1', w) - .3, wt('s1', w) + .2)));
  ST.forEach(([x], i) => { cut(x - 140, -1360, 280, 1300, 14, C.linen, 20 + i, .7); if (on[i] > 0) { g().save(); g().globalAlpha = .3 * on[i]; g().fillStyle = '#FFE39A'; g().fillRect(x - 140, -1360, 280, 1300); g().restore(); } });
  // sound: a single thread on a frame; plucked, it hums
  { const x = ST[0][0]; cut(x - 100, -1200, 200, 24, 6, C.woodD, 30, .6); cut(x - 100, -600, 200, 24, 6, C.woodD, 31, .6);
    const amp = on[0] * 26 * Math.exp(-Math.max(0, t - wt('s1', 14)) * .6); g().save(); g().strokeStyle = C.madder; g().lineWidth = 6; g().beginPath(); for (let i = 0; i <= 30; i++) { const yy = -1176 + i * 19, xx = x + Math.sin(i / 30 * Math.PI) * Math.sin(t * 40) * amp; i ? g().lineTo(xx, yy) : g().moveTo(xx, yy); } g().stroke();
    for (let k = 0; k < 3; k++) { const w2 = (t * 1.2 + k / 3) % 1; if (on[0] <= 0) break; g().strokeStyle = `rgba(184,72,58,${.6 * (1 - w2) * on[0]})`; g().lineWidth = 5; g().beginPath(); g().arc(x, -900, 60 + w2 * 90, -.6, .6); g().stroke(); g().beginPath(); g().arc(x, -900, 60 + w2 * 90, Math.PI - .6, Math.PI + .6); g().stroke(); } g().restore(); }
  // words: beads on a string, gathered into words
  { const x = ST[1][0]; g().strokeStyle = C.ink; g().lineWidth = 3; g().beginPath(); g().moveTo(x, -1250); g().lineTo(x, -520); g().stroke();
    for (let i = 0; i < 7; i++) { const s = on[1] > 0 ? 1 : .8; bead(x, -1170 + i * 98 + (i > 2 ? 20 : 0) + (i > 4 ? 20 : 0), 120, BEAD[[0, 0, 0, 1, 1, 2, 2][i]], 40 + i, null, s * .8); } }
  // sentences: a row of beads on a small loom falls into nested groups (phrases inside phrases)
  { const x = ST[2][0]; cut(x - 120, -1060, 240, 20, 4, C.woodD, 50, .5); cut(x - 120, -700, 240, 20, 4, C.woodD, 51, .5);
    for (let i = 0; i < 6; i++) bead(x - 100 + i * 40, -880, 36, BEAD[i % 7], 52 + i, null, .9);
    const nest = on[2]; if (nest > 0) { g().save(); g().globalAlpha = nest; g().strokeStyle = C.indigo; g().lineWidth = 5; g().beginPath(); g().roundRect(x - 128, -940, 256, 120, 20); g().stroke(); g().strokeStyle = C.madder; g().beginPath(); g().roundRect(x - 52, -926, 172, 92, 16); g().stroke(); g().strokeStyle = C.moss; g().beginPath(); g().roundRect(x + 24, -914, 92, 68, 12); g().stroke(); g().restore(); } }
  // discourse: a great hanging cloth of many rows
  { const x = ST[3][0]; cut(x - 130, -1290, 260, 20, 6, C.woodD, 60, .6); const rows = lerp(8, 22, on[3]);
    cloth(x - 110, -620, 8, 22, 28, (r, i) => (r + Math.floor(i / 2)) % 4 + (r % 6 === 5 ? 3 : 0), 61, rows); }
  person('mentor', { x: -300, y: 30, s: .86, turn: .3, gaze: t < wt('s1', 14) ? [.4, -.6] : [-.6, -.8], expr: states(t, [[0, 'neutral'], [wt('s1', 6), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s1', 13), 'raise'], [wt('s1', 18) + .3, 'present']]), noShadow: true }, t);
  person('student', { x: 300, y: 30, s: .86, turn: -.3, gaze: t < wt('s1', 16) ? [-.6, -.8] : [.6, -.8], expr: states(t, [[0, 'curious'], [wt('s1', 18), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s1', 18), 'point']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, C.floorD, .35); for (let i = 0; i < 4; i++) { const x = -720 + i * 480; cut(x - 70, 90, 140, 120, 20, BEAD[i + 1], 70 + i, 1); blob(x, 90, 70, 26, BEAD[i + 1], 74 + i, .6, 0); }
  return cam;
}

// ───────── 1. the long worktable: a learner's weaving is described (magnifier), analyzed (sorted) and researched (tallied, compared)
const tableCam = glide('table', [-30, -160, 1.06], [30, -165, 1.02]);
function tableScene(t) {
  const cam = tableCam(t);
  P.ground(cam, C.wall, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.wall, .4); for (let i = 0; i < 5; i++) { const x = -700 + i * 350; cut(x, -1060, 8, 140, 2, C.woodD, 0, 0, 0, 0); cloth(x - 80, -760, 6, 6, 28, (r, j) => (r * 2 + j + i) % 5, 100 + i); }
  band(-4000, -60, 8000, 2400, C.floor, .4);
  cut(-600, -340, 1200, 36, 10, C.woodD, 110, 1.1); cut(-580, -304, 1160, 304, 6, C.wood, 111, .5);
  // the learner's own piece of weaving, laid on the table
  const lw = (r, i) => ((i + (r % 2)) % 3 === 0 ? 2 : r % 3 === 0 ? 1 : 4);
  g().save(); g().translate(-120, -340); cut(-200, -230, 400, 230, 10, C.linen, 112, .6); cloth(-180, -14, 12, 6, 30, lw, 113); g().restore();
  // describing: a magnifier passes over it
  const d = SPR.card(t, wt('s2', 5) - .3), dx = Math.sin((t - wt('s2', 5)) * 1.6) * 90;
  magnifier(-120 + dx, -470, Math.min(1, d) * 1.05, 120);
  // analyzing: its beads are sorted into three trays by colour
  const an = seg(t, wt('s2', 6) - .3, wt('s2', 6) + 1.2);
  for (let k = 0; k < 3; k++) { cut(180 + k * 130 - 55, -420, 110, 70, 12, C.linenD, 130 + k, .6); const n = Math.floor(an * 4); for (let j = 0; j < n; j++) blob(180 + k * 130 - 30 + (j % 3) * 30, -398 - Math.floor(j / 3) * 20, 13, 13, BEAD[[2, 1, 4][k]], 0, .2, 0); }
  // researching: a notebook of tallies and a stack of other learners' samples
  const rs = SPR.card(t, wt('s2', 8) - .3);
  if (rs > 0) { const o = Math.min(1, rs); g().save(); g().translate(-470, -560); g().scale(o, o); cut(-110, -130, 220, 260, 10, C.white, 140, .7); g().strokeStyle = C.ink; g().lineWidth = 5;
    for (let r = 0; r < 3; r++) { const n = Math.min(5, Math.floor(seg(t, wt('s2', 8), VEND('s2') + .4) * 12) - r * 3); for (let j = 0; j < n; j++) { g().beginPath(); if (j < 4) { g().moveTo(-70 + j * 18, -80 + r * 70); g().lineTo(-70 + j * 18, -30 + r * 70); } else { g().moveTo(-80, -40 + r * 70); g().lineTo(0, -70 + r * 70); } g().stroke(); } }
    g().restore();
    for (let k = 0; k < 3; k++) { g().save(); g().translate(470, -380 - k * 34); g().rotate((k - 1) * .05); g().scale(o, o); cut(-110, -16, 220, 32, 6, C.linen, 150 + k, .5); cloth(-100, 12, 10, 1, 20, (r, i) => (i + k) % 4 + k, 153 + k); g().restore(); } }
  person('student', { x: -390, y: 30, s: .86, turn: .35, gaze: t < wt('s2', 6) ? [.5, -.7] : [.8, -.5], expr: states(t, [[0, 'curious'], [wt('s2', 6), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s2', 5) - .3, 'present'], [wt('s2', 8), 'type']]), noShadow: true }, t);
  person('mentor', { x: 400, y: 30, s: .86, turn: -.35, gaze: [-.7, -.6], expr: states(t, [[0, 'neutral'], [wt('s2', 6), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s2', 6) - .3, 'present'], [wt('s2', 9), 'rest']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, C.floorD, .35); P.chairBacks(-560, 270, 2, 1120, 1.1, C.indigo, C.indigoD, 160);
  return cam;
}

// ───────── 2. the bead board: a word comes apart into three pieces; pieces snap onto a root to make a new word or add grammar
const beadCam = glide('beads', [70, -185, 1.13], [-45, -158, 1.02]);
const BEADPT = { x: 0, y: -640 };
function beadsScene(t) {
  const cam = beadCam(t);
  P.ground(cam, C.wall, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.wall, .4);
  band(-4000, -60, 8000, 2400, C.floor, .4);
  cut(-560, -1080, 1120, 900, 18, C.woodD, 200, 1); cut(-540, -1060, 1080, 860, 12, '#4F5D7A', 201, .4);
  g().save(); g().translate(0, -700); g().scale(1.3, 1.3); g().translate(-60, 700);
  // "words are built from morphemes": un-help-ful comes apart into three beads
  const sp = eio(seg(t, wt('s3', 9) - .2, wt('s3', 9) + .5)), fade = 1 - seg(t, wt('s3', 15) - .6, wt('s3', 15) - .2);
  if (fade > 0) { g().save(); g().globalAlpha = fade;
    if (sp <= 0) bead(0, -880 + Math.sin(t * 3) * 8, 380, C.indigo, 210, 'unhelpful', Math.min(1, SPR.card(t, VO.s3 + .4)), 50);
    else { bead(-150 - sp * 40, -880, 130, C.madder, 211, 'un-', 1, 46); bead(0, -880, 150, C.indigo, 212, 'help', 1, 46); bead(150 + sp * 40, -880, 140, C.madder, 213, '-ful', 1, 46); }
    g().restore(); }
  // "derivation makes a new word": teach + -er snap together into teacher, under a new tag
  const dv = SPR.card(t, wt('s3', 15) - .3), dj = eio(seg(t, wt('s3', 16), wt('s3', 18)));
  if (dv > 0) { const o = Math.min(1, dv); bead(lerp(-170, -60, dj), -760, 170, C.indigo, 220, 'teach', o, 44); bead(lerp(130, 100, dj), -760, 130, C.saffron, 221, '-er', o, 44);
    const nw = SPR.card(t, wt('s3', 18)); if (nw > 0) { g().save(); g().translate(300, -760); const s2 = Math.min(1, nw); g().scale(s2, s2); cut(-110, -40, 220, 80, 12, C.white, 222, .6); P.label('teacher', 0, 4, 40, C.indigoD, 0, 1, 800); g().restore(); } }
  // "inflection adds grammatical information": teach + -es, the same word, with a small gear for grammar
  const iv = SPR.card(t, wt('s3', 20) - .3), ij = eio(seg(t, wt('s3', 21), wt('s3', 23)));
  if (iv > 0) { const o = Math.min(1, iv); bead(lerp(-170, -60, ij), -560, 170, C.indigo, 230, 'teach', o, 44); bead(lerp(130, 100, ij), -560, 130, C.moss, 231, '-es', o, 44);
    const gr = SPR.card(t, wt('s3', 23)); if (gr > 0) { g().save(); g().translate(300, -560); g().rotate(t * 1.5); const s2 = Math.min(1, gr) * .9; g().scale(s2, s2); const p = new Path2D(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = i % 2 ? 34 : 46; i ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(r, 0); } p.closePath(); P.cutPath(p, C.mossD, .5, 0); blob(0, 0, 14, 14, C.linen, 0, 0, 0); g().restore(); } }
  g().restore();
  person('mentor', { x: -420, y: 30, s: .86, turn: .35, gaze: [.6, -.7], expr: states(t, [[0, 'neutral'], [wt('s3', 9), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s3', 5), 'point'], [wt('s3', 15), 'present'], [wt('s3', 24), 'rest']]), noShadow: true }, t);
  person('student', { x: 420, y: 30, s: .86, turn: -.35, gaze: [-.6, -.7], expr: states(t, [[0, 'curious'], [wt('s3', 18), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s3', 18), 'raise'], [wt('s3', 20), 'rest']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, C.floorD, .35); P.books(-540, 230, .85, 240, [C.madder, C.saffron, C.indigo]); P.plant(560, 220, .85, 241, C.saffron, C.moss, C.mossD);
  return cam;
}

// ───────── 3. the loom: a learner's cloth grows with a regular pattern of its own that changes as it rises; the pattern book beside it
const clothCam = glide('cloth', [-30, -165, 1.04], [30, -175, 1.09]);
function clothScene(t) {
  const cam = clothCam(t);
  P.ground(cam, C.wall, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.wall, .4); cut(-760, -1500, 520, 400, 14, C.sky, 300, .4);
  band(-4000, -60, 8000, 2400, C.floor, .4);
  // the pattern book on a stand (left): the target pattern, plain squares
  cut(-470, -560, 16, 500, 4, C.woodD, 310, .5); g().save(); g().translate(-460, -760); g().rotate(-.04); cut(-170, -150, 340, 300, 10, C.white, 311, .8); cut(-4, -150, 8, 300, 2, C.linenD, 0, 0, 0, 0);
  cloth(-150, 120, 5, 8, 26, (r, i) => (r + i) % 2 ? 1 : 7, 312); cloth(20, 120, 5, 8, 26, (r, i) => (r + i) % 2 ? 1 : 7, 313); g().restore();
  // the learner's loom (right): rows rise; its own rule (a diagonal), which shifts to a new rule partway up (changing system)
  const X = 170; cut(X - 20, -1150, 30, 1100, 6, C.woodD, 320, .7); cut(X + 400, -1150, 30, 1100, 6, C.woodD, 321, .7); cut(X - 30, -1170, 470, 34, 8, C.woodD, 322, .8); cut(X - 30, -340, 470, 34, 8, C.woodD, 323, .8);
  for (let i = 0; i < 12; i++) cut(X + 20 + i * 32, -1140, 3, 800, 0, 'rgba(43,34,56,.35)', 0, 0, 0, 0);
  const rows = lerp(3, 22, seg(t, span('cloth')[0] + .4, wt('s4', 10) + .6)), rule = (r, i) => r < 11 ? ((i + r) % 4 === 0 ? 0 : 2) : ((i - r + 40) % 3 === 0 ? 4 : 3);
  cloth(X + 20, -360, 12, 22, 34, rule, 330, rows);
  // "rule-governed": the rule shows as a dashed guide along the diagonal; "changing": a second guide for the new rule
  const rg = eo(seg(t, wt('s4', 8) - .3, wt('s4', 8) + .3)), ch = eo(seg(t, wt('s4', 9) - .2, wt('s4', 9) + .4));
  g().save(); g().setLineDash([12, 10]); g().lineWidth = 6; if (rg > 0) { g().globalAlpha = rg; g().strokeStyle = C.madderD; g().beginPath(); g().moveTo(X + 20, -380); g().lineTo(X + 20 + 10 * 34, -380 - 10 * 34); g().stroke(); }
  if (ch > 0) { g().globalAlpha = ch; g().strokeStyle = C.mossD; g().beginPath(); g().moveTo(X + 20 + 11 * 34, -380 - 11 * 34); g().lineTo(X + 20, -380 - 22 * 34 + 20); g().stroke(); } g().restore();
  // "not a broken copy": a torn copy of the book's pattern appears small and faded, and is crossed out
  const bc = SPR.card(t, wt('s4', 13) - .3), bx = SPR.card(t, wt('s4', 14));
  if (bc > 0) { g().save(); g().translate(-460, -360); const o = Math.min(1, bc) * .8; g().scale(o, o); g().globalAlpha = .75; cut(-150, -100, 300, 200, 8, C.linen, 340, .5); cloth(-130, 80, 9, 6, 28, (r, i) => ((r * 7 + i * 3) % 5 === 0 ? -1 : (r + i) % 2 ? 1 : 7), 341); g().globalAlpha = 1; cross(0, -10, Math.min(1, bx) * 3); g().restore(); }
  person('student', { x: -150, y: 30, s: .86, turn: .35, gaze: t < wt('s4', 11) ? [.8, -.6] : [-.7, -.4], expr: states(t, [[0, 'curious'], [wt('s4', 8), 'pleased'], [wt('s4', 13), 'neutral'], [wt('s4', 15), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'type'], [wt('s4', 11), 'rest']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, C.floorD, .35); for (let i = 0; i < 3; i++) { cut(-700 + i * 640, 90, 160, 120, 20, BEAD[i * 2], 350 + i, 1); blob(-620 + i * 640, 90, 80, 26, BEAD[i * 2], 353 + i, .6, 0); }
  return cam;
}

// ───────── 4. the pinboard: three bead strings share one ending bead; on the third the learner used it a bit too widely
const clueCam = glide('clue', [25, -165, 1.08], [-25, -160, 1.02]);
const ROWS = [['walk', 'walked'], ['play', 'played'], ['go', 'goed']];
function clueScene(t) {
  const cam = clueCam(t);
  P.ground(cam, C.wall, .5); layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, C.wall, .4);
  band(-4000, -60, 8000, 2400, C.floor, .4);
  cut(-560, -1100, 1120, 880, 18, C.woodD, 400, 1); cut(-540, -1080, 1080, 840, 12, '#C9A27A', 401, .5);
  // three strings appear one by one; each ends in the same -ed bead; a thread links the three -ed beads (the learner's rule)
  ROWS.forEach(([root, out], i) => { const s = SPR.card(t, VO.s5 + .2 + i * .45); if (s <= 0) return; const y = -940 + i * 220, o = Math.min(1, s);
    P.pin(-480, y, BEAD[i]); bead(-300, y, 180, C.indigo, 410 + i, root, o, 44); bead(-110, y, 130, C.saffron, 413 + i, '-ed', o, 44);
    g().save(); g().strokeStyle = C.ink; g().lineWidth = 6; g().globalAlpha = o; g().beginPath(); g().moveTo(-10, y); g().lineTo(60, y); g().lineTo(46, y - 14); g().moveTo(60, y); g().lineTo(46, y + 14); g().stroke(); g().restore();
    g().save(); g().translate(250, y); g().scale(o, o); cut(-130, -44, 260, 88, 12, i === 2 ? C.rose : C.white, 416 + i, .6); P.label(out, 0, 4, 46, i === 2 ? C.madderD : C.ink, 0, 1, 800); g().restore(); });
  const link = eio(seg(t, wt('s5', 11) - .2, wt('s5', 12) + .4));
  if (link > 0) { g().save(); g().strokeStyle = C.madder; g().lineWidth = 6; g().setLineDash([10, 10]); g().beginPath(); g().moveTo(-110, -940); g().lineTo(-110, lerp(-940, -500, link)); g().stroke(); g().restore(); }
  // the magnifier finds the third string on "clues"
  const mg = SPR.card(t, wt('s5', 8) - .3); magnifier(250, -500, Math.min(1, mg) * 1.2, 420);
  person('mentor', { x: 400, y: 30, s: .86, turn: -.35, gaze: [-.6, -.8], expr: states(t, [[0, 'neutral'], [wt('s5', 7), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s5', 8) - .3, 'point'], [wt('s5', 15), 'rest'], [VEND(LAST) + .3, 'wave']]), armR: 'rest', noShadow: true }, t);
  person('student', { x: -380, y: 30, s: .86, turn: .35, gaze: [.5, -.8], expr: states(t, [[0, 'unsure'], [wt('s5', 8), 'curious'], [wt('s5', 13), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'think'], [wt('s5', 7), 'rest']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, C.floorD, .35); P.mug(-560, 230, .85, C.madder, 430); P.books(560, 230, .85, 431, [C.indigo, C.moss, C.saffron]);
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 301', C.white, C.indigoD, -.02, 84], ['Basic Language Concepts', C.ink, C.saffron, .02, 54], ['for Second Language Learning,', C.white, C.madderD, -.01, 50], ['Teaching, and Use', C.ink, C.moss, .015, 54]];
function openTitle(t) {
  const out = eo(seg(t, VO.s1 - .5, VO.s1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  TITLE.forEach(([txt, ink, bg, rot, sz], i) => { const y = [400, 520, 625, 730][i];
    const s = SPR.card(t, .12 + i * .14); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540, y + dy); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { studio: studioScene, table: tableScene, beads: beadsScene, cloth: clothScene, clue: clueScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'roll') P.roll(M, A, B, u);
    else if (tr.kind === 'tiles') P.tiles(M, A, B, u, 6, 10, false);
    else if (tr.kind === 'bead') { const c = beadCam(tr.t0), [x, y] = scr(c, -60, -560); P.shapeIris(M, A, B, u, () => { const p = new Path2D(); p.roundRect(-80, -40, 160, 80, 40); return p; }, x, y, 1, 16); }
    else if (tr.kind === 'flip') P.flip(M, A, B, u);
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
  M.fillStyle = C.cream; M.fillRect(0, y0 - 40, W, 880); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 840, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.indigoD; M.fillText('COURSES · SLS 301', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Basic Language Concepts', y0 + 120, C.white, C.indigoD, -.03, 54], ['for Second Language Learning,', y0 + 220, C.ink, C.saffron, .02, 50], ['Teaching, and Use', y0 + 320, C.white, C.madderD, -.015, 54]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: the specific', 'focus is on describing, analyzing and', 'researching learner language.', '', 'To see when SLS 301 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 470 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 301 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 4; i++) EV.push({ t: .12 + i * .14, type: 'pop', pan: -.3 + i * .2 });
EV.push({ t: VO.s1 - .5, type: 'title' });
ST.forEach(([, w], i) => EV.push({ t: wt('s1', w) - .3, type: i ? 'pop' : 'ring', pan: -.45 + i * .3 }));
EV.push({ t: TR[0].t0, type: 'wipe', d: .8, pan: 0 });
EV.push({ t: wt('s2', 5) - .3, type: 'lift', pan: -.1 });
for (let j = 0; j < 4; j++) EV.push({ t: wt('s2', 6) - .3 + j * .3, type: 'tick', pan: .3 });
EV.push({ t: wt('s2', 8) - .3, type: 'pencil', d: 1.2, pan: -.4 });
EV.push({ t: TR[1].t0, type: 'flip', pan: 0 });
EV.push({ t: VO.s3 + .4, type: 'pop', pan: 0 }, { t: wt('s3', 9) - .2, type: 'split', pan: 0 });
EV.push({ t: wt('s3', 15) - .3, type: 'pop', pan: -.1 }, { t: wt('s3', 18) - .05, type: 'lock', pan: 0 }, { t: wt('s3', 20) - .3, type: 'pop', pan: -.1 }, { t: wt('s3', 23) - .05, type: 'spin', d: .6, pan: .3 });
EV.push({ t: TR[2].t0, type: 'zoom', pan: 0 });
EV.push({ t: span('cloth')[0] + .4, type: 'chalk', d: 2.0, pan: .3 }, { t: wt('s4', 8) - .3, type: 'pencil', d: .6, pan: .3 }, { t: wt('s4', 9) - .2, type: 'pencil', d: .6, pan: .3 }, { t: wt('s4', 14), type: 'stamp', pan: -.4 });
EV.push({ t: TR[3].t0, type: 'flip', pan: 0 });
for (let i = 0; i < 3; i++) EV.push({ t: VO.s5 + .2 + i * .45, type: 'snip', pan: -.2 });
EV.push({ t: wt('s5', 8) - .3, type: 'lift', pan: .2 }, { t: wt('s5', 11) - .2, type: 'pencil', d: .8, pan: -.1 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
