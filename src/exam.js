// Hands-on examination: what you can do to any part of the body. No graphics, so it can be tested on its own.

/** Offered beside the dot in this order for every body part, on the number keys. Click palpates. 'item' only shows while you're holding one. */
export const ACTIONS = [
  ['look', 'Look closely'], ['expose', 'Move clothing'], ['cut', 'Cut clothing off'], ['under', 'Slide a hand underneath'],
  ['rest', 'Rest your fingers here'], ['press', 'Press firmly and hold'], ['item', 'Use an item'],
];
/** Techniques belong to a part of the body and are listed first when you look at it. Each has one letter that never changes: [id, label, key, where]. */
export const TECHNIQUES = [
  ['hold', 'Hold the head still', 'Q', 'head'], ['tilt', 'Tilt the head, lift the chin', 'Z', 'head'], ['jaw', 'Jaw thrust', 'J', 'head'], ['tap', 'Tap the shoulder and call out', 'Y', 'shoulder'],
  ['pinch', 'Pinch the shoulder muscle', 'I', 'shoulder'], ['watch', 'Watch the chest', 'V', 'chest'], ['cpr', 'Start compressions', 'U', 'chest'],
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
