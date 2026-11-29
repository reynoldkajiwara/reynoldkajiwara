// Camera and transition kit for the pathway films (Canvas 2D, a pure function of t).
// Camera: {x, y, z, r} — the world point (x, y) is drawn at the screen anchor (W/2, FY), z = zoom, r = roll.
//   camAt(t, KEYS)            keys [[t, x, y, z, r?], ...], eased both ways between keys (a camera move eases in and out)
//   follow(cam, [x, y], w)    blend toward a moving subject (pan and follow)
//   handheld(cam, t, amt)     a slow breathing drift so the frame is never dead still
//   layer(g, cam, depth)      set the transform for a parallax layer (depth 1 = the subject plane, < 1 farther, > 1 nearer)
// Transitions take two finished frames A and B (offscreen canvases) and draw the seam into g; u runs 0 → 1:
//   iris      a circle opens from a shape both scenes share (match cut on a shape)
//   whip      both frames smear sideways at speed, peaking blur mid-move (whip pan)
//   fillWith  an object in A grows past the frame; its colour becomes B's ground, then B fades up while it still grows
//   tornWipe  B arrives on a sheet of paper with a torn edge (paper look)
//   pageTurn  A's page lifts and turns away, B is the page beneath (paper look)
import { clamp, lerp, eio, ei, eo, rng } from './util.js';

export function camAt(t, K) {
  let k = 0; while (k + 1 < K.length - 1 && t > K[k + 1][0]) k++;
  const a = K[k], b = K[Math.min(K.length - 1, k + 1)], u = b[0] > a[0] ? eio(clamp((t - a[0]) / (b[0] - a[0]))) : 1;
  return { x: lerp(a[1], b[1], u), y: lerp(a[2], b[2], u), z: lerp(a[3], b[3], u), r: lerp(a[4] || 0, b[4] || 0, u) };
}
export function follow(cam, p, w) { return { ...cam, x: lerp(cam.x, p[0], w), y: lerp(cam.y, p[1], w) }; }
export function handheld(cam, t, amt = 1) {
  return { ...cam, x: cam.x + Math.sin(t * .37) * 6 * amt + Math.sin(t * 1.13) * 1.5 * amt, y: cam.y + Math.sin(t * .29 + 1) * 5 * amt, r: (cam.r || 0) + Math.sin(t * .21) * .004 * amt };
}
export function layer(g, cam, W, FY, depth = 1) {
  const z = Math.pow(cam.z, depth);
  g.setTransform(1, 0, 0, 1, 0, 0); g.translate(W / 2, FY); g.rotate((cam.r || 0) * depth); g.scale(z, z); g.translate(-cam.x * depth, -cam.y * depth);
}
export function makeCanvas(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
let tmp = null;
// directional motion blur of a finished frame: running average of shifted copies (n samples spread over len pixels)
export function smear(g, src, dx, dy, n = 9) {
  const W = src.width, H = src.height;
  if (Math.hypot(dx, dy) < 1.5) { g.drawImage(src, 0, 0); return; }
  for (let i = 0; i < n; i++) { const k = i / (n - 1) - .5; g.globalAlpha = 1 / (i + 1); g.drawImage(src, dx * k, dy * k); }
  g.globalAlpha = 1;
}
export function iris(g, A, B, u, x, y, r0, ring = 'rgba(255,220,150,') {
  const W = A.width, H = A.height, e = ei(clamp(u * 1.15)) * .2 + eio(u) * .8;
  const r = lerp(r0, Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * 1.05, e);
  g.drawImage(A, 0, 0);
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.clip();
  const s = lerp(1.08, 1, eo(u)); g.translate(x, y); g.scale(s, s); g.translate(-x, -y); g.drawImage(B, 0, 0); g.restore();
  if (ring && u < 1) { g.save(); g.globalCompositeOperation = 'lighter'; for (const [lw, al] of [[34, .12], [12, .3], [4, .7]]) { g.strokeStyle = ring + (al * (1 - u)) + ')'; g.lineWidth = lw; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.stroke(); } g.restore(); }
}
export function whip(g, A, B, u, dir = 1, vertical = false) {
  const W = A.width, H = A.height, L = vertical ? H : W, e = eio(u), off = e * L * dir;
  const speed = Math.max(0, 1 - Math.abs(u - .5) * 2.1) * L * .22;     // blur peaks at the fastest frame
  if (!tmp || tmp.width !== W) tmp = makeCanvas(W, H);
  const tg = tmp.getContext('2d'); tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, W, H);
  if (vertical) { tg.drawImage(A, 0, -off); tg.drawImage(B, 0, dir * L - off); } else { tg.drawImage(A, -off, 0); tg.drawImage(B, dir * L - off, 0); }
  g.save(); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); smear(g, tmp, vertical ? 0 : speed * dir, vertical ? speed * dir : 0, 11); g.restore();
}
// drawObj(g, k) draws the object at growth k (1 = its size in A); it must fill with the colour `col` that B's ground starts from
export function fillWith(g, A, B, u, drawObj, col, kMax = 40) {
  const W = A.width, H = A.height, k = Math.exp(Math.log(kMax) * ei(clamp(u / .7)));
  if (u < .55) { g.drawImage(A, 0, 0); drawObj(g, k); return; }
  g.drawImage(B, 0, 0);
  const a = 1 - eo((u - .55) / .45);
  g.save(); g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore();
}
function tornEdge(W, seed, amp = 22) { const R = rng(seed), P = []; for (let x = -20; x <= W + 20; x += 14 + R() * 18) P.push([x, (R() - .5) * amp + (R() < .15 ? (R() - .5) * amp : 0)]); return P; }
export function tornWipe(g, A, B, u, seed = 4, paper = '#FBF5E6') {
  const W = A.width, H = A.height, e = eio(u), y = lerp(H + 60, -80, e), edge = tornEdge(W, seed);
  g.save(); g.translate(0, -e * 120); g.drawImage(A, 0, 0); g.restore();
  const path = new Path2D(); path.moveTo(-20, H + 200); path.lineTo(-20, y + edge[0][1]); for (const [x, dy] of edge) path.lineTo(x, y + dy); path.lineTo(W + 20, H + 200); path.closePath();
  g.save(); g.shadowColor = 'rgba(60,35,15,.35)'; g.shadowBlur = 26; g.shadowOffsetY = -8; g.fillStyle = paper; g.fill(path); g.restore();
  g.save(); g.clip(path); g.translate(0, Math.max(0, y - 0) * .0); g.drawImage(B, 0, 0); g.restore();
  // the torn fibres: a thin light rim just inside the edge
  g.save(); g.strokeStyle = 'rgba(255,253,245,.95)'; g.lineWidth = 7; g.beginPath(); edge.forEach(([x, dy], i) => i ? g.lineTo(x, y + dy + 3) : g.moveTo(x, y + dy + 3)); g.stroke(); g.restore();
}
export function pageTurn(g, A, B, u, back = '#F3E9D2') {
  const W = A.width, H = A.height, e = eio(u), fx = lerp(W, -W * .15, e), flap = (W - fx) * .5;   // the fold line moves right → left
  g.drawImage(B, 0, 0);
  // shadow the turning page casts on B
  const sg = g.createLinearGradient(fx - flap - 60, 0, fx - flap + 40, 0); sg.addColorStop(0, 'rgba(40,25,10,0)'); sg.addColorStop(1, 'rgba(40,25,10,.35)');
  g.save(); g.beginPath(); g.rect(0, 0, fx, H); g.clip(); g.drawImage(A, 0, 0); g.restore();
  if (u <= 0 || u >= 1) return;
  g.save(); g.fillStyle = sg; g.fillRect(fx - flap - 60, 0, 100, H); g.restore();
  // the flap (back of the page), lit across its width
  const fg = g.createLinearGradient(fx - flap, 0, fx, 0); fg.addColorStop(0, '#FFFDF4'); fg.addColorStop(.7, back); fg.addColorStop(1, '#D9CBAA');
  g.save(); g.shadowColor = 'rgba(40,25,10,.4)'; g.shadowBlur = 30; g.fillStyle = fg; g.fillRect(fx - flap, 0, flap, H); g.restore();
  g.fillStyle = 'rgba(40,25,10,.18)'; g.fillRect(fx - 3, 0, 6, H);
}
