import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tissueFor, breakSigns, through, obvious, guards, DRILLS } from '../src/findings.js';
import { CLICKS } from '../src/regions.js';

const at = (region, rest, kind = 'fracture') => ({ region, kind, pt: { rest } }), seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };
test('nothing wrong means nothing to feel', () => assert.deepEqual(tissueFor(null), {}));
test('every break hurts and swells, but not every one grates, shifts or steps', () => {
  const all = Array.from({ length: 400 }, () => breakSigns()); assert.ok(all.every((s) => s.sore && s.swell > 0));
  for (const k of ['step', 'rough', 'loose']) { const n = all.filter((s) => s[k]).length; assert.ok(n > 80 && n < 360, k); }
});
test('a joint injury is felt from both sides of the joint', () => { const t = tissueFor(at('kneeL', [0.158, 0.447, 0.09])); assert.ok(t.upperLegL && t.lowerLegL); });
test('the abdomen has no bone: it guards, or turns firm with bleeding inside', () => {
  const inj = at('abdomen', [0.05, 1.03, 0.14]); assert.deepEqual(tissueFor(inj), { luq: { sore: 1, guard: 1 } });
  const t = tissueFor(inj, { volume: 3900 }); assert.equal(Object.keys(t).length, 4); assert.ok(Object.values(t).every((s) => s.firm && !s.step));
});
test('a broken pelvis gives way from the front and from the sides', () => { const t = tissueFor(at('pelvis', [0.08, 0.9, 0.125])); assert.ok(t.pelvisDown.loose && t.pelvisIn.loose); });
test('broken ribs may bring a flail section or air under the skin, on the injured side only', () => {
  const inj = at('chest', [-0.07, 1.23, 0.14]), last = (v) => () => v; assert.ok(tissueFor(inj, { rnd: last(0.1) }).ribsR.flail); assert.ok(tissueFor(inj, { rnd: last(0.4) }).ribsR.air); assert.equal(tissueFor(inj, { rnd: last(0.4) }).ribsL, undefined);
});
test('thick clothing lets only a big deformity through', () => {
  const small = through({ step: 0.4, rough: 1, air: 1, sore: 1 }, true); assert.ok(!small.step && !small.rough && !small.air && small.sore);
  assert.equal(through({ step: 0.9 }, true).step, 0.9); assert.equal(through({ air: 1 }, false).air, 1); assert.equal(through(undefined, true), null);
});
test('sweeping past notices only what’s obvious, and nobody unresponsive guards', () => { assert.ok(obvious({ step: 0.9 })); assert.ok(!obvious({ step: 0.4, swell: 1, air: 1 })); assert.ok(guards({ guard: 1 }, 'A')); assert.ok(!guards({ guard: 1 }, 'U')); });
test('practice patients only use places you can palpate', () => { const keys = new Set(CLICKS.flat()); for (const [, o] of DRILLS) for (const k of Object.keys(o.tissue ?? {})) assert.ok(keys.has(k), k); });
test('a quick touch finds a big break and misses a small one', async () => {
  const { plain, strength } = await import('../src/findings.js'); assert.ok(strength(plain({ sore: 1, step: 0.9, swell: 0.8 })) > 0.8); assert.ok(strength(plain({ sore: 1, step: 0.4, swell: 0.35, air: 0.5 })) < 0.05);
});
