import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPatient, step, bloodPressure, oximeter, temperature } from '../src/sim.js';
import { TASKS, KIT, obstacle, oxygenOrder, pushing, pace } from '../src/partner.js';
import { CONDITIONS, roll } from '../src/situations.js';

const run = (p, secs, env = {}) => { for (let i = 0; i < secs; i++) step(p, 1, env); return p; };
const all = new Set(KIT.map((k) => k.id));
test('blood pressure falls as blood is lost, and there is none in cardiac arrest', () => {
  const p = run(createPatient(), 60), a = bloodPressure(p)[0]; p.volume = 3600; run(p, 60); assert.ok(bloodPressure(p)[0] < a - 25); p.arrest = true; assert.equal(bloodPressure(p), null);
});
test('oxygen raises a low reading only with enough flow, and never above 99', () => {
  const low = () => run(createPatient({ base: { o2: 88 } }), 60), p = low(); assert.equal(Math.round(p.o2), 88);
  p.oxygen = { device: 'nrb', flow: 15 }; run(p, 120); assert.ok(p.o2 >= 97 && p.o2 <= 99); const q = low(); q.oxygen = { device: 'nrb', flow: 2 }; run(q, 120); assert.ok(q.o2 < 92);
});
test('the oximeter gives nothing on cold hands or without a pulse', () => {
  assert.equal(oximeter(run(createPatient({ look: { cool: true } }), 5)), null); assert.equal(oximeter(createPatient()), 98);
});
test('the partner reports measurements, never a diagnosis or advice', () => {
  for (let i = 0; i < 400; i++) { const s = roll({ seed: i * 31, level: 'mfr' }), p = run(createPatient({ base: s.base, volume: s.volume, look: { ...s.look, pin: s.pin } }), 20); if (s.arrest) p.arrest = true;
    for (const t of Object.values(TASKS)) if (t.report) { const r = t.report(p); assert.ok(r && !/undefined|NaN|null/.test(r), r); assert.doesNotMatch(r, /should|need to|normal|\blow\b|high|shock|overdose|stroke|attack/i); }
    assert.ok(temperature(p) >= 29 && temperature(p) < 42.5); }
});
test('no bag, no task; holding something, no second job; sitting up, no compressions', () => {
  assert.match(obstacle('bp', { kit: new Set(['bag']), flat: true }), /didn’t bring the oxygen kit/); assert.equal(obstacle('bp', { kit: all, flat: false }), null);
  assert.match(obstacle('pulse', { kit: all, flat: true, job: 'head' }), /got the head/); assert.match(obstacle('cpr', { kit: all, flat: false }), /flat/); assert.equal(obstacle('pulse', { kit: all, flat: true, job: 'bp' }), null);
});
test('unclear oxygen orders get a question, clear ones are read back exactly, right or wrong', () => {
  assert.deepEqual(oxygenOrder('non-rebreather', '15'), { device: 'nrb', flow: 15, back: 'Non-rebreather at 15 litres.' }); assert.equal(oxygenOrder('nasal cannula', 12).flow, 12);
  assert.match(oxygenOrder('', '').ask, /Which mask/); assert.match(oxygenOrder('simple mask').ask, /only carry/); assert.match(oxygenOrder('cannula').ask, /How many litres/); assert.match(oxygenOrder('nrb', 25).ask, /15/);
});
test('compressions fade after about two minutes, and bags slow you down', () => { assert.ok(pushing(60) > 0.9); assert.ok(pushing(240) < 0.55); assert.ok(pace(4) < pace(1)); });
test('every condition has sensible blood pressure and temperature', () => { for (const c of Object.values(CONDITIONS)) { assert.ok(c.bp[0] >= 80 && c.bp[1] <= 210); assert.ok((c.solid || c.temp[0] >= 30) && c.temp[1] <= 42); } });
