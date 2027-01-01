import test from 'node:test';
import assert from 'node:assert/strict';
import { RAPID, HEAD_TO_TOE, createPatient, step, signs, shock, chokeAt, dressingEffect, sequence, readyForEMS } from '../src/sim.js';

const run = (p, secs, env) => { for (let i = 0; i < secs; i++) step(p, 1, env); return p; };

test('a healthy patient stays healthy', () => {
  const p = run(createPatient(), 1800);
  assert.equal(p.loc, 'A'); assert.ok(Math.abs(p.hr - 76) < 1); assert.ok(signs(p).capRefill < 2);
});
test('uncontrolled bleeding causes shock, then unresponsiveness', () => {
  const p = createPatient(); p.wound = { region: 'forearmL', rate: 260 };
  run(p, 180); assert.ok(p.hr > 85 && p.loc === 'A');
  run(p, 300); assert.ok(signs(p).cool && p.loc !== 'A');
});
test('pressure, then a snug dressing, controls bleeding without cutting circulation', () => {
  const p = createPatient(); p.wound = { region: 'forearmL', rate: 260 };
  run(p, 60, { pressure: 0.92 });
  p.dressings.forearmL = { pad: true, wrap: true, tension: 0.6 };
  run(p, 600);
  assert.ok(p.volume > 4600); assert.equal(p.loc, 'A'); assert.equal(chokeAt(p, 'handL'), 0);
});
test('a tight bandage chokes the hand below it, and only that hand', () => {
  const p = createPatient(); p.dressings.forearmL = { pad: true, wrap: true, tension: 1 };
  assert.equal(chokeAt(p, 'handL'), 1); assert.equal(chokeAt(p, 'handR'), 0); assert.equal(chokeAt(p, 'footL'), 0);
  assert.ok(dressingEffect({ pad: true, wrap: true, tension: 0.1 }).control < 0.3);
});
test('not breathing leads to arrest unless breaths are given', () => {
  const a = createPatient({ base: { rr: 0, loc: 'U' } }); run(a, 400); assert.ok(a.arrest);
  const b = createPatient({ base: { rr: 0, loc: 'U' } });
  for (let i = 0; i < 400; i++) step(b, 1, { breaths: i % 5 === 0 ? 1 : 0 });
  assert.ok(!b.arrest);
});
test('a shock works only with CPR behind it', () => {
  const p = createPatient(); p.arrest = true; run(p, 30); shock(p); assert.equal(shock(p), false);
  run(p, 60, { cpr: 1 }); assert.equal(shock(p), true); assert.ok(!p.arrest);
});
test('paramedics wait for the full sequence', () => {
  const ev = []; let t = 0;
  const add = (id, o = {}) => ev.push({ id, t: (t += 5), ...o });
  for (const id of ['scan', 'gloves', 'identify', 'voice', 'consent', 'moi', '911', 'answered']) add(id);
  add('breathing', { secs: 10 }); add('pulse', { secs: 10 }); add('skin');
  assert.equal(sequence(ev)[1].done, false);
  for (const r of RAPID.slice(1)) add('feel', { area: r });
  assert.equal(sequence(ev)[1].done, false, 'one part missed');
  add('look', { area: RAPID[0] });
  assert.equal(sequence(ev)[1].done, false, 'the rapid survey needs hands');
  add('feel', { area: RAPID[0] });
  assert.deepEqual(sequence(ev).map((s) => s.done), [true, true, false, false]);
  for (const l of 'SAMPLE') add('sample' + l);
  add('breathing', { secs: 30 }); add('pulse', { secs: 30 }); add('pupils');
  for (const c of HEAD_TO_TOE) for (const k of c) add('feel', { spots: [k] });
  for (const region of ['handL', 'handR', 'footL', 'footR']) add('csm', { region });
  assert.equal(readyForEMS(ev, { alert: true }), false);
  add('breathing', { secs: 12 }); add('pulse', { secs: 12 });
  assert.equal(readyForEMS(ev, { alert: true }), true);
});
test('in cardiac arrest, CPR and the AED release the paramedics instead', () => {
  const ev = [{ id: '911', t: 0 }, { id: 'compressions', t: 9, count: 150 }];
  assert.equal(readyForEMS(ev, { arrest: true }), false);
  ev.push({ id: 'aedAnalyse', t: 20 });
  assert.equal(readyForEMS(ev, { arrest: true }), true);
});
