import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, CONDITIONS, POSE, SEATED, UP, homes, roll, askPrompt, readAnswer, answer } from '../src/situations.js';
import { REGION_NAME } from '../src/data.js';

const many = (n, o = {}) => { const out = [], recent = { sfa: [], mfr: [] }; for (let i = 0; i < n; i++) { const level = i % 2 ? 'sfa' : 'mfr', x = roll({ seed: i * 7919, level, recent: recent[level], ...o }); recent[level].push(x); out.push(x); } return out; };
test('every condition has a place, and every spot can be used', () => {
  for (const c in CONDITIONS) assert.ok(homes(c).length, c);
  const used = new Set(many(6000).map((x) => `${x.place}/${x.spot}`));
  const missed = Object.entries(PLACES).flatMap(([p, P]) => Object.keys(P.spots).map((s) => [p, s])).filter(([p, s]) => !used.has(`${p}/${s}`)); assert.ok(missed.length < 6, missed.join(' ')); // there are too many spots for chance to reach every one
  const right = Object.keys(CONDITIONS); for (const [p, s] of missed) assert.ok(right.some((condition) => { const x = roll({ seed: 1, want: { condition, place: p, spot: s } }); return x.condition === condition && x.place === p && x.spot === s && CONDITIONS[condition].at.some((t) => PLACES[p].spots[s].tags.includes(t)); }), `${p}/${s}`);
});
test('situations make sense: no seat without a seat, nobody unresponsive upright', () => {
  for (const x of many(4000)) {
    const P = PLACES[x.place], sp = P.spots[x.spot], c = CONDITIONS[x.condition];
    assert.ok(POSE[x.pose]); assert.ok(x.age >= 0.25 && x.age <= 90); assert.equal(!!x.kid, x.age < 18); assert.ok(c.at.some((t) => sp.tags.includes(t)));
    if (SEATED.includes(x.pose) && !x.chair) assert.ok(sp.seat, `${x.condition} ${x.pose} at ${x.place}/${x.spot}`);
    if (/[PU]/.test(x.base.loc)) assert.ok(!UP.includes(x.pose) && !x.pose.startsWith('floor') && !/^(sit|sitLean|tripod)$/.test(x.pose), x.pose);
    for (const i of [x.wound, x.injury]) if (i) assert.ok(typeof i.region === 'string' && REGION_NAME[i.region], `${x.condition}: ${i.region}`); if (x.wound) assert.ok(x.wound.rate > 0);
    assert.ok((x.event ? P.event : P.daily).includes(x.occasion)); assert.ok(!(x.condition === 'arrest' && P.far));
    for (const [k, v] of Object.entries(x.facts)) if (k !== 'fast') assert.ok(typeof v === 'string' && v && !v.includes('$') && !v.includes('undefined'), `${x.condition}.${k}: ${v}`);
  }
});
test('places are varied, and the two levels mix events as agreed', () => {
  const all = many(3000), n = {}; for (const x of all) n[x.place] = (n[x.place] ?? 0) + 1;
  for (const p in PLACES) assert.ok(n[p] > 400 / Object.keys(PLACES).length, `${p}: ${n[p]}`); assert.ok(Math.max(...Object.values(n)) < 600);
  for (let i = 1; i < 3000; i += 2) if (i > 2) assert.notEqual(all[i].condition, all[i - 2].condition);
  const ev = (l) => { const a = all.filter((x) => x.level === l); return a.filter((x) => x.event).length / a.length; }; assert.ok(ev('mfr') > 0.88); assert.ok(ev('sfa') > 0.4 && ev('sfa') < 0.6);
});
test('the same seed gives the same call', () => assert.deepEqual(roll({ seed: 42 }), roll({ seed: 42 })));
test('Claude’s choice of condition, map and position is kept when it makes sense', () => {
  const x = readAnswer('Here you go: {"condition":"mi","place":"park","spot":"bench","occasion":"a charity walk","pose":"sitLean","response":"A","sex":"male","age":61,"story":"It came on while I was sitting."}', { seed: 1, level: 'mfr' });
  assert.equal(x.place + x.spot + x.pose + x.age, 'parkbenchsitLean61'); assert.equal(x.facts.story, 'It came on while I was sitting.'); assert.equal(x.event, true);
});
test('Claude’s mistakes are repaired, and never change the clinical limits', () => {
  const x = readAnswer('{"condition":"drowning","place":"hall","spot":"table","pose":"stand","response":"A","age":9,"pulse":300,"dispatch":"Possible drowning"}', { seed: 3 });
  assert.ok(['waterfront', 'pool', 'home'].includes(x.place)); assert.ok(x.age >= 18); assert.ok(!UP.includes(x.pose)); assert.ok(x.base.hr <= 80); assert.doesNotMatch(x.dispatch, /drowning/i);
  assert.equal(readAnswer('sorry, no'), null); assert.equal(readAnswer('{"condition":"childbirth"}'), null);
});
test('the prompt never offers children, and offers only real spots', () => {
  for (let i = 0; i < 40; i++) { const p = askPrompt({ seed: i, level: i % 2 ? 'mfr' : 'sfa', recent: many(5) }); assert.match(p, /Patients are adults/); assert.ok(p.length < 12000); assert.doesNotMatch(p, /undefined/); }
  assert.equal(answer(roll({ seed: 5, want: { condition: 'mi' } }), { t: 'Does your chest hurt?' }), CONDITIONS.mi.chest);
});
test('choking comes with large people and people in wheelchairs, never on a seat that’s already there', () => {
  let large = 0, chair = 0; for (let seed = 0; seed < 300; seed++) { const s = roll({ seed, want: { condition: 'choking', adult: true } }); large += !!s.large; if (s.chair) { chair++; assert.equal(s.pose, 'sit'); assert.ok(!PLACES[s.place].spots[s.spot].seat); assert.equal(s.base.loc, 'A'); } } assert.ok(large > 30 && chair > 15, `${large} ${chair}`);
  assert.ok(roll({ seed: 1, want: { condition: 'mi' } }).large === undefined);
});

test('calls from an optional pack only come up when it’s on', () => {
  const n = (packs) => { let k = 0; for (let i = 0; i < 1500; i++) if (CONDITIONS[roll({ seed: i * 37, level: i % 2 ? 'sfa' : 'mfr', packs }).condition].pack) k++; return k; };
  assert.equal(n([]), 0); const on = n(['birth']) / 1500; assert.ok(on > 0.12 && on < 0.4, `${on}`);
  for (let i = 0; i < 60; i++) { const x = roll({ seed: i, want: { condition: ['miscarriage', 'lateBleed', 'eclampsia', 'labour', 'birth'][i % 5], sex: 'male' } }); assert.equal(x.sex, 'female'); assert.ok(x.age >= 18 && x.weeks >= 7 && x.weeks <= 41); assert.equal(!!x.birth, x.condition === 'birth'); }
});
