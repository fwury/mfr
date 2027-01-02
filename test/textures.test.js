import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises';
// The encoder runs in a worker from its own text, so it must not lean on anything outside itself.
const src = await readFile(new URL('../src/textures.js', import.meta.url), 'utf8'), from = src.indexOf('function encoder()'), to = src.indexOf('\nconst pixels'), encode = new Function(`return (${src.slice(from, to)})()`)();
const five = (v, n) => [((v >> 11) * 255) / 31, (((v >> 5) & 63) * 255) / 63, ((v & 31) * 255) / 31], colour = (d, w, x, y) => { const o = ((y >> 2) * ((w + 3) >> 2) + (x >> 2)) * 8, a = five(d[o] | (d[o + 1] << 8)), b = five(d[o + 2] | (d[o + 3] << 8)), i = (d[o + 4 + (y & 3)] >> ((x & 3) * 2)) & 3; return a.map((v, k) => [v, b[k], (2 * v + b[k]) / 3, (v + 2 * b[k]) / 3][i]); };
const channel = (d, o, x, y) => { const hi = d[o], lo = d[o + 1]; let bits = 0n; for (let i = 0; i < 6; i++) bits |= BigInt(d[o + 2 + i]) << BigInt(i * 8); const c = Number((bits >> BigInt(((y & 3) * 4 + (x & 3)) * 3)) & 7n); return c === 0 ? hi : c === 1 ? lo : hi > lo ? ((8 - c) * hi + (c - 1) * lo) / 7 : hi; };
const ramp = (w, h, f) => { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set(f(x, y), (y * w + x) * 4); return d; };

test('colour blocks come back close to the picture, with a full set of smaller copies', () => {
  const w = 64, h = 32, s = ramp(w, h, (x, y) => [x * 4, 40 + y * 3, 200 - x * 2, 255]), m = encode(s, w, h, 'color'); assert.deepEqual(m.map((q) => [q.width, q.height]), [[64, 32], [32, 16], [16, 8], [8, 4], [4, 2], [2, 1], [1, 1]]); assert.equal(m[0].data.length, (w * h) / 2);
  let worst = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) colour(m[0].data, w, x, y).forEach((v, k) => (worst = Math.max(worst, Math.abs(v - s[(y * w + x) * 4 + k])))); assert.ok(worst < 14, `off by ${worst}`);
});
test('red and green of a normal map are kept finely', () => {
  const w = 16, h = 16, s = ramp(w, h, (x, y) => [100 + x * 3, 160 - y * 4, 255, 255]), m = encode(s, w, h, 'normal')[0]; assert.equal(m.data.length, w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const k of [0, 1]) { const v = channel(m.data, ((y >> 2) * 4 + (x >> 2)) * 16 + k * 8, x, y); assert.ok(Math.abs(v - s[(y * w + x) * 4 + k]) <= 2); }
});
test('leaves keep their cover in the smaller copies, and flat blocks are safe', () => {
  const w = 64, h = 64, s = ramp(w, h, (x, y) => [60, 120, 40, (x % 8 < 3 && y % 8 < 5) ? 255 : 0]), m = encode(s, w, h, 'cutout'); const share = (q) => { let n = 0; for (let y = 0; y < q.height; y++) for (let x = 0; x < q.width; x++) if (channel(q.data, ((y >> 2) * ((q.width + 3) >> 2) + (x >> 2)) * 16, x, y) > 115) n++; return n / q.width / q.height; }; const a = share(m[0]); for (const q of m.slice(1, 3)) assert.ok(share(q) > a * 0.6, `${q.width}: ${share(q)} of ${a}`);
  assert.ok(encode(ramp(8, 8, () => [9, 9, 9, 255]), 8, 8, 'color').every((q) => q.data.every(Number.isFinite)));
});
