import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trapFor, reach, pullSpeed, roundCar, SAFE, MOST, BLAZE } from '../src/extricate.js';
import { PLACES, roll, CONDITIONS } from '../src/situations.js';
import { mark } from '../src/debrief.js';

test('a fire spreads, then stops short of the safe distance', () => { assert.ok(reach(0) < 0.6 && reach(60) > reach(20) && reach(9999) === MOST && SAFE > MOST + 0.9); });
test('there is time to pull someone clear alone', () => { const from = 2.3; let t = 25, d = from; while (d < SAFE) { t += 0.1; d += pullSpeed(false, true) * 0.1; assert.ok(d > reach(t) + 0.55, `caught at ${t}s`); } assert.ok(t < 45); });
test('fires only trap people who can’t walk away, and are uncommon', () => {
  let n = 0, all = 0; for (const place of Object.keys(BLAZE)) assert.ok(PLACES[place], place);
  for (let seed = 0; seed < 6000; seed++) { const s = roll({ seed, level: seed % 2 ? 'mfr' : 'sfa' }); all++; if (!s.trap || s.trap.kind === 'car') continue; n++; assert.ok(!s.refuses); assert.ok(s.base.loc !== 'A' || s.injury, s.condition); } assert.ok(n > 15 && n < all * 0.08, `${n} of ${all}`);
});
const call = (extra, events) => { const sit = { ...roll({ seed: 3, level: 'mfr', want: { condition: 'opioid' } }), ...extra }; return mark({ sit, events: [{ id: 'arrived', t: 10, text: '', s: { loc: 'P' } }, ...events], notes: [], end: 400, hazards: extra.trap ? [{ kind: 'blaze' }] : [] }); };
test('dragging is right from a fire and wrong without a danger', () => {
  const drag = { id: 'drag', t: 40, text: '', clear: true, s: { loc: 'P' } }, fire = call({ trap: { kind: 'blaze' } }, [drag]).items.find((i) => /away from the fire/.test(i.label)); assert.equal(fire.state, 'done');
  assert.ok(call({ trap: null }, [drag]).items.some((i) => i.harm && /^Dragged/.test(i.label))); assert.equal(call({ trap: { kind: 'blaze' } }, []).items.find((i) => /away from the fire/.test(i.label)).state, 'missed');
});
const crash = (want, events, hazards = []) => { const sit = roll({ seed: 5, level: 'sfa', want: { condition: 'crash', refuses: null, ...want } }); return mark({ sit, events: [{ id: 'arrived', t: 10, text: '', s: { loc: sit.base.loc, arrest: sit.arrest } }, ...events], notes: [], end: 400, hazards }); }, item = (m, re) => m.items.find((i) => re.test(i.label));
test('a crash leaves someone in the driver’s seat, and only there', () => {
  for (let seed = 0; seed < 60; seed++) { const s = roll({ seed, level: seed % 2 ? 'mfr' : 'sfa', want: { condition: 'crash' } }); assert.equal(s.spot, 'wheel'); assert.equal(s.trap.kind, 'car'); assert.ok(/^(sit|slump)$/.test(s.pose), s.pose); }
  for (let seed = 0; seed < 600; seed++) { const s = roll({ seed }); assert.equal(s.trap?.kind === 'car', s.condition === 'crash'); }
});
test('they stay in the car unless there’s danger or they need CPR', () => {
  const out = { id: 'move', t: 60, text: '', car: true, clear: false, s: { loc: 'A' } }, safe = { trap: { kind: 'car', fire: false }, response: 'A' };
  assert.ok(item(crash(safe, [out]), /^Took them out of the car when/)?.harm); assert.ok(!item(crash(safe, []), /out of the car/));
  const fire = [{ kind: 'blaze' }], burning = { trap: { kind: 'car', fire: true }, response: 'A' }, drag = { id: 'drag', t: 80, text: '', clear: true, s: { loc: 'A' } }; assert.equal(item(crash(burning, [out, drag], fire), /away from the fire/).state, 'done'); assert.ok(!item(crash(burning, [out, drag], fire), /when nothing/)); assert.equal(item(crash(burning, [], fire), /away from the fire/).state, 'missed');
  const dead = { trap: { kind: 'car', fire: false }, response: 'U' }, cpr = { id: 'compressions', t: 110, text: '', count: 30, s: { loc: 'U', arrest: true } }, m = crash(dead, [{ ...out, s: { loc: 'U', arrest: true } }, cpr]); assert.equal(item(m, /^Got them out of the car/).state, 'done'); assert.equal(item(m, /^Started compressions/).state, 'done');
});
test('the way round a car never goes through it', () => {
  for (let a = 0; a < 6.28; a += 0.2) for (const open of [false, true]) { let [x, z] = [Math.sin(a) * 4, Math.cos(a) * 4]; for (const [X, Z] of [...roundCar(x, z, open), [0.92, 0]]) { for (let t = 0; t <= 1; t += 0.05) { const px = x + (X - x) * t, pz = z + (Z - z) * t; assert.ok(!(px > -1.28 && px < 0.52 && Math.abs(pz) < 2.33), `${a.toFixed(1)}: ${px.toFixed(2)},${pz.toFixed(2)}`); } [x, z] = [X, Z]; } }
});
