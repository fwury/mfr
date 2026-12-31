import test from 'node:test';
import assert from 'node:assert/strict';
import { roll } from '../src/situations.js';
import { mark, CASES } from '../src/debrief.js';
import { GEAR, STRAPS, CREW, WHY, wayFor, headLast, inOrder } from '../src/evac.js';
import { PLACES } from '../src/situations.js';

const find = (condition, way, level = 'mfr') => { for (let s = 1; s < 900; s++) { const x = roll({ seed: s, level, want: { condition } }); if (x.evac?.way === way) return x; } };
const rec = (sit, ids, more = {}) => ({ sit, events: [['scan', -5], ['arrived', 0], ['911', 30], ...ids].map(([id, t, x]) => ({ id, t: 100 + t, text: id, ...x })).sort((a, b) => a.t - b.t), turns: [{ kind: 'evac', t: 140, text: '' }], notes: [], end: 1200, kit: [], hazards: [], ...more });
const line = (c, re) => mark(c).items.find((i) => re.test(i.label)), strap = (way, list, t = 300) => list.map((what, i) => ['strap', t + i * 5, { way, what }]);

test('only responders are asked to bring someone out, never everyone, and only where it makes sense', () => {
  let n = 0; for (let s = 0; s < 5000; s++) for (const level of ['sfa', 'mfr']) { const x = roll({ seed: s, level }); if (!x.evac) continue; n++; assert.equal(level, 'mfr'); assert.ok(WHY[x.place] && PLACES[x.place]); assert.ok(!x.arrest && !x.refuses && !x.birth && x.age >= 18 && !x.trap?.fire && !x.load && !x.solid); assert.equal(x.evac.way, wayFor(x)); assert.equal(CASES[x.condition].call, true, x.condition); if (x.evac.way === 'chair') assert.ok(!CASES[x.condition].spine, x.condition); else assert.ok(CASES[x.condition].spine, x.condition); }
  assert.ok(n > 50 && n < 400, `${n}`); for (const p in WHY) assert.ok(PLACES[p], p); for (const k in GEAR) assert.ok(STRAPS[k].length >= 3); assert.equal(CREW.board, 4);
});
test('the head is strapped after the body, and the KED goes on in order', () => {
  assert.ok(headLast('board', ['chest', 'hips', 'legs', 'head'])); assert.ok(headLast('board', ['legs', 'chest', 'hips', 'head'])); assert.ok(!headLast('board', ['head', 'chest', 'hips', 'legs'])); assert.ok(!headLast('ked', ['middle', 'head', 'bottom']));
  assert.ok(inOrder('ked', ['middle', 'bottom', 'legs', 'head', 'top'])); assert.ok(!inOrder('ked', ['top', 'middle', 'bottom', 'legs', 'head']));
});
test('a board done properly earns every mark, and doing it badly loses them', () => {
  const sit = find('height', 'board'), good = [['collar', 200, { held: true }], ['csm', 210], ['evacOn', 250, { way: 'board', held: true, collar: true }], ...strap('board', ['chest', 'hips', 'legs', 'head']), ['csm', 340], ['evacLift', 350, { way: 'board', straps: ['chest', 'hips', 'legs', 'head'], crew: 4 }], ['evacDone', 420, { way: 'board' }]], c = rec(sit, good);
  for (const re of [/^Used the right thing/, /^Put a collar on before/, /^Kept the head held while/, /^Strapped the body before/, /^Checked circulation, sensation and movement before/, /^Checked it again once/, /^Got them out/]) assert.equal(line(c, re).state, 'done', `${re}`); assert.ok(!mark(c).items.some((i) => i.harm && /Lifted|KED|chair/.test(i.label)));
  assert.equal(line(rec(sit, good.filter((e) => e[0] !== 'collar')), /^Put a collar/).state, 'missed'); assert.equal(line(rec(sit, []), /^Got them out/).state, 'missed');
  const loose = rec(sit, [['evacOn', 250, { way: 'board', held: false }], ...strap('board', ['head', 'chest']), ['evacLift', 350, { way: 'board', straps: ['head', 'chest'] }]]); assert.ok(line(loose, /^Lifted them without all/).harm); assert.equal(line(loose, /^Kept the head held/).state, 'missed'); assert.equal(line(loose, /^Strapped the body/).state, 'missed');
  assert.ok(line(rec(sit, [['evacOn', 250, { way: 'chair' }]]), /stair chair$/).harm);
});
test('a KED out of a crashed car isn’t marked as moving them for nothing', () => {
  const sit = find('crash', 'ked'), c = rec(sit, [['carDoor', 5], ['collar', 200, { held: true }], ['evacOn', 220, { way: 'ked', held: true }], ...strap('ked', ['middle', 'bottom', 'legs', 'head', 'top'], 230), ['move', 280, { text: 'Moved them out of the car', car: true, ked: true }], ['evacOn', 281, { way: 'board', held: true }], ...strap('board', ['chest', 'hips', 'legs'], 290), ['evacLift', 320, { way: 'board', straps: ['chest', 'hips', 'legs', 'head'] }], ['evacDone', 400]]);
  assert.ok(!line(c, /nothing was threatening/)); assert.equal(line(c, /^Did up the KED in order/).state, 'done'); assert.ok(!line(c, /without the KED/)); assert.ok(line({ ...c, turns: [] }, /nothing was threatening/).harm);
});
test('nothing is asked for until the radio says so, and someone getting worse comes first', () => {
  const sit = find('mi', 'chair'), re = /^(Used the right thing|Got them out)/; assert.ok(!mark(rec(sit, [], { turns: [] })).items.some((i) => re.test(i.label))); assert.ok(line(rec(sit, []), re)); assert.ok(!line(rec(sit, [], { turns: [{ kind: 'evac', t: 140 }, { kind: 'worse', t: 200 }] }), re));
});
