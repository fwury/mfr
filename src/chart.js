// The body chart: which of the 23 body parts a point belongs to. No graphics.
export const REGIONS = [
  'head', 'face', 'neck', 'chest', 'abdomen', 'pelvis', 'back',
  'shoulderL', 'shoulderR', 'upperArmL', 'upperArmR', 'forearmL', 'forearmR', 'handL', 'handR',
  'thighL', 'thighR', 'kneeL', 'kneeR', 'shinL', 'shinR', 'footL', 'footR',
];
export const R = Object.fromEntries(REGIONS.map((r, i) => [r, i]));

/* ---------- the chart: which part of the body is this? ---------- */
// Arm landmarks on the chart (left side): shoulder, elbow, wrist, and unit directions between them.
export const SH = [0.168, 1.341, 0.015], EL = [0.313, 1.166, 0.013], WR = [0.431, 1.062, 0.176];
export const D1 = [0.638, -0.77, -0.009], D2 = [0.521, -0.459, 0.719], DE = [0.631, -0.669, 0.392];
export const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function regionOf(x, y, z) {
  const ax = Math.abs(x), s = x > 0 ? 0 : 1;
  if (y > 0.9 && ax > (y > 1.25 ? 0.145 : 0.15 + (1.25 - y) * 0.55)) {
    const at = (o, d) => (ax - o[0]) * d[0] + (y - o[1]) * d[1] + (z - o[2]) * d[2];
    return (at(WR, D2) > 0 ? 13 : at(EL, DE) > 0 ? 11 : at(SH, D1) > 0.06 ? 9 : 7) + s;
  }
  if (y > 1.47 - 0.55 * Math.max(0, z - 0.04)) return z > 0.065 && y < 1.625 ? 1 : 0;
  if (y > 1.37 && ax < 0.075) return 2;
  if (y > 0.95) {
    const d = y - 1.1; if (z < 0.026 - (d < 0 ? 1.85 : 1.05) * d * d) return 6;
    return y > 1.12 ? 3 : 4;
  }
  if (y > 0.79 + 0.5 * ax) return y > 0.93 ? 4 : 5;
  return (y > 0.51 ? 15 : y > 0.38 ? 17 : y > 0.085 ? 19 : 21) + s;
}
