// How skin looks in shock, on every skin tone. Written for the skin shader in body.js: it needs c (colour so far), p (chart point), ax, face, lip and tips, and sets gWet and gH.
// Light skin turns waxy and loses its pink. Dark skin turns ashen grey. In both, the lips, eyelids and nail beds lose their red, which is where it shows most.
export const PALLOR = `
    if (uPale > 0.001) {
      float g = luma(c), deep = 1.0 - smoothstep(0.07, 0.30, g), k = smoothstep(0.0, 1.0, uPale) * 0.35 + uPale * 0.65;
      vec3 waxy = vec3(g) * vec3(1.09, 1.025, 0.92) * 1.10 + vec3(0.035, 0.033, 0.026), ashen = vec3(g) * vec3(1.09, 1.0, 0.91) * 1.30 + vec3(0.032, 0.030, 0.028);
      c = mix(c, mix(waxy, ashen, deep), k * mix(0.74, 0.76, deep));
      float under = exp(-(pow((ax - 0.031) / 0.019, 2.0) + pow((p.y - 1.532) / 0.0075, 2.0))) * face; // shadows under the eyes
      c = mix(c, c * vec3(0.74, 0.72, 0.76), under * k * 0.75);
      float mouth = exp(-pow(pow(p.x / 0.027, 2.0) + pow((p.y - 1.4765) / 0.0165, 2.0), 2.0)) * smoothstep(0.122, 0.136, p.z), beds = max(max(lip, mouth * smoothstep(0.02, 0.10, (c.r - c.g) / max(0.02, c.r) - 0.10)), 0.8 * smoothstep(0.452, 0.474, ax) * step(0.9, p.y)); g = luma(c); // lips and nail beds: no red left at all
      c = mix(c, mix(vec3(g) * vec3(1.17, 0.98, 0.85), vec3(g) * vec3(1.10, 0.98, 0.93) + vec3(0.036, 0.031, 0.029), deep), beds * min(1.0, k * 1.15) * 0.94);
    }`;
/** Cold sweat: a sheen, then beads on the forehead, lip, temples, neck and chest. uWet from 0 to 1. */
export const SWEAT = `
    if (uWet > 0.02) {
      float px = length(fwidth(p)), show = 1.0 - smoothstep(0.0004, 0.0008, px); // too far off to see single beads: only the sheen is left
      float where = max(max(smoothstep(1.555, 1.575, p.y) * face, face * 0.45), max(exp(-pow((p.y - 1.4955) / 0.006, 2.0)) * face * step(ax, 0.022), smoothstep(1.16, 1.32, p.y) * step(ax, 0.17) * step(0.0, p.z) * 0.5)); where = max(where, 0.12);
      if (show > 0.0) for (int s = 0; s < 2; s++) {
        float cell = s == 0 ? 0.0040 : 0.0024; vec3 q = p / cell + float(s) * 11.3, id = floor(q); float z = h31(id + 5.0), r = 0.16 + 0.24 * h31(id + 9.0); vec3 o = q - id - 0.5 - 0.42 * (vec3(h31(id + 1.0), h31(id + 2.0), h31(id + 3.0)) - 0.5);
        float d = length(o) / r, on = step(1.0 - uWet * where * 0.85, z) * show, b = on * (1.0 - smoothstep(0.75, 1.0, d)); gH += b * cell * r * 0.32 * sqrt(max(0.0, 1.0 - d * d)); gWet = max(gWet, b); c *= 1.0 - 0.34 * on * smoothstep(0.55, 0.95, d) * (1.0 - smoothstep(1.0, 1.4, d)); c *= 1.0 + 0.10 * b; // a dark rim and a lighter middle, so beads show under an even grey or snowy sky too
      }
      gWet = max(gWet, uWet * where * 0.36);
    }`;
