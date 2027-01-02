import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/learn.js';
import { TOPICS, NO_LESSON } from '../src/lessons/topics.js';
import { MASTER, count, enter, kindsOf } from '../src/caselog.js';
import { roll } from '../src/situations.js';

const b = (o) => `<button${o.dis ? ' disabled' : ''} class="${o.cls ?? ''}">${o.html ?? o.label}</button>`, levels = ['sfa', 'mfr'];
const pass = (id, level) => L.partsOf(id, level).reduce((st, p) => L.score(st, id, level, p.id, 5), L.fresh());

test('a quiz keeps your best score, for each level on its own', () => {
  let st = L.score(L.fresh(), 'mi', 'sfa', 'heart', 4); st = L.score(st, 'mi', 'sfa', 'heart', 2); assert.equal(L.best(st, 'mi', 'sfa', 'heart'), 4); assert.equal(L.best(st, 'mi', 'mfr', 'heart'), 0);
  assert.ok(!L.learned(st, 'mi', 'sfa')); st = pass('mi', 'sfa'); assert.ok(L.learned(st, 'mi', 'sfa')); assert.ok(!L.learned(st, 'mi', 'mfr'));
});
test('practice goes to the kind passed least, and skips the ones mastered', () => {
  let log = {}; assert.equal(L.nextUp(log, 'mi', 'mfr'), 'mi'); const kinds = L.callsOf('mi', 'mfr');
  for (const k of kinds) for (let i = 0; i < MASTER; i++) { const c = L.nextUp(log, 'mi', 'mfr'); assert.ok(c && count(log, c, 'mfr') < MASTER); log = enter(log, [c], `${k}${i}/${c}/mfr`).log; }
  assert.equal(L.nextUp(log, 'mi', 'mfr'), null); assert.equal(L.nextUp(log, 'mi', 'sfa'), 'mi', 'MFR calls don’t count for the first aid lesson');
});
test('calls passed before levels were kept count at both', () => { const log = { mi: ['1/mi', '2/mi', '3/mi/sfa'] }; assert.equal(count(log, 'mi'), 3); assert.equal(count(log, 'mi', 'sfa'), 3); assert.equal(count(log, 'mi', 'mfr'), 2); });
test('every practice call a lesson offers can come up at that level, and counts for it', () => {
  for (const level of levels) for (const t of TOPICS) for (const c of L.callsOf(t.id, level)) { const s = roll({ seed: 7, level, difficulty: 'standard', want: { condition: c } }); assert.equal(s.condition, c, `${c} ${level}`); assert.ok(kindsOf(s).includes(c), `${c} ${level} counts as ${kindsOf(s)}`); }
});
test('answers: all of them and nothing else, or the right order', () => {
  const many = { o: ['a', 'b', 'c'], a: [0, 2] }, order = { o: ['a', 'b', 'c'], order: true };
  assert.ok(L.right(many, [2, 0])); assert.ok(!L.right(many, [0])); assert.ok(!L.right(many, [0, 1, 2])); assert.ok(L.right(order, [0, 1, 2])); assert.ok(!L.right(order, [1, 0, 2]));
  for (let i = 0; i < 50; i++) { const m = L.mix(order); assert.deepEqual([...m].sort(), [0, 1, 2]); assert.notDeepEqual(m, [0, 1, 2]); }
});
test('sources are spelled out', () => { assert.equal(L.source([104, 103, 98, 'scope 10', 'asa']), 'First Aid Reference Guide, pages 98, 103–104. MFR administration manual, page 10. Ontario ASA protocol, 2019'); assert.equal(L.source([7]), 'First Aid Reference Guide, page 7'); });
test('every page and every quiz of every lesson draws at both levels, all the way to a pass', () => {
  for (const level of levels) for (const t of TOPICS) {
    const parts = L.partsOf(t.id, level); let st = L.fresh(), at, played = null; const o = { get st() { return st; }, log: {}, go: (x) => (at = x), save: (x) => (st = x), play: (c) => (played = c), leave() {}, redraw() {} };
    const draw = () => { const v = L.view(at, o), html = v.rail(b) + v.page(b); assert.ok(!/undefined|\[object|NaN/.test(html), `${t.id} ${level}: ${html.match(/.{60}(undefined|\[object|NaN).{30}/)?.[0]}`); return v; };
    parts.forEach((p, i) => {
      at = { topic: t.id, level, v: 'part', i, c: 0 }; for (let c = 0; c < p.cards.length; c++) { assert.equal(at.c, c); draw().enter(); } assert.equal(at.v, 'quiz');
      draw(); p.quiz.forEach((q) => { at.quiz.sel = q.order ? q.o.map((_, k) => k) : [...q.a]; draw().enter(); assert.ok(at.quiz.shown, `${t.id} ${p.id}`); draw().enter(); }); assert.equal(L.best(st, t.id, level, p.id), p.quiz.length, `${t.id} ${level} ${p.id}`); draw();
    });
    if (parts.length) assert.ok(L.learned(st, t.id, level)); else assert.ok(NO_LESSON.includes(t.id) || level === 'sfa', t.id);
    at = { topic: t.id, level, v: 'practice', i: 0, c: 0 }; const v = draw(); if (L.callsOf(t.id, level).length) { v.enter(); assert.equal(played, L.nextUp({}, t.id, level)); }
  }
});
