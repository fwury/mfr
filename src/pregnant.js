// The shape of late pregnancy. It is pressed into the body before clothes are fitted, so clothes, bandages and marks all follow it. Adults only: body.js never calls this for anyone under 18.
const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
/** P: the body's points, moved in place. C: the same points on the chart. k: 0 to 1, about 0.35 at 20 weeks and 1 at full term. */
export function carry(P, C, k) {
  k = Math.min(1, k); const mid = mix(0.970, 1.045, k), up = mix(0.075, 0.135, k), down = mix(0.080, 0.135, k), wide = mix(0.115, 0.150, k);
  for (let i = 0; i < C.length; i += 3) {
    const x = C[i], y = C[i + 1], z = C[i + 2]; if (Math.abs(x) > 0.2 || y < 0.84 || y > 1.24) continue; // not arms, legs or breasts
    const r = Math.hypot(x / wide, (y - mid) / (y > mid ? up : down)), f = r < 1 ? Math.pow(1 - r * r, 0.85) * ease(-0.035, 0.075, z) : 0; if (!f) continue;
    P[i] *= 1 + 0.10 * k * f; P[i + 1] -= 0.008 * k * f; P[i + 2] += 0.128 * Math.pow(k, 0.9) * f;
  }
}
