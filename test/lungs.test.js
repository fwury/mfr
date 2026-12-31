import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { lungsFor, heardAt, lungTruth, CLIPS, SAID, LISTENS } from '../src/lungs.js';
import { seenFor } from '../src/visible.js';
import { roll, CONDITIONS } from '../src/situations.js';
import { gradeHandover, snapshot, mark } from '../src/debrief.js';
import { createPatient } from '../src/sim.js';

const L = [0.08, 1.12], R = [-0.08, 1.12], top = [0.08, 1.28];
test('every call has lungs that can be played and described', () => { for (const id of Object.keys(CONDITIONS)) for (let s = 1; s < 30; s++) { const c = roll({ seed: s, want: { condition: id } }), v = lungsFor(c, { seen: seenFor(c) }); assert.deepEqual(v, lungsFor(c, { seen: seenFor(c) })); for (const p of [L, R, top]) assert.ok(CLIPS[heardAt(v, p).kind]); const t = lungTruth(v, {}); assert.ok(t.length && t.every((k) => SAID[k])); } });
test('the stethoscope never disagrees with what you can hear without it', () => { for (const id of ['asthma', 'copd', 'anaphylaxis']) for (let s = 1; s < 40; s++) { const c = roll({ seed: s, want: { condition: id } }), v = seenFor(c); assert.equal(lungsFor(c, { seen: v }).kind, v.noise); } });
test('one side can be quiet while the other isn’t', () => { const v = lungsFor(null, { seen: { suck: 1, marks: [{ kind: 'hole', at: [-0.11, 1.3, 0.08] }] } }); assert.ok(heardAt(v, R).air < 0.2); assert.equal(heardAt(v, L).air, 1); assert.deepEqual(lungTruth(v, {}), ['quietR']); });
test('crackles from a failing heart are only low down', () => { const v = { kind: 'crackles', low: true, air: 1 }; assert.equal(heardAt(v, L).kind, 'crackles'); assert.equal(heardAt(v, top).kind, 'normal'); });
test('treatment, fluid and a blockage change it', () => { const v = { kind: 'wheeze', air: 0.3 }; assert.equal(heardAt(v, L, { eased: 0.8 }).kind, 'normal'); assert.equal(heardAt({ kind: 'normal', air: 1 }, L, { fluid: 0.5 }).kind, 'rhonchi'); assert.equal(heardAt(v, L, { blocked: 1 }).air, 0); });
test('practice patients sound like their name', () => { const at = (n, p) => heardAt(lungsFor(LISTENS.find((x) => x[0].startsWith(n))[1]), p); assert.equal(at('Nothing on one', L).air, 0); assert.equal(at('Nothing on one', R).air, 1); assert.ok(at('Very little', R).air < 0.4); });
test('every recording is there, with credit', () => { for (const [k, n] of Object.entries(CLIPS)) for (let i = 1; i <= n; i++) assert.ok(existsSync(`assets/sounds/${k}${i}.mp3`), k + i); assert.ok(existsSync('assets/sounds/CREDITS.md')); });
test('lung sounds are only judged if the extra is on and you mention them', () => {
  const sit = roll({ seed: 3, level: 'mfr', want: { condition: 'asthma' } }), now = snapshot(createPatient({ base: sit.base })), ev = ['L', 'R'].map((side, i) => ({ id: 'listen', t: 9 + i, text: 'x', side })), row = (f, c) => gradeHandover(f, { sit, events: ev, end: 99, ...c }, now).rows.find((r) => r.name === 'Lung sounds');
  assert.equal(row({ lungs: ['wheeze'] }, {}), undefined); assert.equal(row({}, { lungs: ['wheeze'] }), undefined); assert.equal(row({ lungs: ['wheeze'] }, { lungs: ['wheeze'] }).state, 'right'); assert.equal(row({ lungs: ['clear'] }, { lungs: ['wheeze'] }).state, 'wrong'); assert.equal(row({ lungs: ['wheeze'] }, { lungs: ['wheeze'], events: ev.slice(1) }).state, 'unchecked');
});
test('a log roll needs the head held, and isn’t marked as moving them for no reason', () => {
  const run = (level, e, condition = 'spine') => { const sit = roll({ seed: 5, level, want: { condition } }), s = snapshot(createPatient({ base: sit.base }), { head: false }); s.loc = 'A'; return mark({ sit, notes: [], turns: [], hazards: [], kit: [], end: 400, events: [{ id: 'arrived', t: 0, text: 'x', s }, { id: 'move', t: 50, s: { ...s, ...e.s }, ...e.e }] }); };
  const rolled = { roll: true, text: 'Log rolled the patient' }, has = (m, re) => [...m.crit, ...m.items].some((i) => re.test(i.label));
  assert.ok(has(run('mfr', { s: { head: false }, e: rolled }), /without holding the head/)); assert.ok(!has(run('mfr', { s: { head: true }, e: rolled }), /without holding the head/));
  assert.ok(!has(run('mfr', { s: { head: true }, e: rolled }, 'hip'), /without needing/)); assert.ok(has(run('sfa', { s: { head: true }, e: { text: 'Moved the patient: on their side' } }), /Rolled a possible spinal/)); assert.ok(!has(run('mfr', { s: { head: true }, e: { text: 'Moved the patient: on their side' } }), /Rolled a possible spinal/));
});
