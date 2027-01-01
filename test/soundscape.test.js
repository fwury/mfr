import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { PLACES, roll } from '../src/situations.js';
import { CLIPS, kindOf, soundscape, sirenAt, duck, SIREN } from '../src/soundscape.js';

test('every place has a described background, at every time and in every weather', () => {
  for (const [place, P] of Object.entries(PLACES)) {
    assert.ok(kindOf(place), `${place} has no sound`);
    for (const time of P.times) for (const weather of P.weathers) for (const crowd of [0, 1]) for (const event of [true, false]) {
      const s = soundscape({ place, time, weather, crowd, event }), n = Object.keys(s).length;
      assert.ok(n >= 1 && n <= 5, `${place} ${time} ${weather}: ${JSON.stringify(s)}`);
      for (const [k, v] of Object.entries(s)) { assert.ok(CLIPS.includes(k), k); assert.ok(v > 0 && v <= 0.8, `${place} ${k} ${v}`); }
      if (weather === 'indoor') assert.ok(!s.rain && !s.wind && !s.birds, place); if (weather === 'rain') assert.ok(s.rain, place); if (time === 'night') assert.ok(!s.birds && !s.forest && !s.gulls, place);
    }
  }
});
test('every recording is there, and used somewhere', () => {
  const used = new Set(); for (let i = 0; i < 6000; i++) Object.keys(soundscape(roll({ seed: i, level: i % 2 ? 'mfr' : 'sfa' }))).forEach((k) => used.add(k));
  for (const c of CLIPS) { assert.ok(existsSync(new URL(`../assets/sounds/around/${c}.mp3`, import.meta.url)), c); assert.ok(used.has(c), `${c} is never heard`); }
  assert.equal(readdirSync(new URL('../assets/sounds/around', import.meta.url)).length, CLIPS.length);
});
test('the siren starts faint, only grows, and stops when they arrive', () => {
  assert.equal(sirenAt(SIREN + 1), 0); assert.equal(sirenAt(0), 0); let was = 0; for (let t = SIREN; t > 0; t -= 0.5) { const v = sirenAt(t); assert.ok(v >= was && v <= 1); was = v; } assert.ok(sirenAt(SIREN) < 0.1 && was > 0.9);
});
test('the place fades most when you listen to the chest', () => { assert.ok(duck({ steth: true }) < duck({ senses: true })); assert.ok(duck({ senses: true }) < duck({ speaking: true })); assert.equal(duck({}), 1); });
