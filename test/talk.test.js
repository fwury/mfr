import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, scenePrompt, callPrompt, missing, wrapUp, noteCall, asksBack } from '../src/talk.js';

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
  assert.match(callPrompt({ told: {}, asked: 0, reports: [], chat: [], said: 'hi' }), /where they are/);
});

const call = (o = {}) => ({ told: {}, asked: 0, reports: [], ...o }), R = (say, tags = [], reports = []) => ({ who: '911', say, tags, reports });
test('a 911 call ends once the dispatcher has everything', () => {
  const c = call();
  assert.equal(noteCall(c, R('Okay. Where are you?', ['ambulance']), wrapUp(c)), false);
  assert.equal(noteCall(c, R('Paramedics are on the way. How old are they?', ['location', 'happened']), wrapUp(c)), false);
  c.sent = 1; assert.deepEqual(missing(c).length, 3);
  assert.equal(noteCall(c, R('Okay, help is coming. Call back if anything changes.', ['age'], ['alert', 'breathing: fast']), wrapUp(c)), true);
});
test('a dispatcher who keeps asking is cut off', () => {
  const c = call({ sent: 1, told: { svc: true, loc: true } }); let n = 0;
  while (!noteCall(c, R('And what else?'), wrapUp(c))) assert.ok(++n < 8);
  const u = call({ sent: 1, update: true }); n = 0; while (!noteCall(u, R('And what else?'), wrapUp(u))) assert.ok(++n < 3);
});
test('the call stays open until they know where to send the ambulance', () => {
  const c = call({ told: { svc: true, what: true, age: true, awake: true, breathing: true } });
  assert.equal(noteCall(c, R('Where are you?'), wrapUp(c)), false);
});
test('an update call closes once the update is taken', () => {
  const c = call({ sent: 1, update: true });
  assert.equal(noteCall(c, R('Go ahead, what’s changed?'), wrapUp(c)), false); assert.equal(noteCall(c, R('Got it. Help is on the way.'), wrapUp(c)), true);
});
test('only a line that ends in a question waits for an answer', () => {
  assert.ok(asksBack('Okay, like this?')); assert.ok(!asksBack('Like this? Okay, I’ve got it.')); assert.ok(!asksBack('Okay, calling now.'));
});
test('a parent can answer for a small child, and other people can’t', () => {
  const base = { patient: { name: 'Kai', age: '9 months old', sex: 'male', loc: 'tiny', facts: [] }, lookingAt: 'them', hands: 'free', aed: 'on the wall', chat: [], said: 'Can I help your baby?' }, who = { id: 'n1', look: 'a person in a coat', name: 'Sam', doing: 'watching', saw: 'They were napping.' };
  assert.match(scenePrompt({ ...base, people: [{ ...who, knows: { allergies: 'No allergies.' } }] }), /patient’s parent[^\n]*allergies: No allergies\./); assert.doesNotMatch(scenePrompt({ ...base, people: [who] }), /patient’s parent/); assert.match(scenePrompt({ ...base, people: [who] }), /too young or too upset/);
});
