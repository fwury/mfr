// People skills in the scene: the ways of getting through to someone without plain speech, what comes back, who is with them, and a patient who turns violent. The rules and the words are in skills.js. G is the game: its state, and the few things this needs from it.
import * as SK from './skills.js';
import { angryNow, seethe, soothe, tone } from './trouble.js';
import { isHands } from './refuse.js';

/** Words that ask who can interpret, who ask for an interpreter, for exact words, or for a moment alone. */
export const asksTongue = (t) => /\b(does|do|can|could|is|are|who|any\w*|some\w*|you)\b.{0,40}\b(speaks?|translat\w*|interpret\w*)\b/i.test(t) && !/\b(speaks?|understand) (any |some )?english\b/i.test(t);
export const asksExact = (t) => /\bexact(ly)?\b.{0,20}\b(words?|what|said|says?|saying)\b|\bword for word\b|\beverything (she|he|they)\b.{0,10}\bsa(y|id|ys|ying)\b|\bdon.t (shorten|summari[sz]e|leave anything out)/i.test(t);
export const asksInterpreter = (t) => /\binterpret\w*|\btranslat\w*|\b(doesn.t|don.t|can.t|not|no|isn.t|aren.t)\b.{0,16}\b(speak\w*|understand|know)?\b.{0,8}\benglish\b|\bonly speaks?\b/i.test(t);
export const asksMeet = (t) => /\b(wait|meet|watch|look out|flag|wave|guide|show)\b.{0,24}\b(ambulance|paramedics?|them in)\b|\b(step|wait|go) (outside|out)\b|\bgive us (a (minute|moment|second)|some (privacy|space))\b|\b(alone|in private|privately)\b/i.test(t);
/** A place on the body out of an answer, for someone pointing at it. */
const PLACE = [[/chest/i, 'their chest'], [/head|temple/i, 'their head'], [/jaw/i, 'their jaw'], [/throat/i, 'their throat'], [/neck/i, 'their neck'], [/\bback\b/i, 'their back'], [/belly|stomach|abdomen|tummy/i, 'their belly'], [/rib|side\b/i, 'their side'], [/hip/i, 'their hip'], [/eye/i, 'their eye'], [/nose/i, 'their nose'], [/arm|elbow|wrist/i, 'their arm'], [/hand|finger|thumb/i, 'their hand'], [/knee/i, 'their knee'], [/ankle|foot|toe/i, 'their foot'], [/leg|thigh|shin|calf/i, 'their leg']];
const HEARING = ['Yeah? And what are you going to do?', 'Everybody says that.', 'Why should I trust you?'], STUNG = ['What did you just say to me?!', 'Don’t tell me what to do!', 'Oh, you want to try it?'];

export function createSkills(G) {
  const { S, say, log } = G, skill = () => S.sit?.skill ?? null, is = (...k) => k.includes(skill()?.id), W = () => S.ways ?? (S.ways = SK.ways()), kin = () => G.npcs.find((n) => n.kin) ?? null, friend = () => G.npcs.find((n) => n.speaks) ?? null, gap = (n) => Math.hypot(n.h.pos.x, n.h.pos.z);
  /** Someone who is with the patient could hear what's said. */
  const near = () => { const n = kin(); return !!n && gap(n) < 4.2; };
  const nod = (k) => { if (k) G.patient.answer = { k }; };
  function reset() { app.note = ''; S.ways = SK.ways(); S.rage = null; S.greeted_ = false; S.interp = null; S.coat = 0; }

  /* ---------- what comes back ---------- */
  /** Everything there is to hear and see in one answer. Resolves once it's all been said. */
  function show(a) {
    const k = skill(), seen = []; log('answered', 'The patient answered'); nod(a.nod); if (a.nod) seen.push(a.nod === 'yes' ? 'nods' : 'shakes their head'); if (a.mime) seen.push(a.mime); let first = Promise.resolve();
    if (a.lang !== undefined) { const L = SK.LANG[k.lang], t = a.lang; say(t ? `${t} (speaking ${L.name})` : `(speaking ${L.name})`, 'Patient'); G.patient.talk = t ? 0.5 + t.length * 0.05 : 2; if (t) first = G.audio.speakIn(L.tag, t, 'patient'); } else if (seen.length) say(`(${seen.join(', and ')})`, 'Patient');
    if (!a.say) return first; if (!a.by) { say(a.say, 'Patient'); G.patient.talk = 0.5 + a.say.length * 0.05; return G.audio.speak(a.say, 1, 'patient'); }
    return new Promise((done) => G.after(() => { if (S.ended) return done(); done(a.by === 'app' ? (say(a.say, 'Your phone'), G.audio.speak(a.say, 1, 'aed')) : a.by === '911' ? G.disp(a.say) : a.by === 'friend' && friend() ? G.npcSay(friend(), a.say) : (say(`“${a.say}”`, a.by === 'wrote' ? 'They write' : a.by === 'typed' ? 'They type' : 'Patient'), new Promise((r) => setTimeout(r, 700)))); }, (a.after ?? 1) * 1000));
  }
  const point = (text) => { if (SK.yesNo(text) === 'no' && !PLACE.some(([re]) => re.test(text))) return { nod: 'no' }; const r = G.P.injury ?? G.P.wound, side = /\bleft\b/i.test(text) || (r && /L$/.test(r.region)) ? 'left ' : /\bright\b/i.test(text) || (r && /R$/.test(r.region)) ? 'right ' : '', p = PLACE.find(([re]) => re.test(text))?.[1]; return p ? { mime: `points to ${/arm|hand|knee|foot|leg|side|hip|eye/.test(p) ? p.replace('their ', `their ${side}`) : p}` } : { mime: 'rubs a hand all over, and shrugs' }; };
  /** For patientSays(): undefined when they simply talk. q: { id, said } if it answers you, or nothing if it's only what they came out with. */
  function voice(text, q) {
    if (!is('language', 'deaf', 'speech')) return undefined; const k = skill();
    if (!q) return k.id === 'deaf' ? undefined : k.id === 'speech' ? show({ mime: 'moves their lips, but makes no sound' }) : show({ lang: /help|hurt|awful/i.test(text) ? SK.LANG[k.lang].help : null });
    if (q.id === 'tap') return show(k.id === 'language' ? { lang: SK.LANG[k.lang].none } : k.id === 'speech' ? { nod: 'yes' } : { mime: 'turns, and looks at you' });
    const a = SK.answers(S.sit, W(), text, q); return show(a.point ? point(text) : a);
  }
  /** Said to the patient, but it didn't get through. */
  function missed(why, line) { const w = W(); w.tries++; w.lost++; if (why === 'garbled') { w.garbled++; log('garbled', 'The app got it wrong'); } const a = SK.puzzled(S.sit, w, why); G.after(() => { if (G.alive() && Object.keys(a).length) show(a); }, 900 + (line?.length ?? 20) * 18); }
  /** Said again after the app got it wrong, it's taken as said another way, in simpler words. */
  const got = (said) => { if (!G.alive()) return { ok: true }; const w = W(), r = SK.reaches(S.sit, w, said); if (r.why === 'garbled') { if ((w.again ??= new Set()).has(said)) return { ok: true, via: 'app' }; w.again.add(said); } return r; };

  /* ---------- words that are about getting through ---------- */
  function tongue(n) {
    const f = friend(); if (!is('language')) return G.npcSay(n ?? f ?? G.npcs.find((x) => !x.partner), 'What language? I only speak English, sorry.'); if (!f || (n && n !== f)) return n ? G.npcSay(n, `No, sorry.${f && n !== f ? ' Maybe someone else here does?' : ''}`) : G.npcs.find((x) => !x.partner) && G.npcSay(G.npcs.find((x) => !x.partner), 'I don’t, sorry.');
    if (W().friend) return G.npcSay(f, 'Yes. Go ahead, I’ll tell them.'); W().friend = f.id; log('wayFriend', `${f.known ? f.real : 'A bystander'} offered to interpret`); return G.npcSay(f, `I do! That’s ${SK.LANG[skill().lang].name}. What do you want me to ask?`);
  }
  function exact(n) { const f = friend(); if (!is('language') || !W().friend || (n && n !== f)) return n && G.npcSay(n, 'Whose words?'); W().exact = true; log('exact', 'Asked for the patient’s exact words'); return G.npcSay(f, 'Sorry. Okay, I’ll tell you everything, word for word.'); }
  /** 911 can add an interpreter to the call. */
  function interpreter() { if (!S.call?.live) return; if (!is('language')) return G.disp('We can get an interpreter. Do they need one?'); if (W().phone) return G.disp('The interpreter’s on the line. Go ahead.'); S.interp ??= S.t; log('askInterpreter', 'Asked 911 for an interpreter'); return G.disp('Okay. Stay on the line while I get an interpreter.'); }
  /** What's normal for them, from someone who'd know. */
  function normal(n) { if (!n.kin) return G.npcSay(n, 'I don’t know. I’m not with them.'); log('normalQ', 'Asked someone who knows them what’s normal', { by: 'kin' }); return G.npcSay(n, SK.normal(S.sit)); }
  /** Send someone off to wait for the ambulance. Whoever has something to hide would rather stay, but goes if you ask again. */
  function meet(n, quiet) { if (!quiet && n.kin && skill()?.real && !n.pressed) { n.pressed = true; return G.npcSay(n, 'I’d rather stay here with them.'); } log('meet', 'Sent someone to wait for the ambulance'); G.give(n, { type: 'meet' }); return quiet ? null : G.npcSay(n, 'Okay. I’ll go and watch for them.'); }

  /* ---------- without words ---------- */
  const SHOW = { consent: ['Pointed to yourself, then to them, and waited', { id: 'consent', t: 'Can I help you?', a: 'Yes, please.' }], explain: ['Showed them what you were about to do', { id: 'explain', t: 'I’m going to check you over now. Tell me if anything hurts.', a: 'Okay.' }], pain: ['Pointed to your own body, and shrugged', { id: 'pain', t: 'Where does it hurt?', key: 'pain' }], dontmove: ['Held up your palms: stay still', { id: 'dontmove', t: 'Don’t move!', a: 'Okay.' }], reassure: ['Put a hand on your chest and breathed slowly with them', { id: 'reassure', t: 'Help is on the way. I’ll stay with you.', a: 'Okay.' }] };
  function gesture(id) {
    const [text, l] = SHOW[id]; G.hidePanels(); say(`(${text[0].toLowerCase() + text.slice(1)})`, 'You'); if (!G.alive() || is('blind')) return log('unheard', text, { want: id }); log('gesture', text, { do: id }); log(id, text, { how: 'gesture' }); const t = G.reply(l);
    G.after(() => { if (!G.alive() || S.rage && !S.rage.over) return; if (!is('language', 'deaf', 'speech')) return id === 'explain' || id === 'reassure' ? show({ nod: 'yes' }) : G.patientSays(t, { id }); show(id === 'pain' ? point(t) : { nod: SK.yesNo(t) ?? 'yes' }); }, 1100);
  }
  function face() { G.hidePanels(); say('(you touch their shoulder, and move to where they can see your face)', 'You'); W().face = true; log('face', 'Touched their shoulder, and let them see your face'); if (G.alive()) G.after(() => G.alive() && show({ mime: 'looks at you' }), 700); }
  const flip = (k, id, on, off, then) => () => { const w = W(); w[k] = !w[k]; G.hidePanels(); say(w[k] ? on : off, null); if (w[k]) { log(id, on.replace(/\.$/, '')); then?.(); } G.drawKit(); };
  /** Every way there is, the same in every call. */
  function open() {
    const w = W(), g = (label, id) => ({ label, run: () => gesture(id) }); if (!S.sit || !S.walked) return G.no('Go to the patient first.');
    G.show('U', { title: 'Without words', cls: 'signs', rows: [{ sec: 'With your hands' }, g('Point to yourself, then to them, and wait for a nod', 'consent'), g('Show them what you’ll do before you touch them', 'explain'), g('Point to your own body and shrug: where does it hurt?', 'pain'), g('Hold up your palms: stay still', 'dontmove'), g('Breathe slowly, with a hand on your chest', 'reassure'), { label: 'Touch their shoulder, and let them see your face', run: face },
      { label: 'Agree on a sign: nod for yes, shake for no', on: w.yesno, run: flip('yesno', 'wayYesNo', 'You agreed on a sign for yes and no.', 'You stopped using the signs.', () => G.alive() && !is('blind') && G.after(() => show({ nod: 'yes' }), 900)) },
      { sec: 'With your phone and notebook' }, { label: w.write ? 'Stop typing, and just talk' : 'Type on your phone, and show them', on: w.write, run: flip('write', 'wayWrite', 'What you say to them is typed on your phone now.', 'You put the phone away.') }, { label: w.pen ? 'Take the notebook back' : 'Give them your notebook and pen', on: w.pen, run: flip('pen', 'wayPen', 'They have your notebook and pen.', 'You took the notebook back.') },
      { label: w.app ? `Translation app: ${SK.LANG[w.app].name}` : 'Open a translation app', on: !!w.app, run: app }] });
  }
  /** The translation app. It listens and works out the language, or you pick one. */
  function app() {
    const w = W(), set = (k) => { w.app = k; if (k) { const right = is('language') && skill().lang === k; log(right ? 'wayApp' : 'app', `Set a translation app to ${SK.LANG[k].name}`); say(`Your phone translates into ${SK.LANG[k].name} now. Keep it short.`, null); } else say('You put the phone away.', null); G.hidePanels(); G.drawKit(); };
    G.show('P', { title: 'Phone', bare: true, cls: 'phone', make: (b) => G.PANEL.translate(b, { time: G.ui.time(S.t), on: w.app, note: app.note ?? '', langs: Object.entries(SK.LANG).map(([k, L]) => ({ label: L.name, on: w.app === k, run: () => { app.note = ''; set(k); } })), listen: { run: () => { app.note = 'Listening…'; app.at = S.t; app(); if (G.alive() && is('language')) show({ lang: SK.LANG[skill().lang].none }); } }, away: w.app && { run: () => set(null) } }) });
  }

  /* ---------- a violent patient ---------- */
  const raging = () => !!S.rage && !S.rage.over;
  function calmed(t) { S.rage.over = 'calm'; log('talkedDown', 'The patient calmed down and let you come back'); G.turned('calmer', 'They calmed down'); G.after(() => G.alive() && G.patientSays(t), 500); }
  /** You spoke to them while they were angry. how: from tone(). */
  function calm(how) { const r = S.rage; if (!raging()) return; const k = [how].flat(); if (k[0] !== 'sting') log('calm', 'Spoke calmly to the patient'); soothe(r, k[0] === 'sting' ? 'sting' : k); if (r.over) return calmed(SK.EASED[S.sit.seed % 2]); G.after(() => raging() && G.alive() && G.patientSays(k[0] === 'sting' ? STUNG[r.heard.length % 3] : HEARING[r.heard.length % 3]), 900); }
  const CALM = [['who', 'I’m a trained first aider. I’m only here to help you.'], ['ack', 'I can see you’re angry. I get it.'], ['why', 'Help is on the way. I’m just checking that you’re okay.'], ['ask', 'What’s your name? Can you tell me what happened?'], ['room', 'I’ll stay back here. Would you tell me when it’s okay to come closer?'], ['sting', 'Calm down! I’m trying to help you!']];
  const calming = () => (raging() ? [{ topic: 'Calming them down', lines: CALM.map(([how, t]) => ({ label: t, run: () => { say(t, 'You'); G.hidePanels(); G.after(() => calm(how), 1200); } })) }] : []);
  function rage(t, dt) {
    const k = skill(); if (!k?.them || !G.alive()) { if (raging() && !G.alive()) S.rage.over = 'lost'; return; }
    if (!S.rage && t > k.at) { S.rage = Object.assign(angryNow('hostile', S.t), { lines: 0 }); G.turned('hostile', 'The patient became aggressive'); } const r = S.rage; if (!raging()) return;
    const far = Math.hypot(G.player.x, G.player.z), from = { x: 0, z: 0 }; if (far > 3 && !r.backed) { r.backed = true; log('backedOff', 'Backed away from them'); }
    for (const e of seethe(r, dt, { gap: far })) { if (e.leave) return calmed(SK.EASED[0]); if (e.hit) return G.hurtBy('patient'); if (e.say) { G.patientSays(SK.RAGE.hostile[Math.min(2, r.lines++)]); } if (e.shove) G.shoved(from); }
  }

  /* ---------- as time goes by, and as things happen ---------- */
  function tick(dt) {
    if (app.note === 'Listening…' && S.t - app.at > 3) { app.note = is('language') ? (G.alive() && Math.hypot(G.player.x, G.player.z) < 3 ? `Sounds like ${SK.LANG[skill().lang].name}` : 'Nothing heard. Hold it closer.') : 'Sounds like English'; if (S.panel === 'P') app(); }
    const k = skill(), at = S.events.find((e) => e.id === 'arrived')?.t; if (!k || at === undefined || S.ended || S.over || S.ems) return; const t = S.t - at, n = kin();
    if (n && !S.greeted_ && t > 5 && !G.talking()) { S.greeted_ = true; n.met = true; if (!(S.angry && !S.angry.over)) G.npcSay(n, SK.hello(S.sit)); }
    if (S.interp && S.call?.live && !W().phone && S.t - S.interp > 14) { W().phone = true; log('wayPhone', '911 added an interpreter'); G.disp(`I have a ${SK.LANG[k.lang].name} interpreter on the line. Go ahead, one thing at a time.`); } if (!S.call?.live && (W().phone || S.interp)) { W().phone = false; S.interp = null; }
    if (k.id === 'dementia' && G.alive() && t > 70 && S.t - S.coat > 150 && !G.talking()) { S.coat = S.t; G.patientSays('Have you seen my coat? I have to get home.'); }
    rage(t, dt);
  }
  /** Everything that's logged passes through here. */
  function felt(id, x) {
    const w = W(), k = skill(); if (id === 'wayYesNo') w.yesno = true; if (id === 'police' && raging()) soothe(S.rage, 'police'); if (!k) return; if (/^(explain|identify|consent|dontmove|csm)$/.test(id)) w.told = S.t; if (id === 'tap' || id === 'face') w.face = true; if (!G.alive() || S.ended || x.partner) return; const hand = isHands({ id, ...x, text: x.text ?? S.events.at(-1).text });
    if (!hand) return; if (raging()) { S.rage.heat += 0.4; return G.after(() => raging() && (G.patientSays(SK.RAGE.hostile[2]), G.shoved({ x: 0, z: 0 })), 250); }
    const line = S.t - w.told > 90 && S.t - (w.jumped ?? -99) > 15 && SK.startled(S.sit, w.jumps ?? 0); if (line) { w.jumped = S.t; w.jumps = (w.jumps ?? 0) + 1; G.patient.flinch('shoulderL'); G.after(() => G.alive() && G.patientSays(line), 250); }
  }
  /** What to say to a line from the list or your own words, when it's not the usual answer. */
  const twist = (l, said = 0) => (raging() ? 'Leave me alone!' : SK.twist(S.sit, l, { said, near: near(), told: S.t - W().told }));
  /** Your own words, before anyone else gets them. True if that's all there is to it. to: who you're looking at. */
  function heard(said, to, lines) {
    const n = G.npcs.find((x) => x.id === to), patient = !n && to === 'patient'; if (asksTongue(said) && !/\bto (me|you)\b/.test(said)) { tongue(n); return true; } if (asksExact(said) && W().friend) { exact(n === friend() ? n : undefined); return true; }
    if (patient && raging()) { const k = tone(said); if (k.length) { calm(k); return true; } } if (!patient || !skill() || !G.alive()) return false;
    if (is('dementia', 'disability') && SK.tooMuch(said)) { W().long++; log('tooMuch', `Said: “${said}”`); G.after(() => G.alive() && G.patientSays(is('dementia') ? 'I’m sorry, dear. What was it you wanted?' : 'That’s too much. Say one thing.'), 900); return true; }
    const g = got(said); if (!g.ok) { log('unheard', `Said: “${said}”`, { want: lines[0]?.id }); missed(g.why, said); return true; } if (g.via === 'lips') log('lips', 'Spoke briefly, where they could see your face'); return false;
  }
  /** What the tutorial may know. */
  const view = () => { const w = W(), n = kin(), f = friend(), r = S.rage; return { id: skill()?.id, kin: n && n.met && { id: n.id, name: G.nName(n) }, kinNear: near(), kinGoing: n?.job?.type === 'meet', friend: f && w.friend === f.id && { id: f.id, name: G.nName(f) }, heardAs: /^Sounds like (?!English)(.+)$/.exec(app.note ?? '')?.[1] ?? null, listening: app.note === 'Listening…', warn: is('blind', 'disability') && S.t - w.told > 80, raging: raging(), near: raging() && Math.hypot(G.player.x, G.player.z) < 3, heard: r?.heard ?? [] }; };
  return { view, reset, voice, missed, got, tongue, exact, interpreter, normal, meet, open, app: () => { app.note = ''; app(); }, tick, felt, twist, heard, near, raging, calming, kin, friend, skill, using: () => { const w = W(); return !!(w.app || w.write || w.pen || w.yesno); } };
}
