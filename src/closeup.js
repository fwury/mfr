// The close-up: a slice through the tissue under your fingers, drawn the same way whether or not anything is wrong.
// It never carries words. It shows only what fingers would feel, so wounds and bruises stay on the body.
const W = 220, H = 178, TOP = 66, MID = W / 2;
const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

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
const FINGERS = [MID - 27, MID, MID + 27];
/** How far the skin sinks: it stops where bone, a rib or the windpipe holds it up. Exported for the tests. */
export function dent(kind, press) { const k = KIND[kind]; return press * (6 + 34 * k.give); }
export const tissues = Object.keys(KIND);

/**
 * o: { tissue, press 0–1, breath, skin, glove, cloth, slide (px the limb has moved past), hurt: { x, broken } }
 * hurt is where an injury sits along the slice; broken shifts the bone, otherwise it's only swelling.
 */
export function drawCloseup(g, o) {
  const k = KIND[o.tissue], s = o.slide ?? 0, h = o.hurt, lift = (k.moves ?? 0) * 6 * (o.breath ?? 0), d = dent(o.tissue, o.press) * (h ? 1 - 0.35 * bump(MID, h.x, 50) : 1);
  const swell = (x) => (h ? 13 * bump(x, h.x, 44) : 0), shape = (x) => TOP - k.rise(x) - swell(x) - lift;
  const skin = (x) => shape(x) + d * Math.max(bump(x, FINGERS[0], 17), bump(x, FINGERS[1], 17), bump(x, FINGERS[2], 17), 0.86 * bump(x, MID, 40));
  const line = (f, from = -4, to = W + 4) => { for (let x = from; x <= to; x += 3) g.lineTo(x, f(x)); };
  const fill = (f, c) => { g.beginPath(); g.moveTo(-4, H + 4); line(f); g.lineTo(W + 4, H + 4); g.closePath(); g.fillStyle = c; g.fill(); };
  const squeeze = 1 - 0.3 * o.press, fat = (x) => skin(x) + 5, flesh = (x) => fat(x) + k.fat * (x > MID - 50 && x < MID + 50 ? squeeze + (1 - squeeze) * Math.min(1, Math.abs(x - MID) / 50) : 1);
  g.clearRect(0, 0, W, H); g.save(); g.lineJoin = g.lineCap = 'round';
  fill(skin, o.skin); fill(fat, '#efcf86'); fill(flesh, k.soft ? '#a9443c' : '#b0504a');
  g.save(); g.beginPath(); g.moveTo(-4, H + 4); line(flesh); g.lineTo(W + 4, H + 4); g.clip();
  g.strokeStyle = 'rgba(110,24,24,.28)'; g.lineWidth = 1.5; for (let i = 1; i < 9; i++) { g.beginPath(); for (let x = -4; x <= W + 4; x += 6) g.lineTo(x, flesh(x) + i * 11 + 1.6 * Math.sin((x + s) / 19 + i * 2)); g.stroke(); }
  g.fillStyle = 'rgba(255,235,190,.5)'; g.restore();
  const bone = '#f1e8d2', edge = '#b7a27c', down = d * 0.12; // bone hardly moves under a finger
  g.strokeStyle = edge; g.lineWidth = 2; g.fillStyle = bone;
  if (k.soft) { // muscle wall, then bowel that moves out of the way
    const wall = (x) => flesh(x) + 13; fill(wall, '#e3a596');
    g.save(); g.beginPath(); g.moveTo(-4, H + 4); line(wall); g.lineTo(W + 4, H + 4); g.clip(); g.strokeStyle = '#b96f64'; g.lineWidth = 2.5;
    for (let r = 0; r < 3; r++) for (let i = -1; i < 6; i++) { const x = i * 46 + (r % 2) * 23 + 6, y = wall(x) + 19 + r * 27 - 5 * o.press; g.beginPath(); g.ellipse(x, y, 24 + 2 * o.press, 15 - 3 * o.press * bump(x, MID, 50), 0.15 * (i % 2 ? 1 : -1), 0, 7); g.fillStyle = r % 2 ? '#d98f80' : '#e09c8c'; g.fill(); g.stroke(); }
    g.restore();
  } else if (k.ovals) {
    const [gap, y, rx, ry] = k.ovals; fill((x) => TOP - lift + y + 17, '#e8a9a4'); // lung lining behind them
    for (let x = MID % gap - gap; x < W + gap; x += gap) { const off = h?.broken && Math.abs(x - h.x) < gap / 2 ? 7 + 5 * o.press : 0; g.beginPath(); g.ellipse(x, TOP - lift + y + down + off, rx, ry, off ? 0.25 : 0, 0, 7); g.fillStyle = bone; g.fill(); g.stroke(); }
  } else if (k.ring) {
    const y = TOP + 32 + down; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(MID + m * 62, y + 12, 27, 21, 0.3 * m, 0, 7); g.fillStyle = '#9a3f3b'; g.fill(); }
    g.beginPath(); g.arc(MID, y, 29, 0, 7); g.fillStyle = '#e9d9c6'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#d9cfae'; g.stroke(); g.lineWidth = 1.5; g.strokeStyle = edge; g.beginPath(); g.arc(MID, y, 32, 0, 7); g.stroke(); g.beginPath(); g.arc(MID, y + 1, 21, 0, 7); g.fillStyle = '#5b2422'; g.fill();
  } else if (k.round) {
    const [x, y, rx, ry] = k.round, off = h?.broken ? 7 : 0; g.beginPath(); g.ellipse(x + off, TOP + y + down + off, rx, ry, 0, 0, 7); g.fill(); g.stroke();
  } else {
    const top = (x) => TOP + (k.bone(x) ?? 0) - (k.moves ? lift : 0) + down, part = (a, b, dy) => {
      g.beginPath(); for (let x = a; x <= b; x += 3) g.lineTo(x, top(x) + dy(x)); if (k.deep) for (let x = b; x >= a; x -= 3) g.lineTo(x, (k.block ? TOP + 25 + down : top(x)) + k.deep + dy(x)); else { g.lineTo(b, H + 6); g.lineTo(a, H + 6); } g.closePath(); g.fill(); g.stroke(); };
    if (h?.broken) { const c = clamp(h.x, -60, W + 60), shift = 9 + 5 * o.press; part(-8, c - 2, () => 0); part(c + 5, W + 8, (x) => shift * clamp(1 - (x - c) / 260)); }
    else if (k.joints) for (let x = -k.joints + ((MID + (k.phase ?? 0) - s) % k.joints); x < W + k.joints; x += k.joints) part(x + 2, x + k.joints - 3, () => 0);
    else part(-8, W + 8, () => 0);
    if (k.deep && !k.joints && k.deep < 30) { g.save(); g.globalAlpha = 0.35; g.strokeStyle = '#c9a869'; g.lineWidth = 3; g.setLineDash([9, 15]); g.lineDashOffset = s; g.beginPath(); for (let x = -8; x < W + 8; x += 6) g.lineTo(x, top(x) + k.deep / 2); g.stroke(); g.restore(); }
  }
  if (o.cloth) { g.beginPath(); line((x) => skin(x) - 3); g.strokeStyle = o.cloth; g.lineWidth = 5; g.stroke(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.stroke(); }
  for (const x of FINGERS) { // your fingertips, resting on the surface and sinking with it
    const y = skin(x) - (o.cloth ? 5 : 0) - (1 - clamp(o.press * 6)) * 7; g.beginPath(); g.roundRect(x - 12, -30, 24, y + 30, [0, 0, 12, 12]); const c = g.createLinearGradient(x - 12, 0, x + 12, 0); c.addColorStop(0, 'rgba(0,0,0,.28)'); c.addColorStop(0.4, 'rgba(255,255,255,.12)'); c.addColorStop(1, 'rgba(0,0,0,.22)');
    g.fillStyle = o.glove; g.fill(); g.fillStyle = c; g.fill();
  }
  g.restore();
}
export const SIZE = [W, H];
