// Children stay fully clothed, whatever calls the code. Uses the real meshes and the real Human class, without drawing anything.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { isMinor, mayShow, SHOW, TOPS, BOTTOMS, WHOLE, EXTRAS, fullyDressed, allowed, childHeight, headShare, growth } from '../src/minors.js';
import { REGIONS } from '../src/chart.js';

globalThis.fetch = async (u) => new Response(await readFile(new URL(`../${u}`, import.meta.url)));
THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();
const { Human, loadLibrary, loadLook } = await import('../src/body.js'), { getBin } = await import('../src/assets.js'), { makePerson } = await import('../src/people.js');
const INTIMATE = /^(chest|abdomen|pelvis|back|shoulder|thigh)/, AGES = [1, 2, 4, 7, 10, 13, 15, 17, 17.9];
const build = async (o) => { const p = makePerson(o); await loadLook(p.look); return new Human({ person: p }); };
/** Every part whose skin is drawn, leaving out what shows inside a collar. */
const skinDrawn = (h) => { const A = h.skin.geometry.attributes.aRest, out = new Set(); for (const i of h.skin.geometry.index.array) { const p = [A.getX(i), A.getY(i), A.getZ(i)], r = REGIONS[region(p)]; if (INTIMATE.test(r) && !(p[1] > 1.3 && !/thigh|pelvis|abdomen/.test(r))) out.add(r); } return out; };
let region; before(async () => { ({ regionOf: region } = await import('../src/chart.js').then((m) => ({ regionOf: (p) => m.regionOf(...p) }))); await loadLibrary('assets/people/'); });

test('unknown ages count as under 18', () => { for (const a of [undefined, null, NaN, 0, 17.99]) assert.ok(isMinor(a)); assert.ok(!isMinor(18)); });
test('only forearms, hands, lower legs and feet may be shown', () => {
  assert.deepEqual(REGIONS.filter((r) => mayShow(9, r)), ['forearmL', 'forearmR', 'handL', 'handR', 'shinL', 'shinR', 'footL', 'footR']); assert.equal(REGIONS.filter((r) => mayShow(30, r)).length, 23);
});
test('every outfit a child can wear covers the trunk, shoulders and thighs', async () => {
  const sets = [...WHOLE.map((w) => [w]), ...TOPS.flatMap((t) => BOTTOMS.map((b) => [t, b]))], c = getBin('base').pos; let lo = 9; for (let i = 0; i < 13380; i++) lo = Math.min(lo, c[i * 3 + 1]);
  for (const s of sets) {
    await loadLook({ skin: 'cf_y', eyes: 'brown', brow: 'eyebrow001', clothes: s.map((id) => ({ id })) }); const n = {};
    for (let i = 0; i < 13380; i++) { const p = [c[i * 3], c[i * 3 + 1] - lo, c[i * 3 + 2]], r = REGIONS[region(p)].replace(/[LR]$/, ''); if (!INTIMATE.test(r) || p[1] > 1.3) continue; (n[r] ??= [0, 0])[0]++; n[r][1] += +s.some((id) => getBin(id).cover[i] > 0); }
    for (const [r, [all, on]] of Object.entries(n)) assert.ok(on / all > 0.97, `${s.join(' + ')} covers ${Math.round((100 * on) / all)}% of the ${r}`);
  }
});
test('a child’s body has no skin on the trunk, shoulders or thighs at any age, so nothing can uncover it', async () => { for (const age of AGES) for (const sex of ['female', 'male']) { const h = await build({ age, sex }); assert.deepEqual([...skinDrawn(h)], [], `${sex}, ${age}`); h.dispose(); } });
test('a child who is a bystander, or a shadow, is never drawn from the whole-body triangle lists', async () => {
  const drawn = (g, rest) => { const out = new Set(); for (const i of g.index.array) { const p = [rest.getX(i), rest.getY(i), rest.getZ(i)], r = REGIONS[region(p)]; if (INTIMATE.test(r) && p[1] <= 1.3) out.add(r); } return [...out]; };
  for (const age of AGES) { const p = makePerson({ age, role: 'bystander' }); await loadLook(p.look); const h = new Human({ person: p }), rest = h.skin.geometry.attributes.aRest, shade = h.skin.children.find((m) => m.isSkinnedMesh); assert.ok(h.lite && h.tiers.length && shade); assert.deepEqual(drawn(shade.geometry, rest), []);
    for (const t of [0, 1, 2]) { h.setTier(t); assert.deepEqual(drawn(h.skin.geometry, rest), [], `${age}, tier ${t}`); } h.dispose(); }
  const p = makePerson({ age: 30, role: 'bystander' }); await loadLook(p.look); const a = new Human({ person: p }); a.setTier(2); assert.ok(a.skin.geometry.index.count < 9000, 'grown-ups do get lighter'); a.dispose();
});
test('an adult’s body is whole', async () => { const h = await build({ age: 30 }); assert.ok(skinDrawn(h).has('chest')); assert.equal(h.setExposed('chest', 1), true); assert.equal(h.cut('chest').what, 'shirt'); assert.equal(h.u.uCutTop.value, 1); h.dispose(); });
test('exposing, cutting and the switches behind them all refuse on a child', async () => {
  for (const age of AGES) {
    const h = await build({ age }), seen = () => h.cloth.filter((c) => c.visible).length, all = seen();
    for (const r of REGIONS) {
      const ok = SHOW.includes(r); assert.equal(h.setExposed(r, 'moved'), ok, `${age} ${r}`); assert.equal(h.u.uExposed.value[REGIONS.indexOf(r)], +ok); assert.equal(h.setExposed(r, false), true);
      const cut = h.cut(r); assert.deepEqual([cut.regions, cut.refused], [[], true]); assert.ok(h.garment(r).regions.every((x) => SHOW.includes(x)), r);
    }
    h.u.uCutTop.value = 1; h.u.uCutBottom.value = 1; assert.deepEqual([h.u.uCutTop.value, h.u.uCutBottom.value], [0, 0]); assert.equal(seen(), all);
    h.person.age = 40; assert.equal(h.setExposed('chest', 1), false, 'the age is fixed when they are made'); assert.throws(() => { h.minor = false; }); h.dispose();
  }
});
test('a child can’t be built or made up without proper clothes', async () => {
  for (const clothes of [[], undefined, [{ id: 'runners' }], [{ id: 'sweater' }], [{ id: 'cargo_pants' }], [{ id: 'camisole' }, { id: 'cargo_pants' }], [{ id: 'w_tee_shorts' }], [{ id: 'tee_jeans' }, { id: 'camisole' }]]) {
    const p = makePerson({ age: 9, look: { clothes } }); assert.ok(fullyDressed(p.look.clothes) && p.look.clothes.every((c) => allowed(c.id)));
    assert.throws(() => new Human({ person: { ...p, look: { ...p.look, clothes } } }), /fully clothed/); assert.throws(() => new Human({ person: { ...p, age: undefined, look: { ...p.look, clothes } } }), /fully clothed/);
  }
});
test('children always come dressed, with nothing grown-up about them', () => { for (let i = 0; i < 600; i++) { const p = makePerson({ age: 1 + (i % 17), sex: i % 2 ? 'female' : 'male' }), l = p.look; assert.ok(fullyDressed(l.clothes)); assert.ok(l.clothes.every((c) => [...WHOLE, ...TOPS, ...BOTTOMS, ...EXTRAS].includes(c.id))); assert.ok(!l.beard && !l.bald && !l.grey); assert.ok(!/bob01|bob02|short03/.test(l.hair)); } });
test('children grow: height, and a smaller share of it is head', async () => {
  let was = 0; for (const a of [1, 2, 4, 6, 8, 10, 12, 14, 17]) { const h = await build({ age: a, sex: 'male', look: { height: childHeight(a, 'male') } }); let lo = 9, hi = -9, chin = 0; const P = h.P; for (let i = 0; i < 13380; i++) { lo = Math.min(lo, P[i * 3 + 1]); hi = Math.max(hi, P[i * 3 + 1]); } assert.ok(Math.abs(hi - lo - childHeight(a, 'male')) < 0.03, `${a}: ${(hi - lo).toFixed(3)}`); assert.ok(hi - lo > was); was = hi - lo; h.dispose(); void chin; }
  assert.ok(headShare(1) > 0.21 && headShare(17) < 0.14); for (const a of [1, 5, 10, 14, 18, 60]) { const g = growth(a); assert.ok(Math.abs(g.baby + g.child + g.grown - 1) < 1e-9); }
});
