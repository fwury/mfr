import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync } from 'node:fs';
import { SKIES } from '../src/skydata.js'; import { skyOf } from '../src/sky.js'; import { fill } from '../src/light.js';
const at = (sh, x, y, z) => { const B = [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)]; return sh.reduce((s, c, i) => s + c[1] * B[i], 0); };
test('every sky has its picture, a sun above the horizon and a light of one on level ground', () => {
  for (const [k, s] of Object.entries(SKIES)) { assert.ok(existsSync(`assets/skies/${k}.jpg`), k); assert.ok(s.sun[1] > 0.02, k); const up = [0, 1, 2].map((c) => at(s.sh.map((v) => [0, v[c], 0]), 0, 1, 0)), L = up[0] * 0.2126 + up[1] * 0.7152 + up[2] * 0.0722; assert.ok(Math.abs(L - 1) < 0.06, `${k} ${L}`); }
});
test('every time and weather has a sky, and the sun stands where the turned picture shows it', () => {
  for (const t of ['morning', 'day', 'evening', 'night']) for (const w of ['clear', 'cloudy', 'rain', 'snow']) for (const rural of [false, true]) { const k = skyOf(t, w, 1.1, { rural, pick: 0.7 }); assert.ok(SKIES[k.name] && k.up > 0 && k.expose > 0, t + w); assert.ok(Math.abs(k.dir.length() - 1) < 1e-3); if (k.s.sun[1] > 0.16) { const a = Math.atan2(k.dir.z, k.dir.x) + 1.1, b = Math.atan2(k.s.sun[2], k.s.sun[0]); assert.ok(Math.abs(Math.sin(a - b)) < 1e-3, t + w); } }
});
test('turning the light of a sky is the same as turning what it falls on', () => {
  const sh = SKIES.golden.sh, q = 0.9, out = fill(sh, 1, q, 0); for (const [x, y, z] of [[1, 0, 0], [0, 0, 1], [0.6, 0.64, 0.48], [-0.36, -0.8, 0.48], [0, 1, 0]]) { const c = Math.cos(q), s = Math.sin(q); assert.ok(Math.abs(at(out, x, y, z) - at(sh, x * c - z * s, y, z * c + x * s)) < 1e-3, [x, y, z].join()); }
});
