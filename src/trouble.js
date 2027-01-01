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
  const angry = want.angry !== undefined ? want.angry && { at: t, temper: want.angry, ...(want.deaf && { deaf: true }) } : a < (ROUGH.has(sit.condition) ? 0.13 : 0.06) * k ? { at: t, temper: bad ? 'hostile' : 'worried' } : null;
  const lash = want.lash !== undefined ? want.lash && { at: u } : (CONFUSED.has(sit.condition) || MORE[sit.condition]?.confused) && /[AV]/.test(sit.base.loc) && !sit.arrest && b < 0.13 * k ? { at: u } : null;
  const late = h && !['burn', 'smoke', 'electric', 'electricBurn', 'crush'].includes(sit.condition) && (want.late ?? c < 0.25 * k) ? { at: v, hazard: h, kind: LATE[h] } : null;
  if (angry?.temper === 'hostile' && want.deaf === undefined && r() < 0.18) angry.deaf = true; // a few can't be reached by anything you say
  return angry || lash || late ? { ...(angry && { angry }), ...(lash && { lash }), ...(late && { late }) } : null;
}

/* ---------- an upset or violent bystander ---------- */
const SAY = {
  worried: ['What are you doing to them?! Get off them!', 'You’re doing it wrong! Why isn’t there a real doctor here?', 'Do something! They’re dying and you’re just sitting there!'],
  hostile: ['Hey! What do you think you’re doing? Get away from them!', 'I’m warning you. Back off, right now.', 'I said back OFF!'],
  easing: ['Okay… okay. Sorry. I’m just scared.', 'Right. Sorry. I’ll stay out of your way.'], backing: ['…Fine. All right. Just help them, okay?', 'Yeah. Okay. Sorry. I’ll be over there.', 'All right, all right. I hear you. I’m going.'], hearing: ['Yeah? Then why are they still on the ground?', 'I don’t know you. How do I know you know what you’re doing?', 'I’m just… nobody’s telling me anything!'], stung: ['What did you just say to me?!', 'Oh, you want to go? Is that it?', 'Don’t you tell me what to do!'], wall: ['Save it. I don’t care.', 'Blah, blah, blah. Get lost.'], leaving: ['Whatever. I’m not sticking around for the cops.', 'Fine. You deal with it.'],
};
/** What in someone's words settles an angry person, or winds them up. In the order they were said, at most two at once: nobody takes in a speech. */
const TONE = [['ack', /\b(upset|scared|frightened|worried|angry|frustrat\w+|stress\w*|hard (for|on) you|understand|i hear you|i get (it|that|why|how)|makes sense|i know (it|this|that|how)|must be|i’d be|you care|sorry)\b/], ['who', /\b(first aid\w*|first responder|medical responder|st\.? ?john|i’m trained|my name(’s| is)|i’m here to help)\b/], ['why', /\b(i’m (just |only )?(helping|checking|looking after|taking care|trying to help|treating|making sure)|we’re (just |only )?(helping|checking|looking after|taking care|trying to help|treating)|help is (on|coming)|ambulance|paramedics|so (i|we) can|here’s what|what i’m doing|i need (to|a bit|some) )/], ['ask', /\b(what’s your name|can you tell me|what happened|do you know (them|him|her)|are you (okay|all right|with them|family|a friend)|what’s (going on|wrong|worrying)|talk to me)\b/], ['room', /\b((would|could|can|will) you|please|do you mind|if you)\b.{0,60}\b(stand|step|wait|move|give|back|over there|space|room|help|keep|watch|hold|get|call)\b|\bstay where you can see\b/]];
const STING = /\b(shut up|calm down|get lost|piss|f[u*]ck\w*|idiot|stupid|moron|crazy|asshole|back (the hell )?off|get (the hell |away|back|out)|leave me alone|or else|make me|don’t (you )?(touch|come|be)|you’re (making|being|acting|in the way|drunk)|not your business|none of your business|what’s your problem)\b|\bi(’m going to|’ll| will) (call|get) the (cops|police)\b/;
export function tone(said) {
  const t = said.toLowerCase().replace(/'/g, '’'), sting = STING.test(t) && !/\bplease\b/.test(t); if (sting) return ['sting']; return TONE.map(([k, re]) => [k, t.search(re)]).filter((x) => x[1] >= 0).sort((a, b) => a[1] - b[1]).slice(0, 2).map((x) => x[0]);
}
export const angryNow = (temper, now, deaf) => ({ temper, deaf: !!deaf, heard: [], heat: 1, calmed: 0, t: 0, spoke: 0, police: 0, over: null, start: now });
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
export function soothe(a, how, n = a?.heard?.length ?? 0) {
  if (!a || a.over) return []; if (how === 'police') { a.police ||= a.t; return []; }
  const line = (l) => SAY[l][Math.floor(a.start + n) % SAY[l].length];
  if (how === 'sting') { a.heat += a.temper === 'hostile' ? 0.9 : 0.5; a.calmed = Math.max(0, a.calmed - 1); return [{ say: line(a.temper === 'hostile' ? 'stung' : 'worried') }]; }
  if (a.temper === 'hostile') { // the right words, each one something new, bring most people down. Saying the same thing again only buys time
    const kinds = [how].flat().map((k) => (k === 'calm' ? 'ack' : k)), fresh = kinds.filter((k) => !a.heard.includes(k)); a.heard.push(...fresh); a.heat = Math.max(0.7, a.heat - (fresh.length && !a.deaf ? 0.7 : 0.3));
    if (a.deaf) return fresh.length ? [{ say: line('wall') }] : []; if (a.heard.length >= 4 || (a.heard.length >= 3 && a.heat < 1.6)) { a.over = 'calm'; a.talked = true; return [{ ease: true, say: line('backing') }]; } return fresh.length ? [{ say: line('hearing') }] : [];
  }
  if (Array.isArray(how)) how = how.length > 1 ? 'both' : 'calm';
  a.calmed += how === 'job' || how === 'both' ? 2 : 1; a.heat = Math.max(1, a.heat - 0.8); if (a.calmed >= 2) { a.over = 'calm'; return [{ ease: true, say: SAY.easing[Math.floor(a.start) % 2] }]; } return [{ say: 'Well… is it bad? Is it?' }];
}

/* ---------- a patient who lashes out ---------- */
export const LASH = ['Get off me! Get OFF!', 'Who are you?! Don’t touch me!', 'No! Leave me alone!'];
/** Holding on, or carrying on, makes it worse. Space and time make it pass. hands: you're touching them. Returns { say }, { shove }, { done }. */
export function thrash(p, dt, { hands = false } = {}) {
  if (p.done) return []; p.t = (p.t ?? 0) + dt; p.clear = hands ? 0 : (p.clear ?? 0) + dt; p.held = hands ? (p.held ?? 0) + dt : 0;
  if (p.held > 2.5) { p.held = -4; p.shoves = (p.shoves ?? 0) + 1; return [{ shove: true, say: LASH[p.shoves % 3] }]; }
  if (p.clear > (p.calm ? 14 : 28)) { p.done = true; return [{ done: true }]; } return [];
}
