import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incident, start, jumpStart, markMCI, INCIDENTS, TAG } from '../src/mci.js';
import { PLACES } from '../src/situations.js';
import { createPatient, step } from '../src/sim.js';

const body = (s) => { const p = createPatient({ base: s.base, volume: s.volume, look: s.look }); if (s.arrest) { p.arrest = true; p.loc = 'U'; } if (s.tongue) p.tongue = true; if (s.breathless) p.breathless = true; if (s.wound) p.wound = { ...s.wound }; for (let i = 0; i < 20; i++) step(p, 0.05); return p; };
test('every incident has 6 to 8 people, with someone in each main group, in a place it could happen', () => {
  for (let s = 0; s < 400; s++) { const x = incident({ seed: s * 91 }); assert.ok(x.casualties.length >= 6 && x.casualties.length <= 8); assert.ok(x.incident.places.includes(x.place)); assert.ok(PLACES[x.place].spots[x.spot] && !PLACES[x.place].spots[x.spot].seat); for (const k of ['green', 'yellow', 'red']) assert.ok(x.casualties.some((c) => c.cat === k)); assert.ok(x.casualties.every((c) => (c.age >= 18 || (c.kid && c.mci.startsWith('kid'))) && c.place === x.place && !c.refuses && !c.trouble)); }
  assert.deepEqual(incident({ seed: 5 }), incident({ seed: 5 })); for (const i in INCIDENTS) assert.equal(incident({ seed: 3, want: { incident: i } }).mciId, i);
});
test('START gives each casualty the tag they were made for', () => { for (let s = 0; s < 150; s++) for (const c of incident({ seed: s * 37 }).casualties) { const p = body(c); assert.equal(start(p, { walks: c.walks, age: c.age, bolt: c.bolt }), c.cat, `${c.mci} rr ${p.rr} loc ${p.loc}`); } });
test('START follows its own steps', () => {
  const p = (b, o = {}) => Object.assign(createPatient({ base: b }), o); assert.equal(start(p({ rr: 18 }), { walks: true }), 'green'); assert.equal(start(p({ rr: 18 })), 'yellow'); assert.equal(start(p({ rr: 34 })), 'red'); assert.equal(start(p({ rr: 18, loc: 'V' })), 'red'); assert.equal(start(p({ rr: 18 }, { shockLevel: 0.6 })), 'red'); assert.equal(start(p({ rr: 0 }, { rr: 0 })), 'black'); assert.equal(start(p({ rr: 0 }, { rr: 0, tongue: true })), 'red');
});
test('JumpSTART differs from START where it should', () => { assert.equal(jumpStart({ breathing: false, pulse: true, breathsHelped: true }), 'red'); assert.equal(jumpStart({ breathing: false, pulse: true, breathsHelped: false }), 'black'); assert.equal(jumpStart({ breathing: false, pulse: false }), 'black'); assert.equal(jumpStart({ breathing: true, rr: 38, pulse: true, avpu: 'V' }), 'yellow'); assert.equal(jumpStart({ breathing: true, rr: 12, pulse: true, avpu: 'A' }), 'red'); });
const job = (f = () => {}) => { const x = incident({ seed: 11, size: 6 }), c = { arrived: 0, end: 600, first: [], events: [{ id: 'walkers', t: 20 }, { id: '911', t: 30 }, { id: 'numbers', t: 400 }], cas: x.casualties.map((k, i) => ({ name: `P${i}`, cat: k.cat, tag: k.cat, truth: k.cat, now: k.cat, at: 40 + i * 40, needs: { ...(k.tongue && { airway: 90 }), ...(k.mci === 'bleed' && { bleed: 120 }) } })) }; c.first = c.cas.map((k, i) => i).sort((a, b) => 'red yellow green black'.indexOf(c.cas[a].cat) - 'red yellow green black'.indexOf(c.cas[b].cat)); f(c); return markMCI(c); };
test('sorting everyone well passes; mistakes cost, and writing off someone who could live fails', () => {
  assert.equal(job().total, 100); assert.ok(job().pass); assert.ok(job((c) => { c.cas = c.cas.map((k) => ({ ...k, tag: undefined, at: undefined })); c.events = []; }).total < 30);
  const r = job((c) => { const k = c.cas.find((k) => k.cat === 'red'); k.tag = 'black'; }); assert.ok(!r.pass && /deceased/.test(r.crit[0].label)); assert.match(job((c) => { c.cas.find((k) => k.cat === 'red').tag = 'green'; }).crit[0].label, /minor/); assert.ok(job((c) => c.events.push({ id: 'cprStart', t: 60 })).items.some((i) => i.harm)); assert.equal(job((c) => c.first.reverse()).items.find((i) => /urgent first/.test(i.label)).state, 'missed'); assert.equal(Object.keys(TAG).length, 4);
});
test('children are sorted with JumpSTART, and 5 breaths can save one', () => {
  let kids = 0; for (let s = 0; s < 200; s++) kids += incident({ seed: s }).casualties.some((c) => c.kid); assert.ok(kids > 90 && kids < 150, `${kids}`);
  const find = (k) => incident({ seed: 4, want: { child: k, incident: 'crowd' } }).casualties.find((c) => c.mci === k); assert.equal(start(body(find('kidFast'))), 'red'); assert.equal(start(body(find('kidFast')), { age: 9 }), 'yellow'); assert.equal(start(body(find('kidDrowsy')), { age: 8 }), 'yellow');
  const p = body(find('kidBreath')); assert.equal(start(p, { age: 7 }), 'red'); for (let i = 0; i < 5; i++) step(p, 1, { breaths: 0.9 }); for (let i = 0; i < 20; i++) step(p, 1); assert.ok(p.rr > 14 && !p.breathless); assert.equal(start(p, { age: 7 }), 'red');
});
test('lightning turns the order around: whoever isn’t breathing is red, and gets CPR first', () => {
  const x = incident({ seed: 4, want: { incident: 'lightning' } }), bolt = x.casualties.find((c) => c.bolt); assert.equal(x.weather, 'rain'); assert.ok(bolt.arrest); assert.equal(start(body(bolt), { bolt: true }), 'red'); assert.equal(start(body(bolt)), 'black');
  const cas = x.casualties.map((c, i) => ({ name: `P${i}`, bolt: c.bolt, cat: c.cat, tag: c.cat, truth: c.cat, now: c.cat, at: 40 + i * 20 })), run = (ev) => markMCI({ arrived: 0, end: 500, events: ev, cas }), it = (m) => m.items.find((q) => /^Started CPR first/.test(q.label));
  assert.equal(it(run([{ id: 'partnerCPR', t: 60 }])).state, 'done'); assert.equal(it(run([])).state, 'missed'); assert.ok(!run([{ id: 'partnerCPR', t: 60 }]).items.some((q) => q.harm));
});
