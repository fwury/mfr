// Real underwear on grown-up patients: always there when clothes come off, never on anyone under 18, and nothing to find is hidden by it. No pictures.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
globalThis.fetch = async (u) => new Response(await readFile(new URL(`../${u}`, import.meta.url)));
THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();
const { Human, WEAR, loadLibrary, loadLook } = await import('../src/body.js'), { makePerson } = await import('../src/people.js'), { AT } = await import('../src/visible.js');
const person = async (o) => { const p = makePerson({ role: 'patient', ...o }); await loadLook(p.look); return new Human({ person: p }); };
before(() => loadLibrary('assets/people/'));

test('grown-ups have real underwear, drawn only once clothes are opened', async () => {
  for (const sex of ['female', 'male']) { const h = await person({ sex, age: 40 }); assert.deepEqual(h.under.map((m) => m.userData.id), WEAR[sex]); assert.ok(h.under.every((m) => !m.visible)); h.setExposed('chest', 1); assert.ok(h.under.every((m) => m.visible)); h.setExposed('chest', false); assert.ok(h.under.every((m) => !m.visible)); h.cut('chest'); h.cut('pelvis'); assert.ok(h.under.every((m) => m.visible)); h.dispose(); }
});
test('nobody under 18 has it, because their clothes never come off', async () => {
  for (const age of [0.5, 4, 9, 13, 17]) for (const sex of ['female', 'male']) { const h = await person({ sex, age }); assert.equal(h.under.length, 0); assert.ok(h.cut('chest').refused); h.dispose(); }
});
test('it covers the backing on the skin, and no place where there can be something to find', async () => {
  const h = await person({ sex: 'female', age: 30 }), bra = h.under[0].geometry.attributes.aRest, all = h.under.map((m) => m.geometry.attributes.aRest);
  for (const [k, p] of Object.entries(AT)) { let d = 9; for (const A of all) for (let i = 0; i < A.count; i++) d = Math.min(d, Math.hypot(A.getX(i) - p[0], A.getY(i) - p[1], A.getZ(i) - p[2])); assert.ok(d > 0.012, `${k}: ${d.toFixed(3)}`); }
  let lo = 9, hi = 0; for (let i = 0; i < bra.count; i++) { lo = Math.min(lo, bra.getY(i)); hi = Math.max(hi, bra.getY(i)); } assert.ok(lo < 1.105 && hi > 1.39); h.dispose();
});
test("no nipple shape on women or under 18: the chest there is an even curve", async () => {
  for (const age of [15, 25, 70]) { const h = await person({ sex: 'female', age }), g = h.skin.geometry, R = g.attributes.aRest, N = g.attributes.normal, n = []; for (let i = 0; i < R.count; i++) if (Math.hypot(R.getX(i) - 0.081, R.getY(i) - 1.207) < 0.011 && R.getZ(i) > 0.1) n.push(new THREE.Vector3().fromBufferAttribute(N, i)); assert.ok(n.length > 8, 'there are points there'); const mid = n.reduce((a, b) => a.add(b), new THREE.Vector3()).normalize(), worst = Math.min(...n.map((x) => x.dot(mid))); assert.ok(worst > Math.cos(0.45), `${age}: ${(Math.acos(worst) * 57.3).toFixed(0)} degrees`); h.dispose(); }
});
