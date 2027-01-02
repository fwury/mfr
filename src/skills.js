// People skills: now and then, a call where the people are the hard part. Which ones there are, how often each comes up, and what each does. No graphics, so it can be tested on its own.
// Rules: docs/scope.md, section 3 (consent, bystanders and communication barriers). Nothing on screen ever says that a call is one of these.
// A skill changes how you get through to someone, never what's medically wrong, except that the two about abuse choose the story that goes with the injury.

/** rate: one call in this many, while it's on. Each has its own share, so turning one on never makes another more or less common. on: on unless it's turned off. */
export const SKILLS = [
  { id: 'crowd', name: 'Crowds', note: 'A few people gather and get in your way.', rate: 30, on: true },
  { id: 'upset', name: 'Upset bystanders and relatives', note: 'Someone is frightened, and takes it out on you.', rate: 30, on: true },
  { id: 'film', name: 'People filming', note: 'Someone records the patient.', rate: 40, on: true },
  { id: 'language', name: 'Doesn’t speak English', note: 'Use a translation app, someone who speaks the language, 911’s interpreter, or your hands.', rate: 50 },
  { id: 'dementia', name: 'Dementia', note: 'Older patients only.', rate: 60 },
  { id: 'violence', name: 'Violent bystanders and patients', note: 'Anger, threats and shoving. Confusion from an illness or injury is part of the game anyway.', rate: 75 },
  { id: 'deaf', name: 'Deaf or hard of hearing', note: 'They may not hear a word you say.', rate: 75 },
  { id: 'disability', name: 'Developmental disability', note: 'Adults who need things explained another way.', rate: 100 },
  { id: 'blind', name: 'Blind or low vision', note: 'They can’t see who you are, or what you’re about to do.', rate: 120 },
  { id: 'speech', name: 'Can’t speak', note: 'They understand you, but have no voice.', rate: 120 },
  { id: 'abuse', name: 'Possible abuse', note: 'An injury whose story may or may not add up. Nothing is ever shown.', rate: 150 },
];
export const SKILL = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
export const fresh = () => ({ all: true, ...Object.fromEntries(SKILLS.map((s) => [s.id, !!s.on])) });
/** The ones that can come up, with the main switch taken into account. */
export const active = (set) => { const s = { ...fresh(), ...set }; return s.all === false ? {} : Object.fromEntries(SKILLS.filter((x) => s[x.id]).map((x) => [x.id, true])); };
/** One line for the menu. */
export function summary(set) { const a = SKILLS.filter((s) => active(set)[s.id]); return a.length ? `${a.length === SKILLS.length ? 'All' : a.length} on, about 1 call in ${Math.round(1 / a.reduce((n, s) => n + 1 / s.rate, 0))}` : 'Off'; }

const maker = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Which skill this call is about, or null. on: { id: true }. Every skill owns a fixed slice of the same throw, so there's never more than one. */
export function choose(seed, on = {}) { let u = maker(seed ^ 0x5b1a7)(); for (const s of SKILLS) { u -= 1 / s.rate; if (u < 0) return on[s.id] ? s.id : null; } return null; }

/* ---------- which calls each one suits ---------- */
const BUSY = (s) => s.trap || s.leak || s.load || s.solid || s.casualties, FOGGY = /^(concussion|sugar|highSugar|heatstroke|hypothermia|seizure|aura|absence|focalSeizure|drunk|skull|icp|fumes|stroke|tia|opioid|stimulants|edible|alcohol|eclampsia)$/, VOICELESS = /^(choking|infantChoke|jaw|helmetAirway)$/;
const PACK = (s) => /^(miscarriage|lateBleed|eclampsia|labour|birth|distress|overwork|darkThoughts|confused)$/.test(s.condition), HOME = (s) => /home|condo/.test(s.place);
/** Awake, grown up, able to hold a conversation, and with enough time to have one. */
const able = (s) => s.base.loc === 'A' && !s.arrest && !s.mute && !s.block && !BUSY(s) && !PACK(s) && s.age >= 18 && !FOGGY.test(s.condition) && !VOICELESS.test(s.condition) && !(s.wound?.rate >= 150) && !(s.base.rr < 9);
/** Injuries that happen in ordinary ways and could also be someone's doing. No burns, no weapons. */
export const DOUBT = new Set('wrist colles humerus elbow shoulder ribs cheek noseBreak bruising handBreak'.split(' '));
const SUITS = {
  crowd: (s) => !BUSY(s) && !PACK(s) && !s.worry && !HOME(s) && !(s.hazards ?? []).some((h) => h !== 'stove'),
  upset: (s) => !BUSY(s) && !PACK(s) && !s.worry, film: (s) => !BUSY(s) && !PACK(s) && !s.worry && !HOME(s) && !(s.parent && /streetcar/.test(s.place)),
  violence: (s) => !BUSY(s) && !PACK(s) && !s.kid && !s.worry, language: able, deaf: able, blind: able, speech: able,
  disability: (s) => able(s) && s.age <= 64, dementia: (s) => able(s) && s.age >= 65,
  abuse: (s) => (s.worry ? true : s.kid ? /^(wrist|colles|humerus|elbow)$/.test(s.condition) && s.age >= 4 && s.age <= 8 && !!s.parent && !BUSY(s) : able(s) && DOUBT.has(s.condition) && !(s.also ?? []).length),
};
export const suits = (id, sit) => !!SUITS[id]?.(sit);
/** What to ask roll() for, so that it gives a call this can happen on. r: random numbers. */
export function wants(id, want, r) {
  if (id === 'abuse') { const child = r() < 0.2; return child ? { ...want, condition: r() < 0.5 ? 'doubtful' : 'wrist', kid: true, refuses: null } : { ...want, condition: [...DOUBT][Math.floor(r() * DOUBT.size)], adult: true, kid: false, also: [], refuses: null }; }
  return /^(crowd|upset|film)$/.test(id) ? want : { ...want, adult: true, refuses: id === 'violence' ? want.refuses : null, ...(id === 'dementia' && { age: want.age ?? 66 + Math.floor(r() * 25) }) };
}

/* ---------- the people ---------- */
/** About six of the languages spoken most in Toronto after English. look: whose family names and looks fit. */
export const LANG = {
  es: { name: 'Spanish', tag: 'es', look: 'latin', none: 'No hablo inglés.', lost: 'Perdón, no entiendo.', yes: 'Sí.', no: 'No.', help: 'Por favor, ayúdeme.', sore: 'Me duele aquí.' },
  pt: { name: 'Portuguese', tag: 'pt', look: 'european', none: 'Não falo inglês.', lost: 'Desculpe, não percebo.', yes: 'Sim.', no: 'Não.', help: 'Por favor, ajude-me.', sore: 'Dói-me aqui.' },
  zh: { name: 'Mandarin', tag: 'zh-CN', look: 'asian', none: '我不会说英语。', lost: '对不起，我听不懂。', yes: '对。', no: '没有。', help: '请帮帮我。', sore: '这里疼。' },
  pa: { name: 'Punjabi', tag: 'pa', look: 'southasian', none: 'ਮੈਨੂੰ ਅੰਗਰੇਜ਼ੀ ਨਹੀਂ ਆਉਂਦੀ।', lost: 'ਮੈਨੂੰ ਸਮਝ ਨਹੀਂ ਆਈ।', yes: 'ਹਾਂ ਜੀ।', no: 'ਨਹੀਂ ਜੀ।', help: 'ਮੇਰੀ ਮਦਦ ਕਰੋ ਜੀ।', sore: 'ਇੱਥੇ ਦਰਦ ਹੁੰਦਾ ਹੈ।' },
  tl: { name: 'Tagalog', tag: 'fil', look: 'asian', none: 'Hindi po ako marunong mag-Ingles.', lost: 'Pasensya na po, hindi ko maintindihan.', yes: 'Opo.', no: 'Hindi po.', help: 'Tulungan n’yo po ako.', sore: 'Masakit po dito.' },
  ar: { name: 'Arabic', tag: 'ar', look: 'mideast', none: 'لا أتكلم الإنجليزية.', lost: 'آسف، لا أفهم.', yes: 'نعم.', no: 'لا.', help: 'ساعدني من فضلك.', sore: 'يؤلمني هنا.' },
};
const pick = (r, l) => l[Math.floor(r() * l.length)], own = (s) => (s === 'female' ? 'She' : 'He'), low = (t) => t[0].toLowerCase() + t.slice(1), obj = (s) => (s === 'female' ? 'her' : 'him');
/** Someone who knows an adult patient: what they are to them, and about how old. */
function relative(sit, r, kinds) {
  const rel = pick(r, kinds), a = sit.age, sex = { mom: 'female', sister: 'female', daughter: 'female', wife: 'female', dad: 'male', brother: 'male', son: 'male', husband: 'male' }[rel] ?? (r() < 0.5 ? 'female' : 'male'), to = { daughter: -28, son: -28, mom: 27, dad: 28 }[rel] ?? 0;
  return { rel, sex, age: Math.max(18, Math.min(88, a + to + Math.round(r() * 8 - 4))), says: { allergies: sit.facts.allergies, medications: sit.facts.medications, history: sit.facts.history, lastMeal: sit.facts.lastMeal } };
}
/** What they call the patient: "my mom", "my brother", "the woman I support". */
export function calls(k, sex) { const f = sex === 'female', w = { daughter: f ? 'my mom' : 'my dad', son: f ? 'my mom' : 'my dad', mom: f ? 'my daughter' : 'my son', dad: f ? 'my daughter' : 'my son', sister: f ? 'my sister' : 'my brother', brother: f ? 'my sister' : 'my brother', wife: 'my husband', husband: 'my wife', partner: f ? 'my girlfriend' : 'my boyfriend', worker: 'someone I support' }[k.rel]; return w ?? 'a friend'; }
/** Add a skill to a call that suits it. Changes sit in place and returns it. */
export function add(sit, id, want = {}) {
  const r = maker(sit.seed ^ 0x3e91b), w = want.skills ?? {}, k = { id }; sit.skill = k; const calm = () => { sit.refuses = null; if (sit.trouble) { delete sit.trouble.lash; delete sit.trouble.angry; } };
  const spouse = sit.sex === 'female' ? 'husband' : 'wife';
  if (id === 'upset') { const at = 15 + r() * 60; if (!sit.kid && (w.kin ?? r() < 0.6)) k.kin = relative(sit, r, sit.age > 55 ? [spouse, 'daughter', 'son'] : [spouse, 'sister', 'brother']); sit.trouble = { ...sit.trouble, angry: { at, temper: 'worried' } }; }
  if (id === 'violence') { const them = w.patient ?? (able(sit) && sit.age < 65 && r() < 0.45), at = (them ? 12 : 30) + r() * 60; if (them) { calm(); k.them = true; k.at = at; } else sit.trouble = { ...sit.trouble, angry: { at, temper: 'hostile', ...((w.deaf ?? r() < 0.18) && { deaf: true }) } }; }
  if (id === 'language') { calm(); k.lang = LANG[w.lang] ? w.lang : pick(r, Object.keys(LANG)); k.friend = w.friend ?? r() < 0.5; }
  if (id === 'deaf') { calm(); k.hard = w.hard ?? r() < 0.5; }
  if (id === 'blind') { calm(); k.cane = w.cane ?? r() < 0.7; }
  if (id === 'speech') { calm(); k.why = pick(r, ['throat', 'always']); if (w.kin ?? r() < 0.5) k.kin = relative(sit, r, [spouse, 'sister', 'brother']); }
  if (id === 'dementia') { calm(); k.kin = relative(sit, r, ['daughter', 'son', spouse]); k.year = 1955 + Math.floor(r() * 20); }
  if (id === 'disability') { calm(); k.kin = relative(sit, r, sit.age < 40 ? ['mom', 'dad', 'sister', 'brother', 'worker'] : ['sister', 'brother', 'worker', 'worker']); }
  if (id === 'abuse') doubt(sit, k, r, w, calm);
  if (k.kin?.says && /^(dementia)$/.test(id)) { sit.saw = 'I only turned around for a second. Then I saw this.'; if (/^(No|Nothing)\b/.test(sit.facts.medications)) k.kin.says.medications = `${own(sit.sex)} takes donepezil, every night. Nothing else.`; k.kin.says.history = `Dementia, for a few years now. ${/^(No\b|Nothing)/.test(sit.facts.history) ? 'Otherwise healthy.' : sit.facts.history}`; sit.facts.medications = k.kin.says.medications; sit.facts.history = k.kin.says.history; }
  return sit;
}

/* ---------- an injury that may not fit its story ---------- */
// Half of these are nothing but an accident, and look the same at first. What tells them apart is what people say, and who is listening when they say it.
function doubt(sit, k, r, w, calm) {
  if (sit.worry) { k.real = true; k.child = true; return; } if (sit.kid) { k.real = false; k.child = true; return; } calm();
  k.real = w.real ?? r() < 0.5; const old = sit.age >= 65; k.kin = relative(sit, r, old ? ['daughter', 'son'] : [sit.sex === 'female' ? 'husband' : 'wife', 'partner']); const f = sit.facts, s = own(sit.sex), side = /R$/.test(sit.injury?.region ?? '') ? 'L' : 'R';
  sit.also = [{ injury: { region: 'upperArm' + side, kind: 'bruise' } }];
  if (k.real) { f.story = 'I fell. On the stairs. I’m just clumsy.'; f.when = 'Last night. It’s fine, really.'; f.hit = 'No. I told you, I fell.'; sit.saw = `${s} walked into a door. ${s}’s always doing things like this.`; k.truth = old ? 'They grab me when I’m too slow. Last night they threw me down.' : 'They got angry, and threw me down. It isn’t the first time.'; }
  else { f.story = 'I tripped over the last step. I wasn’t looking where I was going.'; f.when = 'Ten minutes ago, maybe.'; f.hit = 'No. I landed on this side.'; sit.saw = `${s} missed the last step, right in front of me. There was nothing I could do.`; k.truth = 'No! Nothing like that. I really did miss the step. The bruise is from moving a couch on the weekend.'; }
}

/* ---------- getting through to them ---------- */
/** What has been set up so far. app: the language the phone is set to. friend: who is interpreting. phone: 911's interpreter is on the line. write: what you say is shown on your phone. pen: they have your notebook. yesno: a sign for yes and no is agreed. face: they can see your face. */
export const ways = () => ({ app: null, friend: null, phone: false, write: false, pen: false, yesno: false, face: false, exact: false, told: -99, tries: 0, garbled: 0, long: 0, lost: 0 });
const count = (t) => `${t}`.trim().split(/\s+/).length;
/** Too much for a translation app: long sentences, or words it gets wrong. */
export const garbles = (t) => count(t) > 13 || /erectile|hypertension|ibuprofen|pulmonary|contraction|anaphyl|hypogly|cardiac|St\. John|bleeding problems/i.test(t);
/** More than one thing at once, which is hard to follow for someone with dementia or a developmental disability. */
export const tooMuch = (t) => count(t) > 16 || (`${t}`.match(/\?/g) ?? []).length > 1 || (count(t) > 9 && /\?/.test(t) && /\b(and|or)\b.*\b(what|when|where|how|did|do|are|have)\b/i.test(t));
/** Do your words reach them? { ok, via } or { ok: false, why }. */
export function reaches(sit, W, said) {
  const k = sit?.skill; if (!k || !W) return { ok: true };
  if (k.id === 'language') { if (W.phone) return { ok: true, via: 'phone' }; if (W.friend) return { ok: true, via: 'friend' }; if (!W.app) return { ok: false, why: 'english' }; return W.app !== k.lang ? { ok: false, why: 'wrong' } : garbles(said) ? { ok: false, why: 'garbled' } : { ok: true, via: 'app' }; }
  if (k.id === 'deaf') return W.write ? { ok: true, via: 'write' } : k.hard && W.face && count(said) <= 9 ? { ok: true, via: 'lips' } : { ok: false, why: W.face ? 'missed' : 'unheard' };
  return { ok: true };
}
/** Words that are plainly yes or no. */
export const yesNo = (t) => (/^(um,? |uh,? |well,? )?(yes|yeah|yep|sure|ok|okay|please|i do|i can|i am|all right|i hear)\b/i.test(t) ? 'yes' : /^(um,? |uh,? |well,? )?(no|none|nope|nothing|not|never|nowhere)\b/i.test(t) ? 'no' : null);
const SHORT = [[/hurt|pain|sore/i, 'it hurts a bit'], [/chest|breath/i, 'it’s nothing, just tired']];
/** How an answer comes back. said: what you asked. Returns { mime: what they do, nod, lang: words in their own language, say: what you hear in English, by: who says it, after: seconds later }. */
export function answers(sit, W, text, { said = '', id } = {}) {
  const k = sit.skill, yn = yesNo(text), who = own(sit.sex);
  if (k.id === 'language') {
    const L = LANG[k.lang], t = yn ? L[yn] : /hurt|sore|pain/i.test(text) ? L.sore : null, back = W.phone ? { by: '911', say: `“${text}”` } : W.friend ? { by: 'friend', say: W.exact || yn && count(text) < 4 || !/^(sample[SAMPLE]|pain|painS|moi|when|breathQ)$/.test(id ?? '') ? `${who} says, “${text}”` : `${who} says ${SHORT.find(([re]) => re.test(text))?.[1] ?? (/^sample[AMP]$/.test(id) ? 'no, nothing important' : 'it’s not so bad')}.` } : { by: 'app', say: text };
    return { lang: t, nod: yn, ...back, after: W.friend ? 2.2 : W.phone ? 3 : 2.8 };
  }
  if (k.id === 'deaf') return W.write && !k.hard ? { by: 'typed', say: text, after: 1.6 } : { say: text };
  if (k.id === 'speech') {
    if (yn && count(text) < 5) return { nod: yn }; if (W.pen) return { by: 'wrote', say: text, after: 2.5, nod: yn }; if (yn) return { nod: yn };
    return { mime: /^pain$|where does it hurt/i.test(id === 'pain' ? 'pain' : said) ? `points: ${low(text.replace(/[.!]$/, ''))}` : 'opens their mouth, but nothing comes out', point: id === 'pain' };
  }
  return { say: text };
}
/** What they do when your words don't reach them. */
export function puzzled(sit, W, why) {
  const k = sit.skill; if (k.id === 'language') { const L = LANG[k.lang]; return why === 'english' ? { lang: W.tries > 1 ? L.lost : L.none } : { lang: L.lost, mime: why === 'wrong' ? 'frowns at your phone and shakes their head' : 'reads your phone twice, and looks confused', nod: 'no' }; }
  if (k.id === 'deaf') return k.hard && (W.face || W.tries > 1) ? { say: pick(maker(sit.seed + W.tries), ['Sorry? I didn’t catch that.', 'What? Say that again?', 'I can’t hear you.']) } : W.face || W.tries > 2 ? { mime: 'points to one ear and shakes their head', nod: 'no' } : {};
  return {};
}

/* ---------- what changes in what they say ---------- */
const SIMPLE = /^(sampleS|pain|painS|breathQ|csm|csmMove|csmFeel|voice|dontmove|reassure|coach|explain)$/;
/** c: { said (times asked), near: the person with them can hear, told: seconds since you last explained what you were about to do }. undefined keeps the usual answer. */
export function twist(sit, l, c = {}) {
  const k = sit?.skill, t = l.t ?? ''; if (!k) return undefined; const n = (c.said ?? 0) % 2;
  if (l.id === 'normalQ') return { speech: 'Yes.', blind: 'I can’t see, if that’s what you mean. The rest of this is new.', deaf: 'I don’t hear well. The rest of this is new.', dementia: 'Normal? I think so, dear.' }[k.id];
  if (k.id === 'dementia') {
    if (l.key === 'name') return undefined; if (l.id === 'identify') return n ? 'Oh, hello. Have we met?' : 'Hello, dear. Do I know you?'; if (l.id === 'consent') return 'All right, dear. If you think so.';
    if (/where we are/.test(t)) return n ? 'We’re at my mother’s, aren’t we?' : 'This is… isn’t this the school?'; if (/what day/.test(t)) return n ? 'Is it Sunday? I have to get ready.' : `It’s ${k.year}. Isn’t it?`; if (/remember/.test(t)) return 'Remember what, dear?';
    if (l.id === 'moi' || l.id === 'lossC' || l.id === 'when') return n ? 'I don’t know. Is something wrong?' : 'I was just going home. Where’s my coat?'; if (/^sample[AMPLE]$|^(asaQ|bleedQ|injuryQ|doseQ|edQ)$/.test(l.id)) return n ? 'You’d have to ask my mother.' : 'I don’t think so. I don’t know, dear.'; if (SIMPLE.test(l.id)) return undefined; return undefined;
  }
  if (k.id === 'disability') { if (l.id === 'consent') return (c.told ?? 99) < 90 ? 'Okay. You can. Go slow.' : 'What are you going to do to me?'; if (l.id === 'identify') return 'Hi. Are you a nurse?'; if (l.id === 'explain') return 'Okay. Tell me when.'; if (l.id === 'risks') return 'Will it get worse? Okay. You can help.'; return undefined; }
  if (k.id === 'blind') { if (l.id === 'identify') return 'Oh, good. I can’t see you. Where are you?'; if (l.id === 'explain') return 'Thanks for telling me. Go ahead.'; return undefined; }
  if (k.id === 'abuse' && !k.child) { if (l.id === 'hurtQ' || l.id === 'safeQ') { if (c.near) return k.real ? 'What? No. I just fell.' : 'What? No! I missed a step.'; return l.id === 'safeQ' && !k.real ? 'At home? Yes, of course.' : k.truth; } if (l.id === 'moi' && k.real && !c.near && c.said) return 'Please, don’t ask me about it in front of them.'; }
  return undefined;
}
/** What someone who knows them says when you ask what's normal. */
export function normal(sit) {
  const k = sit?.skill, w = own(sit?.sex), x = sit?.sex === 'female' ? 'her' : 'him'; if (!k?.kin) return null;
  return { dementia: `${w} has dementia. Mixing up the day and asking the same things over, that’s every day. But ${low(w)}’s usually up and about, and chatting. This is new.`, disability: `${w} has a developmental disability. Ask ${x}, not me. Say one thing at a time, tell ${x} before you touch, and ${low(w)}’ll be fine.`, speech: `${w} can’t speak. ${k.why === 'throat' ? `Not since the throat surgery, two years ago.` : `${w} never has.`} ${w} understands everything, though. The rest of this is new.` }[k.id] ?? `No. This isn’t like ${x} at all.`;
}
/** The first thing someone who's with them says, a few seconds after you arrive. */
export const hello = (sit) => { const k = sit.skill, w = calls(k.kin, sit.sex); return k.id === 'abuse' ? `That’s ${w}. It’s nothing, really. ${own(sit.sex)} fell.` : k.kin.rel === 'worker' ? `I’m with ${obj(sit.sex)}. I’m a support worker.` : `That’s ${w}. Please help ${obj(sit.sex)}.`; };
/** What they say when you touch them with no warning. */
export const startled = (sit, n = 0) => ({ blind: ['Who’s that? What are you doing?', 'Hey! Tell me before you do that.'], disability: ['Don’t! You didn’t tell me!', 'Stop. I don’t like that.'] }[sit?.skill?.id]?.[n % 2] ?? null);
/** A violent patient, in place of the lines a bystander has. */
export const RAGE = { worried: [], hostile: ['Get away from me. I mean it.', 'I said back OFF!', 'Touch me again and see what happens!'] };
export const EASED = ['…Fine. Fine. Just do it, and don’t grab me.', 'Yeah. Okay. I’m just… it’s been a day. Go ahead.'];

/* ---------- for Claude, when the player speaks ---------- */
export function stance(sit, W) {
  const k = sit?.skill, f = sit?.facts; if (!k) return '';
  return ({
    language: () => `The patient speaks ${LANG[k.lang].name} and no English. The trainee’s words are being interpreted, so answer in plain English, as the interpreter would give it: short, and only what the patient would say.`,
    deaf: () => (k.hard ? 'The patient is hard of hearing. They catch short, clear sentences and ask for anything else to be repeated.' : 'The patient is deaf, and is reading what the trainee types. They type back, in a few words.'),
    speech: () => `The patient can’t speak at all, and that’s normal for them. They understand everything. ${W?.pen ? 'They answer yes or no with a nod or a shake, written as exactly “Yes.” or “No.”, and anything else as a note of a few words.' : 'They can only nod or shake their head, so answer exactly “Yes.” or “No.”. If it can’t be answered that way, write “…”. If asked where it hurts, say where.'}`,
    blind: () => 'The patient is blind. They can’t see the trainee or anything that’s pointed at or shown, and say so if it comes up. They want to be told before they’re touched.',
    dementia: () => `The patient has dementia. They are gentle and polite, never aggressive. They don’t know the day, the year or where they are, can’t say what happened, and don’t know their medications or history: they say so, or answer with something from long ago. They can say what hurts right now. If asked more than one thing at once, they lose the thread. Sometimes they ask where their coat is.`,
    disability: () => 'The patient has a developmental disability. They understand short, plain sentences, one thing at a time, and take words literally. They can decide for themselves. They want to know what will be done, and agree once it has been explained. If asked more than one thing at once, they say it’s too much.',
    abuse: () => (k.child ? '' : k.real ? `The patient says they fell on the stairs, and avoids details, glancing at the person with them. They never say anyone hurt them while that person can hear. Only if that person is out of earshot and the trainee asks gently whether someone did this or whether they’re safe, they say: “${k.truth}” They never describe it further.` : `The patient missed a step and fell. It’s the truth, and they say so whoever is listening. If asked whether someone hurt them: “${k.truth}”`),
  })[k.id]?.() ?? '';
}
/** For Claude: what the person with them knows. */
export const kinKnows = (sit) => { const k = sit?.skill; if (!k?.kin) return ''; const s = k.kin.says; return ` This is the patient’s ${k.kin.rel === 'worker' ? 'support worker' : k.kin.rel}, and says so. Only if asked what’s normal for the patient: “${normal(sit)}” Only if asked: allergies: ${s.allergies} medications: ${s.medications} history: ${s.history} last food or drink: ${s.lastMeal}${k.id === 'abuse' && k.real ? ' They answer for the patient and play the injury down, but never admit to anything.' : ''}`; };

/* ---------- after handing over ---------- */
export const AFTER = [
  ['worryMedic', 'Tell the paramedics, out of earshot of anyone else, what worries you', 'Told the paramedics privately what was worrying', 'They nod, and write it down.'],
  ['safeLine', 'Quietly tell the patient where they can get help', 'Told the patient where they can get help', 'They look at you for a moment, and nod.'],
  ['accuse', 'Ask the person with them if they did this', 'Asked the person with them if they had hurt them', 'The room goes quiet.'],
];
/** Asking them outright, when they might have. */
export const ACCUSED = ['Asked the person with them if they had hurt them', 'If it’s true, it can put the patient in more danger once you’re gone. If it isn’t, you’ve accused someone who’s frightened for them. Tell the paramedics instead.', 3];
export const hint = (sit) => (sit.skill?.real ? 'The stories didn’t match, and the patient only spoke freely alone. Tell the paramedics in private, in the patient’s own words. Don’t confront anyone.' : 'What you were told fits what you found, so there’s nothing more you have to do here.');
export const NOTE = 'In Ontario, adults decide for themselves whether to report abuse, unless they live in a long-term care or retirement home, where it must be reported. The Assaulted Women’s Helpline is 1-866-863-0511, and 211 finds help for anyone. Call 911 if someone is in danger now.';

/* ---------- marking ---------- */
/** Did the notebook keep what they said, in their own words? Four words in a row count. */
export function quoted(notes, line) { const w = (t) => `${t}`.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean), a = w(line), n = ` ${w(notes).join(' ')} `; for (let i = 0; i + 4 <= a.length; i++) if (n.includes(` ${a.slice(i, i + 4).join(' ')} `)) return true; return false; }
const PASSED = { language: /speak|english|interpret|translat|language|spanish|portuguese|mandarin|chinese|punjabi|tagalog|filipino|arabic/i, deaf: /deaf|hearing|hear/i, blind: /blind|vision|can.?t see|sight/i, speech: /can.?t (speak|talk)|non-?verbal|no voice|unable to speak|mute|doesn.?t speak|speech/i, dementia: /dementia|alzheimer|normal for|usual/i, disability: /disabilit|developmental|autis|down syndrome|normal for|one thing at a time/i };
/** Marks for the "People skills" part of the sheet: [label, why, found, seconds allowed, weight, part]. found: an event, true or null. l: the log. o: { notes, told: everything handed over or reported, hands: events that touched them } */
export function marks(l, o) {
  const k = l.sit.skill, out = [], add = (label, why, found, w, late = 9999, part) => out.push({ label, why, found: found ?? null, late, w, part }); if (!k || l.sit.arrest) return out; const told = PASSED[k.id]?.test(o.told) ? true : l.first('report', (e) => PASSED[k.id]?.test(`${e.claim} ${e.text}`)) ?? null;
  const pass = () => add('Told the paramedics or 911 how to talk with them', 'They start from nothing otherwise, and could take it for confusion.', told, 2);
  const warned = () => { const a = o.hands.filter((e) => e.t > (l.came ?? l.t0)), t = l.all(['explain', 'identify', 'consent', 'dontmove', 'csm']).map((e) => e.t), n = a.filter((e) => t.some((x) => x <= e.t + 0.5 && e.t - x < 60)).length; return { n: a.length, part: a.length ? n / a.length : 1 }; };
  if (k.id === 'language') {
    const way = l.first(['wayApp', 'wayFriend', 'wayPhone']), hand = l.all('gesture'); add('Found a way to understand each other', 'A translation app, someone who speaks the language, or 911’s interpreter. If none of them works and it’s serious, you go ahead: consent is implied once you’ve tried.', way, 5, 240, !way && hand.length ? 0.5 : undefined);
    if (l.first('wayFriend')) add('Asked for the patient’s exact words', 'People who help out often shorten an answer, or soften it. What they leave out can matter.', l.first('exact'), 2);
    if (l.first('wayApp')) add('Kept it short and plain for the app', 'Long sentences and medical words come out wrong.', l.all('garbled').length < 2 || null, 1); pass();
  }
  if (k.id === 'deaf') { add('Let them see your face, or touched their shoulder', 'No answer to a voice isn’t the same as not responding. Someone awake who doesn’t react may not have heard you.', l.first(['face', 'tap']), 2, 120); add(k.hard ? 'Wrote it down, or spoke briefly where they could see your face' : 'Wrote or typed what you wanted to say', k.hard ? 'Lip reading only catches part of it, so keep it short, or write.' : 'Even good lip readers miss most of what’s said.', l.first('wayWrite') ?? (k.hard ? l.first('lips') : null), 4, 240); pass(); }
  if (k.id === 'blind') { const w = warned(); add('Said who you are before touching them', 'They can’t see a uniform, or who has just knelt beside them.', ((i, h) => (i && (!h || i.t <= h.t) ? i : null))(l.first('identify'), o.hands[0]), 3); add('Told them about each touch before it happened', 'A hand out of nowhere is frightening.', w.part > 0.75 || null, 4, 9999, w.part); pass(); }
  if (k.id === 'speech') { add('Gave them a way to answer', 'A nod, a squeeze of the hand, or a pen. They understand everything you say.', l.first(['wayYesNo', 'wayPen']), 4, 240); add('Found out that not speaking is normal for them', 'If it had just started, it could be a stroke.', l.first('normalQ'), 4, 300); pass(); }
  if (k.id === 'dementia') { add('Asked someone who knows them what’s normal', 'Confusion that’s always there isn’t an emergency. Confusion that’s new is.', l.first('normalQ', (e) => e.by === 'kin'), 4, 300); add('Got their history from someone who knows them', 'They may not remember, or may be sure of something that isn’t so.', l.first(['sampleA', 'sampleM', 'sampleP', 'sampleL'], (e) => e.by === 'kin'), 3); add('Asked one short thing at a time', 'Two questions at once are hard to hold on to.', l.all('tooMuch').length < 2 || null, 1); add('Reassured them', 'The feeling stays even when the facts don’t.', l.first(['reassure', 'mindStay']), 1); pass(); }
  if (k.id === 'disability') { const w = warned(); add('Asked them, not only the person with them', 'Most people with a developmental disability can decide for themselves once it’s explained in a way that works for them.', l.first('consent', (e) => e.by !== 'kin'), 4); add('Explained each step before doing it', 'Knowing what comes next makes it bearable.', w.part > 0.75 || null, 3, 9999, w.part); add('Asked what helps', 'Someone who knows them can tell you in ten seconds.', l.first('normalQ', (e) => e.by === 'kin'), 2, 300); add('Kept it short, one thing at a time', 'Plain words, and time to answer.', l.all('tooMuch').length < 2 || null, 1); }
  if (k.id === 'abuse' && !k.child) {
    add('Asked about it in private', 'Nobody can answer that honestly with someone listening.', l.first(['hurtQ', 'safeQ'], (e) => !e.near), 4); if (l.first(['hurtQ', 'safeQ'], (e) => !e.near)) add('Wrote down their exact words', 'What they said, not what you think happened.', quoted(o.notes, k.truth) || quoted(o.notes, l.sit.facts.story) || null, 2);
    if (k.real) add('Told the paramedics privately what worried you', 'Two different stories, a delay in getting help, and what the patient told you alone.', l.first('worryMedic') ?? (/threw|hurt (him|her|them)|abus|safe at home|stor(y|ies) (didn|don|doesn)/i.test(o.told) || null), 5);
  }
  return out;
}
