// How a patient changes during the call. Seeded, so the same call unfolds the same way. No graphics, so it can be tested on its own.
// Times are seconds after you reach them. Nothing here is certain: most conditions sometimes do nothing at all, so a quiet patient is never proof of anything.
import { makeBlock, relieve } from './treat.js';
import { MORE } from './more/index.js';

const between = (r, a, b) => a + r() * (b - a);
/* What a plan can hold.
   ev(kind, at, more): something happens. kinds: vomit, seize, arrest, worse (one step less alert), better (one step more alert), say (the patient says how they feel), severe (a mild choking becomes complete), spasm.
      unless: care that prevents it. need: only if true of the patient at the time.
   drift(key, per minute, limit, unless): a slow change in the underlying state until the right care is given. key: o2, bp, hr, rr, temp or volume. */
const ev = (kind, at, more = {}) => ({ kind, at, ...more }), drift = (key, per, to, unless = null, from = 0) => ({ kind: 'drift', key, per, to, unless, from });
const maybe = (r, p, ...x) => (r() < p ? x : []);
const headInjury = (r, w = 1) => [...maybe(r, 0.35 * w, ev('say', between(r, 60, 150), { say: ['My head’s getting worse. I’m really tired.', 'I feel strange. Everything’s blurry.'] }), ev('worse', between(r, 150, 330)), ...maybe(r, 0.35, ev('worse', between(r, 380, 560)))), ...maybe(r, 0.35, ev('vomit', between(r, 70, 360))), ...maybe(r, 0.12 * w, ev('seize', between(r, 160, 420)))];
const inside = (r, p = 0.4, ml = 130) => maybe(r, p, drift('volume', -between(r, ml * 0.7, ml * 1.4), 2600)); // bleeding you can't see or press on
const PLANS = {
  mi: (r) => [...maybe(r, 0.35, ev('say', between(r, 30, 100), { say: ['I’m going to be sick.'] }), ev('vomit', between(r, 100, 200))), ...maybe(r, 0.32, ev('arrest', between(r, 130, 460), { shockable: true }))],
  angina: (r) => [ev('ease', 60, { id: 'rest', most: 0.45, over: 300 }), ...maybe(r, 0.06, ev('arrest', between(r, 260, 480), { shockable: true }))],
  arrest: (r) => [...maybe(r, 0.35, ev('vomit', between(r, 40, 200))), ...maybe(r, 0.25, ev('arrest', between(r, 420, 560), { shockable: true, need: (p) => !p.arrest }))],
  electric: (r) => [...maybe(r, 0.25, ev('arrest', between(r, 420, 560), { shockable: true, need: (p) => !p.arrest })), ...maybe(r, 0.2, ev('vomit', between(r, 60, 240)))],
  stroke: (r) => [...maybe(r, 0.4, ev('worse', between(r, 120, 360))), ...maybe(r, 0.25, ev('vomit', between(r, 90, 360))), ...maybe(r, 0.08, ev('seize', between(r, 120, 420)))],
  tia: (r) => [ev('ease', between(r, 60, 150), { id: 'tia', most: 0.95, over: 200 }), ev('say', between(r, 260, 340), { say: ['It’s… it’s coming back. I can move my arm now.'] })],
  asthma: (r) => [drift('o2', -between(r, 0.8, 2), 74, 'inhaler', 60), drift('rr', 0.8, 40, 'inhaler')],
  copd: (r) => [drift('o2', -between(r, 0.2, 0.8), 80, 'inhaler', 90), ...maybe(r, 0.15, ev('worse', between(r, 300, 480), { unless: 'inhaler' }))],
  anaphylaxis: (r) => [drift('bp', -between(r, 3, 7), 62, 'epi'), drift('o2', -between(r, 1, 2.4), 60, 'epi', 40), ...maybe(r, 0.3, ev('vomit', between(r, 60, 240))), ev('say', between(r, 60, 130), { say: ['I can’t… it’s getting tighter.'], unless: 'epi' }), ev('worse', between(r, 200, 340), { unless: 'epi' }), ev('worse', between(r, 380, 480), { unless: 'epi' }), ev('arrest', between(r, 560, 760), { unless: 'epi' })],
  allergy: (r) => maybe(r, 0.15, ev('say', between(r, 90, 240), { say: ['Actually, the itching’s easing off a bit.'] })),
  sugar: (r) => [ev('say', between(r, 60, 140), { say: ['What… sorry, what did you ask?', 'Why’s everyone looking at me?'], unless: 'sugar' }), ev('worse', between(r, 190, 380), { unless: 'sugar' }), ...maybe(r, 0.2, ev('seize', between(r, 420, 560), { unless: 'sugar' }))],
  highSugar: (r) => [...maybe(r, 0.35, ev('vomit', between(r, 90, 360))), ...maybe(r, 0.3, ev('worse', between(r, 260, 500)))],
  seizure: (r) => (r() < 0.35 ? [ev('seize', between(r, 40, 260)), ...maybe(r, 0.4, ev('vomit', between(r, 300, 400)))] : [...maybe(r, 0.4, ev('vomit', between(r, 40, 240))), ev('better', between(r, 180, 380)), ev('better', between(r, 420, 560))]),
  aura: (r) => [ev('say', between(r, 30, 60), { say: ['It’s that smell again. I think I’m going to…'] }), ev('seize', between(r, 65, 170)), ...maybe(r, 0.35, ev('vomit', between(r, 260, 340)))],
  opioid: (r) => [drift('rr', -0.5, 2, 'naloxone'), ...maybe(r, 0.35, ev('vomit', between(r, 70, 300)))],
  drunk: (r) => [...maybe(r, 0.65, ev('vomit', between(r, 40, 260))), ...maybe(r, 0.25, ev('worse', between(r, 180, 420)))],
  exhaustion: (r) => [...maybe(r, 0.35, ev('vomit', between(r, 60, 260))), drift('temp', 0.18, 40.8, 'cool', 120), ev('say', between(r, 180, 240), { say: ['I feel… odd. Hot. Really hot.'], unless: 'cool' }), ev('worse', between(r, 300, 420), { unless: 'cool', hot: true })],
  heatstroke: (r) => [...maybe(r, 0.35, ev('seize', between(r, 60, 300), { unless: 'cool' })), ...maybe(r, 0.3, ev('vomit', between(r, 60, 300))), drift('temp', 0.1, 42, 'cool')],
  hypothermia: (r) => [drift('temp', -0.05, 30, 'warm'), ...maybe(r, 0.3, ev('worse', between(r, 200, 460), { unless: 'warm' }))],
  faint: (r) => [ev('ease', 30, { id: 'rest', most: 0.8, over: 240 }), ...maybe(r, 0.12, ev('vomit', between(r, 60, 180)))],
  panic: () => [],
  choking: (r) => [ev('severe', between(r, 12, 45))],
  drowning: (r) => maybe(r, 0.65, ev('vomit', between(r, 25, 160))),
  dive: (r) => maybe(r, 0.25, ev('say', between(r, 90, 240), { say: ['I can’t feel my hands now either.'] }), drift('rr', -0.6, 8, null, 120)),
  height: (r) => [...headInjury(r, 0.8), ...inside(r, 0.45)],
  stairs: (r) => headInjury(r, 0.5),
  struck: (r) => [...headInjury(r, 0.8), ...inside(r, 0.5, 150)],
  crash: (r) => [...headInjury(r, 0.5), ...inside(r, 0.3, 110)],
  sled: (r) => [...headInjury(r, 0.4), ...inside(r, 0.35)],
  hip: (r) => inside(r, 0.35, 90), femur: (r) => inside(r, 0.7, 130), crush: (r) => [...inside(r, 0.4, 110), ...maybe(r, 0.07, ev('arrest', between(r, 260, 480), { shockable: true }))],
  concussion: (r) => headInjury(r), skull: (r) => [...headInjury(r, 1.4)], assault: (r) => [...headInjury(r, 0.7), ...inside(r, 0.3)],
  belly: (r) => [drift('volume', -between(r, 90, 170), 2600), ...maybe(r, 0.3, ev('vomit', between(r, 60, 300)))],
  ribs: (r) => maybe(r, 0.4, drift('o2', -between(r, 1, 2.6), 72, null, 60), drift('hr', 5, 146), ev('say', between(r, 90, 180), { say: ['It’s harder… to breathe now.'] })),
  openChest: (r) => [drift('o2', -between(r, 0.6, 1.6), 76, 'upright'), ...inside(r, 0.3)],
  fumes: (r) => [...maybe(r, 0.35, ev('vomit', between(r, 60, 300))), ...maybe(r, 0.4, ev('worse', between(r, 160, 360), { unless: 'air' }))],
  smoke: (r) => [drift('o2', -between(r, 0.6, 1.6), 78, 'oxygen'), ...maybe(r, 0.3, ev('worse', between(r, 240, 460), { unless: 'oxygen' }))],
  chlorine: (r) => [drift('o2', -between(r, 0.4, 1.4), 80, 'oxygen'), ...maybe(r, 0.3, ev('vomit', between(r, 60, 260)))],
  overdoseHome: (r) => [...maybe(r, 0.6, ev('vomit', between(r, 40, 260))), ...maybe(r, 0.5, ev('worse', between(r, 150, 380))), ...maybe(r, 0.15, ev('seize', between(r, 200, 460)))],
  pesticide: (r) => [...maybe(r, 0.6, ev('vomit', between(r, 40, 220))), ...maybe(r, 0.45, ev('worse', between(r, 160, 360))), ...maybe(r, 0.2, ev('seize', between(r, 240, 460)))],
  gunshot: (r) => inside(r, 0.6, 170), stab: (r) => inside(r, 0.55, 150),
  tension: (r) => [drift('o2', -between(r, 1.6, 3), 62, null, 20), drift('bp', -between(r, 3, 6), 62), drift('hr', 4, 152), ev('say', between(r, 60, 130), { say: ['Can’t… breathe…'] }), ...maybe(r, 0.6, ev('worse', between(r, 180, 340))), ...maybe(r, 0.2, ev('arrest', between(r, 480, 700)))],
  electricBurn: (r) => maybe(r, 0.25, ev('arrest', between(r, 110, 420), { shockable: true })),
  evisceration: (r) => inside(r, 0.5), amputation: (r) => maybe(r, 0.3, ev('say', between(r, 60, 160), { say: ['I feel faint.'] }), ev('worse', between(r, 200, 300))),
};
{ const h = { ev, drift, maybe, between, headInjury, inside }; for (const [id, x] of Object.entries(MORE)) if (x.plan) PLANS[id] = (r) => x.plan(r, h); }
/** Conditions that can change, for the tests and the docs. */
export const CHANGES = Object.keys(PLANS);
export function plan(id, r) { return (PLANS[id]?.(r) ?? []).flat().sort((a, b) => (a.at ?? 0) - (b.at ?? 0)); }

const DOWN = { A: 'V', V: 'P', P: 'U', U: 'U' }, UP = { U: 'P', P: 'V', V: 'A', A: 'A' };
/** Set up a patient's course. sit needs: condition, course (a plan), block (null, or how much it takes to clear). */
export function begin(p, sit) { p.cond = sit.condition; p.did = new Set(); p.time = 0; p.seed = ((sit.seed ?? 0) * 0.618) % 6.28; p.stir = sit.base?.loc === 'A' ? 0.55 : 0; p.plan = (sit.course ?? []).map((e) => ({ ...e })); p.fluid ??= 0; p.fit = 0; if (sit.block) p.block = makeBlock(sit.block.need, { mild: !!sit.block.mild }); if (sit.recovers) p.recovers = true; }
/**
 * Move time on. where: { side: they lie on their side, up: sitting or standing }. Returns what just happened, for the game to show: [{ kind, … }].
 * Nothing is ever said about it on screen; it can only be seen and heard.
 */
export function advance(p, dt, where = {}) {
  if (!p.plan) return []; const out = [], was = p.time; p.time += dt;
  for (const e of p.plan) {
    if (e.kind === 'drift') { if (p.arrest || p.time < e.from || (e.unless && p.did.has(e.unless))) continue; const o = e.key === 'volume' ? p : p.base, v = o[e.key] ?? (e.key === 'o2' ? 98 : 0), n = v + (e.per / 60) * dt; o[e.key] = e.per > 0 ? Math.max(v, Math.min(e.to, n)) : Math.min(v, Math.max(e.to, n)); continue; }
    if (e.done || p.time < e.at) continue; if (p.fit > 0 && e.kind !== 'arrest') { continue; } e.done = true;
    if ((e.unless && p.did.has(e.unless)) || (e.need && !e.need(p))) continue; const x = happen(p, e, where); if (x) out.push(x);
  }
  if (p.fit > 0) { p.fit -= dt; if (p.fit <= 0) { p.fit = 0; p.base.loc = 'P'; p.plan.push({ kind: 'better', at: p.time + 110 }, { kind: 'better', at: p.time + 330 }); out.push({ kind: 'fitEnd' }); } }
  if (p.fluid > 0 && where.side) { const b = p.fluid; p.fluid = Math.max(0, p.fluid - dt * 0.3); if (b > 0 && !p.fluid) out.push({ kind: 'drained' }); }
  void was; return out;
}
function happen(p, e, where) {
  switch (e.kind) {
    case 'vomit': { const helpless = p.arrest || p.loc === 'P' || p.loc === 'U' || (p.loc === 'V' && !where.up); if (helpless && !where.side) p.fluid = 1; p.vomited = p.time; return { kind: 'vomit', blood: !!e.blood, helpless, choking: helpless && !where.side }; }
    case 'seize': if (p.arrest) return null; p.fit = e.long ?? 55 + ((p.time * 7) % 45); p.fits = (p.fits ?? 0) + 1; p.loc = 'U'; return { kind: 'seize' };
    case 'arrest': if (p.arrest) return null; p.arrest = true; p.loc = 'U'; p.shocks = 0; p.lung = !e.shockable; return { kind: 'arrest' };
    case 'worse': if (p.arrest || p.base.loc === 'U') return null; p.base.loc = DOWN[p.base.loc]; if (e.hot) Object.assign(p.look, { hot: true, flush: 0.9, wet: 0.2, pale: 0 }); return { kind: 'worse' };
    case 'better': if (p.arrest || p.base.loc === 'A') return null; p.base.loc = UP[p.base.loc]; return { kind: 'better' };
    case 'say': return p.arrest || p.loc !== 'A' || (p.block && !p.block.mild) ? null : { kind: 'say', say: e.say[Math.floor(p.time) % e.say.length] };
    case 'severe': if (!p.block?.mild) return null; if (p.did.has('cough') && p.block.need < 17) { p.block = null; p.cleared = true; return { kind: 'cleared' }; } p.block.mild = false; return { kind: 'severe' };
    case 'sign': return p.arrest ? null : { kind: 'sign', seen: e.seen }; // something new can be seen
    case 'ease': relieve(p, e.id, e.most, e.over); return null;
  }
  return null;
}
