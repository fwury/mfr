// Patients under 18: what's normal for their age, whose permission counts, and which calls can happen to a child. No graphics, so it can be tested on its own.
// From the SJA First Aid Reference Guide: normal rates by age, consent from a parent or guardian (implied if none is there), 15 compressions to 2 breaths with two rescuers, and AED pads front and back.
import { STORY } from './worry.js';
const ADULT = { rr: [12, 20], hr: [60, 100], fast: 30, slow: 10 }, CHILD = { rr: [20, 30], hr: [80, 150], fast: 40, slow: 15 }, INFANT = { rr: [30, 50], hr: [120, 150], fast: 60, slow: 25 };
/** Normal breaths and beats a minute. From about 12, a body works like an adult's. */
export const normal = (age) => (!(age < 12) ? ADULT : age < 1 ? INFANT : CHILD);
export const isKid = (age) => age < 18;
/** Old enough to understand and decide for themselves. Younger, a parent or guardian decides. */
export const decides = (age) => !(age < 14);
/** Small enough for child pads, or for adult pads on the front and back. */
export const smallChest = (age) => age < 8;
/** Compressions before each 2 breaths. Two trained rescuers give a child breaths twice as often. */
export const perSet = (age, two) => (two && age < 14 ? 15 : 30);

export const isBaby = (age) => age < 1;
/** How an age is said. */
export const ageText = (age) => (age < 1 ? `${Math.round(age * 12)} months old` : `${age} years old`);
/** Adult numbers turned into this age's. */
export function vitalsFor(age, b) {
  const k = age < 1 ? [2.4, 50] : age < 6 ? [1.55, 36] : age < 12 ? [1.35, 22] : age < 15 ? [1.12, 8] : [1, 0], bp = age < 1 ? 0.7 : Math.min(1, (90 + 2 * age) / 120);
  return { ...b, rr: b.rr > 8 ? Math.min(age < 1 ? 72 : 58, Math.round(b.rr * k[0])) : b.rr, hr: b.hr > 0 ? Math.min(178, b.hr + k[1]) : b.hr, bp: Math.round(b.bp * bp) };
}
export const wellFor = (age) => { const v = vitalsFor(age, { rr: 16, hr: 84, bp: 122 }); return { ...v, temp: 37, o2: 98 }; };

/** Adult conditions that happen to children too: [ages], how often it's a child, and what they or others would say differently. */
export const KID = {
  asthma: { age: [6, 15], p: 0.3, keep: true }, anaphylaxis: { age: [5, 15], p: 0.25, keep: true, hx: 'Allergies.' }, choking: { age: [2, 10], p: 0.3 }, arrest: { age: [1, 11], p: 0.14, saw: 'They just went limp and stopped moving.' },
  wrist: { age: [5, 15], p: 0.35, story: 'I fell and put my hand out.' }, nose: { age: [4, 14], p: 0.35 }, tooth: { age: [7, 15], p: 0.3 }, concussion: { age: [7, 16], p: 0.22 }, finger: { age: [6, 15], p: 0.25 }, knee: { age: [9, 16], p: 0.2 }, ankle: { age: [8, 16], p: 0.2 },
  cut: { age: [5, 14], p: 0.22 }, burn: { age: [4, 13], p: 0.25, story: { fire: 'I tripped and touched the fire.', kitchen: 'I pulled the pot, and it spilled on me.' } }, seizure: { age: [6, 15], p: 0.18, keep: true }, drowning: { age: [3, 12], p: 0.25 },
};
/** Nowhere a child would be on their own: work sites, behind the wheel, at a bar. */
const AWAY = /^(height|electric|machine|wheel|drugs|drink|vehicle)$/;
export const suits = (place, spot) => place !== 'site' && !spot.tags.some((t) => AWAY.test(t)) && !/\b(stall|shift|work|scaffold|driving|drive|beer|bar)\b/i.test(spot.act ?? '');
/** The call as it is for a child. out: the finished situation. c: its condition. */
export function asChild(out, { story, saw, r }) {
  const k = KID[out.condition], young = !decides(out.age), them = out.sex === 'female' ? 'girl' : 'boy', f = out.facts, first = (x) => (typeof x === 'object' ? x[out.tag] ?? Object.values(x)[0] : x);
  Object.assign(out, { kid: true, ...(out.age < 3 && { mute: true }), parent: isBaby(out.age) || r() < (out.age < 6 ? 0.92 : 0.7), childPads: out.level === 'mfr' || r() < 0.5, edDrug: false, refuses: null, base: { ...out.base, ...vitalsFor(out.age, out.base) } });
  if (out.meds?.pills) { const { pills: _, ...rest } = out.meds; out.meds = rest; }
  Object.assign(f, { doing: 'Just playing.', lastMeal: 'A snack, a little while ago.', ...(isBaby(out.age) && { doing: 'Napping.', lastMeal: 'A bottle, about two hours ago.' }), ...(!k?.keep && k && { medications: 'No.', history: 'No.' }), ...(k?.keep && k.hx && { history: k.hx }), ...(k?.story && { story: first(k.story) }), ...(story && { story }) });
  out.saw = saw ?? k?.saw ?? out.saw; out.dispatch = out.level === 'mfr' ? `${isBaby(out.age) ? 'A baby' : 'A child'} needs help ${out.near}. ${young ? 'About' : 'A teenager, about'} ${ageText(out.age)}.` : r() < 0.5 ? `Help! There’s a ${isBaby(out.age) ? 'baby' : them} ${out.near}!` : `Excuse me, can you help? There’s a ${isBaby(out.age) ? 'baby' : 'child'} ${out.near}, and something’s wrong.`;
  out.says = { allergies: f.allergies === 'None that I know of.' || f.allergies === 'None.' ? 'No allergies.' : f.allergies.replace(/^My /, 'Their ').replace(/gives me/, 'gives them').replace(/\bMy\b/g, 'Their').replace(/\bmy\b/g, 'their').replace(/\bI’m\b/, 'They’re'), medications: f.medications.replace(/\bmy\b/g, 'their').replace(/^No\.$/, 'Nothing.'), history: f.history.replace(/\bI’m\b/, 'They’re').replace(/\bI\b/g, 'they').replace(/^No\.$/, 'No, they’re healthy.'), lastMeal: isBaby(out.age) ? 'A bottle, about two hours ago.' : 'A snack, about an hour ago.' };
  if (out.worry) { out.parent = true; f.when = 'Before bed.'; out.saw = STORY.saw; Object.assign(out.says, STORY.says); }
  return out;
}
/** Where the two pads go. kind: 'child' or 'adult' pads. */
export const FRONT = 'Centre of the chest', BACK = 'Middle of the back';
/** Do these pads suit someone this small? Child pads fit the usual way or front and back. Adult pads are too big to sit side by side. */
export const padsFit = (age, kind, spots) => (smallChest(age) ? kind === 'child' || (spots.includes(BACK) && spots.some((s) => s === FRONT || s === 'Upper left chest')) : kind !== 'child');
