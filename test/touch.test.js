// Playing by touch: the view, getting around without keys, and the words.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tap, lens, clearOf, standBack, otherSide, words, touchStep, GESTURES } from '../src/touch.js';

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('a wide screen keeps the usual view, and a tall one sees as much from side to side', () => {
  assert.equal(lens(16 / 9), 62); assert.equal(lens(1), 62);
  for (const a of [0.75, 0.59, 0.46]) { const v = (lens(a) * Math.PI) / 180, h = (2 * Math.atan(Math.tan(v / 2) * a) * 180) / Math.PI; assert.ok(lens(a) >= 62 && lens(a) <= 88 && h > 46, `${a}: ${h.toFixed(0)}° across`); }
});

test('the view moves out from behind the buttons, but never far', () => {
  assert.deepEqual(clearOf(390, 664, {}), [0, 0]);
  const [x, y] = clearOf(390, 664, { guide: { bottom: 140 }, opts: { top: 280 }, belt: { top: 592 } }); assert.equal(x, 0); assert.ok(y < -80 && y >= -664 * 0.17 - 1);
  const [a, b] = clearOf(750, 342, { belt: { left: 660 }, opts: { left: 400 }, holds: { top: 130 } }); assert.ok(a < -50 && a >= -128); assert.ok(b < 0 && b >= -59);
});

test('stepping back finds open, safe ground on your own side', () => {
  const open = { free: () => true, risky: () => false }, p = standBack({ x: 0.8, z: 0 }, open); assert.ok(Math.abs(p.x - 3.5) < 0.01 && Math.abs(p.z) < 0.01);
  const q = standBack({ x: 0.8, z: 0 }, { free: (x) => x < 2, risky: (x, z) => z > 0 }); assert.ok(q.x < 2 && q.z <= 0);
  const away = standBack({ x: 0.8, z: 0 }, { ...open, from: { x: 2, z: 0 } }); assert.ok(Math.hypot(away.x - 2, away.z) > 3, 'away from someone threatening you');
  const clear = standBack({ x: 0.8, z: 0 }, { ...open, hidden: (x, z) => Math.abs(z) < 0.5 && x > 0 }); assert.ok(Math.abs(clear.z) >= 0.5, 'not behind a bystander');
  assert.equal(standBack({ x: 1, z: 0 }, { free: () => false, risky: () => false }), null);
});

test('the way to the other side goes round an end, never over them', () => {
  const way = otherSide({ x: 0.8, z: 0.2 }, () => true); assert.ok(way.at(-1)[0] < 0); for (const [, z] of way.slice(0, -1)) assert.ok(Math.abs(z) > 1.3);
  const other = otherSide({ x: -0.8, z: 0.6 }, (x, z) => z < 0); assert.ok(other[0][1] < 0 && other.at(-1)[0] > 0, 'a blocked end is avoided');
});

test('nothing said by touch names a key, a click or a mouse', () => {
  const bad = /\bclick|\bpress (T|P|B|M|N|Esc|Enter|Tab)\b|\bkey\b(?! questions)|\bmouse\b|\bEsc\b|keyboard|trackpad/i; tap.on = true;
  try {
    let n = 0; for (const [, k, q, t] of src('tutorial.js').matchAll(/\['([A-Z0-9–][A-Za-z0-9– ]*)', (['`])((?:(?!\2).)+)\2/g)) { if (t.length < 7) continue; const w = touchStep(k, t); n++; if (w !== null) { const said = w.replace(/\$\{.*\}/g, ''); assert.ok(w.length > 3, `${k}: ${t}`); assert.ok(!bad.test(said.replace(/valve key|the key|T-key/gi, '')), `${k} → ${w}`); } } assert.ok(n > 100, String(n));
    for (const s of ['Your hands are full. Press Esc to let go first.', 'The microphone didn’t work just now. Try again, or press Tab to type.', 'Press T and speak.', 'Careful touch: one small part with each click']) assert.ok(!bad.test(words(s)), words(s));
    for (const [a, b] of GESTURES) assert.ok(!bad.test(a + b));
  } finally { tap.on = false; }
  assert.equal(words('Press T and speak.'), 'Press T and speak.');
});

test('the classes on the page for a phone are used by nothing else', () => {
  const css = src('style.css'), names = [...src('touch.js').matchAll(/toggle\('(\w+)'/g)].map((m) => m[1]); assert.ok(names.length >= 4);
  for (const n of [...names, 'guiding']) assert.ok(!new RegExp(`\\.${n}(?![\\w-])`).test(css), `.${n} is already a style`);
});

test('the middle of every small part is in that part, so a tap on the tutorial’s ring chooses it', async () => {
  const { MIDDLE, LIMB_MIDDLE, spotAt, SPOTS } = await import('../src/regions.js');
  for (const [id, [x, y, z]] of Object.entries({ ...MIDDLE, ...LIMB_MIDDLE })) for (const s of SPOTS[id].pair || SPOTS[id].limb ? [1, -1] : [1]) { const at = spotAt([x * s, y, z]); assert.equal(at.id, id); if (SPOTS[id].pair) assert.equal(at.side, s > 0 ? 'L' : 'R'); }
});
