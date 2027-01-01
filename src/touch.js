// Phones and tablets: whether the game is being played by touch, how the view fits around the buttons, and the words that change when there are no keys.
// The game is the same one. Only the controls, the layout and how you get around are different.

/** on: played by touch. tall: the screen is taller than it is wide. phone: a small screen. */
export const tap = { on: false, tall: false, phone: false };
const coarse = () => !!globalThis.matchMedia?.('(pointer: coarse)').matches;
/** choice: 'auto', 'touch' or 'keys'. Sets the classes the styles go by. */
export function fit(choice = 'auto') {
  const w = innerWidth, h = innerHeight; tap.on = choice === 'touch' || (choice !== 'keys' && coarse()); tap.tall = h > w; tap.phone = Math.min(w, h) < 600;
  const c = document.body.classList; c.toggle('tap', tap.on); c.toggle('upright', tap.on && tap.tall); c.toggle('sideways', tap.on && !tap.tall); c.toggle('smallscreen', tap.on && tap.phone); return tap.on;
}

/** The view is measured top to bottom, so a tall screen needs a taller one to see as much from side to side. In degrees. */
export function lens(aspect, across = 54) { return aspect >= 1 ? 62 : Math.min(88, Math.max(62, (2 * Math.atan(Math.tan((across * Math.PI) / 360) / aspect) * 180) / Math.PI)); }
/** How far to move the picture so that what you're looking at is in the middle of what isn't covered. boxes: {left, top, right, bottom} of what's on screen, named. */
export function clearOf(w, h, { guide, opts, holds, hands, belt } = {}, tall = h > w) {
  const at = (b, k, d) => (b ? b[k] : d); let l = 0, t = 0, r = w, b = h;
  if (tall) { t = at(guide, 'bottom', 0); b = Math.min(at(opts, 'top', h), at(holds, 'top', h), at(hands, 'top', h), at(belt, 'top', h)); }
  else { r = Math.min(at(opts, 'left', w), at(belt, 'left', w)); b = Math.min(at(holds, 'top', h), at(hands, 'top', h)); if (r - at(guide, 'right', 0) > w * 0.12) l = at(guide, 'right', 0); }
  if (b - t < h * 0.2) t = Math.max(0, b - h * 0.2); const cap = (v, m) => Math.round(Math.max(-m, Math.min(m, v))); return [cap((l + r) / 2 - w / 2, w * 0.17), cap((t + b) / 2 - h / 2, h * 0.17)]; // never so far that what's around it leaves the screen
}

/** Somewhere to stand back from the patient: near where you already are, clear, out of danger, and away from anyone threatening you. */
export function standBack(me, { free, risky, from, hidden }, far = [3.5, 3, 2.5]) {
  const a0 = Math.atan2(me.x, me.z); let best = null, low = Infinity;
  for (const d of far) { for (let i = 0; i < 24; i++) { const a = a0 + (i * Math.PI) / 12, x = Math.sin(a) * d, z = Math.cos(a) * d; if (!free(x, z) || risky(x, z)) continue; const turn = Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0))), c = turn + (hidden?.(x, z) ? 1.2 : 0) - (from ? 1.5 * Math.hypot(x - from.x, z - from.z) : 0); if (c < low) { low = c; best = { x, z }; } } if (best) return best; }
  return null;
}
/** Someone on a seat, or standing: where to be to see them from the front, on either side, or from behind. They face +z. */
export const AROUND = [[0.54, 0.72], [-0.54, 0.72], [-0.42, -0.72], [0.42, -0.72]];
const nearest = (me, l) => l.reduce((a, b) => (Math.hypot(b[0] - me.x, b[1] - me.z) < Math.hypot(a[0] - me.x, a[1] - me.z) ? b : a), l[0]);
/** The nearer front side, or with next, on to the next open place round them. */
export function roundThem(me, free, next) {
  const open = AROUND.filter(([x, z]) => free(x, z)), front = open.filter(([, z]) => z > 0); if (!next) return front.length ? nearest(me, front) : null;
  const at = AROUND.indexOf(nearest(me, AROUND)); for (let i = 1; i < 4; i++) { const q = AROUND[(at + i) % 4]; if (open.includes(q)) return q; } return null;
}
/** The way round to the patient's other side, past whichever end is clearer. */
export function otherSide(me, free) {
  const s = Math.sign(me.x) || 1, end = (e) => [[s * 1, e], [-s * 1, e]], ends = [1.5, -1.5].sort((a, b) => Math.abs(me.z - a) - Math.abs(me.z - b)), e = ends.find((q) => end(q).every(([x, z]) => free(x, z))) ?? ends[0];
  return [...end(e), [-s * 0.86, Math.max(-0.7, Math.min(0.7, me.z))]];
}

/* ---------- words ---------- */
const WORDS = [[/Press Esc to let go first/, 'Let go first'], [/Press Enter again/, 'Tap it again'], [/press Tab to type/, 'tap “Type instead”'], [/Press T and speak/, 'Tap “Speak”'], [/press T and speak/, 'tap Talk and speak'], [/Press T in the scene/, 'Tap Talk in the scene'],
  [/hold a click on/, 'hold a finger on'], [/the keys for it/, 'what to tap'], [/each click/g, 'each tap'], [/turning on hardware acceleration, or use Chrome or Edge/, 'closing other tabs, or a newer phone or tablet']];
/** The same sentence for someone without a keyboard. */
export const words = (t) => (tap.on && t ? WORDS.reduce((s, [a, b]) => s.replace(a, b), String(t)) : t);
const low = (t) => t[0].toLowerCase() + t.slice(1), BELT = { M: 'Move them', T: 'Talk', P: '911', N: 'Notebook' };
/** One line of the tutorial's card, or null if there's nothing to do with a finger. */
export function touchStep(k, t) {
  if (k === 'Tab') return /^Careful/.test(t) ? 'Tap “Touch: quick” to feel one small part at a time' : 'Tap “Touch: careful” to feel whole areas'; if (k === 'Mouse') return 'Tap “Look around”, or drag to turn'; if (k !== 'Click' && /^On (the|a|their|its) /.test(t)) return `Tap ${t.slice(3)}`; if (k === '1–3') return t;
  if (k === 'W A S D') return /left/.test(t) ? 'Tap “Other side”' : /big steps/.test(t) ? 'Tap “Step back”' : /together/.test(t) ? 'Hold the arrow to walk there together' : 'Tap “Go to the patient”';
  if (k === 'Click') return /^Kneel/.test(t) ? null : /^On /.test(t) ? `Tap ${t.slice(3)}` : /^Feel the/.test(t) ? `Tap ${t.slice(5)}, then tap it again to feel it` : /^Then /.test(t) ? `Then tap again to ${t.slice(5)}` : /^Go to them/.test(t) ? 'Tap them to go there' : `Tap to ${low(t)}`;
  if (/^Or /.test(t)) return t; if (k === 'B') return /equipment|bag|kit/i.test(t) ? t : `From the bag: ${low(t)}`; if (BELT[k]) return t.startsWith(BELT[k]) ? t : `${BELT[k]}: ${/^[“A-Z0-9]{2}|^“/.test(t) ? t : low(t)}`;
  if (k === 'F') return 'Hold “Speed up” while you wait'; return words(t);
}
/** How to play, in place of the list of keys. */
export const GESTURES = [['Drag', 'Look around'], ['Pinch', 'Look closer'], ['Tap a body part', 'See what you can do there'], ['Tap it again', 'Feel it with your fingers'], ['Tap a person', 'Talk to them'], ['Tap a thing', 'Go to it, and pick it up or use it'], ['Go to the patient', 'Walks you there and kneels'], ['Other side', 'Takes you round them'], ['Step back', 'Stands you up, a few steps away'], ['Look around', 'Turns you slowly, all the way round'], ['Hands on', 'Every tap feels that part straight away'], ['Speed up', 'Hold it while you wait']];
