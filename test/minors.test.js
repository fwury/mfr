// Children stay fully clothed, whatever calls the code. Uses the real meshes and the real Human class, without drawing anything.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { isMinor, mayShow, SHOW, TOPS, BOTTOMS, WHOLE, EXTRAS, fullyDressed, allowed, childHeight, headShare, growth } from '../src/minors.js';
import { REGIONS } from '../src/chart.js';

globalThis.fetch = async (u) => new Response(await readFile(new URL(`../${u}`, import.meta.url)));
THREE.TextureLoader.prototype.loadAsync = async () => new THREE.Texture();
const { Human, loadLibrary, loadLook } = await import('../src/body.js'), { getBin } = await import('../src/assets.js'), { makePerson, HAIR, FACE, SHAPE, ENDS } = await import('../src/people.js');
const INTIMATE = /^(chest|abdomen|pelvis|back|shoulder|thigh)/, AGES = [0.25, 0.7, 1, 2, 4, 7, 10, 13, 15, 17, 17.9];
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
test('the lighter bodies of child bystanders, and their shadows, leave out the same skin', async () => {
  for (const age of [2, 7, 12, 17]) {
    const h = await build({ age, role: 'bystander' }), A = h.skin.geometry.attributes.aRest, bad = (ix) => [...ix].some((i) => { const p = [A.getX(i), A.getY(i), A.getZ(i)], r = REGIONS[region(p)]; return INTIMATE.test(r) && !(p[1] > 1.3 && !/thigh|pelvis|abdomen/.test(r)); });
    assert.equal(h.tiers.length > 0, true, 'light bodies are loaded'); for (const t of [0, 1, 2]) { h.setTier(t); assert.deepEqual([...skinDrawn(h)], [], `${age}, level ${t}`); assert.ok(h.skin.geometry.index.count > 300); }
    const shadow = h.skin.children.find((m) => m.isSkinnedMesh); assert.ok(shadow && !bad(shadow.geometry.index.array)); h.dispose();
  }
});
test('a child who is a bystander, or a shadow, is never drawn from the whole-body triangle lists', async () => {
  const drawn = (g, rest) => { const out = new Set(); for (const i of g.index.array) { const p = [rest.getX(i), rest.getY(i), rest.getZ(i)], r = REGIONS[region(p)]; if (INTIMATE.test(r) && p[1] <= 1.3) out.add(r); } return [...out]; };
  for (const age of AGES) { const p = makePerson({ age, role: 'bystander' }); await loadLook(p.look); const h = new Human({ person: p }), rest = h.skin.geometry.attributes.aRest, shade = h.skin.children.find((m) => m.isSkinnedMesh); assert.ok(h.lite && h.tiers.length && shade); assert.deepEqual(drawn(shade.geometry, rest), []);
    for (const t of [0, 1, 2]) { h.setTier(t); assert.deepEqual(drawn(h.skin.geometry, rest), [], `${age}, tier ${t}`); } h.dispose(); }
  const p = makePerson({ age: 30, role: 'bystander' }); await loadLook(p.look); const a = new Human({ person: p }); a.setTier(2); assert.ok(a.skin.geometry.index.count < 9000, 'grown-ups do get lighter'); a.dispose();
});
test('an adult’s body is whole', async () => { const h = await build({ age: 30 }); assert.ok(skinDrawn(h).has('chest')); assert.equal(h.setExposed('chest', 1), true); assert.match(h.cut('chest').what, /shirt|coat/); assert.equal(h.u.uCutTop.value, 1); h.dispose(); });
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
test('children always come dressed, with nothing grown-up about them', () => { for (let i = 0; i < 600; i++) { const p = makePerson({ age: 1 + (i % 17), sex: i % 2 ? 'female' : 'male' }), l = p.look; assert.ok(fullyDressed(l.clothes)); assert.ok(l.clothes.every((c) => [...WHOLE, ...TOPS, ...BOTTOMS, ...EXTRAS].includes(c.id))); assert.ok(!l.beard && !l.bald && !l.grey); assert.ok(l.hair !== undefined); } });
test('children grow: height, and a smaller share of it is head', async () => {
  let was = 0; for (const a of [0.25, 0.5, 1, 2, 4, 6, 8, 10, 12, 14, 17]) { const h = await build({ age: a, sex: 'male', look: { height: childHeight(a, 'male') } }); let lo = 9, hi = -9, chin = 0; const P = h.P; for (let i = 0; i < 13380; i++) { lo = Math.min(lo, P[i * 3 + 1]); hi = Math.max(hi, P[i * 3 + 1]); } assert.ok(Math.abs(hi - lo - childHeight(a, 'male')) < 0.03, `${a}: ${(hi - lo).toFixed(3)}`); assert.ok(hi - lo > was); was = hi - lo; h.dispose(); void chin; }
  assert.ok(headShare(1) > 0.21 && headShare(17) < 0.14); for (const a of [1, 5, 10, 14, 18, 60]) { const g = growth(a); assert.ok(Math.abs(g.baby + g.child + g.grown - 1) < 1e-9); }
});
test('dressed for the day: coats in winter, and nothing on a patient that hides the head, neck or hands', () => {
  const COAT = /^(parka|puffer|rain_jacket|hivis_jacket)$/, HIDES = /hat$|^cap$|cap$|scarf|gloves|turban|kippah/;
  for (let i = 0; i < 900; i++) {
    const role = ['patient', 'bystander', 'medic'][i % 3], age = role === 'medic' ? undefined : [undefined, 6, 40, 75][i % 4], set = [{ season: 'winter', cold: true, weather: 'snow' }, { season: 'autumn', weather: 'rain' }, { season: 'summer', weather: 'clear' }, { cold: true, weather: 'indoor' }, { cold: true, weather: 'cloudy', swim: true }][i % 5];
    const p = makePerson({ role, setting: set, ...(age && { age }) }), ids = p.look.clothes.map((c) => c.id); assert.equal(new Set(ids).size, ids.length);
    if (role === 'patient') assert.ok(!ids.some((x) => HIDES.test(x)), ids.join()); if (i % 5 === 0) { assert.ok(ids.some((x) => COAT.test(x)), ids.join()); assert.ok(!ids.some((x) => /skirt|shorts|camisole|flats/.test(x)), ids.join()); } if (ids.some((x) => COAT.test(x)) && role !== 'medic') assert.match(ids[0], /^(sweater|plain_tee)$/, 'other collars poke through'); if (i % 5 === 2 || i % 5 === 3) assert.ok(!ids.some((x) => /parka|puffer/.test(x)));
    if (age === 6) assert.ok(fullyDressed(p.look.clothes) && p.look.clothes.every((c) => allowed(c.id)), ids.join()); assert.ok(p.short && !/undefined/.test(p.short));
  }
});
test('a winter coat opens and comes off a grown-up like any other clothes', async () => {
  const p = makePerson({ age: 40, setting: { cold: true, weather: 'snow' } }); await loadLook(p.look); const h = new Human({ person: p }), top = () => h.cloth.filter((c) => /top|coat/.test(c.userData.kind) && c.visible).length;
  assert.equal(h.garment('chest').what, 'coat'); assert.ok(h.garment('forearmL').regions.includes('chest')); assert.ok(!h.bare('chest')); assert.ok(h.setExposed('chest', 1) && h.bare('chest')); assert.equal(h.cut('chest').what, 'coat'); assert.equal(top(), 0); assert.ok(h.bare('neck')); h.dispose();
});
test('no hairstyle covers an eye, on a child or a grown-up, whatever their face: pupils have to be seen', async () => {
  const styles = [...new Set([...Object.keys(HAIR.curlyWoman), ...Object.keys(HAIR.curlyMan), ...HAIR.woman, ...HAIR.olderWoman, ...HAIR.man, ...HAIR.olderMan])].filter((s) => s !== 'buzz'), bad = [];
  // Always the same faces: a plain one, every feature at its largest and smallest, and the widest and narrowest heads. No luck involved.
  const all = (end, w, only = /./) => FACE.filter((k) => only.test(k)).flatMap((k) => (k.includes('/l-') ? [k, k.replace('/l-', '/r-')] : [k]).flatMap((n) => ENDS.map((e) => [`${n}-${e[end]}`, w])));
  const faces = { plain: [], largest: all(1, 0.75), smallest: all(0, 0.75), wide: [...all(1, 0.75, /head-scale-horiz|eye-scale/), [SHAPE[1], 0.8]], narrow: [...all(0, 0.75, /head-scale-horiz/), ...all(1, 0.75, /eye-scale|head-scale-vert/), [SHAPE[2], 0.8]] }, race = { caucasian: 1, african: 0, asian: 0 };
  for (const hair of styles) for (const age of [4, 30]) for (const [name, face] of Object.entries(faces)) {
    const h = await build({ age, sex: 'female', kin: 'european', look: { hair, face, race, weight: 0.5, muscle: 0.5, tall: 0, height: age < 18 ? 1.02 : 1.65, beard: null, glasses: null } }), m = h.hair[0], g = m.geometry, p = g.attributes.position, ix = g.index.array; let n = 0;
    for (const v of h.eyePoints()) for (const dx of [0, 0.006, -0.006]) { const [x, y, z] = [v[0] + dx * h.faceSize, v[1], v[2] - 0.004];
      for (let t = 0; t < ix.length; t += 3) { const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]], ax = p.getX(a) - x, ay = p.getY(a) - y, bx = p.getX(b) - x, by = p.getY(b) - y, cx = p.getX(c) - x, cy = p.getY(c) - y, w0 = bx * cy - by * cx, w1 = cx * ay - cy * ax, w2 = ax * by - ay * bx; if ((w0 >= 0 && w1 >= 0 && w2 >= 0) || (w0 <= 0 && w1 <= 0 && w2 <= 0)) { const s = w0 + w1 + w2; if (s && (p.getZ(a) * w0 + p.getZ(b) * w1 + p.getZ(c) * w2) / s > z) { n++; break; } } } }
    if (n) bad.push(`${hair} at ${age}, ${name}: ${n} of 6`); h.dispose();
  }
  assert.deepEqual(bad, []);
});
test('people at work wear what the job needs, and no patient wears anything on the head', () => {
  for (let i = 0; i < 600; i++) {
    const role = i % 2 ? 'patient' : 'bystander', p = makePerson({ role, setting: { place: 'site', weather: ['clear', 'rain'][i % 3 ? 0 : 1] } }), ids = p.look.clothes.map((c) => c.id).join(); assert.equal(p.job, 'construction worker'); assert.match(ids, /vest_|hivis_jacket/); assert.match(ids, /work_boots/); assert.ok(p.age <= 64);
    if (role === 'patient') assert.ok(!/hat|cap|turban|headscarf|kippah/.test(ids)); else assert.match(ids, /hard_hat|turban|headscarf|kippah/);
    const child = makePerson({ role, age: 8, setting: { place: 'site' } }); assert.equal(child.job, null); assert.ok(fullyDressed(child.look.clothes) && child.look.clothes.every((c) => allowed(c.id)));
  }
  const heads = new Set(); for (let i = 0; i < 1500; i++) for (const c of makePerson({ role: 'bystander' }).look.clothes) if (/turban|headscarf|kippah/.test(c.id)) heads.add(c.id); assert.equal(heads.size, 3);
});
test('infants wear a one-piece sleeper, and have no shoes, glasses or teeth to show', async () => {
  for (let i = 0; i < 200; i++) { const p = makePerson({ age: [0.25, 0.5, 0.9][i % 3], setting: [{}, { cold: true, weather: 'snow' }, { weather: 'indoor' }][i % 3] }), l = p.look; assert.ok(fullyDressed(l.clothes) && l.clothes.every((c) => allowed(c.id) && !EXTRAS.slice(0, 7).includes(c.id))); assert.ok(!l.glasses); assert.equal(p.short, 'Baby'); }
  const h = await build({ age: 0.5 }); h.mouthOpen = 1; for (let i = 0; i < 20; i++) h.update(0.05); assert.equal(h.teeth.visible, false); h.dispose();
});
