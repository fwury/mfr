import { test } from 'node:test'; import assert from 'node:assert/strict'; import { restOn, BEAM } from '../src/heavy.js';
test('a leaning beam rests on the highest point under it and sinks into nothing', () => {
  const run = 2.15, over = 0.55, body = [[0, 0.10, 0], [-0.25, 0.16, 0.03], [0.3, 0.12, -0.05], [0, 0.9, 0.5], [2.1, 0.4, 0]];
  for (const way of [1, -1]) for (const yaw of [0, 0.12, 2]) { const c = Math.cos(yaw), s = Math.sin(yaw), at = { x: 3, y: 0.1, z: -2 }, pts = body.map(([a, y, b]) => ({ x: at.x + a * way * c + b * s, y, z: at.z - a * way * s + b * c })), top = restOn((f) => pts.forEach(f), at, { yaw, way, run, over }), tan = Math.tan(Math.asin(top / run));
    const gaps = body.slice(0, 3).map(([a, y]) => (run - a) * tan - y); assert.ok(Math.min(...gaps) > -0.0125 && Math.min(...gaps) < -0.011, gaps.join()); assert.ok(Math.abs(body[3][2]) > BEAM.thick / 2); } // the last two are beside it, and at its far end
});
