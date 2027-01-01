// How hard a call is: how sick they are, how fast it changes, and whether there's more than one thing wrong. No graphics, so it can be tested on its own.
// Difficulty never adds hints or takes any away. It only changes the patient.

import { MORE } from './more/index.js';
/** serious: how much more often a high-acuity call comes up, and pace: how quickly things change. more: chance of a second and a third injury. fall: chance of being hurt in the collapse from an illness. */
export const DIFFICULTY = {
  easy: { name: 'Easy', serious: 0.45, minor: 1.5, pace: 1.5, events: 0.45, more: [0, 0], fall: 0, vague: 0 },
  standard: { name: 'Standard', serious: 1, minor: 1, pace: 1, events: 1, more: [0.22, 0.04], fall: 0.12, vague: 0 },
  hard: { name: 'Hard', serious: 2.4, minor: 0.35, pace: 0.65, events: 1, more: [0.85, 0.45], fall: 0.5, vague: 0.4 },
};
export const levelOf = (d) => DIFFICULTY[d] ?? DIFFICULTY.standard;
const SERIOUS = new Set('mi arrest electric stroke anaphylaxis asthma opioid heatstroke drowning height struck crash openChest bleed crush belly skull gunshot stab tension femur evisceration smoke choking amputation'.split(' ')), MINOR = new Set('allergy ankle cut nose finger knee faint panic drunk wrist bite tooth shoulder'.split(' '));
for (const [id, x] of Object.entries(MORE)) (x.serious ? SERIOUS : x.minor ? MINOR : new Set()).add(id);
/** How likely a condition is at this difficulty. */
export const weightAt = (id, w, d) => w * (SERIOUS.has(id) ? levelOf(d).serious : MINOR.has(id) ? levelOf(d).minor : 1);

/** Events come sooner on Hard and later on Easy, where many of the bad ones don't come at all. */
export function pace(course, d, r) {
  const L = levelOf(d); return course.filter((e) => !/^(seize|arrest|worse|vomit)$/.test(e.kind) || r() < L.events || L.events === 1).map((e) => (e.kind === 'drift' ? { ...e, per: e.per / L.pace, from: e.from * L.pace } : { ...e, at: e.at * L.pace }));
}

/* ---------- more than one injury ---------- */
const both = (...k) => k.flatMap((x) => [x + 'L', x + 'R']), broke = (...g) => ({ injury: g, kind: 'fracture' }), bruised = (...g) => ({ injury: g, kind: 'bruise' }), cut = (lo, hi, ...g) => ({ wound: g, rate: [lo, hi] });
const FALLING = [broke(...both('forearm')), broke(...both('upperArm')), broke('chest'), bruised('abdomen'), cut(60, 130, ...both('forearm', 'shin'))], CRASH = [...FALLING, broke(...both('shin')), broke(...both('thigh')), broke('pelvis'), cut(90, 180, ...both('thigh', 'upperArm'))];
const EXTRA = {
  crash: [broke(...both('forearm')), broke(...both('shin')), bruised('abdomen'), cut(60, 120, ...both('hand', 'forearm'))],
  struck: CRASH, pelvis: CRASH, openBreak: FALLING, cordBack: FALLING, flail: FALLING, hemo: FALLING, icp: FALLING, height: CRASH, crush: [broke('chest'), broke('pelvis'), broke(...both('forearm')), cut(80, 160, ...both('forearm', 'thigh'))], sled: FALLING, stairs: FALLING, femur: FALLING, assault: [broke(...both('hand', 'forearm')), cut(50, 120, ...both('forearm')), broke('chest')],
  gunshot: [cut(50, 110, ...both('upperArm', 'thigh')), broke(...both('forearm'))], stab: [cut(60, 140, ...both('forearm', 'hand')), cut(60, 120, ...both('upperArm'))], concussion: [broke(...both('forearm')), broke(...both('shoulder'))], skull: [broke(...both('forearm', 'upperArm')), broke('chest')], leg: [broke(...both('forearm'))], ribs: [broke(...both('upperArm')), bruised('abdomen')], openChest: [cut(60, 130, ...both('upperArm', 'forearm'))], bleed: [cut(60, 120, ...both('hand', 'forearm'))],
};
/** Illnesses that can drop someone, so they're hurt as well. */
const COLLAPSE = new Set('mi arrest stroke sugar seizure faint heatstroke exhaustion drunk opioid'.split(' ')), TUMBLE = [cut(25, 70, 'head'), broke(...both('forearm')), broke(...both('shoulder'))];
const pick = (r, a) => a[Math.floor(r() * a.length)];
/** Further injuries, as [{ injury: { region, kind } } | { wound: { region, rate } }]. used: regions already hurt. */
export function moreInjuries(id, d, r, { used = [], ground = true } = {}) {
  const L = levelOf(d), pool = EXTRA[id] ?? (COLLAPSE.has(id) && ground ? TUMBLE : null), out = [], taken = [...used]; if (!pool) return out;
  const chances = EXTRA[id] ? L.more : [L.fall];
  for (const p of chances) {
    if (r() >= p) break; for (let n = 0; n < 12; n++) { const x = pick(r, pool), region = pick(r, x.wound ?? x.injury); if (taken.some((t) => t === region)) continue; taken.push(region); out.push(x.wound ? { wound: { region, rate: Math.round(x.rate[0] + r() * (x.rate[1] - x.rate[0])) } } : { injury: { region, kind: x.kind } }); break; }
  }
  return out;
}
