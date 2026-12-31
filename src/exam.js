// Hands-on examination: what you can do to any part of the body. No graphics, so it can be tested on its own.

/** Offered beside the dot in this order for every body part, so the list itself never hints. Click palpates. */
export const ACTIONS = [
  ['look', 'Look closely'], ['expose', 'Move clothing'], ['cut', 'Cut clothing off'], ['under', 'Slide a hand underneath'],
  ['rest', 'Rest your fingers here'], ['press', 'Press firmly and hold'], ['item', 'Use an item'], ['tech', 'Techniques and positions'],
];
/** Shown on the map of the body, which is the same wherever it's opened. */
export const TECHNIQUES = [
  ['hold', 'Hold the head still'], ['tilt', 'Tilt the head, lift the chin'], ['jaw', 'Jaw thrust'], ['tap', 'Tap the shoulder and call out'],
  ['pinch', 'Pinch the shoulder muscle'], ['watch', 'Watch the chest'], ['cpr', 'Start compressions'],
];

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
