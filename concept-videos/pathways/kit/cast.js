// The pathway films' cast: three original characters drawn from pose parameters. One function draws any of them:
//   drawPerson(g, id, pose, t, look)   where look = 'glow' (gradient-lit, the Short's look) or 'paper' (flat cut paper with shadows)
// pose (all optional): x, y (the point between the feet, in the caller's units), s (scale; 1 ≈ 480 units tall), turn (-1 left … 0 front … 1 right),
//   gaze [x, y] (-1..1, where the eyes look), tilt (head, radians), expr ('neutral' | 'curious' | 'pleased' | 'unsure', or a state
//   timeline {a, b, u} from util.states), talk (0..1 lip flap), squash (+ squash, - stretch), lean (radians), hop (0..1 lift),
//   armL, armR (a gesture name or {a, b, u}): rest, wave, point, hold, hip, raise, think, type, open, present
//   prop {type: 'book'|'tablet'|'mic'|'paper'|'card'|'diploma'|'headset', hand: 'R'|'L'|'both', text, color}
//   walk {ph, amt} (phase in radians, 0..1 amount), sit (0..1), blink (0..1 forces the eyes shut)
// The module adds life on its own from t: breathing, auto blinks, small eye darts, a sway, and overshoot on every gesture change,
// so nobody is ever frozen. Returns anchors (hands, head, mouth, feet) in the caller's units so props and captions can attach.
import { clamp, lerp, eio, back, h1 } from './util.js';

export const CAST = {
  // a student: curly dark hair in a high bun, warm brown skin, mustard hoodie
  student: { skin: '#B8774E', skinD: '#8A5333', hair: '#2A1A14', hairL: '#4A3024', style: 'bun', top: '#FFB547', topD: '#D9792A', trim: '#FFE1A6',
    pants: '#2E3F80', pantsD: '#1D2858', shoe: '#F4F1EA', shoeD: '#BDB4A4', h: .94, w: .96, glasses: false, seed: 3, cheek: '#E3755C' },
  // a teacher and test developer: grey-streaked bob, round glasses, teal cardigan over a cream top
  mentor: { skin: '#F0C29E', skinD: '#C98E66', hair: '#3B3040', hairL: '#8E8199', style: 'bob', top: '#22A79B', topD: '#147069', inner: '#F6EFDF',
    pants: '#3B3551', pantsD: '#26213A', shoe: '#6B3D2E', shoeD: '#45261C', h: 1.0, w: 1.0, glasses: true, seed: 11, cheek: '#EE8C7A' },
  // a colleague: close-cropped hair and beard, deep brown skin, coral sweater
  colleague: { skin: '#7A4A30', skinD: '#55301E', hair: '#1C1310', hairL: '#3A2A22', style: 'short', beard: true, top: '#FF6B5B', topD: '#C2413B', trim: '#FFB2A4',
    pants: '#495468', pantsD: '#2F3747', shoe: '#2A2A33', shoeD: '#16161C', h: 1.06, w: 1.1, glasses: false, seed: 23, cheek: '#9A5440' },
};

const EXPR = {     // browY (up -), browAng (inner up +), browAsym, smile (-1..1), open (0..1), eye (openness), o (round mouth)
  neutral: [0, 0, 0, .22, 0, 1, 0],
  curious: [-9, .05, 9, .08, .16, 1.15, .7],
  pleased: [-5, -.05, 0, 1, .38, .55, 0],
  unsure: [-3, .34, 3, -.42, .02, .92, 0],
};
function exprVec(e) {
  if (typeof e === 'string') return EXPR[e] || EXPR.neutral;
  const A = EXPR[e.a] || EXPR.neutral, B = EXPR[e.b] || EXPR.neutral, u = eio(e.u);
  return A.map((v, i) => lerp(v, B[i], u));
}
// hand targets relative to the shoulder (screen-right side = +1), and how the elbow prefers to bend
function armGoal(name, side, t, seed) {
  switch (name) {
    case 'wave': return [[side * 70 + side * 24 * Math.sin(t * 11 + seed), -118], 'out'];
    case 'point': return [[side * 166, -24], 'down'];
    case 'hold': return [[-side * 30, 96], 'down'];
    case 'hip': return [[side * 22, 132], 'out'];
    case 'raise': return [[side * 26, -172], 'out'];
    case 'think': return [[-side * 46, -36], 'down'];
    case 'type': return [[-side * 16, 76 + 5 * Math.sin(t * 19 + side * 2)], 'down'];
    case 'open': return [[side * 104, 46], 'down'];
    case 'present': return [[side * 128, -52], 'down'];
    default: return [[side * 14, 150], 'down'];      // rest
  }
}
function ik(S, T, l1, l2, pref, side) {           // two-bone inverse kinematics: shoulder S, hand target T → elbow
  let dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy);
  const dm = clamp(d, Math.abs(l1 - l2) + 1, l1 + l2 - .5);
  if (d > dm) { T = [S[0] + dx / d * dm, S[1] + dy / d * dm]; } d = dm;
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), base = Math.atan2(dy, dx);
  const e1 = [S[0] + l1 * Math.cos(base + a), S[1] + l1 * Math.sin(base + a)], e2 = [S[0] + l1 * Math.cos(base - a), S[1] + l1 * Math.sin(base - a)];
  const score = e => pref === 'out' ? e[0] * side * 1 + e[1] * .3 : pref === 'fwd' ? e[0] * side : e[1] * 1 + e[0] * side * .35;
  return [score(e1) > score(e2) ? e1 : e2, T];
}
function blinkAt(t, seed) {                        // auto blinks every 2.4–4.6 s, sometimes a double blink
  let tb = h1(seed) * 2, k = 0;
  while (tb < t - .3 && k < 400) { tb += 2.4 + 2.2 * h1(seed * 7 + k); k++; }
  const d = Math.abs(t - tb), d2 = Math.abs(t - tb - .26) + (h1(seed + k) > .7 ? 0 : 9);
  return Math.max(clamp(1 - d / .075), clamp(1 - d2 / .07));
}

let G, LOOK, S;   // context, look, scale of the person being drawn
function fillPart(path, base, dark, y0, y1) {      // one shape, lit for the chosen look
  if (LOOK === 'paper') {
    G.save(); G.shadowColor = 'rgba(70,40,18,.32)'; G.shadowBlur = 6 * S; G.shadowOffsetX = 2.5 * S; G.shadowOffsetY = 4 * S;
    G.fillStyle = base; G.fill(path); G.restore();
  } else {
    const gr = G.createLinearGradient(-60, y0, 50, y1); gr.addColorStop(0, base); gr.addColorStop(1, dark);
    G.fillStyle = gr; G.fill(path);
  }
}
const P2 = () => new Path2D();
function limb(pts, w, col, colD) {                 // a rounded limb through points
  const p = P2(); p.moveTo(...pts[0]); for (const q of pts.slice(1)) p.lineTo(...q);
  if (LOOK === 'paper') { G.save(); G.shadowColor = 'rgba(70,40,18,.3)'; G.shadowBlur = 5 * S; G.shadowOffsetX = 2 * S; G.shadowOffsetY = 3.5 * S; }
  G.lineCap = 'round'; G.lineJoin = 'round'; G.lineWidth = w; G.strokeStyle = col; G.stroke(p);
  if (LOOK === 'paper') G.restore();
  else { G.save(); G.lineWidth = w * .42; G.strokeStyle = colD; G.globalAlpha = .25; G.translate(w * .16, w * .12); G.stroke(p); G.restore(); G.lineWidth = w * .2; G.strokeStyle = 'rgba(255,255,255,.08)'; G.save(); G.translate(-w * .2, -w * .1); G.stroke(p); G.restore(); }
}
function circ(x, y, r) { const p = P2(); p.arc(x, y, r, 0, 6.2832); return p; }

const PROPS = {
  book(c, a) { const col = a.color || '#5B7BE8'; G.save(); G.rotate(-.12); fillPart((() => { const p = P2(); p.roundRect(-46, -60, 92, 120, 10); return p; })(), col, '#2D3F9A', -60, 60);
    G.fillStyle = '#FFF7E6'; G.fillRect(36, -54, 6, 108); G.fillStyle = 'rgba(255,255,255,.5)'; G.fillRect(-30, -40, 50, 7); G.fillRect(-30, -26, 36, 7); G.restore(); },
  tablet(c, a) { G.save(); G.rotate(-.08); fillPart((() => { const p = P2(); p.roundRect(-62, -84, 124, 168, 16); return p; })(), '#2B2F45', '#15172A', -84, 84);
    const sc = G.createLinearGradient(0, -70, 0, 70); sc.addColorStop(0, '#9FE8FF'); sc.addColorStop(1, '#5FA8F5'); G.fillStyle = sc; G.beginPath(); G.roundRect(-52, -72, 104, 144, 8); G.fill();
    G.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 4; i++) G.fillRect(-40, -54 + i * 26, 60 + 20 * (i % 2), 9); G.restore(); },
  mic(c, a) { G.save(); G.rotate(-.5); G.fillStyle = '#30344A'; G.beginPath(); G.roundRect(-9, -10, 18, 70, 8); G.fill(); fillPart(circ(0, -24, 22), '#C9CEDC', '#7C8297', -46, -2); G.restore(); },
  paper(c, a) { G.save(); G.rotate(a.rot ?? -.06); fillPart((() => { const p = P2(); p.roundRect(-58, -76, 116, 152, 6); return p; })(), '#FFFDF6', '#E8E0CC', -76, 76);
    G.fillStyle = 'rgba(60,60,90,.35)'; for (let i = 0; i < 5; i++) { G.fillRect(-42, -56 + i * 26, 70, 6); G.beginPath(); G.arc(38, -53 + i * 26, 6, 0, 6.3); G.fill(); } G.restore(); },
  card(c, a) { G.save(); G.rotate(a.rot ?? .04); fillPart((() => { const p = P2(); p.roundRect(-52, -64, 104, 128, 14); return p; })(), a.color || '#FFFDF6', '#E6DCC6', -64, 64);
    if (a.text) { G.fillStyle = a.ink || '#2B2440'; G.font = `800 84px ${a.font || 'Jost'}`; G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillText(a.text, 0, 6); } G.restore(); },
  diploma(c, a) { G.save(); G.rotate(-.35); fillPart((() => { const p = P2(); p.roundRect(-80, -20, 160, 40, 20); return p; })(), '#FFF6DE', '#E3D2A6', -20, 20);
    G.fillStyle = '#E2533F'; G.fillRect(-12, -21, 24, 42); G.restore(); },
};

export function drawPerson(g, id, P, t, look = 'glow') {
  const c = CAST[id]; G = g; LOOK = look;
  const s = (P.s ?? 1) * c.h; S = s;
  const turn = clamp(P.turn ?? 0, -1, 1), at = Math.abs(turn), dir = turn === 0 ? 1 : Math.sign(turn);
  const W = c.w, seed = c.seed;
  const walkAmt = P.walk ? P.walk.amt ?? 1 : 0, ph = P.walk ? P.walk.ph : 0, sit = P.sit ?? 0;
  // life: breathing, sway, eye darts, blinks
  const br = Math.sin(t * 2.1 + seed), sway = Math.sin(t * .77 + seed) * .012 * (1 - walkAmt);
  const dk = Math.floor(t / 1.6 + h1(seed)), du = clamp((t / 1.6 + h1(seed) - dk) / .08);
  const dart = [lerp(h1(dk * 3 + seed) - .5, h1(dk * 3 + 3 + seed) - .5, du) * .5, lerp(h1(dk * 5 + seed) - .5, h1(dk * 5 + 5 + seed) - .5, du) * .3];
  const gaze = [clamp((P.gaze?.[0] ?? 0) + dart[0], -1.2, 1.2), clamp((P.gaze?.[1] ?? 0) + dart[1], -1.2, 1.2)];
  const blink = Math.max(P.blink ?? 0, blinkAt(t, seed));
  const ev = exprVec(P.expr ?? 'neutral');
  const bob = walkAmt * (-9 * Math.abs(Math.cos(ph)) + 4) - (P.hop ?? 0) * 70;
  const sq = (P.squash ?? 0) + walkAmt * .03 * Math.cos(2 * ph);

  g.save(); g.translate(P.x ?? 0, P.y ?? 0);
  // ground shadow (stays on the floor when hopping)
  if (!P.noShadow) { g.save(); g.scale(s, s); g.fillStyle = look === 'paper' ? 'rgba(80,50,25,.18)' : 'rgba(0,0,10,.28)'; g.beginPath(); g.ellipse(0, 2, 92 * W * (1 - (P.hop ?? 0) * .3), 16, 0, 0, 6.3); g.fill(); g.restore(); }
  g.scale(s, s); g.rotate((P.lean ?? 0) + sway); g.scale(1 + sq * .14, 1 - sq * .14); g.translate(0, bob);

  // skeleton (y up is negative)
  const hipY = lerp(-150, -112, sit), shY = hipY - 168 - br * 1.6, hx = turn * 6;
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = [hx + side * 27 * W * (1 - .55 * at), hipY];
    const phase = ph + (side > 0 ? Math.PI : 0);
    let foot = [side * 30 * W * (1 - .5 * at) + dir * 40 * Math.sin(phase) * walkAmt * Math.max(.35, at), -Math.max(0, Math.cos(phase)) * 30 * walkAmt];
    if (sit) foot = [lerp(foot[0], side * 34 + dir * 70 * at, sit), foot[1] * (1 - sit) - 6 * sit];
    foot[1] -= bob;   // feet stay on the floor while the body bobs
    const ankle = [foot[0], foot[1] - 14], [knee] = ik(hip, ankle, 70, 68, 'fwd', at > .2 ? dir : side);
    legs.push({ side, hip, knee, foot, ankle });
  }
  const near = dir;   // the side nearer the camera when turned
  const legOrder = at > .2 ? legs.sort((a, b) => (a.side === near) - (b.side === near)) : legs;
  for (const L of legOrder) {
    const far = at > .2 && L.side !== near;
    limb([L.hip, L.knee, L.ankle], 38, far ? c.pantsD : c.pants, c.pantsD);
    const sh = P2(); sh.ellipse(L.foot[0] + (at > .2 ? dir * 12 : L.side * 4), L.foot[1] - 9, 27 + 7 * at, 15, 0, 0, 6.3);
    fillPart(sh, far ? c.shoeD : c.shoe, c.shoeD, L.foot[1] - 22, L.foot[1] + 6);
  }

  // arms: compute both, draw the far one behind the body
  const arms = {};
  for (const [key, side] of [['armL', -1], ['armR', 1]]) {
    const spec = P[key] ?? 'rest', st = typeof spec === 'string' ? { a: spec, b: spec, u: 1 } : spec;
    const S0 = [hx + side * 60 * W * (1 - .3 * at) + turn * 8, shY + 18];
    const [ga, pa] = armGoal(st.a, side, t, seed), [gb, pb] = armGoal(st.b, side, t, seed);
    const u = back(clamp(st.u));            // overshoot and settle on every gesture change
    let T = [S0[0] + lerp(ga[0], gb[0], u), S0[1] + lerp(ga[1], gb[1], u)];
    if (walkAmt && (st.b === 'rest')) T[0] += dir * 34 * Math.sin(ph + (side > 0 ? 0 : Math.PI)) * walkAmt * Math.max(.4, at);
    T[1] += Math.sin(t * 2.1 + seed + side) * 2;
    const [el, T2] = ik(S0, T, 84, 80, u > .5 ? pb : pa, side);
    arms[key] = { side, S0, el, hand: T2, name: st.b };
  }
  const drawArm = (A, far) => {
    limb([A.S0, A.el, A.hand], 34, far ? c.topD : c.top, c.topD);
    fillPart(circ(A.hand[0], A.hand[1], 19), far ? c.skinD : c.skin, c.skinD, A.hand[1] - 19, A.hand[1] + 19);
    if (A.name === 'point') { G.save(); G.translate(A.hand[0], A.hand[1]); G.rotate(Math.atan2(A.hand[1] - A.el[1], A.hand[0] - A.el[0])); fillPart((() => { const p = P2(); p.roundRect(8, -6, 30, 12, 6); return p; })(), c.skin, c.skinD, -6, 6); G.restore(); }
  };
  const farArm = at > .25 ? (near > 0 ? arms.armL : arms.armR) : null;
  if (farArm) drawArm(farArm, true);

  // torso: a soft rounded trapezoid
  const tw = 62 * W, bw = 52 * W, tor = P2(), top = shY - 8, bot = hipY + 26, tx = hx + turn * 6;
  tor.moveTo(tx - tw + 40, top); tor.lineTo(tx + tw - 40, top); tor.bezierCurveTo(tx + tw - 6, top, tx + tw + 2, top + 18, tx + tw, top + 46);
  tor.bezierCurveTo(tx + tw - 4, top + 90, tx + bw + 2, bot - 40, tx + bw + 2, bot - 18); tor.quadraticCurveTo(tx + bw + 2, bot, tx + bw - 16, bot); tor.lineTo(tx - bw + 16, bot);
  tor.quadraticCurveTo(tx - bw - 2, bot, tx - bw - 2, bot - 18); tor.bezierCurveTo(tx - bw - 2, bot - 40, tx - tw + 4, top + 90, tx - tw, top + 46);
  tor.bezierCurveTo(tx - tw - 2, top + 18, tx - tw + 6, top, tx - tw + 40, top); tor.closePath();
  if (c.style === 'bun') fillPart((() => { const p = P2(); p.ellipse(tx + turn * 8, top + 4, 46, 22, 0, 0, 6.3); return p; })(), c.topD, c.topD, top - 20, top + 20);
  fillPart(tor, c.top, c.topD, top, bot);
  g.save(); g.clip(tor);
  const fx = tx + turn * 22;
  if (c.style === 'bun') {         // hoodie: pocket and drawstrings
    g.fillStyle = c.topD; g.globalAlpha = .55; g.beginPath(); g.roundRect(fx - 40, bot - 62, 80, 40, 14); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = c.trim; g.lineWidth = 5; g.lineCap = 'round'; for (const k of [-12, 12]) { g.beginPath(); g.moveTo(fx + k, top + 18); g.lineTo(fx + k * 1.2, top + 62); g.stroke(); }
  } else if (c.inner) {            // cardigan over a top
    g.fillStyle = c.inner; g.beginPath(); g.moveTo(fx - 22, top); g.lineTo(fx + 22, top); g.lineTo(fx + 12, bot); g.lineTo(fx - 12, bot); g.fill();
    g.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(fx + 20, top + 50 + i * 36, 4.5, 0, 6.3); g.fill(); }
  } else {                         // sweater: ribbed hem and collar
    g.fillStyle = c.topD; g.fillRect(tx - 80, bot - 20, 160, 20); g.fillStyle = c.trim; g.globalAlpha = .5; g.beginPath(); g.ellipse(fx, top + 2, 30, 14, 0, 0, 6.3); g.fill(); g.globalAlpha = 1;
  }
  if (look === 'glow') { g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.ellipse(tx - tw * .45, top + 40, 18, 46, -.2, 0, 6.3); g.fill(); }
  g.restore();

  // head
  const neck = [hx + turn * 10, top + 4];
  const tilt = (P.tilt ?? 0) + gaze[0] * .05 + Math.sin(t * .9 + seed + .6) * .02;
  g.save(); g.translate(neck[0], neck[1]); g.rotate(tilt); g.translate(-neck[0], -neck[1]);
  const R = 74, hcx = neck[0] + turn * 6, hcy = neck[1] - 78 + Math.sin(t * 2.1 + seed - .5) * 1.4;
  fillPart((() => { const p = P2(); p.roundRect(neck[0] - 18, neck[1] - 30, 36, 40, 12); return p; })(), c.skinD, c.skinD, neck[1] - 30, neck[1]);
  // back hair
  if (c.style === 'bun') { fillPart(circ(hcx - turn * 20, hcy - R - 26, 42), c.hair, '#120A08', hcy - R - 68, hcy - R + 16); fillPart(circ(hcx, hcy - 4, R + 12), c.hair, '#120A08', hcy - R, hcy + R); }
  if (c.style === 'bob') fillPart((() => { const p = P2(); p.roundRect(hcx - R - 14 - turn * 10, hcy - R - 10, 2 * R + 28, R * 1.9, [R, R, 30, 30]); return p; })(), c.hair, '#1E1720', hcy - R, hcy + R);
  // ear on the far side when turned
  const hw = 1 - .08 * at;
  for (const side of [-1, 1]) if (at < .5 || side === -dir) fillPart(circ(hcx + side * R * hw * .96 - turn * 22, hcy + 8, 15), c.skin, c.skinD, hcy - 6, hcy + 22);
  const head = P2(); head.ellipse(hcx, hcy, R * hw, R, 0, 0, 6.3);
  fillPart(head, c.skin, c.skinD, hcy - R, hcy + R);
  if (look === 'glow') { g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.ellipse(hcx - 30 - turn * 10, hcy - 34, 26, 16, -.5, 0, 6.3); g.fill(); }
  // face, shifted toward where the head turns
  const fcx = hcx + turn * 30, ey = hcy + 2 + gaze[1] * 3, sp = 26 * (1 - .28 * at);
  g.fillStyle = c.cheek; g.globalAlpha = look === 'paper' ? .5 : .35;
  for (const side of [-1, 1]) { g.beginPath(); g.ellipse(fcx + side * (sp + 16) + turn * 4, hcy + 30, 13 * (side === -dir && at > .3 ? .6 : 1), 9, 0, 0, 6.3); g.fill(); }
  g.globalAlpha = 1;
  const eyeOpen = clamp(ev[5] * (1 - blink), 0, 1.3), pleasedK = clamp((.75 - ev[5]) / .2) * (1 - blink);
  for (const side of [-1, 1]) {
    const ex = fcx + side * sp + gaze[0] * 6, sc = side === -dir && at > .3 ? 1 - .3 * at : 1;
    g.save(); g.translate(ex, ey); g.scale(sc, 1);
    g.fillStyle = '#1E1626';
    if (pleasedK > .5) { g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = '#1E1626'; g.beginPath(); g.arc(0, 6, 11, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    else if (eyeOpen < .12) { g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = '#1E1626'; g.beginPath(); g.moveTo(-10, 2); g.quadraticCurveTo(0, 6, 10, 2); g.stroke(); }
    else { g.beginPath(); g.ellipse(0, 0, 10, 14 * eyeOpen, 0, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(3, -5 * eyeOpen, 3.4, 0, 6.3); g.fill(); }
    g.restore();
    // brows: inner end rises when unsure, one rises when curious
    const by = ey - 28 + ev[0] + (side === 1 ? -ev[2] : 0), inner = ev[1] * 22 * -1;
    g.save(); g.translate(ex, by); g.scale(sc, 1); g.strokeStyle = c.hair; g.lineWidth = 6.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-side * 11, inner * .5 * (side === 1 ? 1 : 1)); g.quadraticCurveTo(0, -5, side * 12, -inner * .5 + 2); g.stroke(); g.restore();
  }
  if (c.glasses) { g.strokeStyle = '#3A2E3E'; g.lineWidth = 4.5; for (const side of [-1, 1]) { const sc = side === -dir && at > .3 ? 1 - .3 * at : 1; g.beginPath(); g.ellipse(fcx + side * sp + turn * 2, ey + 1, 19 * sc, 18, 0, 0, 6.3); g.stroke(); } g.beginPath(); g.moveTo(fcx - sp + 18, ey - 2); g.quadraticCurveTo(fcx, ey - 8, fcx + sp - 18, ey - 2); g.stroke(); }
  // nose
  g.fillStyle = c.skinD; g.globalAlpha = .55; g.beginPath(); g.ellipse(fcx + turn * 10, hcy + 22, 8 + 3 * at, 6, 0, 0, 6.3); g.fill(); g.globalAlpha = 1;
  // beard
  if (c.beard) { const b = P2(); b.moveTo(hcx - R * hw * .92, hcy + 6); b.quadraticCurveTo(hcx - R * .8, hcy + R + 10, fcx, hcy + R + 14); b.quadraticCurveTo(hcx + R * .8, hcy + R + 10, hcx + R * hw * .92, hcy + 6);
    b.quadraticCurveTo(fcx + 40, hcy + 60, fcx, hcy + 56); b.quadraticCurveTo(fcx - 40, hcy + 60, hcx - R * hw * .92, hcy + 6); fillPart(b, c.hair, '#0C0806', hcy, hcy + R); }
  // mouth: smile curve, lip flap, round 'o' when curious
  const flap = (P.talk ?? 0) * Math.abs(Math.sin(t * 13 + seed) * .6 + Math.sin(t * 7.3) * .4);
  const open = clamp(ev[4] + flap * .8), smile = ev[3], my = hcy + 44 + (c.beard ? 2 : 0), mw = 22 * (1 - .2 * at) * (1 - ev[6] * .45);
  const mx = fcx + turn * 6;
  if (open > .06) {
    const p = P2(); p.moveTo(mx - mw, my - smile * 4); p.quadraticCurveTo(mx, my + smile * 10 - 2, mx + mw, my - smile * 4);
    p.quadraticCurveTo(mx, my + 8 + open * 26 + smile * 6, mx - mw, my - smile * 4); g.fillStyle = '#5A1E2A'; g.fill(p);
    g.save(); g.clip(p); g.fillStyle = '#E86A6A'; g.beginPath(); g.ellipse(mx, my + 8 + open * 22, mw * .7, 9, 0, 0, 6.3); g.fill(); g.restore();
  } else {
    g.strokeStyle = c.beard ? '#E9B8A6' : '#5A1E2A'; g.lineWidth = 5.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(mx - mw * .8, my - smile * 3); g.quadraticCurveTo(mx, my + smile * 12 + (ev[1] > .2 ? Math.sin(t * 3) * 1.5 : 0), mx + mw * .8, my - smile * 3); g.stroke();
  }
  // front hair
  if (c.style === 'bun') { const f = P2(); f.moveTo(hcx - R - 6, hcy - 4); f.bezierCurveTo(hcx - R, hcy - R - 20, hcx + R * .6, hcy - R - 26, hcx + R + 6, hcy - 10);
    f.bezierCurveTo(hcx + R * .4, hcy - R * .62, hcx + turn * 20 - 10, hcy - R * .5, hcx - R * .3, hcy - R * .55); f.quadraticCurveTo(hcx - R * .8, hcy - R * .3, hcx - R - 6, hcy - 4); fillPart(f, c.hair, '#120A08', hcy - R, hcy);
    g.strokeStyle = c.hairL; g.lineWidth = 4; g.lineCap = 'round'; g.globalAlpha = .7; for (const k of [-.5, 0, .45]) { g.beginPath(); g.arc(hcx + k * R + turn * 10, hcy - R * .7, 14, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } g.globalAlpha = 1; }
  if (c.style === 'bob') { const f = P2(); f.moveTo(hcx - R - 12, hcy + 20); f.bezierCurveTo(hcx - R - 10, hcy - R - 26, hcx + R + 10, hcy - R - 26, hcx + R + 12, hcy + 20);
    f.lineTo(hcx + R - 4, hcy + 18); f.bezierCurveTo(hcx + R - 8, hcy - R * .5, hcx + turn * 30, hcy - R * .62, hcx - R * .1 + turn * 20, hcy - R * .44); f.bezierCurveTo(hcx - R * .5, hcy - R * .3, hcx - R + 6, hcy - 10, hcx - R + 4, hcy + 18); f.closePath();
    fillPart(f, c.hair, '#1E1720', hcy - R, hcy + 20); g.strokeStyle = c.hairL; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(hcx - R * .3, hcy - R * .9); g.quadraticCurveTo(hcx - R * .7, hcy - R * .6, hcx - R * .86, hcy - R * .1); g.stroke(); }
  if (c.style === 'short') { const f = P2(); f.moveTo(hcx - R * hw - 2, hcy - 6); f.bezierCurveTo(hcx - R, hcy - R - 16, hcx + R, hcy - R - 16, hcx + R * hw + 2, hcy - 6);
    f.bezierCurveTo(hcx + R * .7, hcy - R * .55, hcx - R * .7, hcy - R * .55, hcx - R * hw - 2, hcy - 6); fillPart(f, c.hair, '#0C0806', hcy - R, hcy - 20); }
  g.restore();   // head tilt

  // near arm (and both arms when facing front) in front of the body, then the prop
  for (const A of [arms.armL, arms.armR]) if (A !== farArm) drawArm(A, false);
  const pr = P.prop;
  if (pr && PROPS[pr.type]) {
    const hand = pr.hand === 'L' ? arms.armL.hand : pr.hand === 'both' ? [(arms.armL.hand[0] + arms.armR.hand[0]) / 2, (arms.armL.hand[1] + arms.armR.hand[1]) / 2] : arms.armR.hand;
    g.save(); g.translate(hand[0] + (pr.dx ?? 0), hand[1] + (pr.dy ?? (pr.type === 'card' ? -78 : -30))); g.scale(pr.s ?? 1, pr.s ?? 1); PROPS[pr.type](c, pr); g.restore();
    // fingers over the prop
    if (pr.hand !== 'both') { const A = pr.hand === 'L' ? arms.armL : arms.armR; fillPart(circ(A.hand[0], A.hand[1], 17), c.skin, c.skinD, A.hand[1] - 17, A.hand[1] + 17); }
    else for (const A of [arms.armL, arms.armR]) fillPart(circ(A.hand[0], A.hand[1], 17), c.skin, c.skinD, A.hand[1] - 17, A.hand[1] + 17);
  }
  g.restore();
  const X = (P.x ?? 0), Y = (P.y ?? 0), k = s;
  const w = p => [X + p[0] * k, Y + (p[1] + bob) * k];
  return { head: w([hcx, hcy]), mouth: w([mx, my]), handL: w(arms.armL.hand), handR: w(arms.armR.hand), top: w([hcx, hcy - R - 40]) };
}
