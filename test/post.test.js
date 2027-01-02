import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
const ctx = new Proxy({}, { get: (t, k) => t[k] ?? (k === 'measureText' ? () => ({ width: 10 }) : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) }); globalThis.document ??= { createElement: () => ({ getContext: () => ctx, style: {} }) };
const { Build } = await import('../src/kit.js'), { firstAidTent, station, STATION } = await import('../src/post.js'), { share } = await import('../src/carried.js');
const SIX = ['aed', 'bag', 'board', 'chair', 'ked', 'oxygen'], inside = (b, x, z, r) => b.solids.some((q) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw), dx = x - q.x, dz = z - q.z; return Math.abs(dx * c - dz * s) < q.hw + r && Math.abs(dx * s + dz * c) < q.hd + r; });
const make = (fn, low) => { const b = new Build({ low, rnd: () => 0.5 }); fn(b); return b; }, tris = (b) => { let n = 0; b.finish().traverse((o) => { if (o.isMesh) n += (o.geometry.index ?? o.geometry.attributes.position).count / 3; }); return n; };
const KINDS = { tent: firstAidTent, indoors: (b) => station(b, { indoor: true }), outdoors: (b) => station(b) };

for (const [name, fn] of Object.entries(KINDS)) test(`${name}: all six things have a place you can walk up to`, () => {
  const b = make(fn), q = b.posts[0]; assert.deepEqual(Object.keys(q.slots).sort(), SIX); assert.ok(!inside(b, q.start.x, q.start.z, 0.35), 'room to start'); assert.ok(!inside(b, q.stand.x, q.stand.z, 0.3), 'room to stand');
  for (let t = 0; t <= 1; t += 0.05) assert.ok(!inside(b, q.start.x + (q.stand.x - q.start.x) * t, q.start.z + (q.stand.z - q.start.z) * t, 0.3), 'a clear way in');
  for (const [k, s] of Object.entries(q.slots)) { const f = [Math.sin(s.yaw), Math.cos(s.yaw)]; assert.ok([0.6, 0.75, 0.9].some((d) => !inside(b, s.x + f[0] * d, s.z + f[1] * d, 0.24)), `${k} within reach`); assert.ok(s.y >= 0 && s.y < 1.6); for (const [j, o] of Object.entries(q.slots)) if (j !== k) assert.ok(Math.hypot(s.x - o.x, s.y - o.y, s.z - o.z) > 0.3, `${k} and ${j} overlap`); }
});
test('the stations fit the space that is kept for them, and Low is much lighter', () => {
  for (const k of ['indoors', 'outdoors']) { const b = make(KINDS[k]); for (const q of b.solids) assert.ok(q.x - q.hw > STATION.left - 0.06 && q.x + q.hw < STATION.right + 0.06 && q.z - q.hd > STATION.back - 0.06 && q.z + q.hd < STATION.front + 0.06, k); }
  for (const k in KINDS) { const hi = tris(make(KINDS[k])), lo = tris(make(KINDS[k], true)); console.log(k, hi, lo); assert.ok(hi < 60000, `${k}: ${hi}`); assert.ok(lo < hi * 0.6, `${k}: ${lo} of ${hi}`); }
});
test('whoever brings things has a place for each, and the board and KED have their own', () => {
  for (let n = 1; n < 64; n++) { const list = SIX.filter((_, i) => n & (1 << i)), s = share(list), held = Object.values(s).filter(Boolean); assert.deepEqual(held.sort(), list); if (s.arm) assert.equal(s.L, null); }
});
