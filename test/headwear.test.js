// What is worn on the head comes off only as far as it has to, and skin under closed clothes isn't drawn. No pictures.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
globalThis.fetch = async (u) => new Response(await readFile(new URL(`../${u}`, import.meta.url)));
THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();
const { Human, loadLibrary, loadLook } = await import('../src/body.js'), { makePerson } = await import('../src/people.js'), { HEADWEAR, HELMETS } = await import('../src/headwear.js');
const wearing = async (id, o = {}) => { const p = makePerson({ role: 'patient', age: 30, ...o }); p.look.clothes = [...p.look.clothes, { id, top: '#1f3f66', bottom: null }]; p.look.hair = 'updo'; p.look.bald = false; await loadLook(p.look); return new Human({ person: p }); };
const hat = (h) => h.cloth.find((c) => HEADWEAR[c.userData.id]);
before(() => loadLibrary('assets/people/'));

test('patients wear nothing on the head unless the game asks for it', () => {
  const on = (o) => makePerson({ role: 'patient', age: 35, ...o }).look.clothes.filter((c) => HEADWEAR[c.id]).map((c) => c.id); for (let i = 0; i < 300; i++) assert.deepEqual(on({ setting: { cold: true, weather: 'snow' } }), []);
  const seen = new Set(); for (let i = 0; i < 900; i++) on({ setting: { headwear: true, cold: i % 2 > 0, weather: 'cloudy' }, sex: i % 3 ? 'female' : 'male' }).forEach((x) => seen.add(x)); for (const x of ['headscarf', 'turban', 'knit_hat']) assert.ok(seen.has(x), x);
  assert.deepEqual(['bike', 'bikeCracked', 'hockey', 'hockeyCracked', 'openFace', 'openFaceCracked', 'fullFace', 'fullFaceCracked'].map((helmet) => on({ helmet })[0]), HELMETS); assert.deepEqual(on({ helmet: 'bikeCracked', age: 7 }), ['bike_helmet_cracked']);
});
test('hats, helmets and turbans come off whole, leave a piece to put down, and go back on', async () => {
  for (const id of Object.keys(HEADWEAR).filter((k) => !/full_helmet|headscarf/.test(k))) {
    const h = await wearing(id); assert.ok(!h.bare('head') && h.bare('face') && h.bare('neck'), id); assert.equal(h.takeOff('neck'), null, 'nothing is in the way there'); const r = h.takeOff('head');
    assert.deepEqual([r.id, r.how, r.shows], [id, 'off', ['head']]); assert.ok(r.what && r.prop.isObject3D && r.prop.children.length); assert.ok(!hat(h).visible && h.bare('head') && h.hair.every((m) => m.visible)); assert.equal(h.takeOff('head'), null);
    h.putBack(); assert.ok(hat(h).visible && !h.bare('head')); h.dispose();
  }
});
test('a full-face helmet: the visor shows the face, and only taking it off reaches the airway', async () => {
  for (const id of ['full_helmet', 'full_helmet_cracked']) {
  const h = await wearing(id), v = h.takeOff('face'); assert.deepEqual([v.how, v.shows, v.prop], ['visor', ['face'], null]); assert.ok(h.bare('face') && !h.bare('mouth') && !h.bare('head') && hat(h).visible);
  const r = h.takeOff('mouth'); assert.equal(r.how, 'off'); assert.deepEqual(r.shows, ['head', 'mouth', 'neck']); assert.ok(h.bare('mouth') && h.bare('head')); assert.ok(h.headwear.extra.every((m) => !m.visible)); h.dispose(); }
  const g = await wearing('full_helmet'); assert.equal(g.takeOff('mouth').how, 'off', 'straight off when it is the airway that matters'); g.dispose();
});
test('a hijab is only loosened or eased back, and never taken away', async () => {
  const h = await wearing('headscarf', { sex: 'female' }); assert.ok(h.hair.every((m) => !m.visible)); assert.equal(h.takeOff('face'), null);
  const n = h.takeOff('neck'); assert.deepEqual([n.how, n.shows, n.prop], ['loosened', ['neck'], null]); assert.ok(h.hair.every((m) => !m.visible), 'the hair stays covered when only the neck is needed'); assert.ok(hat(h).visible && !h.bare('head'));
  const b = h.takeOff('head'); assert.deepEqual([b.how, b.shows, b.prop], ['back', ['head'], null]); assert.ok(h.headwear.drape.visible && h.hair.every((m) => m.visible)); h.putBack(); assert.ok(h.hair.every((m) => !m.visible) && !h.headwear.drape.visible); h.dispose();
});
test('skin under closed clothes is not drawn until they are opened', async () => {
  for (const age of [40, 9]) {
    const p = makePerson({ age, setting: { cold: true, weather: 'snow' } }); await loadLook(p.look); const h = new Human({ person: p }), g = h.skin.geometry, n = () => g.drawRange.count, all = g.index.count, was = n(); assert.ok(was < all, `${age}`);
    h.setExposed('forearmL', 1); assert.ok(n() > was); h.setExposed('forearmL', false); assert.equal(n(), was); if (age > 18) { h.setExposed('chest', 1); assert.ok(n() > was + 1500); h.setExposed('chest', false); } h.cut('chest'); assert.equal(n() > was, age > 18); h.dispose();
  }
});
test('opening clothes shows the same skin at every distance, and never touches another person', async () => {
  const p = makePerson({ age: 40, sex: 'male', setting: { cold: true, weather: 'snow' } }); await loadLook(p.look); const a = new Human({ person: p }), b = new Human({ person: p }), g = a.skin.geometry, list = (h) => [...h.skin.geometry.index.array.slice(0, h.skin.geometry.drawRange.count)].join(), other = list(b);
  const chest = (h) => { const G = h.skin.geometry, A = G.attributes.aRest; let n = 0; for (const i of G.index.array.slice(0, G.drawRange.count)) if (Math.abs(A.getX(i)) < 0.08 && A.getY(i) > 1.14 && A.getY(i) < 1.24 && A.getZ(i) > 0.08) n++; return n; };
  for (const t of [0, 1, 2]) { a.setTier(t); const shut = chest(a); assert.ok(shut <= [0, 3, 4][t], `closed, level ${t}: ${shut}`); // from afar one large triangle can reach in from the collar, and the shader still hides that part of it
    assert.equal(g.drawRange.count < g.index.count, true); a.setExposed('chest', 1); assert.ok(chest(a) > Math.max(10, 5 * shut), `open, level ${t}`); a.setTier((t + 1) % 3); assert.ok(chest(a) > 10); a.setTier(t); a.setExposed('chest', false); }
  assert.equal(list(b), other); a.dispose(); b.dispose();
});
test('a loosened hijab stays loosened from further away', async () => { const h = await wearing('headscarf', { sex: 'female' }); h.takeOff('neck'); const n = hat(h).geometry.index.count; for (const t of [1, 2, 0]) { h.setTier(t); assert.equal(hat(h).geometry.index.count, n); } h.dispose(); });
test('a hook and a ring can be put on and cleared away', async () => {
  const p = makePerson({ age: 30 }); await loadLook(p.look); const h = new Human({ person: p }), bone = h.bone('ring_02_l'); h.setSeen({ marks: [], stuck: [{ kind: 'hook', at: [0.455, 1.045, 0.225] }, { kind: 'ring', side: 'L', finger: 'ring', swollen: 1 }] }, []); assert.ok(h.vis.stuck0 && h.vis.stuck1 && bone.scale.x > 1.3);
  h.setSeen({ marks: [] }, []); assert.ok(!h.vis.stuck0 && !h.vis.stuck1); assert.equal(bone.scale.x, 1); h.dispose();
});
test('lying in a helmet tips the head and leaves the body on the ground; children sit at bench height', async () => {
  const { POSES } = await import('../src/body.js'), h = await wearing('full_helmet'); h.setPose(POSES.supine, true); h.update(0.01); const y = h.hipsY, q = h.bone('head').quaternion.clone(); h.takeOff('head'); h.heights.clear(); h.setPose(POSES.supine, true); h.update(0.01); assert.ok(Math.abs(h.hipsY - y) < 0.002); assert.ok(q.angleTo(h.bone('head').quaternion) > 0.15); h.dispose();
  for (const age of [3, 8]) { const p = makePerson({ age }); await loadLook(p.look); const k = new Human({ person: p, pose: 'sit' }); k.update(0.01); k.group.updateMatrixWorld(true); const v = k.bone('ball_l').getWorldPosition(new THREE.Vector3()); assert.ok(v.y > 0.08, `${age}: ${v.y}`); k.dispose(); }
});
test('seated bystanders keep their seat, and look around', async () => {
  for (const pose of ['seated', 'seatedKnees']) { const p = makePerson({ role: 'bystander', age: 50 }); await loadLook(p.look); const h = new Human({ person: p, pose, pos: [2, 0, 1] }); h.update(0.1); const y = h.hipsY, was = h.bone('head').quaternion.clone(); for (let i = 0; i < 60; i++) h.update(0.1); assert.equal(h.hipsY, y); assert.ok(h.bone('head').quaternion.angleTo(was) > 0.05); assert.ok([...Object.values(h.idle)].flat().every(Number.isFinite)); h.dispose(); }
});
test('hands hang clear of a coat, where they can be examined', async () => {
  const v = new THREE.Vector3(); for (const [sex, role, id, weight, age] of [['female', 'patient', 'parka', 0.5, 31], ['female', 'patient', 'puffer', 1, 45], ['male', 'bystander', 'rain_jacket', 0.3, 60], ['male', 'patient', 'hivis_jacket', 0.7, 25], ['female', 'patient', 'parka', 0.5, 8]]) {
    const p = makePerson({ sex, role, age, look: { weight, clothes: [{ id: 'sweater' }, { id: 'jeans' }, { id: 'work_boots' }, { id }] } }); await loadLook(p.look); const h = new Human({ person: p, pose: 'stand' }); for (let i = 0; i < 10; i++) h.update(0.3); h.group.updateMatrixWorld(true);
    const o = h.bone('pelvis').getWorldPosition(new THREE.Vector3()), coat = h.cloth.find((m) => m.userData.kind === 'coat'), R = coat.geometry.attributes.aRest, S = h.skin.geometry.attributes.aRest, skirt = [];
    for (let i = 0; i < R.count; i++) if (Math.abs(R.getX(i)) < 0.24 && R.getY(i) < 1.1) { h.skinned(coat, i, v); skirt.push([Math.atan2(v.x - o.x, v.z - o.z), v.y, Math.hypot(v.x - o.x, v.z - o.z)]); }
    let all = 0, out = 0; for (let i = 0; i < S.count; i += 9) { if (Math.abs(S.getX(i)) < 0.44 || S.getY(i) < 0.85) continue; h.skinned(h.skin, i, v); const a = Math.atan2(v.x - o.x, v.z - o.z), far = skirt.reduce((m, [b, y, d]) => (Math.abs(y - v.y) < 0.03 && Math.abs(((b - a + 9.42477) % 6.28318) - 3.14159) < 0.12 ? Math.max(m, d) : m), 0); all++; out += +(Math.hypot(v.x - o.x, v.z - o.z) > far); }
    assert.ok(all > 40 && out / all > 0.97, `${sex} ${role} ${id}: ${out} of ${all}`); h.dispose();
  }
});
test('people who stand together are never dressed alike, whatever the weather', async () => {
  const { alike, seenOf, setScene, nextPerson } = await import('../src/people.js');
  for (const s of [{}, { place: 'site' }, { cold: true, weather: 'snow' }, { weather: 'rain' }, { season: 'autumn' }, { place: 'pool', swim: true }, { weather: 'indoor' }]) {
    let top = 0, legs = 0, n = 0; for (let k = 0; k < 40; k++) { const g = Array.from({ length: 6 }, () => makePerson({ role: 'bystander', setting: s })); g.forEach((a, i) => g.slice(0, i).forEach((b) => { const d = alike(a.look, b.look); n++; top += d >= 3; legs += d >= 2; })); }
    assert.equal(top, 0, JSON.stringify(s)); assert.ok(legs / n < 0.12, `${JSON.stringify(s)}: ${legs} of ${n}`);
  }
  for (const s of [{ place: 'fair' }, { cold: true, weather: 'snow' }]) { await setScene(s); const g = Array.from({ length: 7 }, () => nextPerson('bystander')); assert.equal(new Set(g.map((p) => p.look)).size, 7); g.forEach((a, i) => { new Human({ person: a }).dispose(); g.slice(0, i).forEach((b) => assert.ok(alike(a.look, b.look) < 3, `${a.short} and ${b.short}`)); }); assert.ok(seenOf(g[0].look).length); }
  assert.ok(nextPerson('patient') !== nextPerson('patient')); assert.ok(nextPerson('medic') && nextPerson('medic') && nextPerson('medic'));
});
test('clothes do not split at the armpits when someone bends and reaches, near by or further off', async () => {
  for (const [id, sex] of [['tee_jeans', 'male'], ['longsleeve_jeans', 'male'], ['business_suit', 'male'], ['w_tee_jeans', 'female'], ['sweater', 'female'], ['parka', 'male'], ['hivis_jacket', 'male']]) {
    const p = makePerson({ role: 'bystander', sex, age: 30, look: { weight: 0.5, clothes: [...(/parka|hivis/.test(id) ? [{ id: 'sweater' }] : []), { id }, ...(/_jeans|suit/.test(id) ? [] : [{ id: 'jeans' }]), { id: 'worn_shoes' }] } }); await loadLook(p.look); const h = new Human({ person: p, pose: 'stand' }), c = h.cloth.find((m) => m.userData.id === id), g = c.geometry, R = g.attributes.aRest, n = R.count, at = () => { h.group.updateMatrixWorld(true); const o = new Float32Array(n * 3), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { h.skinned(c, i, v); v.toArray(o, i * 3); } return o; }, seen = { t: 0 };
    for (let t = 0; t < 3; t += 0.1) h.update(0.1); const a = at(); for (let t = 0; t < 3; t += 0.1) { h.act = { kind: 'holdHead', at: new THREE.Vector3(0, 0.12, 0.45), t }; h.update(0.1); } const b = at(), L = (q, i, j) => Math.hypot(q[i * 3] - q[j * 3], q[i * 3 + 1] - q[j * 3 + 1], q[i * 3 + 2] - q[j * 3 + 2]), T = h.tiers.find((x) => x.g === g).at;
    for (const k of [0, 1]) { const ix = T[k].array; let worst = 0; for (let t = 0; t < ix.length; t++) { const i = ix[t], j = ix[t % 3 === 2 ? t - 2 : t + 1]; if (R.getY(i) < 1.1 || R.getY(i) > 1.4 || Math.abs(R.getX(i)) > 0.3) continue; worst = Math.max(worst, L(b, i, j) - L(a, i, j)); } seen[k] = worst; }
    assert.ok(seen[0] < LIM[0] && seen[1] < LIM[1], `${id}: ${JSON.stringify(seen)}`); h.dispose();
  }
});
const LIM = [0.06, 0.09]; // how far apart two neighbouring points may be pulled, in metres, in full detail and a few steps away
test('grown hair and beards: nothing to download, inside the hairline, clear of the lips, and flat under a hat', async () => {
  const { CUTS, BEARDS, grow, thick, bearded } = await import('../src/cuts.js'), { HAIR } = await import('../src/people.js'), { manifest } = await import('../src/assets.js'), M = manifest().items;
  for (const s of [HAIR.woman, HAIR.olderWoman, HAIR.man, HAIR.olderMan, Object.keys(HAIR.curlyMan), Object.keys(HAIR.curlyWoman)].flat()) assert.ok(s === 'buzz' || CUTS[s] || M[s], `${s} exists`);
  for (const k in BEARDS) for (const p of [[0, 1.4815, 0.15], [0.02, 1.4815, 0.145], [0, 1.507, 0.168], [0.031, 1.547, 0.14], [0, 1.39, 0.06]]) assert.equal(bearded(k, p), 0, `${k} at ${p}`);
  assert.equal(thick([0, 1.58, 0.145]), 0); assert.equal(thick([0, 1.70, 0.02]), 1); for (const k in CUTS) assert.ok(grow(k, [0, 1.70, 0.02]).len > 0.01 && grow(k, [0, 1.70, 0.02]).len < 0.06, k);
  const top = (h) => { const m = h.hair[0].geometry.attributes.position; let y = 0; for (let i = 0; i < m.count; i++) y = Math.max(y, m.getY(i)); return y; }, of = async (hat) => { const p = makePerson({ role: 'patient', sex: 'male', age: 30, kin: 'european', look: { face: [], tall: 0, height: 1.75, weight: 0.5, muscle: 0.5, hair: 'round_afro', bald: false, beard: 'short_beard', clothes: [{ id: 'plain_tee' }, { id: 'jeans' }, ...(hat ? [{ id: 'cap' }] : [])] } }); await loadLook(p.look); return new Human({ person: p }); };
  const a = await of(false), b = await of(true); assert.ok(top(a) - top(b) > 0.03, 'pressed flat'); b.takeOff('head'); assert.ok(Math.abs(top(a) - top(b)) < 0.002, 'and springs back'); for (const t of [0, 1, 2]) { b.setTier(t); assert.ok(b.hair[0].geometry.index.count > 1000); } const g = b.hair[0].geometry; b.setTier(0); const full = g.index.count; b.setTier(2); assert.ok(g.index.count < full / 2); a.dispose(); b.dispose();
});
test('stray hairs keep away from the eyes, and nobody in a hat or on Low has any', async () => {
  const { setDetail } = await import('../src/body.js'), make = async (hair, hat, face = []) => { const p = makePerson({ role: 'patient', sex: 'female', age: 30, kin: 'european', look: { face, hair, bald: false, clothes: [{ id: 'plain_tee' }, { id: 'jeans' }, ...(hat ? [{ id: 'cap' }] : [])] } }); await loadLook(p.look); return new Human({ person: p }); }, of = (h) => h.near_.find((m) => m.userData.strays);
  for (const hair of ['crop', 'pixie', 'curls', 'round_afro', 'long01', 'ponytail01', 'updo', 'blunt_bob_with_bangs', 'loose_long', 'swept_back']) for (const face of [[], [['eyes/l-eye-scale-incr', 0.75], ['eyes/r-eye-scale-incr', 0.75]]]) { const h = await make(hair, false, face), g = of(h).geometry.attributes.position, n = of(h).geometry.index.count / 3; assert.ok(n > 60 && n < 5000, `${hair}: ${n}`); for (const [x, y, z] of h.eyePoints()) for (let i = 0; i < g.count; i++) assert.ok(Math.hypot(g.getX(i) - x, g.getY(i) - y) > 0.008 || g.getZ(i) < z - 0.02, `${hair} near an eye`); h.dispose(); }
  const a = await make('crop', true); assert.ok(!of(a)); a.dispose(); setDetail('low'); const b = await make('crop'); setDetail('high'); assert.ok(!of(b)); b.dispose();
});
test('strips of hair and brow hairs stay clear of the eyes', async () => {
  for (const hair of ['long01', 'ponytail01', 'inverted_bob', 'blunt_bob', 'blunt_bob_with_bangs', 'curled_bob', 'loose_long', 'updo', 'swept_back', 'short04']) for (const age of [5, 30]) { const p = makePerson({ role: 'patient', sex: 'female', age, kin: 'european', look: { face: [], hair, bald: false, glasses: null } }); await loadLook(p.look); const h = new Human({ person: p }), eyes = h.eyePoints(), fine = h.near_.filter((m) => m.userData.fine); if (!h.headwear) assert.ok(fine.length >= 2, `${hair} ${fine.length}`);
    for (const m of fine) { const g = m.geometry.attributes.position; for (let i = 0; i < g.count; i++) { for (const [x, y, z] of eyes) assert.ok(Math.hypot(g.getX(i) - x, g.getY(i) - y) > 0.006 || g.getZ(i) < z - 0.02, `${hair} at ${age} near an eye`); } assert.ok(m.geometry.index.count / 3 < 8000); }
    h.dispose(); }
});
