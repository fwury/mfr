import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HEAD_PARTS, partOfHead, SPOTS, CLICKS, OPTIONAL, spotAt, spotUnder, feltAt, along, spotName } from '../src/regions.js';
import { tissues, dent, drawCloseup } from '../src/closeup.js';

const id = (x, y, z) => spotAt([x, y, z]).id;
test('a full head-to-toe is 30 clicks, with 4 for the head and face', () => {
  assert.equal(CLICKS.length, 30); assert.equal(CLICKS.filter((c) => !OPTIONAL.includes(c[0])).length, 27);
  assert.deepEqual(Object.keys(HEAD_PARTS), ['skull', 'ears', 'face', 'jaw']); for (const k in HEAD_PARTS) for (const id of HEAD_PARTS[k].of) assert.equal(partOfHead(id), k); assert.equal(partOfHead('ribs'), undefined);
  assert.equal(new Set(CLICKS.flat()).size, CLICKS.flat().length);
});
test('landmarks fall in the right regions', () => {
  const at = { forehead: [0, 1.6, 0.147], orbits: [0.032, 1.547, 0.14], nasal: [0, 1.535, 0.16], upperJaw: [0.01, 1.49, 0.155], lowerJaw: [0, 1.44, 0.143], cheekbones: [0.05, 1.515, 0.12], temples: [0.07, 1.58, 0.075], behindEars: [0.078, 1.53, 0.02], topHead: [0, 1.7, 0.05], backHead: [0, 1.56, -0.05],
    trachea: [0, 1.4, 0.06], cspine: [0.01, 1.42, -0.04], collarbones: [0.08, 1.35, 0.08], sternum: [0, 1.19, 0.15], ribs: [0.1, 1.2, 0.13], scapulas: [0.08, 1.27, -0.06], spine: [0, 1.1, -0.04], luq: [0.05, 1.06, 0.14], ruq: [-0.05, 1.06, 0.14], llq: [0.05, 0.96, 0.14], rlq: [-0.05, 0.96, 0.14], pelvisDown: [0.05, 0.9, 0.12], pelvisIn: [0.15, 0.9, 0.05],
    shoulders: [0.185, 1.35, 0.06], upperArm: [0.255, 1.25, 0.055], lowerArm: [0.365, 1.145, 0.115], hand: [0.455, 1.045, 0.225], upperLeg: [0.13, 0.66, 0.11], lowerLeg: [0.19, 0.27, 0.05], foot: [0.215, 0.06, 0.06] };
  for (const [k, p] of Object.entries(at)) assert.equal(id(...p), k, k);
  assert.deepEqual(Object.keys(SPOTS).filter((k) => !(k in at)), []);
});
test('left and right are the patient’s own', () => { assert.equal(spotAt([-0.255, 1.25, 0.055]).side, 'R'); assert.equal(spotName('upperLeg', 'R'), 'Right upper leg'); });
test('a knee or elbow injury is found from either neighbour', () => {
  assert.deepEqual(feltAt([0.158, 0.44, 0.09]), ['upperLegL', 'lowerLegL']); assert.deepEqual(feltAt([-0.322, 1.15, 0]), ['upperArmR', 'lowerArmR']); assert.deepEqual(feltAt([0.19, 0.27, 0.05]), ['lowerLegL']);
});
test('a hand slid underneath can’t palpate the back', () => {
  assert.equal(spotUnder(spotAt([0, 1.19, 0.15])), null); assert.equal(spotUnder(spotAt([0, 1.4, 0.06])), 'cspine'); assert.equal(spotUnder(spotAt([0, 1.6, 0.147])), 'backHead');
});
test('limbs are felt from top to bottom', () => { assert.ok(along('upperLeg', [0.1, 0.75, 0.1]) < along('upperLeg', [0.1, 0.5, 0.1])); assert.equal(along('ribs', [0, 1, 0]), null); });
test('every region has a tissue the close-up can draw, and bone gives less than a belly', () => {
  const calls = [], g = new Proxy({}, { get: (_, k) => (k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (...a) => calls.push([k, a])), set: () => true });
  const signs = [null, { swell: 1, step: 1, rough: 1, loose: 1 }, { swell: 0.6 }, { air: 1 }, { dev: -1 }, { flail: 1 }, { firm: 1 }, { guard: true }];
  for (const s of Object.values(SPOTS)) { assert.ok(tissues.includes(s.tissue)); for (const x of signs) drawCloseup(g, { tissue: s.tissue, press: 1, time: 0.3, breath: 0.5, skin: '#caa', glove: '#36b', cloth: '#fff', thick: true, signs: x, x: 90 }); }
  assert.ok(calls.every(([, a]) => a.flat().every((v) => typeof v !== 'number' || Number.isFinite(v)))); assert.ok(!calls.some(([k]) => /text/i.test(k)), 'no words');
  assert.ok(dent('skull', 1) < dent('belly', 1) / 2);
});
test('the quick areas hold every small region once, and each middle point is where it says', async () => {
  const { AREAS, areaKeys, areaOf, areaName, MIDDLE, SPOTS, spotAt } = await import('../src/regions.js'), { RAPID } = await import('../src/sim.js');
  const all = Object.values(AREAS).flatMap((a) => a.of); assert.deepEqual([...all].sort(), Object.keys(SPOTS).sort());
  for (const [id, p] of Object.entries(MIDDLE)) assert.equal(spotAt(p).id, id, id);
  for (const r of RAPID) { assert.ok(areaName(r)); assert.ok(areaKeys(r).length); }
  assert.equal(areaOf(spotAt([0.18, 0.3, 0.05])), 'lowerLegL'); assert.equal(areaOf(spotAt([0.05, 1.04, 0.13])), 'abdomen');
});
