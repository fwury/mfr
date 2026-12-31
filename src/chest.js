import { smallChest, FRONT, BACK } from './kids.js';
// What can stop AED pads from sticking, or shouldn't be under one. No graphics, so it can be tested on its own.
// From the SJA First Aid Reference Guide: dry a wet chest, remove hair, take off a medication patch, and keep pads about 2.5 cm from an implanted device.
/** Where each pad can go: name, place on the picture in percent, and place on the body chart. */
export const PAD_SPOTS = [
  ['Upper right chest', 29, 27, [-0.085, 1.285, 0.11]], ['Upper left chest', 71, 27, [0.085, 1.285, 0.11]], ['Centre of the chest', 50, 48, [0, 1.2, 0.15]],
  ['Right chest, lower down', 27, 50, [-0.1, 1.18, 0.12]], ['Lower right side', 31, 74, [-0.13, 1.1, 0.08]], ['Lower left side', 69, 74, [0.13, 1.1, 0.08]], ['Middle of the back', 50, 95, [0, 1.24, -0.12]],
];
export const PATCH = [-0.1, 1.3, 0.09], DEVICE = { L: [0.1, 1.31, 0.085], R: [-0.1, 1.31, 0.085] }, HAIR = [0, 1.235, 0.14];
const HEART = /^(mi|angina|arrest)$/, REACH = 0.075; // half a pad, and 2.5 cm
/** What this patient's chest is like: { wet, hair, patch, device: 'L' | 'R', chain: 'gold' | 'silver' }. Only adults: children are never undressed. */
export function chestFor(s, r) {
  const a = [r(), r(), r(), r(), r(), r()], heart = HEART.test(s.condition), old = s.age >= 55;
  if (s.age < 18) return {};
  return {
    ...((s.look?.soaked || (/rain|snow/.test(s.weather) && a[0] < 0.6)) && { wet: true }), ...(s.sex === 'male' && a[1] < 0.24 && { hair: true }),
    ...(heart && a[2] < 0.16 && { patch: true }), ...((heart ? old && a[3] < 0.16 : old && a[3] < 0.05) && { device: a[4] < 0.55 ? 'R' : 'L' }), ...(a[5] < (s.sex === 'female' ? 0.3 : 0.14) && { chain: a[5] < 0.09 ? 'silver' : 'gold' }),
  };
}
/** What's still in the way of a pad sticking. done: a set of 'dry', 'shave', 'peel' and 'aside'. */
export const inTheWay = (c = {}, done = new Set()) => [c.wet && !done.has('dry') && 'dry', c.hair && !done.has('shave') && 'shave', c.patch && !done.has('peel') && 'peel', c.chain && !done.has('aside') && 'aside'].filter(Boolean);
/** Would these pads fail to stick? */
export const loosePads = (c, done, pads) => inTheWay(c, done).filter((k) => k !== 'aside').some((k) => k !== 'peel' || pads.includes('Upper right chest'));
/** Is one of these pads on top of the implanted device? */
export const onDevice = (c, pads) => !!c?.device && pads.some((n) => { const p = PAD_SPOTS.find(([x]) => x === n)?.[3], d = DEVICE[c.device]; return p && Math.hypot(p[0] - d[0], p[1] - d[1]) < REACH; });
/** The usual two places, or beside a device that's in the way of one. */
export const padPlan = (c, { age, child } = {}) => smallChest(age) && !child ? [FRONT, BACK] : [c?.device === 'R' ? 'Right chest, lower down' : 'Upper right chest', 'Lower left side'];
export const PREP = { dry: ['Dry the skin', 'Dried the chest'], shave: ['Shave the hair off', 'Shaved the chest where the pads go'], peel: ['Peel off anything stuck to the skin', 'Took a patch off the chest and wiped the skin'], aside: ['Move jewellery out of the way', 'Moved a necklace out of the way'] };
