// Content lists. The same items and lines appear in every call, in the same order.
import { LISTENING } from './mind.js';
/** The MFR kits, exactly as carried. The penlight in the oxygen kit is a second one. tool: opens or works by itself instead of being held. */
export const KITS = {
  bag: [
    { id: 'gloves', name: 'Gloves', qty: 5, unit: 'pair' }, { id: 'bandaid', name: 'Box of bandaids', qty: 1, reusable: true }, { id: 'gauze4', name: '4 × 4 gauze', qty: 10 }, { id: 'abdominal', name: 'Abdominal pad', qty: 2 },
    { id: 'eyepad', name: 'Eye pad', qty: 2 }, { id: 'roller', name: 'Gauze roll', qty: 6 }, { id: 'pressure', name: 'Pressure dressing', qty: 2 }, { id: 'triangular', name: 'Triangular bandage', qty: 10 },
    { id: 'tourniquet', name: 'Tourniquet', qty: 1 }, { id: 'sam', name: 'SAM splint', qty: 1 }, { id: 'cold', name: 'Cold pack', qty: 1 }, { id: 'heat', name: 'Heat pack', qty: 1 },
    { id: 'blanket', name: 'Shock blanket', qty: 2 }, { id: 'penlight', name: 'Penlight', qty: 1, reusable: true },
  ],
  oxygen: [
    { id: 'tank', name: 'Oxygen tank and key', qty: 1, reusable: true, tool: true }, { id: 'nrb', name: 'Non-rebreather', qty: 2, tool: true }, { id: 'cannula', name: 'Nasal cannula', qty: 1, tool: true }, { id: 'bvm', name: 'Bag-valve-mask', qty: 1, reusable: true },
    { id: 'maskAdult', name: 'Resus mask, adult', qty: 1, reusable: true }, { id: 'maskChild', name: 'Resus mask, child', qty: 1, reusable: true }, { id: 'maskInfant', name: 'Resus mask, infant', qty: 1, reusable: true },
    { id: 'opa', name: 'OPA', qty: 1 }, { id: 'npa', name: 'NPA and jelly', qty: 1 }, { id: 'suction', name: 'Manual suction', qty: 1, reusable: true }, { id: 'collar', name: 'Spinal collar', qty: 1 }, { id: 'binder', name: 'Pelvic binder', qty: 1 },
    { id: 'cuff', name: 'Blood pressure cuff', qty: 1, reusable: true }, { id: 'stethoscope', name: 'Stethoscope', qty: 1, reusable: true }, { id: 'oximeter', name: 'O₂ monitor', qty: 1, reusable: true }, { id: 'penlight', name: 'Penlight', qty: 1, reusable: true },
    { id: 'naloxone', name: 'Naloxone spray', qty: 2 },
  ],
  aed: [{ id: 'aspirin', name: 'Aspirin', qty: 1, reusable: true }],
};
/** What an off-duty first aider carries: the MFR first aid kit without what's outside their scope (the tourniquet and the penlight), plus a CPR mask and shears, which MFRs carry elsewhere. */
const NOT_SFA = /^(tourniquet|penlight)$/;
export const ITEMS = [KITS.bag[0], { id: 'mask', name: 'CPR mask', qty: 1 }, ...KITS.bag.slice(1).filter((i) => !NOT_SFA.test(i.id)), { id: 'shears', name: 'Trauma shears', qty: 1, reusable: true }];
export const SUPPLY = { sfa: ITEMS, mfr: Object.values(KITS).flat() };
export const supply = (level) => Object.fromEntries((SUPPLY[level] ?? ITEMS).map((i) => [i.id, i.qty]));
const ANY = Object.fromEntries([...SUPPLY.mfr, ...ITEMS].map((i) => [i.id, i]));
/** Things that don't run out: tools, and boxes with more than enough. */
export const lasts = (id) => !!ANY[id]?.reusable;
export const ITEM_NAME = { ...Object.fromEntries([...SUPPLY.mfr, ...ITEMS].map((i) => [i.id, i.name])), jacket: 'Folded jacket', bottle: 'Water bottle', boards: 'Wooden board', pads: 'AED pads', epi: 'Epinephrine auto-injector', inhaler: 'Blue inhaler', nitro: 'Nitroglycerin spray', pills: 'Pill bottle', juice: 'Juice box' };

const side = (n) => ({ [n + 'L']: 1, [n + 'R']: 1 });
export const REGION_NAME = {
  head: 'Head', face: 'Face and mouth', neck: 'Neck', chest: 'Chest', abdomen: 'Abdomen', pelvis: 'Pelvis', back: 'Back',
  ...Object.fromEntries([['shoulder', 'shoulder'], ['upperArm', 'upper arm'], ['forearm', 'forearm'], ['hand', 'wrist and hand'], ['thigh', 'thigh'], ['knee', 'knee'], ['shin', 'lower leg'], ['foot', 'ankle and foot']]
    .flatMap(([k, n]) => Object.keys(side(k)).map((r) => [r, (r.endsWith('L') ? 'Left ' : 'Right ') + n]))),
};

// id: what the sequence tracker looks for. a: the reply if alert.
export const TALK = [
  { topic: 'Introduce and get consent', lines: [
    { id: 'dontmove', t: 'Don’t move!', a: 'Okay. I’m staying still.' },
    { id: 'identify', t: 'Hi, I’m a first aider with St. John Ambulance.', a: 'Oh, thank goodness. Hi.' },
    { id: 'voice', t: 'Can you hear me? Open your eyes.', a: 'Yes, I can hear you.', v: 'Mmh… what?' },
    { id: 'langQ', t: 'Do you speak English?', a: 'Yes. Why?' },
    { id: 'consent', t: 'Can I help you?', a: 'Yes, please.' },
    { id: 'wayYesNo', t: 'Nod for yes, and shake your head for no.', a: 'Okay. But I can talk.' },
    { id: 'risks', t: 'Here’s what could happen if you refuse help. Can you repeat that back?', a: 'I understand. But I do want your help.' },
    { id: 'sign', t: 'Please sign here to say you’re refusing care.', a: 'Sign what? I haven’t refused anything.' },
    { id: 'explain', t: 'I’m going to check you over now. Tell me if anything hurts.', a: 'Okay, go ahead.' },
  ] },
  { topic: 'Alertness', lines: [
    { id: 'orient', t: 'What’s your name?', key: 'name' },
    { id: 'orient', t: 'Do you know where we are?', a: 'The park. By the community hall.', v: 'Home?' },
    { id: 'orient', t: 'Do you know what day it is?', a: 'Saturday, I think. Yes, Saturday.', v: 'I don’t… no.' },
    { id: 'orient', t: 'Do you remember what happened?', a: 'Yes, I remember all of it.', v: 'No…' },
  ] },
  { topic: 'What happened', lines: [
    { id: 'moi', t: 'What happened?', key: 'story' },
    { id: 'moi', t: 'Did you fall or hit your head?', a: 'No. I sat down, then lay down.' },
    { id: 'lossC', t: 'Did you black out at any point?', a: 'No, I don’t think so.' },
    { id: 'when', t: 'When did this start?', a: 'A few minutes ago.' },
    { id: 'normalQ', t: 'Is this normal for you?', a: 'No. I’m never like this.' },
    { id: 'hurtQ', t: 'Did somebody do this to you?', a: 'What? No, nobody did this.' },
    { id: 'safeQ', t: 'Do you feel safe at home?', a: 'Yes, I do.' },
  ] },
  { topic: 'SAMPLE history', lines: [
    { id: 'sampleS', t: 'What are you feeling right now?', key: 'symptom' },
    { id: 'sampleA', t: 'Do you have any allergies?', a: 'Penicillin. It gives me a rash.' },
    { id: 'sampleM', t: 'Do you take any medications?', a: 'Just vitamin D. Nothing else.' },
    { id: 'sampleP', t: 'Do you have any medical conditions?', a: 'No. I’m usually healthy.' },
    { id: 'sampleL', t: 'When did you last eat or drink, and what was it?', a: 'A sandwich and a coffee, around noon.' },
    { id: 'sampleE', t: 'What were you doing just before this?', a: 'Walking through the park on my way home.' },
  ] },
  { topic: 'Before giving medicine', lines: [
    { id: 'asaQ', t: 'Are you allergic to aspirin, or to pain relievers like ibuprofen?', a: 'No, I’m fine with those.' },
    { id: 'bleedQ', t: 'Any bleeding problems, black stools, or vomiting blood?', a: 'No, nothing like that.' },
    { id: 'injuryQ', t: 'Any injury or surgery in the last few weeks?', a: 'No.' },
    { id: 'doseQ', t: 'Have you already taken any of this medicine today? How much, and when?', a: 'No, none today.' },
    { id: 'edQ', t: 'Have you taken anything for erectile dysfunction or pulmonary hypertension in the last two days?', a: 'No.' },
  ] },
  { topic: 'Pregnancy', pack: 'birth', lines: [
    { id: 'pregWeeks', t: 'Are you pregnant? How many weeks?', key: 'weeks' },
    { id: 'pregFirst', t: 'Is this your first baby?', key: 'first' },
    { id: 'pregProb', t: 'Any problems with the pregnancy?', key: 'problems' },
    { id: 'pregApart', t: 'How far apart are the contractions?', key: 'apart' },
    { id: 'pregPush', t: 'Do you feel like you have to push?', key: 'urge' },
    { id: 'privacy', t: 'I’ll keep you covered, and keep people back.', a: 'Thank you.' },
  ] },
  LISTENING,
  { topic: 'Pain and breathing', lines: [
    { id: 'pain', t: 'Where does it hurt?', key: 'pain' },
    { id: 'painO', t: 'Did the pain come on suddenly?', key: 'onset', mfr: true },
    { id: 'painP', t: 'Does anything make it better or worse?', key: 'worse', mfr: true },
    { id: 'painQ', t: 'What does the pain feel like?', key: 'quality', mfr: true },
    { id: 'painR', t: 'Does it spread anywhere?', key: 'spread', mfr: true },
    { id: 'painS', t: 'How bad is it, from zero to ten?', key: 'score', mfr: true },
    { id: 'painT', t: 'How long has it hurt, and has it changed?', key: 'lasted', mfr: true },
    { id: 'pain', t: 'Does it hurt when I press here?', key: 'pain' },
    { id: 'breathQ', t: 'Is it hard to breathe?', a: 'No, my breathing’s fine.' },
    { id: 'breathQ', t: 'Does your chest hurt?', a: 'No.' },
  ] },
  { topic: 'Instructions', lines: [
    { id: 'say', t: 'Stay still and keep your head where it is.', a: 'Okay.' },
    { id: 'coach', t: 'Take slow, deep breaths with me.', a: 'Okay… okay.' },
    { id: 'cough', t: 'Cough as hard as you can.', a: 'Hrrgh, hrrgh.' },
    { id: 'fast', t: 'Smile for me.', a: 'Like this?' },
    { id: 'fast', t: 'Hold both arms up and close your eyes.', a: 'Okay.' },
    { id: 'fast', t: 'Repeat after me: “The sky is blue in Ottawa.”', a: 'The sky is blue in Ottawa.' },
    { id: 'csm', t: 'Wiggle your fingers.', move: 'wiggleFingers' },
    { id: 'csm', t: 'Wiggle your toes.', move: 'wiggleToes' },
    { id: 'csm', t: 'Squeeze my hands.', move: 'squeeze' },
    { id: 'csm', t: 'Push your feet against my hands.', move: 'pushFeet' },
  ] },
  { topic: 'Reassure and advise', lines: [
    { id: 'reassure', t: 'Help is on the way. I’m staying with you.', a: 'Thank you.' },
    { id: 'say', t: 'You’ll be totally fine.', a: 'How do you know?' },
    { id: 'say', t: 'You really should have been more careful.', a: 'That’s… not very helpful.' },
    { id: 'advise', t: 'If this gets worse, see a doctor or call 911.', a: 'I will.' },
  ] },
];
