// Medicines: who can't have them, and the six rights.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safety, aspirinOut, nitroOut, labelOut } from '../src/rights.js';
import { roll, answer } from '../src/situations.js';
import { mark } from '../src/debrief.js';
import { TALK } from '../src/data.js';

const many = (condition, n = 400) => Array.from({ length: n }, (_, seed) => roll({ seed, level: 'mfr', want: { condition, response: 'A', refuses: null } }));
const line = (id) => TALK.flatMap((t) => t.lines).find((l) => l.id === id);
const clean = { noAsa: null, before: { n: 0 }, tag: { name: null, exp: '2028-05' }, say: { bleed: 'No.', injury: 'No.', taken: 'No.' } };
const sit = (condition, more = {}, facts) => { const s = roll({ seed: 11, level: 'mfr', want: { condition, response: 'A', refuses: null, safety: { ...clean, ...more } } }); s.edDrug = more.edDrug ?? false; s.meds = { nitro: 1, ...s.meds }; s.facts.allergies = facts ?? 'None.'; return s; };
const S = { loc: 'A', o2: 96, rr: 18, hr: 88, bp: [130, 80], shock: 0 };
const run = (s, ev, notes = []) => mark({ sit: s, events: [{ id: 'arrived', t: 0, text: '', s: S }, ...ev.map(([id, t, x]) => ({ id, t, text: x?.text ?? '', s: S, ...x }))], notes, end: 700, turns: [], hazards: [], kit: ['bag', 'oxygen', 'aed'] }).items;
const get = (items, re) => items.find((i) => re.test(i.label));

test('some heart patients can’t have aspirin or nitroglycerin, most can, and every reason can be found by asking', () => {
  const a = many('mi'), out = a.filter(aspirinOut); assert.ok(out.length > 40 && out.length < 190, `${out.length}`);
  for (const s of a) { const why = aspirinOut(s); if (why === 'allergy') assert.match(answer(s, line('asaQ')), /aspirin|advil|ibuprofen/i); if (why === 'gi' || why === 'clot') assert.ok(!/^No/.test(answer(s, line('bleedQ')))); if (why === 'taken') assert.match(answer(s, line('doseQ')), /aspirin/); if (why === 'injury') assert.ok(answer(s, line('injuryQ')) !== 'No.'); if (!why) assert.match(answer(s, line('bleedQ')), /^No/); }
  const n = many('angina').filter((s) => s.meds.nitro); assert.ok(n.some((s) => nitroOut(s) === 'three') && n.some(labelOut) && n.filter((s) => !nitroOut(s)).length > n.length / 2);
});
test('nobody else is given a reason, so an odd answer is worth hearing', () => { for (const s of many('ankle', 60)) assert.equal(s.noAsa, null); assert.ok(safety('ankle', {}, () => 0.01).before.n === 0); });
const askAll = [['asaQ', 60], ['bleedQ', 62], ['injuryQ', 64], ['doseQ', 66], ['medCheck', 70, { med: 'aspirin' }]];
test('aspirin: all six rights', () => {
  const give = ['aspirin', 80, { tablets: 2, chewed: true, right: true }], full = run(sit('mi'), [...askAll, give], [{ time: '14:10', text: 'ASA 160 mg' }]);
  assert.equal(get(full, /^Six rights for the aspirin/).state, 'done'); assert.ok(!full.some((i) => i.harm)); assert.equal(get(full, /^Gave aspirin: 2/).state, 'done');
  const blind = run(sit('mi'), [give]); assert.match(get(blind, /^Six rights/).label, /person, medication, time, documentation/); assert.ok(get(blind, /without asking about bleeding/).harm);
});
test('aspirin that wasn’t safe costs marks, and holding it back after asking earns them', () => {
  const s = sit('mi', { noAsa: 'gi' }); assert.ok(get(run(s, [['aspirin', 80, { tablets: 2, chewed: true, right: true }]]), /wasn’t safe/).harm);
  assert.equal(get(run(s, askAll), /^Found out why aspirin/).state, 'done'); assert.equal(get(run(s, []), /^Found out why aspirin/).state, 'missed'); assert.ok(!get(run(s, askAll), /^Gave aspirin: 2/));
});
test('nitroglycerin: earlier doses count, and so do ED drugs, the label and the time between', () => {
  const ask = [['edQ', 60], ['doseQ', 62], ['sampleA', 64], ['bp', 66], ['medCheck', 70, { med: 'nitro' }]];
  const ok = run(sit('angina'), [...ask, ['nitro', 80]], [{ time: '14:10', text: 'nitro x1' }]); assert.ok(!ok.some((i) => i.harm)); assert.equal(get(ok, /^Six rights/).state, 'done');
  for (const x of [{ edDrug: true }, { before: { n: 3, ago: 6 } }, { tag: { name: 'P. SOMEONE', exp: '2028-05' } }, { tag: { name: null, exp: '2023-05' } }]) assert.ok(get(run(sit('angina', x), [...ask, ['nitro', 80]]), /wasn’t safe/).harm, JSON.stringify(x));
  assert.ok(get(run(sit('angina', { before: { n: 1, ago: 2 } }), [...ask, ['nitro', 80]]), /too often/).harm); assert.ok(!get(run(sit('angina', { before: { n: 1, ago: 2 } }), [...ask, ['nitro', 200]]), /too often/));
});
test('gasping is marked as not breathing', () => {
  const s = roll({ seed: 4, level: 'sfa', want: { condition: 'arrest', gasps: 90 } }), D = { ...S, loc: 'U', arrest: true, rr: 0 }, go = (t) => mark({ sit: s, events: [{ id: 'arrived', t: 0, text: '', s: D }, { id: 'compressions', t, count: 200, rate: 110, text: '', s: D }], notes: [], end: 400, turns: [{ t: 1, kind: 'gasp', text: '' }], hazards: [], kit: [] }).items.find((i) => /gasps/.test(i.label));
  assert.equal(go(40).state, 'done'); assert.equal(go(150).state, 'late'); const n = Array.from({ length: 300 }, (_, seed) => roll({ seed, level: 'sfa', want: { condition: 'arrest' } })).filter((x) => x.gasps).length / 300; assert.ok(n > 0.3 && n < 0.5, `${n}`);
});
