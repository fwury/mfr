import { hear } from '../src/handover.js';
import { aspirinOut, nitroOut, labelOut } from '../src/rights.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seenFor } from '../src/visible.js';
import { mark, gradeHandover, CASES, snapshot, claimTrue, matches, readHandover, turning, partOf, MECHANISMS, lookAt } from '../src/debrief.js';
import { CONDITIONS, roll } from '../src/situations.js';
import { createPatient, step, RAPID, HEAD_TO_TOE } from '../src/sim.js';

const patient = (sit) => { const p = createPatient({ base: sit.base, volume: sit.volume, internal: sit.internal, opioid: sit.opioid, fluid: sit.fluid ? 1 : 0, look: { ...sit.look, pin: sit.pin } }); if (sit.arrest) { p.arrest = true; p.loc = 'U'; } if (sit.wound) p.wound = { ...sit.wound }; if (sit.injury) p.injury = { ...sit.injury }; step(p, 1); return p; };
/** Someone who does everything asked for, in order and in good time. */
function ideal(sit) {
  if (/firm|later/.test(sit.refuses)) sit.refuses = null; // refusals have their own tests
  const p = patient(sit), t0 = 1000, ev = [], add = (id, t, x = {}) => ev.push({ id, t: t0 + t, text: x.text ?? id, s: snapshot(p, { head: true }), ...x }), w = sit.wound?.region;
  add('scan', -5); add('arrived', 0); add('gloves', 2); add('identify', 3); add('voice', 4); add('consent', 6, { by: sit.parent && 'parent' }); add('moi', 8, { text: 'Asked a bystander about their head' }); add('guard', 5); const site = sit.mark?.region ?? sit.wound?.region, eye = /eye/.test(sit.condition), mild = sit.block?.mild; add('risks', 7); if (mild) add('cough', 9); if (/^(choking|infantChoke)$/.test(sit.condition)) { add('blows', 11, { kind: 'back', count: 5 }); add('blows', 16, { kind: sit.age < 1 ? 'chest' : 'belly', count: 5 }); } for (const h of ['fan', 'stove', 'power', 'lever', 'window']) add('control', 6, { text: `Used the ${h}` });
  add('cspine', 10, { region: 'head' }); if (!eye && sit.wound?.at !== 'ear') add('pressure', 12, { region: w }); add('airway', 14); add('mouth', 15); add('breathing', 20, { secs: 30 }); add('compressions', 22, { count: 400, rate: 110 }); add('aedSent', 24); add('breath', 25); if (sit.level === 'sfa') for (let q = 30; q < 398; q += 6) add('breath', q); add('911', 30); add('pulse', 60, { secs: 30, region: 'handL', ...(sit.age < 1 && { artery: 'brachialL' }) }); add('skin', 61); add('oxygen', 65, { device: 'nrb', flow: 15 }); add('aedAnalyse', 70); add('clear', 71); add('shock', 72, { text: 'Delivered a shock' });
  RAPID.forEach((r, i) => add('feel', 80 + i, { area: r, region: r })); add('reassure', 100); add('fast', 101); add('when', 102); add('say', 103, { text: 'Take slow, deep breaths with me.' }); add('lossC', 104); add('breathQ', 105); add('edQ', 104.5); if (sit.meds.epi && sit.condition === 'anaphylaxis') add('epi', 40, { good: true }); if (['asthma', 'copd'].includes(sit.condition) && !labelOut(sit)) add('inhaler', 106, { good: 1 }); if (sit.condition === 'angina' && !nitroOut(sit)) add('nitro', 200);
  for (const [i, q] of ['asaQ', 'bleedQ', 'injuryQ', 'doseQ'].entries()) add(q, 106 + i / 10); for (const med of ['epi', 'inhaler', 'nitro', 'aspirin', 'naloxone']) add('medCheck', 38, { med }); add('dontmove', 5); for (const x of ['What’s your name?', 'Do you know where we are?', 'Do you know what day it is?']) add('orient', 5, { text: x }); for (const region of ['handL', 'handR', 'footL', 'footR']) add('csm', 126, { region }); if (sit.base.loc === 'U') add('opa', 26, { result: 'in' }); { const r = lookAt(sit); if (r) add('look', 128, { region: r }); } if (/ugar/.test(sit.condition) && sit.base.loc === 'A') add('sugar', 108); add('eyewash', 30); add('expose', 34, { region: site }); add('rinse', 36, { region: site }); add('rinse', 110, { region: site }); add('jewel', 112); add('part', 113, { good: true }); add('pinchNose', 114); add('advise', 114.5); add('dressing', 115, { region: site ?? w, around: true, moist: true }); if (!['chest', 'face'].includes(w)) add('bandage', 118, { region: w ?? site, tension: 0.4 }); if (sit.age >= 1) add('warm', 120); add('splint', 130);  if (/eyeLoose|eyeMoist/.test(CASES[sit.condition].care)) add('dressing', 90, { region: 'face', moist: true }); if (CASES[sit.condition].care.includes('layFlat')) add('move', 100, { text: 'Moved the patient: on their back' }); if (CASES[sit.condition].care.includes('getOff')) add('removed', 91, { good: true }); if (CASES[sit.condition].care.includes('sip')) add('drink', 92); if (CASES[sit.condition].care.includes('keepStill')) add('sling', 93); if (sit.helmet) add('visor', 11); if (sit.condition === 'helmetAirway') add('helmet', 12, { held: true }); if (sit.condition === 'toe') add('bandage', 131, { region: sit.injury.region, tension: 0.4 }); add('sling', 131); add('csm', 135, { region: 'handL' }); add('csm', 136, { region: 'footL' });
  'SAMPLE'.split('').forEach((x, i) => add('sample' + x, 140 + i)); add('pain', 150); 'OPQRST'.split('').forEach((x) => add('pain' + x, 151)); add('bp', 160); add('spo2', 165); add('pupils', 170); add('explain', 172); HEAD_TO_TOE.forEach((spots, i) => add('feel', 180 + i, { region: 'chest', spots })); add('breathing', 300, { secs: 30 }); add('pulse', 330, { secs: 30, region: 'handL' });
  for (const [i, x] of (sit.also ?? []).entries()) { const region = (x.wound ?? x.injury).region; if (x.wound) { add('pressure', 45 + i, { region }); add('bandage', 125 + i, { region, tension: 0.4 }); } else { add('look', 95 + i, { region }); add('splint', 132 + i, { region }); } }
  const semi = ['mi', 'angina', 'asthma', 'copd', 'anaphylaxis', 'chlorine', 'ribs', 'smoke', 'openChest', 'tension'].includes(sit.condition) || CASES[sit.condition].care.includes('sitUp'); if (semi) add('move', 140, { text: 'Moved the patient: half sitting' }); if (/seizure|febrile/.test(sit.condition)) add('move', 140, { text: 'Moved the patient: recovery position' }); if (sit.condition === 'faint') add('move', 100, { text: 'Moved the patient: on their back' });
  if (sit.condition === 'copd') ev.splice(ev.findIndex((e) => e.id === 'oxygen'), 1);
  if (sit.level === 'mfr') { if (sit.fluid) add('suction', 16, { fluid: 1 }); if (sit.condition === 'mi' && sit.base.loc === 'A' && !aspirinOut(sit)) add('aspirin', 200, { tablets: 2, chewed: true, right: true }); if (sit.condition === 'opioid') add('naloxone', 90, { how: 'nostril', ok: true }); if (sit.internal) add('binder', 200, { right: true }); if (/wrist|ankle/.test(sit.condition)) add('cold', 210, { region: 'shinL' }); if (sit.condition === 'hypothermia') add('heat', 210, { region: 'chest' }); if (!sit.arrest && !sit.internal && sit.condition !== 'fumes' && !CASES[sit.condition].care.includes('oxygenHigh') && snapshot(p).o2 >= 95 && snapshot(p).shock < 0.28) ev.splice(ev.findIndex((e) => e.id === 'oxygen'), 1); }
  else if (sit.fluid) add('move', 16, { text: 'Moved the patient: on their side' });
  if (sit.load === 'chest') add('lift', 9); if (sit.solid) { for (const id of ['compressions', 'breath', 'shock', 'aedAnalyse', 'move']) while (ev.some((e) => e.id === id)) ev.splice(ev.findIndex((e) => e.id === id), 1); add('solidFelt', 22); add('crowd', 40); }
  if (sit.trap?.kind === 'car') { add('ignition', 9); if (sit.arrest) add('move', 21, { text: 'Moved them out of the car', car: true }); } // no fire in this record, so anyone else stays in the seat
  if (sit.worry) { add('worryMedic', 390, { after: true }); add('worryCAS', 391, { after: true }); }
  if (CONDITIONS[sit.condition].pack === 'mind') ['mindNotice', 'mindOpen', 'mindListen', 'mindValidate', 'mindAsk', 'mindSafe', 'mindWho', 'mindHelp', 'mindStay', 'mindReal'].forEach((k, i) => add(k, 60 + i));
  let turns; if (sit.weeks) {
    for (const [i, k] of ['pregWeeks', 'pregApart', 'pregPush', 'privacy'].entries()) add(k, 60 + i); if (sit.condition === 'lateBleed') add('move', 130, { text: 'Moved the patient: recovery position', left: true });
    if (sit.birth) { const stuck = /prolapse|limb/.test(sit.birth.kind), T = (kind, t) => ({ t: t0 + t, kind, text: '' }); turns = [T('babyShows', 90), ...(stuck ? [] : [T('babyHead', 120), T('born', 140), T('babyCry', sit.birth.kind === 'flat' ? 190 : 150), T('placenta', 250), ...(sit.birth.kind === 'bleed' ? [T('gush', 165)] : [])])];
      for (const [k, t] of [['ready', 70], ['look', 92], ...(stuck ? [['pant', 95]] : [['hand', 95], ['neck', 122], ['dry', 142], ['cpr', 170], ['wrap', 195], ['chest', 220], ['time', 200], ['rub', 175], ['bag', 260]])]) if (k !== 'cpr' || sit.birth.kind === 'flat') add('birth', t, { do: k }); if (stuck) add('report', 110, { claim: 'Birth: the cord is coming first' }); }
  }
  const now = snapshot(p), base = { ...(turns && { turns }), sit, events: ev.sort((a, b) => a.t - b.t), notes: [{ time: '14:12', text: 'epinephrine, inhaler, naloxone' }, { time: '14:20', text: 'aspirin, nitro' }], end: t0 + 400, kit: ['aed'], hazards: [] };
  const f = { age: sit.age, mech: CASES[sit.condition].mech, injuries: [...new Set([partOf(sit.wound?.region), partOf(sit.injury?.region), sit.mark?.kind !== 'soot' && partOf(sit.mark?.region), ...(sit.also ?? []).map((x) => partOf((x.wound ?? x.injury).region))].filter(Boolean))], response: now.loc, breathing: now.rr, pulse: now.hr, skin: now.skin, bp: now.bp?.join('/') ?? 'unknown', spo2: now.o2, given: ['pressure', 'dressing', 'splint', 'head', 'airway', 'breaths', 'cpr', 'aed', 'thrusts', 'epi', 'inhaler', 'nitro', 'sugar', 'oxygen', 'warm', 'cool', 'position', 'suction', 'binder', 'naloxone', 'aspirin'].filter((g) => !/^(suction|binder|naloxone|aspirin)$/.test(g) || ev.some((e) => e.id === g)).filter((g) => !['thrusts', 'epi', 'inhaler', 'nitro', 'sugar'].includes(g) || ev.some((e) => e.id === (g === 'thrusts' ? 'blows' : g))).filter((g) => g !== 'position' || ev.some((e) => e.id === 'move')).filter((g) => g !== 'oxygen' || ev.some((e) => e.id === 'oxygen')), allergies: sit.facts.allergies, medications: sit.facts.medications, history: sit.facts.history, when: 'ten minutes ago', problem: CONDITIONS[sit.condition].name, symptoms: sit.facts.symptom, meal: sit.facts.lastMeal };
  return { ...base, f, now, handover: gradeHandover(f, base, now) };
}
test('every condition is explained, and has a way to be described', () => { for (const c in CONDITIONS) { assert.ok(CASES[c], c); assert.ok(MECHANISMS[CASES[c].mech], c); assert.ok(CASES[c].tell.length > 15); } });
test('an ideal rescuer passes every call, at both levels', () => {
  for (const level of ['sfa', 'mfr']) for (const c in CONDITIONS) for (let seed = 0; seed < 9; seed++) { const sit = roll({ seed: seed * 97 + 3, level, difficulty: ['easy', 'standard', 'hard'][seed % 3], want: { condition: c } }), m = mark(ideal(sit)); assert.deepEqual(m.crit, [], `${c}: ${m.crit.map((x) => x.label)}`); assert.ok(m.total >= 90, `${level} ${c} ${sit.pose}: ${m.total} ${m.items.filter((i) => i.state !== 'done').map((i) => i.label + ':' + i.state)}`); assert.ok(m.pass && m.best); }
});
test('doing nothing fails every call, with a critical error whenever 911 was needed', () => {
  for (const c in CONDITIONS) { const sit = roll({ seed: 5, want: { condition: c } }), p = patient(sit), m = mark({ sit, events: [{ id: 'arrived', t: 0, text: '', s: snapshot(p) }], notes: [], end: 600, hazards: [] }); assert.ok(!m.pass && m.total < 35, `${c} ${m.total}`); if (CASES[c].call === true) assert.ok(m.crit.length, c); }
});
test('a full head-to-toe is recognized region by region, and part of one earns part of the marks', () => {
  const x = ideal(roll({ seed: 3, level: 'mfr', want: { condition: 'ribs' } })), toe = (ev) => mark({ ...x, events: ev }).items.find((i) => /^Head-to-toe/.test(i.label)); assert.equal(toe(x.events).state, 'done');
  let n = 0; const half = toe(x.events.filter((e) => !e.spots || n++ < 10)); assert.equal(half.state, 'missed'); assert.match(half.label, /10 of/); assert.ok(half.part > 0.2 && half.part < 0.5);
  assert.equal(toe(x.events.filter((e) => e.spots || e.region !== 'lowerLegL')).state, 'done'); // missing one part of the rapid survey costs only that
});
test('late compressions, ignored bleeding and moving a spine are critical', () => {
  const crit = (c, f, seed = 3) => { const x = ideal(roll({ seed, want: { condition: c, response: c === 'spine' ? 'A' : undefined } })); f(x); return mark(x).crit.map((q) => q.label).join('|'); };
  assert.match(crit('arrest', (x) => { x.events = x.events.filter((e) => e.id !== 'compressions'); }), /compressions/); assert.match(crit('bleed', (x) => { x.events = x.events.filter((e) => !/pressure|dressing/.test(e.id)); }), /bleeding/);
  assert.match(crit('spine', (x) => x.events.push({ id: 'move', t: 1200, text: 'Moved the patient: on their side', s: { ...x.now, head: false } })), /spinal/); assert.equal(crit('spine', (x) => x.events.push({ id: 'move', t: 1200, text: 'Moved the patient: on their side', s: { ...x.now, head: true } })), '');
  assert.match(crit('mi', (x) => x.events.push({ id: 'hurt', t: 1300, text: 'A car hit you.', s: x.now })), /danger/);
});
test('a first aider is never marked down for lacking responder equipment', () => { for (const c in CONDITIONS) { const m = mark(ideal(roll({ seed: 8, level: 'sfa', want: { condition: c } }))); assert.ok(!m.items.some((i) => /oxygen for|oximeter|blood pressure|high-flow/i.test(i.label)), c); } });
test('medicines: the right one is marked when they carry it, and the wrong one counts against you', () => {
  const x = ideal(roll({ seed: 2, want: { condition: 'anaphylaxis' } })); x.sit.meds = { epi: 1 }; if (!x.events.some((e) => e.id === 'epi')) x.events.push({ id: 'epi', t: 1040, good: true, s: x.now }); const it = (c, re) => mark(c).items.find((i) => re.test(i.label));
  assert.equal(it(x, /epinephrine in the outer/).state, 'done'); assert.equal(it({ ...x, events: x.events.filter((e) => e.id !== 'epi') }, /epinephrine in the outer/).state, 'missed'); x.sit.meds = {}; assert.equal(it({ ...x, events: x.events.filter((e) => e.id !== 'epi') }, /epinephrine/), undefined);
  const y = ideal(roll({ seed: 2, want: { condition: 'panic' } })); y.events.push({ id: 'epi', t: 1200, good: true, s: y.now }); assert.ok(it(y, /Epinephrine wasn’t right/).harm);
});
test('what happens during the call is marked by how fast you respond', () => {
  const x = ideal(roll({ seed: 2, want: { condition: 'opioid', response: 'U' } })), run = (ev) => mark({ ...x, end: 1700, events: [...x.events, ...ev], turns: [{ t: 1500, kind: 'vomit', choking: true, s: x.now }] }).items.find((i) => /vomited/.test(i.label));
  assert.equal(run([]).state, 'missed'); assert.equal(run([{ id: 'move', t: 1512, text: 'Moved the patient: recovery position', s: x.now }]).state, 'done'); assert.equal(run([{ id: 'move', t: 1600, text: 'Moved the patient: recovery position', s: x.now }]).state, 'late');
});
test('a wrong fact in the handover costs more than admitting you didn’t check, and guessing is caught', () => {
  const x = ideal(roll({ seed: 4, level: 'mfr', want: { condition: 'mi' } })), g = (o) => gradeHandover({ ...x.f, ...o }, x, x.now).score; assert.ok(g({}) >= 0.95); assert.ok(g({ pulse: 'unknown' }) > g({ pulse: 40 })); assert.ok(g({ pulse: '' }) > g({ pulse: 40 }));
  const guess = { ...x, events: x.events.filter((e) => e.id !== 'pulse') }; assert.equal(gradeHandover(x.f, guess, x.now).rows.find((r) => r.name === 'Pulse').state, 'unchecked');
});
test('part of a head-to-toe earns part of the marks', () => { const sit = roll({ seed: 1, want: { condition: 'wrist' } }), sc = (keep) => { const x = ideal(sit); let n = 0; x.events = x.events.filter((e) => !e.spots || n++ < keep); return mark(x).items.find((i) => /^Head-to-toe/.test(i.label)); }; assert.equal(sc(999).state, 'done'); assert.ok(sc(12).part > 0.2 && sc(12).part < 0.9); assert.match(sc(12).label, /12 of/); });
test('naming one of two injured limbs earns part of it, and a wrong one earns none', () => { const x = ideal(roll({ seed: 1, want: { condition: 'struck' } })); x.sit.wound.region = 'thighL'; x.sit.injury.region = 'shinR'; x.sit.also = []; x.sit.mark = null; const st = (injuries) => gradeHandover({ ...x.f, injuries }, x, x.now).rows.find((r) => r.name === 'Injuries').state; assert.equal(st(['Left leg']), 'part'); assert.equal(st(['Back']), 'wrong'); assert.equal(st(['Left leg', 'Right leg']), 'right'); });
test('claims to 911 are judged against the truth at that moment', () => { const s = { loc: 'A', rr: 28, hr: 120, arrest: false, skin: 'paleWet' }; assert.equal(claimTrue('Breathing: fast', s), true); assert.equal(claimTrue('Pulse: normal', s), false); assert.equal(claimTrue('Skin: pale, cool and damp', s), true); assert.equal(claimTrue('bleeding, left arm', s), null); });
test('loose matching of what the patient said', () => { assert.ok(matches('allergic to penicillin', 'Penicillin. It gives me a rash.')); assert.ok(matches('none', 'None that I know of.')); assert.ok(!matches('peanuts', 'Penicillin.')); assert.ok(!matches('none', 'Peanuts.')); });
test('Claude’s notes on a spoken handover are read safely', () => {
  const r = readHandover('Sure {"age":61,"mech":"illness","response":"A","pulse":104,"breathing":"unknown","skin":"grey","given":["aed","magic"]}'); assert.deepEqual(r, { age: 61, mech: 'illness', response: 'A', pulse: 104, breathing: 'unknown', given: ['aed'] }); assert.equal(readHandover('nope'), null);
});
test('a one-minute handover that covers what matters is enough for full marks', () => {
  const x = ideal(roll({ seed: 4, level: 'mfr', want: { condition: 'mi', response: 'A' } })), n = x.now, keep = (...k) => Object.fromEntries(k.map((q) => [q, x.f[q]])), g = (f) => gradeHandover(f, x, n);
  const brief = keep('age', 'when', 'mech', 'problem', 'symptoms', 'response', 'breathing', 'pulse', 'bp', 'given', 'allergies', 'history'), r = g(brief); // no skin, SpO₂, medicines or last meal
  assert.ok(r.score >= 0.99, `${r.score}`); assert.equal(r.rows.find((q) => q.name === 'Skin').state, 'spare'); assert.equal(r.rows.find((q) => q.name === 'Last food or drink').state, 'missing');
  assert.ok(g(keep('age', 'mech', 'response', 'pulse')).score < 0.6); assert.equal(g({}).score, 0); assert.ok(g({ ...brief, breathing: 60, allergies: 'peanuts and latex', mech: 'height' }).score < 0.8);
  assert.equal(g({ ...x.f, problem: 'a bad flu' }).rows.find((q) => q.name === 'Suspected illness or injury').state, 'noted'); // a guess can miss, and it still helps them
});
test('fluid from the nose or ears counts against an NPA, whatever else is hurt, and looking first counts for it', () => {
  let n = 0; for (let seed = 1; seed < 400 && n < 3; seed++) { const sit = roll({ seed, level: 'mfr', want: { condition: 'struck', response: 'V' } }); if (/head|face/.test(`${sit.wound?.region}${sit.injury?.region}`) || !seenFor(sit).marks.some((m) => /clear|pink/.test(m.kind))) continue; n++;
    const x = ideal(sit), add = (id, t, o) => ({ id, t: x.events[0].t + t, text: id, s: x.now, ...o }), m = (...e) => mark({ ...x, events: [...x.events.filter((q) => !/^(look|pupils|npa)$/.test(q.id)), ...e].sort((a, b) => a.t - b.t) }).items, tube = add('npa', 60, { result: 'in' }), look = add('look', 40, { region: 'face', at: 'nose' });
    assert.ok(m(tube).some((i) => i.harm && /^Used an NPA/.test(i.label))); assert.equal(m(tube).find((i) => /before putting in an NPA/.test(i.label)).state, 'missed'); assert.equal(m(look, tube).find((i) => /before putting in an NPA/.test(i.label)).state, 'done'); }
  assert.equal(n, 3);
});
test('the same facts said out loud score like the form', () => {
  const x = ideal(roll({ seed: 4, level: 'mfr', want: { condition: 'mi' } })), n = x.now, did = x.f.given, said = `${x.sit.age} year old with chest pain. ${n.loc === 'A' ? 'Alert' : 'Responds to voice'}. Pulse ${n.hr}, breathing ${n.rr}, blood pressure ${n.bp.join(' over ')}, sats ${n.o2}. Skin ${/pale/.test(n.skin) ? 'pale and clammy' : 'normal'}. Allergies ${x.sit.facts.allergies} Medications ${x.sit.facts.medications} History of ${x.sit.facts.history}`, f = { ...hear(said), given: did };
  const g = gradeHandover(f, x, n); assert.equal(g.wrong, 0, JSON.stringify(g.rows.filter((r) => /wrong|unchecked/.test(r.state)))); assert.ok(g.score > 0.85, `${g.score}`);
});
test('the timeline notices when the patient changes', () => { const a = snapshot(createPatient()); assert.equal(turning(a, { ...a }), null); assert.match(turning(a, { ...a, arrest: true, loc: 'U' }), /heart stopped/); assert.match(turning(a, { ...a, loc: 'V' }), /voice/); });
test('a heart that stops in the last moments of a call isn’t held against you, but one with time to act on is', () => {
  const x = ideal(roll({ seed: 1, want: { condition: 'hip' } })), end = x.end ?? 1700, run = (before) => mark({ ...x, end, events: [...x.events.filter((e) => !/^(compressions|shock|aed|clear)/.test(e.id)), { id: 'answered', t: end - before, s: { ...x.now, arrest: true, loc: 'U' } }].sort((a, b) => a.t - b.t) }).items.find((i) => /Started compressions/.test(i.label));
  assert.equal(run(20), undefined); assert.equal(run(200).state, 'missed');
});
test('aspirin is only expected for a heart attack patient who is alert long enough to chew it', () => {
  const has = (response) => { const x = ideal(roll({ seed: 3, level: 'mfr', want: { condition: 'mi', response } })); x.sit.facts = { ...x.sit.facts, allergies: 'None.' }; x.sit.noAsa = null; return mark(x).items.some((i) => /^Gave aspirin: 2/.test(i.label)); };
  assert.equal(has('A'), true); assert.equal(has('V'), false);
});
test('log rolling someone who vomits clears their airway', () => {
  const x = ideal(roll({ seed: 2, want: { condition: 'opioid', response: 'U' } })), done = (text) => mark({ ...x, end: 1700, events: [...x.events, { id: 'move', t: 1510, text, roll: true, s: x.now }], turns: [{ t: 1500, kind: 'vomit', choking: true, s: x.now }] }).items.find((i) => /vomited/.test(i.label)).state;
  assert.equal(done('Log rolled the patient'), 'done'); assert.notEqual(done('Rolled the patient flat again'), 'done');
});
test('a whole-body check is asked for after an injury, and never for an illness or a small local wound', () => {
  const has = (c) => mark(ideal(roll({ seed: 3, want: { condition: c } }))).items.some((i) => /^(Rapid body|Head-to-toe)/.test(i.label));
  for (const c of ['mi', 'stroke', 'asthma', 'sugar', 'opioid', 'cut', 'nose', 'burn']) assert.ok(!has(c), c);
  for (const c of ['height', 'struck', 'stairs', 'ribs', 'dive', 'assault', 'belly', 'wrist']) assert.ok(has(c), c);
});

test('every call that can hurt the spine asks for the head to be held', async () => {
  const { CASES } = await import('../src/debrief.js'); for (const [k, v] of Object.entries(CASES)) if (v.spine) assert.ok(v.care.includes('cspine'), k);
});
