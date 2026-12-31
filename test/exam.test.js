import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS, TECHNIQUES, techniquesAt, nearest, whichDigit } from '../src/exam.js';
import { TALK } from '../src/data.js';
import { scenePrompt } from '../src/talk.js';

test('the list on the body never offers a circulation, movement or feeling check', () => {
  const words = [...ACTIONS, ...TECHNIQUES].map(([, l]) => l).join(' | ');
  assert.doesNotMatch(words, /finger am|toe|nail|squeeze|wiggle|refill|pulse|pupil|CSM/i);
  assert.ok(ACTIONS.length <= 9); // one number key each
});
test('CSM lines are in the Talk list, in a topic that doesn’t name them', () => {
  const t = TALK.find((x) => x.lines.some((l) => l.which)); assert.equal(t.topic, 'Instructions');
  assert.equal(t.lines.filter((l) => l.which || l.move).length, 6); assert.ok(t.lines.length <= 12); // keys 1 to =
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

test('each technique has its own letter, clear of the other keys, and shows only on its part', () => {
  const keys = TECHNIQUES.map((t) => t[2]); assert.equal(new Set(keys).size, keys.length); for (const k of keys) assert.ok(!'WASDBMTPNKLOHGCEFXR'.includes(k), k);
  const at = (r) => techniquesAt(r).map((t) => t[2]).join(''); assert.equal(at('face'), 'QZJ'); assert.equal(at('neck'), 'QZJ'); assert.equal(at('shoulderL'), 'YI'); assert.equal(at('chest'), 'VU'); assert.equal(at('thighR'), '');
});
