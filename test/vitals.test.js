import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPatient, step, signs, bloodPressure } from '../src/sim.js';
import { begin, advance } from '../src/course.js';
import { stir, soothe, breathOf } from '../src/vitals.js';
import { roll, answer, CONDITIONS } from '../src/situations.js';
import { TALK } from '../src/data.js';

const real = (seed = 3, base = {}) => { const p = createPatient({ base: { hr: 80, rr: 16, o2: 97, ...base } }); begin(p, { condition: 'wrist', seed, base: p.base, course: [] }); return p; };
const run = (p, secs, f) => { for (let i = 0; i < secs; i++) { step(p, 1); advance(p, 1); f?.(p, i); } return p; };
test('readings wander over tens of minutes, but never far enough to mislead', () => {
  for (const seed of [1, 5, 9]) {
    const got = { hr: [], rr: [], o2: [], bp: [] }; run(real(seed), 1800, (p, i) => { if (i > 400 && i % 60 === 0) { got.hr.push(Math.round(p.hr)); got.rr.push(Math.round(p.rr)); got.o2.push(Math.round(p.o2)); got.bp.push(bloodPressure(p)[0]); } });
    const span = (k) => Math.max(...got[k]) - Math.min(...got[k]); assert.ok(span('hr') >= 3 && span('hr') <= 12, 'hr ' + got.hr); assert.ok(span('rr') >= 1 && span('rr') <= 5, 'rr ' + got.rr); assert.ok(span('o2') >= 1 && span('o2') <= 3, 'o2 ' + got.o2); assert.ok(span('bp') >= 4 && span('bp') <= 16, 'bp ' + got.bp);
  }
});
test('the same call unfolds the same way', () => { assert.equal(run(real(4), 500).hr, run(real(4), 500).hr); assert.notEqual(run(real(4), 500).hr, run(real(5), 500).hr); });
test('pain raises the pulse, and calm and time bring it down', () => {
  const a = run(real(), 900), b = run(real(), 900); stir(b, 1); run(a, 40); run(b, 40); assert.ok(b.hr > a.hr + 4); const c = structuredClone({ stir: b.stir }); soothe(b); assert.ok(b.stir < c.stir * 0.5); run(a, 500); run(b, 500); assert.ok(Math.abs(a.hr - b.hr) < 1);
  const u = real(3, { loc: 'U' }); u.loc = 'U'; stir(u, 1); assert.equal(u.stir, 0);
});
test('breaths differ from one to the next, and average out', () => { const n = 400, all = Array.from({ length: n }, (_, i) => breathOf(i, 2)); assert.ok(new Set(all.map((b) => b.pace.toFixed(2))).size > 15); assert.ok(Math.abs(all.reduce((s, b) => s + b.pace, 0) / n - 1) < 0.03); });
test('the skin feels cooler as blood is lost, and hot with a high temperature', () => {
  const w = (o) => signs(Object.assign(createPatient(o), { shockLevel: Math.max(0, (5000 - (o.volume ?? 5000)) / 2000) })).warmth; assert.ok(Math.abs(w({})) < 0.01); assert.ok(w({ volume: 4000 }) < -0.5); assert.ok(w({ base: { temp: 40.5 }, look: { hot: true } }) > 0.8); assert.ok(w({ base: { temp: 33 }, look: { cool: true } }) < -0.6);
});
test('questions about pain are for responders, and every one has an answer', () => {
  const lines = TALK.flatMap((t) => t.lines).filter((l) => /^pain[OPQRST]$/.test(l.id)); assert.equal(lines.length, 6); assert.ok(lines.every((l) => l.mfr));
  for (const c in CONDITIONS) { const sit = roll({ seed: 5, level: 'mfr', want: { condition: c } }); for (const l of lines) assert.ok(answer(sit, l)?.length > 2, `${c}: ${l.t}`); }
});
