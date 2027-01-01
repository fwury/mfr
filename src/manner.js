// How a patient talks: who they are, what day it is for them, and answers that differ from person to person and call to call. No graphics, so it can be tested on its own.
// Only the wording changes here. What's medically true comes from the call.
const maker = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const IN = { winter: [11, 0, 1], spring: [3, 4], summer: [5, 6, 7], autumn: [8, 9, 10], fall: [8, 9, 10] };
const KINDS = ['calm', 'chatty', 'short', 'nervous', 'dry', 'polite'];
const TELL = { calm: 'even and matter-of-fact', chatty: 'talkative: adds one small detail of their own', short: 'a person of few words, a little gruff', nervous: 'nervous, with half-finished sentences', dry: 'dryly funny, even now', polite: 'polite and apologetic about the fuss' };
/** The day it is on this call. A named day in the occasion wins. */
export function dayOf(sit, season) {
  const r = maker((sit?.seed ?? 1) ^ 0x1d4a7), t = `${sit?.occasion ?? ''}`, named = DAYS.find((d) => t.includes(d)), pool = /weekend/.test(t) ? ['Saturday', 'Sunday'] : /weekday|school trip|school (?!night)/.test(t) ? DAYS.slice(0, 5) : sit?.event ? ['Friday', 'Saturday', 'Saturday', 'Sunday', 'Thursday'] : DAYS;
  const day = named ?? pool[Math.floor(r() * pool.length)], m = IN[season] ?? IN.summer, month = MONTHS[/Boxing Day/.test(t) ? 11 : m[Math.floor(r() * m.length)]], date = /Boxing Day/.test(t) ? 26 : 1 + Math.floor(r() * 28); return { day, month, date };
}
export function mannerOf(sit) {
  const r = maker((sit?.seed ?? 1) ^ 0x7c3e1), kind = KINDS[Math.floor(r() * KINDS.length)], foggy = /^(concussion|sugar|highSugar|heatstroke|hypothermia|seizure|aura|drunk|skull|fumes|tia|faint)$/.test(sit?.condition ?? ''); return { kind, foggy, tell: TELL[kind] + (foggy ? ', and slow to answer, as if everything takes effort' : '') };
}
const th = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const BEFORE = { Monday: 'the weekend just ended', Tuesday: 'garbage day', Wednesday: 'the middle of the week', Thursday: 'almost the weekend', Friday: 'the last day of the week', Saturday: 'no work today', Sunday: 'work tomorrow' };
const day = (d, k, kid) => (kid ? [`Um, ${d.day}?`, `It’s ${d.day}!`, `${d.day}. I think.`, d.day === 'Saturday' || d.day === 'Sunday' ? `${d.day}. There’s no school.` : `${d.day}. We had gym today.`] : {
  calm: [`It’s ${d.day}.`, `${d.day}, the ${th(d.date)}.`, `${d.day}. ${d.month} ${th(d.date)}, if you want all of it.`],
  chatty: [`${d.day}! ${BEFORE[d.day][0].toUpperCase() + BEFORE[d.day].slice(1)}.`, `${d.day}. I know because my sister always calls me on a ${d.day}.`, `It’s ${d.day}, all day. ${d.month} already, can you believe it?`],
  short: [`${d.day}.`, `${d.day}. Why?`, `The ${th(d.date)}. ${d.day}.`], nervous: [`It’s… ${d.day}? ${d.day}. Is that right? Should I not know that?`, `${d.day}. I’m sure it’s ${d.day}. Why are you asking me that?`, `Um. ${d.day}. Sorry, I can’t think. Yes, ${d.day}.`],
  dry: [`${d.day}. And not my best one.`, `${d.day}. It was going fine until about ten minutes ago.`, `It’s ${d.day}, ${d.month} ${th(d.date)}. Do I win something?`], polite: [`It’s ${d.day}, I believe. Yes, ${d.day}.`, `${d.day}, isn’t it? The ${th(d.date)}.`, `${d.day}. I’m so sorry about all this.`],
}[k]);
/** Answers to the plain questions, where nothing medical hangs on the wording. */
const SAY = {
  'Don’t move!': { any: ['Okay. I’m staying still.', 'I’m not going anywhere.', 'Okay, okay. I won’t.', 'All right. Not moving.'], nervous: ['Why? What’s wrong? Okay. Okay, I’m still.'], dry: ['Wasn’t planning to.'], short: ['Fine.'] },
  'Hi, I’m a first aider with St. John Ambulance.': { any: ['Oh, thank goodness. Hi.', 'Hi. Thanks for coming over.', 'Okay. Good. Hi.', 'Hello. I’m glad somebody came.'], nervous: ['Oh good. Is it bad? It looks bad, doesn’t it?'], dry: ['Well, that was quick. Hi.'], short: ['Hey.', 'All right.'], polite: ['Oh, hello. I’m sorry to be a bother.'] },
  'Can you hear me? Open your eyes.': { any: ['Yes, I can hear you.', 'I hear you.', 'Yeah. I’m here.', 'I’m awake.'], nervous: ['Yes! Yes, I can hear you.'], short: ['Yeah.'], dry: ['Loud and clear.'] },
  'Can I help you?': { any: ['Yes, please.', 'Please. Yes.', 'Okay. Yes.', 'Sure, go ahead.'], nervous: ['Yes. Please. I don’t know what to do.'], short: ['Yeah. Okay.'], dry: ['I was hoping you’d ask.'], polite: ['If you don’t mind. Thank you.'], chatty: ['Oh, please do. I was starting to wonder if anybody would.'] },
  'I’m going to check you over now. Tell me if anything hurts.': { any: ['Okay, go ahead.', 'All right.', 'Sure.', 'Okay. I’ll tell you.'], nervous: ['Okay. Just… be careful?'], dry: ['You’ll hear about it.'], short: ['Fine.'] },
  'Do you remember what happened?': { any: ['Yes, I remember all of it.', 'Yeah, I remember.', 'I do. It all happened pretty fast, but I remember it.'], chatty: ['Every second of it. I keep playing it over in my head.'], short: ['Yeah.'], dry: ['Unfortunately, yes.'] },
  'Any bleeding problems, black stools, or vomiting blood?': { any: ['No, nothing like that.', 'No, none of those.', 'No.'], dry: ['No. Thankfully.'], polite: ['Goodness, no.'] }, 'Any injury or surgery in the last few weeks?': { any: ['No.', 'No, nothing.', 'Not for years.'] }, 'Are you allergic to aspirin, or to pain relievers like ibuprofen?': { any: ['No, I’m fine with those.', 'No. I’ve taken them before.', 'No, they’re okay for me.'] },
  'Have you already taken any of this medicine today? How much, and when?': { any: ['No, none today.', 'No. Not yet.', 'Nothing today.'] }, 'Stay still and keep your head where it is.': { any: ['Okay.', 'I’ll try.', 'All right.', 'Not moving.'], nervous: ['Is it my neck? Okay. Okay.'] }, 'Take slow, deep breaths with me.': { any: ['Okay… okay.', 'In… and out. Okay.', 'I’m trying.'], nervous: ['I can’t… okay. Okay. I’m trying.'] },
  'Is it hard to breathe?': { any: ['No, my breathing’s fine.', 'No, I can breathe okay.', 'No, that part’s fine.'] }, 'Does your chest hurt?': { any: ['No.', 'No, not my chest.', 'No, my chest feels okay.'] }, 'I’ll keep you covered, and keep people back.': { any: ['Thank you.', 'Thanks. I’d like that.', 'Please. Everyone’s staring.'] },
};
const AGAIN = { calm: ['Same as before. ', 'Like I said, '], chatty: ['You asked me that one already! ', 'Didn’t I just say? '], short: ['Told you. ', 'Again? '], nervous: ['Did I get it wrong? ', 'You keep asking me that. '], dry: ['Testing me? ', 'Same answer. '], polite: ['I think I told you already, but ', 'As I said, '] };
const LEAD = { chatty: ['Well, ', 'Okay, so, '], nervous: ['Um… ', 'I… '], dry: ['', ''], short: ['', ''], calm: ['', ''], polite: ['Well, ', ''] };
const low = (t) => (/^(I\b|I’|[A-Z][a-z]+ (?:Park|Day)|Penicillin|Aspirin|Advil|Ventolin|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)/.test(t) ? t : t[0].toLowerCase() + t.slice(1));
/** text: the plain answer. said: how many times this same question has been answered before. base: false when it's only the stock answer, so it can be replaced. */
export function vary(sit, q, text, { said = 0, base = true, season } = {}) {
  if (!text) return text; const m = mannerOf(sit), r = maker((sit?.seed ?? 1) * 31 + q.length * 977 + q.charCodeAt(4) * 13 + said * 7919), pick = (l) => l[Math.floor(r() * l.length)]; let t = text, own = false;
  if (/what day it is/.test(q)) { t = pick(day(dayOf(sit, season), m.kind, sit?.kid || sit?.age < 12)); own = true; } else if (!base && SAY[q]) { const l = SAY[q], mine = l[m.kind]; t = pick(mine && r() < 0.6 ? mine : l.any); own = true; }
  if (sit?.age < 12) return t; if (said && /\?$/.test(q)) { const a = pick(AGAIN[m.kind]); return a + (/, $|but $/.test(a) ? low(t) : t); }
  if (m.foggy && r() < 0.5) return `${pick(['Um… ', 'Uh… give me a second. ', '… ', 'Sorry, what? Oh. '])}${t}`; if (!own && r() < 0.35) { const l = pick(LEAD[m.kind]); return l ? l + (/, $|… $/.test(l) ? low(t) : t) : t; } return t;
}
