// Why no two readings are ever quite the same. Pulse, breathing, blood pressure and oxygen wander slowly, pain and being moved push them up, and calm brings them down.
// Seeded by the patient, so the same call unfolds the same way. No graphics, so it can be tested on its own.
const wave = (t, seed, ...periods) => periods.reduce((n, s, i) => n + Math.sin((t / s) * Math.PI * 2 + seed * (i + 1.7)), 0) / periods.length;
/** How far each reading has wandered from the patient's underlying state right now. hr and rr are shares, the rest are in their own units. */
export function wander(p) {
  if (!p.plan) return { hr: 0, rr: 0, bp: 0, o2: 0 }; const t = p.time ?? 0, s = p.seed ?? 0, k = p.stir ?? 0;
  return { hr: 0.05 * wave(t, s, 37, 143, 590) + 0.13 * k, rr: 0.09 * wave(t, s + 2, 29, 111, 470) + 0.16 * k, bp: 5 * wave(t, s + 4, 83, 310, 900) + 9 * k, o2: 0.9 * wave(t, s + 6, 53, 210, 700) - 0.3 };
}
/** Something hurt, frightened or moved them. It wears off over a few minutes. */
export function stir(p, by) { if (p.plan && !p.arrest && p.loc !== 'U') p.stir = Math.max(0, Math.min(1, (p.stir ?? 0) + by)); }
export const settle = (p, dt) => { if (p.stir) p.stir *= Math.exp(-dt / 100); };
/** Someone spoke to them kindly, or breathed with them. */
export const soothe = (p) => { if (p.stir) p.stir *= 0.45; };
/** How long one breath takes compared with the last, and how deep it is. n: which breath it is. */
export const breathOf = (n, seed = 0) => { const r = (k) => { const x = Math.sin(n * 12.9898 + seed * 7.1 + k) * 43758.5453; return x - Math.floor(x) - 0.5; }; return { pace: 1 + 0.26 * r(1), depth: 1 + 0.3 * r(5) }; };
