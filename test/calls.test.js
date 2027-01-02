import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONDITIONS, PLACES, roll, askPrompt, readAnswer } from '../src/situations.js';
import { GROUPS, EXTRAS, pool, choice, share, turn, extra, summary, possible } from '../src/calls.js';

test('every condition is in exactly one group', () => {
  const all = GROUPS.flatMap((g) => g.list); assert.deepEqual([...all].sort(), Object.keys(CONDITIONS).filter((c) => !CONDITIONS[c].worry).sort()); // the one that may not be an accident belongs to People skills
  for (const g of GROUPS) for (const c of g.list) assert.equal(CONDITIONS[c].pack, g.pack, c);
});
test('with nothing changed, calls are what they always were', () => { for (let seed = 0; seed < 150; seed++) for (const level of ['sfa', 'mfr']) assert.equal(JSON.stringify(roll({ seed, level })), JSON.stringify(roll({ seed, level, ...choice({}, level) }))); });
test('only the chosen kinds come up, at both levels, anywhere', () => {
  for (const g of GROUPS) for (const level of ['sfa', 'mfr']) {
    let set = {}; set = { ...set, ...turn(set, g.list, true, level) }; set = { ...set, ...turn(set, GROUPS.filter((x) => x !== g).flatMap((x) => x.list), false, level) };
    assert.equal(share(g, set, level), 'all', g.id); const recent = [];
    for (let seed = 0; seed < 25; seed++) { const s = roll({ seed, level, recent, difficulty: ['easy', 'standard', 'hard'][seed % 3], ...choice(set, level) }); recent.push(s); assert.ok(g.list.includes(s.condition), `${g.id} gave ${s.condition}`); }
  }
});
test('one single condition works, and the place gives way when it can’t happen there', () => {
  for (const id of Object.keys(CONDITIONS)) for (const place of [undefined, 'subway', 'park', 'highway']) {
    const pack = CONDITIONS[id].pack, s = roll({ seed: 7, level: 'mfr', only: [id], packs: pack ? [pack] : [], recent: [{ condition: id }], want: place ? { place, fixed: true } : {} }); assert.equal(s.condition, id, `${id} at ${place}`); assert.ok(PLACES[s.place].spots[s.spot]);
  }
});
test('the extras can be left out', () => {
  const set = { without: EXTRAS.map((x) => x[0]) }; for (let seed = 0; seed < 700; seed++) { const s = roll({ seed, level: seed % 2 ? 'mfr' : 'sfa', difficulty: 'hard', ...choice(set, seed % 2 ? 'mfr' : 'sfa') }); assert.ok(s.age >= 18, `${seed} ${s.condition} ${s.age}`); assert.ok(!s.evac && !s.leak && (!s.trap || s.condition === 'crash'), `${seed} ${s.condition}`); }
});
test('the last kind of call can’t be turned off, and packs follow their conditions', () => {
  const every = Object.keys(CONDITIONS); assert.equal(turn({}, every, false, 'sfa'), null); const one = turn({}, every.filter((c) => c !== 'mi'), false, 'sfa'); assert.deepEqual(pool(one, 'sfa'), ['mi']); assert.equal(turn(one, ['mi'], false, 'sfa'), null);
  const b = turn({}, ['birth'], true, 'mfr'); assert.ok(b.birth && pool(b, 'mfr').includes('birth') && !pool(b, 'mfr').includes('labour')); const none = turn(b, ['birth'], false, 'mfr'); assert.equal(none.birth, false);
  const kids = turn({ without: ['kids'] }, ['febrile'], true, 'sfa'); assert.ok(pool({ ...kids }, 'sfa').includes('febrile')); assert.equal(extra({ off: every.filter((c) => c !== 'febrile') }, 'kids', false, 'sfa'), null);
});
test('a choice that leaves nothing at this level still gives calls', () => { const set = { off: Object.keys(CONDITIONS).filter((c) => c !== 'helmetAirway') }; assert.equal(pool(set, 'mfr').length, 1); assert.ok(!possible('helmetAirway', 'sfa')); assert.ok(roll({ seed: 1, level: 'sfa', ...choice(set, 'sfa') }).condition); });
test('Claude is only offered the chosen kinds', () => {
  const only = ['asthma', 'burn']; const p = askPrompt({ level: 'sfa', only }); assert.match(p, /asthma: |burn: /); assert.doesNotMatch(p, /\nmi: |\nstroke: /); assert.equal(askPrompt({ level: 'sfa', only: ['febrile'] }), null); assert.equal(readAnswer('{"condition":"mi","place":"park"}', { only }), null); assert.equal(readAnswer('{"condition":"asthma"}', { only, seed: 3 }).condition, 'asthma');
});
test('the menu says what’s on', () => { assert.equal(summary({}, 'sfa'), 'Everything'); assert.match(summary({ off: ['mi'] }, 'sfa'), /^\d+ kinds of call$/); assert.equal(summary({ ...turn({}, Object.keys(CONDITIONS).filter((c) => !GROUPS[13].list.includes(c)), false, 'sfa') }, 'sfa'), 'Burns'); });
