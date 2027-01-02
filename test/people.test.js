import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roll, maker } from '../src/situations.js';
import { vary, dayOf, mannerOf } from '../src/manner.js';
import { crowdFor, stopFilming, ringAt, asksRoom, asksNoFilm } from '../src/crowd.js';
import { angryNow, seethe, soothe, tone, plan } from '../src/trouble.js';
import { cast, be, newScene, castOf, browserVoice, soundsLike } from '../src/voice.js';

const DAY = 'Do you know what day it is?';
test('people answer differently, and the day they give is always the day it is', () => {
  const heard = new Set(), days = new Set(); for (let s = 0; s < 400; s++) { const sit = { seed: s * 7 + 1, age: 40, condition: 'ankle' }, d = dayOf(sit, 'summer'), t = vary(sit, DAY, 'x', { base: false, season: 'summer' }); assert.ok(t.includes(d.day), `${t} should say ${d.day}`); assert.ok(/June|July|August/.test(d.month)); heard.add(t); days.add(d.day); } assert.ok(heard.size > 80, `${heard.size} different answers`); assert.equal(days.size, 7);
  assert.equal(dayOf({ seed: 3, occasion: 'a rainy Saturday at the museum' }).day, 'Saturday');
});
test('asked twice, they notice, and the facts stay the same', () => { const sit = { seed: 12, age: 50, condition: 'mi' }, q = 'Do you have any allergies?', a = 'Penicillin. It gives me a rash.'; for (let i = 0; i < 40; i++) { sit.seed = i; assert.ok(vary(sit, q, a).includes('enicillin. It gives me a rash.')); const again = vary(sit, q, a, { said: 1 }); assert.ok(again.includes('enicillin') && again.length > a.length, again); } });
test('a person keeps one manner for the whole call', () => { for (let s = 0; s < 50; s++) assert.equal(mannerOf({ seed: s }).kind, mannerOf({ seed: s }).kind); });
test('the right words bring most aggressive people down, and the wrong ones make it worse', () => {
  const a = angryNow('hostile', 0); seethe(a, 3, { gap: 2 }); const h = a.heat; soothe(a, 'sting'); assert.ok(a.heat > h);
  const b = angryNow('hostile', 0); for (const t of ['I’m a first aider with St. John Ambulance, and I’m here to help them.', 'I can see you’re really upset. I would be too.', 'I’m just checking them over, and the ambulance is on its way.', 'Could you please stand over there where you can see them?']) { const k = tone(t); assert.ok(k.length && k[0] !== 'sting', t); soothe(b, k); } assert.equal(b.over, 'calm');
  const c = angryNow('hostile', 0, true); for (const k of ['who', 'ack', 'why', 'room', 'ask']) soothe(c, k); assert.equal(c.over, null);
  let n = 0, deaf = 0; for (let s = 0; s < 1000; s++) { const sit = roll({ seed: s * 3 + 1, difficulty: 'hard', want: { skill: 'violence', skills: { patient: false } } }), g = sit.trouble?.angry; if (g?.temper === 'hostile') { n++; deaf += !!g.deaf; } } assert.ok(n > 40 && deaf / n > 0.06 && deaf / n < 0.32, `${deaf} of ${n}`);
  for (const t of ['Calm down!', 'Back off or I’m calling the cops', 'Shut up', 'What’s your problem?']) assert.deepEqual(tone(t), ['sting'], t); assert.deepEqual(tone('Okay.'), []);
});
test('crowds and filming: how often, and what clears them', () => {
  const of = (skill, s) => crowdFor(roll({ seed: s * 11 + 5, level: 'mfr', want: { skill } }), maker(s), 2);
  for (let s = 0; s < 300; s++) { const c = of(null, s); assert.ok(!c.gather && !c.moods.includes('film')); const g = of('crowd', s); assert.ok(g.gather >= 2 && g.gather <= 3 && !g.moods.includes('film')); const f = of('film', s); assert.ok(!f.gather); assert.equal(f.moods.filter((m) => m === 'film').length, 1); }
  for (const t of ['Everybody, step back please', 'Give us some room', 'Guys can you move back', 'Keep them back']) assert.ok(asksRoom(t), t); assert.ok(!asksRoom('I’m going to look at your back')); for (const t of ['Please stop filming', 'Put your phone away', 'No filming please', 'Don’t record this']) assert.ok(asksNoFilm(t), t); assert.ok(!asksNoFilm('Use your phone to call 911'));
  const n = { mood: 'film' }; assert.ok(stopFilming(n, true).no); assert.ok(stopFilming(n, true).ok); assert.equal(stopFilming(n), null); const [x, z] = ringAt(1, 3, 1, { x: 1, z: 1 }); assert.ok(Math.hypot(x, z) > 4);
});
test('voices match the person', () => { cast('p', { sex: 'male', age: 30 }); cast('q', { sex: 'female', age: 30 }); const L = ['Microsoft Zira - English', 'Microsoft David - English', 'Google UK English Female', 'Google UK English Male', 'Samantha', 'Daniel'].map((name) => ({ name, lang: 'en-US' })); assert.match(browserVoice('p', L).voice.name, /David|English Male|Daniel/); assert.match(browserVoice('q', L).voice.name, /Zira|Female|Samantha/); assert.ok(browserVoice('p', []).pitch < 0.7 && browserVoice('q', []).pitch > 1.2); assert.equal(castOf('p').sex, 'male'); });
test('browser voices fit the person on every kind of computer, and in other languages', () => {
  cast('m', { sex: 'male', age: 40 }); cast('f', { sex: 'female', age: 40, n: 1 });
  const sets = { mac: [['Albert', 'en-US'], ['Flo (English (US))', 'en-US'], ['Reed (English (US))', 'en-US'], ['Karen', 'en-AU'], ['Mónica', 'es-ES'], ['Jorge', 'es-ES'], ['Tingting', 'zh-CN'], ['Majed', 'ar-001'], ['Luciana', 'pt-BR']], edge: [['Microsoft AvaMultilingual Online (Natural) - English (United States)', 'en-US'], ['Microsoft AndrewMultilingual Online (Natural) - English (United States)', 'en-US'], ['Microsoft Dalia Online (Natural) - Spanish (Mexico)', 'es-MX'], ['Microsoft Jorge Online (Natural) - Spanish (Mexico)', 'es-MX'], ['Microsoft Xiaoxiao Online (Natural) - Chinese (Mainland)', 'zh-CN'], ['Microsoft Yunxi Online (Natural) - Chinese (Mainland)', 'zh-CN']] };
  for (const l of Object.values(sets)) { const L = l.map(([name, lang]) => ({ name, lang })); for (const tag of ['en', 'es', 'zh-CN', 'pt', 'ar']) for (const [who, sex] of [['m', 'male'], ['f', 'female']]) { const { voice, pitch } = browserVoice(who, L, tag), s = voice && soundsLike(voice); if (voice) assert.equal(voice.lang.slice(0, 2), tag.slice(0, 2)); if (L.some((v) => v.lang.startsWith(tag.slice(0, 2)) && soundsLike(v) === sex)) assert.equal(s, sex, `${voice.name} for a ${sex}`); else assert.ok(sex === 'male' ? pitch < 0.7 : pitch > 1.2); } }
  assert.equal(browserVoice('m', [{ name: 'Samantha', lang: 'en-US' }], 'pa').voice, null, 'never an English voice for Punjabi');
  for (const [n, s] of [['Google UK English Female', 'female'], ['Google UK English Male', 'male'], ['Google US English', 'female'], ['Samantha', 'female'], ['Fred', 'male'], ['English United States', null], ['Google español', null]]) assert.equal(soundsLike({ name: n }), s, n);
});
test('going from one casualty to the next, each keeps their own voice', () => {
  const a = { sex: 'male', age: 40, name: 'Omar Haddad' }, b = { sex: 'female', age: 40, name: 'Grace Lee' }; newScene(); be('patient', a); const his = castOf('patient').own.voice; be('c1', b); be('patient', b); assert.equal(castOf('patient').sex, 'female'); assert.equal(castOf('patient').own.voice, castOf('c1').own.voice); assert.notEqual(castOf('patient').own.voice, his);
  be('patient', a); assert.equal(castOf('patient').sex, 'male'); assert.equal(castOf('patient').own.voice, his); newScene(); be('patient', a); be('n1', { sex: 'male', age: 41, name: 'Sam Roy' }); assert.notEqual(castOf('n1').own.voice, his);
});
test('how you handled a crowd, filming and an aggressive person is marked', async () => {
  const { mark, snapshot } = await import('../src/debrief.js'), { createPatient, step } = await import('../src/sim.js'), sit = roll({ seed: 4, level: 'sfa', want: { condition: 'ankle', trouble: null } }), p = createPatient({ base: sit.base }); step(p, 1);
  const s = snapshot(p, {}), ev = (id, t) => ({ id, t, text: id, s }), base = [ev('arrived', 0), ev('gathered', 20), ev('filming', 25)], run = (more, turns = []) => mark({ sit, events: [...base, ...more].sort((a, b) => a.t - b.t), turns, end: 900, start: 0, notes: '' }).items, at = (l, re) => l.find((x) => re.test(x.label));
  let l = run([]); assert.equal(at(l, /crowd step back/).state, 'missed'); assert.equal(at(l, /stop filming/).state, 'missed');
  l = run([ev('crowd', 400), ev('noFilm', 500)]); assert.equal(at(l, /crowd step back/).state, 'done'); assert.equal(at(l, /stop filming/).state, 'done');
  const T = [{ kind: 'hostile', t: 60, text: '', s }]; assert.equal(at(run([], T), /talked them down/).state, 'missed'); l = run([ev('talkedDown', 120)], T); assert.equal(at(l, /talked them down/).state, 'done'); assert.ok(l.filter((x) => /aggressive|distance/i.test(x.label)).every((x) => x.state === 'done'));
});
