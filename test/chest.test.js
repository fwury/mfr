import test from 'node:test';
import assert from 'node:assert/strict';
import { chestFor, inTheWay, loosePads, onDevice, padPlan, PAD_SPOTS, PREP } from '../src/chest.js';
import { roll, maker } from '../src/situations.js';
import { techniquesFor } from '../src/exam.js';

test('pads stick only to dry, bare, hairless skin, and a patch matters only where a pad goes', () => {
  const usual = ['Upper right chest', 'Lower left side'], c = { wet: true, hair: true, patch: true };
  assert.deepEqual(inTheWay(c), ['dry', 'shave', 'peel']); assert.deepEqual(inTheWay({ chain: 'gold' }), ['aside']); assert.ok(!loosePads({ chain: 'gold' }, new Set(), usual)); assert.ok(loosePads(c, new Set(['dry']), usual)); assert.ok(loosePads(c, new Set(['dry', 'shave']), usual)); assert.ok(!loosePads(c, new Set(Object.keys(PREP)), usual));
  assert.ok(!loosePads({ patch: true }, new Set(), ['Upper left chest', 'Lower right side'])); assert.ok(!loosePads({}, new Set(), usual)); assert.ok(!loosePads(undefined, new Set(), usual));
});
test('the usual places clear a device on the left, and the plan moves for one on the right', () => {
  for (const device of ['L', 'R', undefined]) assert.ok(!onDevice({ device }, padPlan({ device })), device);
  assert.ok(onDevice({ device: 'R' }, ['Upper right chest'])); assert.ok(onDevice({ device: 'L' }, ['Upper left chest'])); for (const s of padPlan({ device: 'R' })) assert.ok(PAD_SPOTS.some(([n]) => n === s));
});
test('chests vary from call to call, the same call never changes, and children have nothing to clear', () => {
  const n = { wet: 0, hair: 0, patch: 0, device: 0, chain: 0, none: 0 }; for (let i = 0; i < 400; i++) { const w = { condition: "arrest", adult: true }, s = roll({ seed: i, want: w }); assert.deepEqual(s.chest, roll({ seed: i, want: w }).chest); const k = Object.keys(s.chest); if (!k.length) n.none++; for (const x of k) n[x]++; if (s.sex === 'female') assert.ok(!s.chest.hair); }
  for (const k of ['wet', 'hair', 'patch', 'device', 'chain']) assert.ok(n[k] > 8 && n[k] < 160, `${k} ${n[k]}`); assert.ok(n.none > 150);
  assert.deepEqual(chestFor({ age: 9, sex: 'male', look: { soaked: true } }, maker(1)), {});
  for (let i = 0; i < 20; i++) assert.ok(roll({ seed: i, want: { condition: 'drowning', adult: true } }).chest.wet);
});
test('getting the skin ready is offered on every chest, and the choices never change', () => { assert.ok(techniquesFor('chest').some(([id]) => id === 'prep')); assert.equal(Object.keys(PREP).length, 4); });
