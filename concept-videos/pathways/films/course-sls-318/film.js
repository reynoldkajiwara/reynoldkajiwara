// SLS 318, Digital Literacies, Media and Language Learning (vertical course film, 1080 x 1920, 30 fps), cut-paper look
// (kit/paper.js).
// World: an undersea research station beside a coral reef, through one shift. In the commons, under round portholes where fish
// pass, a console lights with signs for video, image and link (technologies and media), the student's tablet sends them out (digital
// literacies), two bubbles of different marks pass between her and the mentor (language learning) and her reflection in the glass
// gathers rings of colour (identity development). In the design lab a course path is laid out node by node and blocks are moved on
// an app screen, three colours of marks ring the two speakers, a stylus writes and arcs carry talk. In the observation dome the
// reef's moving pictures, framed pictures and chains of bubbles become tiles of a collage the student makes, beside one printed
// page. At the submarine dock, friends' hands guide the controls, the student picks a route, sets aside a stop card placed across
// it, and a bundle of tied boxes floats away as she takes the helm.
// Care taken: no English word or digit appears on screen except the titles; media are drawn as signs (a play triangle, a framed
// picture, chain links), speech and writing as abstract marks. No real app, brand, platform or logo is shown or named. No named
// scholar, study or number. No real people.
// Scene changes, in this order: a turning cube, a push through the lab porthole, rising water.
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

const GAP = { s1: 1.4, s2: .45, s3: .45, s4: .45 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const LAST = 's4';
const DUR = +(VEND(LAST) + 2.3).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const TR = [
  { a: 'commons', b: 'lab', kind: 'cube', t0: VO.s2 - .5, d: .8 },
  { a: 'lab', b: 'dome', kind: 'zoom', t0: VO.s3 - .5, d: .8 },
  { a: 'dome', b: 'dock', kind: 'wave', t0: VO.s4 - .5, d: .9 },
];
const SCENE_AT = t => { let s = 'commons'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };
const span = id => { const i = TR.findIndex(r => r.b === id); return [i < 0 ? 0 : TR[i].t0, i + 1 < TR.length ? TR[i + 1].t0 + TR[i + 1].d : DUR]; };
const glide = (id, a, b, amt = .6) => t => { const [t0, t1] = span(id), u = seg(t, t0, t1), e = lerp(u, eio(u), .4); return handheld({ x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), r: 0 }, t, amt); };
const scr = (cam, x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + FY];
const CAPY = 400;

const C = { deep: '#1F4E6B', deepD: '#163A52', sea: '#2F7A93', seaL: '#5FA8BC', wall: '#DCE6E4', wallD: '#BCCDCB', floor: '#8C9EA6', floorD: '#6C7E87', metal: '#9AA8B2', metalD: '#6E7C88',
  coral: '#F08A6E', coralD: '#C9604C', pink: '#F2B5C4', sand: '#E8D6AE', kelp: '#4E9A6B', kelpD: '#357A52', yellow: '#F3C94E', orange: '#E8893A', paper: '#FFFBF1', cream: '#F7F1E6',
  ink: '#25283A', teal: '#2C8B83', tealL: '#BFE3DC', plum: '#7A4E86', blue: '#3D6FB0', blueL: '#AFC8E6', red: '#C8473A', white: '#FFFDF8', screen: '#20303E', glow: '#8FE3D6' };
const ACC = { R: '#C0392B', T: '#1E7A72', P: '#7A3E8E', B: '#2F55A0' };
const CAP = {
  s1: [[3, 2, 3, 2, 2, 2, 3], { 4: ACC.T, 6: ACC.T, 11: ACC.B, 12: ACC.R, 15: ACC.P }],
  s2: [[3, 2, 3, 2, 2, 3, 2, 3], { 2: ACC.R, 4: ACC.T, 7: ACC.T, 10: ACC.P, 16: ACC.B, 18: ACC.B, 19: ACC.B }],
  s3: [[2, 3, 3, 2, 3, 3, 2, 3, 3, 3, 2, 2], { 6: ACC.T, 15: ACC.P, 17: ACC.P, 20: ACC.B, 21: ACC.B, 23: ACC.B, 30: ACC.R }],
  s4: [[1, 2, 3, 3, 1, 4, 4, 2, 2, 5], { 1: ACC.R, 4: ACC.T, 9: ACC.B, 10: ACC.B, 13: ACC.R, 21: ACC.P }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);
const person = (id, p, t) => P.person(id, p, onTwos(t));

function check(x, y, s, col = ACC.T) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); g().strokeStyle = col; g().lineWidth = 10; g().lineCap = 'round'; g().lineJoin = 'round'; g().beginPath(); g().moveTo(-22, 0); g().lineTo(-6, 16); g().lineTo(24, -18); g().stroke(); g().restore(); }
function fish(x, y, s, col, dir, t, k) { g().save(); g().translate(x, y); g().scale(s * dir, s); const w = Math.sin(t * 8 + k) * .25; blob(0, 0, 40, 22, col, k, .3, .1); const p = new Path2D(); p.moveTo(-34, 0); p.lineTo(-66, -20 + w * 20); p.lineTo(-66, 20 + w * 20); p.closePath(); P.cutPath(p, col, .2, 0); blob(20, -6, 5, 5, C.ink, 0, 0, 0); g().restore(); }
function kelp(x, y, h, t, k, col = C.kelp) { g().save(); g().strokeStyle = col; g().lineWidth = 16; g().lineCap = 'round'; g().beginPath(); g().moveTo(x, y); for (let i = 1; i <= 8; i++) g().lineTo(x + Math.sin(t * 1.4 + i * .7 + k) * i * 5, y - i * h / 8); g().stroke(); g().restore(); }
function coral(x, y, s, col, k) { g().save(); g().translate(x, y); g().scale(s, s); for (let i = -2; i <= 2; i++) { cut(i * 24 - 9, -80 - 40 * h1(i + k), 18, 80 + 40 * h1(i + k), 9, col, k + i + 3, .4); blob(i * 24, -84 - 40 * h1(i + k), 14, 14, col, k + i + 9, .3, 0); } g().restore(); }
// the sea seen through a round window: deep water, rays of light, fish, kelp
function seaView(x, y, r, t, k) { g().save(); g().beginPath(); g().arc(x, y, r, 0, 6.3); g().clip(); g().fillStyle = C.sea; g().fillRect(x - r, y - r, 2 * r, 2 * r); g().fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 3; i++) { g().beginPath(); g().moveTo(x - r + i * r * .7, y - r); g().lineTo(x - r + i * r * .7 + 60, y - r); g().lineTo(x - r + i * r * .7 - 40, y + r); g().lineTo(x - r + i * r * .7 - 90, y + r); g().fill(); }
  kelp(x - r * .5, y + r, r * 1.1, t, k, C.kelpD); kelp(x + r * .6, y + r, r * .9, t, k + 2);
  for (let i = 0; i < 3; i++) { const dir = i % 2 ? -1 : 1, fx = x + dir * (((t * (40 + 15 * i) + i * 140 + k * 30) % (2 * r + 200)) - r - 100); fish(fx, y - r * .4 + i * r * .35, .55, [C.yellow, C.coral, C.pink][i], dir, t, k + i); }
  g().restore(); cut(x - r - 18, y - r - 18, 2 * r + 36, 2 * r + 36, r + 18, 'rgba(0,0,0,0)', 0, 0, 0, 0); g().save(); g().strokeStyle = C.metalD; g().lineWidth = 22; g().beginPath(); g().arc(x, y, r + 10, 0, 6.3); g().stroke(); g().fillStyle = C.metal; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g().beginPath(); g().arc(x + Math.cos(a) * (r + 10), y + Math.sin(a) * (r + 10), 6, 0, 6.3); g().fill(); } g().restore(); }
// media signs: 0 video (play triangle), 1 image (framed hill and sun), 2 link (chain), 3 print (lines)
function sign(kind, x, y, s, k, bg = C.white) { if (s <= 0) return; g().save(); g().translate(x, y); g().scale(s, s); cut(-50, -40, 100, 80, 12, bg, k, .5);
  if (kind === 0) { const p = new Path2D(); p.moveTo(-14, -20); p.lineTo(20, 0); p.lineTo(-14, 20); p.closePath(); P.cutPath(p, ACC.R, .2, 0); }
  else if (kind === 1) { g().fillStyle = C.blueL; g().fillRect(-36, -28, 72, 56); blob(14, -10, 9, 9, C.yellow, 0, 0, 0); const p = new Path2D(); p.moveTo(-36, 28); p.lineTo(-8, -4); p.lineTo(16, 28); p.closePath(); P.cutPath(p, C.kelp, 0, 0); }
  else if (kind === 2) { g().strokeStyle = ACC.B; g().lineWidth = 7; for (const d of [-1, 1]) { g().beginPath(); g().roundRect(d * 12 - 16, -10, 32, 20, 10); g().stroke(); } }
  else { g().fillStyle = 'rgba(37,40,58,.55)'; for (let i = 0; i < 4; i++) g().fillRect(-34, -24 + i * 15, i === 3 ? 40 : 68, 6); }
  g().restore(); }
function marksBubble(x, y, s, col, ink, kind, k, a = 1) { if (s <= 0 || a <= 0) return; g().save(); g().globalAlpha = a; g().translate(x, y); g().scale(s, s); const p = new Path2D(); p.roundRect(-80, -46, 160, 92, 36); p.moveTo(-20, 44); p.lineTo(-40, 74); p.lineTo(4, 44); P.cutPath(p, col, .5, .2);
  g().fillStyle = ink; g().strokeStyle = ink; g().lineWidth = 7; g().lineCap = 'round';
  if (kind === 0) for (let i = 0; i < 4; i++) blob(-48 + i * 32, 0, 10, 10, ink, k + i, 0, 0);
  else if (kind === 1) { g().beginPath(); for (let i = 0; i <= 6; i++) g().lineTo(-54 + i * 18, (i % 2 ? -14 : 14)); g().stroke(); }
  else { for (let i = 0; i < 3; i++) { g().beginPath(); g().arc(-36 + i * 36, 4, 12, Math.PI, 0); g().stroke(); } }
  g().restore(); }
function station(cam, wallCol, k) { band(-4000, -3200, 8000, 3060, wallCol, .35); g().fillStyle = 'rgba(110,124,136,.35)'; for (let i = -12; i < 12; i++) g().fillRect(i * 240, -3000, 10, 2860); for (let j = 0; j < 5; j++) g().fillRect(-4000, -1500 + j * 300, 8000, 6); }
function deck() { band(-4000, -140, 8000, 2400, C.floor, .4); g().fillStyle = 'rgba(40,50,60,.18)'; for (let i = -20; i < 20; i++) g().fillRect(i * 120, -140, 4, 2400); }

// ───────── 0. the commons: portholes on the reef; a console lights with media signs; the tablet sends them out; bubbles of two
// kinds of marks; her reflection gathers rings of colour
const commonsCam = glide('commons', [-40, -190, .98], [40, -170, 1.04]);
function commonsScene(t) {
  const cam = commonsCam(t);
  P.ground(cam, C.wall, .4); layer(g(), cam, W, FY, 1);
  station(cam, C.wall, 1);
  seaView(-280, -1000, 150, t, 1); seaView(280, -1000, 150, t, 5);
  // technologies and media: the console between them lights with three signs
  cut(-150, -560, 300, 420, 20, C.metalD, 30, .8); cut(-130, -540, 260, 180, 12, C.screen, 31, .3);
  const tm = [SPR.card(t, wt('s1', 3) - .2), SPR.card(t, wt('s1', 4) - .1), SPR.card(t, wt('s1', 6) - .2)];
  tm.forEach((s, i) => sign(i, -80 + i * 80, -450, Math.min(1, s) * .62, 40 + i, C.glow));
  // digital literacies: from the student's tablet the signs fly out in an arc
  const dl = seg(t, wt('s1', 10) - .2, wt('s1', 11) + .8);
  if (dl > 0) for (let i = 0; i < 3; i++) { const u = eio(clamp(dl * 1.4 - i * .2)); if (u <= 0) continue; sign(i, lerp(-260, -380 + i * 130, u), lerp(-420, -700 - (i === 1 ? 60 : 0), u), .75 * u, 50 + i); }
  // language learning: bubbles of two kinds of marks pass between them
  const ll = SPR.card(t, wt('s1', 12) - .2), ll2 = SPR.card(t, wt('s1', 13) - .1);
  marksBubble(-150, -760, Math.min(1, ll) * .8, C.white, ACC.B, 0, 60); marksBubble(250, -700, Math.min(1, ll2) * .8, C.tealL, ACC.T, 1, 64);
  // identity development: rings of colour gather round her reflection in the left porthole
  const id = seg(t, wt('s1', 15) - .3, wt('s1', 16) + .8);
  if (id > 0) { g().save(); g().beginPath(); g().arc(-280, -1000, 150, 0, 6.3); g().clip(); g().globalAlpha = .45; blob(-280, -960, 44, 44, C.white, 0, 0, 0); cut(-330, -920, 100, 110, 40, C.white, 0, 0, 0, 0); g().restore();
    g().save(); g().lineWidth = 10; [ACC.P, C.yellow, ACC.T].forEach((c, i) => { const u = clamp(id * 3 - i); if (u <= 0) return; g().strokeStyle = c; g().globalAlpha = .9; g().beginPath(); g().arc(-280, -960, 60 + i * 16, -Math.PI / 2, -Math.PI / 2 + u * 6.3); g().stroke(); }); g().restore(); }
  deck();
  person('student', { x: -280, y: 30, s: .86, turn: .3, gaze: t < wt('s1', 12) ? [.4, -.5] : t < wt('s1', 15) ? [.8, -.4] : [-.2, -.95], expr: states(t, [[0, 'curious'], [wt('s1', 10), 'pleased'], [wt('s1', 15), 'curious'], [wt('s1', 16) + .3, 'pleased']]),
    talk: t > wt('s1', 12) - .2 && t < wt('s1', 13) ? .6 : 0, armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s1', 10) - .4, 'hold'], [wt('s1', 14), 'rest']]), prop: t > wt('s1', 10) - .4 && t < wt('s1', 14) ? { type: 'tablet', hand: 'R' } : undefined }, t);
  person('mentor', { x: 300, y: 30, s: .86, turn: -.3, gaze: t < wt('s1', 3) ? [-.5, -.4] : [-.6, -.5], talk: t > wt('s1', 13) - .1 && t < wt('s1', 14) + .3 ? .6 : 0, expr: states(t, [[0, 'neutral'], [wt('s1', 3), 'curious'], [wt('s1', 12), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s1', 3) - .3, 'point'], [wt('s1', 7), 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.floorD, .35); P.plant(-470, 150, .85, 90, C.coral, C.kelp, C.kelpD); P.mug(420, 140, .8, C.teal, 91);
  return cam;
}

// ───────── 1. the design lab: a course path laid node by node, blocks moved on an app screen; rings of marks round the speakers;
// a stylus writes and arcs carry talk
const labCam = glide('lab', [-40, -195, 1.0], [40, -175, 1.05]);
function labScene(t) {
  const cam = labCam(t);
  P.ground(cam, C.wallD, .4); layer(g(), cam, W, FY, 1);
  station(cam, '#D3DFE3', 2);
  seaView(0, -1180, 90, t, 9);
  // curricular design: a course path of nodes on the left board
  cut(-470, -1000, 420, 440, 16, C.white, 100, .7);
  const cd = seg(t, wt('s2', 4) - .3, wt('s2', 4) + 1.0);
  const NODES = [[-410, -900], [-320, -800], [-220, -860], [-150, -740], [-250, -660], [-380, -650]];
  g().save(); g().strokeStyle = 'rgba(37,40,58,.4)'; g().lineWidth = 6; g().beginPath(); NODES.forEach(([x, y], i) => { if (clamp(cd * 6 - i) > 0) i ? g().lineTo(x, y) : g().moveTo(x, y); }); g().stroke(); g().restore();
  NODES.forEach(([x, y], i) => { const u = clamp(cd * 6 - i); if (u > 0) blob(x, y, 22 * eo(u), 22 * eo(u), [ACC.T, C.yellow, ACC.B, C.coral, ACC.P, ACC.T][i], 110 + i, .4); });
  // app design: on a screen, the student moves a block into a new place
  cut(70, -1010, 380, 460, 30, C.ink, 120, .7); cut(92, -980, 336, 400, 16, C.screen, 121, .2);
  const ad = eio(seg(t, wt('s2', 6) - .2, wt('s2', 7) + .4));
  const BL = [[0, 0, C.glow], [1, 0, C.yellow], [0, 1, C.coral], [1, 1, C.blueL]];
  BL.forEach(([c, r, col], i) => { let x = 130 + c * 150, y = -940 + r * 120; if (i === 1) { x = lerp(x, 130, ad); y = lerp(y, -940 + 240, ad); } cut(x, y, 130, 100, 14, col, 130 + i, .4); });
  // multilingual identities: rings of three colours of marks round both speakers
  const mi = seg(t, wt('s2', 10) - .3, wt('s2', 11) + .6);
  for (const [px, k0] of [[-300, 0], [300, 1]]) for (let i = 0; i < 3; i++) { const u = eio(clamp(mi * 3 - i)); if (u <= 0) continue; const a = -Math.PI / 2 + (i - 1) * .9 + t * .25 + k0; marksBubble(px + Math.cos(a) * 150, -560 + Math.sin(a) * 60, .58 * u, [C.white, C.tealL, '#F6E3B0'][i], [ACC.B, ACC.T, ACC.P][i], i, 140 + i + k0 * 3); }
  // writing: the stylus writes marks on the student's tablet; oral communication: arcs between the two
  const wr = seg(t, wt('s2', 16) - .2, wt('s2', 16) + .9);
  if (wr > 0) { g().save(); g().strokeStyle = ACC.B; g().lineWidth = 6; g().lineCap = 'round'; g().beginPath(); for (let i = 0; i <= 20 * wr; i++) g().lineTo(170 + i * 6, -330 + Math.sin(i * 1.3) * 10); g().stroke(); g().restore(); }
  const oc = seg(t, wt('s2', 18) - .3, wt('s2', 19) + 1.2);
  if (oc > 0 && oc < 1) { g().save(); g().lineCap = 'round'; for (let i = 0; i < 3; i++) { const v = oc * 1.5 - i * .2; if (v <= 0 || v > 1) continue; g().globalAlpha = 1 - v; g().strokeStyle = ACC.T; g().lineWidth = 9; g().beginPath(); g().arc(-180, -420, 30 + v * 220, -.5, .5); g().stroke(); g().strokeStyle = ACC.R; g().beginPath(); g().arc(180, -420, 30 + v * 220, Math.PI - .5, Math.PI + .5); g().stroke(); } g().restore(); }
  check(0, -560, Math.min(1, SPR.card(t, wt('s2', 19) + .4)) * 1.2);
  deck();
  person('colleague', { x: -300, y: 30, s: .86, turn: .3, gaze: t < wt('s2', 6) ? [-.5, -.8] : [.7, -.5], talk: oc > 0 && oc < .7 ? .6 : 0, expr: states(t, [[0, 'curious'], [wt('s2', 4), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s2', 4) - .3, 'point'], [wt('s2', 6), 'rest']]), armR: 'rest' }, t);
  person('student', { x: 300, y: 30, s: .86, turn: -.3, gaze: t < wt('s2', 8) ? [-.3, -.9] : t < wt('s2', 16) ? [-.7, -.5] : [-.4, -.3], talk: oc > 0 && oc < .7 ? .6 : 0, expr: states(t, [[0, 'curious'], [wt('s2', 7), 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('s2', 6) - .3, 'raise'], [wt('s2', 8), 'rest'], [wt('s2', 16) - .4, 'hold'], [wt('s2', 18), 'rest']]), armR: 'rest', prop: t > wt('s2', 16) - .4 && t < wt('s2', 18) ? { type: 'tablet', hand: 'L' } : undefined }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.floorD, .35); P.books(-460, 160, .8, 190, [C.teal, C.coral, C.yellow]); P.plant(470, 150, .8, 191, C.blue, C.kelp, C.kelpD);
  return cam;
}

// ───────── 2. the observation dome on the reef: video, image and links become tiles of a collage the student makes, beside one
// printed page
const domeCam = glide('dome', [-30, -200, 1.0], [30, -180, 1.05]);
function domeScene(t) {
  const cam = domeCam(t);
  P.ground(cam, C.deep, .35); layer(g(), cam, W, FY, .5); band(-4000, -3400, 8000, 3400, C.deep, .3);
  g().fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 5; i++) { g().beginPath(); g().moveTo(-1200 + i * 500, -3000); g().lineTo(-1000 + i * 500, -3000); g().lineTo(-1300 + i * 500, 0); g().lineTo(-1500 + i * 500, 0); g().fill(); }
  layer(g(), cam, W, FY, .75); band(-4000, -420, 8000, 600, C.sand, .3); for (let i = 0; i < 9; i++) coral(-1200 + i * 300, -400, .9 + .3 * h1(i), [C.coral, C.pink, C.orange][i % 3], 200 + i * 7);
  for (let i = 0; i < 6; i++) { const dir = i % 2 ? -1 : 1, fx = dir * (((t * (50 + 12 * i) + i * 330) % 2400) - 1200); fish(fx, -1200 + i * 90, .8, [C.yellow, C.coral, C.pink, C.orange, C.blueL, C.yellow][i], dir, t, 250 + i); }
  for (let i = 0; i < 12; i++) { const bx = -700 + i * 130 + Math.sin(t + i) * 10, by = -200 - ((t * 120 + i * 170) % 1500); blob(bx, by, 7, 7, 'rgba(255,255,255,.5)', 0, 0, 0); }
  layer(g(), cam, W, FY, 1);
  // the dome's frame
  g().save(); g().strokeStyle = C.metalD; g().lineWidth = 28; g().beginPath(); g().arc(0, -140, 860, Math.PI, 2 * Math.PI); g().stroke(); g().lineWidth = 12; for (let i = 1; i < 6; i++) { const a = Math.PI + i * Math.PI / 6; g().beginPath(); g().moveTo(Math.cos(a) * 860, -140 + Math.sin(a) * 860); g().lineTo(Math.cos(a) * 300, -140 + Math.sin(a) * 300); g().stroke(); } g().restore();
  // the collage board, with one printed page already on it
  cut(-260, -980, 520, 420, 18, C.cream, 300, .8);
  sign(3, -150, -880, 1.15, 301, C.paper);
  // making and reading meaning: the student adds tiles as the modes are named, and arrows join them
  const TILES = [[0, wt('s3', 20) - .2, 20, -880], [1, wt('s3', 21) - .1, 150, -880], [2, wt('s3', 23) - .2, 20, -700]];
  const mk = SPR.card(t, wt('s3', 9) - .2), modes = seg(t, wt('s3', 15) - .3, wt('s3', 17) + .3);
  // modes and media: the reef's signs drift in toward the board
  if (modes > 0) for (let i = 0; i < 3; i++) { const fly = TILES[i]; const arrived = t >= fly[1]; if (arrived) continue; const u = eio(clamp(modes * 2 - i * .3)); sign(i, lerp([-600, 600, -560][i], [-460, 460, -420][i], u), lerp(-1150, -1080 + i * 180, u) + Math.sin(t * 2 + i) * 12, .8 * u, 310 + i, C.glow); }
  TILES.forEach(([kind, t0, x, y], i) => { const s = SPR.card(t, t0); if (s <= 0) return; sign(kind, x + (1 - Math.min(1, s)) * (i === 1 ? 300 : -300), y, Math.min(1, s) * 1.15, 320 + i, [C.glow, C.white, C.blueL][i]); });
  const rd = SPR.card(t, wt('s3', 11) - .1);
  if (rd > 0) { g().save(); g().globalAlpha = clamp(rd); g().strokeStyle = 'rgba(37,40,58,.45)'; g().lineWidth = 5; g().setLineDash([10, 8]); g().beginPath(); g().moveTo(-90, -880); g().lineTo(-40, -880); g().moveTo(80, -880); g().lineTo(90, -880); g().moveTo(-150, -820); g().lineTo(-30, -730); g().stroke(); g().restore(); }
  // not only reading and writing standard print: the printed page stays, ringed, as one tile among many
  const np = eio(seg(t, wt('s3', 24) - .2, wt('s3', 30) + .4));
  if (np > 0) { g().save(); g().strokeStyle = ACC.P; g().lineWidth = 6; g().beginPath(); g().roundRect(-215, -935, 130, 110, 18); g().globalAlpha = np; g().stroke(); g().restore();
    sign(1, 150, -700, Math.min(1, SPR.card(t, wt('s3', 26) - .1)) * 1.15, 330, C.pink); }
  deck();
  person('student', { x: -320, y: 30, s: .86, turn: .3, gaze: t < wt('s3', 15) ? [.5, -.8] : t < wt('s3', 18) ? [-.6, -.9] : [.6, -.9], expr: states(t, [[0, 'curious'], [wt('s3', 9), 'pleased'], [wt('s3', 15), 'curious'], [wt('s3', 20), 'pleased']]),
    armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s3', 9) - .3, 'raise'], [wt('s3', 12), 'rest'], [wt('s3', 20) - .3, 'point'], [wt('s3', 24), 'rest']]) }, t);
  person('mentor', { x: 330, y: 30, s: .86, turn: -.3, gaze: [-.6, -.8], expr: states(t, [[0, 'neutral'], [wt('s3', 11), 'curious'], [wt('s3', 20), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s3', 15) - .3, 'open'], [wt('s3', 18), 'rest'], [wt('s3', 26) - .3, 'present'], [wt('s3', 30) + .4, 'rest']]), armR: 'rest' }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.floorD, .35); coral(-470, 200, .9, C.coral, 380); coral(480, 200, .8, C.pink, 381); kelp(560, 210, 200, t, 382);
  return cam;
}

// ───────── 3. the submarine dock: friends' hands at the controls (socially shaped); a route is picked; a stop card set aside; a
// bundle of tied boxes floats away as she takes the helm
const dockCam = glide('dock', [-30, -195, 1.0], [30, -180, 1.05]);
function dockScene(t) {
  const cam = dockCam(t);
  P.ground(cam, C.wallD, .4); layer(g(), cam, W, FY, 1);
  station(cam, '#CFDCE0', 3);
  // the moon pool with a small sub bobbing
  seaView(-330, -1140, 110, t, 13);
  // the route map: three routes from a start dot; she picks the middle one; the sub icon moves along it
  cut(-60, -1080, 520, 420, 18, C.screen, 400, .7);
  const RT = [[[20, -720], [140, -980], [400, -1000]], [[20, -720], [220, -860], [400, -860]], [[20, -720], [200, -720], [400, -720]]];
  const ch = SPR.card(t, wt('s4', 9) - .2), act = eio(seg(t, wt('s4', 10) - .2, wt('s4', 17) + .4)), sc = SPR.card(t, wt('s4', 11) - .4), pb = eio(seg(t, wt('s4', 12) - .1, wt('s4', 13) + .4));
  RT.forEach((r, i) => { const on = i === 1 && ch > 0; g().save(); g().strokeStyle = on ? C.glow : 'rgba(143,227,214,.35)'; g().lineWidth = on ? 12 : 7; g().lineCap = 'round'; g().setLineDash(on ? [] : [12, 12]); g().beginPath(); r.forEach(([x, y], j) => j ? g().lineTo(x, y) : g().moveTo(x, y)); g().stroke(); g().restore(); blob(r[2][0], r[2][1], 16, 16, on ? C.yellow : C.metal, 410 + i, .2, 0); });
  blob(20, -720, 16, 16, C.white, 414, .2, 0);
  { const r = RT[1], u = act * 2, seg1 = Math.min(1, u), seg2 = clamp(u - 1); const x = seg2 > 0 ? lerp(r[1][0], r[2][0], seg2) : lerp(r[0][0], r[1][0], seg1), y = seg2 > 0 ? lerp(r[1][1], r[2][1], seg2) : lerp(r[0][1], r[1][1], seg1); blob(x, y, 26, 16, C.yellow, 415, .3); blob(x + 6, y - 14, 8, 8, C.orange, 416, 0, 0); }
  // push back: a stop card is placed across her route, and she pushes it aside
  if (sc > 0 && pb < 1) { const o = Math.min(1, sc); g().save(); g().globalAlpha = 1 - pb; g().translate(160 + pb * 380, -800 - pb * 60); g().rotate(pb * .6); g().scale(o, o); cut(-50, -50, 100, 100, 14, C.red, 420, .5); g().fillStyle = C.white; g().fillRect(-30, -9, 60, 18); g().restore(); }
  // socially shaped: dotted lines from the mentor and colleague to her
  const so = clamp(SPR.card(t, wt('s4', 4) - .2));
  // actors rather than bundles of traits: a bundle of tied boxes near her floats up and away
  const bun = eio(seg(t, wt('s4', 22) - .1, wt('s4', 26) + .6)), bunIn = SPR.card(t, wt('s4', 18) - .4);
  if (bunIn > 0 && bun < 1) { const o = Math.min(1, bunIn); g().save(); g().globalAlpha = 1 - bun; g().translate(-160 - bun * 120, -720 - bun * 420); g().scale(o, o); [[-30, 0, C.metal], [26, -10, C.wallD], [0, -50, C.metalD], [-40, -60, '#B9C7CF']].forEach(([x, y, c], i) => cut(x - 26, y - 26, 52, 52, 6, c, 430 + i, .4)); g().strokeStyle = '#74482A'; g().lineWidth = 5; g().strokeRect(-70, -90, 124, 120); g().restore(); }
  // the helm console
  cut(-90, -520, 180, 380, 20, C.metalD, 440, .8); blob(0, -560, 56, 56, C.metal, 441, .5); g().save(); g().strokeStyle = C.ink; g().lineWidth = 8; g().translate(0, -560); g().rotate(act * 2 + Math.sin(t) * .1); for (let i = 0; i < 3; i++) { g().rotate(Math.PI / 3); g().beginPath(); g().moveTo(-56, 0); g().lineTo(56, 0); g().stroke(); } g().restore();
  if (so > 0) { g().save(); g().globalAlpha = so * (1 - .6 * clamp(seg(t, wt('s4', 18), wt('s4', 21)))); g().strokeStyle = 'rgba(30,122,114,.6)'; g().lineWidth = 6; g().setLineDash([10, 10]); g().beginPath(); g().moveTo(-370, -340); g().quadraticCurveTo(-240, -460, -120, -360); g().moveTo(380, -340); g().quadraticCurveTo(240, -460, 120, -360); g().stroke(); g().restore(); }
  check(0, -760, Math.min(1, SPR.card(t, wt('s4', 21) - .1)) * 1.4, ACC.P);
  deck();
  person('mentor', { x: -380, y: 30, s: .84, turn: .3, gaze: [.7, -.5], expr: states(t, [[0, 'neutral'], [wt('s4', 4), 'pleased']]), armL: 'rest', armR: states(t, [[0, 'rest'], [wt('s4', 4) - .3, 'open'], [wt('s4', 8), 'rest']]) }, t);
  person('colleague', { x: 390, y: 30, s: .84, turn: -.3, gaze: [-.7, -.5], expr: states(t, [[0, 'neutral'], [wt('s4', 5), 'pleased'], [wt('s4', 26), 'pleased']]), armL: states(t, [[0, 'rest'], [wt('s4', 5) - .3, 'open'], [wt('s4', 8), 'rest'], [wt('s4', 26), 'raise']]), armR: 'rest' }, t);
  person('student', { x: 0, y: 40, s: .82, turn: t < wt('s4', 18) ? .15 : 0, gaze: t < wt('s4', 9) ? [-.3, -.6] : t < wt('s4', 18) ? [.4, -.9] : [0, -.2], expr: states(t, [[0, 'curious'], [wt('s4', 9), 'pleased'], [wt('s4', 11), 'unsure'], [wt('s4', 13) + .2, 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('s4', 9) - .3, 'point'], [wt('s4', 10), 'rest']]), armR: states(t, [[0, 'rest'], [wt('s4', 12) - .3, 'point'], [wt('s4', 14), 'rest'], [wt('s4', 20), 'raise'], [wt('s4', 24), 'rest']]) }, t);
  layer(g(), cam, W, FY, 1.3);
  band(-4000, 200, 8000, 2400, C.floorD, .35); P.plant(-470, 150, .85, 490, C.teal, C.kelp, C.kelpD); P.mug(430, 140, .8, C.coral, 491);
  return cam;
}

// ───────── the silent opening title
const TITLE = [['SLS 318', C.white, C.deep, -.02, 92], ['Digital Literacies, Media', C.ink, C.glow, .02, 60], ['and Language Learning', C.white, C.coralD, -.015, 62]];
function openTitle(t) {
  const out = eo(seg(t, VO.s1 - .5, VO.s1 - .1)); if (t < .1 || out >= 1) return;
  M.save(); M.setTransform(1, 0, 0, 1, 0, 0); M.globalAlpha = 1 - out; P.use(M);
  TITLE.forEach(([txt, ink, bg, rot, sz], i) => { const y = [420, 560, 690][i];
    const s = SPR.card(t, .12 + i * .16); if (s <= 0) return; const dy = (1 - Math.min(1, s)) * 160;
    M.save(); M.translate(540 + Math.sin(t * 1.3 + i) * 5, y + dy + Math.sin(t * 2.2 + i * 2) * 5); M.rotate(rot + Math.sin(t * 1.7 + i) * .012); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    cut(-w / 2, -sz * .74, w, sz * 1.44, sz * .4, bg, 900 + i); M.textAlign = 'center'; M.textBaseline = 'middle'; M.fillStyle = ink; M.fillText(txt, 0, 4); M.restore();
  });
  M.restore();
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { commons: commonsScene, lab: labScene, dome: domeScene, dock: dockScene };
function drawScene(id, t, ctx) { P.use(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H); const c = SCN[id](t); ctx.setTransform(1, 0, 0, 1, 0, 0); return c; }
const capQA = {};
const TSTART = () => VEND(LAST) + .35;
function frame(t) {
  P.frameStart(t);
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d); P.QA.inTransition = !!tr;
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d; drawScene(tr.a, t, Ag); drawScene(tr.b, t, Bg); M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'cube') P.cube(M, A, B, u, 1);
    else if (tr.kind === 'zoom') { const c = labCam(tr.t0), [x, y] = scr(c, 0, -1180); P.zoomThrough(M, A, B, u, x, y, 9); }
    else if (tr.kind === 'wave') P.wave(M, A, B, u, 4);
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
  const y0 = 200 - (POSTER ? 0 : (1 - eo(a)) * 90), k = POSTER ? 1 : SPR.text(t - TSTART(), 0);
  M.globalAlpha = POSTER ? 1 : Math.min(1, a * 3);
  M.fillStyle = C.cream; M.fillRect(0, y0 - 40, W, 880); M.fillStyle = 'rgba(70,40,18,.15)'; M.fillRect(0, y0 + 840, W, 8);
  M.textAlign = 'center'; M.textBaseline = 'middle'; M.font = '600 36px Fraunces'; M.fillStyle = C.deep; M.fillText('COURSES · SLS 318', 540, y0 + 20);
  for (const [txt, y, col, bg, rot, sz] of [['Digital Literacies, Media', y0 + 130, C.white, C.deep, -.025, 58], ['and Language Learning', y0 + 245, C.white, C.coralD, .02, 58]]) {
    M.save(); M.translate(540, y + (POSTER ? 0 : Math.sin(t * 2.2 + y) * 4)); M.rotate(rot + (POSTER ? 0 : Math.sin(t * 1.7 + y) * .012)); M.scale(k, k); M.font = `800 ${sz}px Fraunces`; const w = M.measureText(txt).width + 70;
    M.shadowColor = 'rgba(70,40,18,.3)'; M.shadowBlur = 14; M.shadowOffsetY = 8; M.fillStyle = bg; M.beginPath(); M.roundRect(-w / 2, -sz * .74, w, sz * 1.44, sz * .4); M.fill(); M.shadowColor = 'transparent';
    M.fillStyle = col; M.fillText(txt, 0, 4); M.restore();
  }
  M.font = '600 34px Fraunces'; M.fillStyle = C.ink;
  ['From the course description: “Explores learning', 'technologies and media in relation to digital', 'literacies, language learning and identity', 'development.”', '', 'To see when SLS 318 is offered, check the', 'current catalog or ask the department.'].forEach((s, i) => M.fillText(s, 540, y0 + 390 + i * 50));
  M.restore();
}

// ───────── sound events (one frame after their picture events) and subtitles
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
// The end title's note, as the last caption (it is on the card, not in the voice), so the .srt, .vtt and the app's cues carry it too.
// It starts with the card, or when the last spoken caption ends if that is later, so two captions never overlap.
EV.push({ t: +Math.max(TSTART(), CHUNKS[CHUNKS.length - 1].t1).toFixed(3), type: 'cue', t1: DUR, text: 'To see when SLS 318 is offered,\ncheck the current catalog or ask the department.' });
for (let i = 0; i < 3; i++) EV.push({ t: .12 + i * .16, type: 'pop', pan: -.3 + i * .3 });
EV.push({ t: VO.s1 - .5, type: 'title' });
EV.push({ t: wt('s1', 3) - .2, type: 'blink', pan: -.1 }, { t: wt('s1', 4) - .1, type: 'blink', pan: 0 }, { t: wt('s1', 6) - .2, type: 'blink', pan: .1 }, { t: wt('s1', 10) - .2, type: 'whip', d: .5, pan: -.3 }, { t: wt('s1', 12) - .2, type: 'bubble', pan: -.2 }, { t: wt('s1', 13) - .1, type: 'bubble', pan: .3 }, { t: wt('s1', 15) - .3, type: 'grow', d: 1.0, pan: -.3 });
EV.push({ t: TR[0].t0, type: 'flip', pan: 0 });
EV.push({ t: wt('s2', 4) - .3, type: 'dot', i: 0, n: 3, pan: -.4 }, { t: wt('s2', 4) + .05, type: 'dot', i: 1, n: 3, pan: -.4 }, { t: wt('s2', 4) + .4, type: 'dot', i: 2, n: 3, pan: -.4 }, { t: wt('s2', 6) - .2, type: 'lock', pan: .3 }, { t: wt('s2', 10) - .3, type: 'bubble', pan: 0 }, { t: wt('s2', 16) - .2, type: 'pencil', d: .9, pan: .3 }, { t: wt('s2', 18) - .3, type: 'arc', d: .9, pan: 0 }, { t: wt('s2', 19) + .4, type: 'ding', pan: 0 });
EV.push({ t: TR[1].t0, type: 'zoom', d: .8, pan: 0 });
EV.push({ t: wt('s3', 9) - .2, type: 'pop', pan: -.3 }, { t: wt('s3', 15) - .3, type: 'stream', d: 1.2, pan: 0 }, { t: wt('s3', 20) - .2, type: 'land', pan: 0 }, { t: wt('s3', 21) - .1, type: 'land', pan: .2 }, { t: wt('s3', 23) - .2, type: 'land', pan: 0 }, { t: wt('s3', 26) - .1, type: 'pop', pan: .3 });
EV.push({ t: TR[2].t0, type: 'splash', pan: 0 });
EV.push({ t: wt('s4', 4) - .2, type: 'grow', d: .7, pan: 0 }, { t: wt('s4', 9) - .2, type: 'blink', pan: .2 }, { t: wt('s4', 10) - .2, type: 'servo', d: 1.0, pitch: 1.0, pan: .2 }, { t: wt('s4', 11) - .4, type: 'land', pan: .2 }, { t: wt('s4', 12) - .1, type: 'whip', d: .4, pan: .4 }, { t: wt('s4', 21) - .1, type: 'ding', pan: 0 }, { t: wt('s4', 22) - .1, type: 'lift', d: .8, pan: -.3 });
EV.push({ t: TSTART(), type: 'title' });
for (const e of EV) if (e.type !== 'vo' && e.type !== 'cue') e.t = +(e.t + 1 / 30).toFixed(3);
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO; window.QA = P.QA;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
