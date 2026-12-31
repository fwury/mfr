// The patient and the assessment sequence. No graphics, so it can be tested on its own.
import { CLICKS, OPTIONAL } from './regions.js';
import { airflow, baseline, tickRelief, tickTemperature } from './treat.js';
import { bandAbove, bandControl } from './gear.js';
import { wander, settle } from './vitals.js';
import { wellFor } from './kids.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const LOC = ['A', 'V', 'P', 'U'];

export function createPatient(o = {}) {
  return {
    base: { hr: 76, rr: 15, loc: 'A', bp: 122, temp: 36.8, ...o.base }, oxygen: null, // oxygen: { device, flow }
    hr: o.base?.hr ?? 76, rr: o.base?.rr ?? 15, depth: 1, loc: o.base?.loc ?? 'A',
    ...(o.age < 18 && { age: o.age, well: wellFor(o.age) }), volume: o.volume ?? 5000, o2: o.base?.o2 ?? 98, arrest: false, lung: !!o.solid, shocks: 0, perfusion: 1, tense: 0,
    wound: null, injury: null, tissue: {}, dressings: {}, irregular: false, look: o.look ?? {}, bands: {}, binder: 0, internal: o.internal ?? 0, fluid: o.fluid ?? 0, opioid: o.opioid ?? 0, naloxone: 0, clock: 0, cooling: 0, warming: 0, // bands: tourniquets. internal: bleeding inside, ml a minute. fluid: what's in the airway. opioid: doses of naloxone it will take. look: signs that belong to the condition itself
  };
}

/** How well a dressing holds back bleeding, and how much it chokes the limb. */
export function dressingEffect(d) {
  if (!d) return { control: 0, choke: 0 };
  if (!d.wrap) return { control: d.pad ? 0.12 : 0, choke: 0 };
  const t = d.tension, hold = t < 0.35 ? 0.45 * (t / 0.35) : 0.93;
  return { control: d.pad ? hold : hold * 0.55, choke: clamp((t - 0.78) / 0.15) };
}

const LIMB = ['shoulder', 'upperArm', 'forearm', 'hand'], LEG = ['thigh', 'knee', 'shin', 'foot'];
/** Dressings above a hand or foot that restrict its circulation. */
export function chokeAt(p, region) {
  const side = region.at(-1), chain = region.startsWith('hand') ? LIMB : region.startsWith('foot') ? LEG : [];
  return Math.max(0, chain.length && bandAbove(p.bands, region) > 0.35 ? 1 : 0, ...chain.map((c) => dressingEffect(p.dressings[c + side]).choke));
}

/**
 * Advance the patient. env.pressure: 0–1 direct pressure on the wound.
 * env.cpr: 0–1 compression quality right now. env.breaths: effective breaths given since the last step.
 */
export function step(p, dt, env = {}) {
  if (p.wound) {
    const w = p.wound, c = Math.max(env.pressure ?? 0, dressingEffect(p.dressings[w.region]).control, bandControl(bandAbove(p.bands, w.region)));
    w.held = c; w.flow = w.rate * (1 - c) * (p.arrest ? 0.1 : clamp(p.volume / 5000, 0.4));
    p.volume = Math.max(1500, p.volume - (w.flow * dt) / 60);
    w.spread = Math.min(1, (w.spread ?? 0.15) + (w.flow * dt) / 9000);
  }
  for (const w of p.cuts ?? []) { const c = Math.max(env.at?.[w.region] ?? 0, dressingEffect(p.dressings[w.region]).control, bandControl(bandAbove(p.bands, w.region))); w.held = c; w.flow = w.rate * (1 - c) * (p.arrest ? 0.1 : clamp(p.volume / 5000, 0.4)); p.volume = Math.max(1500, p.volume - (w.flow * dt) / 60); w.spread = Math.min(1, (w.spread ?? 0.15) + (w.flow * dt) / 9000); }
  tickRelief(p, dt); tickTemperature(p, dt); settle(p, dt); p.beat = (p.beat ?? 0) + (p.arrest ? 0 : (p.hr / 60) * dt); // one whole number for each heartbeat, so blood can spurt in time
  p.clock += dt; if (p.internal && !p.arrest) p.volume = Math.max(1500, p.volume - (p.internal * (1 - 0.7 * p.binder) * dt) / 60);
  if (env.drain) p.fluid = Math.max(0, p.fluid - dt * 0.12);
  { const t = p.base.temp, d = t > 38 ? -p.cooling : t < 36 ? p.warming : 0; p.base.temp = Math.round((t + (d * dt) / 60) * 1e4) / 1e4; }
  if (p.opioid && p.naloxone >= p.opioid && !p.arrest && p.clock - p.sprayedAt > 130) { const k = 1 - Math.exp(-dt / 45), b = p.base; b.rr += (13 - b.rr) * k; b.o2 = (b.o2 ?? 80) + (97 - (b.o2 ?? 80)) * k; if (b.rr > 9) b.loc = 'V'; if (b.rr > 10 && p.look.pin) p.look = { ...p.look, pin: false, cyan: 0 }; }
  const breaths = (env.breaths ?? 0) * (p.oxygen?.device === 'bvm' && p.oxygen.flow >= 8 ? 1.5 : 1);
  if (p.breathless && !p.arrest) { p.given = (p.given ?? 0) + breaths; if (p.given >= 3.5) { p.breathless = false; p.base.rr = 20; } } // a child whose heart still beats can start again after 5 breaths
  const b = baseline(p), air = airflow(p), s = clamp((5000 - p.volume) / 2000), most = Math.min(99, (b.o2 ?? 98) + oxygenGain(p.oxygen)) + (p.arrest ? 0 : Math.min(1, wander(p).o2));
  p.shockLevel = s;
  const ease = 1 - Math.exp(-dt / 12);

  if (p.arrest) {
    p.hr = 0; p.rr = 0;
    p.perfusion += ((env.cpr ?? 0) * 0.35 - p.perfusion) * (1 - Math.exp(-dt / 2));
    p.o2 = clamp(p.o2 - dt * 0.09 + breaths * 1.6 * air, 40, 98);
    p.loc = 'U'; if (p.lung && !p.bled) { p.pumped = (p.pumped ?? 0) + (p.perfusion > 0.18 ? dt : 0); p.filled = (p.filled ?? 0) + breaths * air; if (p.pumped > 110 && p.filled >= 8 && !p.block) revive(p); } // a heart that stopped for lack of oxygen needs air and compressions, not a shock
    return p;
  }
  const breathing = b.rr > 0 && p.o2 > 45 && !(p.fit > 0) && !(p.block && !p.block.mild && /[PU]/.test(p.loc));
  const live = wander(p), hr = b.hr * (1 + live.hr) + 62 * s + (p.o2 < 88 ? 14 : 0) + (p.fit > 0 ? 30 : 0), rr = breathing ? b.rr * (1 + live.rr) + 15 * s : 0;
  p.hr += (hr - p.hr) * ease;
  p.rr = rr === 0 ? 0 : (p.rr || rr) + (rr - (p.rr || rr)) * ease;
  p.depth += ((1 - 0.45 * s) * (0.08 + 0.92 * air) - p.depth) * (1 - Math.exp(-dt / (air < 0.5 ? 2 : 12)));
  p.perfusion += (1 - 0.8 * s - p.perfusion) * ease;
  p.o2 = clamp(p.o2 + (p.fit > 0 ? -dt * 0.12 : air < 0.5 ? -dt * 0.22 : p.rr > 7 ? dt * 0.4 : -dt * 0.22) + breaths * 2.2 * air, 30, Math.max(most, breaths ? 98 : 0, p.o2 > most ? p.o2 - dt * 0.05 : 0));
  const drop = Math.max(s > 0.85 ? 3 : s > 0.7 ? 2 : s > 0.5 ? 1 : 0, p.o2 < 60 ? 3 : p.o2 < 78 ? 1 : 0);
  p.loc = p.fit > 0 ? 'U' : LOC[Math.max(LOC.indexOf(b.loc), drop)];
  if (p.o2 < 42 || s >= 1) { p.arrest = true; p.lung = true; p.bled = s >= 1; p.pumped = p.filled = 0; }
  return p;
}

/** What a wound bleeds from: an artery spurts bright red, a vein flows dark and steadily, and small vessels ooze. */
export const vesselOf = (rate) => (rate >= 170 ? 'artery' : rate >= 60 ? 'vein' : 'capillary');

/** Oxygen devices: the flow each needs, and how far it can raise a low reading. A non-rebreather works properly only with a full bag. */
export const OXYGEN = { cannula: { name: 'nasal cannula', flow: [1, 6], gain: 4 }, nrb: { name: 'non-rebreather', flow: [10, 15], gain: 11 }, bvm: { name: 'bag-valve-mask', flow: [10, 15], gain: 0 } };
export const oxygenGain = (o) => (o && OXYGEN[o.device] ? OXYGEN[o.device].gain * clamp(o.flow / OXYGEN[o.device].flow[0]) * (o.device === 'nrb' ? 0.4 + 0.6 * (o.full ?? 1) : 1) : 0);
/** Naloxone reached the nose. */
export function reverse(p) { p.naloxone++; p.sprayedAt = p.clock; }
/** Blood pressure right now, as [systolic, diastolic], or null without a pulse. */
export function bloodPressure(p) {
  if (p.arrest) return null; const s = p.shockLevel ?? 0, sys = Math.max(48, baseline(p).bp + wander(p).bp - 58 * s - (p.o2 < 60 ? 20 : 0)); return [Math.round(sys / 2) * 2, Math.round((sys * 0.6 + 7 + 6 * s) / 2) * 2];
}
/** An oximeter needs warm fingers and a decent pulse. */
export const oximeter = (p) => (p.arrest || signs(p).cool || !signs(p).radial ? null : Math.round(p.o2));
export const temperature = (p) => Math.round((p.base.temp - (p.shockLevel ?? 0) * 0.7) * 10) / 10;

export function shock(p) {
  p.shocks++;
  if (p.arrest && !p.lung && p.shocks >= 2 && p.perfusion > 0.1 && !p.block) return revive(p);
  return false;
}
/** Would an AED advise a shock? Not when the heart stopped for lack of oxygen or blood. */
export const shockable = (p) => p.arrest && !p.lung && p.shocks < 4;
function revive(p) { p.arrest = false; p.lung = false; p.hr = 96; p.base.hr = 92; p.base.rr = 12; p.rr = 10; if (p.base.o2 < 90) p.base.o2 = 92; p.o2 = Math.max(p.o2, 86); p.base.loc = 'P'; return true; }

/** What can be seen and felt. Everything here is derived, never set directly. */
export function signs(p) {
  const s = p.arrest ? 1 : p.shockLevel ?? 0, k = 1 - (p.eased ?? 0), L = p.look ?? {}, l = k < 1 ? { ...L, pale: (L.pale ?? 0) * k, wet: (L.wet ?? 0) * k, flush: (L.flush ?? 0) * k, cyan: (L.cyan ?? 0) * k, hot: L.hot && p.base.temp > 38.2 } : L;
  return {
    pale: clamp(Math.max(s * 1.4, l.pale ?? 0)), wet: l.soaked ? 1 : clamp(Math.max(p.arrest ? 0.2 : s * 1.7, l.wet ?? 0)), cyan: clamp(Math.max((90 - p.o2) / 25, l.cyan ?? 0)), flush: p.arrest ? 0 : clamp((l.flush ?? 0) - s),
    warmth: l.hot ? clamp(0.35 + (p.base.temp - 37.5) * 0.22, 0.35, 1) : -clamp(Math.max(s * 1.5, (l.pale ?? 0) * 0.9, l.cool ? 0.6 : 0, (36 - p.base.temp) * 0.3), 0, 1), // how the skin feels against your hand: -1 cold, 0 usual, 1 burning
    cool: !l.hot && (s > 0.28 || !!l.cool || (l.pale ?? 0) > 0.45), hot: !!l.hot, radial: !p.arrest && s < 0.72, carotid: !p.arrest,
    strength: p.arrest ? 0 : clamp(1 - s * 0.85, 0.15),
    capRefill: p.arrest ? 6 : 1.2 + 3.4 * s,
    pupils: l.pin && !p.arrest ? 0.03 : p.o2 < 60 || p.arrest ? 0.9 : 0.4,
  };
}
export const isUnstable = (p) => p.arrest || p.loc !== 'A' || (p.shockLevel ?? 0) > 0.3 || p.o2 < 90;

/* ---------- the full sequence: scene, primary, secondary, ongoing ---------- */
const both = (k) => [k + 'L', k + 'R'];
/** The rapid body survey, in large areas. The C-spine and the back count only as extras, because they can't always be reached. */
export const RAPID = ['head', 'face', 'neck', 'collarbones', 'shoulders', 'ribs', 'abdomen', 'pelvis', ...['upperArm', 'lowerArm', 'hand', 'upperLeg', 'lowerLeg', 'foot'].flatMap(both)];
const LOOKED = { chest: 'ribs', forearm: 'lowerArm', thigh: 'upperLeg', shin: 'lowerLeg', shoulder: 'shoulders' };
/** The area a touch or a close look belongs to. */
export const areaIn = (e) => { if (e.area) return e.area; const [, k, s] = /^(.*?)([LR])?$/.exec(e.region ?? ''), a = LOOKED[k] ?? k; return s && a !== 'shoulders' ? a + s : a; };
/** Areas still to do. ids: what counts, by hand or by eye. */
export const rapidLeft = (events, ids = ['feel']) => { const done = new Set(events.filter((e) => ids.includes(e.id)).map(areaIn)); return RAPID.filter((r) => !done.has(r)); };
/** The careful pass: one entry per click, leaving out what can't always be reached or shouldn't always be pressed. */
export const HEAD_TO_TOE = CLICKS.filter((c) => !OPTIONAL.includes(c[0]));
/** How many of these parts were checked after a given time, and when the last one was. */
function pass(events, ids, parts, after = -Infinity) {
  const at = parts.map((r) => events.find((e) => ids.includes(e.id) && areaIn(e) === r && e.t > after)?.t ?? Infinity);
  return { n: at.filter(Number.isFinite).length, of: parts.length, end: Math.max(...at) };
}
/** The same for palpated regions. A paired one counts once both sides have been felt. */
export function palpated(events, clicks, after = -Infinity) {
  const at = clicks.map((c) => Math.max(...c.map((k) => events.find((e) => e.id === 'feel' && e.spots?.includes(k) && e.t > after)?.t ?? Infinity)));
  return { n: at.filter(Number.isFinite).length, of: clicks.length, end: Math.max(...at) };
}
/** trauma: an injury, or someone not fully alert, calls for the whole body to be checked, twice. */
export function sequence(events, { alert = true, trauma = true } = {}) {
  const rapid = pass(events, ['feel'], RAPID), count = (p) => (p.n && p.n < p.of ? ` (${p.n} of ${p.of})` : '');
  const has = (...ids) => events.some((e) => ids.includes(e.id));
  const first = (id, min = 0, after = -Infinity) => events.find((e) => e.id === id && (e.secs ?? 0) >= min && e.t > after);
  const stage = (name, list) => ({ name, items: list.map(([label, done]) => ({ label, done: !!done })), done: list.every((i) => i[1]) });
  const scene = stage('Scene survey', [
    ['Look around for hazards', has('scan')],
    ['Gloves on', has('gloves')],
    ['Say who you are', has('identify')],
    ['Check responsiveness', has('voice', 'tap', 'pinch')],
    ['Ask for consent', !alert || has('consent')],
    ['Ask what happened', has('moi')],
    ['911 called', has('911')],
  ]);
  const primary = stage('Primary survey', [
    ['Airway', has('airway', 'mouth') || (alert && has('answered'))],
    ['Breathing, about 10 seconds', first('breathing', 8)],
    ['Pulse, about 10 seconds', first('pulse', 8)],
    ['Skin', has('skin')],
    ...(trauma ? [['Rapid body survey: each part felt' + count(rapid), rapid.end < Infinity]] : []),
  ]);
  const pt = primary.done ? Math.max(first('breathing', 8).t, first('pulse', 8).t) : Infinity;
  const toe = palpated(events, HEAD_TO_TOE, rapid.end);
  const sample = ['S', 'A', 'M', 'P', 'L', 'E'].filter((l) => (l === 'E' ? has('sampleE', 'moi') : l === 'A' ? has('sampleA', 'asaQ') : has('sample' + l)));
  const rr2 = first('breathing', 25, pt), hr2 = first('pulse', 25, pt);
  const secondary = stage('Secondary survey', [
    ['SAMPLE' + (sample.length && sample.length < 6 ? ` (${sample.join('')})` : ''), sample.length === 6],
    ['Breathing, about 30 seconds', rr2],
    ['Pulse, about 30 seconds', hr2],
    ['Pupils', has('pupils')],
    ...(trauma ? [['Head to toe: each region palpated' + count(toe), toe.end < Infinity], ['CSM in hands and feet', ['handL', 'handR', 'footL', 'footR'].every((x) => events.some((e) => e.id === 'csm' && e.region === x))]] : []),
  ]);
  const st = Math.max(rr2?.t ?? Infinity, hr2?.t ?? Infinity) + 1;
  const ongoing = stage('Ongoing care', [
    ['Vitals repeated', first('breathing', 8, st) && first('pulse', 8, st)],
  ]);
  return [scene, primary, secondary, ongoing];
}
/** In "after the full sequence" mode, when may paramedics arrive? Arrest calls use CPR and AED instead. */
export function readyForEMS(events, { alert, arrest, trauma, solid }) {
  if (!events.some((e) => e.id === '911')) return false;
  if (solid) return events.some((e) => e.id === 'solidFelt') && events.some((e) => e.id === 'crowd');
  if (arrest) {
    const comps = events.filter((e) => e.id === 'compressions').reduce((s, e) => s + e.count, 0);
    return comps >= 150 && events.some((e) => e.id === 'aedAnalyse');
  }
  return sequence(events, { alert, trauma }).every((s) => s.done);
}
