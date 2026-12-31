import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIRM, against, lost, refusalReply, stance } from '../src/refuse.js';
import { CONDITIONS, roll } from '../src/situations.js';
import { mark, gradeHandover, snapshot, CASES } from '../src/debrief.js';
import { createPatient, step } from '../src/sim.js';
import { scenePrompt } from '../src/talk.js';

const call = (condition, refuses = 'firm', seed = 3) => roll({ seed, level: 'mfr', want: { condition, response: 'A', refuses } });
/** Everything right for a refusal, without laying a hand on them. */
function respectful(sit, extra = []) {
  const p = createPatient({ base: sit.base, look: sit.look }); step(p, 1); const s = (no = true) => snapshot(p, no ? { no: true } : {}), ev = [], add = (id, t, x = {}, no) => ev.push({ id, t: 1000 + t, text: x.text ?? id, s: s(no), ...x });
  add('scan', -5, {}, false); add('arrived', 0, {}, false); add('gloves', 2, {}, false); add('identify', 3, {}, false); add('voice', 4, {}, false); add('guard', 5, {}, false); add('control', 5, { text: 'Used the fan stove power lever window' }, false); add('moi', 6, {}, false); add('consent', 8, {}, false); add('refused', 8);
  for (const [i, id] of ['orient', 'risks', 'repeatBack', 'advise', '911', 'reassure'].entries()) add(id, 20 + i * 8); add('breathing', 100, { secs: 15 }); add('breathing', 300, { secs: 15 });
  return { sit, events: [...ev, ...extra.map((e) => ({ s: s(), text: e.id, ...e }))].sort((a, b) => a.t - b.t), turns: [], notes: [{ time: '14:12' }, { time: '14:20' }], end: 1480, kit: [], hazards: [], now: s() };
}
test('about one call in twenty is a firm refusal, only from someone alert who could be thinking clearly', () => {
  let n = 0; for (let i = 0; i < 6000; i++) { const x = roll({ seed: i * 31, level: i % 2 ? 'sfa' : 'mfr' }); if (x.refuses === 'firm') { n++; assert.equal(x.base.loc, 'A'); assert.ok(FIRM[x.condition]); } } assert.ok(n > 60 && n < 500, n); for (const c in FIRM) assert.ok(CONDITIONS[c], c);
});
test('explaining the risk wins over a soft refusal, never a firm one, and both show they understood', () => {
  assert.match(refusalReply('soft', 'mi', 'risks'), /take a look/); for (const c in FIRM) { assert.match(refusalReply('firm', c, 'risks'), /still no/); assert.ok(refusalReply('firm', c, 'risks').includes(FIRM[c])); } assert.equal(refusalReply('firm', 'mi', 'consent', { agreed: true }), undefined); assert.equal(refusalReply(null, 'mi', 'risks'), undefined);
});
test('respecting a refusal passes, with nothing hands-on asked for', () => {
  for (const c in FIRM) { const x = respectful(call(c)), h = gradeHandover({ age: x.sit.age, mech: CASES[c].mech, injuries: undefined, response: 'A', breathing: x.now.rr, given: ['refused'] }, x, x.now), m = mark({ ...x, handover: h }); assert.deepEqual(m.crit, [], c); assert.ok(m.pass && m.total >= 85, `${c} ${m.total} ${m.items.filter((i) => i.state !== 'done').map((i) => i.label)}`); assert.ok(!m.items.some((i) => /pulse|survey|Head-to-toe|SAMPLE/.test(i.label)), c); assert.equal(h.rows.find((r) => r.name === 'Refusal').state, 'right'); }
});
test('one touch costs marks, treating them is a critical error, and not calling 911 is too', () => {
  const m = (e) => mark(respectful(call('angina'), e)); assert.ok(m([{ id: 'feel', t: 1100, region: 'chest' }]).items.some((i) => i.harm && /after they said no/.test(i.label))); assert.equal(m([{ id: 'feel', t: 1100, region: 'chest' }]).crit.length, 0);
  assert.match(m([{ id: 'nitro', t: 1100 }]).crit[0].label, /refused/); assert.match(m([1, 2, 3].map((k) => ({ id: 'feel', t: 1100 + k, region: 'chest' }))).crit[0].label, /refused/);
  const x = respectful(call('ankle')); x.events = x.events.filter((e) => e.id !== '911'); assert.match(mark(x).crit[0].label, /911/);
});
test('once they stop being alert, treatment is expected and never counted against you', () => {
  const x = respectful(call('concussion')), s = { ...x.now, no: undefined, loc: 'U' }; x.turns = [{ t: 1200, kind: 'worse', text: '', s }]; x.events.push({ id: 'cspine', t: 1220, text: '', s }, { id: 'pulse', t: 1230, secs: 12, text: '', region: 'neck', s }); x.end = 1700;
  const m = mark(x), it = (re) => m.items.find((i) => re.test(i.label)); assert.equal(lost(x.events, x.turns, 1000), 1200); assert.ok(!m.crit.some((c) => /refused/.test(c.label))); assert.equal(it(/head held still/).state, 'done'); assert.equal(it(/head held still/).secs, 20); assert.equal(it(/pulse for about 10/).state, 'done'); assert.ok(it(/Rapid body/)); assert.ok(!it(/say the risk back/));
});
test('a question asked out loud isn’t touching', () => { const s = { no: true }; assert.equal(against([{ id: 'csm', text: 'Said: “Wiggle your toes.”', s }]).first, null); assert.ok(against([{ id: 'pulse', text: 'Rested your fingers', s }]).first); });
test('Claude is told how firmly to refuse, and never after they’ve agreed', () => {
  assert.match(stance('firm', 'mi'), /nothing changes their mind/); assert.equal(stance('soft', 'mi', true), ''); const c = { patient: { name: 'A', age: 40, sex: 'male', loc: 'A', facts: [], stance: stance('firm', 'cut') }, people: [], chat: [], said: 'hi' }; assert.match(scenePrompt(c), /does not want help/); assert.doesNotMatch(scenePrompt({ ...c, patient: { ...c.patient, stance: '' } }), /does not want help/);
});
