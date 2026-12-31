import { test, before } from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises'; import * as THREE from 'three';
globalThis.fetch = async (u) => new Response(await readFile(new URL(`../${u}`, import.meta.url))); THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();
const { Human, loadLibrary, loadLook } = await import('../src/body.js'), { makePerson } = await import('../src/people.js'), { posed } = await import('../src/girdle.js'); before(() => loadLibrary('assets/people/'));
test('straps and a KED fit round the clothes in the pose they are put on in, with level edges', async () => {
  for (const [age, pose] of [[30, 'sit'], [70, 'supine'], [9, 'sit']]) {
    const person = makePerson({ age }); await loadLook(person.look); const h = new Human({ person, pose }); h.update(0.01); h.addKED(); h.addStrap('s', 1.13, { color: '#e8c11c' }); h.addBrowStrap('b');
    const { F, pts } = posed(h), I = F.clone().invert(), p = new THREE.Vector3(), local = (m, i) => h.skinned(m, i, p).applyMatrix4(I).toArray(), strap = h.vis.s[0], n = strap.geometry.attributes.position.count, ring = Array.from({ length: n / 2 }, (_, i) => local(strap, i)); assert.ok(ring.flat().every(Number.isFinite));
    const low = ring.slice(0, 97).map((q) => q[1]); assert.ok(Math.max(...low) - Math.min(...low) < 0.004, `level edge, ${age} ${pose}: ${Math.max(...low) - Math.min(...low)}`);
    const cx = ring.reduce((s, q) => s + q[0] / ring.length, 0), cz = ring.reduce((s, q) => s + q[2] / ring.length, 0), at = (q) => Math.atan2(q[0] - cx, q[2] - cz), far = (q) => Math.hypot(q[0] - cx, q[2] - cz), y0 = Math.min(...ring.map((q) => q[1])), y1 = Math.max(...ring.map((q) => q[1])); let out = 0, seen = 0;
    for (const t of pts) if (t.p[1] > y0 && t.p[1] < y1) { seen++; const a = at(t.p), r = ring.reduce((b, q) => (Math.abs(Math.sin((at(q) - a) / 2)) < Math.abs(Math.sin((at(b) - a) / 2)) ? q : b)); if (far(t.p) > far(r) + 0.004) out++; } assert.ok(seen > 50 && out / seen < 0.02, `${age} ${pose}: ${out} of ${seen} points poke through`);
    for (const k of ['ked', 's', 'b']) h.remove(k); assert.ok(!h.vis.ked); h.dispose();
  }
});
