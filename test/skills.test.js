import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as SK from '../src/skills.js';
import { roll, CONDITIONS } from '../src/situations.js';
import { mark, snapshot } from '../src/debrief.js';
import { createPatient, step } from '../src/sim.js';
import { asksTongue, asksExact, asksInterpreter, asksMeet } from '../src/skillplay.js';
import { modest, PLAYED } from '../src/modest.js';

const every = Object.fromEntries(SK.SKILLS.map((s) => [s.id, true])), make = (skill, skills = {}, seed = 3, more = {}) => roll({ seed, want: { skill, skills, ...more } });
test('three are on to begin with, and the main switch turns everything off', () => {
  assert.deepEqual(Object.keys(SK.active(SK.fresh())).sort(), ['crowd', 'film', 'upset']); assert.deepEqual(SK.active({ ...SK.fresh(), all: false }), {}); assert.equal(SK.summary({ ...SK.fresh(), all: false }), 'Off'); assert.match(SK.summary(SK.fresh()), /^3 on, about 1 call in 1[01]$/);
});
test('each comes up about as often as it says, never two at once, and one never changes another', () => {
  const n = 30000, k = {}; for (let seed = 0; seed < n; seed++) { const s = SK.choose(seed * 7 + 1, every); if (s) k[s] = (k[s] ?? 0) + 1; const only = SK.choose(seed * 7 + 1, { film: true }); assert.equal(only, s === 'film' ? 'film' : null); }
  for (const s of SK.SKILLS) assert.ok(Math.abs(k[s.id] / n - 1 / s.rate) < 0.25 / s.rate + 0.0015, `${s.id}: ${k[s.id]} of ${n}`);
});
test('with none of them on, a call is exactly what it was', () => { for (let seed = 0; seed < 300; seed++) { const a = roll({ seed }), b = roll({ seed, skills: {} }); assert.equal(JSON.stringify(a), JSON.stringify(b)); assert.ok(!a.skill); } });
test('Practise always gives a call with that skill, and it suits the patient', () => {
  for (const { id } of SK.SKILLS) for (let seed = 0; seed < 60; seed++) for (const level of ['sfa', 'mfr']) { const s = roll({ seed: seed * 91, level, want: { skill: id } }); assert.equal(s.skill?.id, id, `${id} ${seed}`); if (/^(language|deaf|blind|speech|dementia|disability)$/.test(id)) { assert.equal(s.base.loc, 'A'); assert.ok(s.age >= 18 && !s.refuses && !s.trouble?.lash); } if (id === 'dementia') assert.ok(s.age >= 65); if (id === 'abuse') assert.ok(s.skill.child ? s.age < 16 && s.parent : s.skill.kin); }
});
test('nobody with dementia or a disability is ever aggressive', () => { for (const id of ['dementia', 'disability']) for (let seed = 0; seed < 200; seed++) { const s = make(id, {}, seed * 31); assert.ok(!s.trouble?.angry && !s.trouble?.lash && !s.skill.them); } });
test('words only arrive once there’s a way through', () => {
  const s = make('language', { lang: 'es', friend: true }), W = SK.ways(), q = 'Where does it hurt?'; assert.equal(SK.reaches(s, W, q).ok, false); W.app = 'pt'; assert.equal(SK.reaches(s, W, q).why, 'wrong'); W.app = 'es'; assert.equal(SK.reaches(s, W, q).via, 'app');
  assert.equal(SK.reaches(s, W, 'Have you taken anything for erectile dysfunction or pulmonary hypertension in the last two days?').why, 'garbled'); W.friend = 'n2'; assert.equal(SK.reaches(s, W, 'Any bleeding problems, black stools, or vomiting blood?').ok, true);
  const d = make('deaf', { hard: false }), D = SK.ways(); assert.equal(SK.reaches(d, D, q).ok, false); D.face = true; assert.equal(SK.reaches(d, D, q).ok, false); D.write = true; assert.ok(SK.reaches(d, D, q).ok);
  const h = make('deaf', { hard: true }), H = SK.ways(); H.face = true; assert.equal(SK.reaches(h, H, q).via, 'lips'); assert.ok(!SK.reaches(h, H, 'I’m going to check you over now and you should tell me if anything hurts.').ok);
});
test('someone interpreting shortens an answer until you ask for the exact words', () => { const s = make('language', { lang: 'ar', friend: true }), W = SK.ways(); W.friend = 'n2'; const t = 'My chest hurts, and it goes down my left arm.'; assert.doesNotMatch(SK.answers(s, W, t, { id: 'sampleS' }).say, /left arm/); W.exact = true; assert.match(SK.answers(s, W, t, { id: 'sampleS' }).say, /left arm/); });
test('someone who can’t speak nods, points and writes, and never talks', () => { const s = make('speech'), W = SK.ways(); assert.equal(SK.answers(s, W, 'Yes, please.').nod, 'yes'); const a = SK.answers(s, W, 'Just vitamin D.', { id: 'sampleM' }); assert.ok(!a.say && a.mime); W.pen = true; assert.equal(SK.answers(s, W, 'Just vitamin D.', { id: 'sampleM' }).by, 'wrote'); });
test('they only tell you who hurt them in private, and an accident is always an accident', () => {
  const real = make('abuse', { real: true }, 3, { condition: 'wrist', adult: true }), not = make('abuse', { real: false }, 3, { condition: 'wrist', adult: true }), ask = (s, near) => SK.twist(s, { id: 'hurtQ' }, { near }); assert.ok(!real.kid && !not.kid); assert.match(ask(real, true), /fell/); assert.equal(ask(real, false), real.skill.truth); assert.match(ask(not, false), /^No/); assert.equal(real.also[0].injury.kind, not.also[0].injury.kind);
  assert.ok(SK.quoted('Pt says: “they got angry and threw me down”', 'They got angry, and threw me down. It isn’t the first time.')); assert.ok(!SK.quoted('Patient was pushed by their partner', 'They got angry, and threw me down.'));
});
/** The sheet for a call. ev: [id, seconds, more] */
function sheet(sit, ev, more = {}) { const p = createPatient({ base: sit.base }); step(p, 1); const s = snapshot(p); return mark({ sit, events: [{ id: 'arrived', t: 0, s, text: '' }, ...ev.map(([id, t, x]) => ({ id, t, text: id, s, ...x }))], notes: '', end: 600, kit: [], hazards: [], turns: [], ...more }); }
const at = (m, re) => m.items.find((i) => i.cat === 'people' && re.test(i.label));
test('every skill has its own part of the sheet, and doing what helps fills it', () => {
  const DO = { language: [['wayApp', 20], ['report', 60, { claim: 'talking with them: doesn’t speak English' }]], deaf: [['tap', 5], ['wayWrite', 20], ['report', 60, { claim: 'talking with them: deaf or hard of hearing' }]], blind: [['identify', 2], ['explain', 4], ['pulse', 10], ['report', 60, { claim: 'talking with them: can’t see' }]], speech: [['wayYesNo', 10], ['normalQ', 20], ['report', 60, { claim: 'talking with them: can’t speak, as usual' }]], dementia: [['normalQ', 20, { by: 'kin' }], ['sampleM', 40, { by: 'kin' }], ['reassure', 50], ['report', 60, { claim: 'talking with them: has dementia' }]], disability: [['explain', 4], ['consent', 8], ['normalQ', 9, { by: 'kin' }], ['pulse', 20]], abuse: [['hurtQ', 60, { near: false }], ['worryMedic', 600, { after: true }]] };
  for (const [id, ev] of Object.entries(DO)) { const s = make(id, { real: true }, 3, id === 'abuse' ? { condition: 'wrist', adult: true } : {}), good = sheet(s, ev, id === 'abuse' ? { notes: s.skill.truth } : {}), none = sheet(s, [['pulse', 1]]); assert.equal(good.cats.people.score, 1, `${id}: ${good.items.filter((i) => i.cat === 'people' && i.state !== 'done').map((i) => i.label)}`); assert.ok(none.cats.people.score < 0.5, `${id} ${none.cats.people.score}`); assert.ok(!none.crit.length || none.crit.every((c) => !/skill|talk/i.test(c.label))); }
  assert.ok(!sheet(roll({ seed: 3, want: { condition: 'ankle', refuses: null } }), []).cats.people);
});
test('words they couldn’t hear or understand still count as trying, and a nod is consent', () => {
  const s = make('language', { lang: 'es', friend: false }), m = sheet(s, [['unheard', 2, { want: 'identify' }], ['gesture', 5, { do: 'consent' }], ['consent', 5, { how: 'gesture' }]]), label = (re) => m.items.find((i) => re.test(i.label))?.state; assert.equal(label(/Said who you are/), 'done'); assert.equal(label(/Asked for consent/), 'done'); assert.equal(label(/Checked if they respond/), 'done'); assert.equal(label(/^SAMPLE/), undefined); assert.equal(at(m, /understand each other/).state, 'missed');
  const d = make('dementia', {}, 3); assert.ok(!sheet({ ...d, level: 'mfr' }, []).items.some((i) => /know who and where they are/.test(i.label)));
});
test('accusing the person with them counts against you, and is the only harm here', () => { const s = make('abuse', { real: false }, 3, { condition: 'wrist', adult: true }); assert.ok(at(sheet(s, [['accuse', 60]]), /had hurt them/).harm); assert.ok(!sheet(s, [['hurtQ', 60, { near: false }]]).items.some((i) => i.cat === 'people' && i.harm)); });
test('asking who speaks their language, for exact words, for an interpreter and for a moment alone', () => {
  for (const t of ['Does anyone here speak Spanish?', 'Can you translate for me?', 'Do you speak their language?']) assert.ok(asksTongue(t), t); assert.ok(!asksTongue('Do you speak English?')); for (const t of ['Tell me their exact words', 'word for word please']) assert.ok(asksExact(t), t);
  for (const t of ['They don’t speak English', 'I need an interpreter', 'She only speaks Punjabi']) assert.ok(asksInterpreter(t), t); assert.ok(!asksInterpreter('He is breathing normally')); for (const t of ['Could you go and wait for the ambulance?', 'Could you give us some privacy?']) assert.ok(asksMeet(t), t); assert.ok(!asksMeet('Can you call an ambulance?'));
});
test('playing it down is part of the condition, not a setting, and only some people do', () => { for (const c of PLAYED) assert.ok(CONDITIONS[c], c); let n = 0; for (let seed = 0; seed < 400; seed++) n += !!modest(roll({ seed, want: { condition: 'mi', adult: true } })); assert.ok(n > 100 && n < 260, n); assert.equal(modest(roll({ seed: 1, want: { condition: 'ankle' } })), null); });

test('a line the app gets wrong gets through when it is said again', async () => {
  const { createSkills } = await import('../src/skillplay.js');
  const S = { t: 10, sit: { skill: { id: 'language', lang: 'es' } }, log: [] }, sk = createSkills({ S, alive: () => true, patient: {}, player: { x: 0, z: 0 }, P: { loc: 'A' } });
  sk.reset(); S.ways.app = 'es'; const said = 'Do you have any allergies, do you take any medications, and do you have any medical conditions that we should know about?';
  const a = sk.got(said); assert.equal(a.why, 'garbled'); assert.equal(sk.got(said).ok, true); assert.equal(sk.got('Where does it hurt?').ok, true);
});
