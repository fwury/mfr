// Short hair grown from the scalp: thin layers of fine strands, one above the other, each cut shorter here and longer there. No pictures and no downloads.
// Each cut: top, side: length in metres; fade: how high the short sides reach on the chart (crown 1.70, top of the ear about 1.59); lean: how far the hair lies over; way: which way it is combed; curl: how tight, 0 to 1; size: how thick one lock is, in metres.
export const CUTS = {
  crew: { top: 0.013, side: 0.0045, fade: [1.60, 1.665], lean: 0.5, way: [0, -0.1, 1], size: 0.0009 },
  crop: { top: 0.024, side: 0.0075, fade: [1.60, 1.655], lean: 1.0, way: [0.15, -0.2, 1], size: 0.0010 },
  fade: { top: 0.027, side: 0.003, fade: [1.615, 1.66], lean: 0.75, way: [0.25, 0.1, -1], size: 0.0010 },
  side_part: { top: 0.030, side: 0.011, fade: [1.585, 1.65], lean: 1.25, way: [1, -0.15, 0.25], part: 0.032, size: 0.0010 },
  pixie: { top: 0.034, side: 0.017, fade: [1.57, 1.65], lean: 1.3, way: [0.7, -0.35, 0.8], size: 0.0011 },
  curls: { top: 0.036, side: 0.018, fade: [1.575, 1.65], lean: 0.5, way: [0, -0.2, 0.6], curl: 0.9, size: 0.0042 },
  curly_fade: { top: 0.036, side: 0.0035, fade: [1.62, 1.66], lean: 0.25, way: [0, 0, 0.5], curl: 1, size: 0.0036 },
  coils: { top: 0.019, side: 0.011, fade: [1.58, 1.65], lean: 0, way: [0, 0, 1], curl: 1, size: 0.0026 },
  round_afro: { top: 0.050, side: 0.042, fade: [1.56, 1.64], lean: 0, way: [0, 0, 1], curl: 1, size: 0.0034 },
};
/** Beards, grown the same way. cheek: how high they reach there; lip: with a moustache or not; jaw: with a beard or not. */
export const BEARDS = {
  short_beard: { len: 0.0085, size: 0.0009, lip: 1, jaw: 1, curl: 0.25 }, full_beard: { len: 0.026, size: 0.0011, lip: 1, jaw: 1, curl: 0.35 }, moustache: { len: 0.0085, size: 0.0009, lip: 1, jaw: 0, curl: 0.05 }, goatee: { len: 0.011, size: 0.0009, lip: 1, jaw: 0.5, curl: 0.2 },
};
const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How thick the hair stands at a place on the head: 0 outside the hairline, 1 well inside it. It starts where the stubble painted on the skin has fully grown in, so the edge is soft. */
export function thick([x, y, z]) {
  const a = Math.abs(x), line = 1.462 + 0.155 * ease(-0.02, 0.095, z) - 0.034 * ease(0.042, 0.072, a) * ease(-0.035, 0.015, z); return ease(line + 0.004, line + 0.044, y) * (1 - ease(0.074, 0.080, a) * ease(1.588, 1.578, y));
}
/** The hair at a place on the head: how long it is, and which way it lies, before it is laid along the scalp. */
export function grow(cut, [x, y, z]) {
  const c = CUTS[cut], a = Math.abs(x), line = 1.462 + 0.155 * ease(-0.02, 0.095, z) - 0.034 * ease(0.042, 0.072, a) * ease(-0.035, 0.015, z), up = ease(...c.fade, y), len = (c.side + (c.top - c.side) * up) * (0.10 + 0.90 * ease(0.004, 0.046 + 0.034 * ease(0.03, 0.08, z), y - line)); let way = c.way;
  if (c.part != null) way = x > c.part ? [0.5, -0.8, 0.2] : [-c.way[0], c.way[1], c.way[2]]; // combed away from the parting
  const fall = [x * 6, -0.9, (z - 0.02) * 4 - 0.35]; if (c.way[2] > 0 && !c.curl) way = way.map((v, j) => (j === 2 ? v * (1 - 0.55 * ease(0.05, 0.10, z)) : j === 0 ? v + Math.sign(x || 1) * 0.5 * ease(0.06, 0.1, z) : v)); // the front doesn't jut out like the peak of a cap
  return { len, way: way.map((v, j) => v * up + fall[j] * (1 - up)), lean: c.lean * (0.45 + 0.55 * up) + 0.5 * (1 - up) * (c.curl ? 0.2 : 1) };
}
/** How thick a beard stands at a place on the face. The lips stay clear. */
export function bearded(kind, [x, y, z]) {
  const b = BEARDS[kind], a = Math.abs(x); if (z < 0.02 || y > 1.57 || y < 1.40) return 0;
  const lips = Math.hypot(a / 0.029, (y - 1.4815) / (y > 1.4815 ? 0.0095 : 0.0115)), clear = ease(0.95, 1.2, lips), top = y > 1.4815 && a < 0.033 && z > 0.1 ? b.lip * ease(1.5095, 1.5035, y + 0.6 * Math.max(0, a - 0.010)) * ease(0.033, 0.026, a) * ease(0.166, 0.160, z) : 0; /* not on the nose */
  const high = 1.486 + 0.072 * ease(0.112, 0.046, z), low = 1.424 + 0.036 * ease(0.105, 0.04, z), jaw = ease(high + 0.006, high - 0.008, y) * ease(low - 0.006, low + 0.008, y) * ease(0.030, 0.046, z) * ease(0.078, 0.073, a) * (b.jaw === 1 ? 1 : b.jaw * 2 * ease(0.034, 0.024, a) * ease(0.105, 0.122, z)); return Math.max(top, jaw) * clear;
}
export function growBeard(kind, [x, y, z]) { const b = BEARDS[kind], chin = ease(0.06, 0.13, z), up = y > 1.49; return { len: b.len * (up ? Math.min(1, 0.006 / b.len) : 0.45 + 0.55 * chin), way: up ? [x > 0 ? 1 : -1, -0.5, 0] : [x * 2, -1, 0.15], lean: up ? 1.1 : 1 }; }
/** bearded() again for the shader, so the outline is exact however simple the mesh. Keep the two the same. */
export const GLSL_BEARD = `float bearded(vec3 p, float lip, float jaw, float w) { // w: how far the stubble round it reaches
  float a = abs(p.x), y = p.y, z = p.z; if (z < 0.02 || y > 1.57 || y < 1.40) return 0.0; float clear = smoothstep(0.95, 1.2, length(vec2(a / 0.029, (y - 1.4815) / (y > 1.4815 ? 0.0095 : 0.0115))));
  float top = y > 1.4815 && a < 0.033 + 0.3 * w && z > 0.1 ? lip * smoothstep(1.5095 + 0.5 * w, 1.5035, y + 0.6 * max(0.0, a - 0.010)) * smoothstep(0.033 + 0.3 * w, 0.026, a) * smoothstep(0.166, 0.160, z) : 0.0;
  float high = 1.486 + 0.072 * smoothstep(0.112, 0.046, z), low = 1.424 + 0.036 * smoothstep(0.105, 0.04, z), j = smoothstep(high + 0.006 + w, high - 0.008, y) * smoothstep(low - 0.006 - w, low + 0.008, y) * smoothstep(0.030, 0.046, z) * smoothstep(0.078, 0.073, a) * (jaw > 0.9 ? 1.0 : jaw * 2.0 * smoothstep(0.034 + 0.6 * w, 0.024, a) * smoothstep(0.105, 0.122, z));
  return max(top, j) * clear; }`;
