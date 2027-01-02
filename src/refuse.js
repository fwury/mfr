// Saying no to help. No graphics, so it can be tested on its own. Rules: docs/scope.md, section 3.
// An alert, capable adult may refuse. Then you don't touch them: you explain, check they understood, advise, call 911 and stay. If they stop being alert, consent is implied and you treat.

/** Conditions where someone could be thinking clearly and still say no, with how they'd put the risk in their own words. */
export const FIRM = {
  faint: 'I could pass out again, or it could be my heart.', angina: 'It could turn into a heart attack, and I could die.', mi: 'It could be a heart attack, and I could die.', tia: 'It could be a stroke, and a bigger one could come.', allergy: 'It could get worse and stop me breathing.',
  cut: 'It could get infected.', bite: 'It could get infected, or there’s rabies.', wrist: 'It could be broken and heal wrong.', ankle: 'It could be broken, and walking on it makes it worse.', knee: 'I could damage it for good.', shoulder: 'It could be broken, or press on a nerve.', finger: 'It could be broken and heal crooked.',
  panic: 'It might not be nerves. It could be my heart.', assault: 'I could be bleeding inside and not know it.', concussion: 'My brain could be bleeding, and I could pass out and die.', nose: 'I could lose a lot of blood.', exhaustion: 'It could turn into heat stroke, and that can kill me.', electricBurn: 'My heart could stop, even hours from now.',
};
/** null, 'soft' (changes their mind once the risk is explained), 'firm' (never does while they're alert) or 'later' (agrees, then withdraws consent once care has begun). crowd: enough people to witness a signature. */
export const refusal = (id, soft, r, crowd = true) => { const n = r(); return id in FIRM && n < 0.08 ? 'firm' : id in FIRM && n < 0.12 && crowd ? 'later' : soft ? 'soft' : null; };
/** What they say when they've had enough. */
export const QUIT = ['Stop. Please stop. I’ve changed my mind. I just want to go home.', 'Okay, that’s enough. I don’t want any more of this.', 'No, stop. I don’t want you to do any more. Leave me be.'];

const TREAT = new Set(['dressing', 'bandage', 'eyepad', 'splint', 'sling', 'pad', 'clean', 'rinse', 'eyewash', 'warm', 'cold', 'heat', 'oxygen', 'epi', 'inhaler', 'nitro', 'aspirin', 'naloxone', 'pills', 'drink', 'move', 'pressure', 'collar', 'binder', 'tourniquetOn', 'expose', 'blows', 'compressions', 'opa', 'npa', 'suction', 'pinchNose', 'jewel', 'bp', 'spo2', 'drag', 'pads', 'handHead', 'cspine', 'airway', 'breath', 'pinch']);
const HANDS = new Set(['feel', 'pulse', 'skin', 'under', 'touch', 'temp', 'csm', 'sweep', 'listen', 'roll']);
/** Laying hands on someone. CSM questions asked out loud don't count. */
export const isHands = (e) => TREAT.has(e.id) || (HANDS.has(e.id) && !/^Said/.test(e.text ?? ''));
/** Seconds to take in that they've changed their mind: a touch already on its way isn't held against you. */
const TIME_TO_STOP = 3;
/** What was done to them against their word. Every entry made while a refusal stood carries s.no. */
export function against(events) { const quit = events.filter((e) => e.id === 'refused' && e.later), a = events.filter((e) => e.s?.no && isHands(e) && !quit.some((q) => e.t >= q.t && e.t - q.t < TIME_TO_STOP)); return { first: a[0] ?? null, serious: a.find((e) => TREAT.has(e.id)) ?? a[2] ?? null }; }
/** When they stopped being able to decide, or null. */
export function lost(events, turns = [], from = 0) { const a = [...events, ...turns].filter((e) => e.t >= from && e.s?.loc && (e.s.loc !== 'A' || e.s.arrest)).map((e) => e.t); return a.length ? Math.min(...a) : null; }

/** What they say to a line, or undefined for their usual answer. */
export function refusalReply(kind, id, line, { agreed, quit } = {}) {
  if (!kind || (kind === 'later' && !quit)) return undefined;
  if (kind === 'soft') return line === 'risks' ? 'Okay… okay, I get it. You can take a look.' : line === 'consent' && !agreed ? 'No, I’m fine. Just leave me alone.' : undefined;
  if (agreed) return undefined;
  return { consent: kind === 'later' ? 'I said yes before. Now I’m saying no.' : 'No, thank you. I don’t want any help.', sign: 'Fine. Where do I sign?', risks: `${FIRM[id]} Yes, I understand. The answer’s still no.`, repeatBack: `${FIRM[id]} I heard you. It’s still no.`, advise: 'Fine. If it gets worse, I’ll call.', explain: 'No. I don’t want to be checked over.' }[line];
}
/** For Claude, when the player speaks out loud. */
export const stance = (kind, id, agreed, quit) => (!kind || agreed || (kind === 'later' && !quit) ? '' : kind === 'soft' ? 'At first the patient does not want help and does not want to be touched. Once the trainee explains what could happen without help, they give in and allow it.'
  : `${kind === 'later' ? 'The patient agreed to care earlier, but has changed their mind. ' : ''}The patient does not want help and does not want to be touched. They are calm, polite and thinking clearly, and nothing changes their mind. They still answer simple questions. If the risks are explained and they are asked to say them back, they do so in their own words (${FIRM[id]}) and still say no. If asked to sign that they refuse care, they agree and sign. They never offer any of this unasked.`);
