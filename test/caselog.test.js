import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONDITIONS, roll } from '../src/situations.js';
import { KINDS, MASTER, kindsOf, enter, mastered, fromPast } from '../src/caselog.js';

const all = KINDS.flatMap((g) => g.list), sit = (condition, seed, difficulty = 'hard') => roll({ seed, level: 'mfr', difficulty, want: { condition } });
test('every call counts as something in the log, and nothing is there twice', () => {
  assert.equal(new Set(all).size, all.length);
  for (const c of Object.keys(CONDITIONS)) for (let seed = 1; seed < 25; seed++) { const s = sit(c, seed), k = kindsOf(s, (s.also ?? []).map((x) => ({ site: (x.wound ?? x.injury).region, state: 'done' }))); assert.ok(k.length, c); for (const x of k) assert.ok(all.includes(x), `${c} → ${x}`); }
});
test('everything in the log can be earned', () => { const got = new Set(Object.keys(CONDITIONS).flatMap((c) => kindsOf(sit(c, 3)))); for (const k of all) assert.ok(got.has(k), k); });
test('a fall or a crash goes under the injuries, not under how it happened', () => {
  const s = { condition: 'height', injury: { region: 'thighL', kind: 'fracture' }, wound: { region: 'head', rate: 60 } }; assert.deepEqual(kindsOf(s), ['femur', 'concussion']);
  assert.deepEqual(kindsOf({ condition: 'dive', injury: { region: 'neck', kind: 'bruise' } }), ['spine']); assert.deepEqual(kindsOf({ condition: 'doubtful' }), ['wrist']);
});
test('another injury only counts if it was found and dealt with', () => {
  const s = { condition: 'stab', also: [{ injury: { region: 'forearmR', kind: 'fracture' } }] };
  assert.deepEqual(kindsOf(s, [{ site: 'forearmR', state: 'missed' }]), ['stab']); assert.deepEqual(kindsOf(s, [{ site: 'forearmR', state: 'late' }]), ['stab', 'wrist']);
});
test('three different calls master it, and the same call again doesn’t', () => {
  let log = {}; for (const call of ['a', 'a', 'b', 'b']) log = enter(log, ['mi'], call).log; assert.equal(log.mi.length, 2); assert.ok(!mastered(log, 'mi'));
  const r = enter(log, ['mi'], 'c'); assert.ok(mastered(r.log, 'mi')); assert.deepEqual(r.now.map((x) => [x.n, x.fresh]), [[MASTER, true]]); assert.equal(enter(log, ['mi'], 'a').now[0].fresh, false);
});
test('calls passed before there was a log are in it', () => { const log = fromPast([{ c: 'mi', p: true }, { c: 'mi', p: false }, { c: 'mi', p: true }, { c: 'crash', p: true }, { c: null, p: true }]); assert.deepEqual(Object.keys(log), ['mi']); assert.equal(log.mi.length, 2); });
