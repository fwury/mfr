import { test } from 'node:test'; import assert from 'node:assert/strict';
import { pulseAt, jetSpeed, reach, poolRadius } from '../src/blood.js';
import { createPatient, step } from '../src/sim.js';
const bleeding = (vessel = 'artery', o = {}) => { const P = createPatient(o); P.wound = { region: 'forearmL', rate: 260, vessel, spread: 0.16, pooled: 0 }; step(P, 0.1); return P; };

test('a spurt rises with the beat and has died away before the next one', () => {
  const v = Array.from({ length: 100 }, (_, i) => pulseAt(i / 100)); const top = Math.max(...v); assert.ok(top > 0.99); assert.ok(v.indexOf(top) < 15); assert.ok(v[99] < 0.05); assert.equal(pulseAt(7.25), pulseAt(0.25));
});
test('only an uncovered artery in someone with a pulse spurts', () => {
  const P = bleeding(); assert.ok(jetSpeed(P) > 1.5); assert.equal(jetSpeed(P, false), 0, 'clothing stops it');
  for (const v of ['vein', 'capillary']) assert.equal(jetSpeed(bleeding(v)), 0); P.dressings.forearmL = { pad: 'gauze' }; assert.equal(jetSpeed(P), 0); delete P.dressings.forearmL; P.arrest = true; assert.equal(jetSpeed(P), 0);
});
test('pressing stops the spurt, and it weakens as blood is lost', () => {
  const P = bleeding(), full = jetSpeed(P); step(P, 0.1, { pressure: 0.8 }); assert.equal(jetSpeed(P), 0); step(P, 0.1); assert.ok(jetSpeed(P) > full * 0.95);
  const low = jetSpeed(bleeding('artery', { volume: 3400 })); assert.ok(low > 0 && low < full * 0.6);
});
test('blood runs further and pools wider the more is lost', () => { assert.ok(reach(40) > reach(5)); assert.ok(poolRadius(500) > 0.24 && poolRadius(500) < 0.32); assert.equal(poolRadius(-3), 0); });
