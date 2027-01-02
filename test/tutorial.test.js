// The tutorial: it always has a next step, for every situation, and never gives away what hasn't been found.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextStep, COVERED, PHASES } from '../src/tutorial.js';
import { mark, CASES, snapshot, isTrauma, lookAt } from '../src/debrief.js';
import { CONDITIONS, roll } from '../src/situations.js';
import { createBirth, tick, act } from '../src/birth.js';
import { createPatient } from '../src/sim.js';

const LEVELS = ['sfa', 'mfr'];
/** What the tutorial would see at the start of a call. */
function context(sit, x = {}) {
  const p = createPatient({ base: sit.base, volume: sit.volume, internal: sit.internal, opioid: sit.opioid, fluid: sit.fluid ? 1 : 0, look: sit.look }); if (sit.arrest) { p.arrest = true; p.loc = 'U'; }
  const events = x.events ?? [{ id: 'arrived', t: 10, text: '', s: snapshot(p) }], K = CASES[sit.condition], m = mark({ sit, events, notes: [], end: 700, hazards: [], kit: ['bag', 'oxygen', 'aed'] }), w = sit.wound;
  return { m, t: 700, events, turns: [], notes: [], skipped: new Set(), mfr: sit.level === 'mfr', list: true, touch: 'quick', did: (...ids) => events.some((e) => ids.includes(e.id)), care: K.care, spine: !!K.spine, names: { partner: 'Sam', bystander: 'Blue coat' }, helper: true, partner: null, partnerBusy: sit.level !== 'mfr',
    birth: sit.birth ? { b: createBirth(sit.birth), here: false, cpr: false, n: 0, puffs: 0, pulsing: false, bleeds: false } : null,
    loc: p.loc, lay: p.arrest || /[PU]/.test(p.loc), arrest: p.arrest, fit: false, block: sit.block, large: false, rr: p.arrest ? 0 : p.rr, fluid: p.fluid ?? 0, wound: w && { rate: w.rate, region: w.region, object: w.object, at: w.at, pad: false, wrap: false, found: false },
    site: sit.mark?.region ?? w?.region ?? sit.injury?.region, injury: sit.injury?.region ?? w?.region, bareSite: false, bareChest: false, splinted: false, bag: {}, item: null, panel: null, duty: true, left: true, walked: true, flat: false, hazards: [], lanes: false, call: null, holding: [], bareFoot: {}, trauma: isTrauma(sit), look: lookAt(sit), wrist: 'L', nameOf: (r) => r, unstable: false, feeling: 0, ...x };
}
/** Skip through every step it has. */
function all(c) { const out = []; for (let n = 0; n < 120; n++) { const s = nextStep(c); if (!s) return out; assert.ok(!out.some((q) => q.id === s.id), `${s.id} came twice`); out.push(s); c.skipped.add(s.id); } assert.fail('it never ends'); }
const sound = (s, name) => { assert.ok(s.do && s.how?.length && s.phase in PHASES, `${name}: ${s.id}`); for (const [k, t] of s.how) assert.ok(typeof k === 'string' && t && !/undefined|null|\[object/.test(k + t), `${name}: ${s.id}: ${k} ${t}`); assert.ok(!/undefined|\[object/.test(`${s.do}${s.why ?? ''}${s.n ?? ''}`), `${name}: ${s.id}`); };

test('alone in an arrest, 30 compressions lead to the mask and 2 breaths, then back to the chest', () => {
  const sit = roll({ seed: 3, level: 'sfa', want: { condition: 'arrest' } }), at = (more, x) => nextStep(context(sit, { arrestAt: 0, flat: true, call: { sent: 1 }, aed: null, bag: { mask: 1 }, events: [{ id: 'arrived', t: 10, text: '' }, { id: 'scan', t: 5, text: '' }, { id: 'gloves', t: 11, text: '' }, { id: 'introduced', t: 12, text: '' }, { id: 'voice', t: 13, text: '' }, { id: 'tap', t: 14, text: '' }, { id: 'breathing', t: 20, secs: 8, text: '' }, { id: '911', t: 25, text: '' }, { id: 'aedSent', t: 30, text: '' }, { id: 'whatHappened', t: 31, text: '' }, ...more], skipped: new Set(['identify', 'consent', 'moi', '911', 'reach', 'scan', 'voice', 'tap', 'spine', 'check']), ...x })).id;
  const set = { id: 'compressions', t: 690, count: 30, text: '' }, breath = (t) => ({ id: 'breath', t, good: true, text: '' });
  assert.equal(at([]), 'cpr'); assert.equal(at([set]), 'breaths'); assert.equal(at([set, breath(695)], { mask: true }), 'breaths'); assert.equal(at([{ ...set, t: 600 }]), 'cpr'); assert.equal(at([{ ...set, count: 12 }]), 'cpr');
});
test('every kind of care has an instruction', () => { for (const c in CASES) for (const k of CASES[c].care) assert.ok(COVERED.includes(k), `${c}: ${k}`); });
test('there is a sound next step for every condition, at both levels, whatever is in their hands', () => {
  for (const level of LEVELS) for (const condition in CONDITIONS) for (const seed of [3, 8]) for (const x of [{}, { partnerBusy: true, holding: ['tie', 'cap'], tying: true, bareSite: true }, { loc: 'P', lay: true, bareFoot: { L: true, R: true } }]) {
    const c = context(roll({ seed, level, want: { condition } }), x), steps = all(c); assert.ok(steps.length > 5, condition); steps.forEach((s) => sound(s, `${condition} ${level}`)); assert.equal(steps.at(-1).id === 'done' || c.arrest || (c.block && c.loc !== 'A'), true, condition);
  }
});
const ids = (condition, level, x, seed = 3) => all(context(roll({ seed, level, want: { condition, refuses: null, ...x?.want } }), x)).map((s) => s.id);
const inOrder = (got, want) => { let at = -1; for (const id of want) { const i = got.indexOf(id); assert.ok(i > at, `${id} out of place in ${got}`); at = i; } };
test('the order for an illness, at each level', () => {
  inOrder(ids('mi', 'sfa', { want: { response: 'A' } }), ['scan', 'gloves', 'identify', 'voice', 'consent', 'moi', '911', 'breathing', 'pulse', 'skin', 'sample', 'breathing30', 'pulse30', 'pupils', 'local', 'done']);
  inOrder(ids('mi', 'mfr', { want: { response: 'A' } }), ['scan', 'gloves', 'identify', 'voice', 'orient3', 'consent', 'moi', '911', 'breathing', 'spo2', 'pulse', 'skin', 'sample', 'pain', 'breathing30', 'pulse30', 'bp', 'pupils', 'local', 'aspirin', 'done']);
});
test('the order after an injury: the whole body, legs and feet before arms and hands, then treatment', () => {
  for (const level of LEVELS) inOrder(ids('height', level, { want: { response: 'A' }, loc: 'A', lay: false }, 5), ['scan', 'identify', 'voice', 'consent', 'cspine', 'moi', '911', 'breathing', 'pulse', 'skin', 'rapid', 'sample', 'breathing30', 'pulse30', 'pupils', 'toe', 'csm-foot', 'csm-hand']);
  const c = context(roll({ seed: 5, level: 'sfa', want: { condition: 'ankle', refuses: null } })); const got = all(c).map((s) => s.id); inOrder(got, ['toe', 'csm']);
});
test('the wrist for someone responsive, the neck for someone who isn’t', () => {
  const at = (x) => { const c = context(roll({ seed: 3, level: 'sfa', want: { condition: 'stroke' } }), x); return all(c).filter((s) => /^pulse/.test(s.id)).map((s) => s.at); };
  assert.deepEqual(at({ loc: 'A', lay: false }), ['mark:radialL', 'mark:radialL']); assert.deepEqual(at({ loc: 'V', lay: false }), ['mark:radialL', 'mark:radialL']); assert.deepEqual(at({ loc: 'U', lay: true }), ['artery', 'artery']);
});
test('OPQRST and orientation are for responders, and OPQRST only for pain that needs it', () => { assert.ok(ids('mi', 'mfr', { want: { response: 'A' } }).includes('pain') && !ids('ankle', 'mfr').includes('pain') && !ids('mi', 'sfa', { want: { response: 'A' } }).some((x) => /^(pain|orient3|spo2|bp)$/.test(x))); });
test('the whole body is checked after an injury or when they aren’t alert, and otherwise one part is', () => {
  const has = (condition, x) => ids(condition, 'mfr', x); assert.ok(has('ankle').includes('rapid')); const mi = has('mi', { want: { response: 'A' } }); assert.ok(!mi.includes('rapid') && mi.includes('local')); assert.ok(has('stroke', { want: { response: 'V' }, loc: 'V' }).includes('rapid'));
});
test('it never asks to touch someone who has said no', () => {
  const sit = { ...roll({ seed: 3, level: 'mfr', want: { condition: 'mi' } }), refuses: 'firm' }, ev = [{ id: 'arrived', t: 10, text: '', s: { loc: 'A' } }, { id: 'refused', t: 20, text: '', s: { loc: 'A', no: true } }], c = context(sit, { events: ev, saidNo: true, refusedAt: 20, quit: false, loc: 'A', lay: false });
  const ids = all(c).map((s) => s.id); assert.ok(ids.includes('risks') && ids.includes('911') && ids.at(-1) === 'stay', ids.join()); for (const id of ids) assert.ok(!/^(pulse|skin|spo2|bp|rapid|toe|cspine|bleed)/.test(id), id);
});
test('watching from a distance isn’t holding on to someone who said no', () => {
  const sit = roll({ seed: 3, level: 'sfa', want: { condition: 'cut' } }), has = (holding) => all(context(sit, { saidNo: true, loc: 'A', lay: false, refusedAt: 5, holding })).some((s) => s.id === 'letGo');
  assert.ok(!has(['watch'])); assert.ok(!has(['look'])); assert.ok(has(['pressure']));
});
test('a responder stays on the chest until their partner can take over', () => {
  const sit = roll({ seed: 3, level: 'mfr', want: { condition: 'arrest' } }), at = (x) => nextStep(context(sit, { arrestAt: 0, flat: true, call: { sent: 1 }, aed: { on: false, pads: 0, state: 'off' }, holding: ['cpr'], skipped: new Set(['scan', 'gloves', 'identify', 'voice', 'tap', '911', 'moi', 'aedNear']), events: [{ id: 'arrived', t: 10, text: '' }, { id: 'breathing', t: 40, secs: 10, text: '' }, { id: 'cprStart', t: 690, text: '' }], ...x })).id;
  assert.equal(at({ cpr: { n: 34 }, partnerBusy: true, partnerHolds: true }), 'swap');
  assert.equal(at({ cpr: { n: 4 }, partnerBusy: true }), 'push'); assert.equal(at({ cpr: { n: 34 }, partnerBusy: true }), 'push'); assert.equal(at({ cpr: { n: 4 }, partnerBusy: false }), 'swap'); assert.equal(at({ cpr: null, holding: [], partner: 'cpr' }), 'aed');
});
test('what’s in the mouth is swept out only once it can be seen', () => {
  const sit = { ...roll({ seed: 3, level: 'mfr', want: { condition: 'arrest' } }), block: { need: 9, loose: true } }, how = (x) => all(context(sit, { arrestAt: 0, flat: true, call: { sent: 1 }, partner: 'cpr', holding: [], ...x })).find((s) => s.id === 'sweep').how[0][0];
  assert.match(how({}), /^[ER]$/); assert.equal(how({ holding: ['airway'] }), '1'); assert.equal(how({ holding: ['airway', 'look'], mouthView: true }), 'V');
});

test('a birth is coached one moment at a time, for every way it can go', () => {
  for (const kind of ['normal', 'cord', 'breech', 'prolapse', 'limb', 'flat', 'bleed']) {
    const sit = roll({ seed: 5, level: 'sfa', want: { condition: 'birth', birth: kind } }), b = createBirth(sit.birth), seen = new Set();
    for (let t = 0; t < 300; t += 1) { tick(b, 1); if (t % 2) continue; const c = context(sit, { call: { sent: 1 }, birth: { b, here: true, cpr: false, n: 0, puffs: 0, pulsing: b.baby && b.baby.age < 45, bleeds: false } }); let s; for (let i = 0; i < 25 && (s = nextStep(c)); i++) { if (/^birth/.test(s.id)) break; c.skipped.add(s.id); } if (!s || !/^birth/.test(s.id)) continue; seen.add(s.id); sound(s, kind);
      const id = { birthPush: 'push', birthLook: 'look', birthNoPush: 'pant', birthHand: 'hand', birthNeck: 'neck', birthSlip: 'slip', birthDry: 'dry', birthWrap: 'wrap', birthChest: 'chest', birthCord: 'cord', birthBag: 'bag', birthRub: 'rub', birthTime: 'time' }[s.id]; if (id) assert.ok(!act(b, id).harm, `${kind} ${id}`); if (s.id === 'birthCPR') b.baby.cries = true; }
    assert.ok(seen.has('birthLook'), `${kind}: ${[...seen]}`); if (/prolapse|limb/.test(kind)) assert.ok(seen.has('birthNoPush') && !b.baby); else assert.ok(b.baby?.cries && seen.has('birthHand') && seen.has('birthDry'), `${kind}: ${[...seen]}`); if (kind === 'cord') assert.ok(seen.has('birthSlip')); if (kind === 'flat') assert.ok(seen.has('birthCPR'));
  }
});

test('if they get worse during a blood pressure, the cuff goes first', () => {
  const sit = roll({ seed: 6, level: 'mfr', want: { condition: 'stab' } }), at = (more) => nextStep(context(sit, { cuff: { mm: 150, up: 170 }, skipped: new Set(), ...more }));
  for (const loc of ['V', 'P', 'U']) { const c = context(sit, { loc, lay: true, cuff: { mm: 150, up: 170 } }), seen = new Set(); for (let i = 0; i < 40; i++) { const s = nextStep(c); if (!s) break; if (s.id === 'cuffOff') { seen.add(s.id); break; } assert.ok(!(s.phase < 2 && /^[QERV2-9]$/.test(s.how[0][0])), `${loc}: ${s.id} needs both hands`); c.skipped.add(s.id); } assert.ok(seen.size, loc); }
  assert.notEqual(at({ cuff: null })?.id, 'cuffOff');
});

test('compressions and breaths take turns when your partner has the bag or the mask', () => {
  const sit = roll({ seed: 3, level: 'mfr', want: { condition: 'arrest' } }), step = (x) => nextStep(context(sit, { arrestAt: 0, flat: true, t: 700, call: { sent: 1 }, maskOn: true, partnerBusy: true, partner: 'bvm', holding: ['cpr'], events: [{ id: 'arrived', t: 10, text: '' }, { id: 'breathing', t: 40, secs: 10, text: '' }, { id: 'cprStart', t: 90, text: '' }, { id: 'partner', task: 'bvm', t: 600, text: '' }, { id: 'oxygen', device: 'bvm', flow: 15, t: 610, text: '' }, ...(x.more ?? [])], skipped: new Set(['scan', 'gloves', 'identify', 'voice', 'tap', '911', 'moi', 'aedNear', 'notes']), ...x }));
  const a = step({ cpr: { n: 34, run: 12 } }), b = step({ cpr: { n: 64, run: 30 } }), c = step({ cpr: { n: 64, run: 0 }, more: [{ id: 'breath', by: 'partner', t: 698, text: '' }] });
  assert.equal(a.id, 'keep'); assert.equal(a.n, '12 of 30'); assert.equal(b.id, 'two'); assert.equal(b.how[0][0], 'R'); assert.match(b.how[0][1], /partner/); assert.equal(c.id, 'two'); assert.equal(c.n, '1 of 2');
  assert.match(step({ partner: 'seal', cpr: { n: 64, run: 30 } }).how[0][1], /Squeeze the bag/);
});
