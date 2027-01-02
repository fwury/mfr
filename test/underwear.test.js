// Real underwear on grown-up patients: always there when clothes come off, never on anyone under 18, and nothing to find is hidden by it. No pictures.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
globalThis.fetch = async (u) => new Response(await readFile(new URL(`../${u}`, import.meta.url)));
THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();
const { Human, WEAR, loadLibrary, loadLook } = await import('../src/body.js'), { makePerson } = await import('../src/people.js'), { AT } = await import('../src/visible.js'), { PAD_SPOTS } = await import('../src/chest.js');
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
const free = (h, gone = []) => { const A = h.under[0].geometry.attributes.aRest, R = h.skin.geometry.attributes.aRest, out = {}; for (const n of ['Upper right chest', 'Lower left side']) { const p = PAD_SPOTS.find((x) => x[0] === n)[3], near = (q) => { let b = 0, d = 9; for (let i = 0; i < R.count; i++) { const e = Math.hypot(R.getX(i) - q[0], R.getY(i) - q[1], R.getZ(i) - q[2]); if (e < d) { d = e; b = i; } } return [R.getX(b), R.getY(b), R.getZ(b)]; }, c = near(p); let d = 9; for (let i = 0; i < A.count; i++) { if (gone.includes(Math.sign(A.getX(i))) && A.getY(i) > 1.2385 && A.getZ(i) > 0.06) continue; d = Math.min(d, Math.hypot(A.getX(i) - c[0], A.getY(i) - c[1], A.getZ(i) - c[2])); } out[n] = d; } return out; };
test('both defibrillator pads go on bare skin: the sides are cut away, and the strap in the way comes off', async () => {
  const h = await person({ sex: 'female', age: 45 }); h.cut('chest'); assert.ok(free(h)['Upper right chest'] < 0.052, 'the strap is there at first');
  const [a, b] = ['Upper right chest', 'Lower left side'].map((n) => PAD_SPOTS.find((x) => x[0] === n)[3]); h.addAedPad('aed1', a); h.addAedPad('aed2', b); assert.deepEqual(h.u.uStrap.value.toArray(), [0, 1], 'only the strap on that side');
  for (const [k, d] of Object.entries(free(h, [-1]))) assert.ok(d > 0.052, `${k}: cloth ${(d * 1000).toFixed(0)} mm from the middle of the pad`); h.dispose();
});
test('the chest stays covered all the same, with the pads on', async () => {
  const h = await person({ sex: 'female', age: 30 }), A = h.under[0].geometry.attributes.aRest; for (const s of [1, -1]) for (let k = 0; k < 12; k++) { const x = s * (0.081 + 0.024 * Math.cos(k / 6 * Math.PI)), y = 1.207 + 0.024 * Math.sin(k / 6 * Math.PI); let d = 9; for (let i = 0; i < A.count; i++) if (A.getZ(i) > 0.08) d = Math.min(d, Math.hypot(A.getX(i) - x, A.getY(i) - y)); assert.ok(d < 0.006, `${k}: ${d}`); } h.dispose();
});
