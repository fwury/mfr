// Conditions added from the scenario queue (docs/scenarios.md), one file for each batch. No graphics, so they can be tested in Node.
// An entry holds everything about one condition, and the rest of the game picks it up from here:
//   c: [name, spot tags, states, details], as in situations.js. More details than there: site (a point from POINTS), signs (what a hand finds), internal (bleeding inside, ml a minute), broke: 'open'
//   d: [what it was, how it happened, 911, care, more], as in debrief.js. local: a small injury where looking at that part is enough
//   plan(r, h): how it changes, as in course.js. see(v, h): what shows on them, as in visible.js. pain: five answers, as in pain.js. serious, minor: how difficulty weighs it
import { TRAUMA } from './trauma.js';
export const MORE = { ...TRAUMA };
/** Points on the body chart, on the patient's left. */
export const POINTS = {
  elbow: [0.322, 1.15, 0.0], wrist: [0.418, 1.066, 0.168], knuckles: [0.468, 1.0, 0.262], fingertip: [0.489, 0.955, 0.306], ankle: [0.2, 0.09, 0.02], midfoot: [0.2, 0.055, 0.11], toes: [0.19, 0.035, 0.18],
  kneecap: [0.158, 0.455, 0.1], scapula: [0.09, 1.28, -0.12], sternum: [0, 1.21, 0.145], jaw: [0.045, 1.46, 0.09], cheekbone: [0.052, 1.515, 0.118], nose: [0.004, 1.52, 0.155], ribs: [0.1, 1.19, 0.12], shoulder: [0.185, 1.345, 0.05], lowBack: [0.03, 1.08, -0.1],
};
export const pointAt = (name, region) => { const p = POINTS[name]; return region.endsWith('R') && region !== 'R' ? [-p[0], p[1], p[2]] : p; };
