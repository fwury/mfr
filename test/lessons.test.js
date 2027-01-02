import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { KINDS } from '../src/caselog.js';
import { ITEM_NAME } from '../src/data.js';
import { TOPICS, NO_LESSON } from '../src/lessons/topics.js';

// ONLY=a file checks that one alone, while it's being written.
const files = process.env.ONLY ? [process.env.ONLY] : fs.readdirSync(new URL('../src/lessons/', import.meta.url)).filter((f) => !/^(write|topics|index)\.js$/.test(f));
const LESSONS = Object.assign({}, ...(await Promise.all(files.map(async (f) => (await import(`../src/lessons/${f}`)).default))));
const LEVELS = ['sfa', 'mfr'], at = (l, x) => l.filter((i) => !i.at || i.at === x), v = (f, x) => (f && typeof f === 'object' && !Array.isArray(f) && ('sfa' in f || 'mfr' in f) ? f[x] : f);
const SRC = (s) => (typeof s === 'number' ? s >= 9 && s <= 374 : /^(asa|naloxone|oxygen|aed|game|scope \d+)$/.test(s)), words = (h) => h.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

test('every kind of call is in exactly one topic', () => {
  const all = KINDS.flatMap((g) => g.list), got = TOPICS.flatMap((t) => t.calls); assert.deepEqual([...got].sort(), [...all].sort());
  for (const id of Object.keys(LESSONS)) assert.ok(TOPICS.some((t) => t.id === id), id);
  if (!process.env.ONLY) for (const t of TOPICS) assert.ok(LESSONS[t.id] || NO_LESSON.includes(t.id), `no lesson: ${t.id}`);
});
for (const [id, parts] of Object.entries(LESSONS)) for (const level of LEVELS) test(`${id}, ${level}`, () => {
  const mine = at(parts, level); if (!mine.length) { assert.equal(id, 'bends'); return; } assert.equal(new Set(mine.map((x) => x.id)).size, mine.length, 'part ids');
  for (const P of mine) {
    const w = `${id}/${P.id}/${level}`, cards = at(P.cards, level), quiz = at(P.quiz, level); assert.ok(v(P.name, level) && v(P.short, level), w); assert.ok(cards.length >= 2 && cards.length <= 4, `${w}: ${cards.length} pages`); assert.equal(quiz.length, 5, `${w}: ${quiz.length} questions`);
    for (const c of cards) {
      const n = `${w} “${v(c.t, level)}”`, b = v(c.b, level); assert.ok(v(c.t, level) && b, n); assert.ok(words(b) <= 125, `${n}: ${words(b)} words`); const s = v(c.src, level); assert.ok(s?.length && s.every(SRC), `${n}: src`);
      for (const k of v(c.kit, level) ?? []) assert.ok(ITEM_NAME[k], `${n}: kit ${k}`); if (v(c.pic, level)) assert.ok(v(c.alt, level), `${n}: alt`); for (const x of [v(c.pic, level) ?? []].flat()) assert.match(x, /^[pr]\d+(-\d+)?(@[\d.]+(,[\d.]+){3})?$/, n);
      assert.doesNotMatch(b + v(c.t, level), /!|undefined|\[object|9-1-1/, n);
    }
    for (const q of quiz) {
      const n = `${w} “${v(q.q, level)}”`, o = v(q.o, level), a = v(q.a, level); assert.ok(o.length >= 3 && o.length <= 6, n); assert.equal(new Set(o).size, o.length, `${n}: the same choice twice`); if (q.order) assert.ok(!a, n); else { assert.ok(a?.length && a.length < o.length && a.every((i) => Number.isInteger(i) && o[i]), `${n}: a`); }
      assert.ok(v(q.w, level), `${n}: why`); const s = v(q.src, level); assert.ok(s?.length && s.every(SRC), `${n}: src`); if (v(q.pic, level)) assert.ok(v(q.plain, level) && v(q.alt, level), `${n}: plain and alt`);
    }
    const ones = quiz.filter((q) => !q.order && v(q.a, level).length === 1).map((q) => v(q.a, level)[0]); assert.ok(ones.length < 3 || new Set(ones).size > 1, `${w}: the right answer is always in the same place`);
  }
});
