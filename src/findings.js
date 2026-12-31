// What a palpating hand finds: which signs a patient has, and where. No graphics, and nothing here is ever shown in words.
// P.tissue is a map from a palpation key (see regions.js) to its signs:
//   swell, step, rough (grating), loose (moves under your hand): 0 to 1. u: how far along a limb, if it's on one.
//   air: subcutaneous emphysema. dev: windpipe off the midline, 1 toward the patient's left, -1 toward the right. flail. firm. guard.
//   sore: pressing there hurts.
import { feltAt, along } from './regions.js';
const QUADS = ['ruq', 'luq', 'rlq', 'llq'], pick = (a, rnd) => a[Math.floor(rnd() * a.length)];

/** Signs of a broken bone. They differ from one break to the next: some show only swelling and pain. */
export function breakSigns(rnd = Math.random) {
  const size = 0.35 + 0.65 * rnd(), s = { sore: 1, swell: 0.35 + 0.65 * rnd(), step: rnd() < 0.7 ? size : 0, rough: rnd() < 0.6 ? size : 0, loose: rnd() < 0.45 ? size : 0 };
  if (!s.step && !s.rough && !s.loose) s.swell = Math.max(0.7, s.swell); return s;
}
/** Everything that can be felt because of an injury. o.volume: litres don't matter, only whether they're bleeding inside. o.signs overrides the dice. */
export function tissueFor(injury, { volume = 5000, signs = null, rnd = Math.random } = {}) {
  const t = {}; if (!injury) return t;
  const keys = feltAt(injury.pt.rest), region = injury.region, part = region.replace(/[LR]$/, '');
  if (part === 'abdomen') { // no bone to break here, so it's the belly wall and what's behind it
    const all = volume < 4400; for (const q of QUADS) if (all || keys.includes(q)) t[q] = { sore: 1, ...(all ? { firm: 1 } : { guard: 1 }) }; return t;
  }
  const s = signs ?? (injury.kind === 'fracture' ? breakSigns(rnd) : { sore: 1, swell: 0.45 + 0.45 * rnd() });
  if (part === 'pelvis') { const p = { ...s, ...(injury.kind === 'fracture' && !signs && { loose: 0.6 + 0.4 * rnd() }) }; t.pelvisDown = p; t.pelvisIn = p; return t; }
  for (const k of keys) t[k] = { ...s, u: along(k.replace(/[LR]$/, ''), injury.pt.rest) };
  if (part === 'chest' && injury.kind === 'fracture' && !signs) {
    const side = injury.pt.rest[0] >= 0 ? 'L' : 'R', d = rnd(), at = (t['ribs' + side] ??= { sore: 1 });
    if (d < 0.3) at.flail = 1; else if (d < 0.6) { at.air = 0.7; if (rnd() < 0.5) t['collarbones' + side] = { air: 0.5 }; }
  }
  return t;
}
/** Through thick clothing only something big gets through. */
export function through(s, thick) {
  if (!s || !thick) return s ?? null; const big = (v) => (v >= 0.7 ? v : 0);
  return { ...s, swell: big(s.swell) * 0.6, step: big(s.step), rough: 0, loose: big(s.loose), air: 0 };
}
/** A quick touch over a large area finds what's plain. Small breaks, slight swelling and air under the skin take the slower exam. */
export function plain(s) {
  if (!s) return null; const at = (v, k) => (v >= k ? v : 0); return { ...s, swell: at(s.swell, 0.6), step: at(s.step, 0.5), rough: at(s.rough, 0.55), loose: at(s.loose, 0.4), air: at(s.air, 0.8) };
}
/** How strongly something stands out, to choose which part of an area the close-up shows. */
export const strength = (s) => (s ? Math.max(s.swell ?? 0, s.step ?? 0, s.rough ?? 0, s.loose ?? 0, s.air ?? 0, Math.abs(s.dev ?? 0), s.flail ?? 0, s.firm ?? 0, s.guard ?? 0, 0.01) : 0);
/** What's bad enough to notice when hands only sweep past. */
export const obvious = (s) => !!s && Math.max(s.step ?? 0, s.loose ?? 0, s.rough ?? 0) >= 0.7;
/** Guarding needs someone in there to tighten the muscles. */
export const guards = (s, loc) => !!s?.guard && loc !== 'U';

/** Practice patients: one for each thing there is to feel. Each is what resetPatient takes. */
export const DRILLS = [
  ['Broken lower leg that grates', { injury: { region: 'shinL', kind: 'fracture', signs: { sore: 1, swell: 0.7, step: 0.9, rough: 1, loose: 0.5 } } }],
  ['Small break, easy to miss', { injury: { region: 'forearmR', kind: 'fracture', signs: { sore: 1, swell: 0.35, step: 0.4 } } }],
  ['Unstable pelvis', { injury: { region: 'pelvis', kind: 'fracture', signs: { sore: 1, swell: 0.3, loose: 1 } }, volume: 4300 }],
  ['Subcutaneous emphysema', { tissue: { ribsL: { air: 1, sore: 1 }, collarbonesL: { air: 0.7 } }, base: { rr: 24, hr: 104 }, o2: 93 }],
  ['Flail chest', { tissue: { ribsR: { flail: 1, sore: 1 } }, base: { rr: 28, hr: 112 }, o2: 90 }],
  ['Windpipe off the midline', { tissue: { trachea: { dev: -1 }, ribsL: { air: 0.6, sore: 1 } }, base: { rr: 34, hr: 128 }, o2: 86 }],
  ['Firm belly', { tissue: Object.fromEntries(QUADS.map((q) => [q, { firm: 1, sore: 1 }])), base: { rr: 22, hr: 108 }, volume: 4000 }],
  ['Guarded belly', { tissue: { rlq: { guard: 1, sore: 1 } }, base: { hr: 92 } }],
];
export const randomDrill = (rnd = Math.random) => pick(DRILLS, rnd)[1];
const WORD = { step: 'deformity', rough: 'crepitus', loose: 'instability', air: 'subcutaneous emphysema', dev: 'windpipe off the midline', flail: 'flail segment', firm: 'firm', guard: 'guarding', swell: 'swelling' };
/** For the practice panel's true values only. */
export const describe = (t) => Object.entries(t ?? {}).map(([k, s]) => `${k}: ${Object.keys(WORD).filter((w) => s[w]).map((w) => WORD[w]).join(', ') || 'tender'}`);
