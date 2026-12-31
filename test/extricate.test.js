import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trapFor, reach, pullSpeed, SAFE, MOST, BLAZE } from '../src/extricate.js';
import { PLACES, roll, CONDITIONS } from '../src/situations.js';
import { mark } from '../src/debrief.js';

test('a fire spreads, then stops short of the safe distance', () => { assert.ok(reach(0) < 0.6 && reach(60) > reach(20) && reach(9999) === MOST && SAFE > MOST + 0.9); });
test('there is time to pull someone clear alone', () => { const from = 2.3; let t = 25, d = from; while (d < SAFE) { t += 0.1; d += pullSpeed(false, true) * 0.1; assert.ok(d > reach(t) + 0.55, `caught at ${t}s`); } assert.ok(t < 45); });
test('fires only trap people who can’t walk away, and are uncommon', () => {
  let n = 0, all = 0; for (const place of Object.keys(BLAZE)) assert.ok(PLACES[place], place);
  for (let seed = 0; seed < 1500; seed++) { const s = roll({ seed, level: seed % 2 ? 'mfr' : 'sfa' }); all++; if (!s.trap) continue; n++; assert.ok(!s.refuses); assert.ok(s.base.loc !== 'A' || s.injury, s.condition); } assert.ok(n > 5 && n < all * 0.08, `${n} of ${all}`);
});
const call = (extra, events) => { const sit = { ...roll({ seed: 3, level: 'mfr', want: { condition: 'opioid' } }), ...extra }; return mark({ sit, events: [{ id: 'arrived', t: 10, text: '', s: { loc: 'P' } }, ...events], notes: [], end: 400, hazards: extra.trap ? [{ kind: 'blaze' }] : [] }); };
test('dragging is right from a fire and wrong without a danger', () => {
  const drag = { id: 'drag', t: 40, text: '', clear: true, s: { loc: 'P' } }, fire = call({ trap: { kind: 'blaze' } }, [drag]).items.find((i) => /away from the fire/.test(i.label)); assert.equal(fire.state, 'done');
  assert.ok(call({ trap: null }, [drag]).items.some((i) => i.harm && /^Dragged/.test(i.label))); assert.equal(call({ trap: { kind: 'blaze' } }, []).items.find((i) => /away from the fire/.test(i.label)).state, 'missed');
});
