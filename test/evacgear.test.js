import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { BOARD, COT, longBoard, kedFlat, stairChair, stretcher, headBlocks } from '../src/evacgear.js';
test('the evacuation gear is whole, stands on the ground, and is only a few things to draw', () => {
  for (const [f, high] of [[longBoard, 0.055], [kedFlat, 0.07], [stairChair, 1.1], [stretcher, 0.8]]) { const g = f(); let n = 0; g.traverse((o) => { if (o.isMesh) { n++; assert.ok(o.geometry.attributes.position.array.every(Number.isFinite)); } }); const b = new THREE.Box3().setFromObject(g); assert.ok(n > 1 && n < 12, `${f.name} ${n}`); assert.ok(b.min.y > -0.01 && b.min.y < 0.02, `${f.name} ${b.min.y}`); assert.ok(b.max.y < high, `${f.name} ${b.max.y}`); }
  const pillow = new THREE.Box3().setFromObject(stretcher().children.find((o) => o.material.color.getHexString() === 'f2f1ec')); assert.ok(pillow.max.y <= COT + BOARD.thick, 'a board lies flat over the pillow');
  assert.ok(headBlocks({ at: new THREE.Vector3(0, 0.15, -0.7), half: 0.08, brow: new THREE.Vector3(0, 0.25, -0.75), chin: null }).children.length > 2);
});
