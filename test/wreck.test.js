import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { wreckOf, placeWreck } from '../src/wreck.js'; import { INCIDENTS } from '../src/mci.js';
test('what caused each incident is drawn, on the ground, and blocks the way', () => {
  for (const kind of ['stand', 'tent', 'crash']) { assert.ok(INCIDENTS[kind]); for (const low of [false, true]) for (let seed = 1; seed < 6; seed++) { const w = wreckOf(kind, { seed, low }), box = new THREE.Box3().setFromObject(w.group); assert.ok(box.min.y > -0.25 && box.min.y < 0.05, `${kind} ${box.min.y}`); assert.ok(box.max.y > 1.2 && box.max.y < 3); assert.ok(w.solids.length); let t = 0; w.group.traverse((o) => { if (o.isMesh) { t += (o.geometry.index ?? o.geometry.attributes.position).count / 3; assert.ok(o.geometry.attributes.position.array.every(Number.isFinite)); } }); if (kind !== 'crash') assert.ok(t < 20000, `${kind} ${t}`); } }
  assert.equal(wreckOf('lightning'), null);
});
test('a wreck goes where there is room, never on the patient or across the way in', () => {
  const size = { hw: 3.8, hd: 3 }, wall = (x) => x > -2; assert.equal(placeWreck(size, () => false), null);
  const way = [0, 14], q = placeWreck(size, (x) => wall(x), [way]); assert.ok(q && q.x > 0); const c = Math.cos(q.yaw), s = Math.sin(q.yaw);
  for (let t = 0; t <= 1; t += 0.02) { const dx = way[0] * t - q.x, dz = way[1] * t - q.z; assert.ok(Math.abs(dx * c - dz * s) > size.hw + 0.8 || Math.abs(dx * s + dz * c) > size.hd + 0.8, `${t}`); }
});
