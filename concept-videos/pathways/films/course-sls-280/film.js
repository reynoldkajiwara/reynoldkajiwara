// SLS 280, Bilingualism: Cognition and Culture (vertical course film, 1080 x 1920, 30 fps), cut-paper look (kit/paper.js).
// World: a harbour town under a lighthouse, from a foggy morning to a clear noon. The town climbs a hill above the water, every
// window with talk in its own kind of mark, and on the quay one fisher speaks in two; at the newsstand papers flap with big
// headlines while a fog of rumour rolls in, and the lighthouse beam sweeps it off a plain stack of evidence; at the fish market
// one speaker uses one language for the catch and another at home, never two equal bars; on the ferry a friend's bubble switches
// kind of mark at a joint, for a reason; and in the lamp room a headline's big arrow shrinks to a small, flickering one beside a
// solid check.
// Care taken: bilingual speakers are drawn as ordinary townspeople at work and with family, never as confused or split; speech is
// abstract marks only (waves, dots, blocks), with no language or culture singled out. Headlines are abstract marks with plain
// icons (a brain, an arrow), never words, so nothing on screen reads as a real report. No flags, logos or real people.
// Scene changes, in this order: water rising, horizontal blinds, a peel from the right corner, a push through the lamp-room window.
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

const GAP = { h1: 1.3, h2: .2, h3: .2, h4: .2, h5: .2 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 'h5';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'harbour', b: 'news', kind: 'wave', t0: VO.h2 - .55, d: .9 },
  { a: 'news', b: 'market', kind: 'blinds', t0: VO.h3 - .5, d: .8 },
  { a: 'market', b: 'ferry', kind: 'peel', t0: VO.h4 - .5, d: .8 },
  { a: 'ferry', b: 'lamp', kind: 'zoom', t0: VO.h5 - .5, d: .8 },
];
const SCENE_AT = t => { let s = 'harbour'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .5); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const scr = (cam, x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + FY];
const CAPY = 400;

const C = { sky: '#CFE3EC', skyW: '#F4E8D6', fog: '#E8ECEE', sea: '#3F7FA6', seaD: '#2D5F82', seaL: '#6FA6C4', hill: '#8DAE7C', hillD: '#6C8E5E', rock: '#8C8A86', rockD: '#6A6864',
  quay: '#B9A78C', quayD: '#8F7E66', wood: '#A87148', woodD: '#6E4428', cream: '#F6EEDD', white: '#FFFBF1', ink: '#2B2238', red: '#C8413A', redD: '#952C2A',
  sun: '#F2B53A', teal: '#2C8B83', tealD: '#1E6660', plum: '#7E4E8C', blue: '#4E6FA8', blueD: '#34507F', rose: '#E58A7A', coral: '#E9785A', sand: '#E9D2A6', lamp: '#FFE39A' };
const HOUSES = ['#F2C9A0', '#CFE0D6', '#F4E1A8', '#E7C3CF', '#C9D6EA', '#F0D2B4', '#D8E6C2'];
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  h1: [[3, 3, 4, 3, 3], { 3: ACC.T, 5: ACC.P, 11: ACC.R, 14: ACC.B }],
  h2: [[2, 3, 3, 2, 2, 3], { 3: ACC.P, 7: ACC.R, 12: ACC.T, 13: ACC.T }],
  h3: [[5, 4, 6, 3, 4, 4], { 10: ACC.T, 16: ACC.T, 23: ACC.R, 24: ACC.R }],
  h4: [[3, 3, 3, 3, 4, 4], { 3: ACC.P, 8: ACC.T, 10: ACC.B, 15: ACC.R }],
  h5: [[3, 3, 4, 3, 3, 4, 3, 3], { 4: ACC.T, 10: ACC.P, 14: ACC.R, 19: ACC.B, 23: ACC.R, 25: ACC.R }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));
const SKIN = ['#7A4A30', '#C98E66', '#B8774E', '#F0C29E', '#5B3A28', '#A0663F', '#E7B48F', '#D8A47A'];
const HAIR = ['#2A1A14', '#5A3A22', '#1C1310', '#3B3040', '#7A4A2A', '#B8B2BE', '#2A1A14', '#4A3024'];
function extra(x, y, s, i, top, t = 0, look = 0, hat = null) {
  const bob = Math.sin(Math.floor(t * 12) / 12 * 2.4 + i) * 3;
  g().save(); g().translate(x, y + bob); g().scale(s, s);
  blob(0, -150, 94, 150, top, 90 + i, 1); cut(-30, -318, 60, 40, 14, SKIN[i % 8], 92 + i, .4, 0, 0);
  blob(0, -380, 62, 70, SKIN[i % 8], 93 + i, 1); blob(look * 6, -426, 66, 34, HAIR[i % 8], 94 + i, .5, 0);
  if (hat) { cut(-80, -446, 160, 20, 8, hat, 0, .4, 0, 0); blob(0, -466, 56, 34, hat, 0, .4, 0); }
  g().fillStyle = '#1E1626'; g().beginPath(); g().arc(-20 + look * 10, -382, 6.5, 0, 6.3); g().arc(20 + look * 10, -382, 6.5, 0, 6.3); g().fill();
  g().strokeStyle = '#5A1E2A'; g().lineWidth = 5; g().lineCap = 'round'; g().beginPath(); g().arc(look * 8, -358, 12, .3, Math.PI - .3); g().stroke();
  g().restore();
}
function marks(kind, x, y, w, rows, col = 'rgba(43,34,56,.55)', gap = 30) {
  g().save(); g().strokeStyle = col; g().fillStyle = col; g().lineWidth = 5; g().lineCap = 'round'; g().lineJoin = 'round';
  for (let r = 0; r < rows; r++) { const yy = y + r * gap, ww = w * (r % 2 ? .75 : 1);
    if (kind === 'wave') { g().beginPath(); for (let i = 0; i <= 16; i++) { const xx = x + ww * i / 16; i ? g().lineTo(xx, yy + Math.sin(i * 1.3 + r) * 6) : g().moveTo(xx, yy); } g().stroke(); }
    else if (kind === 'dot') { for (let i = 0; i < ww / 16; i++) { g().beginPath(); g().arc(x + i * 16 + 4, yy + (i % 3 === 1 ? -4 : 0), 4.5, 0, 6.3); g().fill(); } }
    else if (kind === 'zig') { g().beginPath(); for (let i = 0; i <= 12; i++) { const xx = x + ww * i / 12; i ? g().lineTo(xx, yy + (i % 2 ? -7 : 7)) : g().moveTo(xx, yy); } g().stroke(); }
    else for (let i = 0; i < ww / 26; i++) g().fillRect(x + i * 26, yy - 8 + (i % 2) * 4, 18, 14 - (i % 2) * 4); }
  g().restore();
}
const INK = { wave: 'rgba(149,44,42,.72)', dot: 'rgba(29,100,97,.78)', block: 'rgba(52,80,127,.7)', zig: 'rgba(126,78,140,.75)' };
function bubble(x, y, s, kind, k = 0, tail = -1, rows = 2) {
  if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s);
  const tp = new Path2D(); tp.moveTo(-20 * tail, 40); tp.lineTo(-70 * tail, 100); tp.lineTo(30 * tail, 46); tp.closePath(); P.cutPath(tp, C.white, .5, 0);
  blob(0, 0, 120, 70, C.white, k, .6, .2); marks(kind, -76, -18 - (rows - 2) * 14, 152, rows, INK[kind], 30);
  g().restore();
}
function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function cross(x, y, s, col = '#C0392B') { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().beginPath(); g().moveTo(-18, -18); g().lineTo(18, 18); g().moveTo(18, -18); g().lineTo(-18, 18); g().stroke(); g().restore(); }
function heart(x, y, s, col = C.rose) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); const p = new Path2D(); p.moveTo(0, 26); p.bezierCurveTo(-46, -6, -26, -40, 0, -18); p.bezierCurveTo(26, -40, 46, -6, 0, 26); P.cutPath(p, col, .4, 0); g().restore(); }
function brain(x, y, s, k = 0) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); for (let i = 0; i < 5; i++) blob(-40 + i * 20, -10 + (i % 2) * 14, 30, 26, '#F2A9B4', k + i, .3, 0); g().strokeStyle = '#B8687A'; g().lineWidth = 4; g().beginPath(); g().moveTo(0, -30); g().quadraticCurveTo(-8, 0, 0, 28); g().stroke(); g().restore(); }
function arrowUp(x, y, h, s, col) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); const p = new Path2D(); p.moveTo(-22, 0); p.lineTo(-22, -h + 50); p.lineTo(-52, -h + 50); p.lineTo(0, -h); p.lineTo(52, -h + 50); p.lineTo(22, -h + 50); p.lineTo(22, 0); p.closePath(); P.cutPath(p, col, .5, 0); g().restore(); }
function sea(y, t, col = C.sea, colL = C.seaL, k = 0) {
  band(-5000, y, 10000, 4000, col, .3);
  g().save(); g().strokeStyle = colL; g().lineWidth = 6; g().lineCap = 'round';
  for (let r = 0; r < 4; r++) { g().beginPath(); for (let i = 0; i <= 40; i++) { const x = -2000 + i * 100, yy = y + 30 + r * 60 + Math.sin(i * .8 + t * 1.5 + r + k) * 8; i ? g().lineTo(x, yy) : g().moveTo(x, yy); } g().stroke(); }
  g().restore();
}
function lighthouse(x, y, s, t, beam = 0, k = 0) {
  g().save(); g().translate(x, y); g().scale(s, s);
  const p = new Path2D(); p.moveTo(-90, 0); p.lineTo(-56, -620); p.lineTo(56, -620); p.lineTo(90, 0); p.closePath(); P.cutPath(p, C.white, .6, .2);
  g().save(); g().clip(p); for (let i = 0; i < 4; i++) { g().fillStyle = C.red; g().fillRect(-100, -140 - i * 150, 200, 70); } g().restore();
  cut(-76, -660, 152, 40, 6, C.ink, k, .4); cut(-50, -760, 100, 100, 10, C.lamp, k + 1, .3); const r = new Path2D(); r.moveTo(-64, -760); r.lineTo(0, -820); r.lineTo(64, -760); r.closePath(); P.cutPath(r, C.redD, .4, 0);
  if (beam > 0) { const a = Math.sin(t * 1.4) * .5; g().save(); g().translate(0, -710); g().rotate(a); const b = new Path2D(); b.moveTo(0, -20); b.lineTo(1800, -200); b.lineTo(1800, 200); b.lineTo(0, 20); b.closePath(); g().globalAlpha = .28 * beam; g().fillStyle = C.lamp; g().fill(b); g().scale(-1, 1); g().fill(b); g().restore(); }
  g().restore();
}
function fog(t, amt, y0, k = 0) { if (amt <= 0) return; g().save(); g().globalAlpha = amt; for (let i = 0; i < 10; i++) { const x = -1400 + ((i * 330 + t * 40 * (i % 2 ? 1 : -.7)) % 2800 + 2800) % 2800, y = y0 + (i % 4) * 120; blob(x, y, 280, 80, C.fog, 70 + i + k, 0, 0); } g().restore(); }

// ───────── 0. the harbour town on its hill: every window has talk in its own kind of mark; on the quay, one fisher speaks in two
// the camera starts wide on the town and comes down to the quay on "individual speakers"
const harbourCam = t => { const [t0, t1] = span('harbour'); const K = [[0, 0, -420, .78], [wt('h1', 12), 60, -400, .82], [wt('h1', 14) + .2, 260, -170, 1.06], [t1, 280, -160, 1.08]];
  let c = K[K.length - 1]; for (let i = 0; i < K.length - 1; i++) if (t < K[i + 1][0]) { const u = eio(seg(t, K[i][0], K[i + 1][0])); c = [0, lerp(K[i][1], K[i + 1][1], u), lerp(K[i][2], K[i + 1][2], u), lerp(K[i][3], K[i + 1][3], u)]; break; }
  return handheld({ x: c[1], y: c[2], z: c[3], r: 0 }, t, .5); };
const WINDOWS = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - (r > 1 ? 1 : 0); i++) WINDOWS.push([-620 + i * 240 + (r % 2) * 110, -1500 + r * 230, r * 6 + i]);
const KINDS = ['wave', 'dot', 'block', 'zig'];
function harbourScene(t) {
  const cam = harbourCam(t);
  P.ground(cam, C.sky, .4); layer(g(), cam, W, FY, .5);
  band(-6000, -2600, 12000, 600, C.skyW, .3); blob(-600, -2350, 120, 120, '#FFF1C2', 1, .2, 0);
  layer(g(), cam, W, FY, 1);
  // the hill and its houses
  const hill = new Path2D(); hill.moveTo(-1400, -300); hill.quadraticCurveTo(-300, -2100, 1400, -300); hill.closePath(); P.cutPath(hill, C.hill, .5, .3);
  const soc = SPR.card(t, wt('h1', 10) - .4);
  WINDOWS.forEach(([x, y, k], i) => { cut(x - 90, y - 60, 180, 150, 8, HOUSES[k % 7], 10 + k, .5); const rf = new Path2D(); rf.moveTo(x - 104, y - 56); rf.lineTo(x, y - 130); rf.lineTo(x + 104, y - 56); rf.closePath(); P.cutPath(rf, i % 3 ? C.coral : C.redD, .4, 0); cut(x - 30, y - 20, 60, 56, 6, C.lamp, 0, 0, 0, 0);
    const s = Math.min(1, Math.max(0, soc * 1.6 - (i % 7) * .09)); bubble(x + 40, y - 140, s * .5, KINDS[(k * 7) % 4], 30 + k, i % 2 ? 1 : -1); });
  lighthouse(600, -320, .8, t, 0, 50);
  sea(-300, t);
  // the quay and its boats
  band(-4000, -80, 8000, 2400, C.quay, .4); cut(-1600, -110, 3200, 40, 4, C.quayD, 60, .6);
  for (const [x, col] of [[-380, C.red], [700, C.teal]]) { const b = new Path2D(); b.moveTo(x - 160, -230); b.lineTo(x + 160, -230); b.lineTo(x + 120, -150); b.lineTo(x - 120, -150); b.closePath(); P.cutPath(b, col, .5, .2); cut(x - 4, -460, 8, 230, 2, C.woodD, 0, .3, 0, 0); }
  // the fisher: two bubbles, two kinds of mark, on "individual speakers"
  const b1 = SPR.card(t, wt('h1', 14) - .1), b2 = SPR.card(t, wt('h1', 15) - .1);
  bubble(140, -780, Math.min(1, b1) * .72, 'wave', 80, 1); bubble(440, -840, Math.min(1, b2) * .72, 'dot', 81, -1);
  person('colleague', { x: 300, y: 30, s: .86, turn: -.2, gaze: t < wt('h1', 14) ? [-.6, -.6] : [.3, -.6], talk: t > wt('h1', 14) && t < VEND('h1') ? (Math.sin(t * 17) * .5 + .5) * .45 : 0, expr: states(t, [[0, 'neutral'], [wt('h1', 14), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('h1', 14), 'open']]), armR: 'rest', noShadow: true }, t);
  extra(-60, 20, .78, 3, C.blue, t, .5, C.sun);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, C.quayD, .35); for (let i = 0; i < 4; i++) { cut(-800 + i * 500, 100, 200, 110, 10, C.woodD, 70 + i, 1); cut(-790 + i * 500, 90, 180, 24, 6, C.wood, 74 + i, .5); }
  return cam;
}

// ───────── 1. the newsstand on the quay: headlines flap, a fog of rumour rolls in, the beam sweeps it off a stack of evidence
const newsCam = glide('news', [-40, -165, 1.06], [40, -160, 1.02]);
function paper(x, y, s, rot, k, t, big = 0) {
  g().save(); g().translate(x, y); g().rotate(rot + Math.sin(t * 5 + k) * .03); g().scale(s, s); cut(-110, -150, 220, 300, 6, C.white, k, .7);
  cut(-90, -130, 180, 26, 4, C.ink, 0, 0, 0, 0); marks('block', -90, -70, 180, 1, 'rgba(43,34,56,.7)');
  if (big === 1) { brain(-30, 10, .9, k); arrowUp(60, 80, 140, .7, C.red); } else if (big === 2) { cut(-90, -20, 180, 6, 2, C.ink, 0, 0, 0, 0); g().fillStyle = C.red; g().font = '900 120px Fraunces'; g().textAlign = 'center'; g().textBaseline = 'middle'; g().fillText('!', 0, 40); }
  else marks('wave', -90, -20, 180, 4, 'rgba(43,34,56,.4)', 34);
  g().restore();
}
function newsScene(t) {
  const cam = newsCam(t);
  P.ground(cam, C.sky, .4); layer(g(), cam, W, FY, .6);
  sea(-700, t, C.seaL, '#9CC4D8', 2); lighthouse(-420, -700, .9, t, eo(seg(t, wt('h2', 12) - .4, wt('h2', 12))), 100);
  layer(g(), cam, W, FY, 1);
  band(-4000, -80, 8000, 2400, C.quay, .4);
  // the kiosk with papers on its front and a striped roof
  cut(-140, -1000, 640, 960, 12, C.teal, 110, .9); const rf = new Path2D(); rf.moveTo(-180, -1000); rf.lineTo(540, -1000); rf.lineTo(500, -1080); rf.lineTo(-140, -1080); rf.closePath(); P.cutPath(rf, C.red, .6, .2);
  cut(-110, -960, 580, 440, 8, C.tealD, 111, .4);
  // the papers pop up on "media reports" and "myths"
  const pm = SPR.card(t, wt('h2', 3) - .35), pp = SPR.card(t, wt('h2', 7) - .35);
  if (pm > 0) { paper(20, -740, Math.min(1, pm) * .8, -.05, 120, t, 1); paper(330, -740, Math.min(1, pm) * .8, .04, 121, t, 2); }
  // the fog of rumour rolls in on "myths"; the beam clears it on "research-based evidence"
  const clear = eo(seg(t, wt('h2', 12) - .2, wt('h2', 14) + .3)), foggy = clamp(pp) * .85 * (1 - clear);
  // the stack of evidence: plain blocks with dots and bars, revealed under the fog
  const ev = SPR.card(t, wt('h2', 12) - .1);
  if (ev > 0) { g().save(); g().translate(360, -60); const o = Math.min(1, ev) * .85; g().scale(o, o); for (let i = 0; i < 4; i++) { cut(-120 + (i % 2) * 8, -i * 90 - 80, 240, 80, 8, [C.sand, C.white, '#DCE6EA', C.sand][i], 130 + i, .7); if (i === 3) { for (let b = 0; b < 4; b++) cut(-80 + b * 44, -i * 90 - 20 - b * 10, 30, 10 + b * 10, 2, C.blue, 0, 0, 0, 0); } else marks('dot', -90, -i * 90 - 40, 180, 1, 'rgba(43,34,56,.45)'); } check(0, -460, Math.min(1, SPR.card(t, wt('h2', 14))) * 1.3); g().restore(); }
  // the fog hangs over the kiosk and its papers, behind the people
  fog(t, foggy, -900, 0); fog(t, foggy * .8, -600, 5);
  person('colleague', { x: 40, y: 30, s: .82, turn: -.1, gaze: [-.4, -.4], expr: states(t, [[0, 'neutral'], [wt('h2', 7), 'unsure'], [wt('h2', 13), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('h2', 3) - .3, 'present'], [wt('h2', 8), 'rest']]), armR: 'rest', noShadow: true }, t);
  person('student', { x: -420, y: 30, s: .86, turn: .35, gaze: t < wt('h2', 12) ? [.7, -.5] : [.8, -.3], expr: states(t, [[0, 'curious'], [wt('h2', 7), 'unsure'], [wt('h2', 13), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('h2', 12), 'raise'], [VEND('h2'), 'rest']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, C.quayD, .35); cut(-700, 90, 360, 120, 10, C.woodD, 140, 1); P.plant(560, 220, .8, 141, C.blue, C.hill, C.hillD);
  return cam;
}

// ───────── 2. the fish market: one speaker, one kind of mark for the catch, another at home; two unequal bars for each setting
const marketCam = glide('market', [30, -160, 1.04], [-30, -150, 1.09]);
function bars(x, y, a, b, s, k, home) { g().save(); g().translate(x, y); g().scale(s, s); cut(-180, -70, 360, 150, 14, C.cream, k + 2, .7);
  if (home) { cut(-160, -20, 70, 60, 4, HOUSES[2], 0, .3, 0, 0); const r = new Path2D(); r.moveTo(-168, -18); r.lineTo(-125, -56); r.lineTo(-82, -18); r.closePath(); P.cutPath(r, C.redD, .3, 0); }
  else { const f = new Path2D(); f.moveTo(-170, 6); f.quadraticCurveTo(-130, -30, -96, 6); f.quadraticCurveTo(-130, 42, -170, 6); f.moveTo(-96, 6); f.lineTo(-74, -14); f.lineTo(-74, 26); f.closePath(); P.cutPath(f, '#9BB4C8', .3, 0); }
  cut(-60, -36, 220 * a, 30, 8, INK.dot.replace('.78', '1'), k, .4); cut(-60, 14, 220 * b, 30, 8, INK.wave.replace('.72', '1'), k + 1, .4); g().restore(); }
function marketScene(t) {
  const cam = marketCam(t);
  P.ground(cam, C.skyW, .4); layer(g(), cam, W, FY, .6); sea(-760, t, C.seaL, '#9CC4D8', 4);
  layer(g(), cam, W, FY, 1);
  band(-4000, -80, 8000, 2400, C.quay, .4);
  // an awning over the fish stall (left) and a house door (right)
  cut(-760, -1000, 640, 960, 10, C.sand, 200, .7); const aw = new Path2D(); aw.moveTo(-780, -1010); aw.lineTo(-100, -1010); aw.lineTo(-100, -920); for (let i = 5; i >= 0; i--) aw.quadraticCurveTo(-780 + i * 113 + 56, -870, -780 + i * 113, -920); aw.closePath(); P.cutPath(aw, C.blue, .7, .2);
  cut(-740, -360, 600, 40, 8, C.woodD, 201, 1); cut(-720, -320, 560, 320, 6, C.wood, 202, .5);
  for (let i = 0; i < 4; i++) { g().save(); g().translate(-640 + i * 130, -400); const f = new Path2D(); f.moveTo(-50, 0); f.quadraticCurveTo(0, -36, 40, 0); f.quadraticCurveTo(0, 36, -50, 0); f.moveTo(40, 0); f.lineTo(66, -22); f.lineTo(66, 22); f.closePath(); P.cutPath(f, ['#9BB4C8', '#C8A0A8', '#A8C4B0', '#9BB4C8'][i], .4, 0); g().restore(); }
  cut(160, -1040, 640, 1000, 10, HOUSES[0], 210, .7); cut(300, -720, 220, 680, 12, C.teal, 211, .6); cut(560, -900, 180, 180, 8, C.lamp, 212, .4);
  // the speaker turns: one kind of mark to the fishmonger, another to his daughter at the door
  const home = t > wt('h3', 15) - .2, side = home ? 1 : -1, sw = SPR.body(t, home ? wt('h3', 15) - .2 : VO.h3);
  extra(-400, -40, .78, 6, C.plum, t, .5, C.white);
  P.child(470, 30, .82, SKIN[2], C.sun, 220, t, -.5);
  person('colleague', { x: 0, y: 30, s: .88, turn: side * .45, gaze: [side * .8, -.2], talk: t > VO.h3 + .8 ? (Math.sin(t * 17) * .5 + .5) * .45 : 0, expr: states(t, [[0, 'pleased']]), armL: side < 0 ? 'present' : 'rest', armR: side > 0 ? 'open' : 'rest', squash: (1 - clamp(sw)) * .04, noShadow: true }, t);
  const bs = SPR.card(t, wt('h3', 6) - .3);
  if (bs > 0) bubble(side * 200, -790, Math.min(1, bs) * 1.0 * clamp(.6 + sw * .4), home ? 'wave' : 'dot', 230, side < 0 ? 1 : -1);
  // two equal golden bars appear on "perfect, equal" and are crossed out; each setting keeps its own two unequal bars
  const eq = SPR.card(t, wt('h3', 23) - .2), eqx = SPR.card(t, wt('h3', 25));
  if (eq > 0) { g().save(); g().translate(0, -1010); const o = Math.min(1, eq); g().scale(o, o); cut(-190, -70, 380, 150, 14, C.cream, 242, .7); cut(-160, -40, 320, 30, 8, C.sun, 240, .5); cut(-160, 10, 320, 30, 8, C.sun, 241, .5); cross(0, 0, Math.min(1, eqx) * 2.4); g().restore(); }
  const ub = SPR.card(t, wt('h3', 14) - .3);
  if (ub > 0) { bars(-300, -620, .9, .35, Math.min(1, ub) * .85, 250, 0); bars(310, -620, .3, .9, Math.min(1, ub) * .85, 253, 1); }
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 160, 8000, 2400, C.quayD, .35); for (let i = 0; i < 3; i++) { cut(-760 + i * 560, 90, 260, 120, 10, C.woodD, 260 + i, 1); cut(-750 + i * 560, 80, 240, 24, 6, C.sand, 263 + i, .5); }
  return cam;
}

// ───────── 3. the ferry deck: a friend's bubble switches kind of mark at a joint, and for a reason (a heart)
const ferryCam = glide('ferry', [-30, -150, 1.08], [30, -164, 1.03]);
function ferryScene(t) {
  const cam = ferryCam(t);
  P.ground(cam, C.sky, .4); layer(g(), cam, W, FY, .5);
  blob(500, -2000, 260, 70, C.white, 300, .2, 0); blob(-500, -1800, 220, 60, C.white, 301, .2, 0);
  sea(-900, t, C.sea, C.seaL, 6); const isl = new Path2D(); isl.moveTo(-1200, -900); isl.quadraticCurveTo(-700, -1200, -200, -900); isl.closePath(); P.cutPath(isl, C.hillD, .3, .2); lighthouse(-600, -980, .4, t, 0, 302);
  layer(g(), cam, W, FY, 1);
  // the deck rail and the deck
  const roll = Math.sin(t * 1.2) * 10;
  cut(-1600, -440 + roll, 3200, 20, 6, C.white, 310, .5); for (let i = 0; i < 16; i++) cut(-1500 + i * 200, -440 + roll, 14, 380, 4, C.white, 0, .3, 0, 0); cut(-1600, -260 + roll, 3200, 14, 4, C.white, 0, .3, 0, 0);
  band(-4000, -60 + roll, 8000, 2400, '#C9B08A', .4); for (let i = 0; i < 12; i++) cut(-1400 + i * 240, -60 + roll, 6, 300, 0, '#A88E6A', 0, 0, 0, 0);
  // the switching bubble: the first half in waves, a joint (a pin), the second half in dots
  const bs = SPR.card(t, wt('h4', 3) - .4), split = eio(seg(t, wt('h4', 5) - .2, wt('h4', 5) + .4));
  if (bs > 0) { g().save(); g().translate(-60, -780); const o = Math.min(1, bs); g().scale(o * 1.05, o * 1.05);
    const tp = new Path2D(); tp.moveTo(-160, 40); tp.lineTo(-230, 120); tp.lineTo(-110, 52); tp.closePath(); P.cutPath(tp, C.white, .5, 0);
    blob(0, 0, 260, 84, C.white, 320, .6, .2);
    marks('wave', -210, -16, 190, 2, INK.wave, 36); if (split > 0) { g().save(); g().globalAlpha = split; marks('dot', 30, -16, 180, 2, INK.dot, 36); g().restore(); }
    const pin = SPR.card(t, wt('h4', 8) - .2); if (pin > 0) { blob(4, 0, 22 * Math.min(1.2, pin), 22 * Math.min(1.2, pin), C.sun, 321, .4, 0); g().strokeStyle = C.sun; g().lineWidth = 6; g().setLineDash([8, 8]); g().beginPath(); g().moveTo(4, -70); g().lineTo(4, 70); g().stroke(); g().setLineDash([]); }
    heart(230, -100, SPR.card(t, wt('h4', 10) - .2) * 1.6); g().restore(); }
  // "not a weak grip": the student's hand grips the rail firmly; a check
  check(360, -640, SPR.card(t, wt('h4', 16)) * 1.8);
  person('student', { x: -360, y: 30 + roll, s: .88, turn: .35, gaze: [.7, -.4], talk: t > wt('h4', 2) && t < wt('h4', 12) ? (Math.sin(t * 17) * .5 + .5) * .45 : 0, expr: states(t, [[0, 'pleased'], [wt('h4', 12), 'neutral'], [wt('h4', 16), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('h4', 3), 'open'], [wt('h4', 12), 'hold']]), noShadow: true }, t);
  person('mentor', { x: 360, y: 30 + roll, s: .86, turn: -.35, gaze: [-.7, -.4], expr: states(t, [[0, 'curious'], [wt('h4', 8), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('h4', 8), 'raise'], [wt('h4', 12), 'rest']]), armR: 'rest', noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 170 + roll, 8000, 2400, '#8E7A5E', .35); cut(-700, 100 + roll, 300, 110, 12, C.red, 330, 1); cut(-690, 95 + roll, 280, 20, 6, C.white, 0, .3, 0, 0); cut(420, 110 + roll, 320, 90, 12, C.teal, 331, 1);
  return cam;
}

// ───────── 4. the lamp room: a headline's big arrow shrinks to a small, flickering one beside a solid check
const lampCam = glide('lamp', [40, -160, 1.1], [-20, -150, 1.03]);
const LWIN = { x: 0, y: -760 };
function lampScene(t) {
  const cam = lampCam(t);
  P.ground(cam, '#E6DCC8', .5); layer(g(), cam, W, FY, .5);
  layer(g(), cam, W, FY, 1);
  band(-4000, -3200, 8000, 3200, '#E6DCC8', .4);
  // windows all round onto the sea, the great lamp in the middle
  for (const x of [-700, 300]) { cut(x, -1100, 400, 640, 12, C.ink, 400 + x, .6); cut(x + 16, -1084, 368, 608, 6, C.sky, 401 + x, .2); g().save(); const cl = new Path2D(); cl.rect(x + 16, -1084, 368, 608); g().clip(cl); g().translate(0, 0); band(x, -700, 400, 400, C.sea, .3); g().restore(); }
  const glow = .5 + .2 * Math.sin(t * 2); g().save(); g().globalAlpha = glow; g().fillStyle = C.lamp; g().beginPath(); g().arc(0, -820, 200, 0, 6.3); g().fill(); g().restore();
  cut(-110, -960, 220, 260, 40, '#F6E7B0', 410, .5); for (let i = 0; i < 5; i++) cut(-100 + i * 44, -950, 8, 240, 2, 'rgba(180,140,60,.6)', 0, 0, 0, 0); cut(-140, -700, 280, 40, 8, C.ink, 411, .6); cut(-20, -660, 40, 300, 6, C.ink, 412, .5);
  band(-4000, -60, 8000, 2400, C.woodD, .4);
  // the desk with the headline (a brain and a big arrow), then the shrinking arrow on "small or unreliable"
  cut(-540, -340, 620, 36, 10, C.wood, 420, 1); cut(-520, -304, 580, 304, 6, '#8A5A36', 421, .5);
  const hp = SPR.card(t, wt('h5', 7) - .35), shrink = eio(seg(t, wt('h5', 22) - .2, wt('h5', 25) + .2));
  if (hp > 0) { g().save(); g().translate(-250, -600); const o = Math.min(1, hp); g().scale(o, o); cut(-180, -150, 360, 280, 8, C.white, 430, .7); cut(-150, -125, 300, 22, 4, C.ink, 0, 0, 0, 0); brain(-70, 10, 1.1, 431);
    const flick = shrink > .5 ? .6 + .4 * Math.sin(Math.floor(t * 12) * 2.1) : 1; g().globalAlpha = flick; arrowUp(80, 110, lerp(220, 70, shrink), lerp(1, .6, shrink), C.red); g().restore(); }
  // the balance of "contested": it wobbles
  const cb = SPR.card(t, wt('h5', 14) - .3), wob = Math.sin(t * 4) * .14 * (1 - seg(t, wt('h5', 18), wt('h5', 20)));
  if (cb > 0) { g().save(); g().translate(-250, -880); const o = Math.min(1, cb); g().scale(o, o); cut(-6, 0, 12, 90, 3, C.ink, 0, .3, 0, 0); g().rotate(wob); cut(-120, -8, 240, 14, 4, C.ink, 0, .3, 0, 0); blob(-110, 20, 40, 10, C.sun, 440, .3, 0); blob(110, 20, 40, 10, C.sun, 441, .3, 0); g().restore(); }
  // "does not harm thinking": a solid check on a card at the right
  const ok = SPR.card(t, wt('h5', 4) - .2);
  if (ok > 0) { g().save(); g().translate(330, -560); const o = Math.min(1, ok); g().scale(o, o); cut(-110, -90, 220, 180, 16, C.cream, 450, .7); brain(0, -10, .8, 451); check(50, 40, 1.2); g().restore(); }
  person('mentor', { x: 380, y: 30, s: .86, turn: -.3, gaze: t < wt('h5', 7) ? [-.3, -.6] : [-.8, -.4], expr: states(t, [[0, 'pleased'], [wt('h5', 14), 'neutral'], [wt('h5', 23), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('h5', 4), 'present'], [wt('h5', 7), 'rest'], [wt('h5', 22) - .2, 'point'], [VEND(LAST) + .3, 'wave']]), armR: 'rest', noShadow: true }, t);
  person('student', { x: -40, y: 30, s: .86, turn: -.25, gaze: t < wt('h5', 7) ? [.6, -.5] : [-.7, -.6], expr: states(t, [[0, 'pleased'], [wt('h5', 14), 'curious'], [wt('h5', 23), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('h5', 14), 'think'], [wt('h5', 20), 'rest']]), noShadow: true }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 150, 8000, 2400, '#5A3A26', .35); P.books(-560, 230, .85, 460, [C.teal, C.red, C.sun]); P.mug(-300, 230, .8, C.blue, 461); P.plant(560, 230, .8, 462, C.coral, C.hill, C.hillD);
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 280', C.white, C.seaD, -.02, 84], ['Bilingualism:', C.ink, C.sun, .02, 66], ['Cognition and Culture', C.white, C.redD, -.01, 66]];
function openTitle(t) {
  const out = eo(seg(t, VO.h1 - .5, VO.h1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  TITLE.forEach(([txt, ink, bg, rot, sz], i) => { const y = [410, 535, 650][i];
    const s = SPR.card(t, .12 + i * .14); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540, y + dy); M.rotate(rot); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { harbour: harbourScene, news: newsScene, market: marketScene, ferry: ferryScene, lamp: lampScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'wave') P.wave(M, A, B, u, 3);
    else if (tr.kind === 'blinds') P.blinds(M, A, B, u, 9, false);
    else if (tr.kind === 'peel') P.peel(M, A, B, u, -1);
    else if (tr.kind === 'zoom') { const [x, y] = scr(lampCam(tr.t0 + tr.d), LWIN.x, LWIN.y); P.zoomThrough(M, A, B, u, x, y, 8); }
  }
  P.use(M); M.setTransform(1, 0, 0, 1, 0, 0);
  P.vignette(M, .2); P.grain(M, .2);
  if (!POSTER && t < VO.h1) openTitle(t);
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
  const y0 = 220 - (POSTER ? 0 : (1 - eo(a)) * 90), k = POSTER ? 1 : SPR.text(t - TSTART(), 0);
  M.globalAlpha = POSTER ? 1 : Math.min(1, a * 3);
  M.fillStyle = C.cream; M.fillRect(0, y0 - 40, W, 820); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 780, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.seaD; M.fillText('COURSES · SLS 280', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Bilingualism:', y0 + 135, C.white, C.seaD, -.03, 66], ['Cognition and Culture', y0 + 250, C.ink, C.sun, .02, 66]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 80;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: compares recent', 'media reports and popular myths about', 'bilingualism with what research-based', 'evidence shows.', '', 'To see when SLS 280 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 400 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 280 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .14, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: VO.h1 - .5, type: 'title' });
for (let i = 0; i < 7; i++) EV.push({ t: wt('h1', 10) - .4 + i * .09 / .16 * .1, type: 'dot', i, n: 7, pan: -.5 + i * .16 });
EV.push({ t: wt('h1', 12), type: 'dive', d: .8 }, { t: wt('h1', 14) - .1, type: 'bubble', pan: -.1 }, { t: wt('h1', 15) - .1, type: 'bubble', pan: .3 });
EV.push({ t: TR[0].t0, type: 'splash', pan: 0 });
EV.push({ t: wt('h2', 3) - .35, type: 'flap', pan: 0 }, { t: wt('h2', 3) - .25, type: 'flap', pan: .3 }, { t: wt('h2', 7) - .35, type: 'hum', d: 2.2 });
EV.push({ t: wt('h2', 12) - .4, type: 'ring', pan: -.4 }, { t: wt('h2', 12) - .1, type: 'land', pan: -.4 }, { t: wt('h2', 14), type: 'ding', pan: -.4 });
EV.push({ t: TR[1].t0, type: 'wipe', d: .8, pan: 0 });
EV.push({ t: wt('h3', 6) - .3, type: 'bubble', pan: -.3 }, { t: wt('h3', 14) - .3, type: 'pop', pan: 0 }, { t: wt('h3', 15) - .2, type: 'servo', d: .4, pitch: 1.0, pan: .3 }, { t: wt('h3', 23) - .2, type: 'pop', pan: 0 }, { t: wt('h3', 25), type: 'stamp', pan: 0 });
EV.push({ t: TR[2].t0, type: 'paper', pan: .3 });
EV.push({ t: wt('h4', 3) - .4, type: 'bubble', pan: -.1 }, { t: wt('h4', 5) - .2, type: 'flip', pan: 0 }, { t: wt('h4', 8) - .2, type: 'lock', pan: 0 }, { t: wt('h4', 10) - .2, type: 'pop', pan: .3 }, { t: wt('h4', 16), type: 'ding', pan: .3 });
EV.push({ t: TR[3].t0, type: 'zoom', pan: 0 });
EV.push({ t: wt('h5', 4) - .2, type: 'ding', pan: .3 }, { t: wt('h5', 7) - .35, type: 'paper', pan: -.3 }, { t: wt('h5', 14) - .3, type: 'wobble', d: 1.4, pan: -.3 }, { t: wt('h5', 22) - .2, type: 'grow', d: .7, pan: -.3 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
