import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fit, spoken, inWords, shifter, resampler, headStart, KEPT } from '../src/localvoice.js';
const MEN = new Set('easton micah miles alfie teddy russell trevor sterling toby spencer edwin hugh reuben master_aldric'.split(' '));

test('everyone gets a voice of their own sex, the same each time, and nobody else’s', () => {
  for (const sex of ['male', 'female']) for (let age = 18; age < 95; age++) { const a = fit({ sex, age, name: 'Sam ' + age }); assert.equal(MEN.has(a.voice), sex === 'male', `${a.voice} at ${age}`); assert.deepEqual(a, fit({ sex, age, name: 'Sam ' + age })); }
  const used = new Set(), got = Array.from({ length: 9 }, (_, i) => fit({ sex: 'male', age: 30 + i * 4, name: 'n' + i }, used).voice); assert.equal(new Set(got).size, 9);
  const kept = [KEPT[911].voice, KEPT.aed.voice, KEPT.medic.male.voice, KEPT.medic.female.voice]; for (let i = 0; i < 300; i++) assert.ok(!kept.includes(fit({ sex: i % 2 ? 'male' : 'female', age: 1 + (i % 90), name: 'p' + i }).voice));
});
test('children sound smaller, older people slower', () => {
  const five = fit({ sex: 'male', age: 5, name: 'a' }), twelve = fit({ sex: 'male', age: 12, name: 'a' }); assert.ok(five.pitch > twelve.pitch && twelve.pitch > 1.15);
  const boy = fit({ sex: 'male', age: 13, name: 'b' }), man = fit({ sex: 'male', age: 17, name: 'b' }); assert.ok(boy.pitch > man.pitch);
  for (const sex of ['male', 'female']) for (let i = 0; i < 40; i++) { const v = fit({ sex, age: 80, name: 'o' + i }); assert.ok(v.speed < 0.97 || /master|fairy/.test(v.voice)); }
});
test('words are written the way they’re said', () => {
  assert.equal(spoken('His pulse is 96.'), 'His pulse is ninety-six.'); assert.equal(spoken('It’s 118 over 76. Anything else?'), 'It\'s 118 over seventy-six. Anything else?');
  assert.equal(spoken('Call 911.'), 'Call 911.'); assert.equal(spoken('(quietly) I’m on O₂ … at 94%.'), 'I\'m on oxygen... at 94 percent.'); assert.equal(inWords(205), 'two hundred and five');
});
test('shifting changes pitch and gives the time back, in pieces as well as whole', () => {
  const rate = 24000, tone = Float32Array.from({ length: rate * 2 }, (_, i) => 0.5 * Math.sin((2 * Math.PI * 200 * i) / rate)), hz = (x) => { let n = 0; const a = Math.floor(x.length * 0.2), b = Math.floor(x.length * 0.8); for (let i = a; i < b; i++) if (x[i - 1] < 0 && x[i] >= 0) n++; return n / ((b - a) / rate); };
  for (const [pitch, speed] of [[1.3, 0.95], [0.94, 0.88], [1.02, 1], [1, 1]]) {
    const s = shifter(pitch, speed, rate), out = []; for (let i = 0; i < tone.length; i += 1920) out.push(...s.push(tone.subarray(i, i + 1920))); out.push(...s.end());
    const want = Math.abs(pitch / speed - 1) < 0.03 ? 2 / pitch : 2 / speed; assert.ok(Math.abs(out.length / rate - want) < 0.08, `${pitch}: ${out.length / rate} s, not ${want}`); assert.ok(Math.abs(hz(out) / (200 * pitch) - 1) < 0.03, `${pitch}: ${hz(out)} Hz`); assert.ok(Math.max(...out) < 0.6);
  }
});
test('pieces join into one unbroken sound at the sound card’s rate', () => {
  const from = 24000, tone = Float32Array.from({ length: from }, (_, i) => 0.5 * Math.sin((2 * Math.PI * 440 * i) / from));
  for (const to of [48000, 44100, 96000, 24000, 22050]) {
    const all = (size) => { const r = resampler(from, to), out = []; for (let i = 0; i < tone.length; i += size) out.push(...r.push(tone.subarray(i, i + size))); out.push(...r.end()); return out; }, a = all(1920), b = all(tone.length), c = all(7);
    assert.ok(Math.abs(a.length - to) <= 2, `${to}: ${a.length}`); assert.equal(a.length, b.length); for (let i = 0; i < a.length; i++) assert.ok(Math.abs(a[i] - b[i]) < 1e-5 && Math.abs(a[i] - c[i]) < 1e-5, `${to}: a join at ${i}`);
    for (let i = 200; i < to - 200; i++) assert.ok(Math.abs(a[i] - 0.5 * Math.sin((2 * Math.PI * 440 * i) / to)) < 0.004, `${to}: ${i}`);
  }
});
test('a slow device starts a line later, so it never stops in the middle', () => {
  assert.ok(headStart(0.2, 4, 0.5) <= 0.3); for (const lag of [1, 1.3, 2, 2.8]) { let made = 0; while (made < headStart(made, 4, lag) && made < 4) made += 0.08; assert.ok((4 - made) * lag <= 4, `lag ${lag}: starts at ${made}`); }
});
