// The opening's timeline: every moment the picture, the sound and the captions share, in seconds. tools/opening/sound.mjs mixes the soundtrack from it, so nothing drifts apart. The script itself is in docs/opening.md.
export const LENGTH = 53;
/** Compressions: 110 a minute. */
export const BEAT = 60 / 110;
export const T = {
  lake: 0, queen: 7, aed: 18, site: 25, food: 29, crash: 35, back: 40, park: 46,
  stop: 4.6, // the beat stops, on "stops"
  rise: 9.7, kneel: 11.3, hands: 12.5, push: 13.2, // the one who moves; the first compression starts the world again
  run: 16.2, arrive: 18.6, pads: [19.9, 21], clear: 22.3, shock: 24.55, white: [24.55, 25.35],
  press: 25.65, lean: 26.85, // she says it, then does it
  blows: [29.75, 30.5], thrusts: [31.75, 32.5, 33.25], out: 33.4, breath: 33.7,
  name: 36.5,
  pass: 41.3, queenAgain: 42.2, over: 42.35, takeOver: 44.1, sit: 44.7,
  gloves: [49.3, 50.2], needs: 50.5, menu: 51,
};
/** What is said: id, when it starts, and the caption. who: for the caption, when it isn't the narrator. */
export const SAID = [
  { id: 'nine', t: 0.9, text: 'Every nine minutes, somewhere in Canada, someone’s heart stops outside a hospital.' },
  { id: 'waits', t: 7.9, text: 'Everyone waits for somebody to do something.' },
  { id: 'somebody', t: 14.3, text: 'Somebody does.' },
  { id: 'ten', t: 17.2, text: 'Without CPR or a defibrillator, the chance of surviving drops about ten percent every minute.' },
  { id: 'press', t: T.press, text: 'This is gonna hurt.', who: 'First aider' },
  { id: 'name', t: T.name, text: 'What’s your name?', who: 'First aider' },
  { id: 'over', t: T.over, text: 'Over here!', who: 'Bystander' },
  { id: 'coming', t: 43.5, text: 'Help is coming. But you were already there.' },
  { id: 'needs', t: T.needs, text: 'Someone needs first aid.' },
];
/** Sounds that carry meaning, written for people who can't hear them. */
export const HEARD = [[T.push, 14.2, '[The street comes back to life]'], [23.0, 24.5, '[The defibrillator charges]'], [T.breath, 35.2, '[A huge breath]'], [40.2, 41.8, '[Siren]']];
/** When each compression starts going down. */
export const pushes = (from, to) => { const out = []; for (let i = 0; T.push + i * BEAT < to; i++) if (T.push + i * BEAT >= from - 1e-6) out.push(T.push + i * BEAT); return out; };
