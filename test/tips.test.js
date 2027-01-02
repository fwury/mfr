import test from 'node:test';
import assert from 'node:assert/strict';
import { TIPS, createTips, topicsOf, stay } from '../src/tips.js';
import { TOPICS } from '../src/lessons/topics.js';
import { CONDITIONS, roll } from '../src/situations.js';
import { incident } from '../src/mci.js';

const memory = (o = {}) => ({ getItem: (k) => o[k] ?? null, setItem: (k, v) => (o[k] = v) });
test('81 of the approved 82 (77 had no good source), and none of the ones the user struck off', () => {
  assert.equal(TIPS.length, 81); assert.equal(new Set(TIPS.map((t) => t.id)).size, 81); assert.equal(new Set(TIPS.map((t) => t.text)).size, 81);
  for (const n of [62, 64, 65, 66, 67, 68, 69, 70, 72, 73, 74, 75, 77, 92, 95, 97, 98, 99, 100]) assert.ok(!TIPS.some((t) => t.id === n), n);
});
test('each is short, has a source, and belongs to real lessons', () => {
  const ids = new Set(TOPICS.map((t) => t.id));
  for (const t of TIPS) { assert.ok(t.text.length <= 170, t.text); assert.ok(t.src.length && t.src.every((s) => s > 0 || /^https:/.test(s)), t.text); assert.ok(t.about.every((a) => ids.has(a)), `${t.id}: ${t.about}`); assert.ok(['both', 'sfa', 'mfr'].includes(t.at)); assert.ok(stay(t) >= 5000 && stay(t) <= 13000); assert.doesNotMatch(t.text, /croup|poison ivy|suicid/i); }
});
test('a first aider never gets one that is for responders', () => {
  const tips = createTips({ store: memory() }); for (let i = 0; i < 400; i++) assert.notEqual(tips.next({ level: 'sfa' }).at, 'mfr');
  const mfr = createTips({ store: memory() }), got = new Set(); for (let i = 0; i < 400; i++) got.add(mfr.next({ level: 'mfr' }).id); assert.equal(got.size, 81);
});
test('none comes back soon, even after a refresh or without storage', () => {
  const store = memory(); let tips = createTips({ store }); const l = [];
  for (let i = 0; i < 500; i++) { if (i % 7 === 0) tips = createTips({ store }); const t = tips.next({ level: 'mfr' }); assert.ok(!l.slice(-50).includes(t.id)); l.push(t.id); }
  assert.ok(createTips({ store: null }).next()); assert.ok(createTips({ store: memory({ 'onscene.tips': '{"a"' }) }).next()); assert.ok(createTips({ store: memory({ 'onscene.tips': '[1,999,"x"]' }) }).next());
});
test('nothing about the call that is loading, whatever the call', () => {
  assert.ok(topicsOf({ condition: 'arrest' }).has('arrest')); assert.equal(topicsOf(null).size, 0);
  const about = (sit, level) => { const avoid = topicsOf(sit), tips = createTips({ store: memory() }); for (let i = 0; i < 40; i++) { const t = tips.next({ level, avoid }); assert.ok(!t.about.some((a) => avoid.has(a)), `${sit.condition}: ${t.text}`); } return avoid; };
  const ids = Object.keys(CONDITIONS); for (let i = 0; i < ids.length; i++) for (const level of ['sfa', 'mfr']) { let s; try { s = roll({ seed: i + 1, level, difficulty: 'hard', want: { condition: ids[i] } }); } catch { continue; } about(s, level); }
  for (let i = 0; i < 6; i++) { const s = incident({ seed: i + 1, want: {} }); assert.ok(about(s, 'mfr').size > 1); }
});
test('a browser that blocks storage still gets tips', () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'); Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });
  try { assert.ok(createTips().next().text); } finally { if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage; }
});
