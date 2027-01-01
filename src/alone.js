// A short drill: you're the one choking, and nobody is beside you. The SJA guide's steps for choking alone. No graphics.
/** Everything you can do. The same list, in the same order, every time. */
export const DOES = [
  ['cough', 'Try to cough it out'], ['drink', 'Take a drink of water'], ['wave', 'Wave and bang on something, so people notice'], ['fist', 'Fist just above your bellybutton, other hand over it'], ['chair', 'Bend over the back of a chair, its edge just above your hips'],
  ['low', 'Fist on your breastbone, other hand over it'], ['washroom', 'Go to the washroom, away from people'], ['lie', 'Lie down and rest'],
];
export const LIMIT = 100;
export function createAlone(r = Math.random) { return { t: 0, need: 5 + Math.floor(r() * 5), firm: 0, pushes: 0, at: null, first: null, waved: null, coughed: false, bad: [], over: null, last: '', saw: false }; }
/** Do one of the things above. Returns what you notice. */
export function does(a, id) {
  if (a.over) return ''; const say = (t) => (a.last = t);
  if (id === 'cough') { a.coughed = true; return say('Nothing comes out. No air, no sound.'); }
  if (id === 'drink') { a.bad.push(id); a.t += 6; return say('The water won’t go down. It runs back out.'); }
  if (id === 'wave') { a.waved ??= a.t; return say('You bang on the table. Someone far away looks up.'); }
  if (id === 'washroom') { a.bad.push(id); a.t += 10; a.at = null; return say('The door closes behind you. Nobody can see you now.'); }
  if (id === 'lie') { a.bad.push(id); a.t += 10; a.at = null; return say('You still can’t breathe.'); }
  a.at = id; return say({ fist: 'Your fist is in place.', chair: 'The edge is in place.', low: 'Your fist is against the bone.' }[id]);
}
/** One thrust, inward and upward, wherever your hands or the chair are. */
export function thrust(a) {
  if (a.over || !a.at) return ''; a.pushes++; if (a.at === 'low') return (a.last = 'It hurts, and nothing moves.');
  a.first ??= a.t; a.firm += a.at === 'chair' ? 1.5 : 1; if (a.firm >= a.need) { a.over = 'clear'; return (a.last = 'Something shoots out. Air!'); }
  return (a.last = a.firm > a.need / 2 ? 'Something shifted.' : 'A little air is forced up.');
}
export function tick(a, dt) { if (a.over) return; a.t += dt; if (a.t >= LIMIT) a.over = 'out'; }
/** How dark things have become, 0 to 1. */
export const fading = (a) => (a.over === 'clear' ? 0 : Math.min(1, Math.max(0, (a.t - 12) / (LIMIT - 12))));
export const marks = (a) => [
  ['Tried to cough first', 'Coughing is the strongest way to clear it, if you still can.', a.coughed],
  ['Got people’s attention', 'If you pass out, someone has to know.', a.waved !== null && a.waved < 40],
  ['Gave yourself abdominal thrusts within 30 seconds', 'Your fist, or a solid edge, just above the bellybutton or hips. Push inward and upward.', a.first !== null && a.first <= 30],
  ['Kept to what works', 'Water can’t get past, pushing on the breastbone does little, and going off alone means nobody can help.', !a.bad.length && !(a.pushes && a.first === null)],
  ['Cleared it', 'Keep going until it’s out, or you can cough or breathe.', a.over === 'clear'],
];
