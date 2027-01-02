import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plan, angryNow, seethe, soothe, thrash } from '../src/trouble.js';
import { roll } from '../src/situations.js';
import { mark, snapshot } from '../src/debrief.js';
import { createPatient, step } from '../src/sim.js';

const run = (a, secs, w = {}) => { const out = []; for (let i = 0; i < secs; i++) out.push(...seethe(a, 1, w).map((e) => ({ ...e, t: a.t }))); return out; };
test('trouble never comes on Easy, sometimes on Standard and often on Hard', () => {
  const n = (d) => { let c = 0; for (let i = 0; i < 3000; i++) if (roll({ seed: i * 41, difficulty: d }).trouble) c++; return c / 3000; }; assert.equal(n('easy'), 0); assert.ok(n('standard') > 0.008 && n('standard') < 0.1, n('standard')); assert.ok(n('hard') > n('standard') * 2 && n('hard') < 0.6, n('hard'));
});
test('nobody gets angry unless a people skill, or a practice call, asks for it', () => { for (let i = 0; i < 3000; i++) assert.ok(!roll({ seed: i * 17, difficulty: 'hard' }).trouble?.angry); assert.equal(roll({ seed: 1, want: { skill: 'violence', skills: { patient: false } } }).trouble.angry.temper, 'hostile'); });
test('a worried bystander settles if you talk to them twice or give them a job, and never hits you', () => { const a = angryNow('worried', 0); assert.ok(run(a, 5).some((e) => e.say)); soothe(a, 'calm'); assert.equal(a.over, null); assert.ok(soothe(a, 'calm')[0].ease); const b = angryNow('worried', 1); assert.ok(soothe(b, 'job')[0].ease); const c = angryNow('worried', 0); assert.ok(!run(c, 600).some((e) => e.hit)); });
test('a violent one warns, shoves, then hits if you stay; backing off or police ends it', () => {
  const a = angryNow('hostile', 0), ev = run(a, 200), at = (k) => ev.find((e) => e[k])?.t; assert.ok(ev.filter((e) => e.say).length >= 2); assert.ok(at('shove') > 40 && at('hit') > at('shove') + 20, `${at('shove')} ${at('hit')}`);
  const b = angryNow('hostile', 0); run(b, 10); assert.ok(run(b, 200, { gap: 5 }).some((e) => e.leave)); const c = angryNow('hostile', 0); run(c, 5); soothe(c, 'police'); assert.ok(run(c, 40).some((e) => e.leave)); assert.equal(c.over, 'left'); const d = angryNow('hostile', 0); for (let i = 0; i < 6; i++) { run(d, 10); soothe(d, 'calm'); } assert.equal(d.over, null);
});
test('a confused patient shoves if you keep hold, and calms if you give them room', () => { const p = {}; let n = 0; for (let i = 0; i < 20; i++) n += thrash(p, 1, { hands: true }).some((e) => e.shove) ? 1 : 0; assert.ok(n >= 2); let done = 0; for (let i = 0; i < 40 && !done; i++) done = thrash(p, 1).some((e) => e.done) ? i : 0; assert.ok(done > 20); const q = { calm: true }; let k = 0; while (!thrash(q, 1).length) k++; assert.ok(k < 16); });
test('a new danger only comes from something that is really there', () => { for (let i = 0; i < 4000; i++) { const x = roll({ seed: i * 13, difficulty: 'hard' }); if (x.trouble?.late) assert.ok(x.hazards.includes(x.trouble.late.hazard)); if (x.trouble?.lash) assert.ok(/[AV]/.test(x.base.loc)); } });
test('how you dealt with it is marked', () => {
  const sit = roll({ seed: 3, want: { condition: 'ankle', refuses: null } }), p = createPatient({ base: sit.base }); step(p, 1); const s = snapshot(p), c = (kind, ev, more = {}) => mark({ sit, events: [{ id: 'arrived', t: 0, s }, ...ev.map((e) => ({ s, text: '', ...e }))], notes: [], end: 600, hazards: [], turns: [{ t: 100, kind, text: '', s, ...more }] }).items, it = (a, re) => a.find((i) => re.test(i.label));
  assert.equal(it(c('worried', [{ id: 'calm', t: 120 }]), /upset bystander/).state, 'done'); assert.equal(it(c('worried', []), /upset bystander/).state, 'missed'); assert.equal(it(c('hostile', [{ id: 'police', t: 130 }]), /police/).state, 'done'); assert.equal(it(c('hostile', [{ id: 'backedOff', t: 120 }]), /distance/).state, 'done'); assert.equal(it(c('lash', [{ id: 'pressure', t: 105 }]), /lashed out/).state, 'missed'); assert.equal(it(c('lash', []), /lashed out/).state, 'done');
});
