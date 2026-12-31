import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, scenePrompt, callPrompt } from '../src/talk.js';

test('reads who answered, what they said and what was covered', () => {
  const r = parse('patient|Penicillin. It gives me a rash.\nsampleA, sampleM');
  assert.deepEqual(r, { who: 'patient', say: 'Penicillin. It gives me a rash.', tags: ['sampleA', 'sampleM'], reports: [] });
});
test('an answer still arriving is held back until its spoken line is complete', () => {
  assert.equal(parse('n1|Okay, I’ll ca', false), null);
  assert.equal(parse('n1|Okay, I’ll call.\ncal', false).say, 'Okay, I’ll call.');
  assert.equal(parse('n1|Okay, I’ll call.\ncal', false).tags, null);
});
test('nobody answers, but the words still count', () => {
  const r = parse('nobody|\nvoice, identify');
  assert.equal(r.who, null); assert.deepEqual(r.tags, ['voice', 'identify']);
});
test('911 answers carry reports, and unknown labels are dropped', () => {
  const r = parse('911|Okay. Are they breathing?\nambulance; location; made_up; report(breathing: fast); report(bleeding, left forearm)');
  assert.deepEqual(r.tags, ['ambulance', 'location']); assert.deepEqual(r.reports, ['breathing: fast', 'bleeding, left forearm']);
});
test('a partner’s orders carry the oxygen device and flow', () => {
  const r = parse('n9|Non-rebreather, 15 litres.\ngiveOxygen, order(non-rebreather, 15), doBP');
  assert.equal(r.who, 'n9'); assert.deepEqual(r.tags, ['giveOxygen', 'doBP']); assert.deepEqual(r.order, ['non-rebreather', '15']);
  const c = { patient: { name: 'A B', age: 40, sex: 'male', loc: 'U', facts: [] }, people: [], lookingAt: 'n9', hands: 'free', aed: 'none', chat: [], said: 'Hi' };
  assert.match(scenePrompt({ ...c, partner: { id: 'n9', name: 'Vikram', doing: 'ready', bags: 'first aid bag' } }), /never say what a finding means/); assert.doesNotMatch(scenePrompt(c), /PARTNER|doBP/);
});
test('a malformed answer says nothing rather than something wrong', () => {
  assert.equal(parse('Sure! Here is the reply').who, null); assert.equal(parse('').say, '');
});
test('an unresponsive patient is described without any history to give away', () => {
  const p = scenePrompt({ patient: { name: 'A B', age: 40, sex: 'male', loc: 'U', facts: [] }, people: [], lookingAt: 'patient', hands: 'free', aed: 'none', chat: [], said: 'Hello?' });
  assert.match(p, /Unresponsive\. Never replies/); assert.match(p, /\(nothing\)/);
  assert.match(callPrompt({ known: {}, reports: [], chat: [], said: 'hi' }), /Location: not said yet/);
});
