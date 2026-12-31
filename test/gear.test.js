import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/gear.js';
import { createPatient, step, reverse, oxygenGain, chokeAt } from '../src/sim.js';
import { KITS, supply, lasts, ITEM_NAME } from '../src/data.js';
import { roll, CONDITIONS } from '../src/situations.js';
import { mark } from '../src/debrief.js';
const run = (p, secs, env) => { for (let i = 0; i < secs; i++) step(p, 1, env ?? {}); return p; };

test('the responder kits hold exactly what was listed', () => {
  const q = (k) => Object.fromEntries(KITS[k].map((i) => [i.id, i.qty]));
  assert.deepEqual(q('bag'), { gloves: 5, bandaid: 1, gauze4: 10, abdominal: 2, eyepad: 2, roller: 6, pressure: 2, triangular: 10, tourniquet: 1, sam: 1, cold: 1, heat: 1, blanket: 2, penlight: 1 });
  assert.deepEqual(Object.keys(q('oxygen')).sort(), ['binder', 'bvm', 'cannula', 'collar', 'cuff', 'maskAdult', 'maskChild', 'maskInfant', 'naloxone', 'npa', 'nrb', 'opa', 'oximeter', 'penlight', 'stethoscope', 'suction', 'tank']); assert.equal(q('oxygen').nrb, 2);
  assert.deepEqual(Object.keys(q('aed')), ['aspirin']); assert.equal(supply('mfr').gauze4, 10); assert.equal(supply('sfa').tank, undefined); assert.ok(lasts('bvm') && !lasts('opa')); for (const k of Object.values(KITS).flat()) assert.ok(ITEM_NAME[k.id]);
});
test('the oxygen tank only works when it’s put together', () => {
  const o = R.newTank(1800); assert.equal(R.gauge(o), 0); assert.match(R.handle(o, 'flow', 10), /isn’t on yet/); assert.equal(R.handle(o, 'key'), null); assert.equal(R.leak(o), 2); assert.match(R.handle(o, 'seat'), /blasting/); R.tickTank(o, 5); assert.ok(o.psi < 1700);
  R.handle(o, 'key'); assert.equal(R.handle(o, 'seat'), null); R.handle(o, 'key'); assert.equal(R.leak(o), 1); assert.ok(R.gauge(o) > 1600); R.handle(o, 'flow', 10); assert.equal(R.delivered(o), 5); assert.match(R.handle(o, 'seat'), /won’t budge/); R.handle(o, 'handle'); assert.equal(R.delivered(o), 10); assert.equal(R.leak(o), 0);
  R.handle(o, 'tube', 'nrb'); assert.equal(o.full, 0); R.handle(o, 'fill'); assert.equal(o.full, 1);
});
test('a full tank lasts a believable time, and a reservoir collapses at low flow', () => {
  const o = Object.assign(R.newTank(2000), { seated: true, tight: true, open: true, tube: 'nrb', flow: 15, full: 1, on: true }); assert.ok(R.minutesLeft(o) > 17 && R.minutesLeft(o) < 21); for (let i = 0; i < 600; i++) R.tickTank(o, 1); assert.ok(o.psi > 900 && o.psi < 1200); assert.equal(o.full, 1);
  o.flow = 4; for (let i = 0; i < 60; i++) R.tickTank(o, 1); assert.equal(o.full, 0); assert.ok(oxygenGain({ device: 'nrb', flow: 4, full: 0 }) < oxygenGain({ device: 'nrb', flow: 12, full: 1 }) / 3); o.psi = 0; assert.equal(R.delivered(o), 0);
});
test('airways: who tolerates them, and what goes wrong', () => {
  assert.equal(R.placeOPA({ loc: 'U', how: 'turn' }), 'in'); assert.equal(R.placeOPA({ loc: 'P', how: 'turn' }), 'gag'); assert.equal(R.placeOPA({ loc: 'U', how: 'straight' }), 'tongue');
  assert.equal(R.placeNPA({ loc: 'P', how: 'floor', jelly: true }), 'in'); assert.equal(R.placeNPA({ loc: 'P', how: 'floor' }), 'bleed'); assert.equal(R.placeNPA({ loc: 'A', how: 'floor', jelly: true }), 'refused'); assert.ok(R.noNose({ wound: { region: 'head' } }) && !R.noNose({ injury: { region: 'shinL' } }));
  assert.equal(R.breathIn({ mask: true, open: true }), 1); assert.equal(R.breathIn({ mask: 'adult', open: false }), 0); assert.ok(R.breathIn({ mask: 'infant', open: true }) < 0.1); assert.ok(R.breathIn({ mask: 'bvm', open: true, helper: true }) > R.breathIn({ mask: 'bvm', open: true }));
});
test('a tight tourniquet above the wound stops it; a loose, low or wrong-limb one doesn’t', () => {
  const p = (bands) => run(Object.assign(createPatient(), { wound: { region: 'forearmL', rate: 300 }, bands }), 60); const lost = (b) => 5000 - p(b).volume;
  assert.ok(lost({ upperArmL: { tight: 0.9 } }) < 5); assert.ok(lost({ upperArmL: { tight: 0.4 } }) > 200); assert.ok(lost({ upperArmR: { tight: 1 } }) > 250); assert.ok(lost({ handL: { tight: 1 } }) > 250); assert.equal(chokeAt(p({ upperArmL: { tight: 0.9 } }), 'handL'), 1);
});
test('naloxone takes minutes, and some need a second dose', () => {
  const o = { base: { rr: 5, loc: 'U', o2: 80 }, opioid: 1 }; const p = createPatient(o); reverse(p); run(p, 60); assert.ok(p.rr < 6); run(p, 260); assert.ok(p.rr > 10); assert.equal(p.loc, 'V');
  const q = createPatient({ ...o, opioid: 2 }); reverse(q); run(q, 300, { breaths: 0.18 }); assert.ok(q.rr < 6); reverse(q); run(q, 300, { breaths: 0.18 }); assert.ok(q.rr > 10);
});
test('fluid in the airway spoils breaths, and turning them drains it', () => { const p = createPatient({ base: { rr: 0, o2: 65, loc: 'U' }, fluid: 1 }), q = createPatient({ base: { rr: 0, o2: 65, loc: 'U' } }); step(p, 1, { breaths: 2 }); step(q, 1, { breaths: 2 }); assert.ok(q.o2 > p.o2 + 2); run(p, 12, { drain: true }); assert.equal(p.fluid, 0); });
test('a pelvic binder slows bleeding inside', () => { const go = (b) => run(Object.assign(createPatient({ internal: 45 }), { binder: b }), 600).volume; assert.ok(go(1) > go(0) + 250); });
test('new details never change an older call, and appear where they make sense', () => {
  let fluid = 0, second = 0, allergic = 0; for (let seed = 1; seed < 400; seed++) { const s = roll({ seed, level: 'mfr', want: { condition: ['opioid', 'mi', 'height'][seed % 3] } }); if (s.fluid) { fluid++; assert.ok(s.pose === 'supine'); } if (s.opioid === 2) second++; if (/aspirin/i.test(s.facts.allergies)) allergic++; if (s.internal) assert.equal(s.injury.region, 'pelvis'); }
  assert.ok(fluid > 10 && second > 20 && allergic > 10);
});
test('misusing equipment is marked down, and only for responders', () => {
  const sit = (c, seed = 3) => roll({ seed, level: 'mfr', want: { condition: c } }), s = { loc: 'A', rr: 20, o2: 97, shock: 0, arrest: false }, m = (st, ...ev) => mark({ sit: st, events: [{ id: 'arrived', t: 0, text: '', s }, ...ev.map((e, i) => ({ t: 10 + i, text: '', s, ...e }))], notes: [], end: 300, kit: ['bag', 'oxygen', 'aed'], hazards: [] }).items.filter((i) => i.harm).map((i) => i.label).join('|');
  assert.match(m(sit('stroke'), { id: 'aspirin', right: true }), /other than chest pain/); assert.match(m(sit('wrist'), { id: 'tourniquetOn', region: 'forearmL' }), /no severe bleeding/); assert.match(m(sit('mi'), { id: 'oxygen', device: 'nrb', flow: 15 }), /didn’t need/); assert.match(m(sit('concussion'), { id: 'npa', result: 'in' }), /NPA with a head/);
  assert.equal(m({ ...sit('mi'), level: 'sfa' }, { id: 'oxygen', device: 'nrb', flow: 15 }), ''); assert.ok(Object.keys(CONDITIONS).length);
});
