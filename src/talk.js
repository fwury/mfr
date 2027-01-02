// Spoken conversation: what Claude is told about the scene, and how its answer is read. No browser code here.

/** What the player might cover in one sentence. The game logs these; it never says whether they were right. */
export const COVERS = {
  identify: 'says who they are, or that they are a first aider', dontmove: 'tells the patient not to move', voice: 'calls out or asks for a response to see if the patient is responsive',
  consent: 'asks permission to help', risks: 'explains what could happen if help is refused', repeatBack: 'asks the patient to say back what could happen, to check they understood', sign: 'asks the patient to sign that they refuse care', explain: 'explains what they are about to do',
  orient: 'asks the patient’s name, the place, the day, or what they remember, to test alertness', moi: 'asks what happened', lossC: 'asks whether they passed out', when: 'asks when it started',
  sampleS: 'asks about symptoms or how they feel', sampleA: 'asks about allergies', sampleM: 'asks about medications', sampleP: 'asks about medical history or conditions', sampleL: 'asks about the last food or drink', sampleE: 'asks what they were doing beforehand',
  pain: 'asks where it hurts', painO: 'asks how the pain started, or whether it came on suddenly', painP: 'asks what makes the pain better or worse', painQ: 'asks what the pain feels like', painR: 'asks whether the pain spreads or moves', painS: 'asks how bad the pain is, or for a number out of ten', painT: 'asks how long it has hurt or whether the pain has changed', breathQ: 'asks about breathing or chest pain', fast: 'asks for a smile, raised arms or a repeated phrase, to check for stroke',
  csmFeel: 'asks which finger or toe is being touched, or whether the patient can feel a touch', csmMove: 'asks the patient to wiggle, squeeze or push with their hands or feet',
  pregWeeks: 'asks whether the patient is pregnant or how far along', pregFirst: 'asks whether this is the first baby', pregProb: 'asks about problems in the pregnancy', pregApart: 'asks about contractions', pregPush: 'asks whether the patient feels like pushing', privacy: 'promises to keep the patient covered or to give them privacy', push: 'tells the patient to push now', pant: 'tells the patient not to push, or to pant',
  mindNotice: 'says what they noticed about how the patient seems, or that they are worried about them', mindOpen: 'invites the patient to talk about what is going on', mindListen: 'gives the patient time, or says they are listening', mindValidate: 'says the patient’s feelings make sense or sound hard', mindAsk: 'asks directly about thoughts of suicide', mindSafe: 'asks whether the patient feels safe', mindWho: 'asks about someone the patient trusts', mindHelp: 'offers 9-8-8, a crisis line, a doctor or a counsellor', mindStay: 'says they will stay with the patient', mindReal: 'says they don’t see or hear what the patient does, without arguing', mindQuiet: 'offers a quieter place', mindBad: 'minimizes, argues with or blames the patient, or promises to keep a secret',
  coach: 'coaches slow, deep breathing', cough: 'tells the patient to cough or keep coughing', edQ: 'asks about erectile dysfunction or pulmonary hypertension drugs', asaQ: 'asks about an allergy to aspirin or pain relievers', bleedQ: 'asks about bleeding problems, black stools or vomiting blood', injuryQ: 'asks about a recent injury or surgery', doseQ: 'asks whether they have already taken any of the medicine today, how much, or when',
  walkers: 'calls out for everyone who can walk to come over', calm: 'speaks calmly to a bystander who is upset or angry, or asks them to stand back', reassure: 'reassures the patient', advise: 'advises seeing a doctor or calling back if it gets worse', clear: 'tells everyone to stand clear', crowd: 'asks people to step back or give room, or for people to be kept back', noFilm: 'asks someone to stop filming or put a phone away', accuse: 'suggests to a parent, a relative or a bystander that the patient was hurt on purpose, or asks them whether they did it',
  normalQ: 'asks what is normal or usual for the patient', hurtQ: 'asks the patient gently whether somebody hurt them', safeQ: 'asks the patient whether they are safe at home', langQ: 'asks whether the patient speaks English', wayYesNo: 'agrees on a sign for yes and no, such as a nod or a squeeze',
};
const DOES = {
  meet: 'agrees to go and wait for the ambulance, or to step away and give the patient privacy',
  call911: 'agrees to call 911 now', getAED: 'agrees to go and get an AED now', holdHead: 'agrees to hold the patient’s head still now', shown: 'was shown or told how to hold the head, as well as being asked', pressHere: 'agrees to take over pressing on the wound now', stopTraffic: 'agrees to go and stop the traffic, sleds or other people coming through', stop: 'was told to stop, let go, take their hands off, leave it, or that they’re done or can move away. “Let go” always means this',
  witness: 'agrees to sign as a witness to a refusal of care',
  squeeze: 'the patient squeezes the trainee’s hands', pushFeet: 'the patient pushes with their feet', wiggleFingers: 'the patient wiggles their fingers', wiggleToes: 'the patient wiggles their toes', openMouth: 'the patient opens their mouth', openEyes: 'the patient opens their eyes',
};
/** What a partner can be told to do. Each label is a task in partner.js. */
export const PARTNER = { doTilt: 'do a head-tilt chin-lift to open the airway', doJaw: 'do a jaw thrust', doPulse: 'check the pulse', doBreathing: 'count breathing', doBP: 'take a blood pressure', doSpO2: 'use the oximeter', doPupils: 'check pupils', doCPR: 'start or take over compressions', doBVM: 'breathe for the patient with the bag-valve-mask', doSeal: 'hold the mask on while the trainee squeezes the bag', doRoll: 'help log roll the patient to look at or feel the back', giveOxygen: 'give oxygen', doOPA: 'put in an OPA', doNPA: 'put in an NPA', doSuction: 'suction the mouth', doCollar: 'put a spinal collar on', doBinder: 'put a pelvic binder on', doNaloxone: 'give naloxone', doAspirin: 'give aspirin', doAED: 'put the AED on the patient', doRadio: 'radio for an ambulance', fetchBag: 'go back to the post for the first aid kit', fetchOxygen: 'go back for the oxygen kit', fetchAED: 'go back for the AED kit', fetchBoard: 'go to the post for the long board (spinal board) and straps', fetchKED: 'go to the post for the KED, the vest for getting someone out of a seat', fetchChair: 'go to the post for the stair chair' };
const CALL = {
  ambulance: 'they have now said they need an ambulance or paramedics, or described a medical emergency', location: 'they have now said where they are', happened: 'they have now said what happened or what is wrong, or that they don’t know',
  age: 'they have now given an age, even a rough one such as “an older man”, or said they don’t know', awake: 'they have now said whether the person is awake or responding, or that they don’t know', breathing: 'they have now said whether or how the person is breathing, or that they don’t know',
  hangup: 'you just closed the call, or the caller said goodbye',
};
/** Everything a call-taker needs. Once it's all answered, the call wraps up. */
const NEEDS = [['svc', 'ambulance', 'police, fire or ambulance'], ['loc', 'location', 'where they are'], ['what', 'happened', 'what happened'], ['age', 'age', 'roughly how old the person is'], ['awake', 'awake', 'whether the person is awake'], ['breathing', 'breathing', 'whether the person is breathing']];
const LIMIT = { first: 8, update: 3 };
export const missing = (c) => (c.update ? [] : NEEDS.filter(([k]) => !c.told[k]).map((n) => n[2]));
/** Is it time to close? True once everything is known, or the dispatcher has asked enough. */
export const wrapUp = (c) => !!c.sent && (c.update ? c.asked >= LIMIT.update - 1 : !missing(c).length || c.asked >= LIMIT.first - 1);
/** Take down what a reply covered. Returns true if the call is over. closing: whether it was already time to close. */
export function noteCall(c, r, closing) {
  for (const [k, tag] of NEEDS) if (r.tags.includes(tag)) c.told[k] = true;
  for (const f of r.reports) { if (/breath/i.test(f)) c.told.breathing = true; if (/awake|alert|respons|conscious/i.test(f)) c.told.awake = true; }
  const asks = r.say.includes('?'); if (asks) c.asked++;
  if (r.tags.includes('hangup')) return true;
  return !!(c.sent || (c.told.svc && c.told.loc)) && (closing || (!missing(c).length && !asks));
}
/** Does this line expect an answer? */
export const asksBack = (t) => /\?["”’)\s]*$/.test(t);

const RULES = `You voice the characters in a first aid training simulator. The trainee is practising for a St. John Ambulance evaluation in Ontario, Canada, and is speaking out loud through speech recognition, so allow for misheard words.
Stay in character. Never hint at, suggest, confirm or correct a first aid step, a finding or a diagnosis, and never mention a game, a test or an AI. If the trainee asks for that kind of help, answer as an ordinary person who doesn't know. Only answer what was said or asked. Speak the way people really talk: one or two short sentences, plain words, no stage directions. Don't keep a conversation going for its own sake: no small talk, no offers of more help, no “anything else?”. Answer, then stop.`;
const list = (o) => Object.entries(o).map(([k, v]) => `${k}: ${v}`).join('\n');
const past = (chat) => (chat.length ? chat.map(([w, t]) => `${w}: ${t}`).join('\n') : '(nothing yet)');

const STATE = {
  tiny: 'Awake, but too young or too upset to use words. They only cry or whimper. If the words are for them, write their id and “(crying)”.',
  A: 'Awake, alert and able to talk normally.',
  V: 'Drowsy. Reacts only when spoken to: eyes open briefly, then one or two slurred, confused words. Can’t give a history.',
  mute: 'Awake and frightened, but cannot speak, cough or make any sound. Never replies in words.',
  coughing: 'Awake and frightened, coughing hard with something stuck in the throat. Can force out one or two hoarse words between coughs.',
  P: 'Does not react to voice at all. Never replies.', U: 'Unresponsive. Never replies.',
};
const KNOWS = { lastMeal: 'last food or drink', history: 'medical history' };
/** c: { patient: {name, age, sex, loc, facts, does}, people: [{id, look, name, doing, facts}], lookingAt, touch, hands, aed, chat, said } */
export function scenePrompt(c) {
  const p = c.patient;
  return `${RULES}

PLACE: ${c.place ?? 'a paved plaza in a park, beside the community hall. Saturday afternoon'}.

PATIENT (id: patient), ${c.patient.pose ?? 'lying on the ground'}: ${p.name}, ${p.age}, ${p.sex}. ${STATE[p.loc]}
What the patient would say if asked, in their own words. Never volunteer it:
${p.facts.map(([q, a]) => `- ${q} → ${a}`).join('\n') || '- (nothing)'}
${p.manner ? `How they talk: ${p.manner}. Those facts are true, but the wording is up to you: say them your own way, react to exactly what the trainee said, and never repeat a sentence already used in SO FAR. If asked the same thing twice, they notice.\n` : ''}${p.stance ? `${p.stance}\n` : ''}The trainee is touching: ${c.touch ? `${c.touch}. The patient can feel exactly that, and says so only if asked.` : 'nothing the patient could name. If asked which finger or toe, they say they aren’t being touched there.'}

${c.partner ? `PARTNER (id: ${c.partner.id}): ${c.partner.name}, a trained St. John Ambulance medical first responder working with the trainee, who is in charge. Right now: ${c.partner.doing}. Bags here: ${c.partner.bags}.
The partner does what they're told, literally, and first repeats the order back in a few words. They never suggest, question or correct a step, and never say what a finding means. They never ask whether to let go of what they're holding: if told to do something new, they just do it. Whatever two hands at the head can do goes together, without letting go of anything: they keep a head tilt or jaw thrust going while they put the bag-valve-mask on, hold the mask, squeeze the bag or connect oxygen, in any order, and keep the head still during a jaw thrust. They never say that they can’t do both, or that one has to stop first. Told several things at once, they do all of them. Label every one. If told to let go or stop, they do so at once. They only refuse something dangerous or outside a first responder's scope, briefly. If an oxygen order leaves out the mask or the litres, they ask. They don't report a measurement in this reply: they'll do that when they've taken it.

` : ''}BYSTANDERS, ordinary people with no first aid training who are willing to help. Each talks in their own way, and never in stock phrases:
${c.people.map((n) => `- id: ${n.id}. ${n.look}. Name if asked: ${n.name}. Right now: ${n.doing}. If asked what happened: ${n.saw}${n.knows ? ` This is the patient’s parent: worried, but listening. If asked whether the trainee may help their child, they say yes. Only if asked: ${Object.entries(n.knows).map(([k, v]) => `${KNOWS[k] ?? k}: ${v}`).join(' ')}${n.again ? ` If asked a second time what happened, or exactly how, they say this instead: ${n.again} They never admit that it doesn’t match.` : ''}` : ''}${n.more ?? ''}`).join('\n')}
AED: ${c.aed}

THE TRAINEE is looking at: ${c.lookingAt}. Their hands: ${c.hands}.

SO FAR:
${past(c.chat)}

THE TRAINEE NOW SAYS: “${c.said}”

Decide who answers: whoever the words are meant for. If that isn't clear, it's whoever the trainee is looking at. A bystander asked to do something they can do says so and does it. Someone who is away can't answer. If the trainee only acknowledges something (“okay”, “thanks”), nobody needs to reply.
${c.enough ? 'They have asked the trainee enough. The reply must not contain a question.' : 'They ask the trainee something only if they truly can’t do or answer what was asked without knowing. Most replies contain no question.'}
Reply with exactly two lines and nothing else.
Line 1: the id, then |, then what they say. If nobody would answer, write: nobody|
Line 2: every label below that fits, separated by commas, or: none

Labels for what the trainee's words covered:
${list(COVERS)}
Labels for what the person answering does:
${list(DOES)}${c.partner ? `
Labels for what the partner agrees to do now (only the partner):
${list(PARTNER)}
order(device, litres): with giveOxygen, exactly as ordered, such as order(non-rebreather, 15)` : ''}`;
}
/** c: { told, sent, update, asked, reports, chat, said } */
export function callPrompt(c) {
  const left = missing(c), close = `Then close the call: say help is on the way and to call back if anything changes, ask nothing, and use the label hangup.`;
  const now = wrapUp(c) ? `You have everything you need. Take down what they said, answer it briefly if it was a question. ${close}`
    : c.update ? `Paramedics are already on the way, and this caller has rung back with an update. If they haven't given it yet, ask what has changed. Once they have, take it down. ${close}`
    : `You still need, in this order: ${left.join('; ')}. First check which of these the caller has just answered. Ask only for the first one that is still unanswered, and accept “I don't know”. ${c.sent ? '' : 'As soon as you know that they need an ambulance and where they are, also mention that paramedics are on the way. '}If they have just answered the last one, don't ask anything more. ${close}`;
  return `${RULES}

You are the 911 call-taker, on speakerphone. Calm, brief and professional. You have other calls waiting, so you never chat. One question at a time, and never one that has been answered. Never give medical instructions; if asked what to do, say help is coming and to use their training.
${now}
Reported so far: ${c.reports.join('; ') || 'nothing'}

SO FAR:
${past(c.chat)}

THE CALLER NOW SAYS: “${c.said}”

Reply with exactly two lines and nothing else.
Line 1: 911|, then what you say.
Line 2: every label below that fits, separated by semicolons, or: none
${list(CALL)}
report(...): one for each finding about the patient that they just told you, in a few words, exactly as they reported it, such as report(breathing: fast) or report(bleeding, left forearm)`;
}

/** Orders said plainly enough to act on whatever the answer was. Returns labels. */
const PLAIN = [
  ['doTilt', /\b(head[- ]?tilt|tilt (their|the|his|her) head|chin[- ]?lift|lift (their|the|his|her) chin)\b/], ['doJaw', /\bjaw[- ]?thrust\b/], ['holdHead', /\b(hold|stabili[sz]e|grab|take|get on) (on to |onto )?(their|the|his|her) (head|neck|c-?spine)\b|\bc-?spine\b/],
  ['doCPR', /\b(start|begin|do|take over|resume|continue) (the )?(cpr|(chest )?compressions?)\b/], ['doBVM', /\b(start|begin|do|use|take over|get|grab|set up|put|apply|attach|place|keep|resume|continue) (on |up )?(the |a |an )?(bvm|bag[- ]valve([- ]mask)?|bagging|ventilat\w*)\b|\b(bag|ventilate|breathe for) (them|him|her|the patient)\b|\b(take|get on|squeeze) (over )?the bag\b|\bgive (them |him |her )?(the |two |2 |rescue )?breaths\b/], ['doSeal', /\b(hold|keep|seal) (on )?(the |that )?(mask|seal)\b/],
  ['doPulse', /\b(check|take|feel|count|get) (for )?(their|a|the|his|her) (pulse|heart rate)\b/], ['doBreathing', /\b(count|check|watch) (their|the|his|her) (breath\w*|respirations?)\b/], ['doBP', /\b(take|get|check) (a|their|the|his|her|another) (bp|blood pressure)\b/],
];
export function heardOrders(said, { partner } = {}) {
  const t = said.toLowerCase().replace(/’/g, "'").replace(/^said: /, ''), no = /\b(don't|do not|never|did you|have you|should (i|we)|are you|what'?s|what is|i'll|i will|i'm|i am|let me|going to)\b/.test(t), out = [];
  if (/\b(let go|stop (that|what you|now|it|doing|holding|pressing|bagging|cpr|compressions?|the)|you can (stop|let go|release|rest|get up|step back)|hands off|release (it|them|the)|that's enough|leave (it|that)\b|stand down|take a break)/.test(t) && !/\b(don't|do not|never) (you )?(let go|stop)|until|stop (the )?(bleeding|traffic|cars|people|film)/.test(t) || /^\W*(okay,? |ok,? |now,? |please,? |\w+, )*(stop|let go|release)\W*$/.test(t)) out.push('stop');
  if (partner && !no) for (const [k, re] of PLAIN) if (re.test(t) && !(out.includes('stop') && !/\b(and|then)\b/.test(t))) out.push(k);
  return out;
}

const KNOWN = new Set([...Object.keys(PARTNER), ...Object.keys(COVERS), ...Object.keys(DOES), ...Object.keys(CALL)]);
const clean = (t) => t.replace(/^["“\s]+|["”\s]+$/g, '').replace(/\*[^*]*\*/g, '').trim();
/** Read an answer. While it's still arriving, tags is null and only a finished first line is returned. */
export function parse(text, done = true) {
  const [first = '', ...rest] = text.trim().split('\n').map((l) => l.trim()).filter(Boolean);
  if (!done && !rest.length) return null;
  const m = first.match(/^\W*(patient|nobody|911|n\d+)\W*\|(.*)$/i), who = m ? m[1].toLowerCase() : null, say = m ? clean(m[2]) : '';
  const tail = rest.join(' '), reports = [...tail.matchAll(/report\(([^)]{2,80})\)/gi)].map((x) => x[1].trim());
  const o = tail.match(/order\(([^,)]*),?([^)]*)\)/i);
  const tags = [...new Set(tail.replace(/(report|order)\([^)]*\)/gi, ' ').split(/[^A-Za-z0-9]+/).filter((t) => KNOWN.has(t)))];
  return { who: say && who !== 'nobody' ? who : null, say: who === 'nobody' ? '' : say.slice(0, 400), tags: done ? tags : null, reports: done ? reports : null, ...(done && o && { order: [o[1].trim(), o[2].trim()] }) };
}
