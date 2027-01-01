// Treatments that change the patient: clearing a blocked airway, their own medicines, sugar, cooling, and what a wound needs. No graphics, so it can be tested on its own.
// Rules come from docs/scope.md (sections 7, 9, 12 and 13). How quickly things work is this game's own simplification.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- a blocked airway ---------- */
/** need: how much good work it takes. Every body is different, so nobody can count on the first round working. */
export const makeBlock = (need = 14, o = {}) => ({ need, got: 0, last: null, run: 0, mild: false, loose: false, ...o });
/** People this size need chest thrusts, because hands can't go round the belly well enough. */
export const isLarge = (look) => (look?.weight ?? 0.5) > 0.86 || (look?.pregnant ?? 0) > 0.5;
/**
 * One back blow, abdominal thrust or chest thrust on someone who is upright, or one compression.
 * Rounds of five, changing over each time, do the most good. Returns true if it came out.
 */
export function hit(p, kind, { large = false, baby = false } = {}) {
  const b = p.block; if (!b) return false;
  if (kind !== b.last) { b.last = kind; b.run = 0; } b.run++;
  const good = { back: 1, belly: large || baby ? 0 : 1, chest: large || baby ? 1 : 0.5, cpr: 0.12 }[kind] ?? 0;
  b.got += kind === 'cpr' ? good : b.run <= 5 ? good : good * 0.2;
  if (b.got >= b.need) { if (kind === 'cpr') { b.loose = true; return false; } clearBlock(p); return true; }
  return false;
}
/** Take out what you can see. Compressions bring it up into the mouth; before that there's nothing to reach. */
export function sweep(p) { let out = false; if (p.fluid > 0) { p.fluid = Math.min(p.fluid, 0.1); out = true; } if (p.block?.loose) { clearBlock(p); out = true; } return out; }
export function clearBlock(p) { p.block = null; p.cleared = true; if (!p.arrest) { p.base.rr = Math.max(p.base.rr, 18); p.rr = Math.max(p.rr, 12); } }
/** Can air get past? 1 is clear, 0 is completely blocked. */
export const airflow = (p) => (p.block && !p.block.mild ? 0 : 1 - 0.85 * clamp((p.fluid ?? 0) * 1.4));

/* ---------- things that make someone better over time ---------- */
/** Add a cause of improvement: up to `most` (0 to 1 of the way back to normal), starting after `lag` seconds and building over `over` seconds. */
export function relieve(p, id, most, over, lag = 0) { (p.relief ??= {}); const r = p.relief[id]; p.relief[id] = r ? { ...r, most: Math.max(r.most, most) } : { most, over, lag, t: 0 }; }
export function tickRelief(p, dt) { let left = 1; for (const r of Object.values(p.relief ?? {})) { r.t += dt; left *= 1 - r.most * clamp((r.t - r.lag) / r.over); } p.eased = 1 - left; }
const WELL = { hr: 84, rr: 16, bp: 122, temp: 37, o2: 98 };
/** The patient's underlying state right now, part-way back to normal if something is helping. */
export function baseline(p) { const e = p.eased ?? 0, b = p.base, W = p.well ?? WELL; if (!e) return b; const o = { ...b }; for (const k in W) if (b[k] !== undefined) o[k] = b[k] + (W[k] - b[k]) * e; if (e > 0.6 && b.loc === 'V' && p.recovers) o.loc = 'A'; return o; }

/* ---------- medicines ---------- */
/** What can be in someone's own bag. own: conditions it belongs to. */
export const MEDS = {
  epi: { name: 'Epinephrine auto-injector', label: 'EPINEPHRINE 0.3 mg auto-injector. For severe allergic reaction. Outer thigh.', count: 2 },
  inhaler: { name: 'Blue inhaler', label: 'SALBUTAMOL 100 mcg per puff. 1 to 2 puffs when needed for wheezing.', count: 12 },
  nitro: { name: 'Nitroglycerin spray', label: 'NITROGLYCERIN 0.4 mg spray. 1 spray under the tongue for chest pain. Every 5 minutes, up to 3.', count: 9 },
  pills: { name: 'Pill bottle', label: '', count: 9 },
  juice: { name: 'Juice box', label: 'APPLE JUICE. 200 mL. 22 g sugar.', count: 2 },
};
const BP = ['mi', 'stroke', 'tia'];
/** What's in the bag this time. Always the same kinds of thing, so having it says nothing. */
export function belongings(id, r) {
  const own = { anaphylaxis: 'epi', asthma: 'inhaler', copd: 'inhaler', angina: 'nitro' }[id], has = r() < (/sugar/i.test(id) ? 1 : 0.28) ? { juice: 1 } : {};
  if (own && r() < 0.88) has[own] = 1; if (id === 'allergy' && r() < 0.4) has.epi = 1; if (id === 'mi' && r() < 0.3) has.nitro = 1; if (id === 'chlorine' && r() < 0.2) has.inhaler = 1; if (!own && r() < 0.07) has.inhaler = 1;
  if (BP.includes(id) || r() < 0.4) has.pills = r() < 0.5 ? 'RAMIPRIL 5 mg. One tablet every morning.' : 'ATORVASTATIN 20 mg. One tablet at bedtime.';
  return has;
}
/** Which conditions each medicine is right for. */
export const RIGHT = { epi: ['anaphylaxis'], inhaler: ['asthma', 'copd'], nitro: ['angina', 'mi'], sugar: ['sugar', 'highSugar'] };
/** Give a dose. good: 0 to 1, how well it was given. Returns what the player would be able to notice at once, or nothing. */
export function giveMed(p, med, { good = 1, edDrug = false } = {}) {
  p.doses ??= {}; const n = (p.doses[med] = (p.doses[med] ?? 0) + 1), id = p.cond;
  if (med === 'epi') { p.base.hr += 12; if (RIGHT.epi.includes(id)) { p.did?.add('epi'); relieve(p, 'epi' + n, (n > 1 ? 0.6 : 0.78) * good, 210, 40); } }
  if (med === 'inhaler' && RIGHT.inhaler.includes(id)) { if (good > 0.6) p.did?.add('inhaler'); relieve(p, 'puff' + n, (id === 'copd' ? 0.12 : 0.24) * good, 150, 20); }
  if (med === 'nitro') { p.base.bp -= edDrug ? 52 : 9; if (edDrug) { p.base.loc = p.base.loc === 'A' ? 'V' : p.base.loc; } if (id === 'angina') relieve(p, 'nitro' + n, 0.6 * good, 90, 20); if (id === 'mi') relieve(p, 'nitro' + n, 0.12 * good, 90, 20); }
  if (med === 'sugar' && id === 'sugar') { p.did?.add('sugar'); p.recovers = true; relieve(p, 'sugar' + n, 0.7, 300, 60); }
}
/** How well a puff was taken: shaken, breathed out first, breathed in as it was pressed, then held. steps: keys in the order done since the last puff. */
export function puffGrade(steps, held) { const a = steps.slice(-3); return 0.25 + (steps.includes('shake') ? 0.25 : 0) + (a.includes('out') ? 0.25 : 0) + (held ? 0.25 : 0); }

/* ---------- cooling, warming and rest ---------- */
export function cool(p) { p.did?.add('cool'); p.cooling = Math.min(0.32, (p.cooling ?? 0) + 0.11); }
export function warmUp(p) { p.did?.add('warm'); p.warming = Math.max(p.warming ?? 0, 0.06); }
/** Cooling and warming themselves are in sim.js. This is how someone feels better for it. */
export function tickTemperature(p, dt) {
  void dt; if (p.cooling && !p.arrest && p.base.temp > 37.2 && p.base.temp < 39.2) { p.recovers = true; relieve(p, 'cool', 0.75, 240); }
}
