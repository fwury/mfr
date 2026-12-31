// Trouble at the scene: an upset or violent bystander, a patient who lashes out, and dangers that start during the call. No graphics, so it can be tested on its own.
// Rules: docs/scope.md, section 3: control a danger if it's safe to, otherwise stay back and call for the right service.
import { levelOf } from './hard.js';
import { MORE } from './more/index.js';

/* ---------- what will happen ---------- */
/** Confused people can lash out when they're touched. */
const CONFUSED = new Set(['sugar', 'seizure', 'aura', 'concussion', 'skull', 'drunk', 'opioid', 'heatstroke', 'highSugar']);
const ROUGH = new Set(['assault', 'stab', 'gunshot', 'drunk']);
const RATE = { easy: 0, standard: 1, hard: 3 }, LATE = { stove: 'fire', electric: 'electric', machine: 'machine' };
/** sit: a rolled call. r: its own random numbers. Returns { angry, lash, late }, each with a time in seconds after you arrive, or null. */
export function plan(sit, r, want = {}) {
  const k = RATE[sit.difficulty] ?? 1, a = r(), b = r(), c = r(), t = 50 + r() * 150, u = 40 + r() * 110, v = 60 + r() * 140, bad = r() < (ROUGH.has(sit.condition) ? 0.8 : 0.35), h = (sit.hazards ?? []).find((x) => LATE[x]);
  const angry = want.angry !== undefined ? want.angry && { at: t, temper: want.angry } : a < (ROUGH.has(sit.condition) ? 0.13 : 0.06) * k ? { at: t, temper: bad ? 'hostile' : 'worried' } : null;
  const lash = want.lash !== undefined ? want.lash && { at: u } : (CONFUSED.has(sit.condition) || MORE[sit.condition]?.confused) && /[AV]/.test(sit.base.loc) && !sit.arrest && b < 0.13 * k ? { at: u } : null;
  const late = h && !['burn', 'smoke', 'electric', 'electricBurn', 'crush'].includes(sit.condition) && (want.late ?? c < 0.25 * k) ? { at: v, hazard: h, kind: LATE[h] } : null;
  return angry || lash || late ? { ...(angry && { angry }), ...(lash && { lash }), ...(late && { late }) } : null;
}

/* ---------- an upset or violent bystander ---------- */
const SAY = {
  worried: ['What are you doing to them?! Get off them!', 'You’re doing it wrong! Why isn’t there a real doctor here?', 'Do something! They’re dying and you’re just sitting there!'],
  hostile: ['Hey! What do you think you’re doing? Get away from them!', 'I’m warning you. Back off, right now.', 'I said back OFF!'],
  easing: ['Okay… okay. Sorry. I’m just scared.', 'Right. Sorry. I’ll stay out of your way.'], leaving: ['Whatever. I’m not sticking around for the cops.', 'Fine. You deal with it.'],
};
export const angryNow = (temper, now) => ({ temper, heat: 1, calmed: 0, t: 0, spoke: 0, police: 0, over: null, start: now });
/** Time passes. where.gap: metres between them and you. Returns what they do: { say }, { shove }, { hit }, { ease } or { leave }. */
export function seethe(a, dt, { gap = 1 } = {}) {
  if (a.over) return []; const out = []; a.t += dt; const away = gap > 3;
  if (a.temper === 'worried') a.heat += away ? 0 : dt / 75; else a.heat = Math.max(0.6, a.heat + (away ? -dt / 60 : dt / 32));
  if (a.police && a.t - a.police > 25) { a.over = 'left'; return [{ leave: true, say: SAY.leaving[Math.floor(a.start) % 2] }]; }
  if (a.temper === 'hostile' && away && a.t > 70 && a.heat < 1) { a.over = 'left'; return [{ leave: true, say: SAY.leaving[1] }]; }
  const step = Math.min(3, Math.floor(a.heat)); if (step > a.spoke) { a.spoke = step; out.push({ say: SAY[a.temper][Math.min(2, step - 1)] }); }
  if (a.heat >= 3 && !a.shoved) { a.shoved = true; if (!away) out.push({ shove: true }); }
  if (a.temper === 'hostile' && a.heat >= 4 && !away) { a.over = 'hit'; out.push({ hit: true }); }
  return out;
}
/** You spoke calmly to them, gave them something to do, or called the police where they could hear. */
export function soothe(a, how) {
  if (!a || a.over) return []; if (how === 'police') { a.police ||= a.t; return []; }
  if (a.temper === 'hostile') { a.heat = Math.max(0.8, a.heat - 0.35); return []; } // words buy time, no more
  a.calmed += how === 'job' ? 2 : 1; a.heat = Math.max(1, a.heat - 0.8); if (a.calmed >= 2) { a.over = 'calm'; return [{ ease: true, say: SAY.easing[Math.floor(a.start) % 2] }]; } return [{ say: 'Well… is it bad? Is it?' }];
}

/* ---------- a patient who lashes out ---------- */
export const LASH = ['Get off me! Get OFF!', 'Who are you?! Don’t touch me!', 'No! Leave me alone!'];
/** Holding on, or carrying on, makes it worse. Space and time make it pass. hands: you're touching them. Returns { say }, { shove }, { done }. */
export function thrash(p, dt, { hands = false } = {}) {
  if (p.done) return []; p.t = (p.t ?? 0) + dt; p.clear = hands ? 0 : (p.clear ?? 0) + dt; p.held = hands ? (p.held ?? 0) + dt : 0;
  if (p.held > 2.5) { p.held = -4; p.shoves = (p.shoves ?? 0) + 1; return [{ shove: true, say: LASH[p.shoves % 3] }]; }
  if (p.clear > (p.calm ? 14 : 28)) { p.done = true; return [{ done: true }]; } return [];
}
