// The tutorial: it always has a next step, for every situation, and never gives away what hasn't been found.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextStep, COVERED, PHASES } from '../src/tutorial.js';
import { mark, CASES, snapshot } from '../src/debrief.js';
import { CONDITIONS, roll } from '../src/situations.js';
import { createPatient } from '../src/sim.js';

const LEVELS = ['sfa', 'mfr'];
/** What the tutorial would see at the start of a call. */
function context(sit, x = {}) {
  const p = createPatient({ base: sit.base, volume: sit.volume, internal: sit.internal, opioid: sit.opioid, fluid: sit.fluid ? 1 : 0, look: sit.look }); if (sit.arrest) { p.arrest = true; p.loc = 'U'; }
  const events = x.events ?? [{ id: 'arrived', t: 10, text: '', s: snapshot(p) }], K = CASES[sit.condition], m = mark({ sit, events, notes: [], end: 700, hazards: [], kit: ['bag', 'oxygen', 'aed'] }), w = sit.wound;
  return { m, t: 700, events, turns: [], notes: [], skipped: new Set(), mfr: sit.level === 'mfr', list: true, touch: 'quick', did: (...ids) => events.some((e) => ids.includes(e.id)), care: K.care, spine: !!K.spine, names: { partner: 'Sam', bystander: 'Blue coat' }, helper: true, partner: null, partnerBusy: sit.level !== 'mfr',
    loc: p.loc, lay: p.arrest || /[PU]/.test(p.loc), arrest: p.arrest, fit: false, block: sit.block, large: false, rr: p.arrest ? 0 : p.rr, fluid: p.fluid ?? 0, wound: w && { rate: w.rate, region: w.region, object: w.object, at: w.at, pad: false, wrap: false, found: false },
    site: sit.mark?.region ?? w?.region ?? sit.injury?.region, injury: sit.injury?.region ?? w?.region, bareSite: false, bareChest: false, splinted: false, bag: {}, item: null, panel: null, duty: true, left: true, walked: true, flat: false, hazards: [], lanes: false, call: null, holding: [], bareFoot: {}, nameOf: (r) => r, unstable: false, feeling: 0, ...x };
}
/** Skip through every step it has. */
function all(c) { const out = []; for (let n = 0; n < 120; n++) { const s = nextStep(c); if (!s) return out; assert.ok(!out.some((q) => q.id === s.id), `${s.id} came twice`); out.push(s); c.skipped.add(s.id); } assert.fail('it never ends'); }
const sound = (s, name) => { assert.ok(s.do && s.how?.length && s.phase in PHASES, `${name}: ${s.id}`); for (const [k, t] of s.how) assert.ok(typeof k === 'string' && t && !/undefined|null|\[object/.test(k + t), `${name}: ${s.id}: ${k} ${t}`); assert.ok(!/undefined|\[object/.test(`${s.do}${s.why ?? ''}${s.n ?? ''}`), `${name}: ${s.id}`); };

test('every kind of care has an instruction', () => { for (const c in CASES) for (const k of CASES[c].care) assert.ok(COVERED.includes(k), `${c}: ${k}`); });
test('there is a sound next step for every condition, at both levels, whatever is in their hands', () => {
  for (const level of LEVELS) for (const condition in CONDITIONS) for (const seed of [3, 8]) for (const x of [{}, { partnerBusy: true, holding: ['tie', 'cap'], tying: true, bareSite: true }, { loc: 'P', lay: true, bareFoot: { L: true, R: true } }]) {
    const c = context(roll({ seed, level, want: { condition } }), x), steps = all(c); assert.ok(steps.length > 5, condition); steps.forEach((s) => sound(s, `${condition} ${level}`)); assert.equal(steps.at(-1).id === 'done' || c.arrest || (c.block && c.loc !== 'A'), true, condition);
  }
});
test('the order is scene, breathing, pulse, then vitals', () => {
  const ids = all(context(roll({ seed: 3, level: 'mfr', want: { condition: 'mi' } }))).map((s) => s.id), before = (a, b) => assert.ok(ids.indexOf(a) >= 0 && ids.indexOf(a) < ids.indexOf(b), `${a} before ${b}: ${ids}`);
  before('scan', 'breathing'); before('gloves', 'breathing'); before('breathing', 'spo2'); before('spo2', 'pulse'); before('pulse', 'skin'); before('skin', 'bp'); before('bp', 'sample');
});
test('a survey is only asked for after an injury', () => { const has = (condition) => all(context(roll({ seed: 3, level: 'mfr', want: { condition } }))).some((s) => s.id === 'rapid'); assert.ok(has('ankle') && !has('mi')); });
test('it never asks to touch someone who has said no', () => {
  const sit = { ...roll({ seed: 3, level: 'mfr', want: { condition: 'mi' } }), refuses: 'firm' }, ev = [{ id: 'arrived', t: 10, text: '', s: { loc: 'A' } }, { id: 'refused', t: 20, text: '', s: { loc: 'A', no: true } }], c = context(sit, { events: ev, saidNo: true, refusedAt: 20, quit: false, loc: 'A', lay: false });
  const ids = all(c).map((s) => s.id); assert.ok(ids.includes('risks') && ids.includes('911') && ids.at(-1) === 'stay', ids.join()); for (const id of ids) assert.ok(!/^(pulse|skin|spo2|bp|rapid|toe|cspine|bleed)/.test(id), id);
});
test('trouble comes first: step back and get the police, settle someone upset, give a confused patient room', () => {
  const sit = roll({ seed: 3, level: 'mfr', want: { condition: 'cut' } }), ids = (x) => all(context(sit, x)).map((s) => s.id), angry = (o) => ({ temper: 'hostile', id: 'n2', name: 'Blue coat', close: true, ...o });
  assert.deepEqual(ids({ angry: angry() }).filter((i) => /^(backOff|police|stayBack|gloves)$/.test(i)), ['backOff', 'police', 'stayBack', 'gloves']); assert.ok(!ids({ angry: angry({ close: false }) }).includes('backOff'));
  const worried = all(context(sit, { angry: angry({ temper: 'worried' }) })); assert.ok(worried.some((s) => s.id === 'settle') && !worried.some((s) => s.id === 'police')); worried.forEach((s) => sound(s, 'worried'));
  const room = all(context(sit, { lashing: true, holding: ['pressure'] })).find((s) => s.id === 'room'); assert.equal(room.how[0][0], 'Esc');
});
