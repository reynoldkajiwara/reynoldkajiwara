// The Long Way Down a Sentence: from a whole text to a single sound, five stops, then back out.
// One timeline in film seconds. Each level is drawn in screen space at rest; the dives nest one level inside the next one's ring.
const VO_AT = { a2: 0.9, a3: 7.2, b1: 13.0, b2: 19.55, c1: 25.7, d1: 33.6, e1: 43.0, f1: 50.2, f2: 55.9 };
const DUR = 59.7;
// dives: [t0, t1] and the ring each one goes through (screen space, at the moment of the dive)
const DV = [{ t0: 11.6, t1: 12.9 }, { t0: 24.4, t1: 25.6 }, { t0: 32.3, t1: 33.5 }, { t0: 41.4, t1: 42.9 }];
const LV = [0, 12.9, 25.6, 33.5, 42.9];         // when each level is at rest
const BACK = { t0: 50.0, t1: 51.8 };
const FIRES = [8.0, 21.2, 29.1, 38.2];            // the guide fires a sight line at the next stop              // pull back out through every ring
const v = id => VO_AT[id];

// ---------------- level 1: the whole text, a cover letter ----------------
const PG = { x: 160, y: 520, w: 760, h: 600 };
const STAGES = [
  { n: 1, label: 'Name the position', y: 610, bars: [520, 470] },
  { n: 2, label: 'Match your experience', y: 800, bars: [560, 600, 330] },
  { n: 3, label: 'Ask for an interview', y: 1010, bars: [500] },
];
// the first stage's two sentences end here: the gap between them is the first next stop
const GAP1 = [PG.x + 60 + 520 + 18, STAGES[0].y + 46];
function letter(t, o = {}) {
  el('rect', { width: W, height: H, fill: C.night });
  dotField(g(), 3, 70, (x, y) => x > PG.x - 40 && x < PG.x + PG.w + 40 && y > PG.y - 40 && y < PG.y + PG.h + 40, [C.n3, C.mist, C.n3]);
  const kp = o.still ? 1 : spr(t, 0.05, 11, 7.5);
  const G = g(null, { transform: `translate(0,${r1(140 * (1 - kp))})` });
  shaded(G, 'rect', { x: PG.x, y: PG.y, width: PG.w, height: PG.h, rx: 28 }, C.cream, C.creamD, 0, 14);
  // a folded corner and a heading bar
  el('rect', { x: PG.x + 60, y: PG.y + 34, width: 240, height: 16, rx: 8, fill: C.mist }, G);
  STAGES.forEach((s, i) => {
    const ks = o.still || o.stages ? 1 : backE(seg(t, v('a2') + 4.6 + i * 0.22, v('a2') + 4.9 + i * 0.22), 2);
    s.bars.forEach((w, j) => {
      const kb = o.still ? 1 : eo(seg(t, 0.35 + i * 0.12 + j * 0.05, 0.75 + i * 0.12 + j * 0.05));
      el('rect', { x: PG.x + 60, y: s.y + 34 + j * 40, width: r1(w * kb), height: 22, rx: 11, fill: C.mist }, G);
    });
    if (ks > 0.01) {
      const SG = g(G, { transform: `translate(${PG.x + 22},${s.y - 8}) scale(${ks.toFixed(3)})` });
      el('circle', { cx: 0, cy: 0, r: 26, fill: C.sun }, SG);
      text(SG, 0, 11, String(s.n), { 'font-size': 32, 'font-weight': 700, fill: C.night, 'text-anchor': 'middle', 'data-noread': 1 });
      wipeText(G, PG.x + 60, s.y + 4, s.label, { 'font-size': 34, 'font-weight': 600, fill: C.night }, o.still || o.stages ? 1 : eo(seg(t, v('a2') + 4.8 + i * 0.22, v('a2') + 5.2 + i * 0.22)), 46);
    }
  });
  // slang chips fly off the page during "no slang" (the entry's first draft opened "Hey" and called the job "awesome")
  if (!o.still && t > v('a3') + 2.5 && t < v('a3') + 4.5) {
    for (const [i, w, x0, y0] of [[0, 'Hey', 420, 735], [1, 'awesome', 470, 948]]) {
      const tt = t - (v('a3') + 2.5 + i * 0.25); if (tt < 0) continue;
      const k = backE(clamp(tt / 0.25), 2), out = clamp((tt - 1.35) / 0.5);
      const x = x0 + 260 * out, y = y0 - 80 * Math.sin(Math.PI * out * 0.8) + 520 * out * out;
      if (out < 1) chip(G, x, y, w, { k, fill: C.coral, shade: C.coralD, ink: C.cream, size: 36 });
    }
  }
  return G;
}

// ---------------- level 2: between sentences (cohesion) ----------------
const SENT = [
  { y: 560, words: ['Mele', 'wrote', 'a', 'cover', 'letter.'] },
  { y: 740, words: ['Then', 'she', 'read', 'it', 'again.'] },
  { y: 920, words: ['She', 'cut', 'the', 'unhelpful', 'lines.'] },
];
const SA = { 'font-size': 50, 'font-weight': 500, fill: C.night };
function rowLayout(words, x, A, gap) {
  const out = []; let cx = x;
  for (const w of words) { const ww = measure(w, A); out.push({ w, x: cx, ww, cx: cx + ww / 2 }); cx += ww + gap; }
  return out;
}
const SX = 110;
let SLAY = null;
function sLay() { if (!SLAY) SLAY = SENT.map(s => rowLayout(s.words, SX + 34, SA, 15)); return SLAY; }
function dottedArc(p, t, t0, A, B, h, col = C.sun) {
  if (t < t0) return;
  const P = u => { const m = [(A[0] + B[0]) / 2, Math.min(A[1], B[1]) - h]; const q = 1 - u; return [q * q * A[0] + 2 * q * u * m[0] + u * u * B[0], q * q * A[1] + 2 * q * u * m[1] + u * u * B[1]]; };
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]) + h, N = Math.max(6, Math.round(len / 20));
  for (let i = 0; i <= N; i++) { const k = backE(seg(t, t0 + i * 0.025, t0 + i * 0.025 + 0.2), 2.2); if (k <= 0.02) continue; const [x, y] = P(i / N); el('circle', { cx: r1(x), cy: r1(y), r: r1(5 * k), fill: col }, p); }
  const ka = backE(seg(t, t0 + N * 0.025, t0 + N * 0.025 + 0.25), 2);
  if (ka > 0.02) el('circle', { cx: r1(B[0]), cy: r1(B[1]), r: r1(9 * ka), fill: col }, p);
}
function cohesion(t, o = {}) {
  el('rect', { width: W, height: H, fill: C.night });
  dotField(g(), 5, 60, (x, y) => y > 470 && y < 1000, [C.n3, C.mist, C.n3]);
  const L = sLay(), G = g();
  const tB = v('b1'), tC = v('b2');
  SENT.forEach((s, i) => {
    const row = L[i], w = row[row.length - 1].x + row[row.length - 1].ww - SX + 34;
    const k = o.still ? 1 : spr(t, LV[1] - 0.2 + i * 0.12, 13, 8);
    const SG = g(G, { transform: `translate(0,${r1(60 * (1 - k))})` });
    shaded(SG, 'rect', { x: SX, y: s.y - 56, width: r1(w), height: 84, rx: 42 }, C.cream, C.creamD, 0, 12);
    row.forEach((wd, j) => {
      // connectors are marked as they are named
      const isConn = i === 1 && j === 0, kc = o.still ? 0 : eo(seg(t, tB + 4.6, tB + 4.9));
      if (isConn && kc > 0) el('rect', { x: r1(wd.x - 10), y: s.y - 46, width: r1(wd.ww + 20), height: 64, rx: 16, fill: C.sun }, SG);
      text(SG, r1(wd.x), s.y, wd.w, { ...SA, 'data-noread': 1 });
    });
  });
  if (!o.still) {
    const top = (i, j) => [L[i][j].cx, SENT[i].y - 60], bot = (i, j) => [L[i][j].cx, SENT[i].y + 34];
    // pronouns point back: she -> Mele, it -> letter; a repeated word: She -> she
    dottedArc(g(), t, tB + 3.5, top(1, 1), bot(0, 0), 40);
    dottedArc(g(), t, tB + 3.8, top(1, 3), bot(0, 4), 40);
    dottedArc(g(), t, tB + 5.4, top(2, 0), bot(1, 1), 40);
    tagLabel(g(), t, tB + 0.4, tC - 0.3, 110, 400, 'COHESION', 'The visible links');
    tagLabel(g(), t, tC + 0.3, DV[1].t0 + 0.2, 110, 400, 'COHERENCE', 'Making sense as a whole');
    // connectors dropped in where no logical link exists slide off again: they cannot create sense
    for (const [i, w, x0, y0] of [[0, 'Moreover,', 760, 640], [1, 'Therefore,', 720, 830]]) {
      const tt = t - (tC + 2.2 + i * 0.25); if (tt < 0 || tt > 2.4) continue;
      const k = backE(clamp(tt / 0.25), 2), out = clamp((tt - 1.9) / 0.5);
      chip(g(), x0 + 700 * out * out, y0 + 24 * Math.sin(tt * 9) * (1 - out) + 260 * out * out, w, { k, fill: C.coral, shade: C.coralD, ink: C.cream, size: 32 });
    }
  }
  return G;
}
// the next stop after cohesion: the third sentence
const RING2 = () => { const L = sLay(); return [L[2][2].cx, SENT[2].y - 14, 60]; };

// ---------------- level 3: one sentence (word classes) ----------------
const WC = [
  { w: 'She', c: 0, row: 0 }, { w: 'cut', c: 1, row: 0 }, { w: 'the', c: 0, row: 0 },
  { w: 'unhelpful', c: 1, row: 1 }, { w: 'lines.', c: 1, row: 1 },
];
const WA = { 'font-size': 92, 'font-weight': 600, fill: C.night };
let WLAY = null;
function wLay() {
  if (WLAY) return WLAY;
  const rows = [WC.filter(x => x.row === 0), WC.filter(x => x.row === 1)], gap = 40, out = [];
  rows.forEach((r, ri) => {
    const ws = r.map(x => measure(x.w, WA) + 40), tot = ws.reduce((a, b) => a + b, 0) + gap * (r.length - 1);
    let x = (W - tot) / 2;
    r.forEach((it, i) => { out.push({ ...it, x, bw: ws[i], cx: x + ws[i] / 2, y: ri === 0 ? 700 : 900 }); x += ws[i] + gap; });
  });
  return (WLAY = out);
}
function classes(t, o = {}) {
  el('rect', { width: W, height: H, fill: C.night });
  dotField(g(), 9, 60, (x, y) => y > 560 && y < 980, [C.n3, C.mist, C.n3]);
  const tc = v('c1'), G = g();
  wLay().forEach((it, i) => {
    const k = o.still ? 1 : spr(t, LV[2] - 0.15 + i * 0.08, 13, 8);
    const lift = o.still ? 0 : (it.c ? -34 * eio(seg(t, tc + 1.3, tc + 1.6)) : 0);
    const fk = o.still ? 0 : (it.c ? 0 : eio(seg(t, tc + 3.7, tc + 4.0)));
    const base = it.c ? C.mint : C.mist, shade = it.c ? C.mintD : '#7A80C2';
    const fill = it.c ? (o.still ? C.cream : (t >= tc + 1.3 ? base : C.cream)) : (fk > 0.5 ? C.sun : (o.still ? C.cream : (t >= tc + 3.7 ? C.sun : C.cream)));
    const sh = it.c ? (t >= tc + 1.3 && !o.still ? shade : C.creamD) : (t >= tc + 3.7 && !o.still ? C.sunD : C.creamD);
    const BG = g(G, { transform: `translate(0,${r1(80 * (1 - k) + lift)})` });
    shaded(BG, 'rect', { x: r1(it.x), y: it.y - 92, width: r1(it.bw), height: 124, rx: 30 }, fill, sh, 0, 14);
    text(BG, r1(it.cx), it.y, it.w, { ...WA, 'text-anchor': 'middle', 'data-noread': 1 });
  });
  if (!o.still) {
    tagLabel(g(), t, tc + 1.3, DV[2].t0 + 0.2, 90, 430, 'CONTENT WORDS', 'Carry the message', { tagFill: C.mint });
    tagLabel(g(), t, tc + 3.7, DV[2].t0 + 0.2, 1010, 1100, 'FUNCTION WORDS', 'Hold it together', { tagFill: C.sun, anchor: 'end' });
  }
}
const RING3 = () => { const it = wLay()[3]; return [it.cx, it.y - 30, 150]; };

// ---------------- level 4: one word (morphemes) ----------------
const MA = { 'font-size': 168, 'font-weight': 700, fill: C.cream };
const MORPH = [{ s: 'un', tag: 'PREFIX', sub: 'bound', col: C.coral }, { s: 'help', tag: 'ROOT', sub: 'free', col: C.mint }, { s: 'ful', tag: 'SUFFIX', sub: 'bound', col: C.coral }];
function morphLay(split) {
  const ws = MORPH.map(m => measure(m.s, MA)), gap = 70 * split, tot = ws.reduce((a, b) => a + b, 0) + gap * 2;
  let x = (W - tot) / 2; return MORPH.map((m, i) => { const o = { ...m, x, w: ws[i] }; x += ws[i] + gap; return o; });
}
const MY = 760;
function morphs(t, o = {}) {
  el('rect', { width: W, height: H, fill: C.night });
  dotField(g(), 13, 60, (x, y) => y > 560 && y < 1060, [C.n3, C.mist, C.n3]);
  const td = v('d1'), split = o.still ? 0 : eio(seg(t, td + 3.4, td + 3.9)), G = g();
  halo(G, W / 2, MY - 60, 300, 380);
  const lay = morphLay(split);
  lay.forEach((m, i) => {
    const kb = o.still ? 0 : backE(seg(t, td + 5.0 + i * 0.75, td + 5.3 + i * 0.75), 2);
    if (kb > 0.01) {
      shaded(G, 'rect', { x: r1(m.x - 18), y: MY - 150, width: r1(m.w + 36), height: 196, rx: 34 }, m.col, m.col === C.mint ? C.mintD : C.coralD, 0, 16);
    }
    text(G, r1(m.x), MY, m.s, { ...MA, fill: kb > 0.01 ? C.night : C.cream, 'data-noread': 1 });
    if (!o.still) {
      const tx = m.x + m.w / 2, tt = td + 5.0 + i * 0.75;
      wipeText(G, r1(tx), MY + 110, m.tag, { ...TAG, 'font-size': 24, fill: m.col, 'text-anchor': 'middle' }, eo(seg(t, tt, tt + 0.3)) * (1 - eio(seg(t, DV[3].t0, DV[3].t0 + 0.3))), 30);
      wipeText(G, r1(tx), MY + 160, m.sub, { ...LABEL, 'font-size': 36, 'text-anchor': 'middle' }, eo(seg(t, tt + 0.1, tt + 0.4)) * (1 - eio(seg(t, DV[3].t0, DV[3].t0 + 0.3))), 48);
    }
  });
  if (!o.still) tagLabel(g(), t, td + 0.8, DV[3].t0 + 0.2, 90, 430, 'MORPHEMES', 'Smallest units of meaning');
}
// the l inside "help"
const RING4 = () => { const m = morphLay(1)[1]; const xl = m.x + measure('he', MA) + measure('l', MA) / 2; return [xl, MY - 62, 64]; };

// ---------------- level 5: one sound (a phoneme) ----------------
const PY = 780;
function phoneme(t, o = {}) {
  el('rect', { width: W, height: H, fill: C.night });
  dotField(g(), 17, 70, (x, y) => Math.hypot(x - W / 2, y - PY) < 420, [C.n3, C.mist, C.sun]);
  const te = v('e1'), G = g();
  halo(G, W / 2, PY - 60, 230, 300);
  // /l/, and later the swap: light -> right
  const sw = o.still ? 0 : eio(seg(t, te + 5.75, te + 6.05)), pair = o.still ? 0 : eo(seg(t, te + 4.3, te + 4.6));
  const A = { 'font-size': 260, 'font-weight': 600, fill: C.cream, 'text-anchor': 'middle', 'data-noread': 1 };
  const big = sw < 0.5 ? '/l/' : '/r/', sy = Math.abs(Math.cos(Math.PI * sw));
  const BG = g(G, { transform: `translate(${W / 2},${PY - 60}) scale(1,${Math.max(0.02, sy).toFixed(3)}) translate(${-W / 2},${-(PY - 60)})` });
  const yb = PY + 20 - 110 * pair;
  text(BG, W / 2, yb, big, A);
  if (pair > 0.01) {
    const word = sw < 0.5 ? 'light' : 'right', WA2 = { 'font-size': 120, 'font-weight': 700, fill: C.cream, 'text-anchor': 'middle', 'data-noread': 1 };
    const WG = g(G, { 'clip-path': clipOf('rect', { x: 0, y: PY - 10, width: W, height: 260 }) });
    const tg = text(WG, W / 2, r1(PY + 200 + 160 * (1 - spr(t, te + 4.3, 14, 7.5))), '', WA2);
    tg.innerHTML = `<tspan fill="${C.sun}">${word[0]}</tspan>${word.slice(1)}`;
  }
  if (!o.still) {
    tagLabel(g(), t, te + 1.5, BACK.t0, 90, 430, 'PHONEME', 'A sound category');
    tagLabel(g(), t, te + 4.15, BACK.t0 + 0.1, 90, 1120, 'MINIMAL PAIR', 'Words one sound apart', { tagFill: C.sun });
  }
}

// ---------------- the end: back on the whole text, three problems at three levels ----------------
function finale(t) {
  letter(t, { still: true });
  const tf = v('f1'), G = g();
  const flags = [
    { at: tf + 0.1, x: 560, y: 830, text: 'missing article', tag: 'ONE SENTENCE', target: [PG.x + 60 + 300, 834 + 40] },
    { at: tf + 1.3, x: 560, y: 1010, text: 'dropped ending', tag: 'ONE WORD', target: [PG.x + 60 + 260, 1044] },
    { at: tf + 2.3, x: 560, y: 650, text: '“furthermore” everywhere', tag: 'WHOLE TEXT', target: [PG.x + 60 + 200, 644] },
  ];
  flags.forEach(f => {
    const k = backE(seg(t, f.at, f.at + 0.3), 2.2); if (k <= 0.01) return;
    el('circle', { cx: f.target[0], cy: f.target[1], r: r1(13 * k), fill: C.coral }, G);
    el('path', { d: `M${f.target[0]},${f.target[1]}L${r1(lerp(f.target[0], f.x - 10, eo(seg(t, f.at, f.at + 0.3))))},${f.y}`, stroke: C.coral, 'stroke-width': 4, 'stroke-linecap': 'round' }, G);
    const c = chip(G, f.x + measure(f.text, { 'font-size': 32, 'font-weight': 600 }) / 2 + 20, f.y, f.text, { k, fill: C.coral, shade: C.coralD, ink: C.cream, size: 32 });
  });
  // the bookend: the title comes back
  const A = { 'font-size': 96, 'font-weight': 700, fill: C.cream, 'letter-spacing': -1 };
  riseText(g(), 64, 330, 'The Long Way', A, t, v('f2') - 0.2);
  riseText(g(), 64, 436, 'Down a Sentence', A, t, v('f2') - 0.05);
}

// ---------------- the guide: one track in screen space ----------------
function guidePose(t) {
  const P = {};
  const keysX = [[0, 985], [11.0, 985], [12.9, 960], [24.0, 960], [25.6, 150], [31.8, 150], [33.5, 930], [41.0, 930], [42.9, 930], [49.8, 930], [51.8, 985]];
  const keysY = [[0, 1500], [0.9, 1095], [11.0, 1095], [12.9, 1090], [24.0, 1090], [25.6, 1110], [31.8, 1110], [33.5, 1080], [41.0, 1080], [42.9, 1060], [49.8, 1060], [51.8, 1095]];
  const x = kf(t, keysX) + 4 * Math.sin(t * 1.7), y = kf(t, keysY) + 7 * Math.sin(t * 2.3 + 0.5);
  // where it looks: at the stuff of each level, then at the next ring before each dive
  P.look = [kf(t, [[0, -0.5], [12.9, -0.6], [25.6, 0.7], [33.5, -0.7], [42.9, -0.7], [51.8, -0.7]]), kf(t, [[0, -0.6], [12.9, -0.7], [25.6, -0.6], [33.5, -0.6], [42.9, -0.6], [51.8, -0.6]])];
  // aiming: from just before each fire to the end of its dive, the lens looks straight at the next stop
  for (let i = 0; i < 4; i++) {
    const k = eio(seg(t, FIRES[i] - 0.7, FIRES[i] - 0.4)) * (1 - eio(seg(t, DV[i].t1, DV[i].t1 + 0.4)));
    if (k > 0) { const rg = RINGS[i](), dx = rg[0] - x, dy = rg[1] - y, n = Math.hypot(dx, dy) || 1; P.look = [lerp(P.look[0], dx / n, k), lerp(P.look[1], dy / n, k)]; }
  }
  const fires = FIRES;
  let zoom = 0, rec = 0;
  for (const f of fires) { zoom += spr(t, f - 0.35, 17, 6.5) * (1 - eio(seg(t, f + 0.9, f + 1.3))); rec += clamp((t - f) / 0.05) * (t > f + 0.05 ? Math.exp(-6 * (t - f - 0.05)) : 1) * (t > f ? 1 : 0); }
  P.zoom = zoom; P.wide = 0;
  for (const f of fires) P.wide += ebump(t, f + 0.75, f + 0.85, f + 1.0, f + 1.3);
  P.smile = ebump(t, 6.0, 6.2, 7.0, 7.2) + ebump(t, 17.8, 18.0, 19.0, 19.2) + ebump(t, 36.6, 36.8, 37.6, 37.8) + eio(seg(t, 57.2, 57.4));
  P.lid = Math.max(blink(t, 3.2), blink(t, 16.4), blink(t, 27.9), blink(t, 35.6), blink(t, 46.2), blink(t, 53.3), blink(t, 58.6));
  const land = [0.9, 12.9, 25.6, 33.5, 42.9, 51.8];
  let sq = 0; for (const l of land) sq += 0.1 * wob(t, l, 16, 7);
  for (const f of fires) sq += 0.1 * ebump(t, f - 0.45, f - 0.25, f - 0.05, f + 0.02) - 0.06 * wob(t, f, 18, 7);
  P.sq = sq;
  let flap = 0; for (const l of land) flap += 26 * wob(t, l - 0.4, 12, 3.5);
  for (const f of fires) flap -= 22 * wob(t, f, 14, 4);
  P.fl = flap + 4 * Math.sin(t * 2.4); P.fr = -flap + 4 * Math.sin(t * 2.4 + 1);
  P.bob = 8 * Math.sin(t * 2.3 + 0.5);
  P.rot = kf(t, [[0, 6], [11, 6], [12.9, 6], [24, 6], [25.6, -4], [33.5, 5], [42.9, 5], [51.4, 4]]);
  return { x: x - 12 * rec, y: y + 6 * rec, s: 200, P };
}

// ---------------- the corner instrument ----------------
const STOPS = [
  { name: 'whole text', glyph: (G, x, y, k, lit) => { el('rect', { x: r1(x - 10 * k), y: r1(y - 13 * k), width: r1(20 * k), height: r1(26 * k), rx: r1(4 * k), fill: lit ? C.cream : C.n3 }, G); } },
  { name: 'between sentences', glyph: (G, x, y, k, lit) => { for (const dy of [-6, 6]) el('rect', { x: r1(x - 13 * k), y: r1(y + (dy - 3.5) * k), width: r1(26 * k), height: r1(7 * k), rx: r1(3.5 * k), fill: lit ? C.cream : C.n3 }, G); } },
  { name: 'one sentence', glyph: (G, x, y, k, lit) => { el('rect', { x: r1(x - 14 * k), y: r1(y - 5 * k), width: r1(28 * k), height: r1(10 * k), rx: r1(5 * k), fill: lit ? C.mint : C.n3 }, G); } },
  { name: 'one word', glyph: (G, x, y, k, lit) => { el('rect', { x: r1(x - 10 * k), y: r1(y - 8 * k), width: r1(20 * k), height: r1(16 * k), rx: r1(5 * k), fill: lit ? C.coral : C.n3 }, G); } },
  { name: 'one sound', glyph: (G, x, y, k, lit) => { el('circle', { cx: r1(x), cy: r1(y), r: r1(7 * k), fill: lit ? C.sun : C.n3 }, G); el('circle', { cx: r1(x), cy: r1(y), r: r1(13 * k), fill: 'none', stroke: lit ? C.sun : C.n3, 'stroke-width': r1(2.5 * k) }, G); } },
];
function levelAt(t) {
  if (t >= BACK.t0) return 4 * (1 - eio(seg(t, BACK.t0, BACK.t1)));
  let c = 0; DV.forEach((d, i) => { c += eio(seg(t, d.t0, d.t1)); }); return c;
}
const changeAt = i => i === 0 ? (window.__back ? BACK.t1 - 0.2 : 0.6) : DV[i - 1].t1 - 0.3;

// ---------------- dispatch ----------------
const LEVELS = [letter, cohesion, classes, morphs, phoneme];
const RINGS = [() => [GAP1[0], GAP1[1], 46], RING2, RING3, RING4];
function drawLevel(i, t, still) { LEVELS[i](t, still ? { still: true, stages: true } : {}); }
function scene(t) {
  if (t < DV[0].t0) return letter(t);
  for (let i = 0; i < 4; i++) {
    if (t < DV[i].t1) {
      if (t < DV[i].t0) return LEVELS[i](t);
      return diveRing(t, DV[i].t0, DV[i].t1, () => LEVELS[i](DV[i].t0), RINGS[i](), () => LEVELS[i + 1](LV[i + 1]));
    }
    if (i < 3 && t < DV[i + 1].t0) return LEVELS[i + 1](t);
  }
  if (t < BACK.t0) return phoneme(t);
  if (t < BACK.t1) {   // back out through every ring, deepest first, each dive run backwards
    const u = seg(t, BACK.t0, BACK.t1) * 4, i = 3 - Math.min(3, Math.floor(u)), f = u - Math.floor(u);
    const d = DV[i], tt = lerp(d.t1, d.t0, Math.min(0.999, eio(f)));
    return diveRing(tt, d.t0, d.t1, () => LEVELS[i](d.t0), RINGS[i](), () => LEVELS[i + 1](LV[i + 1]));
  }
  return finale(t);
}
function sightAndRings(t) {
  const fires = FIRES, labels = ['Between sentences', 'One sentence', 'One word', 'One sound'];
  const anchors = [['end', 1010, 440], ['start', 90, 1090], ['end', 1010, 540], ['start', 90, 570]];
  for (let i = 0; i < 4; i++) {
    const f = fires[i], d = DV[i]; if (t < f || t >= d.t0 + 0.35) continue;
    const ring = RINGS[i](), O = guidePose(t), A = guideLens(O.x, O.y, O.s, O.P);
    if (t < d.t0 + 0.3) dotsAB(g(), t, f, f + 0.6, A, ring, ring[2] + 24, { d0: 0.34 * O.s, r: 4.2 * (1 - eio(seg(t, d.t0, d.t0 + 0.3))) });
    if (t < d.t0) { const [an, lx, ly] = anchors[i]; ringAt(g(), t, f + 0.62, ring[0], ring[1], ring[2], labels[i], lx, ly, an); }
    else { const [an, lx, ly] = anchors[i], ko = 1 - eio(seg(t, d.t0, d.t0 + 0.3)); wipeText(g(), lx, ly - 24, 'NEXT STOP', { ...TAG, fill: C.sun, 'text-anchor': an }, ko, 30); wipeText(g(), lx, ly + 20, labels[i], { ...LABEL, 'font-size': 36, 'text-anchor': an }, ko, 50); }
  }
}
function draw(t) {
  window.__back = t >= BACK.t0;
  scene(t);
  sightAndRings(t);
  // the opening title over the whole text
  if (t < 6) { const A = { 'font-size': 96, 'font-weight': 700, fill: C.cream, 'letter-spacing': -1 };
    riseText(g(), 64, 330, 'The Long Way', A, t, 0.3, 4.3); riseText(g(), 64, 436, 'Down a Sentence', A, t, 0.45, 4.35); }
  if (t >= 4.5 && t < DV[0].t0 + 0.2) {
    tagLabel(g(), t, 4.55, 7.85, 64, 430, 'GENRE', 'Shared purpose, expected stages');
    tagLabel(g(), t, 8.2, DV[0].t0 - 0.1, 64, 430, 'REGISTER', 'Full sentences, no slang');
  }
  const O = guidePose(t);
  guide(g(), O.x, O.y, O.s, O.P);
  instrument(g(), t, 0.4, 'ZOOM LEVEL', STOPS, levelAt, { changeAt });
  subtitles(g(), t);
}

// ---------------- sound and cue events ----------------
function events() {
  const ev = [], pan = x => clamp((x - W / 2) / (W / 2), -1, 1);
  ev.push({ t: 0.05, type: 'paper', pan: 0 });
  ev.push({ t: 0.3, type: 'word', pan: -0.5 }); ev.push({ t: 0.45, type: 'word', pan: -0.4 });
  ev.push({ t: 0.9, type: 'land', pan: -0.7 });
  for (let i = 0; i < 3; i++) ev.push({ t: v('a2') + 4.6 + i * 0.22, type: 'pop', pan: -0.6 });
  ev.push({ t: 5.3, type: 'wipe', d: 0.4, pan: -0.5 }); ev.push({ t: 7.7, type: 'wipe', d: 0.4, pan: -0.5 });
  ev.push({ t: v('a3') + 2.5, type: 'pop', pan: 0.4 }); ev.push({ t: v('a3') + 2.75, type: 'pop', pan: 0.4 });
  ev.push({ t: v('a3') + 3.85, type: 'toss', pan: 0.6 }); ev.push({ t: v('a3') + 4.1, type: 'toss', pan: 0.6 });
  FIRES.forEach((f, i) => {
    const O = guidePose(f + 0.3), A = guideLens(O.x, O.y, O.s, O.P), ring = RINGS[i]();
    ev.push({ t: f - 0.35, type: 'zoom', pan: pan(O.x) });
    ev.push({ t: f, type: 'fire', pan: pan(O.x) });
    dotEvents(ev, f, f + 0.6, A, ring, ring[2] + 24, { d0: 0.34 * O.s });
    ev.push({ t: f + 0.62, type: 'lock', pan: pan(ring[0]) });
    ev.push({ t: DV[i].t0, type: 'dive', d: DV[i].t1 - DV[i].t0 });
    ev.push({ t: DV[i].t1, type: 'arrive', pan: 0, i });
  });
  [0.9, 12.9, 25.6, 33.5, 42.9, 51.8].forEach(l => ev.push({ t: l, type: 'flap', pan: 0 }));
  [3.2, 16.4, 27.9, 35.6, 46.2, 53.3, 58.6].forEach(b => ev.push({ t: b, type: 'blink', pan: 0 }));
  // level 2: arcs, the connector, the dropped connectors
  [v('b1') + 3.5, v('b1') + 3.8, v('b1') + 5.4].forEach(a => ev.push({ t: a, type: 'arc', d: 0.4, pan: 0 }));
  ev.push({ t: v('b1') + 4.6, type: 'pop', pan: -0.5 });
  ev.push({ t: v('b1') + 0.4, type: 'wipe', d: 0.4, pan: -0.5 }); ev.push({ t: v('b2') + 0.3, type: 'wipe', d: 0.4, pan: -0.5 });
  ev.push({ t: v('b2') + 2.2, type: 'pop', pan: 0.4 }); ev.push({ t: v('b2') + 2.45, type: 'pop', pan: 0.3 });
  ev.push({ t: v('b2') + 4.1, type: 'toss', pan: 0.6 }); ev.push({ t: v('b2') + 4.35, type: 'toss', pan: 0.6 });
  // level 3
  ev.push({ t: v('c1') + 1.3, type: 'lift', pan: 0 }); ev.push({ t: v('c1') + 3.7, type: 'pop', pan: 0 });
  // level 4
  ev.push({ t: v('d1') + 3.4, type: 'split', pan: 0 });
  for (let i = 0; i < 3; i++) ev.push({ t: v('d1') + 5.0 + i * 0.75, type: 'pop', pan: -0.5 + 0.5 * i });
  // level 5
  ev.push({ t: v('e1') + 4.3, type: 'word', pan: 0 }); ev.push({ t: v('e1') + 5.75, type: 'flip', pan: 0 });
  // back out, and the finale
  ev.push({ t: BACK.t0, type: 'pull', d: BACK.t1 - BACK.t0 });
  [0.1, 1.3, 2.3].forEach((d, i) => ev.push({ t: v('f1') + d, type: 'flag', i, pan: 0.1 }));
  ev.push({ t: v('f2') - 0.2, type: 'word', pan: -0.5 }); ev.push({ t: v('f2') - 0.05, type: 'word', pan: -0.4 });
  return ev;
}

runFilm({ dur: DUR, starts: VO_AT, draw, events });
