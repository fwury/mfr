// Spoken conversation: what Claude is told about the scene, and how its answer is read. No browser code here.

/** What the player might cover in one sentence. The game logs these; it never says whether they were right. */
export const COVERS = {
  identify: 'says who they are, or that they are a first aider', dontmove: 'tells the patient not to move', voice: 'calls out or asks for a response to see if the patient is responsive',
  consent: 'asks permission to help', risks: 'explains what could happen if help is refused', explain: 'explains what they are about to do',
  orient: 'asks the patient’s name, the place, the day, or what they remember, to test alertness', moi: 'asks what happened', lossC: 'asks whether they passed out', when: 'asks when it started',
  sampleS: 'asks about symptoms or how they feel', sampleA: 'asks about allergies', sampleM: 'asks about medications', sampleP: 'asks about medical history or conditions', sampleL: 'asks about the last food or drink', sampleE: 'asks what they were doing beforehand',
  pain: 'asks about pain, where or how bad', breathQ: 'asks about breathing or chest pain', fast: 'asks for a smile, raised arms or a repeated phrase, to check for stroke',
  reassure: 'reassures the patient', advise: 'advises seeing a doctor or calling back if it gets worse', clear: 'tells everyone to stand clear', crowd: 'asks for people to be kept back',
};
const DOES = {
  call911: 'agrees to call 911 now', getAED: 'agrees to go and get an AED now', holdHead: 'agrees to hold the patient’s head still now', shown: 'was shown or told how to hold the head, as well as being asked', pressHere: 'agrees to take over pressing on the wound now', stopTraffic: 'agrees to go and stop the traffic, sleds or other people coming through', stop: 'was told to stop what they are doing',
  squeeze: 'the patient squeezes the trainee’s hands', pushFeet: 'the patient pushes with their feet', openMouth: 'the patient opens their mouth', openEyes: 'the patient opens their eyes',
};
/** What a partner can be told to do. Each label is a task in partner.js. */
export const PARTNER = { doPulse: 'check the pulse', doBreathing: 'count breathing', doBP: 'take a blood pressure', doSpO2: 'use the oximeter', doTemp: 'take a temperature', doPupils: 'check pupils', doCPR: 'start or take over compressions', doBVM: 'breathe for the patient with the bag-valve-mask', giveOxygen: 'give oxygen', doAED: 'put the AED on the patient', doRadio: 'radio for an ambulance', fetchBag: 'go back to the post for the first aid bag', fetchOxygen: 'go back for the oxygen bag', fetchAED: 'go back for the AED', fetchVitals: 'go back for the vitals bag' };
const CALL = { ambulance: 'they have now said they need an ambulance or paramedics, or described a medical emergency', location: 'they have now said where they are', hangup: 'the call is ending now, because the trainee said goodbye or hung up' };

const RULES = `You voice the characters in a first aid training simulator. The trainee is practising for a St. John Ambulance evaluation in Ontario, Canada, and is speaking out loud through speech recognition, so allow for misheard words.
Stay in character. Never hint at, suggest, confirm or correct a first aid step, a finding or a diagnosis, and never mention a game, a test or an AI. If the trainee asks for that kind of help, answer as an ordinary person who doesn't know. Only answer what was said or asked. Speak the way people really talk: one or two short sentences, plain words, no stage directions.`;
const list = (o) => Object.entries(o).map(([k, v]) => `${k}: ${v}`).join('\n');
const past = (chat) => (chat.length ? chat.map(([w, t]) => `${w}: ${t}`).join('\n') : '(nothing yet)');

const STATE = {
  A: 'Awake, alert and able to talk normally.',
  V: 'Drowsy. Reacts only when spoken to: eyes open briefly, then one or two slurred, confused words. Can’t give a history.',
  mute: 'Awake and frightened, but cannot speak, cough or make any sound. Never replies in words.',
  P: 'Does not react to voice at all. Never replies.', U: 'Unresponsive. Never replies.',
};
/** c: { patient: {name, age, sex, loc, facts, does}, people: [{id, look, name, doing, facts}], lookingAt, hands, aed, chat, said } */
export function scenePrompt(c) {
  const p = c.patient;
  return `${RULES}

PLACE: ${c.place ?? 'a paved plaza in a park, beside the community hall. Saturday afternoon'}.

PATIENT (id: patient), ${c.patient.pose ?? 'lying on the ground'}: ${p.name}, ${p.age}, ${p.sex}. ${STATE[p.loc]}
What the patient would say if asked, in their own words. Never volunteer it:
${p.facts.map(([q, a]) => `- ${q} → ${a}`).join('\n') || '- (nothing)'}

${c.partner ? `PARTNER (id: ${c.partner.id}): ${c.partner.name}, a trained St. John Ambulance medical first responder working with the trainee, who is in charge. Right now: ${c.partner.doing}. Bags here: ${c.partner.bags}.
The partner does what they're told, literally, and first repeats the order back in a few words. They never suggest, question or correct a step, and never say what a finding means. They only refuse something dangerous or outside a first responder's scope, briefly. If an oxygen order leaves out the mask or the litres, they ask. They don't report a measurement in this reply: they'll do that when they've taken it.

` : ''}BYSTANDERS, ordinary people with no first aid training who are willing to help:
${c.people.map((n) => `- id: ${n.id}. ${n.look}. Name if asked: ${n.name}. Right now: ${n.doing}. If asked what happened: ${n.saw}`).join('\n')}
AED: ${c.aed}

THE TRAINEE is looking at: ${c.lookingAt}. Their hands: ${c.hands}.

SO FAR:
${past(c.chat)}

THE TRAINEE NOW SAYS: “${c.said}”

Decide who answers: whoever the words are meant for. If that isn't clear, it's whoever the trainee is looking at. A bystander asked to do something they can do says so and does it. Someone who is away can't answer.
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
/** c: { known: {ambulance, location, sent}, reports, chat, said } */
export function callPrompt(c) {
  const k = c.known;
  return `${RULES}

You are the 911 call-taker, on speakerphone. Calm, brief and professional. Ask one question at a time, the way a real call-taker would: which service, where, what happened, the person's age, whether they are awake, whether they are breathing. Don't repeat a question that has been answered. Never give medical instructions; if asked what to do, say help is coming and to use their training.
Service needed: ${k.ambulance ? 'ambulance' : 'not said yet'}. Location: ${k.location ? 'known' : 'not said yet'}. ${k.sent ? 'Paramedics are already on the way. Take updates and note them.' : 'As soon as you know that they need an ambulance and where they are, tell them paramedics are on the way.'}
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
