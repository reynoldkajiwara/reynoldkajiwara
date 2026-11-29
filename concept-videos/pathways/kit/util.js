// Small shared helpers for the pathway films: easing, timing, seeded randomness. Everything is a pure function of t.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const eio = u => (u = clamp(u), u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);   // ease in-out (cubic)
export const eo = u => 1 - Math.pow(1 - clamp(u), 3);                                                 // ease out
export const ei = u => Math.pow(clamp(u), 3);                                                         // ease in
export const back = u => { u = clamp(u); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
export const pop = (t, t0, d = .42) => t < t0 ? 0 : back((t - t0) / d);                               // grows past full size, comes back
// overshoot and settle: 0 → 1 with a damped wobble (about 12% over, settled after `d` seconds)
export const settle = (t, t0, d = .7) => { if (t <= t0) return 0; const u = (t - t0) / d; return u >= 1.6 ? 1 : 1 - Math.exp(-5.5 * u) * Math.cos(9 * u); };
export const h1 = i => { const n = Math.sin(i * 127.1 + 74.7) * 43758.5453; return n - Math.floor(n); };
export function rng(seed) { let a = seed >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// piecewise keys: [[t, value], ...] eased between keys; value may be a number or an array of numbers
export function keys(t, K, ease = eio) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 0; i < K.length - 1; i++) {
    const [ta, a] = K[i], [tb, b] = K[i + 1];
    if (t <= tb) { const u = ease(seg(t, ta, tb)); return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], u)) : lerp(a, b, u); }
  }
  return K[K.length - 1][1];
}
// a step timeline of named states: [[t, 'rest'], [t, 'wave'], ...] → {a, b, u} with a short blend (u eased, with overshoot left to the consumer)
export function states(t, K, blend = .35) {
  let i = 0; while (i + 1 < K.length && t >= K[i + 1][0]) i++;
  const cur = K[i], prev = K[Math.max(0, i - 1)];
  if (i === 0) return { a: cur[1], b: cur[1], u: 1, t0: cur[0] };
  return { a: prev[1], b: cur[1], u: seg(t, cur[0], cur[0] + (cur[2] || blend)), t0: cur[0] };
}
// stop-motion time: quantize to `fps` (e.g. 12 for animation "on twos" at 24) for a hand-made feel
export const onTwos = (t, fps = 12) => Math.floor(t * fps) / fps;
export function roundRectPath(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
