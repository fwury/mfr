import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPatient, step, bloodPressure, oximeter, temperature } from '../src/sim.js';
import { heardOrders } from '../src/talk.js';
import { partnerOrders } from '../src/plain.js';
import { TASKS, KIT, fits, plan, carriedOver, enqueue, dropping, obstacle, oxygenOrder, pushing } from '../src/partner.js';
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
    assert.ok(s.solid || temperature(p) >= 29 && temperature(p) < 42.5); }
});
test('no bag, no task; sitting up, no compressions; what goes together is done together', () => {
  assert.match(obstacle('bp', { kit: new Set(['bag']), flat: true }), /didn’t bring the oxygen kit/); assert.equal(obstacle('bp', { kit: all, flat: false }), null);
  for (const [a, b] of [['head', 'jaw'], ['bvm', 'tilt'], ['bvm', 'jaw'], ['seal', 'jaw'], ['press', 'pulse'], ['head', 'breathing']]) assert.equal(fits(a, b), 'with', a + b); assert.equal(fits('bvm', 'oxygen', 'bvm'), 'with'); assert.equal(fits('cpr', 'bp'), 'swap'); for (const [k, t] of Object.entries(TASKS)) if (t.keep) assert.ok(dropping(k), k);
  assert.match(obstacle('cpr', { kit: all, flat: false }), /flat/);
});
test('unclear oxygen orders get a question, clear ones are read back exactly, right or wrong', () => {
  assert.deepEqual(oxygenOrder('non-rebreather', '15'), { device: 'nrb', flow: 15, back: 'Non-rebreather at 15 litres.' }); assert.equal(oxygenOrder('nasal cannula', 12).flow, 12);
  assert.match(oxygenOrder('', '').ask, /Which mask/); assert.match(oxygenOrder('simple mask').ask, /only carry/); assert.match(oxygenOrder('cannula').ask, /How many litres/); assert.match(oxygenOrder('nrb', 25).ask, /15/);
});
test('compressions fade after about two minutes', () => { assert.ok(pushing(60) > 0.9); assert.ok(pushing(240) < 0.55); });
test('every condition has sensible blood pressure and temperature', () => { for (const c of Object.values(CONDITIONS)) { assert.ok(c.bp[0] >= 80 && c.bp[1] <= 210); assert.ok((c.solid || c.temp[0] >= 30) && c.temp[1] <= 42); } });

test('plain orders are understood however they’re put', () => {
  const p = { partner: true }, is = (s, ...k) => assert.deepEqual(heardOrders(s, p), k, s);
  for (const s of ['Let go', 'let go.', 'Okay, let go of the bag', 'You can let go now', 'Stop', 'Stop what you’re doing', 'Alex, stop', 'Stop bagging', 'that’s enough', 'hands off please']) is(s, 'stop');
  for (const s of ['Don’t let go', 'press here and don’t let go', 'stop the bleeding', 'hold it until I tell you to let go', 'did you let the dog out', 'stop the traffic']) is(s);
  is('Do a head-tilt chin-lift', 'doTilt'); is('can you tilt her head back', 'doTilt'); is('Do a jaw thrust', 'doJaw'); is('Start the BVM', 'doBVM'); is('start CPR', 'doCPR'); is('hold the c-spine', 'holdHead'); is('Let go and start compressions', 'stop', 'doCPR'); is('I’m going to do a jaw thrust'); is('Check his pulse', 'doPulse');
  assert.deepEqual(heardOrders('Start compressions'), []);
});

/* ---------- jobs that go together ---------- */
const ids = Object.keys(TASKS), HELD = ids.filter((k) => TASKS[k].keep), AIRWAY = ['tilt', 'jaw'], job = (task, o) => ({ type: 'do', task, keep: TASKS[task].keep, ...(o && { o }) }), BAG = { device: 'bvm', flow: 15 };
test('nothing makes your partner let go of an airway they can keep open, in either order', () => {
  for (const a of AIRWAY) for (const m of ['bvm', 'seal']) { assert.equal(plan(job(a), job(m)), 'into', a + m); assert.deepEqual(carriedOver(job(a), m), [a]); assert.equal(plan(job(m), job(a)), 'with', m + a); }
  for (const h of [...AIRWAY, 'bvm', 'seal']) { assert.equal(plan(job(h), job('oxygen', BAG)), 'with', h); assert.equal(plan(job('oxygen', BAG), job(h)), 'take', h); }
  for (const s of ['opa', 'npa', 'suction', 'naloxone']) assert.equal(plan(job('tilt'), job(s)), 'with', s);
  assert.equal(plan(job('head'), job('jaw')), 'with'); assert.deepEqual(carriedOver({ ...job('head'), also: ['jaw'] }, 'seal'), ['head', 'jaw']);
});
test('every pair of orders ends with both done, one after the other, or back to what was held', () => {
  for (const a of ids) for (const b of ids) { if (a === b) continue; const how = plan(job(a, a === 'oxygen' && BAG), job(b, b === 'oxygen' && BAG)); assert.match(how, /^(with|into|take|after|swap|drop)$/, a + b);
    if (how === 'into') assert.ok(TASKS[b].keep, a + b); if (how === 'take') assert.ok(!TASKS[a].keep && TASKS[b].keep, a + b); if (how === 'after') assert.ok(!TASKS[a].keep, a + b); if (how === 'swap') assert.ok(TASKS[a].keep, a + b); }
  for (const a of HELD) for (const b of HELD) if (a !== b && plan(job(a), job(b)) === 'with') for (const c of carriedOver({ ...job(a), also: [b] }, 'bvm')) assert.match(c, /tilt|jaw/);
});
test('a short job never waits behind one that goes on until they’re told to stop', () => {
  let q = []; for (const t of ['bvm', 'pulse', 'tilt', 'bp']) q = enqueue(q, job(t)); assert.deepEqual(q.map((x) => x.task), ['pulse', 'bp', 'bvm']); assert.deepEqual(q.at(-1).join, ['tilt']);
  q = enqueue(enqueue([], job('tilt')), job('bvm')); assert.deepEqual(q.map((x) => x.task), ['bvm']); assert.deepEqual(q[0].join, ['tilt']);
});
test('several things in one sentence are all heard', () => {
  const is = (s, tags, order) => { const r = partnerOrders(s); assert.deepEqual([...r.tags].sort(), [...tags].sort(), s); if (order) assert.deepEqual(r.order, order, s); };
  is('Do a head-tilt chin-lift and put the BVM on with oxygen at 15 litres', ['doTilt', 'doBVM', 'giveOxygen'], ['bvm', '15']); is('Set up a BVM with oxygen at fifteen litres while you do a head tilt', ['doTilt', 'doBVM', 'giveOxygen'], ['bvm', '15']);
  is('Start the BVM with oxygen', ['doBVM', 'giveOxygen'], ['bvm', '']); is('Connect oxygen to the BVM, 15 litres', ['giveOxygen'], ['bvm', '15']); is('Put the BVM on with oxygen at fifteen while you hold the tilt', ['doBVM', 'giveOxygen'], ['bvm', '15']); is('jaw thrust and bag them', ['doJaw', 'doBVM']); is('Breathe for him', ['doBVM']); is('Give two breaths', ['doBVM']); is('hold the mask on', ['doSeal']); is('Check his pulse and get the oximeter on', ['doPulse', 'doSpO2']);
});
