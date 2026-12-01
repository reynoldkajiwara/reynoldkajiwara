// Teaching English abroad (vertical pathway film, 1080 x 1920, 30 fps), in the glowing look of the Short, with characters.
// Every frame is drawn in Canvas 2D from t alone. Timing comes from the narration (vo/dur.json, vo/words.json).
// Six scenes joined by designed changes: desk globe → world globe (match cut on the circle), map pin → classroom (the pin fills
// the frame and becomes the wall), classroom → requirements (whip pan), eligibility page → the catch (zoom through the
// highlighted line), calendar ring → wall clock (match cut), back at the desk at dawn (loops to the opening).
import { clamp, lerp, seg, eio, eo, back, pop, settle, h1, rng, keys, states } from './kit/util.js';
import { drawPerson } from './kit/cast.js';
import { camAt, follow, handheld, layer, makeCanvas, iris, whip, fillWith } from './kit/camera.js';
import { buildChunks, drawCaptions } from './kit/captions.js';

const W = innerWidth, H = innerHeight, FY = 840;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const M = cv.getContext('2d'); let g = M;
await document.fonts.load('800 80px Jost'); await document.fonts.load('600 40px Jost');
const DURS = await (await fetch('vo/dur.json')).json(), WORDS = await (await fetch('vo/words.json')).json(), LINES = await (await fetch('vo/lines.json')).json();
const POSTER = new URLSearchParams(location.search).has('poster');

// ───────── timeline from the voice
const GAP = { t1: .35, t2: .5, t3: .6, t4: .3, t5: .65, t6: .35, t7: .65, t8: .6 };
const VO = {}; let cur = 0;
for (const L of LINES) { cur += GAP[L.id]; VO[L.id] = cur; cur += DURS[L.id]; }
const VEND = id => VO[id] + DURS[id];
const DUR = +(VEND('t8') + 3.0).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][Math.min(i, WORDS[id].length - 1)][1]);
const GOLD = '#FFC94D', CORAL = '#FF8A6B', SKY = '#6FD3FF', MINT = '#7FF0C0';
const CAP = {
  t1: [[4, 4, 4], { 3: GOLD, 4: GOLD, 9: SKY, 10: SKY, 11: SKY }],
  t2: [[2, 3, 3, 5], { 2: GOLD, 3: GOLD, 6: GOLD, 9: SKY, 10: SKY, 12: SKY }],
  t3: [[3, 3, 5], { 4: CORAL, 5: CORAL, 9: CORAL, 10: CORAL }],
  t4: [[3, 5, 3, 3], { 1: GOLD, 2: GOLD, 5: GOLD, 6: GOLD, 8: MINT, 9: MINT, 10: MINT, 12: SKY }],
  t5: [[3, 3, 4, 4], { 1: GOLD, 2: GOLD, 6: SKY, 7: SKY }],
  t6: [[3, 3, 5, 4], { 2: GOLD, 4: SKY, 5: SKY, 11: GOLD, 12: GOLD, 13: GOLD, 14: GOLD }],
  t7: [[2, 3, 3, 3, 4, 4], { 3: CORAL, 7: CORAL, 12: CORAL, 13: CORAL, 15: MINT, 16: MINT, 17: MINT }],
  t8: [[2, 3, 3, 4], { 0: GOLD, 3: GOLD, 4: GOLD, 9: SKY, 10: SKY, 11: SKY }],
};
const CHUNKS = buildChunks(LINES, WORDS, VO, CAP);

// scene changes (designed seams)
const TR = [
  { a: 'desk', b: 'globe', kind: 'iris', t0: VO.t2 + .55, d: .65 },
  { a: 'globe', b: 'class', kind: 'fill', t0: VO.t3 - .45, d: .8 },
  { a: 'class', b: 'entry', kind: 'whip', t0: VO.t5 - .4, d: .42 },
  { a: 'entry', b: 'catch', kind: 'zoom', t0: VO.t7 - .5, d: .8 },
  { a: 'catch', b: 'dawn', kind: 'iris', t0: VO.t8 - .45, d: .65 },
];
const SCENE_AT = t => { let s = 'desk'; for (const r of TR) if (t >= r.t0 + r.d) s = r.b; return s; };

// ───────── drawing helpers (world units unless noted)
const P2 = () => new Path2D();
function glow(x, y, r, col, a) {
  if (a <= 0) return; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col + a + ')'); gr.addColorStop(.4, col + a * .4 + ')'); gr.addColorStop(1, col + '0)');
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
}
function vgrad(y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; }
function rr(x, y, w, h, r, fill) { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
function chip(text, x, y, s, c1, c2, icon) {          // a glowing pill label, popping in with overshoot
  if (s <= .001) return;
  g.save(); g.translate(x, y); g.scale(s, s); g.font = '700 40px Jost'; const tw = g.measureText(text).width, w = tw + (icon ? 96 : 56), h = 72;
  rr(-w / 2 + 4, -h / 2 + 8, w, h, 36, 'rgba(2,6,30,.35)');
  const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, c1); gr.addColorStop(1, c2); rr(-w / 2, -h / 2, w, h, 36, gr);
  rr(-w / 2 + 10, -h / 2 + 6, w - 20, 22, 11, 'rgba(255,255,255,.22)');
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle';
  if (icon) { g.beginPath(); g.arc(-w / 2 + 40, 0, 18, 0, 6.3); g.fill(); g.fillStyle = c2; g.beginPath(); g.arc(-w / 2 + 40, 0, 8, 0, 6.3); g.fill(); g.fillStyle = '#fff'; }
  g.fillText(text, -w / 2 + (icon ? 70 : 28), 2); g.restore();
}
function stars(t, n, seed, x0, x1, y0, y1, k = 1) { const R = rng(seed); for (let i = 0; i < n; i++) { const x = lerp(x0, x1, R()), y = lerp(y0, y1, R()), s = (1 + R() * 2.4) * k, ph = R() * 6.3; g.fillStyle = `rgba(255,240,220,${.3 + .35 * Math.sin(t * 2 + ph)})`; g.beginPath(); g.arc(x, y, s, 0, 6.3); g.fill(); } }
function check(x, y, s, col = MINT) { if (s <= 0) return; g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-22, 0); g.lineTo(-6, 16); g.lineTo(26, -20); g.stroke(); g.restore(); }

// ───────── scene 1 and 6: the desk (night, then dawn)
function deskRoom(t, cam, dawn) {
  layer(g, cam, W, FY, 1);
  g.fillStyle = vgrad(-1500, 300, dawn ? ['#3B2D5E', '#5B3D6E', '#2B2148'] : ['#141A46', '#1B2257', '#0D1132']); g.fillRect(-2000, -2000, 4000, 2400);
  // the window and the campus at night (or at dawn) outside, with its own parallax
  const wx = -560, wy = -1020, ww = 500, wh = 560;
  g.save(); g.beginPath(); g.roundRect(wx, wy, ww, wh, 40); g.clip();
  layer(g, cam, W, FY, .72);
  g.fillStyle = vgrad(wy, wy + wh, dawn ? ['#5B6FD0', '#F08AA0', '#FFC98A'] : ['#0A0E33', '#24246A', '#4A2E7A']); g.fillRect(wx - 200, wy - 200, ww + 400, wh + 400);
  if (!dawn) { stars(t, 40, 5, wx - 100, wx + ww + 100, wy, wy + wh * .6); g.fillStyle = '#FFF4D8'; g.beginPath(); g.arc(wx + 360, wy + 120, 34, 0, 6.3); g.fill(); glow(wx + 360, wy + 120, 180, 'rgba(255,240,200,', .35); }
  else { glow(wx + 160, wy + wh - 40, 380, 'rgba(255,190,120,', .7); g.fillStyle = '#FFE2A8'; g.beginPath(); g.arc(wx + 160, wy + wh - 30, 60, 0, 6.3); g.fill(); }
  // campus silhouette: low buildings, a tower, palms
  g.fillStyle = dawn ? '#3A2B5A' : '#121640';
  for (const [x, w, h] of [[-40, 120, 150], [70, 90, 210], [170, 150, 120], [330, 110, 170], [430, 160, 110]]) { g.beginPath(); g.roundRect(wx + x, wy + wh - h, w, h + 40, [10, 10, 0, 0]); g.fill(); }
  g.beginPath(); g.roundRect(wx + 270, wy + wh - 290, 46, 290, [20, 20, 0, 0]); g.fill();
  for (const px of [30, 470]) { g.strokeStyle = g.fillStyle; g.lineWidth = 10; g.beginPath(); g.moveTo(wx + px, wy + wh); g.quadraticCurveTo(wx + px + 10, wy + wh - 120, wx + px - 6, wy + wh - 220); g.stroke();
    for (let k = 0; k < 5; k++) { const a = -2.6 + k * .55 + Math.sin(t * 1.2 + k + px) * .05; g.beginPath(); g.ellipse(wx + px - 6 + Math.cos(a) * 46, wy + wh - 220 + Math.sin(a) * 26, 50, 12, a, 0, 6.3); g.fill(); } }
  if (!dawn) for (let i = 0; i < 18; i++) { const x = wx - 30 + (i * 37) % 560, y = wy + wh - 30 - (i * 53) % 120; g.fillStyle = `rgba(255,205,120,${.4 + .4 * Math.sin(t * 1.5 + i * 2.1)})`; g.fillRect(x, y, 10, 12); }
  layer(g, cam, W, FY, 1);
  g.restore();
  g.strokeStyle = dawn ? '#6B5390' : '#2E3680'; g.lineWidth = 22; g.beginPath(); g.roundRect(wx, wy, ww, wh, 40); g.stroke();
  g.lineWidth = 12; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
  // shelf with books
  rr(40, -640, 470, 22, 10, dawn ? '#7A5A86' : '#3A3F8E');
  [['#FF8A6B', 46, 120], ['#FFC94D', 40, 140], ['#6FD3FF', 52, 110], ['#B48CFF', 38, 130], ['#7FF0C0', 44, 100]].forEach(([c, w, h], i) => { const x = 70 + i * 58 + (i > 2 ? 30 : 0); g.save(); g.translate(x, -640); if (i === 4) g.rotate(.3); rr(0, -h, w, h, 8, c); rr(6, -h + 14, w - 12, 8, 4, 'rgba(255,255,255,.35)'); g.restore(); });
  // wall clock (the shape the last scene change matches)
  clockAt(t, 300, -860, 70, dawn);
  // floor
  g.fillStyle = vgrad(0, 400, dawn ? ['#4A3560', '#2A1E3E'] : ['#1E2050', '#0B0D26']); g.fillRect(-2000, 0, 4000, 800);
  // chair back
  rr(-250, -330, 90, 250, 30, dawn ? '#5B4C9A' : '#2F3484'); rr(-262, -120, 190, 26, 13, dawn ? '#6B5BAA' : '#3A3F96');
}
function clockAt(t, x, y, r, dawn, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(2,6,30,.35)'; g.beginPath(); g.arc(4, 10, r, 0, 6.3); g.fill();
  g.fillStyle = vgrad(-r, r, ['#FFE6A8', '#F2A041']); g.beginPath(); g.arc(0, 0, r, 0, 6.3); g.fill();
  g.fillStyle = '#FFF8EA'; g.beginPath(); g.arc(0, 0, r * .8, 0, 6.3); g.fill();
  g.strokeStyle = '#3A2E5A'; g.lineCap = 'round'; g.lineWidth = r * .09;
  const a = t * .5, b = t * .05 + (dawn ? 1.2 : 0); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * r * .6, -Math.cos(a) * r * .6); g.stroke();
  g.lineWidth = r * .12; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(b) * r * .4, -Math.cos(b) * r * .4); g.stroke();
  g.restore();
}
function desk(t, cam, dawn, globeSpin) {
  // desk, laptop with its glow, desk globe
  rr(-60, -205, 560, 30, 14, vgrad(-205, -175, ['#A97A55', '#6E4A30'])); rr(-30, -178, 28, 178, 10, '#5A3B26'); rr(450, -178, 28, 178, 10, '#5A3B26');
  // books and mug
  rr(-30, -250, 120, 22, 8, '#6FD3FF'); rr(-20, -272, 100, 22, 8, '#FF8A6B'); rr(400, -270, 44, 64, 12, '#F4F1EA'); g.strokeStyle = '#F4F1EA'; g.lineWidth = 9; g.beginPath(); g.arc(446, -240, 14, -1.3, 1.3); g.stroke();
  if (!dawn) for (let k = 0; k < 3; k++) { const u = ((t * .4 + k / 3) % 1); g.strokeStyle = `rgba(255,255,255,${.25 * (1 - u)})`; g.lineWidth = 5; g.beginPath(); g.moveTo(422 + Math.sin(u * 6 + k) * 8, -280 - u * 90); g.quadraticCurveTo(410, -300 - u * 90, 424, -320 - u * 90); g.stroke(); }
  // laptop seen from behind the lid
  g.fillStyle = '#C9CEDC'; g.beginPath(); g.moveTo(110, -206); g.lineTo(300, -206); g.lineTo(290, -214); g.lineTo(120, -214); g.fill();
  g.fillStyle = vgrad(-400, -210, ['#8E97B8', '#5A6288']); g.beginPath(); g.moveTo(140, -214); g.lineTo(186, -400); g.lineTo(206, -396); g.lineTo(168, -214); g.fill();
  if (!dawn) glow(110, -330, 340, 'rgba(120,210,255,', .32);
  // the desk globe on its stand
  const gx = 330, gy = -300, R = 56;
  g.strokeStyle = '#E8B04A'; g.lineWidth = 8; g.beginPath(); g.arc(gx, gy, R + 12, Math.PI * .65, Math.PI * 2.35); g.stroke(); rr(gx - 6, gy + R + 4, 12, 40, 6, '#E8B04A'); rr(gx - 40, -214, 80, 14, 7, '#C98A2A');
  drawGlobe(t, gx, gy, R, globeSpin, 1);
}
let globeRot = 0;
function drawGlobe(t, x, y, R, rot, detail) {      // the ocean, drifting land shapes, the night side, the atmosphere
  g.save(); g.translate(x, y);
  glow(0, 0, R * 1.5, 'rgba(110,220,255,', .22 * detail);
  g.fillStyle = vgrad(-R, R, ['#4ED9F2', '#1F7FCC', '#173E8E']); g.beginPath(); g.arc(0, 0, R, 0, 6.3); g.fill();
  g.save(); g.beginPath(); g.arc(0, 0, R, 0, 6.3); g.clip();
  const R2 = rng(41);
  for (let i = 0; i < 9; i++) {
    const lat = (R2() - .5) * 1.7, lon0 = R2() * 6.283, sz = .25 + R2() * .3;
    const lon = ((lon0 + rot) % 6.283 + 6.283) % 6.283 - Math.PI; if (Math.abs(lon) > 1.7) continue;
    const px = Math.sin(lon) * Math.cos(lat) * R, py = Math.sin(lat) * R, sq = Math.cos(lon) * .9 + .1;
    g.fillStyle = vgrad(py - R * sz, py + R * sz, ['#9AF0B8', '#3FAF7A']);
    g.save(); g.translate(px, py); g.scale(Math.max(.15, sq), 1); g.beginPath();
    for (let k = 0; k <= 10; k++) { const a = k / 10 * 6.283, rr2 = R * sz * (.75 + .3 * Math.sin(a * 3 + i)); k ? g.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2 * .8) : g.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2 * .8); }
    g.closePath(); g.fill(); g.restore();
  }
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = Math.max(1.5, R * .012);
  for (const k of [-.6, -.3, 0, .3, .6]) { g.beginPath(); g.ellipse(0, k * R, R * Math.sqrt(1 - k * k), R * .08 * (1 - Math.abs(k)), 0, 0, 6.3); g.stroke(); }
  const sh = g.createRadialGradient(-R * .45, -R * .5, R * .2, 0, 0, R * 1.05); sh.addColorStop(0, 'rgba(255,255,255,.18)'); sh.addColorStop(.6, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(4,8,40,.55)');
  g.fillStyle = sh; g.fillRect(-R, -R, 2 * R, 2 * R);
  g.restore();
  g.strokeStyle = 'rgba(170,240,255,.55)'; g.lineWidth = Math.max(2, R * .025); g.beginPath(); g.arc(0, 0, R, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
  g.restore();
}
// student at the desk: typing, turning to us on the hook, reaching for the globe
const S1 = {
  turn: [[0, .55], [wt('t1', 4) - .1, .55], [wt('t1', 4) + .3, .05], [VO.t2 - .1, .05], [VO.t2 + .35, .7]],
  expr: [[0, 'unsure'], [wt('t1', 4), 'curious'], [wt('t2', 3), 'pleased']],
  armR: [[0, 'type'], [wt('t1', 4) + .1, 'think'], [VO.t2, 'present']],
  armL: [[0, 'type'], [wt('t1', 4) + .2, 'hold']],
};
function deskScene(t, dawn) {
  let cam;
  if (!dawn) {
    cam = camAt(t, DESK_KEYS);
  } else cam = dawnCam(t);
  cam = handheld(cam, t, dawn ? .6 : 1);
  const spin = (t * .35) + (dawn ? 0 : 2.4 * eio(seg(t, VO.t2 + .2, VO.t2 + 1.6)));
  deskRoom(t, cam, dawn);
  layer(g, cam, W, FY, 1);
  if (!dawn) {
    const st = k => states(t, S1[k]);
    const turnK = keys(t, S1.turn), sqz = .25 * Math.exp(-Math.pow((t - (wt('t1', 4) + .05)) / .1, 2)) - .15 * Math.exp(-Math.pow((t - (wt('t1', 4) + .3)) / .1, 2));
    drawPerson(g, 'student', { x: -110, y: -4, s: 1.02, sit: 1, turn: turnK, gaze: t < wt('t1', 4) ? [.8, .25] : t < VO.t2 ? [0, 0] : [.9, -.4],
      expr: st('expr'), armR: st('armR'), armL: st('armL'), squash: sqz, noShadow: true }, t);
  } else dawnActors(t);
  desk(t, cam, dawn, spin);
  if (!dawn) for (let i = 0; i < 14; i++) { const u = (t * .05 + h1(i)) % 1; g.fillStyle = `rgba(190,235,255,${.35 * Math.sin(u * Math.PI)})`; g.beginPath(); g.arc(20 + h1(i + 9) * 260, -480 + u * 300, 3 + 2 * h1(i + 4), 0, 6.3); g.fill(); }
  // near layer: out-of-focus leaves
  layer(g, cam, W, FY, 1.45);
  g.save(); g.filter = 'blur(10px)'; g.fillStyle = dawn ? 'rgba(60,40,70,.85)' : 'rgba(8,16,40,.9)';
  for (let k = 0; k < 6; k++) { const a = -1.9 + k * .3 + Math.sin(t * .8 + k) * .04; g.beginPath(); g.ellipse(-620 + Math.cos(a) * 140, 120 + Math.sin(a) * 160, 150, 40, a, 0, 6.3); g.fill(); }
  g.restore();
  return cam;
}

// ───────── scene 2: the world globe
const GLOBE = { x: 0, y: 0, R: 330 };
const DESK_KEYS = [[0, 0, -230, 1.1], [VO.t1 + 2.6, -60, -250, 1.38], [VO.t2 + .05, 0, -240, 1.3], [TR[0].t0 + TR[0].d, 330, -300, 3.6]];
function deskGlobeScreen(t) { const c = handheld(camAt(t, DESK_KEYS), t, 1); return { x: (330 - c.x) * c.z + W / 2, y: (-300 - c.y) * c.z + FY, r: 56 * c.z }; }
function globeCam(t) {
  const m = tt => { const s = deskGlobeScreen(tt), z = s.r / GLOBE.R; return { x: GLOBE.x - (s.x - W / 2) / z, y: GLOBE.y - (s.y - FY) / z, z, r: 0 }; };
  const e = TR[0].t0 + TR[0].d;
  if (t < e) return m(t);
  const a = m(e), u = eio(seg(t, e, e + 1.7)), tgt = { x: 0, y: 140, z: .85, r: 0 };
  let c = { x: lerp(a.x, tgt.x, u), y: lerp(a.y, tgt.y, u), z: Math.exp(lerp(Math.log(a.z), Math.log(tgt.z), u)), r: 0 };
  // push in to the pin
  const p0 = TR[1].t0 - .9, p1 = TR[1].t0 + .3, v = eio(seg(t, p0, p1));
  c = { x: lerp(c.x, PIN.x, v), y: lerp(c.y, PIN.y - 40, v), z: Math.exp(lerp(Math.log(c.z), Math.log(2.6), v)), r: 0 };
  return handheld(c, t, .8);
}
const PIN = { x: 40, y: 60 };
const PROGS = [['JET · Japan', -150, -150, () => wt('t2', 9), ['#FF9A7A', '#E2533F']], ['EPIK · South Korea', 120, -30, () => wt('t2', 10), ['#7FD6FF', '#2F86D6']], ['Fulbright', -110, 110, () => wt('t2', 12), ['#FFD36E', '#E8962A']],
  ['TAPIF · France', 170, 200, () => wt('t2', 12) + .45, ['#C9A6FF', '#7E58D6']], ['NALCAP · Spain', -170, 250, () => wt('t2', 12) + .6, ['#8FF0C4', '#2FAF7E']], ['TFETP · Taiwan', 160, -200, () => wt('t2', 12) + .75, ['#FFB0C8', '#D95A86']]];
function globeScene(t) {
  const cam = globeCam(t);
  layer(g, cam, W, FY, 0);   // the far sky does not move with the camera
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = vgrad(0, H, ['#0B0F3A', '#1C1858', '#2A1650']); g.fillRect(0, 0, W, H);
  layer(g, cam, W, FY, .35); stars(t, 120, 9, -1800, 1800, -2400, 1600, 1.4);
  layer(g, cam, W, FY, .6); glow(-300, -500, 700, 'rgba(120,90,255,', .25); glow(380, 300, 600, 'rgba(60,200,255,', .18);
  layer(g, cam, W, FY, 1);
  drawGlobe(t, GLOBE.x, GLOBE.y, GLOBE.R, -t * .28, 1);
  // a dotted flight path around the globe, with a paper plane
  g.save(); g.setLineDash([6, 16]); g.lineDashOffset = -t * 60; g.strokeStyle = 'rgba(255,230,170,.55)'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, -10, 430, 150, -.25, 0, 6.3); g.stroke(); g.restore();
  const pa = t * .9, ppx = Math.cos(pa) * 430, ppy = Math.sin(pa) * 150; const rx = ppx * Math.cos(-.25) - ppy * Math.sin(-.25), ry = ppx * Math.sin(-.25) + ppy * Math.cos(-.25) - 10;
  if (Math.sin(pa) < .2 || true) { g.save(); g.translate(rx, ry); g.rotate(pa + Math.PI / 2 - .25); g.fillStyle = '#FFF6E2'; g.beginPath(); g.moveTo(0, -26); g.lineTo(16, 20); g.lineTo(0, 10); g.lineTo(-16, 20); g.closePath(); g.fill(); g.restore(); }
  // the student walking on top of the world
  const walkIn = eo(seg(t, TR[0].t0 + .4, TR[0].t0 + 1.4));
  drawPerson(g, 'student', { x: 0, y: -GLOBE.R + 6, s: .7 * walkIn, turn: .85, walk: { ph: t * 6.5, amt: 1 }, expr: t > wt('t2', 6) ? 'pleased' : 'curious', gaze: [.6, -.2], noShadow: true, armR: t > wt('t2', 9) ? 'wave' : 'rest' }, t);
  // program pins: a dot on the globe and a label that pops in as it is named
  for (const [txt, x, y, tf, [c1, c2]] of PROGS) {
    const s = pop(t, tf() - .05, .45) * (1 - eio(seg(t, TR[1].t0 - 1.1, TR[1].t0 - .5))); if (s <= 0) continue;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y + 50, 9 * s, 0, 6.3); g.fill(); glow(x, y + 50, 50, 'rgba(255,255,255,', .5 * s);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y + 50); g.lineTo(x, y + 30); g.stroke();
    chip(txt, x, y, s * .78, c1, c2, false);
  }
  // the pin that takes us into a classroom
  const ps = settle(t, TR[1].t0 - 1.0, .6);
  if (ps > 0) drawPin(PIN.x, PIN.y - (1 - Math.min(1, ps)) * 200, ps);
  return cam;
}
function drawPin(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(2,6,30,.35)'; g.beginPath(); g.ellipse(0, 6, 26, 9, 0, 0, 6.3); g.fill();
  g.fillStyle = vgrad(-130, 0, ['#FFB08F', '#F0705A']); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-30, -40, -60, -70, -60, -100); g.arc(0, -100, 60, Math.PI, 0); g.bezierCurveTo(60, -70, 30, -40, 0, 0); g.fill();
  g.fillStyle = '#FFF4EC'; g.beginPath(); g.arc(0, -102, 24, 0, 6.3); g.fill();
  g.restore(); glow(x, y - 100 * s, 160 * s, 'rgba(255,140,110,', .35);
}

// ───────── scene 3: the classroom overseas
const CLS_WALL = '#F59A78';
function classCam(t) {
  const t0 = TR[1].t0 + TR[1].d;
  return handheld(camAt(t, [[TR[1].t0, 0, -260, 1.6], [t0 + .3, 0, -220, 1.25], [VO.t3 + 1.8, -40, -200, 1.12], [VO.t4 - .1, 60, -200, 1.15], [wt('t4', 3), 190, -250, 1.45], [wt('t4', 5), -60, -220, 1.25], [wt('t4', 8), -10, -240, 1.2], [VO.t5, 40, -250, 1.35]]), t, .9);
}
function classScene(t) {
  const cam = classCam(t);
  layer(g, cam, W, FY, 1);
  g.fillStyle = vgrad(-1600, 0, ['#FFD0A8', '#F8AE88', CLS_WALL]); g.fillRect(-2200, -2000, 4400, 2000);
  // window light from the left
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) { const x0 = -900 + i * 170 + Math.sin(t * .5 + i) * 10; const sg = g.createLinearGradient(x0, -1300, x0 + 900, 0); sg.addColorStop(0, `rgba(255,240,200,${.16 + .04 * Math.sin(t + i)})`); sg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = sg; g.beginPath(); g.moveTo(x0, -1300); g.lineTo(x0 + 110, -1300); g.lineTo(x0 + 1000, 0); g.lineTo(x0 + 760, 0); g.closePath(); g.fill(); }
  g.restore();
  // bunting
  for (let i = 0; i < 14; i++) { const x = -720 + i * 110, y = -850 + Math.sin(i * .9) * 24 + Math.sin(t * 1.4 + i) * 4; g.fillStyle = ['#FFC94D', '#6FD3FF', '#7FF0C0', '#B48CFF', '#FF8A6B'][i % 5]; g.beginPath(); g.moveTo(x - 40, y); g.lineTo(x + 40, y); g.lineTo(x, y + 64); g.fill(); }
  // chalkboard with what the class is doing
  rr(-470, -800, 940, 360, 34, '#7A4E36'); rr(-450, -782, 900, 324, 26, vgrad(-782, -458, ['#2C6E63', '#1C4D46']));
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 7; g.lineCap = 'round';
  const bs = eo(seg(t, wt('t4', 4), wt('t4', 4) + .8));                      // "help plan lessons": a lesson plan writes itself
  for (let i = 0; i < 4; i++) { const L = 340 * eo(seg(bs, i * .2, i * .2 + .5)); if (L > 0) { g.beginPath(); g.moveTo(-380, -720 + i * 62); g.lineTo(-380 + L * (i % 2 ? .8 : 1), -720 + i * 62); g.stroke(); } }
  g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '700 64px Jost'; g.textAlign = 'center'; g.fillText('Hello!', 200 + Math.sin(t) * 2, -640);
  // floor
  g.fillStyle = vgrad(0, 500, ['#C98A5E', '#A2683F']); g.fillRect(-2200, 0, 4400, 900);
  g.fillStyle = 'rgba(0,0,0,.08)'; for (let i = -10; i < 10; i++) g.fillRect(i * 160, 0, 6, 900);
  // the teacher and the new assistant
  const meet = wt('t3', 3);
  const st = K => states(t, K);
  const teach = drawPerson(g, 'mentor', { x: -200, y: 0, s: 1, turn: t < meet ? .25 : t < wt('t4', 4) ? .5 : .45, gaze: t < meet ? [.2, .1] : [.9, 0],
    expr: st([[0, 'neutral'], [meet, 'pleased'], [wt('t4', 4), 'curious'], [wt('t4', 8), 'pleased']]),
    armL: st([[0, 'rest'], [meet + .1, 'wave'], [meet + 1.2, 'rest']]), armR: st([[0, 'hold'], [wt('t4', 4) - .1, 'hold']]),
    prop: t < wt('t4', 4) - .1 ? { type: 'book', hand: 'R', color: '#5B7BE8' } : { type: 'tablet', hand: 'R' }, talk: t > meet && t < meet + .9 ? .7 : 0 }, t);
  const speak = t > VO.t4 && t < wt('t4', 4);
  drawPerson(g, 'student', { x: 210, y: 0, s: .96, turn: keys(t, [[0, -.15], [meet, -.55], [VO.t4, -.05], [wt('t4', 4), -.6]]), gaze: speak ? [.1, .1] : [-.9, .1],
    expr: st([[0, 'curious'], [meet + .2, 'pleased']]), talk: speak ? 1 : 0, squash: speak ? .05 * Math.sin(t * 9) : 0,
    armR: st([[0, 'rest'], [VO.t4, 'open'], [wt('t4', 4), 'rest']]), armL: st([[0, 'rest'], [meet + .1, 'wave'], [meet + 1, 'rest'], [wt('t4', 4) + .1, 'point'], [wt('t4', 7), 'rest']]) }, t);
  // cultural exchange: two arcs of light circling between the two of them
  const ex = eo(seg(t, wt('t4', 8) - .1, wt('t4', 8) + .5)) * (1 - seg(t, VO.t5 - .5, VO.t5));
  if (ex > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const k of [0, 1]) { const a0 = t * 2.2 + k * Math.PI; g.strokeStyle = `rgba(255,214,120,${.85 * ex})`; g.lineWidth = 12; g.beginPath(); g.ellipse(0, -560, 240, 90, 0, a0, a0 + 2.2 * ex); g.stroke(); }
    g.restore(); glow(0, -560, 300, 'rgba(255,200,120,', .25 * ex); }
  // speaking activity: speech bubbles over the class
  const bub = [[-340, -230, wt('t4', 1)], [-20, -260, wt('t4', 2)], [330, -220, wt('t4', 2) + .2]];
  for (const [x, y, t0] of bub) { const s = pop(t, t0, .4) * (1 - seg(t, wt('t4', 4), wt('t4', 4) + .3)); if (s <= 0) continue; layer(g, cam, W, FY, 1.2);
    g.save(); g.translate(x, y + Math.sin(t * 2 + x) * 6); g.scale(s, s); rr(-70, -50, 140, 92, 40, '#FFFFFF'); g.beginPath(); g.moveTo(-14, 38); g.lineTo(-30, 70); g.lineTo(14, 40); g.fill();
    g.fillStyle = '#2F86D6'; for (const k of [-1, 0, 1]) { g.beginPath(); g.arc(k * 32, -4, 11, 0, 6.3); g.fill(); } g.restore(); }
  // the class in the near foreground (out of focus, parallax)
  layer(g, cam, W, FY, 1.22);
  const KID = ['#4A2E3E', '#3E2C52', '#5A3A2E', '#2E3550', '#55303A'];
  for (let i = 0; i < 6; i++) {
    const x = -560 + i * 225, y = 300 + (i % 2) * 40, b = Math.sin(t * 2.4 + i * 1.3) * 5;
    const up = speak ? eo(seg(t, VO.t4 + .2 + i * .12, VO.t4 + .5 + i * .12)) * (i % 2 ? 1 : 0) : 0;
    if (up > 0) { g.strokeStyle = KID[i]; g.lineWidth = 30; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 50, y - 20); g.lineTo(x + 70, y - 20 - 180 * up); g.stroke(); g.fillStyle = KID[i]; g.beginPath(); g.arc(x + 70, y - 30 - 180 * up, 22, 0, 6.3); g.fill(); }
    g.fillStyle = KID[i]; g.beginPath(); g.ellipse(x, y + 130 + b, 130, 90, 0, 0, 6.3); g.fill(); g.beginPath(); g.arc(x, y - 20 + b, 78, 0, 6.3); g.fill();
    g.fillStyle = 'rgba(255,200,150,.18)'; g.beginPath(); g.arc(x - 30, y - 50 + b, 40, 0, 6.3); g.fill();
  }
  return cam;
}

// ───────── scene 4: what it takes to get in
// The zoom to the certificate line stops at 1.3 so the lines below it stay above the captions; after it, the camera pulls back in one long move (no stop, so no frozen stretch) so the whole page, its "This year's rules" line and the CHECK stamp
// sit above the caption band (y 1035 to 1300 on screen) while "Check this year's rules." is up. The page floats a little
// higher (-820) so it clears the heads of the student and the officer below it.
function entryCam(t) {
  const t0 = TR[2].t0;
  let c = camAt(t, [[t0, -220, -220, 1.2], [VO.t5 + 1.4, -60, -220, 1.15], [wt('t5', 6), 40, -260, 1.05], [VO.t6 - .1, 0, -380, 1.0], [wt('t6', 2), 0, -700, 1.05], [wt('t6', 5), -40, -730, 1.3], [VO.t7 - .5, 10, -610, .92]]);
  const zt = TR[3].t0, v = eio(seg(t, zt - .1, zt + .5));
  c = { ...c, x: lerp(c.x, 0, v), y: lerp(c.y, -620, v), z: c.z * Math.exp(Math.log(3.2) * v) };
  return handheld(c, t, .9);
}
const WALK_END = VO.t5 + 1.3;
function entryScene(t) {
  const cam = entryCam(t);
  layer(g, cam, W, FY, 1);
  g.fillStyle = vgrad(-1700, 200, ['#071C2A', '#0D3A4A', '#0A2A38']); g.fillRect(-2400, -2400, 4800, 2800);
  layer(g, cam, W, FY, .5); glow(-200, -900, 900, 'rgba(60,220,200,', .2); glow(500, -400, 700, 'rgba(255,200,110,', .14); stars(t, 60, 12, -1400, 1400, -1800, -300, 1);
  layer(g, cam, W, FY, 1);
  g.fillStyle = vgrad(0, 400, ['#12495A', '#072432']); g.fillRect(-2400, 0, 4800, 800);
  // the checklist card, floating
  const cs = settle(t, VO.t5 - .1, .7);
  if (cs > 0) { g.save(); g.translate(0, -740 + Math.sin(t * 1.3) * 8); g.scale(cs * .85, cs * .85);
    rr(-310, -150, 620, 300, 40, 'rgba(2,10,20,.35)'); rr(-300, -160, 600, 300, 40, vgrad(-160, 140, ['rgba(160,240,255,.95)', 'rgba(90,180,230,.95)'])); rr(-280, -150, 560, 60, 30, 'rgba(255,255,255,.25)');
    // row 1: a diploma, checked on "bachelor's degree"
    g.save(); g.translate(-200, -70); g.rotate(-.2); rr(-60, -18, 120, 36, 18, '#FFF6DE'); rr(-10, -19, 20, 38, 4, '#E2533F'); g.restore();
    rr(-120, -84, 300, 26, 13, 'rgba(10,40,70,.35)'); check(220, -70, pop(t, wt('t5', 2), .4));
    // row 2: a passport, checked once the officer stamps it
    g.save(); g.translate(-200, 50); rr(-38, -48, 76, 96, 12, '#2F4FA8'); g.strokeStyle = '#FFC94D'; g.lineWidth = 5; g.beginPath(); g.arc(0, -6, 18, 0, 6.3); g.stroke(); g.restore();
    rr(-120, 38, 260, 26, 13, 'rgba(10,40,70,.35)'); check(220, 50, pop(t, wt('t5', 11), .4));
    g.restore(); glow(0, -740, 500, 'rgba(120,230,255,', .18 * cs); }
  // the officer at the counter
  const stamp = wt('t5', 10);
  drawPerson(g, 'colleague', { x: 400, y: -40, s: .92, turn: -.35, gaze: t < stamp ? [-.8, .2] : [-.4, .5], noShadow: true,
    expr: states(t, [[0, 'neutral'], [wt('t5', 7), 'curious'], [stamp + .3, 'pleased']]),
    armL: states(t, [[0, 'rest'], [wt('t5', 7), 'present'], [stamp, 'hold'], [stamp + .8, 'rest']]), armR: states(t, [[0, 'rest'], [stamp - .25, 'raise', .2], [stamp, 'hold', .12], [stamp + .6, 'rest']]),
    prop: t > wt('t5', 7) && t < stamp + .8 ? { type: 'card', hand: 'L', color: '#2F4FA8', text: '' } : null, squash: .18 * Math.exp(-Math.pow((t - stamp) / .08, 2)) }, t);
  rr(140, -250, 520, 250, 30, vgrad(-250, 0, ['#2A8C9C', '#14596A'])); rr(130, -270, 540, 36, 18, '#3FB6C4');
  if (t > stamp) { const s = 1 - .3 * eo(seg(t, stamp, stamp + .2)); glow(330, -270, 160 * s, 'rgba(127,240,192,', .5 * (1 - seg(t, stamp, stamp + 1))); }
  // the student walks in with a diploma
  const wx = lerp(-760, -230, eo(seg(t, TR[2].t0, WALK_END))), walking = t < WALK_END - .1;
  const arrive = settle(t, WALK_END - .15, .5);
  drawPerson(g, 'student', { x: wx, y: 0, s: 1, turn: walking ? .8 : keys(t, [[WALK_END, .8], [WALK_END + .4, .3], [VO.t6 + .6, .35]]), walk: walking ? { ph: t * 8, amt: 1 - seg(t, WALK_END - .4, WALK_END - .1) } : null,
    squash: (1 - arrive) * .2 * Math.sin(arrive * 3), gaze: t < VO.t6 ? [.6, -.6] : [.5, -.9],
    expr: states(t, [[0, 'curious'], [wt('t5', 2), 'pleased'], [wt('t5', 6), 'unsure'], [stamp + .3, 'pleased']]),
    armR: states(t, [[0, 'hold'], [wt('t5', 1), 'raise'], [wt('t5', 4), 'hold'], [VO.t6 + .3, 'point']]), armL: 'rest',
    prop: t < VO.t6 + .3 ? { type: 'diploma', hand: 'R' } : null }, t);
  // a generic eligibility page slides in, the camera zooms to the certificate line, and a CHECK stamp lands on this year's rules
  const ds = eo(seg(t, VO.t6 - .3, VO.t6 + .6));
  if (ds > 0) {
    g.save(); g.translate(lerp(900, 0, ds), -820); g.rotate(lerp(.2, -.015, ds));
    rr(-330, -340, 660, 700, 36, 'rgba(2,10,20,.4)'); rr(-340, -360, 680, 700, 36, '#FDFBF5'); rr(-340, -360, 680, 110, [36, 36, 0, 0], '#2F86D6');
    g.fillStyle = '#fff'; g.font = '800 54px Jost'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Eligibility', -290, -302);
    g.fillStyle = '#C9D3E6'; for (let i = 0; i < 3; i++) rr(-290, -210 + i * 46, 560 - i * 120, 22, 11, '#D5DCEB');
    const hl = eo(seg(t, wt('t6', 4), wt('t6', 5) + .3));
    rr(-300, -66, 600 * hl + 1, 150, 22, 'rgba(255,201,77,.55)');
    g.fillStyle = '#1F2A55'; g.font = '700 44px Jost'; g.fillText('Teaching certificate', -280, -28); g.fillText('Waived for some majors', -280, 34);
    rr(-290, 130, 300, 22, 11, '#D5DCEB'); g.fillStyle = '#1F2A55'; g.font = '700 42px Jost'; g.fillText("This year's rules", -280, 210);
    const ss = pop(t, wt('t6', 11), .45);
    if (ss > 0) { g.save(); g.translate(170, 210); g.rotate(-.14); g.scale(ss, ss); g.strokeStyle = '#2FAF7E'; g.lineWidth = 8; g.beginPath(); g.roundRect(-112, -42, 224, 84, 16); g.stroke(); g.fillStyle = '#2FAF7E'; g.font = '800 46px Jost'; g.textAlign = 'center'; g.fillText('CHECK', 0, 4); g.restore(); }
    g.fillStyle = '#D5DCEB'; rr(-290, 280, 420, 22, 11, '#D5DCEB');
    g.restore();
  }
  return cam;
}

// ───────── scene 5: the catch
function catchCam(t) { return handheld(camAt(t, [[TR[3].t0, 0, -230, 1.35], [VO.t7 + 1.0, 0, -220, 1.2], [wt('t7', 9), 30, -240, 1.12], [wt('t7', 14), 160, -220, 1.22], [VO.t8, 120, -220, 1.25]]), t, .9); }
const RING = { x: -250, y: -700, r: 105 };
function catchScene(t) {
  const cam = catchCam(t);
  layer(g, cam, W, FY, .4); g.fillStyle = vgrad(-2000, 600, ['#16123A', '#2E2558', '#4A3466']); g.fillRect(-3000, -3000, 6000, 4000); stars(t, 70, 21, -1600, 1600, -1800, -600, 1);
  layer(g, cam, W, FY, .7); g.fillStyle = '#2A2150'; g.beginPath(); g.moveTo(-1600, 0); for (let x = -1600; x <= 1600; x += 100) g.lineTo(x, -120 - 60 * Math.sin(x * .004) - 30 * Math.sin(x * .011)); g.lineTo(1600, 400); g.lineTo(-1600, 400); g.fill();
  layer(g, cam, W, FY, 1);
  g.fillStyle = vgrad(0, 400, ['#3A2B5E', '#1E1638']); g.fillRect(-2400, 0, 4800, 800);
  // fixed-term: a ring of twelve months that fills and stops
  const rs = settle(t, wt('t7', 3) - .1, .6), fill = eo(seg(t, wt('t7', 3), wt('t7', 3) + 1.0));
  if (rs > 0) { g.save(); g.translate(RING.x, RING.y + Math.sin(t * 1.4) * 6); g.scale(rs, rs);
    for (let i = 0; i < 12; i++) { const a0 = -Math.PI / 2 + i / 12 * 6.283 + .04, a1 = a0 + 6.283 / 12 - .08, on = fill * 12 > i;
      g.strokeStyle = on ? (i < 12 ? '#FFC94D' : '#fff') : 'rgba(255,255,255,.18)'; g.lineWidth = 26; g.beginPath(); g.arc(0, 0, RING.r, a0, a1); g.stroke(); }
    g.fillStyle = '#FFF1C8'; g.font = '800 64px Jost'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1-2', 0, -6); g.font = '600 30px Jost'; g.fillText('years', 0, 42);
    g.restore(); glow(RING.x, RING.y, 260, 'rgba(255,200,110,', .2 * rs); }
  // federal funding: a gauge whose needle cannot settle
  const gs = settle(t, wt('t7', 10) - .1, .6);
  if (gs > 0) { g.save(); g.translate(250, -680 + Math.sin(t * 1.3 + 1) * 6); g.scale(gs, gs);
    g.lineCap = 'round'; for (let i = 0; i < 5; i++) { g.strokeStyle = ['#FF7A6B', '#FFA36B', '#FFC94D', '#B8E86B', '#7FF0C0'][i]; g.lineWidth = 26; g.beginPath(); g.arc(0, 30, 110, Math.PI + i * Math.PI / 5 + .05, Math.PI + (i + 1) * Math.PI / 5 - .05); g.stroke(); }
    const na = -Math.PI / 2 + Math.sin(t * 2.3) * .9 + Math.sin(t * 5.1) * .2; g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 30); g.lineTo(Math.cos(na) * 90, 30 + Math.sin(na) * 90); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 30, 16, 0, 6.3); g.fill(); g.restore(); }
  // a backup plan: a signpost with two arrows
  const ps = settle(t, wt('t7', 15) - .1, .7);
  if (ps > 0) { g.save(); g.translate(380, 0); g.scale(1, ps); rr(-14, -560, 28, 560, 10, '#8A6A9E'); g.restore();
    for (const [k, dy, col, d] of [[0, -520, '#FFC94D', 1], [1, -400, '#7FF0C0', -1]]) { const s = pop(t, wt('t7', 15) + k * .25, .45); if (s <= 0) continue;
      g.save(); g.translate(380, dy); g.rotate(Math.sin(t * 1.5 + k) * .03); g.scale(s * d, s); g.fillStyle = col; g.beginPath(); g.moveTo(-20, -40); g.lineTo(170, -40); g.lineTo(220, 0); g.lineTo(170, 40); g.lineTo(-20, 40); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, -30, 150, 14); g.restore(); } }
  // the student: unsure, then turning to the second road
  const bp = wt('t7', 16);
  drawPerson(g, 'student', { x: -40, y: 0, s: 1.02, turn: keys(t, [[0, .1], [bp - .2, .1], [bp + .25, .65]]), gaze: t < wt('t7', 3) ? [0, .3] : t < wt('t7', 10) ? [-.9, -.8] : t < bp ? [.9, -.8] : [1, -.3],
    expr: states(t, [[0, 'unsure'], [wt('t7', 3), 'curious'], [wt('t7', 5), 'unsure'], [bp, 'curious'], [bp + .8, 'pleased']]),
    armR: states(t, [[0, 'rest'], [wt('t7', 5), 'hip'], [bp, 'point']]), armL: states(t, [[0, 'hold'], [wt('t7', 9), 'think'], [bp, 'rest']]), prop: t < wt('t7', 9) ? { type: 'diploma', hand: 'L' } : null,
    squash: -.12 * Math.exp(-Math.pow((t - bp) / .12, 2)) }, t);
  // an "assistant" name badge that pins itself on
  const bs = pop(t, wt('t7', 6) - .05, .45) * (1 - seg(t, bp, bp + .4));
  chip('assistant', -40, -310, bs * .8, '#C9A6FF', '#7E58D6', true);
  return cam;
}

// ───────── scene 6: dawn at the desk, first steps
const CLOCK = { x: 300, y: -860, r: 70 };
function dawnCam(t) {
  const it = TR[4], e = it.t0 + it.d;
  const target = tt => camAt(tt, [[e, 160, -560, 1.3], [e + 1.0, 20, -260, 1.2], [VO.t8 + 2.2, 10, -250, 1.18], [VEND('t8') + .6, 0, -240, 1.12], [DUR, 0, -230, 1.1]]);
  const m = tt => { const c = catchCam(tt), sx = (RING.x - c.x) * c.z + W / 2, sy = (RING.y - c.y) * c.z + FY, z = RING.r * c.z / CLOCK.r; return { x: CLOCK.x - (sx - W / 2) / z, y: CLOCK.y - (sy - FY) / z, z, r: 0 }; };
  if (t < e) return m(t);
  const a = m(e), b = target(t), u = eio(seg(t, e, e + .9));
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)), r: 0 };
}
function dawnActors(t) {
  const logT = wt('t8', 2), yearT = wt('t8', 7);
  drawPerson(g, 'student', { x: -110, y: -4, s: 1.02, sit: 1, noShadow: true, turn: keys(t, [[0, .1], [logT, .1], [logT + .3, .5], [yearT, .2], [VEND('t8') + .3, 0]]),
    gaze: t < logT ? [0, 0] : t < yearT ? [.9, -.9] : [-.6, -.7], expr: states(t, [[0, 'pleased'], [logT, 'curious'], [yearT + .4, 'pleased']]),
    armR: states(t, [[0, 'rest'], [logT, 'type'], [yearT, 'present'], [VEND('t8') + .2, 'wave']]), armL: states(t, [[0, 'rest'], [logT, 'type'], [yearT, 'rest']]) }, t);
  // the tutoring log on the wall: hours tick in
  const ls = settle(t, logT - .2, .6);
  if (ls > 0) { g.save(); g.translate(-300, -720); g.scale(ls * .8, ls * .8); rr(-130, -110, 260, 250, 24, '#FFF8EA'); rr(-130, -110, 260, 60, [24, 24, 0, 0], '#FF8A6B');
    for (let i = 0; i < 8; i++) { const s = pop(t, logT + .15 + i * .12, .3); g.fillStyle = 'rgba(40,40,80,.18)'; g.beginPath(); g.arc(-80 + (i % 4) * 54, 0 + Math.floor(i / 4) * 70, 20, 0, 6.3); g.fill(); check(-80 + (i % 4) * 54, 0 + Math.floor(i / 4) * 70, s * .7, '#2FAF7E'); }
    g.restore(); }
  // a year ahead: twelve month tiles flip, then an application flies out of the window
  for (let i = 0; i < 12; i++) { const s = pop(t, yearT - .2 + i * .05, .35); if (s <= 0) continue; const x = -500 + (i % 6) * 70, y = -400 + Math.floor(i / 6) * 70;
    g.save(); g.translate(x, y); g.scale(s, s); rr(-28, -28, 56, 56, 12, i === 0 ? '#FFC94D' : 'rgba(255,255,255,.75)'); g.restore(); }
  const pu = seg(t, yearT + .4, yearT + 2.2);
  if (pu > 0 && pu < 1) { const x = lerp(140, -330, eio(pu)), y = lerp(-330, -760, eio(pu)) - Math.sin(pu * Math.PI) * 140;
    g.save(); g.translate(x, y); g.rotate(-1.9 + Math.sin(pu * 8) * .15); g.scale(1.4 - pu * .7, 1.4 - pu * .7); g.fillStyle = '#FFF6E2'; g.beginPath(); g.moveTo(0, -30); g.lineTo(20, 24); g.lineTo(0, 12); g.lineTo(-20, 24); g.closePath(); g.fill(); g.restore(); }
}

// ───────── frame
const A = makeCanvas(W, H), B = makeCanvas(W, H), Ag = A.getContext('2d'), Bg = B.getContext('2d');
const SCN = { desk: t => deskScene(t, false), globe: globeScene, class: classScene, entry: entryScene, catch: catchScene, dawn: t => deskScene(t, true) };
function drawScene(id, t, ctx) { g = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const c = SCN[id](t); g.setTransform(1, 0, 0, 1, 0, 0); return c; }
function frame(t) {
  const tr = TR.find(r => t >= r.t0 && t < r.t0 + r.d);
  if (!tr) drawScene(SCENE_AT(t), t, M);
  else {
    const u = (t - tr.t0) / tr.d;
    const ca = drawScene(tr.a, t, Ag), cb = drawScene(tr.b, t, Bg); g = M; M.setTransform(1, 0, 0, 1, 0, 0);
    if (tr.kind === 'iris') {
      const sp = tr.a === 'desk' ? deskGlobeScreen(t) : (() => { const c = catchCam(t); return { x: (RING.x - c.x) * c.z + W / 2, y: (RING.y - c.y) * c.z + FY, r: RING.r * c.z }; })();
      iris(M, A, B, u, sp.x, sp.y, sp.r);
    } else if (tr.kind === 'whip') whip(M, A, B, u, 1);
    else if (tr.kind === 'fill') {
      const c = globeCam(t), px = (PIN.x - c.x) * c.z + W / 2, py = (PIN.y - 100 - c.y) * c.z + FY;
      fillWith(M, A, B, u, (gg, k) => { gg.save(); gg.translate(px, py); gg.scale(k * c.z, k * c.z); gg.fillStyle = CLS_WALL; gg.beginPath(); gg.arc(0, 0, 60, 0, 6.3); gg.fill(); gg.restore(); }, CLS_WALL, 40);
    } else if (tr.kind === 'zoom') {
      const c = entryCam(t), px = (0 - c.x) * c.z + W / 2, py = (-760 - c.y) * c.z + FY;
      fillWith(M, A, B, u, (gg, k) => { gg.save(); gg.translate(px, py); gg.scale(k * c.z, k * c.z); gg.fillStyle = '#4A3466'; gg.beginPath(); gg.roundRect(-300, -66, 600, 150, 22); gg.fill(); gg.restore(); }, '#4A3466', 20);
    }
  }
  // finishing: vignette, caption band, captions, end title
  g = M; M.setTransform(1, 0, 0, 1, 0, 0);
  const vg = M.createRadialGradient(W / 2, H * .44, H * .3, W / 2, H * .5, H * .8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,4,18,.55)'); M.fillStyle = vg; M.fillRect(0, 0, W, H);
  const cb = M.createLinearGradient(0, 1030, 0, 1360); cb.addColorStop(0, 'rgba(2,6,24,0)'); cb.addColorStop(.5, 'rgba(2,6,24,.34)'); cb.addColorStop(1, 'rgba(2,6,24,0)'); M.fillStyle = cb; M.fillRect(0, 1030, W, 330);
  const te = POSTER ? 1 : eo(seg(t, VEND('t8') + .3, VEND('t8') + .9));
  if (te < .2 && !POSTER) drawCaptions(M, t, CHUNKS, 'glow');
  if (te > 0) title(te, t);
}
function title(a, t) {
  const M2 = M; M2.save(); M2.globalAlpha = a;
  if (POSTER) M.translate(0, 500);   // on the poster the title sits under the characters
  const sc = M2.createLinearGradient(0, 300, 0, 1250); sc.addColorStop(0, 'rgba(6,8,30,0)'); sc.addColorStop(.35, 'rgba(6,8,30,.55)'); sc.addColorStop(.75, 'rgba(6,8,30,.55)'); sc.addColorStop(1, 'rgba(6,8,30,0)'); M2.fillStyle = sc; M2.fillRect(0, 300, W, 950);
  M2.textAlign = 'center'; M2.textBaseline = 'middle';
  M2.font = '600 40px Jost'; M2.fillStyle = '#9FE3FF'; M2.fillText('PATHWAYS · TEACH', 504, 760);
  M2.font = '800 112px Jost'; M2.lineJoin = 'round'; M2.lineWidth = 18; M2.strokeStyle = 'rgba(4,10,34,.8)';
  for (const [s, y, c] of [['Teaching', 880, '#FFFFFF'], ['abroad', 1000, GOLD]]) { const k = back(clamp(a * 1.2)); M2.save(); M2.translate(504, y); M2.scale(k, k); M2.strokeText(s, 0, 0); M2.fillStyle = c; M2.fillText(s, 0, 0); M2.restore(); }
  M2.font = '600 54px Jost'; M2.fillStyle = '#E6ECF8'; M2.fillText('on a government program', 504, 1110);
  M2.restore();
}

// ───────── sound events and subtitles for the mixer
const EV = [];
for (const L of LINES) EV.push({ t: VO[L.id], type: 'vo', id: L.id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
EV.push({ t: wt('t1', 4) - .05, type: 'flap', pan: -.2 });
EV.push({ t: VO.t2 + .2, type: 'spin', d: 1.2, pan: .3 }, { t: TR[0].t0, type: 'pull', d: .9 }, { t: TR[0].t0 + .4, type: 'ring' });
for (const p of PROGS) EV.push({ t: p[3]() - .05, type: 'pop', pan: p[1] / 400 });
EV.push({ t: TR[1].t0 - 1.0, type: 'drop', pan: .1 }, { t: TR[1].t0 + .1, type: 'pull', d: .7 });
EV.push({ t: wt('t3', 3), type: 'pop', pan: -.3 });
for (let i = 0; i < 3; i++) EV.push({ t: [wt('t4', 1), wt('t4', 2), wt('t4', 2) + .2][i], type: 'pop', pan: [-.4, 0, .4][i] });
EV.push({ t: wt('t4', 4), type: 'chalk', d: .8 }, { t: wt('t4', 8), type: 'grow', d: .7 });
EV.push({ t: TR[2].t0, type: 'whip', d: .42 });
for (let k = 0; k < 6; k++) EV.push({ t: TR[2].t0 + .1 + k * .2, type: 'step', pan: -.5 + k * .08 });
EV.push({ t: wt('t5', 2), type: 'ding', pan: 0 }, { t: wt('t5', 10), type: 'stamp', pan: .4 }, { t: wt('t5', 11), type: 'ding', pan: 0 });
EV.push({ t: VO.t6 - .3, type: 'paper', pan: .5 }, { t: wt('t6', 4), type: 'grow', d: .6 }, { t: wt('t6', 11), type: 'stamp', pan: .2 });
EV.push({ t: TR[3].t0, type: 'pull', d: .9 });
EV.push({ t: wt('t7', 3) - .1, type: 'pop', pan: -.4 }, { t: wt('t7', 6) - .05, type: 'pop', pan: 0 }, { t: wt('t7', 10) - .1, type: 'wobble', d: 1.5, pan: .4 }, { t: wt('t7', 15) - .1, type: 'pop', pan: .4 }, { t: wt('t7', 15) + .25, type: 'pop', pan: .5 });
EV.push({ t: TR[4].t0, type: 'pull', d: .8 }, { t: TR[4].t0 + .35, type: 'ring' });
for (let i = 0; i < 8; i++) EV.push({ t: wt('t8', 2) + .15 + i * .12, type: 'tick', pan: -.1 });
EV.push({ t: wt('t8', 7) + .4, type: 'toss', pan: -.4 }, { t: VEND('t8') + .3, type: 'title' });
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.CHUNKS = CHUNKS; window.VO = VO;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
