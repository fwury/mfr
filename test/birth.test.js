import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, STUCK, createBirth, tick, act, choices, revive, bleeding, pulsing, settled, pickKind } from '../src/birth.js';
import { maker } from '../src/situations.js';

const run = (b, secs, f = () => {}) => { const seen = []; for (let t = 0; t < secs; t += 0.25) { for (const e of tick(b, 0.25)) seen.push([e, t]); f(b, t); } return seen; };
const coach = (b) => { if (b.tight) b.voice = 'push'; if (b.stage === 'crown' && !b.hand) act(b, 'hand'); if (b.stage === 'head' && b.loop) act(b, 'slip'); };
test('every kind turns up', () => { const r = maker(5), seen = new Set(Array.from({ length: 300 }, () => pickKind(r))); assert.equal(seen.size, Object.keys(KINDS).length); });
test('a coached birth takes a few contractions, and an uncoached one longer', () => {
  const a = run(createBirth(), 400, coach), at = (l, k) => l.find((e) => e[0] === k)?.[1]; for (const k of ['tight', 'show', 'head', 'born', 'cry', 'placenta']) assert.ok(at(a, k) > 0, k);
  assert.ok(at(a, 'show') < at(a, 'head') && at(a, 'head') < at(a, 'born')); assert.ok(at(a, 'born') > 60 && at(a, 'born') < 200, `${at(a, 'born')}`); assert.ok(at(run(createBirth(), 400), 'born') > at(a, 'born'));
});
test('a hand on the head prevents tearing', () => { const b = createBirth(), c = createBirth(); run(b, 300, coach); run(c, 300); assert.equal(b.torn, false); assert.equal(c.torn, true); });
test('a cord around the neck is found by feeling, and slipped off', () => {
  const b = createBirth({ kind: 'cord' }); run(b, 300, (x) => { if (x.tight) x.voice = 'push'; if (x.stage === 'head' && !x.checked) { x.checked = true; assert.match(act(x, 'neck').text, /pulsing/); act(x, 'slip'); assert.match(act(x, 'neck').text, /smooth/); } });
  assert.equal(b.stage, 'born'); assert.ok(!b.loop);
});
test('a cord or an arm coming first never delivers here, and meddling is harmful', () => {
  for (const kind in STUCK) { const b = createBirth({ kind }); run(b, 500, coach); assert.equal(b.stage, 'crown'); assert.match(act(b, 'look').text, /No head/); for (const id of ['push', 'pull', 'back']) assert.ok(act(b, id).harm, id); act(b, 'pant'); assert.ok(settled(b)); }
});
test('a newborn that rubbing doesn’t wake needs CPR, and comes round', () => {
  const b = createBirth({ kind: 'flat' }); run(b, 200, coach); for (let i = 0; i < 8; i++) act(b, 'dry'); assert.ok(!b.baby.cries); for (let i = 0; i < 60; i++) revive(b, 'push'); assert.ok(!b.baby.cries); for (let i = 0; i < 4; i++) revive(b, 'breath'); assert.ok(b.baby.cries);
  const q = createBirth({ kind: 'breech' }); run(q, 200, coach); act(q, 'dry'); act(q, 'dry'); assert.ok(q.baby.cries);
});
test('heavy bleeding stops once the womb is firm', () => {
  const b = createBirth({ kind: 'bleed' }); run(b, 220, coach); assert.ok(bleeding(b)); assert.ok(!act(b, 'tie').harm); act(b, 'rub'); assert.ok(bleeding(b)); act(b, 'rub'); assert.ok(!bleeding(b)); const was = b.blood; run(b, 60); assert.ok(b.blood - was < 40);
  const n = createBirth(); run(n, 300, coach); assert.ok(n.blood < 500); assert.ok(act(n, 'tie').harm);
});
test('the cord pulses at first, and the choices are the same whatever the problem', () => {
  const b = createBirth(); run(b, 60, coach); const l = (k) => { const x = createBirth({ kind: k }); return choices(x).map((c) => c[0]).join(); }; for (const k in KINDS) assert.equal(l(k), l('normal'));
  let x = createBirth(); while (!x.baby) { tick(x, 0.25); coach(x); } assert.ok(pulsing(x)); run(x, 60); assert.ok(!pulsing(x));
  for (const s of [createBirth(), x]) { const keys = choices(s).map((c) => c[2]).filter(Boolean); assert.equal(new Set(keys).size, keys.length); }
});
