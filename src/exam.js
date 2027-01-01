// Hands-on examination: what you can do to any part of the body. No graphics, so it can be tested on its own.

/** What your hands and eyes can do, with the key each always has. Click palpates. Options that can't work on a part are left out, and nothing else changes. */
export const ACTIONS = [
  ['look', 'Look closely', '1'], ['rest', 'Rest your fingers here', '2'], ['press', 'Press firmly and hold', '3'], ['under', 'Slide a hand underneath', '4'],
  ['item', 'Use an item', '5'], ['expose', 'Move clothing', '6'], ['cut', 'Cut clothing off', '7'],
];
/** Techniques, on letter keys, listed first on the part of the body they belong to. */
export const TECHNIQUES = [
  ['skin', 'Feel the forehead', 'Z', 'head face'],
  ['hold', 'Hold the head still', 'Q', 'head face neck'], ['tilt', 'Tilt the head, lift the chin', 'E', 'head face neck'], ['jaw', 'Jaw thrust', 'R', 'head face neck'],
  ['tap', 'Tap the shoulder and call out', 'Q', 'shoulder'], ['pinch', 'Pinch the shoulder muscle', 'E', 'shoulder'],
  ['watch', 'Watch the chest', 'Q', 'chest'], ['cpr', 'Start compressions', 'E', 'chest'], ['prep', 'Get the skin ready for pads', 'R', 'chest'],
  ['blows', 'Back blows', 'V', 'shoulder back'], ['belly', 'Abdominal thrusts', 'V', 'abdomen'], ['thrust', 'Chest thrusts', 'V', 'chest'], ['nail', 'Press a fingernail and watch the colour', 'Q', 'hand'], ['digit', 'Squeeze a finger and ask which one', 'E', 'hand'], ['nail', 'Press a toenail and watch the colour', 'Q', 'foot'], ['digit', 'Squeeze a toe and ask which one', 'E', 'foot'],
  ['rings', 'Take off rings and watch', 'V', 'hand'], ['nose', 'Pinch the nose', 'V', 'head face neck'],
];
export const techniquesFor = (part) => TECHNIQUES.filter((t) => t[3].split(' ').includes(part));

/** The nearest named point within reach, or null. spots: [name, distance]. */
export const nearest = (spots, reach) => { const s = spots.reduce((a, b) => (b[1] < a[1] ? b : a), [null, Infinity]); return s[1] < reach ? s[0] : null; };

/** An alert patient's answer to being asked which finger or toe you're touching. at: { part, digit, numb, covered } or null. */
export function whichDigit(ask, at) {
  const toe = ask === 'toe';
  if (!at || at.part !== (toe ? 'foot' : 'hand')) return toe ? 'You’re not touching my toes.' : 'You’re not touching my fingers.';
  if (toe && at.covered) return 'I can’t tell through my shoe.';
  if (at.numb) return 'I… can’t tell. It’s tingling.';
  return at.digit ? `My ${at.digit}.` : toe ? 'That’s my foot, not a toe.' : 'That’s my hand, not a finger.';
}
