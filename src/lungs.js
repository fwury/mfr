// What a stethoscope hears on each side of the chest. No graphics, and never put into words before the handover. The sounds are real recordings, played by audio.js.
import { maker } from './situations.js';
import { MORE } from './more/index.js';

/** The recordings, and how many different breaths there are of each. */
export const CLIPS = { normal: 3, wheeze: 3, crackles: 3, rhonchi: 2, stridor: 2 };
/** What you can say about the lungs when you hand over. */
export const SAID = { clear: 'Clear on both sides', wheeze: 'Wheezes', crackles: 'Crackles', rhonchi: 'Rhonchi', stridor: 'Stridor', quietL: 'Quiet or absent on the left', quietR: 'Quiet or absent on the right', quiet: 'Quiet on both sides' };

/**
 * A patient's lungs. { kind, low?: only near the bottom, air: how much air moves, L?, R?: the same for one side }. The same call always gives the same lungs.
 * s: the situation, seen: from visible.js, tissue: from findings.js.
 */
export function lungsFor(s, { seen = {}, tissue = {} } = {}) {
  const v = { kind: 'normal', air: 1 }, r = maker(((s?.seed ?? 1) ^ 0x51f15e) >>> 0), roll = r(), id = s?.condition;
  if (seen.noise && seen.noise !== 'wail') v.kind = seen.noise; // what you hear without a stethoscope can't disagree with what you hear with one
  if (id === 'asthma' && s.base?.loc !== 'A') v.air = 0.3; // too tired to move enough air to wheeze properly
  if (id === 'copd') { v.air = 0.7; if (!seen.noise) v.kind = roll < 0.5 ? 'wheeze' : 'rhonchi'; }
  if (id === 'mi' && (seen.jvd ?? 0) > 0.5) Object.assign(v, { kind: 'crackles', low: true });
  if (id === 'drowning') v.kind = 'crackles';
  if (id === 'chlorine') v.kind = roll < 0.6 ? 'wheeze' : 'crackles';
  if (id === 'smoke') v.kind = roll < 0.5 ? 'wheeze' : 'rhonchi';
  if (id === 'tension') v.air = 0.8;
  if (id === 'pesticide') v.kind = 'rhonchi';
  if (MORE[id]?.lungs) Object.assign(v, MORE[id].lungs);
  const hole = (seen.marks ?? []).find((m) => m.kind === 'hole'); if (hole && seen.suck) v[hole.at[0] >= 0 ? 'L' : 'R'] = { air: 0.12 };
  for (const q of ['L', 'R']) { const t = tissue['ribs' + q]; if (t?.quiet) v[q] = { air: 0.2 }; else if (t?.air) v[q] = { air: tissue.trachea?.dev ? 0 : 0.25 }; else if (t?.flail) v[q] = { air: 0.4 }; }
  return { ...v, ...structuredClone(s?.lungs ?? {}) };
}

/** What's under the stethoscope at a point on the body chart (+x is their left). now: { eased, fluid, depth, blocked }. */
export function heardAt(lungs, [x, y], { eased = 0, fluid = 0, depth = 1, blocked = 0 } = {}) {
  const side = x >= 0 ? 'L' : 'R', one = { ...lungs, ...lungs[side] }, base = y < 1.2; let kind = one.kind, air = one.air * Math.max(0.25, Math.min(1.25, depth)) * (1 - blocked);
  if (/wheeze|stridor/.test(kind) && eased >= 0.6) { kind = 'normal'; air = Math.max(air, 0.85); }
  if (one.low && !base) kind = 'normal';
  if (kind === 'normal' && fluid > 0.15) kind = 'rhonchi';
  if (kind === 'stridor' && base) air *= 0.55; // it comes from the throat, so it fades further down
  return { side, kind, air: Math.max(0, air) };
}

/** The truth for the handover: every description that would be right. */
export function lungTruth(lungs, now) {
  const at = ['L', 'R'].flatMap((s) => [1.28, 1.12].map((y) => heardAt(lungs, [s === 'L' ? 0.08 : -0.08, y], { ...now, depth: 1 }))), ok = new Set(at.filter((h) => h.kind !== 'normal' && h.air > 0.15).map((h) => h.kind));
  const quiet = (s) => at.filter((h) => h.side === s).every((h) => h.air <= 0.45), L = quiet('L'), R = quiet('R'); if (L && R) ok.add('quiet'); else if (L) ok.add('quietL'); else if (R) ok.add('quietR');
  return ok.size ? [...ok] : ['clear'];
}

/** Practice patients with something to hear. */
const sick = (rr, o2) => ({ base: { rr, hr: 104 }, o2 });
export const LISTENS = [
  ['Wheezes', { lungs: { kind: 'wheeze' }, seen: { marks: [], noise: 'wheeze' }, ...sick(26, 91) }],
  ['Crackles, low down on both sides', { lungs: { kind: 'crackles', low: true }, ...sick(24, 92) }],
  ['Rhonchi', { lungs: { kind: 'rhonchi' }, ...sick(22, 92) }],
  ['Stridor', { lungs: { kind: 'stridor' }, seen: { marks: [], noise: 'stridor' }, ...sick(26, 91) }],
  ['Nothing on one side', { lungs: { kind: 'normal', L: { air: 0 } }, ...sick(30, 88) }],
  ['Very little on both sides', { lungs: { kind: 'wheeze', air: 0.25 }, ...sick(32, 86) }],
];
