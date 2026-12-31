// The close-up: a slice through the tissue under your fingers, drawn the same way whether or not anything is wrong.
// It never carries words. It shows only what fingers would feel, so wounds and bruises stay on the body.
const W = 220, H = 178, TOP = 66, MID = W / 2;
const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };

// fat: thickness under the skin. give: how far it dents, 0 to 1. rise: the skin's own shape. bone: where the top of the bone is at x, or null.
const KIND = {
  skull: { fat: 5, give: 0.16, rise: (x) => 9 - ((x - MID) / 46) ** 2 * 3, bone: (x) => 17 + ((x - MID) / 46) ** 2 * 3 },
  temple: { fat: 5, give: 0.34, rise: () => 0, bone: (x) => 33 + 3 * Math.cos((x - MID) / 40) },
  rim: { fat: 5, give: 0.3, rise: (x) => 8 * bump(x, MID - 8, 34) - 6 * bump(x, W - 20, 50), bone: (x) => 24 - 8 * bump(x, MID - 8, 26) + 44 * clamp((x - MID - 14) / 40) },
  nose: { fat: 3, give: 0.12, rise: (x) => 24 * bump(x, MID, 40), bone: (x) => 40 - 31 * bump(x, MID, 32) },
  ridge: { fat: 7, give: 0.26, rise: (x) => 8 * bump(x, MID, 56), bone: (x) => 44 - 25 * bump(x, MID, 46) },
  jaw: { fat: 7, give: 0.28, rise: (x) => 5 * bump(x, MID, 70), bone: (x) => 24 + 5 * Math.cos(x / 9) * 0.35, deep: 34 },
  rod: { fat: 6, give: 0.36, rise: (x) => 11 * bump(x, MID, 30), bone: (x) => { const d = (x - MID) / 23; return Math.abs(d) < 1 ? 29 - 17 * Math.sqrt(1 - d * d) : null; }, round: [MID, 29, 23, 17] },
  ball: { fat: 9, give: 0.32, rise: (x) => 10 * bump(x, MID, 80), bone: (x) => 74 - Math.sqrt(Math.max(0, 74 ** 2 - (x - MID) ** 2)) * 0.62 + 12 },
  blade: { fat: 8, give: 0.36, rise: (x) => 6 * bump(x, MID - 20, 24), bone: (x) => 38 - 22 * bump(x, MID - 20, 15), deep: 13 },
  plate: { fat: 5, give: 0.15, rise: () => 0, bone: () => 17, deep: 22, moves: 1 },
  ribs: { fat: 6, give: 0.3, rise: (x) => 2.5 * Math.cos((x - MID) / 11), ovals: [58, 25, 20, 11], moves: 1.2 },
  belly: { fat: 17, give: 1, rise: (x) => 5 * bump(x, MID, 90), soft: 1, moves: 0.8 },
  crest: { fat: 12, give: 0.4, rise: () => 0, bone: (x) => 62 - 32 * bump(x, MID, 66) },
  spine: { fat: 6, give: 0.24, rise: (x) => 3.5 * Math.cos((x - MID) / 8.6), bone: (x) => 25 - 9 * Math.cos((x - MID) / 8.6), deep: 42, joints: 54, phase: 27, block: 1 },
  trachea: { fat: 4, give: 0.2, rise: (x) => 9 * bump(x, MID, 32), ring: 1 },
  thigh: { fat: 14, give: 0.72, rise: () => 0, bone: () => 72, deep: 22 }, deep: { fat: 11, give: 0.62, rise: () => 0, bone: () => 54, deep: 19 },
  shaft: { fat: 8, give: 0.45, rise: () => 0, bone: () => 34, deep: 16 }, shin: { fat: 4, give: 0.16, rise: () => 0, bone: () => 16, deep: 24 },
  small: { fat: 4, give: 0.22, rise: (x) => 2.5 * Math.cos((x - MID) / 7), bone: (x) => 18 - 3 * Math.cos((x - MID) / 7), deep: 19, joints: 44 },
};
const DEV = 27; // how far a pushed windpipe sits from the notch
const FINGERS = [MID - 27, MID, MID + 27];
/** How far the skin sinks: it stops where bone, a rib or the windpipe holds it up. Exported for the tests. */
export function dent(kind, press) { const k = KIND[kind]; return press * (6 + 34 * k.give); }
export const tissues = Object.keys(KIND);

/** A steady wobble for broken edges, the same every frame. */
const jag = (i) => ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 4.5;
/**
 * o: { tissue, press 0–1, breath, skin, glove, cloth, thick, slide (px the limb has moved past), time 0–1, signs, x }
 * signs are the ones in findings.js, or null when there's nothing wrong. x is where they sit along the slice.
 */
export function drawCloseup(g, o) {
  const k = KIND[o.tissue], s = o.slide ?? 0, h = o.signs ?? {}, X = o.x ?? MID, lift = (k.moves ?? 0) * 6 * (o.breath ?? 0);
  const tight = h.guard ? clamp(((o.time ?? 1) - 0.12) / 0.14) : 0, hard = h.firm ? 0.17 : 1 - 0.74 * tight; // firm from the start, or tightening under your hand
  const d = dent(o.tissue, o.press) * hard * (1 - 0.35 * (h.swell ?? 0) * bump(MID, X, 50)), broken = !!(h.step || h.rough || h.loose);
  const sunk = (x) => (h.flail ? 17 * (o.breath ?? 0) * smooth((92 - Math.abs(x - MID)) / 40) : 0); // a loose section goes in as the rest comes out
  const shape = (x) => TOP - k.rise(x + (h.dev ?? 0) * -DEV) - 14 * (h.swell ?? 0) * bump(x, X, 44) - lift + sunk(x) - (h.air ? 5 * h.air : 0) - (h.firm ? 4 : 0);
  const skin = (x) => shape(x) + d * Math.max(bump(x, FINGERS[0], 17), bump(x, FINGERS[1], 17), bump(x, FINGERS[2], 17), 0.86 * bump(x, MID, 40));
  const line = (f, from = -4, to = W + 4) => { for (let x = from; x <= to; x += 3) g.lineTo(x, f(x)); };
  const fill = (f, c) => { g.beginPath(); g.moveTo(-4, H + 4); line(f); g.lineTo(W + 4, H + 4); g.closePath(); g.fillStyle = c; g.fill(); };
  const squeeze = 1 - 0.3 * o.press, thick = k.fat + (h.air ? 9 * h.air : 0), fat = (x) => skin(x) + 5, flesh = (x) => fat(x) + thick * (x > MID - 50 && x < MID + 50 ? squeeze + (1 - squeeze) * Math.min(1, Math.abs(x - MID) / 50) : 1);
  g.clearRect(0, 0, W, H); g.save(); g.lineJoin = g.lineCap = 'round';
  fill(skin, o.skin); fill(fat, '#efcf86');
  if (h.air) { // pockets of air under the skin, pushed aside by your fingers
    g.lineWidth = 1; g.strokeStyle = 'rgba(150,110,40,.75)'; g.fillStyle = 'rgba(255,252,240,.95)';
    for (let i = 0; i < Math.round(46 * h.air); i++) { const x0 = ((i * 61.8) % (W + 10)) - 5, near = FINGERS.reduce((a, f) => (Math.abs(f - x0) < Math.abs(a - x0) ? f : a)), x = x0 + Math.sign(x0 - near || 1) * o.press * 12 * bump(x0, near, 16), y = fat(x) + 2.5 + ((i * 37) % 100) / 100 * Math.max(2, flesh(x) - fat(x) - 5), r = 1.3 + ((i * 53) % 10) / 6 * (1 - 0.35 * o.press); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }
  }
  fill(flesh, k.soft ? '#a9443c' : '#b0504a');
  g.save(); g.beginPath(); g.moveTo(-4, H + 4); line(flesh); g.lineTo(W + 4, H + 4); g.clip();
  g.strokeStyle = 'rgba(110,24,24,.28)'; g.lineWidth = 1.5; for (let i = 1; i < 9; i++) { g.beginPath(); for (let x = -4; x <= W + 4; x += 6) g.lineTo(x, flesh(x) + i * 11 + 1.6 * Math.sin((x + s) / 19 + i * 2)); g.stroke(); }
  g.restore();
  const bone = '#f1e8d2', edge = '#b7a27c', down = d * 0.12; // bone hardly moves under a finger
  const gap = 9 * (h.step ?? 0), shift = gap + 13 * (h.loose ?? 0) * o.press, grit = h.rough ? 1.4 * Math.sin((o.time ?? 0) * 90) * o.press : 0; // a loose piece gives way as you press
  g.strokeStyle = edge; g.lineWidth = 2; g.fillStyle = bone;
  if (k.soft) { // muscle wall, then bowel that moves out of the way
    const deep = 13 + (h.firm ? 9 : 10 * tight), wall = (x) => flesh(x) + deep;
    if (h.firm || tight) { g.save(); g.globalAlpha = h.firm ? 1 : tight; fill(flesh, '#8d2f2b'); g.restore(); } fill(wall, '#e3a596');
    g.save(); g.beginPath(); g.moveTo(-4, H + 4); line(wall); g.lineTo(W + 4, H + 4); g.clip(); g.strokeStyle = '#b96f64'; g.lineWidth = 2.5; const p = o.press * hard;
    for (let r = 0; r < 3; r++) for (let i = -1; i < 6; i++) { const x = i * 46 + (r % 2) * 23 + 6, y = wall(x) + 19 + r * 27 - 5 * p; g.beginPath(); g.ellipse(x, y, 24 + 2 * p, 15 - 3 * p * bump(x, MID, 50), 0.15 * (i % 2 ? 1 : -1), 0, 7); g.fillStyle = r % 2 ? '#d98f80' : '#e09c8c'; g.fill(); g.stroke(); }
    g.restore();
  } else if (k.ovals) {
    const [every, y, rx, ry] = k.ovals; fill((x) => TOP - lift + sunk(x) + y + 17, '#e8a9a4'); // lung lining behind them
    for (let x = MID % every - every; x < W + every; x += every) { const off = broken && Math.abs(x - X) < every / 2 ? shift : 0, at = TOP - lift + sunk(x) + y + down + off; g.beginPath(); g.ellipse(x, at, rx, ry, off ? 0.25 : 0, 0, 7); g.fillStyle = bone; g.fill(); g.stroke(); if (off && h.rough) { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + jag(i) + grit, at - ry + (i * ry) / 2.5); g.stroke(); } }
  } else if (k.ring) {
    const y = TOP + 32 + down, m0 = MID + (h.dev ?? 0) * DEV; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(MID + m * 62 + (h.dev ?? 0) * 11, y + 12, 27 - m * (h.dev ?? 0) * 6, 21, 0.3 * m, 0, 7); g.fillStyle = '#9a3f3b'; g.fill(); }
    g.beginPath(); g.arc(m0, y, 29, 0, 7); g.fillStyle = '#e9d9c6'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#d9cfae'; g.stroke(); g.lineWidth = 1.5; g.strokeStyle = edge; g.beginPath(); g.arc(m0, y, 32, 0, 7); g.stroke(); g.beginPath(); g.arc(m0, y + 1, 21, 0, 7); g.fillStyle = '#5b2422'; g.fill();
    for (const m of [-1, 1]) { g.beginPath(); g.arc(MID + m * 86, TOP + 24 - k.rise(MID + 86), 15, 0, 7); g.fillStyle = bone; g.fill(); g.stroke(); } // the ends of the collarbones: the notch between them is the midline
  } else if (k.round) {
    const [x, y, rx, ry] = k.round; g.beginPath(); g.ellipse(x + shift * 0.6, TOP + y + down + shift, rx, ry, 0, 0, 7); g.fill(); g.stroke(); if (h.rough) { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + jag(i) + grit, TOP + y + down + shift - ry + (i * ry) / 2.5); g.stroke(); }
  } else {
    const top = (x) => TOP + (k.bone(x) ?? 0) - (k.moves ? lift : 0) + down;
    /** One piece of bone from a to b. A rough end is torn instead of cut. */
    const part = (a, b, dy, torn = 0) => {
      const foot = (x) => (k.block ? TOP + 25 + down : top(x)) + (k.deep ?? H) + dy(x), end = (x, y0, y1) => { for (let i = 1; i < 7; i++) g.lineTo(x + jag(i + torn) + grit, y0 + ((y1 - y0) * i) / 7); };
      g.beginPath(); for (let x = a; x <= b; x += 3) g.lineTo(x, top(x) + dy(x)); if (torn > 0) end(b, top(b) + dy(b), foot(b)); for (let x = b; x >= a; x -= 3) g.lineTo(x, foot(x)); if (torn < 0) end(a, foot(a), top(a) + dy(a)); g.closePath(); g.fill(); g.stroke(); };
    if (broken) { const c = clamp(X, -60, W + 60), t = h.rough ? 1 : 0; part(-8, c - 2, () => 0, t); part(c + (h.rough ? 3 : 4), W + 8, (x) => shift * clamp(1 - (x - c) / 260), -t); }
    else if (k.joints) for (let x = -k.joints + ((MID + (k.phase ?? 0) - s) % k.joints); x < W + k.joints; x += k.joints) part(x + 2, x + k.joints - 3, () => 0);
    else part(-8, W + 8, () => 0);
    if (k.deep && !k.joints && k.deep < 30 && !broken) { g.save(); g.globalAlpha = 0.35; g.strokeStyle = '#c9a869'; g.lineWidth = 3; g.setLineDash([9, 15]); g.lineDashOffset = s; g.beginPath(); for (let x = -8; x < W + 8; x += 6) g.lineTo(x, top(x) + k.deep / 2); g.stroke(); g.restore(); }
  }
  const pile = o.cloth ? (o.thick ? 13 : 5) : 0;
  if (o.cloth) { g.beginPath(); line((x) => skin(x) - pile / 2 - 0.5); g.strokeStyle = o.cloth; g.lineWidth = pile; g.stroke(); g.beginPath(); line((x) => skin(x) - pile); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.stroke(); }
  for (const x of FINGERS) { // your fingertips, resting on the surface and sinking with it
    const y = skin(x) - pile - (1 - clamp(o.press * 6)) * 7; g.beginPath(); g.roundRect(x - 12, -30, 24, y + 30, [0, 0, 12, 12]); const c = g.createLinearGradient(x - 12, 0, x + 12, 0); c.addColorStop(0, 'rgba(0,0,0,.28)'); c.addColorStop(0.4, 'rgba(255,255,255,.12)'); c.addColorStop(1, 'rgba(0,0,0,.22)');
    g.fillStyle = o.glove; g.fill(); g.fillStyle = c; g.fill();
  }
  g.restore();
}
export const SIZE = [W, H];

/** What your fingers and eyes tell you about the skin: its colour, any sweat on it and on your fingers, and how warm it is against your hand. Never put into words.
 *  o: { skin, glove, wet, warmth (-1 cold to 1 burning), time (seconds since you touched it), mark (their own usual colour, for the edge) } */
export function drawSkin(g, o) {
  const t = o.time, on = smooth(t / 0.5), wet = o.wet, rnd = (i, k) => { const x = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return x - Math.floor(x); };
  g.clearRect(0, 0, W, H); g.fillStyle = o.skin; g.fillRect(0, 0, W, H);
  { const s = g.createRadialGradient(W * 0.35, H * 0.2, 8, W * 0.5, H * 0.5, W * 0.8); s.addColorStop(0, `rgba(255,255,255,${0.1 + 0.3 * wet})`); s.addColorStop(0.5, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(60,20,10,.2)'); g.fillStyle = s; g.fillRect(0, 0, W, H); }
  g.fillStyle = 'rgba(70,30,20,.13)'; for (let i = 0; i < 260; i++) { g.beginPath(); g.arc(rnd(i, 1) * W, rnd(i, 2) * H, 0.45 + 0.5 * rnd(i, 3), 0, 7); g.fill(); } // pores
  g.strokeStyle = 'rgba(70,30,20,.1)'; g.lineWidth = 1.3; for (const y of [0.24, 0.45]) { g.beginPath(); for (let x = 0; x <= W; x += 6) g.lineTo(x, H * y + 2.5 * Math.sin(x / 31 + y * 9)); g.stroke(); }
  const bead = (x, y, r, a = 1) => { g.fillStyle = `rgba(30,12,8,${0.28 * a})`; g.beginPath(); g.arc(x + r * 0.2, y + r * 0.3, r, 0, 7); g.fill(); g.fillStyle = `rgba(255,255,255,${0.2 * a})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = `rgba(255,255,255,${0.95 * a})`; g.beginPath(); g.arc(x - r * 0.33, y - r * 0.36, Math.max(0.7, r * 0.3), 0, 7); g.fill(); };
  const n = wet < 0.12 ? 0 : Math.round(12 + 70 * wet); for (let i = 0; i < n; i++) { const run = i % 9 === 0 && wet > 0.55, y = rnd(i, 5) * H + (run ? (t * (6 + 8 * rnd(i, 7))) % 40 : 0); if (run) { g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(rnd(i, 4) * W, y - 26); g.lineTo(rnd(i, 4) * W, y); g.stroke(); } bead(rnd(i, 4) * W, y, 1 + 2.7 * wet * rnd(i, 6)); }
  // two fingers, stroking slowly across
  const sway = 7 * Math.sin(t * 1.5) * on, y0 = H * (1.25 - 0.55 * on);
  for (const [k, dx] of [[0, -17], [1, 17]]) {
    const x = W * 0.5 + dx + sway, y = y0 + (k ? 0 : 5); g.fillStyle = 'rgba(50,18,8,.28)'; g.beginPath(); g.ellipse(x + 3, y + 6, 17, 21, 0, 0, 7); g.fill(); g.fillRect(x - 14, y + 6, 34, H);
    const c = g.createLinearGradient(x - 16, 0, x + 16, 0); g.fillStyle = o.glove; g.beginPath(); g.moveTo(x - 15, H + 9); g.lineTo(x - 15, y); g.arc(x, y, 15, Math.PI, 0); g.lineTo(x + 15, H + 9); g.closePath(); g.fill(); c.addColorStop(0, 'rgba(0,0,0,.3)'); c.addColorStop(0.35, 'rgba(255,255,255,.22)'); c.addColorStop(1, 'rgba(0,0,0,.32)'); g.fillStyle = c; g.fill();
    if (n) for (let i = 0; i < 9 * wet; i++) bead(x - 9 + 18 * rnd(i, 9 + k), y - 9 + 26 * rnd(i, 12 + k), 0.9 + 1.5 * rnd(i, 14), on); // it comes away on your fingers
  }
  // how warm it is against your own hand
  const bw = W - 28, u = clamp(0.5 + 0.5 * o.warmth * smooth(t / 2.2)); g.fillStyle = 'rgba(18,52,42,.9)'; g.fillRect(0, 0, W, 27); const b = g.createLinearGradient(14, 0, 14 + bw, 0); b.addColorStop(0, '#5fa8ff'); b.addColorStop(0.5, '#efe6d2'); b.addColorStop(1, '#ff6a35'); g.fillStyle = b; g.beginPath(); g.roundRect(14, 11, bw, 6, 3); g.fill();
  g.strokeStyle = 'rgba(18,52,42,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W / 2, 9); g.lineTo(W / 2, 19); g.stroke(); g.fillStyle = '#fff'; g.strokeStyle = '#12342a'; g.lineWidth = 2; g.beginPath(); g.arc(14 + bw * u, 14, 6.5, 0, 7); g.fill(); g.stroke();
}
