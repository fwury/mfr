import test from 'node:test';
import assert from 'node:assert/strict';
import { hear, digits } from '../src/handover.js';
import { handoverPrompt, readHandover } from '../src/debrief.js';
const has = (said, want, o) => { const f = hear(said, o); for (const [k, v] of Object.entries(want)) assert.deepEqual(f[k], v, `${k} in “${said}” was ${JSON.stringify(f[k])}`); return f; };

test('numbers said as words', () => { for (const [a, b] of [['sixty two', '62'], ['one twenty over eighty', '120 over 80'], ['a hundred and four', '104'], ['ninety-six', '96'], ['thirty six point five', '36.5'], ['two hundred', '200'], ['one eighteen', '118']]) assert.equal(digits(a), b); });
test('a whole medical handover, typed or misheard', () => {
  const f = has('Hi, this is Margaret, a 67 year old woman with chest pain that started 20 minutes ago. She was walking when it came on. She’s alert, pulse is 104, breathing at 22, BP 150 over 90, sats 94 percent, and her skin is pale and clammy. We gave her two aspirin and put her on oxygen at 4 litres. She’s allergic to penicillin, takes metoprolol and lipitor, and has a history of high blood pressure.', { age: 67, mech: 'illness', response: 'A', pulse: 104, breathing: 22, bp: '150/90', spo2: 94, skin: 'paleWet', given: ['oxygen', 'aspirin'], allergies: 'penicillin', when: '20 minutes ago' });
  assert.match(f.medications, /metoprolol and lipitor/); assert.match(f.history, /high blood pressure/); assert.equal(f.injuries, undefined);
});
test('a whole trauma handover, all in words with no punctuation', () => {
  has('we have a thirty four year old man who fell off a ladder about ten minutes ago he has a deformed right forearm and a bleeding cut on his left thigh we applied direct pressure and a bandage and splinted the arm and held his head still he is alert pulse ninety eight breathing eighteen skin is warm and dry no allergies no medications no medical history', { age: 34, mech: 'height', injuries: ['Right arm', 'Left leg'], response: 'A', pulse: 98, breathing: 18, skin: 'normal', allergies: 'none', medications: 'none', history: 'none', given: ['pressure', 'dressing', 'splint', 'head'] });
});
test('an arrest', () => { has('Male, about 60, collapsed at 14:12. Unresponsive, not breathing, no pulse. We did CPR for eight minutes, the AED gave one shock, and we gave breaths with the BVM.', { age: 60, mech: 'illness', response: 'U', breathing: 0, pulse: 0, given: ['breaths', 'cpr', 'aed'], when: 'at 14:12' }); });
test('honest gaps are written down as gaps, and silence stays silent', () => {
  has('I didn’t check her blood pressure and I haven’t counted the pulse. I don’t know about any allergies.', { bp: 'unknown', pulse: 'unknown', allergies: 'unknown', breathing: undefined, skin: undefined, given: undefined, age: undefined });
  assert.deepEqual(hear('Hello there, thanks for coming.'), {}); assert.deepEqual(hear(''), {});
});
test('what they own or didn’t get isn’t taken for treatment, and what isn’t hurt isn’t an injury', () => {
  has('He takes nitro and carries an EpiPen. He has an inhaler prescribed. We did not give aspirin. No bleeding from the head. Didn’t use a tourniquet.', { given: undefined, injuries: undefined });
  has('Allergic to bee stings. She was stung on the left hand and we gave her the EpiPen.', { mech: 'allergy', given: ['epi'] });
  has('He fell and hurt his left wrist. No oxygen given. We put on a sling and a cold pack.', { mech: 'fall', injuries: ['Left arm'], given: ['splint', 'cool'] });
  has('Overdose. He only responds to pain, breathing at 8, lips are blue. Narcan given twice, then bagged him with the BVM.', { mech: 'poison', response: 'P', breathing: 8, skin: 'blue', given: ['breaths', 'naloxone'] });
  has('She was hit by a car. Pain in both legs, blood pressure of 100 over 60, temperature 36.4, GCS 14.', { mech: 'vehicle', injuries: ['Left leg', 'Right leg'], bp: '100/60', temp: 36.4, gcs: 14, given: undefined });
  has('They refused care.', { given: ['refused'] }); has('Wheezes when I listened, and quiet on the left.', { lungs: ['wheeze', 'quietL'] }, { lungs: true });
});
test('what’s wrong, how they feel and what they last ate', () => {
  has('He’s 58, suspected heart attack. Chest pain and nausea for 20 minutes. He last ate at noon, a sandwich. Allergic to penicillin.', { age: 58, problem: 'heart attack', allergies: 'penicillin', mech: 'illness' }); assert.match(hear('Chest pain and nausea, no dizziness.').symptoms, /chest pain, nausea/); assert.doesNotMatch(hear('Chest pain and nausea, no dizziness.').symptoms, /dizz/);
  assert.match(hear('He last ate at noon, a sandwich.').meal, /noon/); assert.equal(hear('I don’t know when she last ate.').meal, 'unknown'); assert.match(hear('We think it’s a broken wrist.').problem, /broken wrist/); assert.equal(hear('We put pressure on the wound.').symptoms, undefined);
});
test('Claude only writes down what was said, and an unreadable answer is noticed', () => { const p = handoverPrompt({ said: 'x' }); assert.match(p, /Never guess/); assert.doesNotMatch(p, /follow-up/); assert.equal(readHandover('sorry'), null); });
