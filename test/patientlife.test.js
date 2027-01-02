import { test, before } from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises'; import * as THREE from 'three';
globalThis.fetch = async (u) => new Response(await readFile(new URL(`../${u}`, import.meta.url))); THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();
const { Human, loadLibrary, loadLook } = await import('../src/body.js'), { makePerson } = await import('../src/people.js'); before(() => loadLibrary('assets/people/'));
const DT = 1 / 30, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), build = async (pose = 'supine', age = 34) => { const person = makePerson({ age, role: 'patient' }); await loadLook(person.look); const h = new Human({ person, pose }); run(h, 2); return h; }, run = (h, s, f) => { for (let t = 0; t < s; t += DT) { h.update(DT); f?.(); } }, all = (h) => h.bones.map((b) => b.quaternion.clone()), moved = (a, b) => Math.max(...a.map((q, i) => q.angleTo(b[i])));

test('with no mind, or eyes shut, a patient does not move at all', async () => {
  const h = await build(), was = all(h); run(h, 4); assert.ok(moved(was, all(h)) < 1e-3); h.lidTarget = 1; h.mind = { awake: 1, pain: 1, sore: [0.05, 1.03, 0.14], hand: 'L', look: V(1, 1, 0) }; run(h, 6); assert.ok(moved(was, all(h)) < 0.01, 'unresponsive people lie still'); assert.ok((h.mindful?.wince ?? 0) < 0.01);
  h.lidTarget = 0; run(h, 3); assert.ok(moved(was, all(h)) > 0.3); h.mind = null; run(h, 8); assert.ok(moved(was, all(h)) < 0.02, 'and everything goes back'); h.dispose();
});
test('the hand lies on what hurts, and only that hand', async () => {
  for (const [pose, sore, hand] of [['supine', [0.05, 1.03, 0.14], 'R'], ['supine', [0.05, 1.03, 0.14], 'L'], ['sit', [-0.365, 1.145, 0.115], 'L'], ['supine', [0.07, 1.23, 0.14], 'R'], ['sit', [0.05, 1.03, 0.14], 'R']]) { const h = await build(pose), o = hand === 'L' ? 'r' : 'l', rest = h.bone('upperarm_' + o).quaternion.clone(); h.mind = { awake: 1, pain: 0.6, sore, hand }; run(h, 4); h.group.updateMatrixWorld(true);
    const d = h.bone('middle_01_' + hand.toLowerCase()).getWorldPosition(V()).distanceTo(h.chartWorld(sore)); assert.ok(d < 0.12, `${pose} ${sore} ${hand}: ${d.toFixed(3)} m away`); assert.ok(h.bone('upperarm_' + o).quaternion.angleTo(rest) < 0.05); h.dispose(); }
});
test('they follow who talks to them, but a head that is held stays still', async () => {
  const h = await build('sit'), head = () => { h.group.updateMatrixWorld(true); return h.bone('head').getWorldQuaternion(new THREE.Quaternion()); }, was = head(); h.mind = { awake: 1, look: V(2, 1.3, 1), still: true }; let g = 0; run(h, 5, () => { g = Math.max(g, h.u.uGaze.value.x); }); assert.ok(head().angleTo(was) < 0.02); assert.ok(g > 0.03, 'the eyes still go');
  h.mind = { awake: 1, look: V(2, 1.3, 1) }; let most = 0; run(h, 6, () => { most = Math.max(most, head().angleTo(was)); }); assert.ok(most > 0.3 && most < 1.1, `${most}`); h.dispose();
});
test('pain shows on the face in waves, and a resting face is level', async () => {
  const h = await build(); let lo = 9, hi = 0; h.mind = { awake: 1, pain: 1 }; run(h, 3); run(h, 12, () => { const w = h.u.uWince.value; lo = Math.min(lo, w); hi = Math.max(hi, w); }); assert.ok(hi > 0.8 && lo < 0.45, `${lo} ${hi}`);
  for (const age of [34, 8, 71]) { const k = await build('stand', age), g = k.skin.geometry.attributes; for (const [x, y, z] of [[0.0255, 1.4835, 0.135], [0.03, 1.575, 0.14], [0.031, 1.55, 0.14]]) { const a = k.vert([x, y, z]), b = k.vert([-x, y, z]); assert.ok(Math.abs(g.position.getY(a) - g.position.getY(b)) < 0.0012, `age ${age}: one side of the face hangs at ${y}`); } k.dispose(); } h.dispose();
});
test('a hand on a thigh or hip lies on loose clothes, not in them', async () => {
  const seen = []; for (let i = 0; i < 10; i++) { const h = await build(), sore = i % 2 ? [0.13, 0.66, 0.11] : [0.08, 0.9, 0.125]; h.mind = { awake: 1, pain: 0.5, sore, hand: 'L' }; run(h, 4); h.group.updateMatrixWorld(true); const A = h.mindful.at.L, r = V(); let out = 0;
    for (const c of h.cloth) if (c.visible) { const g = c.geometry.attributes.aRest; for (let v = 0; v < g.count; v++) if (Math.hypot(g.getX(v) - sore[0], g.getY(v) - sore[1]) < 0.03 && Math.abs(g.getZ(v) - sore[2]) < 0.08) { h.skinned(c, v, r).sub(A.p); out = Math.max(out, -r.dot(A.n)); } } seen.push(h.mindful.thick); assert.ok(out < 0.012, `${h.person.look.clothes.map((c) => c.id)}: clothes stand ${out.toFixed(3)} m over the palm`); h.dispose(); }
  assert.ok(Math.max(...seen) > 0.004, 'the clothes were measured');
});
test('small movements stop while someone is examined, and never happen in someone unresponsive', async () => {
  const h = await build('sit'), snap = () => h.bones.map((b) => b.quaternion.clone()), far = (a, b) => Math.max(...a.map((q, i) => q.angleTo(b[i]))), over = (s) => { let m = 0; const a = snap(); run(h, s, () => { m = Math.max(m, far(a, snap())); }); return m; };
  h.mind = { awake: 1, restless: 1 }; run(h, 3); assert.ok(over(14) > 0.05, 'alive'); h.setSpotGlow([0, 1.2, 0.14], 0.05); run(h, 2); assert.ok(over(14) < 0.02, 'still under your hands'); h.setSpotGlow(null); h.mind.examined = true; run(h, 1); assert.ok(over(14) < 0.02, 'still when told');
  h.mind = null; run(h, 6); assert.ok(over(10) < 1e-3, 'no mind, no movement'); h.dispose();
});
