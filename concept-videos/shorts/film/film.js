// Below the Waterline (vertical Short, 1080 x 1920, 30 fps). Every frame is drawn in Canvas 2D from t alone.
// World units: the sea surface is y = 0, sky above (y < 0), the shared base below. The camera is {x, y, z}; the world
// point (x, y) is drawn at screen (540, FY). Timing comes from the narration: vo/dur.json (clip lengths) and
// vo/words.json (word timings from the offline speech check), so captions and actions land on the spoken words.
const W = innerWidth, H = innerHeight, FY = 720;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const g = cv.getContext('2d');
await document.fonts.load('800 80px Jost'); await document.fonts.load('600 40px Jost');
const DURS = await (await fetch('vo/dur.json')).json();
const WORDS = await (await fetch('vo/words.json')).json();
const LINES = await (await fetch('vo/lines.json')).json();

// ───────── helpers
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, u) => a + (b - a) * u;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = u => (u = clamp(u), u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const eo = u => 1 - Math.pow(1 - clamp(u), 3);
const back = u => { u = clamp(u); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const pop = (t, t0, d = .42) => t < t0 ? 0 : back((t - t0) / d);
const h1 = i => { const n = Math.sin(i * 127.1 + 74.7) * 43758.5453; return n - Math.floor(n); };
function rng(seed) { let a = seed >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ───────── timeline from the voice
const ORDER = LINES.map(l => l.id);
const GAP = { h2: .45, h3: .45, h4: .55, h5: .5, h6: .4, h7: .7, h8: .4, h9: .65, h10: .7 };
const VO = {}; let cur = .3;
for (const id of ORDER) { if (GAP[id]) cur += GAP[id]; VO[id] = cur; cur += DURS[id]; }
const VEND = id => VO[id] + DURS[id];
const DUR = +(VEND('h10') + 2.6).toFixed(2);
const wt = (id, i) => VO[id] + Math.max(0, WORDS[id][i][1]);            // when word i of a line is spoken

// captions: [words per chunk], accent words (index in line → color)
const GOLD = '#FFC94D', CORAL = '#FF7A6B', SKY = '#6FD3FF';
const CAP = {
  h1: [[3, 4, 3, 2], { 5: GOLD, 6: GOLD, 9: CORAL, 11: SKY }],
  h2: [[2, 3, 3], { 0: GOLD, 1: GOLD, 6: SKY, 7: SKY }],
  h3: [[3, 3, 2, 3], { 4: GOLD, 7: GOLD, 8: GOLD, 10: GOLD }],
  h4: [[3, 5], { 1: SKY, 2: SKY, 6: GOLD, 7: GOLD }],
  h5: [[1, 2, 2], { 0: GOLD, 1: GOLD, 2: GOLD, 3: GOLD, 4: GOLD }],
  h6: [[3, 2, 1], { 3: GOLD, 4: GOLD, 5: GOLD }],
  h7: [[5, 2, 3, 2, 3, 3], { 6: GOLD, 9: GOLD, 11: CORAL, 15: GOLD, 17: SKY }],
  h8: [[2, 3, 3, 2], { 3: SKY, 4: SKY, 8: GOLD, 9: GOLD }],
  h9: [[2, 2, 2, 2, 3, 5], { 2: GOLD, 3: GOLD, 4: SKY, 5: SKY, 9: SKY, 10: SKY, 15: CORAL }],
  h10: [[4, 4, 2, 2, 4], { 3: GOLD, 6: GOLD, 7: GOLD, 8: GOLD, 9: GOLD, 11: SKY, 13: SKY }],
};
const CHUNKS = [];
for (const id of ORDER) {
  const words = LINES.find(l => l.id === id).text.split(/\s+/), [sizes, acc] = CAP[id];
  if (sizes.reduce((a, b) => a + b, 0) !== words.length || WORDS[id].length !== words.length) throw new Error('caption count mismatch in ' + id);
  let i = 0;
  for (const n of sizes) {
    const ws = []; for (let k = 0; k < n; k++, i++) ws.push({ w: words[i], t: wt(id, i), c: acc[i] || '#FFFFFF' });
    CHUNKS.push({ id, ws, t0: ws[0].t - .06 });
  }
}
CHUNKS.forEach((c, k) => { const n = CHUNKS[k + 1], lineEnd = VEND(c.id) + .35; c.t1 = n && n.id === c.id ? n.t0 : (n ? Math.min(lineEnd, n.t0) : lineEnd); c.text = c.ws.map(x => x.w).join(' '); });

// key moments
const T = {
  lost: wt('h1', 9), h2: VO.h2, h3: VO.h3, sounds: wt('h3', 7), words: wt('h3', 8), spelling: wt('h3', 10),
  dive0: VO.h4 - .15, dive1: VO.h4 + 2.1, base: wt('h4', 6),
  c1: wt('h5', 0), c2: wt('h5', 1), c3: wt('h5', 3), cup: wt('h6', 3),
  h7: VO.h7, read: wt('h7', 6), frac: wt('h7', 9), spanish: wt('h7', 11), again: wt('h7', 15), eng: wt('h7', 17),
  h8: VO.h8, ewords: wt('h8', 3), h9: VO.h9, vocab: wt('h9', 4), gram: wt('h9', 5), wsys: wt('h9', 9),
  h10: VO.h10, h10e: VEND('h10'),
};

// ───────── the iceberg (world units)
const LP = [[-610, 60], [-500, -250], [-350, -560], [-262, -650], [-170, -560], [-92, -320], [-25, 60]];   // Spanish peak
const RP = [[30, 60], [118, -230], [226, -510], [302, -585], [392, -500], [508, -250], [610, 60]];        // English peak
const BODY = [[-640, -20], [-790, 260], [-760, 520], [-860, 900], [-740, 1300], [-780, 1520], [-520, 1840], [-210, 1940], [60, 2070], [380, 1900], [640, 1700], [760, 1380], [700, 1100], [840, 760], [780, 420], [820, 200], [640, -20]];
function roundPoly(P, r = 38) {                        // straight facets, every corner rounded with the same radius
  const p = new Path2D(), n = P.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  p.moveTo(...mid(P[n - 1], P[0]));
  for (let i = 0; i < n; i++) p.arcTo(P[i][0], P[i][1], ...mid(P[i], P[(i + 1) % n]), r);
  p.closePath(); return p;
}
function smoothPath(P, closed = true, k = .5) {          // rounded corners: curves through the midpoints of the polygon's edges
  const p = new Path2D(), n = P.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(P[n - 1], P[0]); p.moveTo(...m0);
  for (let i = 0; i < n; i++) { const a = P[i], b = mid(P[i], P[(i + 1) % n]); p.quadraticCurveTo(a[0], a[1], b[0], b[1]); }
  p.closePath(); return p;
}
const bob = t => ({ y: Math.sin(t * 1.1) * 7, r: Math.sin(t * .8 + .6) * .006 });

// ───────── particles (fixed, seeded)
const R = rng(7);
const SNOW = Array.from({ length: 260 }, () => ({ x: (R() - .5) * 3000, y: 60 + R() * 2700, s: 1.5 + R() * 4, a: .15 + R() * .45, ph: R() * 6.28, sp: 4 + R() * 10 }));
const BOKEH = Array.from({ length: 26 }, () => ({ x: R() * 1.4 - .2, y: R() * 1.4 - .2, s: 18 + R() * 46, a: .05 + R() * .1, ph: R() * 6.28, k: 1.5 + R() * .8 }));
const STARS = Array.from({ length: 90 }, () => ({ x: (R() - .5) * 2600, y: -2300 + R() * 1500, s: 1 + R() * 2.4, ph: R() * 6.28 }));
const BUBBLES = Array.from({ length: 70 }, () => ({ x: (R() - .5) * 900, d: R() * 1.2, s: 4 + R() * 12, w: R() * 6.28 }));

// ───────── camera
const OPEN = [10, -330, 1.0];
const KEYS = [
  [0, 10, -300, .94], [T.h2 - .2, 10, -330, 1.04],                 // hook: slow push in
  [T.h2 + .9, 0, -170, .84], [T.h3, 0, -200, .86],                  // pull back: the waterline in view
  [T.h3 + .7, 0, -260, .9], [T.dive0, 10, -270, .93],              // peaks and their differences: creep in
  [T.dive1, 0, 1040, .5], [T.c1, 0, 1040, .52],                     // the dive to the base
  [VEND('h5'), 0, 1000, .58], [VO.h6, 0, 990, .6], [VEND('h6'), 0, 1000, .64],
  [T.h7 + .1, -120, 700, .6], [T.read - .3, -160, -120, .72], [T.spanish, -160, -110, .74],
  [T.h8 + .2, 250, -260, .78], [T.h9, 260, -300, .8], [T.h9 + .8, 280, -420, .76], [VEND('h9'), 290, -440, .78],
  [T.h10 + 1.4, 0, 760, .36], [T.h10e + .2, 0, 740, .375],          // the whole iceberg
  [T.h10e + .4, 0, 740, .375], [DUR - .15, ...OPEN],                // and back up to the opening frame (loops)
];
function orbPath(t, k) {      // the two learned skills: in the Spanish peak, down into the base, up into the English peak
  const s0 = k ? [-170, -430] : [-360, -360], spawn = k ? T.frac : T.read;
  const P = [s0, [-260, 260], [-150, 900], [60, 1000], [200, 560], k ? [250, -230] : [340, -330]];
  const a = T.spanish + .2 + k * .15, b = a + 1.5, c = T.again - .35 + k * .12, d = T.eng + .45 + k * .1;
  let u;
  if (t < a) u = 0; else if (t < b) u = eio(seg(t, a, b)) * .5; else if (t < c) u = .5; else u = .5 + eio(seg(t, c, d)) * .5;
  const f = u * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), v = f - i;   // Catmull-Rom through P
  const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
  const cr = j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * v + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * v * v + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * v * v * v);
  return { x: cr(0), y: cr(1) + (u === .5 ? Math.sin(t * 2 + k) * 10 : 0), on: t >= spawn, s: pop(t, spawn, .5), u };
}
function camAt(t) {
  let k = 0; while (k + 1 < KEYS.length - 1 && t > KEYS[k + 1][0]) k++;
  const a = KEYS[k], b = KEYS[Math.min(KEYS.length - 1, k + 1)], u = b[0] > a[0] ? eio(seg(t, a[0], b[0])) : 1;
  let x = lerp(a[1], b[1], u), y = lerp(a[2], b[2], u), z = lerp(a[3], b[3], u);
  // follow the two orbs while they travel (a continuous dive and climb)
  const w = eio(seg(t, T.spanish - .1, T.spanish + .6)) * (1 - eio(seg(t, T.eng + .2, T.h8 + .4)));
  if (w > 0) { const o0 = orbPath(t, 0), o1 = orbPath(t, 1), fx = (o0.x + o1.x) / 2, fy = (o0.y + o1.y) / 2 + 120; x = lerp(x, fx * .7, w); y = lerp(y, fy, w); z = lerp(z, .62, w); }
  // a breathing handheld drift: never fully still
  x += Math.sin(t * .37) * 6; y += Math.sin(t * .29 + 1) * 5;
  return { x, y, z };
}

// ───────── drawing primitives
let C;                                                          // camera of the frame being drawn
const sx = x => (x - C.x) * C.z + W / 2, sy = y => (y - C.y) * C.z + FY;
const world = () => g.setTransform(C.z, 0, 0, C.z, W / 2 - C.x * C.z, FY - C.y * C.z);
const screen = () => g.setTransform(1, 0, 0, 1, 0, 0);
function glow(x, y, r, col, a) {                                 // additive soft light (world units)
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(.35, col.replace('A', a * .45)); gr.addColorStop(1, col.replace('A', 0));
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
}
function medallion(x, y, r, c1, c2, s, icon, a = 1) {           // a round badge: gradient body, top highlight, soft shadow, glow
  if (s <= 0.001) return;
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = a;
  g.fillStyle = 'rgba(2,8,30,.35)'; g.beginPath(); g.ellipse(0, r * .16, r * 1.02, r * 1.02, 0, 0, 6.29); g.fill();
  const gr = g.createLinearGradient(0, -r, 0, r); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 6.29); g.fill();
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(-r * .12, -r * .42, r * .62, r * .3, -.2, 0, 6.29); g.fill();
  g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = r * .1;
  icon(r);
  g.restore();
  glow(x, y, r * 2.4 * s, 'rgba(255,230,170,A)', .14 * a);
}
const ICON = {
  clock: r => { g.lineWidth = r * .09; g.beginPath(); g.arc(0, 0, r * .62, 0, 6.29); g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.moveTo(Math.sin(a) * r * .48, -Math.cos(a) * r * .48); g.lineTo(Math.sin(a) * r * .55, -Math.cos(a) * r * .55); g.stroke(); } },
  waves: r => { g.lineWidth = r * .11; g.beginPath(); g.arc(-r * .35, 0, r * .12, 0, 6.29); g.fill(); for (const k of [1, 2, 3]) { g.beginPath(); g.arc(-r * .35, 0, r * .2 * k + r * .05, -.8, .8); g.stroke(); } },
  bubble: r => { g.beginPath(); g.roundRect(-r * .55, -r * .45, r * 1.1, r * .72, r * .2); g.moveTo(-r * .2, r * .27); g.lineTo(-r * .32, r * .55); g.lineTo(r * .02, r * .27); g.fill();
    g.fillStyle = '#2b4d8a'; for (const k of [-1, 0, 1]) { g.beginPath(); g.arc(k * r * .26, -r * .09, r * .08, 0, 6.29); g.fill(); } },
  letters: r => { g.font = `700 ${r * .9}px Jost`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Aa', 0, r * .04); },
  bulb: r => { g.beginPath(); g.arc(0, -r * .12, r * .38, 0, 6.29); g.fill(); g.fillRect(-r * .17, r * .2, r * .34, r * .26); g.fillStyle = '#c98a1c'; g.fillRect(-r * .17, r * .3, r * .34, r * .05); },
  book: r => { g.beginPath(); g.moveTo(0, -r * .28); g.quadraticCurveTo(-r * .3, -r * .44, -r * .6, -r * .32); g.lineTo(-r * .6, r * .36); g.quadraticCurveTo(-r * .3, r * .24, 0, r * .4); g.quadraticCurveTo(r * .3, r * .24, r * .6, r * .36); g.lineTo(r * .6, -r * .32); g.quadraticCurveTo(r * .3, -r * .44, 0, -r * .28); g.fill();
    g.strokeStyle = 'rgba(40,70,130,.7)'; g.lineWidth = r * .05; g.beginPath(); g.moveTo(0, -r * .26); g.lineTo(0, r * .38); g.stroke(); },
  compass: r => { g.lineWidth = r * .08; g.beginPath(); g.arc(0, 0, r * .55, 0, 6.29); g.stroke(); g.beginPath(); g.moveTo(0, -r * .44); g.lineTo(r * .14, 0); g.lineTo(0, r * .44); g.lineTo(-r * .14, 0); g.closePath(); g.fill(); g.fillStyle = '#d35a4c'; g.beginPath(); g.moveTo(0, -r * .44); g.lineTo(r * .14, 0); g.lineTo(-r * .14, 0); g.closePath(); g.fill(); },
  half: r => { g.font = `700 ${r * .62}px Jost`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 0, -r * .3); g.fillText('2', 0, r * .34); g.lineWidth = r * .09; g.beginPath(); g.moveTo(-r * .3, r * .02); g.lineTo(r * .3, r * .02); g.stroke(); },
  abc: r => { g.font = `700 ${r * .62}px Jost`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('abc', 0, r * .02); },
  tree: r => { const P = [[0, -r * .4], [-r * .38, r * .05], [r * .38, r * .05], [-r * .55, r * .42], [-r * .2, r * .42]]; g.lineWidth = r * .08; g.beginPath(); g.moveTo(...P[0]); g.lineTo(...P[1]); g.moveTo(...P[0]); g.lineTo(...P[2]); g.moveTo(...P[1]); g.lineTo(...P[3]); g.moveTo(...P[1]); g.lineTo(...P[4]); g.stroke(); for (const p of P) { g.beginPath(); g.arc(p[0], p[1], r * .11, 0, 6.29); g.fill(); } },
  pencil: r => { g.rotate(-.7); g.fillRect(-r * .5, -r * .13, r * .72, r * .26); g.beginPath(); g.moveTo(r * .22, -r * .13); g.lineTo(r * .5, 0); g.lineTo(r * .22, r * .13); g.closePath(); g.fill(); g.fillStyle = '#e88a7c'; g.fillRect(-r * .6, -r * .13, r * .12, r * .26); },
};

// ───────── scene layers
function sky(t) {
  const gr = g.createLinearGradient(0, -2600, 0, 0);
  gr.addColorStop(0, '#070A24'); gr.addColorStop(.55, '#1D1A55'); gr.addColorStop(.84, '#55307A'); gr.addColorStop(.96, '#C2557A'); gr.addColorStop(1, '#F08A6E');
  g.fillStyle = gr; g.fillRect(-3000, -2600, 6000, 2601);
  for (const s of STARS) { g.fillStyle = `rgba(255,240,220,${.35 + .35 * Math.sin(t * 2 + s.ph)})`; g.beginPath(); g.arc(s.x - C.x * .25, s.y, s.s, 0, 6.29); g.fill(); }
  glow(-520 + C.x * .3, -40, 900, 'rgba(255,150,110,A)', .32);                   // the low sun behind the haze, far away
  // far icebergs on the horizon (parallax 0.5, hazy)
  g.save(); g.translate(C.x * .5, 0); g.fillStyle = 'rgba(140,96,160,.55)';
  for (const [x, w, h] of [[-1150, 260, 120], [-900, 180, 70], [880, 300, 150], [1180, 160, 60]]) { g.beginPath(); g.moveTo(x - w / 2, 2); g.quadraticCurveTo(x - w * .1, -h * 1.3, x + w * .1, -h); g.quadraticCurveTo(x + w * .3, -h * .6, x + w / 2, 2); g.fill(); }
  g.restore();
}
function sea(t) {
  const gr = g.createLinearGradient(0, 0, 0, 3000);
  gr.addColorStop(0, '#1E8FB8'); gr.addColorStop(.12, '#13608F'); gr.addColorStop(.45, '#0B2F63'); gr.addColorStop(1, '#040A24');
  g.fillStyle = gr; g.fillRect(-3000, 0, 6000, 3000);
  // light shafts from the surface, swaying
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x0 = -1300 + i * 430 + Math.sin(t * .4 + i) * 60 + C.x * .15, w = 120 + 60 * h1(i), sl = 420;
    const sg = g.createLinearGradient(0, 0, 0, 1900); sg.addColorStop(0, `rgba(150,230,255,${.09 + .04 * Math.sin(t * .7 + i * 2)})`); sg.addColorStop(1, 'rgba(150,230,255,0)');
    g.fillStyle = sg; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + w, 0); g.lineTo(x0 + w * 2.2 + sl, 1900); g.lineTo(x0 + sl, 1900); g.closePath(); g.fill();
  }
  g.restore();
}
function marineSnow(t, near = false) {
  for (let i = 0; i < SNOW.length; i++) {
    const p = SNOW[i]; if ((i % 3 === 0) !== near) continue;
    const y = 60 + ((p.y + t * p.sp) % 2700), x = p.x + Math.sin(t * .5 + p.ph) * 20;
    g.fillStyle = `rgba(200,240,255,${p.a * (near ? 1 : .7) * clamp(y / 200)})`; g.beginPath(); g.arc(x, y, p.s * (near ? 1.5 : 1), 0, 6.29); g.fill();
  }
}
function body(t, lit) {                                            // the shared base, under the water
  const b = bob(t);
  g.save(); g.translate(0, b.y); g.rotate(b.r);
  g.save(); g.beginPath(); g.rect(-2000, 4, 4000, 3000); g.clip();
  const sh = roundPoly(BODY, 60), lp = roundPoly(LP, 40), rp = roundPoly(RP, 40);
  const gr = g.createLinearGradient(0, 0, 0, 2060); gr.addColorStop(0, '#7FDBF2'); gr.addColorStop(.3, '#3AA2D2'); gr.addColorStop(.75, '#1E5FA6'); gr.addColorStop(1, '#173F86');
  g.fillStyle = gr; g.fill(sh); g.fill(lp); g.fill(rp);
  // facets: a lit plane on the left, a shadow plane on the right
  g.save(); g.clip(sh);
  g.fillStyle = 'rgba(190,245,255,.16)'; g.beginPath(); g.moveTo(-900, 0); g.lineTo(-200, 0); g.lineTo(-380, 900); g.lineTo(-150, 2100); g.lineTo(-900, 2100); g.fill();
  g.fillStyle = 'rgba(8,24,70,.3)'; g.beginPath(); g.moveTo(260, 0); g.lineTo(900, 0); g.lineTo(900, 2100); g.lineTo(120, 2100); g.lineTo(380, 1000); g.fill();
  // caustic shimmer on the top of the ice
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) { const x = -700 + i * 105 + Math.sin(t * .9 + i) * 30, y = 120 + 70 * h1(i + 3) + Math.sin(t * 1.3 + i * 2) * 18; g.fillStyle = 'rgba(160,240,255,.07)'; g.beginPath(); g.ellipse(x, y, 70, 18, .3, 0, 6.29); g.fill(); }
  g.save(); g.clip(sh); g.translate(18, 14); g.strokeStyle = 'rgba(190,248,255,.28)'; g.lineWidth = 26; g.stroke(sh); g.restore();
  g.restore();
  if (lit > 0) {                                                   // the base lights up when it is named
    g.save(); g.clip(sh); g.globalCompositeOperation = 'lighter';
    const rg = g.createRadialGradient(0, 1000, 40, 0, 1000, 1000); rg.addColorStop(0, `rgba(255,205,100,${.7 * lit})`); rg.addColorStop(.5, `rgba(255,170,80,${.2 * lit})`); rg.addColorStop(1, 'rgba(255,150,60,0)');
    g.fillStyle = rg; g.fillRect(-900, 0, 1800, 2100); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(255,215,130,${.35 * lit})`; g.lineWidth = 10; g.filter = 'blur(6px)'; g.stroke(sh); g.restore();
  }
  g.restore(); g.restore();
}
function peak(P, t, tint, label, lab) {                           // one peak above the water
  const b = bob(t), p = roundPoly(P, 40), apex = P[3];
  g.save(); g.translate(0, b.y); g.rotate(b.r);
  g.save(); g.beginPath(); g.rect(-2000, -2000, 4000, 2000 + waveAt(0, t)); g.clip();
  const gr = g.createLinearGradient(0, apex[1], 0, 40); gr.addColorStop(0, '#F4FDFF'); gr.addColorStop(.6, '#BDE9F7'); gr.addColorStop(1, '#8CCFE8');
  g.fillStyle = gr; g.fill(p);
  g.save(); g.clip(p);
  g.fillStyle = 'rgba(70,120,190,.28)'; g.beginPath(); g.moveTo(apex[0] + 10, apex[1]); g.lineTo(apex[0] + 60, -120); g.lineTo(apex[0] + 10, 80); g.lineTo(P[6][0] + 200, 80); g.lineTo(P[6][0] + 200, apex[1]); g.fill();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(apex[0] - 20, apex[1] + 30); g.lineTo(P[1][0] + 20, P[1][1]); g.lineTo(P[1][0] + 70, P[1][1] + 30); g.closePath(); g.fill();
  if (tint.a > 0) { const tg = g.createLinearGradient(0, apex[1], 0, 60); tg.addColorStop(0, tint.c.replace('A', 0)); tg.addColorStop(1, tint.c.replace('A', .42 * tint.a)); g.fillStyle = tg; g.fill(p); }
  g.restore();
  if (lab.s > 0) {                                                 // the language's name on the ice
    g.save(); g.translate(apex[0] + 4, -190); g.scale(lab.s, lab.s); g.font = '800 64px Jost'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(10,30,80,.18)'; g.fillText(label, 3, 5); g.fillStyle = tint.text; g.fillText(label, 0, 0); g.restore();
  }
  g.restore();
  g.restore();
  if (tint.a > 0) glow(apex[0], apex[1] + 180, 560, tint.c, .16 * tint.a);
}
const waveAt = (x, t) => Math.sin(x * .012 + t * 2.1) * 6 + Math.sin(x * .031 - t * 1.4) * 3;
function surface(t) {                                             // the waterline: a bright band, waves, foam
  g.save();
  const p = new Path2D(); p.moveTo(-3000, 40); for (let x = -3000; x <= 3000; x += 24) p.lineTo(x, waveAt(x, t)); p.lineTo(3000, 40); p.closePath();
  const gr = g.createLinearGradient(0, -8, 0, 40); gr.addColorStop(0, 'rgba(160,235,255,.75)'); gr.addColorStop(1, 'rgba(60,170,215,0)');
  g.fillStyle = gr; g.fill(p);
  g.strokeStyle = 'rgba(230,252,255,.85)'; g.lineWidth = 4 / Math.max(.4, C.z); g.beginPath(); for (let x = -3000; x <= 3000; x += 24) x === -3000 ? g.moveTo(x, waveAt(x, t)) : g.lineTo(x, waveAt(x, t)); g.stroke();
  g.restore();
}
function bubbles(t, t0, x0, y0, n = 40, life = 1.6) {
  if (t < t0 || t > t0 + life + 1.2) return;
  for (let i = 0; i < Math.min(n, BUBBLES.length); i++) {
    const b = BUBBLES[i], u = (t - t0 - b.d) / life; if (u < 0 || u > 1) continue;
    const x = x0 + b.x * .6 + Math.sin(t * 3 + b.w) * 14, y = y0 - u * 700 * (.6 + b.s / 16);
    g.strokeStyle = `rgba(220,250,255,${.6 * (1 - u)})`; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, b.s, 0, 6.29); g.stroke();
    g.fillStyle = `rgba(255,255,255,${.5 * (1 - u)})`; g.beginPath(); g.arc(x - b.s * .35, y - b.s * .35, b.s * .25, 0, 6.29); g.fill();
  }
}
function stream(t, a) {                                           // the payoff: light flowing Spanish peak → base → English peak
  if (a <= 0) return;
  const P = [[-262, -520], [-280, 200], [-160, 900], [0, 1060], [160, 900], [280, 200], [302, -460]];
  const at = u => { const f = u * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), v = f - i; return [lerp(P[i][0], P[i + 1][0], v), lerp(P[i][1], P[i + 1][1], v)]; };
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 46; k++) {
    const u = (k / 46 + t * .16) % 1, [x, y] = at(u), r = 20 + 8 * Math.sin(k * 1.7 + t * 3);
    g.fillStyle = `rgba(255,214,120,${.6 * a})`; g.beginPath(); g.arc(x + Math.sin(t * 2 + k) * 14, y, r, 0, 6.29); g.fill();
    if (k % 3 === 0) { g.fillStyle = `rgba(255,190,90,${.12 * a})`; g.beginPath(); g.arc(x, y, r * 3.2, 0, 6.29); g.fill(); }
  }
  g.restore();
}

// ───────── captions: big bold words that pop in on the voice, inside the Shorts safe area
const CAP_X = 505, CAP_Y = 1295, CAP_MAXW = 820;
function captions(t) {
  const c = CHUNKS.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  const out = 1 - seg(t, c.t1 - .1, c.t1);
  let size = 92; g.font = `800 ${size}px Jost`;
  const space = () => g.measureText(' ').width * 1.55;
  // lay out in one or two lines
  let widths = c.ws.map(x => g.measureText(x.w).width), total = widths.reduce((a, b) => a + b, 0) + space() * (c.ws.length - 1);
  let lines = [c.ws.map((_, i) => i)];
  if (total > CAP_MAXW) {
    let best = 1, bd = 1e9; for (let k = 1; k < c.ws.length; k++) { const a = widths.slice(0, k).reduce((p, q) => p + q, 0), b = widths.slice(k).reduce((p, q) => p + q, 0); if (Math.abs(a - b) < bd) { bd = Math.abs(a - b); best = k; } }
    lines = [c.ws.map((_, i) => i).slice(0, best), c.ws.map((_, i) => i).slice(best)];
    const mw = Math.max(...lines.map(L => L.reduce((a, i) => a + widths[i], 0) + space() * (L.length - 1)));
    if (mw > CAP_MAXW) { size = Math.floor(size * CAP_MAXW / mw); g.font = `800 ${size}px Jost`; widths = c.ws.map(x => g.measureText(x.w).width); }
  }
  const lh = size * 1.12, y0 = CAP_Y - (lines.length - 1) * lh / 2;
  lines.forEach((L, li) => {
    const lw = L.reduce((a, i) => a + widths[i], 0) + space() * (L.length - 1);
    let x = CAP_X - lw / 2;
    for (const i of L) {
      const wd = c.ws[i], y = y0 + li * lh;
      const s = pop(t, c.t0 + i * .025, .22) * (1 + .06 * Math.exp(-Math.pow((t - wd.t - .08) / .12, 2)));   // the chunk pops in; each word swells as it is said
      const said = .5 + .5 * clamp((t - wd.t + .04) / .08);
      if (s > 0) {
        g.save(); g.translate(x + widths[i] / 2, y); g.scale(s * (.94 + .06 * out), s * (.94 + .06 * out)); g.globalAlpha = clamp(s) * out;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineJoin = 'round'; g.lineWidth = size * .16; g.strokeStyle = 'rgba(4,10,34,.82)'; g.strokeText(wd.w, 0, 0);
        g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 18; g.shadowOffsetY = 6;
        g.fillStyle = "#C9D3E6"; g.fillText(wd.w, 0, 0); g.shadowColor = "transparent"; g.globalAlpha *= said * 2 - 1; g.fillStyle = wd.c; g.fillText(wd.w, 0, 0); g.restore();
      }
      x += widths[i] + space();
    }
  });
}

const DI = [['waves', T.sounds], ['bubble', T.words], ['letters', T.spelling]];
const LI = [['abc', T.vocab, -215], ['tree', T.gram, 0], ['pencil', T.wsys, 215]];

// ───────── one frame
function frame(t) {
  C = camAt(t);
  screen(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
  g.fillStyle = '#040A24'; g.fillRect(0, 0, W, H);
  world();
  sky(t); sea(t); marineSnow(t, false);
  const lit = eo(seg(t, T.base - .2, T.base + .8)) * (1 + .12 * Math.sin(t * 2.4)) * (1 + .5 * eo(seg(t, T.h10 + .5, T.h10 + 1.5)));
  body(t, lit);
  stream(t, eo(seg(t, T.h10 + .6, T.h10 + 1.8)) * (1 - seg(t, DUR - 1.2, DUR - .3)));
  // the base's three parts (h5) and its name pulse (h6)
  const parts = [[-420, 960, 'bulb', T.c1], [0, 960, 'book', T.c2], [420, 960, 'compass', T.c3]];
  const partsOut = 1 - eio(seg(t, T.h7 + .2, T.h7 + .9)) * .6 + eio(seg(t, T.h10 + .4, T.h10 + 1.2)) * .6;
  for (const [x, y, ic, t0] of parts) medallion(x, y + Math.sin(t * 1.6 + x) * 10 + bob(t).y, 120, '#FFE29A', '#F29A3A', pop(t, t0, .5) * (t > T.h10 ? .9 : 1), ICON[ic], partsOut);
  for (let k = 0; k < 2; k++) {                                   // a ring of light spreads from the base when it is named
    const u = seg(t, T.cup + k * .5, T.cup + k * .5 + 1.6); if (u <= 0 || u >= 1) continue;
    g.save(); g.globalCompositeOperation = 'lighter'; for (const [lw, al] of [[90, .12], [40, .22], [12, .5]]) { g.strokeStyle = `rgba(255,205,110,${al * (1 - u)})`; g.lineWidth = lw; g.beginPath(); g.ellipse(0, 1000, 200 + 640 * eo(u), 150 + 560 * eo(u), 0, 0, 6.29); g.stroke(); } g.restore();
  }
  bubbles(t, T.dive0 + .1, C.x, C.y + 500, 50, 1.4);
  surface(t);
  const tint = (t0, c, text) => ({ a: eo(seg(t, t0, t0 + .6)), c, text });
  peak(LP, t, tint(T.h3 + .3, 'rgba(255,122,107,A)', '#E2533F'), 'Spanish', { s: pop(t, T.h3 + .35, .5) });
  peak(RP, t, tint(T.h3 + .55, 'rgba(111,211,255,A)', '#1F7FC4'), 'English', { s: pop(t, T.h3 + .6, .5) });
  // the two learned skills: a book and a fraction, from the Spanish peak to the English peak
  for (const k of [0, 1]) {
    const o = orbPath(t, k); if (!o.on) continue;
    const arrive = T.eng + .55 + k * .1, fade = 1 - eio(seg(t, arrive, arrive + .5));   // they sink into the English peak
    if (fade <= 0) { glow(o.x, o.y, 260, 'rgba(255,220,140,A)', .3 * (1 - seg(t, arrive + .5, arrive + 1.3))); continue; }
    const trail = 10; g.save(); g.globalCompositeOperation = 'lighter';
    for (let j = 1; j <= trail; j++) { const p = orbPath(t - j * .035, k), mv = Math.hypot(p.x - o.x, p.y - o.y) / (j * 6); g.fillStyle = `rgba(255,214,120,${.22 * (1 - j / trail) * clamp(mv) * fade})`; g.beginPath(); g.arc(p.x, p.y, 60 * (1 - j / trail * .6), 0, 6.29); g.fill(); }
    g.restore();
    medallion(o.x, o.y, 84, '#FFE6A8', '#F2A041', o.s * (.4 + .6 * fade), ICON[k ? 'half' : 'book'], fade);
  }
  // hook: the clock above the peaks, and the hour that would be "lost"
  const hookOut = 1 - eio(seg(t, T.h2 + .2, T.h2 + .7));
  if (hookOut > 0) {
    const s = pop(t, .15, .55) * hookOut;
    medallion(20, -820 + Math.sin(t * 1.7) * 8, 120, '#9FE3FF', '#3C7BD8', s, r => { ICON.clock(r); const a = t * 1.6; g.lineWidth = r * .1; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * r * .42, -Math.cos(a) * r * .42); g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a / 12) * r * .3, -Math.cos(a / 12) * r * .3); g.stroke(); });
    const ls = pop(t, T.lost - .05, .45) * hookOut;
    if (ls > 0) {
      g.save(); g.translate(330 + Math.sin(t * 22) * 4 * seg(t, T.lost, T.lost + .5) * (1 - seg(t, T.lost + .5, T.lost + .9)), -760); g.scale(ls, ls);
      g.fillStyle = '#FF6B5B'; g.beginPath(); g.roundRect(-110, -52, 220, 104, 52); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.roundRect(-96, -46, 192, 40, 20); g.fill();
      g.font = '800 64px Jost'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('−1 h', 0, 4); g.restore();
      glow(330, -760, 260, 'rgba(255,110,90,A)', .25 * ls);
    }
  }
  // the surface differences (h3): sounds, words, spelling over each peak, staggered
  const diffOut = 1 - eio(seg(t, T.dive0, T.dive0 + .5));
  DI.forEach(([ic, t0], i) => {
    const dx = (i - 1) * 150, dy = i === 1 ? -80 : 0;
    medallion(-262 + dx, -820 + dy + Math.sin(t * 1.5 + i) * 8, 62, '#FFB2A6', '#E2533F', pop(t, t0 - .05, .45) * diffOut, ICON[ic]);
    medallion(302 + dx, -760 + dy + Math.sin(t * 1.5 + i + 2) * 8, 62, '#A8E6FF', '#2F86D6', pop(t, t0 + .08, .45) * diffOut, ICON[ic]);
  });
  // the English words she needs (h8): letter tiles fly in and settle on the English peak
  const wordOut = 1 - eio(seg(t, T.h10, T.h10 + .6));
  ['w', 'o', 'r', 'd', 's'].forEach((ch, i) => {
    const t0 = T.ewords - .1 + i * .09, u = eio(seg(t, t0, t0 + .55)); if (t < t0 || wordOut <= 0) return;
    const x1 = 302 + (i - 2) * 86, y1 = -380 + Math.abs(i - 2) * 30 + Math.sin(t * 2 + i) * 4, x0 = 760 + i * 40, y0 = -1150 - i * 30;
    const x = lerp(x0, x1, u), y = lerp(y0, y1, u) - Math.sin(u * Math.PI) * 120, s = back(seg(t, t0 + .35, t0 + .7)) * .3 + .7 * clamp(u * 3);
    g.save(); g.translate(x, y); g.rotate((1 - u) * .8 + Math.sin(t + i) * .04); g.scale(s * wordOut, s * wordOut);
    g.fillStyle = 'rgba(4,20,60,.3)'; g.beginPath(); g.roundRect(-36, -30, 72, 76, 14); g.fill();
    const tg = g.createLinearGradient(0, -38, 0, 38); tg.addColorStop(0, '#FFFFFF'); tg.addColorStop(1, '#BFE6FF');
    g.fillStyle = tg; g.beginPath(); g.roundRect(-36, -38, 72, 76, 14); g.fill();
    g.font = '700 50px Jost'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1F5FA8'; g.fillText(ch, 0, 2); g.restore();
  });
  // still to learn (h9): vocabulary, grammar, writing system over the English peak, each with a ring that is far from full
  const learnOut = 1 - eio(seg(t, T.h10 + .2, T.h10 + .8));
  LI.forEach(([ic, t0, dx], i) => {
    const x = 290 + dx, y = -860 + (i === 1 ? -80 : 0) + Math.sin(t * 1.4 + i) * 8, s = pop(t, t0 - .05, .45) * learnOut;
    if (s <= 0) return;
    medallion(x, y, 84, '#A8E6FF', '#2F86D6', s, ICON[ic]);
    const fill = .12 + .18 * eo(seg(t, t0 + .3, t0 + 3));
    g.save(); g.lineCap = 'round'; g.lineWidth = 10 * s; g.strokeStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.arc(x, y, 106 * s, 0, 6.29); g.stroke();
    g.strokeStyle = '#FF8A7A'; g.beginPath(); g.arc(x, y, 106 * s, -Math.PI / 2, -Math.PI / 2 + fill * 6.283); g.stroke(); g.restore();
  });
  marineSnow(t, true);
  // screen space: near bokeh (fast parallax), vignette, captions
  screen();
  g.save(); g.globalCompositeOperation = 'lighter';
  const under = clamp((C.y + 200) / 500);
  for (const b of BOKEH) {
    const x = ((b.x * W - C.x * C.z * b.k * .5) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * .2, y = ((b.y * H - C.y * C.z * b.k * .35 - t * 14 * b.k) % (H * 1.4) + H * 1.4) % (H * 1.4) - H * .2;
    const rg = g.createRadialGradient(x, y, 0, x, y, b.s * 1.6); const a = b.a * (.6 + .4 * Math.sin(t + b.ph)) * (under ? 1 : .5);
    rg.addColorStop(0, under ? `rgba(170,235,255,${a})` : `rgba(255,200,170,${a})`); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - b.s * 1.6, y - b.s * 1.6, b.s * 3.2, b.s * 3.2);
  }
  g.restore();
  const vg = g.createRadialGradient(W / 2, H * .45, H * .28, W / 2, H * .5, H * .78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,4,18,.62)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  // a soft dark band behind the captions so they read over anything
  const cb = g.createLinearGradient(0, 1080, 0, 1560); cb.addColorStop(0, 'rgba(2,6,24,0)'); cb.addColorStop(.5, 'rgba(2,6,24,.32)'); cb.addColorStop(1, 'rgba(2,6,24,0)');
  g.fillStyle = cb; g.fillRect(0, 1080, W, 480);
  captions(t);
}

// ───────── sound events and subtitles for the mixer (core/render/events.mjs exports window.EV)
const EV = [];
for (const id of ORDER) EV.push({ t: VO[id], type: 'vo', id });
for (const c of CHUNKS) EV.push({ t: +c.t0.toFixed(3), type: 'cue', t1: +c.t1.toFixed(3), text: c.text });
EV.push({ t: .15, type: 'pop', pan: 0 }, { t: T.lost - .05, type: 'flag', pan: .3 });
EV.push({ t: T.h2 + .1, type: 'pull', d: .8 }, { t: T.h3 + .35, type: 'pop', pan: -.3 }, { t: T.h3 + .6, type: 'pop', pan: .3 });
for (const [, t0] of DI) EV.push({ t: t0 - .05, type: 'pop', pan: -.3 }, { t: t0 + .08, type: 'pop', pan: .3 });
EV.push({ t: T.dive0, type: 'dive', d: 2.0 }, { t: T.dive0 + .35, type: 'splash' }, { t: T.dive0 + .5, type: 'bubble', n: 6 });
EV.push({ t: T.base - .2, type: 'grow', d: 1.0 });
for (const t0 of [T.c1, T.c2, T.c3]) EV.push({ t: t0, type: 'pop', pan: 0 });
EV.push({ t: T.cup, type: 'ring' }, { t: T.read, type: 'pop' }, { t: T.frac, type: 'pop' });
EV.push({ t: T.spanish + .2, type: 'stream', d: 1.5 }, { t: T.again - .35, type: 'stream', d: 1.6 });
for (let i = 0; i < 5; i++) EV.push({ t: T.ewords + .3 + i * .09, type: 'land', pan: .3 });
for (const [, t0] of LI) EV.push({ t: t0 - .05, type: 'pop', pan: .3 });
EV.push({ t: T.h10 + .2, type: 'pull', d: 1.2 }, { t: T.h10e + .5, type: 'pull', d: 1.6 });
EV.sort((a, b) => a.t - b.t);

window.DUR = DUR; window.EV = EV; window.T = T; window.CHUNKS = CHUNKS;
window.TEXTS = () => [];
window.render = t => frame(t);
frame(0);
window.READY = true;
