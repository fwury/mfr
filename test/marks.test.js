import { test, before } from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises'; import * as THREE from 'three';
import { MORE, FIRST, SIZE, LOOK, markNumber } from '../src/marks.js'; import { MARKS } from '../src/visible.js'; import { JOINTS, LOST } from '../src/limbs.js';
globalThis.fetch = async (u) => new Response(await readFile(new URL(`../${u}`, import.meta.url))); THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();
const { Human, loadLibrary, loadLook } = await import('../src/body.js'), { makePerson } = await import('../src/people.js'); before(() => loadLibrary('assets/people/'));
const build = async (age) => { const p = makePerson({ age }); await loadLook(p.look); return new Human({ person: p }); };

test('every mark has its own number, a size and a look', () => {
  const all = [...MARKS.slice(0, FIRST - 1), ...MORE], n = all.map((k) => markNumber(k, MARKS)); assert.equal(new Set(n).size, all.length); assert.ok(n.every((x) => x > 0)); assert.equal(markNumber('nonsense', MARKS), 0); assert.equal(markNumber('bone', MARKS), 17);
  for (const k of MORE) { assert.ok(SIZE[k] > 0, k); assert.ok(LOOK.includes(`t == ${markNumber(k, MARKS)}`), k); }
});
test('a healthy person has nothing wrong with them, before and after they are looked over', async () => { for (const age of [8, 40]) { const h = await build(age), ok = () => { for (const k of ['uLost', 'uKnee', 'uEyeA', 'uEyeB', 'uEyeC', 'uInj', 'uBruise', 'uMark', 'uFlail']) assert.deepEqual(h.u[k].value.toArray().map(Math.abs), h.u[k].value.toArray().map(() => 0), k); assert.ok(h.u.uMt.value.every((t) => Math.round(t.x) === 0)); }; ok(); h.setSeen({ marks: [] }, MARKS); h.u.uFlail.value.w || ok(); h.dispose(); } });
test('dislocated and missing limbs change the body, and go back when they are taken away', async () => {
  const h = await build(30), at = (n) => h.bone(n).position.toArray().join(), was = ['upperarm_l', 'lowerarm_r', 'middle_02_l'].map(at);
  h.setSeen({ marks: [], joints: JOINTS.map((j, i) => j + 'LR'[i % 2]), lost: LOST.map((l) => l + 'R'), eyeOut: 'L' }, MARKS); assert.notEqual(at('upperarm_l'), was[0]); assert.notEqual(at('lowerarm_r'), was[1]); assert.deepEqual(h.u.uLost.value.toArray(), [0, 1, 0, 1]); assert.ok(h.vis.stump && h.vis.eyeOut); assert.equal(h.u.uKnee.value.y, 1);
  h.setSeen({ marks: [] }, MARKS); assert.deepEqual(['upperarm_l', 'lowerarm_r', 'middle_02_l'].map(at), was); assert.equal(h.u.uLost.value.lengthSq() + h.u.uKnee.value.lengthSq() + h.u.uEyeC.value.lengthSq(), 0); assert.ok(!h.vis.stump && !h.vis.eyeOut); assert.equal(h.bone('hand_r').scale.x, 1); h.dispose();
});
test('partly severed and cramped limbs bend, and a lower leg can be gone', async () => {
  const h = await build(40); h.setSeen({ marks: [], partly: ['handL', 'footR'], lost: ['shinL'], cramp: 1, still: 'R', ankles: 0.8 }, MARKS); assert.deepEqual(h.u.uLost.value.toArray(), [-1, 0, 0, -1]); assert.deepEqual(h.u.uShin.value.toArray(), [1, 0]); assert.ok(h.twist.hand_l && h.twist.foot_r && h.twist.index_02_r); assert.deepEqual(h.u.uStill.value.toArray(), [0, 1]); assert.equal(h.u.uAnkle.value, 0.8);
  h.setSeen({ marks: [] }, MARKS); assert.deepEqual(h.twist, {}); assert.equal(h.u.uLost.value.lengthSq() + h.u.uShin.value.lengthSq() + h.u.uStill.value.lengthSq() + h.u.uAnkle.value, 0); h.dispose();
});
test('patients get a simpler mesh far off, but dressings are always cut from the full one', async () => {
  const { EYE } = await import('../src/body.js'), h = await build(35), n = () => h.skin.geometry.index.count; EYE.set(0, 1, 1); h.update(0.01); const full = n(); EYE.set(0, 1, 6); h.update(0.01); const mid = n(); EYE.set(0, 1, 20); h.update(0.01); assert.ok(full > mid && mid > n()); assert.ok(!h.lite);
  h.addPad('p', h.surface('forearmL'), { radius: 0.04 }); assert.equal(n(), full); EYE.set(0, 1.6, 0); h.dispose();
});
test('none of that is ever drawn on a child', async () => { for (const age of [3, 9, 17]) { const h = await build(age), was = h.bone('upperarm_l').position.toArray().join(); h.setSeen({ marks: [], joints: ['shoulderL'], lost: ['handL', 'footR'], eyeOut: 'R' }, MARKS); assert.equal(h.bone('upperarm_l').position.toArray().join(), was); assert.equal(h.u.uLost.value.lengthSq(), 0); assert.ok(!h.vis.stump && !h.vis.eyeOut); h.dispose(); } });
test('broken bones of the face make it uneven, go back, and never happen to a child', async () => {
  const at = (h) => h.skin.geometry.attributes.position.array.slice(), far = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);
  for (const kind of ['jawL', 'cheekR', 'noseL']) { const h = await build(40), was = at(h); h.setSeen({ marks: [], face: [kind] }, MARKS); const now = at(h); assert.ok(far(was, now) > 0.005 && far(was, now) < 0.02, kind); assert.ok(now.every(Number.isFinite)); h.setSeen({ marks: [] }, MARKS); assert.equal(far(was, at(h)), 0); h.dispose(); }
  const k = await build(9), was = at(k); k.setSeen({ marks: [], face: ['jawL', 'cheekR', 'noseL'] }, MARKS); assert.equal(far(was, at(k)), 0); k.dispose();
});

test('a necklace lies on the skin, moves aside and comes off, and no child has one', async () => {
  const h = await build(40), j = h.addNecklace({ metal: 'silver' }), A = h.skin.geometry.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(); assert.ok(j.inTheWay);
  for (const m of j.meshes) { const g = m.geometry.attributes, w = g.skinWeight; for (let i = 0; i < g.position.count; i += 23) { let near = 1; a.fromBufferAttribute(g.position, i); for (let v = 0; v < A.count; v++) near = Math.min(near, a.distanceTo(b.fromBufferAttribute(A, v))); assert.ok(near < 0.03, `${near}`); assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < 0.01); } }
  assert.equal(h.moveNecklace('aside'), true); assert.equal(j.inTheWay, false); assert.deepEqual(j.meshes.map((m) => m.visible), [false, true]); assert.equal(h.moveNecklace('nowhere'), false); assert.equal(h.moveNecklace('off'), true); assert.ok(j.meshes.every((m) => !m.visible)); assert.equal(h.moveNecklace('on'), false); h.dispose();
  for (const age of [4, 17]) { const c = await build(age); assert.equal(c.addNecklace(), null); assert.equal(c.moveNecklace('aside'), false); c.dispose(); }
});
test('a wheelchair stands on the ground, and its brake and foot plates move', async () => {
  const { createWheelchair } = await import('../src/wheelchair.js'); for (const low of [false, true]) { const c = createWheelchair({ low }), box = new THREE.Box3().setFromObject(c.group); assert.ok(box.min.y > -0.004 && box.min.y < 0.02, `${box.min.y}`); assert.ok(box.max.x - box.min.x < 0.75); c.plates = 'up'; c.brake = false; assert.equal(c.plates, 'up'); assert.equal(c.brake, false); c.dispose(); }
});

test('frost comes with being frozen solid, and goes again', async () => {
  const { seenFor } = await import('../src/visible.js'), { roll } = await import('../src/situations.js'), s = roll({ seed: 1, level: 'mfr', want: { condition: 'frozen', event: false } }); assert.equal(seenFor(s).frost, 1); assert.ok(!seenFor(roll({ seed: 1, level: 'mfr', want: { condition: 'faint', event: false } })).frost);
  const h = await build(40); assert.equal(h.u.uFrost.value, 0); h.setSeen({ marks: [], frost: 1 }, MARKS); assert.equal(h.u.uFrost.value, 1); h.setSeen({ marks: [] }, MARKS); assert.equal(h.u.uFrost.value, 0); h.dispose();
});
