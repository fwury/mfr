import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS, TECHNIQUES, techniquesFor, nearest, whichDigit } from '../src/exam.js';
import { TALK } from '../src/data.js';
import { scenePrompt } from '../src/talk.js';

test('circulation and feeling have their own letters on every hand and foot, and movement is asked for in words', () => {
  for (const [part, word] of [['hand', 'finger'], ['foot', 'toe']]) { const t = techniquesFor(part); assert.match(t.find((x) => x[2] === 'Q')[1], new RegExp(`${word}nail`)); assert.match(t.find((x) => x[2] === 'E')[1], new RegExp(`Squeeze a ${word}`)); assert.equal(new Set(t.map((x) => x[2])).size, t.length); }
  assert.doesNotMatch([...ACTIONS, ...TECHNIQUES].map(([, l]) => l).join(' | '), /wiggle|refill|pulse|pupil|CSM/i);
  assert.equal(new Set(ACTIONS.map((a) => a[2])).size, ACTIONS.length); // each keeps its own number
});
test('techniques sit only on their own part, each on a different letter that isn’t used for walking', () => {
  for (const part of ['head', 'shoulder', 'chest']) { const k = techniquesFor(part).map((t) => t[2]); assert.ok(k.length); assert.equal(new Set(k).size, k.length); assert.ok(k.every((x) => /^[QERVZ]$/.test(x))); }
  assert.deepEqual(techniquesFor('head'), techniquesFor('face')); for (const part of ['thigh', 'forearm', 'knee']) assert.deepEqual(techniquesFor(part), []);
});
test('movement is tested from the Talk list, in a topic that doesn’t name it', () => {
  const t = TALK.find((x) => x.lines.some((l) => l.move)); assert.equal(t.topic, 'Instructions');
  assert.equal(t.lines.filter((l) => l.move).length, 4); assert.ok(t.lines.length <= 12); // keys 1 to =
});
test('the nearest spot counts only within reach', () => {
  assert.equal(nearest([['a', 0.06], ['b', 0.03]], 0.05), 'b'); assert.equal(nearest([['a', 0.06]], 0.05), null);
});
test('“which finger” is answered from what is really being touched', () => {
  assert.equal(whichDigit('finger', { part: 'hand', digit: 'ring finger' }), 'My ring finger.');
  assert.match(whichDigit('finger', null), /not touching/); assert.match(whichDigit('finger', { part: 'foot', digit: 'big toe' }), /not touching/);
  assert.match(whichDigit('finger', { part: 'hand', digit: null }), /not a finger/); assert.match(whichDigit('finger', { part: 'hand', digit: 'thumb', numb: true }), /tingling/);
  assert.match(whichDigit('toe', { part: 'foot', digit: 'big toe', covered: true }), /shoe/);
});
test('Claude is told what the patient can feel, and nothing when there is nothing', () => {
  const c = { patient: { name: 'A B', age: 40, sex: 'male', loc: 'A', facts: [] }, people: [], lookingAt: 'patient', hands: 'free', aed: 'none', chat: [], said: 'Which finger?' };
  assert.match(scenePrompt({ ...c, touch: 'their left thumb' }), /touching: their left thumb/); assert.match(scenePrompt(c), /touching: nothing/);
});
