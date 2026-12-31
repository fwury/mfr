import test from 'node:test';
import assert from 'node:assert/strict';
import { roll } from '../src/situations.js';
import { mark } from '../src/debrief.js';
import { mustLift, leakFor, PROPANE } from '../src/heavy.js';
import { readyForEMS, createPatient, shockable } from '../src/sim.js';

const call = (condition, want = {}, level = 'mfr') => roll({ seed: 11, level, want: { condition, ...want } });
const rec = (sit, ids, more = {}) => ({ sit, events: [['scan', -5], ['arrived', 0], ...ids].map(([id, t, x]) => ({ id, t: 100 + t, text: id, ...x })), notes: [], end: 700, kit: [], hazards: [], ...more });
const item = (c, re) => mark(c).items.find((i) => re.test(i.label));

test('a weight comes off the chest, and stays on a leg', () => {
  assert.ok(mustLift('chest') && mustLift('abdomen') && !mustLift('shinL') && !mustLift('forearmR'));
  const leg = call('pinLeg'), chest = call('pinChest'); assert.match(leg.load, /^shin/); assert.equal(chest.load, 'chest'); assert.equal(leg.pose, 'supine');
  assert.equal(item(rec(leg, []), /^Left the weight/).state, 'done'); assert.equal(item(rec(leg, [['lift', 30]]), /^Left the weight/).state, 'missed');
  assert.equal(item(rec(chest, [['lift', 40]]), /^Got the weight/).state, 'done'); assert.equal(item(rec(chest, [['lift', 200]]), /^Got the weight/).state, 'late'); assert.equal(item(rec(chest, []), /^Got the weight/).state, 'missed');
});
test('someone frozen solid is left alone, with no CPR expected and no critical error for not starting', () => {
  const sit = call('frozen'); assert.ok(sit.solid && sit.arrest && !sit.block && !sit.gasps && !sit.trap && !sit.leak);
  const good = [['gloves', 2], ['voice', 4], ['moi', 6, { text: 'bystander' }], ['breathing', 20, { secs: 10 }], ['pulse', 40, { secs: 10 }], ['solidFelt', 50], ['911', 70], ['crowd', 80]], m = mark(rec(sit, good, { notes: [{ time: '14:12', text: 'a' }, { time: '14:13', text: 'b' }] }));
  assert.deepEqual(m.crit, []); assert.ok(m.total >= 95, `${m.total} ${m.items.filter((i) => i.state !== 'done').map((i) => i.label)}`); assert.ok(!m.items.some((i) => /compressions|AED|oxygen|blood pressure|Head-to-toe/i.test(i.label)));
  assert.equal(item(rec(sit, [...good, ['move', 90]]), /^Left them as/).state, 'missed'); const p = createPatient({ solid: true }); p.arrest = true; assert.ok(!shockable(p));
  assert.ok(readyForEMS(rec(sit, good).events, { solid: true })); assert.ok(!readyForEMS(rec(sit, good.slice(0, 4)).events, { solid: true }));
});
test('leaking gas only comes up beside a cardiac arrest, and has to be dealt with', () => {
  let n = 0, of = 0; for (let s = 0; s < 400; s++) { const x = roll({ seed: s, level: 'mfr', want: { condition: 'arrest', place: PROPANE[s % PROPANE.length] } }); if (!PROPANE.includes(x.place)) continue; of++; if (x.leak) { n++; assert.ok(!x.trap && !x.trouble?.late); } } assert.ok(n / of > 0.2 && n / of < 0.5, `${n} of ${of}`);
  assert.equal(leakFor({ condition: 'mi', place: 'fair' }, () => 0), null);
  const sit = call('arrest', { leak: { side: 1 } }), hz = { hazards: [{ kind: 'leak', control: 'Cylinder valve' }] }; assert.ok(sit.leak);
  assert.equal(item(rec(sit, [['control', 30, { text: 'Used the cylinder valve' }]], hz), /leaking gas/).state, 'done'); assert.equal(item(rec(sit, [['drag', 40, { dist: 5 }]], hz), /leaking gas/).state, 'done'); assert.equal(item(rec(sit, [], hz), /leaking gas/).state, 'missed');
});
test('some crashed cars are locked, but only for responders and never with an alert driver or a fire', () => {
  let n = 0; for (let s = 0; s < 300; s++) for (const level of ['sfa', 'mfr']) { const x = roll({ seed: s, level, want: { condition: 'crash' } }); if (x.trap?.locked) { n++; assert.equal(level, 'mfr'); assert.notEqual(x.base.loc, 'A'); assert.ok(!x.trap.fire); } } assert.ok(n > 15, `${n}`);
});
test('someone walking after a crash can stay on their feet', () => { const sit = call('walkedAway'); assert.equal(sit.pose, 'stand'); assert.equal(item(rec(sit, []), /stay on their feet/).state, 'done'); assert.equal(item(rec(sit, [['move', 50, { text: 'Moved the patient: on their back' }]]), /stay on their feet/).state, 'missed'); });
