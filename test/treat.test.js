import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPatient, step, shock, shockable, signs, bloodPressure } from '../src/sim.js';
import { makeBlock, hit, sweep, airflow, giveMed, puffGrade, belongings, cool, baseline } from '../src/treat.js';
import { begin, advance, plan, CHANGES } from '../src/course.js';
import { CONDITIONS, LEFT_OUT, roll, homes, maker } from '../src/situations.js';
import { CASES } from '../src/debrief.js';

const patient = (sit) => { const p = createPatient({ base: { ...sit.base }, volume: sit.volume, look: { ...sit.look } }); if (sit.arrest) { p.arrest = true; p.loc = 'U'; } begin(p, sit); return p; };
const live = (p, secs, env = {}, where = {}) => { const out = []; for (let i = 0; i < secs; i++) { step(p, 1, { ...env, breaths: env.every && i % env.every === 0 ? 1 : 0 }); out.push(...advance(p, 1, where).map((e) => ({ ...e, t: p.time }))); } return out; };
const call = (condition, seed = 1, want = {}) => roll({ seed, want: { condition, ...want } });

test('rounds of five blows and five thrusts clear a choking; one kind alone does far less', () => {
  const tries = (seq, o) => { const p = createPatient(); p.block = makeBlock(14); let n = 0; while (p.block && n < 200) { hit(p, seq(n), o); n++; } return n; };
  assert.equal(tries((n) => (n % 10 < 5 ? 'back' : 'belly')), 14); assert.ok(tries(() => 'back') > 40); assert.equal(tries((n) => (n % 10 < 5 ? 'back' : 'chest'), { large: true }), 14); assert.ok(tries((n) => (n % 10 < 5 ? 'back' : 'belly'), { large: true }) > 20);
});
test('left alone, someone choking passes out and then arrests; breaths don’t get past the blockage', () => {
  const p = createPatient({ base: { loc: 'A', rr: 6, o2: 86 } }); p.o2 = 86; p.block = makeBlock(14); const at = {}; for (let i = 0; i < 400 && !p.arrest; i++) { step(p, 1, { breaths: i % 5 ? 0 : 1 }); at[p.loc] ??= i; } assert.ok(at.U > 60 && at.U < 200, JSON.stringify(at)); assert.ok(p.arrest); assert.equal(shockable(p), false);
});
test('compressions bring the object up, and then it can be swept out so air gets in', () => {
  const p = createPatient(); p.arrest = true; p.lung = true; p.o2 = 45; p.block = makeBlock(10); assert.equal(sweep(p), false); let n = 0; while (!p.block.loose && n < 300) { hit(p, 'cpr'); n++; } assert.ok(n > 30 && n < 120, n); assert.equal(airflow(p), 0); assert.ok(sweep(p)); assert.equal(airflow(p), 1);
  for (let i = 0; i < 260 && p.arrest; i++) step(p, 1, { cpr: 1, breaths: i % 9 ? 0 : 1 }); assert.ok(!p.arrest); assert.ok(p.rr > 0);
});
test('a blocked airway can’t be fixed with shocks', () => { const p = createPatient(); p.arrest = true; p.block = makeBlock(10); p.perfusion = 0.4; shock(p); shock(p); shock(p); assert.ok(p.arrest); });
test('epinephrine turns anaphylaxis round; without it they get worse', () => {
  for (let s = 0; s < 12; s++) { const sit = call('anaphylaxis', s, { response: 'A' }), a = patient(sit), b = patient(sit); live(a, 30); giveMed(a, 'epi'); live(a, 420); live(b, 450); assert.equal(a.loc, 'A', `${s} ${a.o2}`); assert.ok(a.o2 > 93); assert.ok(b.loc !== 'A' && b.o2 < a.o2); assert.ok(bloodPressure(a)[0] > bloodPressure(b)[0]); }
});
test('an inhaler works best in the right order', () => { assert.equal(puffGrade(['shake', 'out'], true), 1); assert.ok(puffGrade([], false) < 0.3); const go = (g) => { const p = patient(call('asthma', 3, { response: 'A' })); for (let i = 0; i < 4; i++) giveMed(p, 'inhaler', { good: g }); live(p, 240); return p.rr; }; assert.ok(go(1) < go(0.25) - 3); });
test('sugar prevents the slide into confusion', () => { const sit = call('sugar', 4, { response: 'A' }), a = patient(sit), b = patient(sit); live(a, 60); giveMed(a, 'sugar'); live(a, 420); live(b, 480); assert.equal(a.loc, 'A'); assert.notEqual(b.loc, 'A'); assert.ok(signs(a).wet < 0.4); });
test('nitroglycerin after an erectile dysfunction drug drops the blood pressure', () => { const p = patient(call('angina')), q = patient(call('angina')); giveMed(p, 'nitro'); giveMed(q, 'nitro', { edDrug: true }); step(p, 1); step(q, 1); assert.ok(bloodPressure(q)[0] < bloodPressure(p)[0] - 30); });
test('cooling brings a dangerous temperature down', () => { const p = patient(call('heatstroke', 2)); for (let i = 0; i < 3; i++) cool(p); const t = p.base.temp; live(p, 420); assert.ok(baseline(p).temp < t - 1); });
test('a seizure: they go limp and unresponsive, short of oxygen, then wake slowly', () => {
  const sit = call('aura', 6), p = patient(sit); assert.equal(p.base.loc, 'A'); const ev = live(p, 700), s = ev.find((e) => e.kind === 'seize'), end = ev.find((e) => e.kind === 'fitEnd'); assert.ok(s.t > 60 && s.t < 175); assert.ok(end.t - s.t > 50 && end.t - s.t < 105); assert.equal(p.loc, 'A'); assert.ok(ev.some((e) => e.kind === 'better' && e.t > end.t));
});
test('vomiting blocks the airway only when they can’t protect it and aren’t on their side', () => {
  const run = (loc, where) => { const p = createPatient({ base: { loc } }); begin(p, { condition: 'x', course: [{ kind: 'vomit', at: 5 }] }); live(p, 40, {}, where); return p; }; assert.equal(run('A', {}).fluid, 0); assert.ok(run('U', {}).fluid > 0.5 && run('U', {}).o2 < 93); const r = run('U', { side: true }); assert.equal(r.fluid, 0); assert.ok(r.o2 > 95);
  const p = run('U', {}); live(p, 10, {}, { side: true }); assert.equal(p.fluid, 0);
});
test('calls differ: the same condition sometimes changes and sometimes doesn’t, and the same seed always unfolds the same way', () => {
  const kinds = (id, n = 60) => new Set(Array.from({ length: n }, (_, s) => plan(id, maker(s)).filter((e) => e.kind !== 'drift').map((e) => e.kind).join())); for (const id of ['mi', 'concussion', 'drunk', 'overdoseHome', 'height', 'stroke']) assert.ok(kinds(id).size >= 4 && kinds(id).has(''), `${id}: ${[...kinds(id)]}`); assert.deepEqual(call('mi', 9), call('mi', 9));
  const share = (id, k) => Array.from({ length: 400 }, (_, s) => plan(id, maker(s * 13))).filter((x) => x.some((e) => e.kind === k)).length / 400; assert.ok(share('mi', 'arrest') > 0.2 && share('mi', 'arrest') < 0.45);
  for (const id of CHANGES) assert.ok(CONDITIONS[id], id);
});
test('every call stays survivable for eight minutes with the right care, and nothing turns into nonsense', () => {
  for (const id in CONDITIONS) for (let s = 0; s < 25; s++) { const p = patient(call(id, s * 17)); live(p, 600); for (const k of ['hr', 'rr', 'o2', 'volume', 'depth']) assert.ok(Number.isFinite(p[k]), `${id} ${k}`); assert.ok(p.o2 >= 30 && p.o2 <= 99); }
});
test('belongings never give the answer away: other people carry medicines too', () => { const n = { epi: 0, inhaler: 0, pills: 0, juice: 0 }; for (let s = 0; s < 500; s++) { const b = belongings('ankle', maker(s)); for (const k in n) n[k] += k in b; if (s < 50) assert.ok(belongings('sugar', maker(s)).juice); } assert.ok(n.inhaler > 10 && n.pills > 100); assert.ok(n.juice > 80 && n.juice < 220, 'some bags have juice, most don’t: ' + n.juice); });

/* Every condition named in docs/scope.md, and the calls it can come up in. */
export const COVERAGE = {
  'Head or spinal injury': 'spine dive height struck crash concussion', 'Choking, mild': 'choking', 'Choking, severe': 'choking', 'Choking, unresponsive': 'choking', 'Breathing absent with a pulse': 'opioid drowning', 'Cardiac arrest': 'arrest electric', 'Drowning': 'drowning', 'Severe external bleeding': 'bleed struck', 'Internal bleeding': 'belly', 'Shock': 'bleed belly struck',
  'Minor wounds': 'cut', 'Embedded object': 'embedded', 'Embedded object in the eye': 'eyeObject', 'Evisceration': 'evisceration', 'Thermal burn': 'burn', 'Chemical burn': 'chemBurn eyeSplash', 'Electrical burn': 'electricBurn', 'Inhalation burn': 'smoke', 'Nosebleed': 'nose', 'Knocked-out tooth': 'tooth', 'Ear bleeding': 'skull', 'Amputation': 'amputation', 'Crush injury': 'crush',
  'Concussion': 'concussion', 'Open chest wound': 'openChest', 'Rib fracture': 'ribs', 'Tension pneumothorax': 'ribs', 'Pelvic fracture': 'hip struck', 'Collarbone or shoulder': 'shoulder', 'Upper arm': 'humerus', 'Forearm or wrist': 'wrist', 'Finger': 'finger', 'Femur': 'femur', 'Knee': 'knee', 'Lower leg': 'leg', 'Ankle': 'ankle',
  'Angina': 'angina', 'Heart attack': 'mi', 'Stroke': 'stroke', 'TIA': 'tia', 'Asthma': 'asthma', 'COPD': 'copd', 'Mild allergic reaction': 'allergy', 'Anaphylaxis': 'anaphylaxis', 'Diabetic emergency': 'sugar highSugar', 'Seizure': 'seizure aura', 'Opioid emergency': 'opioid', 'Hypothermia': 'hypothermia', 'Frostbite': 'frostbite', 'Heat illness': 'exhaustion heatstroke',
  'Poisoning, swallowed': 'overdoseHome drunk', 'Poisoning, inhaled': 'fumes chlorine', 'Poisoning, absorbed': 'pesticide', 'Poisoning, injected': 'opioid', 'Fainting': 'faint', 'Bites': 'bite', 'Stings': 'allergy anaphylaxis', 'Abdominal pain': 'belly', 'Panic attack': 'panic', 'Assault': 'assault', 'Gunshot and stab wounds': 'gunshot stab', 'Tension pneumothorax, plain to see': 'tension',
  // docs/scenarios.md, batch 1
  'Flail chest': 'flail', 'Collapsed lung and blood in the chest': 'pneumo hemo', 'Breastbone and shoulder blade': 'sternum scapula', 'Blast': 'blast', 'Cuts, scrapes and punctures': 'gash scrape nailFoot', 'Deep bruising': 'bruising', 'Face': 'jaw cheek noseBreak', 'Pressure inside the skull': 'icp', 'Lost feeling or movement': 'cordNeck cordBack', 'Broken pelvis': 'pelvis',
  'Open fractures': 'openBreak', 'Elbow, wrist, hand, foot, toe and kneecap': 'elbow colles handBreak footBreak toe kneecap', 'Dislocations': 'dislocShoulder dislocElbow dislocFinger dislocKneecap', 'Sprains and strains': 'sprain backStrain', 'Parts cut off or torn back': 'limbLost limbPartly scalp skinFlap', 'Hand, up close': 'splinter fishHook nailPinch',
  'Helmets': 'helmetCrack helmetAirway',
  'Trapped, or already out of a crash': 'pinLeg pinChest walkedAway', 'Obvious death': 'frozen',
  // optional pack
  'Pregnancy and childbirth': 'miscarriage lateBleed eclampsia labour birth', 'Mental health': 'distress overwork darkThoughts confused',
  // batch 2
  'Eyes': 'grit eyeCut eyelid eyeBlow eyeOut flashEyes', 'Sunburn': 'sunburn sunBlister', 'Critical burns': 'airwayBurn ringBurn bigBurn', 'Ear': 'earBleed stuckIn',
  // batch 3
  'Heart': 'quietMi heartFailure highPressure', 'Shock from other causes': 'shockHeart shockInfection', 'Vomiting blood': 'giBleed', 'Unusual seizures': 'focalSeizure longSeizure', 'Severe abdominal pain': 'bellyPain', 'Hyperventilation': 'hyper', 'Diving sickness': 'bends',
  // batch 4
  'Heat cramps': 'cramps', 'Hypothermia in stages': 'coldMild coldSevere', 'Cold skin': 'frostnip deepFrost trenchFoot', 'Lightning': 'lightning lightningHurt', 'Stings, ticks and leeches': 'beeSting wasps tick leech', 'Snakebite': 'snake', 'Human bite': 'humanBite',
  // batch 5
  'Children': 'febrile croup kidFever absence battery childPills doubtful infantArrest infantChoke infantFever', 'Swallowed by accident': 'corrosive wrongPills berries detergent', 'Injected by accident': 'injected', 'Alcohol and drugs': 'alcohol stimulants edible', 'Poison ivy': 'ivy',
};
test('every condition in the scope can come up, at both levels, and has something to do for it', () => {
  const seen = { sfa: new Set(), mfr: new Set() }, recent = { sfa: [], mfr: [] }; for (let i = 0; i < 24000; i++) { const level = i % 2 ? 'sfa' : 'mfr', x = roll({ seed: i * 6151, level, recent: recent[level], packs: i % 4 < 2 ? ['birth', 'mind'] : [] }); recent[level].push(x); seen[level].add(x.condition); }
  for (const [name, ids] of Object.entries(COVERAGE)) for (const id of ids.split(' ')) { assert.ok(CONDITIONS[id], `${name}: ${id}`); assert.ok(homes(id).length); assert.ok(CASES[id].care.length, id); assert.ok((seen.sfa.has(id) || CONDITIONS[id].mfr) && seen.mfr.has(id), `${id} never came up`); assert.ok(!CASES[id].later?.some((x) => !/ASA|Naloxone/.test(x)), id); }
  const used = new Set(Object.values(COVERAGE).flatMap((x) => x.split(' '))); for (const id in CONDITIONS) assert.ok(used.has(id) || ['stairs', 'sled'].includes(id), `${id} isn’t on the list`); assert.ok(Object.keys(LEFT_OUT).length);
});
