import { test, before } from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises'; import * as THREE from 'three';
globalThis.fetch = async (u) => new Response(await readFile(new URL(`../${u}`, import.meta.url))); THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();
const { Human, POSES, loadLibrary, loadLook } = await import('../src/body.js'), { makePerson } = await import('../src/people.js'), { drapeSheet, createNewborn } = await import('../src/birthlook.js'); before(() => loadLibrary('assets/people/'));
const build = async (look, age = 30, pose = 'stand', yaw = 0) => { const person = makePerson({ age, sex: 'female', look }); await loadLook(person.look); return new Human({ person, pose, yaw }); };

test('pregnancy rounds the abdomen and carries marks and clothes with it, and never changes anyone under 18', async () => {
  const a = await build({ pregnant: 0 }), look = a.person.look, on = async (k, age) => { const h = new Human({ person: { ...a.person, look: { ...look, pregnant: k } } }); return h; }, z = (h, m) => h.mark(m).z, half = await on(0.35), full = await on(1);
  assert.ok(z(half, 'umbilicus') > z(a, 'umbilicus') + 0.02); assert.ok(z(full, 'umbilicus') > z(half, 'umbilicus') + 0.03); assert.ok(Math.abs(z(full, 'sternum') - z(a, 'sternum')) < 0.045); assert.ok(Math.abs(z(full, 'chin') - z(a, 'chin')) < 1e-6);
  const front = (h) => { let m = -9; for (const c of h.cloth) { const p = c.geometry.attributes.position, r = c.geometry.attributes.aRest; for (let i = 0; i < p.count; i++) if (Math.abs(r.getX(i)) < 0.03 && Math.abs(r.getY(i) - 1.04) < 0.04) m = Math.max(m, p.getZ(i)); } return m; }; if (front(a) > 0) assert.ok(front(full) > front(a) + 0.05); [a, half, full].forEach((h) => h.dispose());
  for (const age of [9, 17]) { const k = await build({}, age), was = k.skin.geometry.attributes.position.array, q = new Human({ person: { ...k.person, look: { ...k.person.look, pregnant: 1 } } }); assert.deepEqual(q.skin.geometry.attributes.position.array, was); k.dispose(); q.dispose(); }
});
test('the sheet covers everything from the ribs down but the arms, whichever way they lie', async () => {
  for (const [yaw, low] of [[0, false], [2.1, true]]) { const h = await build({ pregnant: 1 }, 30, 'birth', yaw); h.update(0.001); const s = drapeSheet(h, { low }), p = new THREE.Vector3(), rc = new THREE.Raycaster(), up = new THREE.Vector3(0, 1, 0); s.mesh.updateMatrixWorld(true); let seen = 0, n = 0;
    for (const m of [h.skin, ...h.cloth]) { const r = m.geometry.attributes.aRest; for (let i = 0; i < r.count; i += 13) { if (r.getY(i) > 1.07 || (Math.abs(r.getX(i)) > 0.2 && r.getY(i) > 0.7)) continue; h.skinned(m, i, p); n++; rc.set(p, up); if (!rc.intersectObject(s.mesh).length) seen++; } }
    assert.ok(n > 500); assert.equal(seen, 0, `${seen} of ${n} points show, turned ${yaw}`); s.dispose(); h.dispose(); }
});
test('a newborn is a face in a closed bundle: there is no body in it', async () => {
  const b = await createNewborn({ kin: 'african' }); let faces = 0; b.group.updateMatrixWorld(true);
  b.group.traverse((o) => { assert.ok(!o.isSkinnedMesh); const r = o.geometry?.attributes.aRest; if (r) { faces++; for (let i = 0; i < r.count; i++) assert.ok(r.getY(i) > 1.42 && Math.abs(r.getX(i)) < 0.13, 'only the head'); } }); assert.ok(faces >= 2);
  const size = new THREE.Box3().setFromObject(b.group).getSize(new THREE.Vector3()); assert.ok(size.y > 0.42 && size.y < 0.58, `${size.y}`); b.blue = 1; assert.equal(b.blue, 1); b.crying = true; for (let i = 0; i < 20; i++) b.tick(0.05); b.blue = 0; b.dispose(); assert.ok(POSES.birth);
});
