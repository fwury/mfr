import test from 'node:test';
import assert from 'node:assert/strict';
import { normal, decides, perSet, vitalsFor, padsFit, suits, FRONT, BACK } from '../src/kids.js';
import { roll, PLACES, CONDITIONS } from '../src/situations.js';
import { padPlan } from '../src/chest.js';
import { claimTrue, CASES } from '../src/debrief.js';
import { hit } from '../src/treat.js';
import { KIDS } from '../src/more/kids.js';

const calls = Array.from({ length: 5000 }, (_, seed) => roll({ seed, level: seed % 2 ? 'mfr' : 'sfa' })), kids = calls.filter((x) => x.age < 18);
test('some calls are for children, and most are not', () => { const p = kids.length / calls.length; assert.ok(p > 0.04 && p < 0.15, `${p}`); });
test('children are only where children would be, and never refuse, fight or carry adult medicine', () => {
  for (const x of kids) {
    assert.ok(suits(x.place, PLACES[x.place].spots[x.spot]), `${x.condition} ${x.place}/${x.spot}`); assert.equal(x.refuses, null); assert.ok(!x.trouble?.angry && !x.trouble?.lash); assert.ok(!x.meds?.pills && !x.edDrug && !x.meds?.nitro);
    assert.ok(x.says.allergies && x.says.medications && x.says.history); assert.doesNotMatch(Object.values(x.says).join(' '), /\b(my|I|I’m)\b/i, JSON.stringify(x.says)); assert.match(x.dispatch, /baby|child|boy|girl|teenager/i); assert.doesNotMatch(x.facts.doing, /beer|work|shift/i);
    if (x.age < 5 && !x.arrest && x.base.loc === 'A' && KIDS[x.condition]) assert.ok(x.mute || x.age >= 3, x.condition); if (x.age < 3) assert.ok(x.mute);
  }
});
test('their numbers suit their age', () => {
  for (const x of kids) if (!x.arrest && x.base.rr > 8) assert.ok(x.base.rr <= 60 && x.base.hr <= 190 && x.base.bp >= 50, JSON.stringify(x.base));
  const v = vitalsFor(4, { rr: 16, hr: 84, bp: 122 }), n = normal(4); assert.ok(v.rr >= n.rr[0] && v.rr <= n.rr[1] && v.hr >= n.hr[0] && v.hr <= n.hr[1]);
  assert.equal(claimTrue('Breathing normal', { rr: 25, hr: 120, loc: 'A' }, 5), true); assert.equal(claimTrue('Breathing normal', { rr: 25, hr: 120, loc: 'A' }), false); assert.equal(claimTrue('Pulse fast', { rr: 25, hr: 120, loc: 'A' }, 5), false);
});
test('infants have their own numbers, a parent there, and a flat place to lie', () => {
  const babies = kids.filter((x) => x.age < 1); assert.ok(babies.length > 10); for (const x of babies) { assert.ok(x.age >= 0.25 && x.parent && x.mute && x.pose === 'supine', JSON.stringify([x.age, x.pose])); assert.match(x.dispatch, /baby/i); assert.doesNotMatch(x.dispatch, /0\.\d/); if (!x.arrest) assert.ok(x.base.rr >= 30 && x.base.hr >= 120, JSON.stringify(x.base)); }
  const p = { block: { need: 8, got: 0 }, base: {} }; for (let i = 0; i < 10; i++) assert.ok(!hit(p, 'belly', { baby: true })); assert.equal(p.block.got, 0);
});
test('pads, consent and compressions follow the age', () => {
  assert.deepEqual(padPlan({}, { age: 4 }), [FRONT, BACK]); assert.equal(padPlan({}, { age: 4, child: true })[1], 'Lower left side'); assert.equal(padPlan({}, { age: 40 })[0], 'Upper right chest');
  assert.ok(padsFit(4, 'child', ['Upper right chest', 'Lower left side'])); assert.ok(!padsFit(4, 'adult', ['Upper right chest', 'Lower left side'])); assert.ok(padsFit(4, 'adult', [FRONT, BACK])); assert.ok(!padsFit(12, 'child', [FRONT, BACK]));
  assert.equal(perSet(6, true), 15); assert.equal(perSet(6, false), 30); assert.equal(perSet(40, true), 30); assert.ok(!decides(9) && decides(16) && decides(50));
});
test('every childhood illness can happen somewhere and has its marking', () => { for (const id of Object.keys(KIDS)) { assert.ok(CONDITIONS[id] && CASES[id], id); assert.ok(CONDITIONS[id].worry || kids.some((x) => x.condition === id), id); } });
