import test from 'node:test';
import assert from 'node:assert/strict';
import { MIND, LISTENING, NOTE, mindSays, mindStance, trust, calmPlace } from '../src/mind.js';
import { roll, CONDITIONS } from '../src/situations.js';
import { CASES } from '../src/debrief.js';
import { scenePrompt } from '../src/talk.js';

const ev = (...ids) => ids.map((id) => ({ id })), all = Object.keys(MIND);
test('no call in the pack shows or names a way of getting hurt, an injury or a death', () => {
  const words = JSON.stringify(MIND) + JSON.stringify(LISTENING) + all.map((c) => LISTENING.lines.map((l) => mindSays({ condition: c }, l.id, ev('mindNotice', 'mindOpen', 'mindListen'))).join(' ')).join(' ');
  assert.doesNotMatch(words, /\b(pills?|overdos\w*|cut(ting)?|blade|knife|rope|hang\w*|jump\w*|bridge|gun|razor|drown\w*|method|committed?)\b/i);
  for (const condition of all) for (let seed = 0; seed < 60; seed++) for (const difficulty of ['easy', 'hard']) { const x = roll({ seed, difficulty, level: seed % 2 ? 'sfa' : 'mfr', want: { condition } }); assert.equal(x.condition, condition); assert.ok(calmPlace(x.place, x.spot), `${x.place}/${x.spot}`); assert.ok(!x.wound && !x.injury && !x.mark && !x.also.length && !x.arrest && !x.trap && !x.opioid && x.age >= 18 && x.base.loc === 'A'); }
});
test('every debrief carries the 9-8-8 note', () => { for (const c of all) assert.ok(CASES[c].tell.includes(NOTE)); assert.match(NOTE, /9-8-8/); });
test('they open up once they feel heard, and close down again if they’re brushed off', () => {
  const sit = { condition: 'darkThoughts' }; assert.equal(trust([]), 0); assert.notEqual(mindSays(sit, 'mindOpen', []), mindSays(sit, 'mindOpen', ev('mindNotice', 'mindListen'))); assert.match(mindSays(sit, 'mindAsk', ev('mindNotice')), /Yes/); assert.doesNotMatch(mindSays(sit, 'mindAsk', ev('mindNotice', 'mindBad')), /Yes/);
  assert.equal(mindSays({ condition: 'mi' }, 'mindOpen', []), undefined); for (const c of all) for (const l of LISTENING.lines) assert.ok(mindSays({ condition: c }, l.id, []), `${c} ${l.id}`);
});
test('spoken conversations are told how open they are', () => {
  assert.match(mindStance({ condition: 'distress' }, []), /guarded/); assert.match(mindStance({ condition: 'distress' }, ev('mindNotice', 'mindOpen')), /honestly/); assert.equal(mindStance({ condition: 'mi' }, []), '');
  const p = scenePrompt({ patient: { name: 'A', age: 40, sex: 'male', loc: 'A', facts: [], stance: mindStance({ condition: 'darkThoughts' }, []) }, people: [], lookingAt: '', hands: 'free', aed: '', chat: [], said: 'Hi' }); assert.match(p, /Never mention, hint at or describe any way/);
});
test('the list mixes lines that help with lines that don’t', () => { assert.ok(LISTENING.lines.filter((l) => l.id === 'mindBad').length >= 3); for (const c of all) assert.equal(CONDITIONS[c].pack, 'mind'); });
test('with the pregnancy pack on, someone late in pregnancy can choke, and only then', () => {
  let n = 0; for (let seed = 0; seed < 400; seed++) { assert.ok(!roll({ seed, want: { condition: 'choking' } }).weeks); const x = roll({ seed, packs: ['birth'], want: { condition: 'choking' } }); if (x.weeks) { n++; assert.ok(x.weeks >= 28 && x.sex === 'female' && x.age < 42 && !x.large && !x.kid); } } assert.ok(n > 3, String(n));
});
