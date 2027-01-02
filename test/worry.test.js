import test from 'node:test';
import assert from 'node:assert/strict';
import { roll, CONDITIONS } from '../src/situations.js';
import { mark } from '../src/debrief.js';
import { saw, STORY, AFTER, hint } from '../src/worry.js';

const sit = roll({ seed: 3, want: { condition: 'doubtful' } });
const marked = (events, s = sit) => mark({ sit: s, events: [{ id: 'arrived', t: 0 }, ...events], notes: [], end: 600, kit: [], hazards: [], turns: [] });
const find = (m, re) => m.items.find((i) => re.test(i.label));

test('it only comes up with the “Possible abuse” skill on, and then it’s a small, rare case', () => {
  const n = 40000; let k = 0; for (let seed = 0; seed < n; seed++) if (roll({ seed, level: seed % 2 ? 'mfr' : 'sfa' }).worry) k++; assert.equal(k, 0);
  for (let seed = 0; seed < n; seed++) if (roll({ seed, skills: { abuse: true } }).worry) k++;
  assert.ok(k > 0 && k / n < 0.003, `${k} in ${n}`);
});
test('a parent is always there, and only what they say is out of place', () => {
  for (let seed = 0; seed < 60; seed++) { const x = roll({ seed, difficulty: 'hard', want: { condition: 'doubtful' } }); assert.ok(x.parent && x.worry && x.age >= 4 && x.age <= 8); assert.equal(x.saw, STORY.saw); assert.equal(x.says.history, STORY.says.history); assert.ok(!x.mark && !x.wound); }
  assert.equal(saw(sit, true, 0), STORY.saw); assert.equal(saw(sit, true, 1), STORY.again); assert.equal(saw(sit, false, 0), STORY.other);
  const other = roll({ seed: 5, want: { condition: 'wrist' } }); assert.equal(saw(other, true, 1), other.saw);
});
test('telling the paramedics and reporting it yourself are marked apart', () => {
  const none = marked([]); assert.equal(find(none, /paramedics privately/).state, 'missed'); assert.equal(find(none, /Children’s Aid/).state, 'missed');
  const one = marked([{ id: 'worryMedic', t: 600, after: true }]); assert.equal(find(one, /paramedics privately/).state, 'done'); assert.equal(find(one, /Children’s Aid/).state, 'missed');
});
test('an accusation counts against you on any child’s call, and reporting in good faith never does', () => {
  const kid = roll({ seed: 5, want: { condition: 'wrist', kid: true } }); assert.ok(kid.age < 18 && !kid.worry);
  for (const s of [sit, kid]) assert.ok(marked([{ id: 'accuse', t: 60 }], s).items.some((i) => i.harm && /parent had hurt/.test(i.label)));
  const m = marked([{ id: 'worryCAS', t: 600, after: true }], kid); assert.ok(!m.items.some((i) => i.harm)); assert.ok(!find(m, /Children’s Aid/));
});
test('the choices after a call never change', () => { assert.equal(AFTER.length, 3); assert.notEqual(hint(sit), hint({})); assert.ok(CONDITIONS.doubtful); });
