// Hands-on examination: what you can do to any part of the body. No graphics, so it can be tested on its own.

/** What your hands and eyes can do, with the number each always has. Click palpates. Options that can't work on a part are left out. */
export const ACTIONS = [
  ['look', 'Look closely', '1'], ['rest', 'Rest your fingers here', '2'], ['press', 'Press firmly and hold', '3'], ['under', 'Slide a hand underneath', '4'],
  ['item', 'Use an item', '5'], ['expose', 'Move clothing', '6'], ['cut', 'Cut clothing off', '7'],
];
/** Techniques belong to a part of the body and are listed first when you look at it, on the keys beside W A S D: [id, label, key, where]. */
export const TECHNIQUES = [
  ['hold', 'Hold the head still', 'Q', 'head'], ['tilt', 'Tilt the head, lift the chin', 'E', 'head'], ['jaw', 'Jaw thrust', 'R', 'head'], ['tap', 'Tap the shoulder and call out', 'Q', 'shoulder'],
  ['pinch', 'Pinch the shoulder muscle', 'E', 'shoulder'], ['watch', 'Watch the chest', 'Q', 'chest'], ['cpr', 'Start compressions', 'E', 'chest'],
];
/** Every technique you can do to a region, whatever state the patient is in. */
export const techniquesAt = (region) => { const k = region.replace(/[LR]$/, ''), at = /^(head|face|neck)$/.test(k) ? 'head' : k; return TECHNIQUES.filter((t) => t[3] === at); };

/** The nearest named point within reach, or null. spots: [name, distance]. */
export const nearest = (spots, reach) => { const s = spots.reduce((a, b) => (b[1] < a[1] ? b : a), [null, Infinity]); return s[1] < reach ? s[0] : null; };

/** An alert patient's answer to "Which finger (or toe) am I touching?" at: { part, digit, numb, covered } or null. */
export function whichDigit(ask, at) {
  const toe = ask === 'toe';
  if (!at || at.part !== (toe ? 'foot' : 'hand')) return toe ? 'You’re not touching my toes.' : 'You’re not touching my fingers.';
  if (toe && at.covered) return 'I can’t tell through my shoe.';
  if (at.numb) return 'I… can’t tell. It’s tingling.';
  return at.digit ? `My ${at.digit}.` : toe ? 'That’s my foot, not a toe.' : 'That’s my hand, not a finger.';
}
