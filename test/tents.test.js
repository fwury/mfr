import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
const ctx = new Proxy({}, { get: (t, k) => t[k] ?? (k === 'measureText' ? () => ({ width: 10 }) : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) }); globalThis.document ??= { createElement: () => ({ getContext: () => ctx, style: {} }) };
const { Build, parts } = await import('../src/kit.js'), { keepDry } = await import('../src/market.js');
const make = () => new Build({ low: true, rnd: () => 0.5 }), under = (q, x, z) => { const c = Math.cos(q.yaw ?? 0), s = Math.sin(q.yaw ?? 0), dx = x - q.x, dz = z - q.z; return Math.abs(dx * c - dz * s) <= q.hw && Math.abs(dx * s + dz * c) <= q.hd; };

test('a tent keeps rain off the ground under it, wherever it stands and however it is turned', () => {
  const b = make(); b.at(5, -3, 0.7, () => parts.tent(b, 4, 2)); const q = b.roofs[0], P = (x, z) => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(new THREE.Matrix4().makeRotationY(0.7).setPosition(5, 0, -3)); return [v.x, v.z]; };
  for (const [x, z] of [[0, 0], [1.9, 0.9], [-1.9, 0.9], [1.9, -0.9]]) assert.ok(under(q, ...P(x, z)), `dry at ${x}, ${z}`); for (const [x, z] of [[2.3, 0], [0, 1.3], [1.4, 1.6]]) assert.ok(!under(q, ...P(x, z)), `open at ${x}, ${z}`); assert.ok(q.y > 1.9 && q.y < 2.6);
});
test('a place keeps its own shelters first, and then the tents nearest to a patient spot', () => {
  const own = { x: 50, z: 50, hw: 1, hd: 1 }, b = make(), out = keepDry((b) => { for (const x of [30, 2, 12]) b.at(x, 0, 0, () => parts.stall(b, 'CIDER', '#b3322b')); return { covers: [own], spots: { a: [0, 0, 0], b: [14, 0, 0] } }; })(b);
  assert.equal(out.covers[0], own); assert.deepEqual(out.covers.slice(1).map((q) => Math.round(q.x)), [2, 12, 30]);
});
