// The opening's timeline: every moment the picture, the sound and the captions share, in seconds. tools/opening/sound.mjs mixes the soundtrack from it, so nothing drifts apart. The script itself is in docs/opening.md.
export const LENGTH = 50;
/** Compressions: 110 a minute. */
export const BEAT = 60 / 110;
export const T = {
  lake: 0, queen: 7, aed: 18, site: 25, food: 28.5, crash: 32.45, back: 37, park: 43,
  stop: 4.6, // the beat stops, on "stops"
  rise: 9.7, kneel: 11.3, hands: 12.5, push: 13.2, // the one who moves; the first compression starts the world again
  run: 16.2, arrive: 18.6, pads: [19.9, 21], clear: 22.3, shock: 24.55, white: [24.55, 25.35],
  lean: 26.35,
  thrusts: [29.2, 29.95, 30.7], out: 30.85, breath: 31.15,
  pass: 38.3, again: 38.65, queenAgain: 39.2, takeOver: 41.1, sit: 41.7,
  gloves: [46.3, 47.2], menu: 48,
};
/** What the narrator says: id, when it starts, and the caption. */
export const SAID = [
  { id: 'nine', t: 0.9, text: 'Every nine minutes, somewhere in Canada, someone’s heart stops outside a hospital.' },
  { id: 'waits', t: 7.9, text: 'Everyone waits for somebody to do something.' },
  { id: 'somebody', t: 14.3, text: 'Somebody does.' },
  { id: 'ten', t: 17.2, text: 'Without CPR or a defibrillator, the chance of surviving drops about ten percent every minute.' },
  { id: 'coming', t: 40.5, text: 'Help is coming. But you were already there.' },
];
/** Sounds that carry meaning, written for people who can't hear them. */
export const HEARD = [[T.push, 14.2, '[The street comes back to life]'], [23.0, 24.5, '[The defibrillator charges]'], [T.breath, 32.65, '[A huge breath]'], [37.2, 38.8, '[Siren]']];
/** The filmed part, and the one with less movement. size: in bytes. tools/opening/render.mjs makes them. */
export const REEL = { url: 'assets/opening/film.mp4', size: 18859272, end: T.park }, CALM_REEL = { url: 'assets/opening/calm.mp4', size: 11805470, end: T.park };
/** When each compression starts going down. */
export const pushes = (from, to) => { const out = []; for (let i = 0; T.push + i * BEAT < to; i++) if (T.push + i * BEAT >= from - 1e-6) out.push(T.push + i * BEAT); return out; };
