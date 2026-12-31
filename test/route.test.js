import test from 'node:test';
import assert from 'node:assert/strict';
import { route, clear } from '../src/route.js';
const boxes = (...l) => (x, z) => !l.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
const walk = (a, b, free) => { const w = route(a, b, free); let p = a; for (const q of w) { assert.ok(clear(p, q, free), 'never through something'); p = q; } return p; };
test('it goes around a wall, and out of a corner', () => {
  const b = { x: 0, z: 0 }; let e = walk({ x: 0, z: 4 }, b, boxes([-2, 2, 1.5, 2])); assert.ok(Math.hypot(e.x, e.z) < 0.05);
  e = walk({ x: 0, z: 4 }, b, boxes([-2, 2, 2, 2.4], [-2, -1.6, 2, 6], [1.6, 2, 2, 5])); assert.ok(Math.hypot(e.x, e.z) < 0.05);
});
test('if there’s no room there, it gets as close as it can, and a closed room gives up quickly', () => {
  const e = walk({ x: 0, z: 4 }, { x: 0, z: 0 }, boxes([-0.5, 0.5, -0.5, 0.5])); assert.ok(Math.hypot(e.x, e.z) < 1);
  const t = performance.now(); route({ x: 0, z: 4 }, { x: 0, z: 0 }, boxes([-1, 1, 2.5, 2.9], [-1, 1, 5, 5.4], [-1.4, -1, 2.5, 5.4], [1, 1.4, 2.5, 5.4])); assert.ok(performance.now() - t < 200);
});
