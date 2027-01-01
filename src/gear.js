// Medical first responder equipment: how each thing behaves. No graphics, so it can be tested on its own.
// Doing something wrong is always possible. It has the effect it would really have, and nothing here says so.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- the oxygen cylinder ---------- */
/** A D cylinder: about 0.16 litres for every psi on the gauge. Nobody uses the last 200. */
export const LITRES_PER_PSI = 0.16, FULL = 2000;
export const FLOWS = [0, 1, 2, 3, 4, 6, 8, 10, 12, 15];
export const newTank = (psi = FULL) => ({ psi, open: false, tube: null, flow: 0, full: 0, on: false });
/** The gauge only shows pressure with the valve open. */
export const gauge = (o) => (o.open ? Math.max(0, o.psi) : 0);
/** Litres a minute that really come out of the tubing. */
export const delivered = (o) => (o.open && o.psi > 0 ? o.flow : 0);
/** One hands-on step. Returns null when it worked, or what gets in the way. The regulator stays on the tank for the whole shift. */
export function handle(o, what, v) {
  if (what === 'key') { o.open = !o.open; return null; }
  if (what === 'tube') { o.tube = o.tube === v ? null : v; o.full = 0; o.on = false; return null; }
  if (what === 'flow') { o.flow = v; return null; }
  if (what === 'fill') { if (o.tube !== 'nrb') return 'There’s no bag to fill.'; if (delivered(o) < 1) return 'Nothing’s coming through. The bag stays flat.'; o.full = 1; return null; }
}
/** Gas used, and the bag of a non-rebreather filling or emptying. */
export function tickTank(o, dt) {
  const f = delivered(o); if (f) o.psi -= (f * dt) / 60 / LITRES_PER_PSI; o.psi = Math.max(0, o.psi);
  if (o.on) o.full = clamp(o.full + ((f - 8.5) / 120) * dt); else if (o.tube !== 'nrb') o.full = 0;
}
/** Minutes left at the present flow, keeping the last 200 psi. */
export const minutesLeft = (o) => (o.flow ? Math.max(0, ((o.psi - 200) * LITRES_PER_PSI) / o.flow) : Infinity);

/* ---------- airways ---------- */
/** loc: A, V, P or U. how: 'turn' (tip to the palate, then rotated) or 'straight'. */
export const placeOPA = ({ loc, how }) => (loc !== 'U' ? 'gag' : how === 'straight' ? 'tongue' : 'in');
export const placeNPA = ({ loc, how, jelly }) => (loc === 'A' ? 'refused' : how === 'up' ? 'stuck' : loc === 'V' ? 'gag' : jelly ? 'in' : 'bleed');
/** Signs of facial trauma or a possible basilar skull fracture rule out a nasal airway. */
export const noNose = (sit) => /head|face/.test(sit.wound?.region ?? '') || /head|face/.test(sit.injury?.region ?? '');
/** How much of each breath gets in. mask: adult, child, infant, bvm or true. open: airway held open. aid: OPA or NPA in place. */
export function breathIn({ mask, open, aid, helper }) {
  const seal = mask === 'infant' ? 0.05 : mask === 'child' ? 0.2 : mask === 'bvm' ? (helper ? 1 : 0.8) : 1; return seal * (open ? 1 : aid ? 0.6 : 0);
}

/* ---------- tourniquets ---------- */
const ARM = ['shoulder', 'upperArm', 'forearm', 'hand'], LEG = ['thigh', 'knee', 'shin', 'foot'], base = (r) => r.replace(/[LR]$/, '');
const chain = (r) => [ARM, LEG].find((c) => c.includes(base(r))) ?? [], JOINT = /knee|shoulder|hand|foot/;
/** The tightest band at or above a part of the same limb. One over a joint can't squeeze the artery. */
export function bandAbove(bands, region) {
  const c = chain(region), i = c.indexOf(base(region)), s = region.at(-1); let t = 0;
  for (const [r, b] of Object.entries(bands ?? {})) if (r.at(-1) === s && c.includes(base(r)) && c.indexOf(base(r)) <= i && !JOINT.test(base(r))) t = Math.max(t, b.tight); return t;
}
/** Below 0.7 it only blocks the veins, so it slows little and can even add to the bleeding. */
export const bandControl = (t) => (t >= 0.7 ? 1 : t * 0.2);

/* ---------- medications ---------- */
export const spray = ({ how }) => how === 'nostril';
/** Aspirin as a first responder gives it. */
export const aspirinRight = ({ tablets, chewed }) => tablets === 2 && chewed;
export const allergicTo = (facts, what) => new RegExp(what, 'i').test(facts?.allergies ?? '');
