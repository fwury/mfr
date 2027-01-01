import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MORE as SKIN, MORE } from '../src/marks.js';
import { seenFor, veins, breathNoise, MARKS, MAX_MARKS, SIGHTS, AT } from '../src/visible.js';
import { roll, CONDITIONS } from '../src/situations.js';

const pt = (region) => ({ region, kind: 'fracture', pt: { rest: [0.18, 0.3, 0.05] } }), call = (condition, seed) => roll({ seed, want: { condition } });
const covered = ([x, y]) => { const a = Math.abs(x); return a < 0.23 && ((y > 0.7 && y < 0.955) || (a < 0.17 && y > 1.105 && y < 1.262) || (a > 0.064 && a < 0.082 && y >= 1.262 && y < 1.4)); };
test('the same call always shows the same signs', () => { for (let s = 1; s < 40; s++) { const c = call('struck', s); assert.deepEqual(seenFor(c), seenFor(c)); } });
test('every condition gives marks the skin can draw, and never too many', () => {
  for (const id of Object.keys(CONDITIONS)) for (let s = 1; s < 60; s++) { const c = call(id, s), v = seenFor(c, { injury: c.injury && pt(c.injury.region) }); assert.ok(v.marks.length <= MAX_MARKS); for (const m of v.marks) { assert.ok(MARKS.includes(m.kind) || SKIN.includes(m.kind), m.kind); assert.equal(m.at.length, 3); } }
});
test('nothing is hidden under underwear', () => { for (const [k, p] of Object.entries(AT)) assert.ok(!covered(p), k); });
test('signs fit the story', () => {
  const some = (id, f, n = 80) => Array.from({ length: n }, (_, s) => seenFor(call(id, s + 1), { injury: null })).filter(f).length;
  assert.ok(some('allergy', (v) => v.marks.some((m) => m.kind === 'hives')) === 80); assert.ok(some('seizure', (v) => v.mouth?.bitten) > 15);
  assert.ok(some('stroke', (v) => Object.keys(v.limbs).length === 2) === 80); assert.equal(some('panic', (v) => v.marks.some((m) => /clear|pink|hives|burn|hole|bone/.test(m.kind)) || v.wet || v.limbs), 0);
  assert.equal(some('concussion', (v) => v.marks.some((m) => m.kind === 'bruise')), 0, 'dark bruising takes hours');
});
test('a medical ID never contradicts what the patient says', () => { for (let s = 1; s < 400; s++) { const c = roll({ seed: s }), v = seenFor(c); if (v.tag === 'DIABETES') assert.match(c.facts.history + c.facts.medications, /diabet|insulin/i); if (v.tag === 'PENICILLIN ALLERGY') assert.match(c.facts.allergies, /penicillin/i); } });
test('neck veins empty with blood loss, and mild ones empty on sitting up', () => { assert.ok(veins(1) > 0.9); assert.equal(veins(1, { volume: 3500 }), 0); assert.ok(veins(0.28, { flat: false }) < 0.05); assert.ok(veins(1, { flat: false }) > 0.6); assert.equal(veins(undefined), 0); });
test('a blocked airway snores until it’s opened, and fluid gurgles', () => {
  const u = { loc: 'U', rr: 10 }; assert.equal(breathNoise(u), 'snore'); assert.equal(breathNoise({ ...u, open: true }), null); assert.equal(breathNoise({ ...u, side: true }), null); assert.equal(breathNoise({ ...u, fluid: 1, open: true }), 'gurgle'); assert.equal(breathNoise({ loc: 'U', rr: 0 }), null); assert.equal(breathNoise({ loc: 'A', rr: 15 }), null);
});
test('practice patients use kinds that exist', () => { for (const [, o] of SIGHTS) for (const m of o.seen?.marks ?? []) assert.ok([...MARKS, ...MORE].includes(m.kind)); });
