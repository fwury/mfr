import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTY, moreInjuries, pace } from '../src/hard.js';
import { CONDITIONS, roll, maker } from '../src/situations.js';
import { mark, isTrauma, gradeHandover, snapshot } from '../src/debrief.js';
import { createPatient, step } from '../src/sim.js';
import { REGION_NAME } from '../src/data.js';

const many = (difficulty, n = 3000, o = {}) => { const recent = []; return Array.from({ length: n }, (_, i) => { const x = roll({ seed: i * 977 + 5, level: 'mfr', difficulty, recent, ...o }); recent.push(x); return x; }); };
const SERIOUS = /^(mi|arrest|stroke|anaphylaxis|opioid|heatstroke|drowning|height|struck|bleed|gunshot|stab|tension|femur|choking)$/;
test('harder means sicker people and more injuries; easy keeps to one problem', () => {
  const stat = (d) => { const a = many(d), t = a.filter((x) => isTrauma({ ...x, also: [] })); return { serious: a.filter((x) => SERIOUS.test(x.condition)).length / a.length, more: t.filter((x) => x.also.length).length / t.length, two: a.filter((x) => x.also.length > 1).length }; }, e = stat('easy'), s = stat('standard'), h = stat('hard');
  assert.ok(e.serious < s.serious && s.serious < h.serious, JSON.stringify([e, s, h])); assert.equal(e.more, 0); assert.ok(s.more > 0.05 && s.more < 0.3); assert.ok(h.more > 0.35); assert.ok(h.two > 50 && e.two === 0);
});
test('further injuries are somewhere else, real, and never on someone sat neatly on a bench', () => {
  for (const x of many('hard')) { const used = [x.wound?.region, x.injury?.region, x.mark?.region].filter(Boolean); for (const a of x.also) { const g = (a.wound ?? a.injury).region; assert.ok(REGION_NAME[g], g); assert.ok(!used.includes(g), `${x.condition} ${g}`); used.push(g); } if (x.also.length && !x.injury && !x.wound) assert.ok(!/^(sit|sitLean|tripod|slump|stand)$/.test(x.pose), x.pose); }
});
test('on Hard an alert patient doesn’t mention the second injury; on Standard they do', () => { const f = (d) => many(d, 4000).filter((x) => x.also.length && x.base.loc === 'A' && x.condition === 'struck'); assert.ok(f('hard').every((x) => !/ And my/.test(x.facts.pain))); assert.ok(f('standard').length && f('standard').every((x) => / And my/.test(x.facts.pain))); });
test('things change sooner on Hard, and bad surprises are rarer on Easy', () => {
  const c = [{ kind: 'worse', at: 200 }, { kind: 'drift', key: 'o2', per: -2, to: 70, from: 60 }]; assert.equal(pace(c, 'hard', () => 0)[0].at, 130); assert.ok(pace(c, 'hard', () => 0)[1].per < -3); assert.equal(pace(c, 'easy', () => 0.9).length, 1); assert.deepEqual(pace(c, 'standard', () => 0.99), [{ kind: 'worse', at: 200 }, { kind: 'drift', key: 'o2', per: -2, to: 70, from: 60 }]); assert.ok(DIFFICULTY.hard.name);
});
test('a second wound bleeds too, and needs its own pressure or bandage', () => {
  const go = (env, d = {}) => { const p = createPatient(); p.wound = { region: 'thighL', rate: 100 }; p.cuts = [{ region: 'forearmR', rate: 150 }]; p.dressings = d; for (let i = 0; i < 120; i++) step(p, 1, env); return 5000 - p.volume; };
  const none = go({}), one = go({ pressure: 0.9 }), both = go({ pressure: 0.9, at: { forearmR: 0.9 } }), wrapped = go({ pressure: 0.9 }, { forearmR: { pad: true, wrap: true, tension: 0.5 } }); assert.ok(none > one && one > both * 2); assert.ok(Math.abs(wrapped - both) < 30);
});
test('missing the second wound costs marks, and the handover has to name it', () => {
  const sit = roll({ seed: 3, level: 'mfr', want: { condition: 'struck', response: 'A', refuses: null, also: [{ wound: { region: 'forearmR', rate: 120 } }, { injury: { region: 'chest', kind: 'fracture' } }] } }), p = createPatient({ base: sit.base }); step(p, 1); const s = snapshot(p), ev = [{ id: 'arrived', t: 0, s }, { id: 'pressure', t: 60, region: 'forearmR', s }], c = { sit, events: ev, notes: [], end: 1500, hazards: [] }, m = mark(c);
  assert.equal(m.items.find((i) => /other bleeding wound \(right arm\)/.test(i.label)).state, 'done'); assert.equal(m.items.find((i) => /Found the other injury \(chest\)/.test(i.label)).state, 'missed');
  const row = (injuries) => gradeHandover({ injuries }, c, s).rows.find((r) => r.name === 'Injuries'), all = row([]).truth.split(', '); assert.ok(all.length >= 3 && all.includes('Right arm') && all.includes('Chest')); assert.equal(row(all).state, 'right'); assert.equal(row(['Right arm']).state, 'part');
});
test('the same seed gives the same patient at each difficulty', () => { for (const d of Object.keys(DIFFICULTY)) assert.deepEqual(roll({ seed: 77, difficulty: d }), roll({ seed: 77, difficulty: d })); assert.deepEqual(moreInjuries('panic', 'hard', maker(1)), []); for (const id in CONDITIONS) moreInjuries(id, 'hard', maker(2)); });
