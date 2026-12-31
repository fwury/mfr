// The tutorial: what to do next in emergency scene management, and the keys for it. No graphics, so it can be tested on its own.
// It reads the marking sheet as it stands, so it can never ask for something that isn't marked, or miss something that is.
// It names steps, never findings. A step that depends on a finding only appears once the player has made that check.
import { TAG } from './mci.js';
import { RAPID, HEAD_TO_TOE, rapidLeft } from './sim.js';
import { spotName, areaName } from './regions.js';
import { ITEM_NAME, SUPPLY, KITS } from './data.js';

export const PHASES = ['Scene survey', 'Primary survey', 'Secondary survey', 'Ongoing care'];
const LIMB = /(upperArm|forearm|hand|thigh|knee|shin|foot)[LR]$/, KIT = { bag: 'First aid kit', oxygen: 'Oxygen kit', aed: 'AED kit' };
const kitOf = (id) => Object.keys(KITS).find((k) => KITS[k].some((i) => i.id === id)) ?? 'bag', exact = (t) => new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');

/* How to do things. A key is [key, what it does, option?]: if that option is on screen under another key, the game shows that one instead. */
const PATIENT = /^Patient$/;
const ask = (c, words, who = 'patient') => ({ how: [['T', `${c.list ? 'Choose' : 'Say'} “${words}”`]], find: [exact(words), who === 'patient' ? PATIENT : exact(c.names[who] ?? 'Bystander')], at: who });
const tell = (c, words) => ({ how: [['T', `Tell your partner: “${words}”`]], find: [exact(words), exact(c.names.partner ?? 'Partner')], at: 'partner' });
const pose = (label, text) => ({ how: [['M', text ?? label]], find: [exact(label)], at: 'patient' });
/** What each tool looks like once it's in use. */
const TOOL = { penlight: 'light', suction: 'suction', cuff: 'cuff', mask: 'mask', bvm: 'bvm', roller: 'tie', triangular: 'tie', binder: 'tie', inhaler: 'puffer', epi: 'inject' };
/** Take something out, then use it on a part of the body. then: what the popup after it asks. */
const use = (c, id, at, place, then = [], find = []) => {
  const name = (c.mfr && SUPPLY.mfr.find((i) => i.id === id)?.name) || ITEM_NAME[id]; if (then.some(([k]) => k) && c.holding?.includes(TOOL[id])) return { how: then.filter(([k]) => k), find, at }; if (c.item === id) return { how: [['5', `Use it on ${place}`, /^Use the/], ...then], find, at };
  return { how: [['B', c.mfr ? `${KIT[kitOf(id)]}: ${name.toLowerCase()}` : `Take out the ${name.toLowerCase()}`], ['5', `Use it on ${place}`], ...then], find: [...find, exact(name), ...(c.mfr ? [exact(KIT[kitOf(id)])] : [])], at: 'bag' };
};
/** Things lying around: the water bottle, or what's in the patient's own bag. */
const water = (c, at, place) => (c.item === 'bottle' ? { how: [['5', `Pour it on ${place}`, /^Use the/]], at } : { how: [['Click', 'Pick up the water bottle'], ['5', `Pour it on ${place}`]], at: 'prop:bottle' });
const theirs = (c, id, at, place, then = []) => (then.length && c.holding?.includes(TOOL[id]) ? { how: then, at } : c.item === id ? { how: [['5', `Use it on ${place}`, /^Use the/], ...then], find: [/^Keep it in your hand/], at } : { how: [['Click', 'Open their own bag'], ['', `Take out the ${ITEM_NAME[id].toLowerCase()}${id === 'juice' ? '' : ', and read the label'}`]], find: [/^Keep it in your hand/, exact(ITEM_NAME[id])], at: 'prop:theirs' });
/** Setting the tank up by hand, one part at a time. */
const tank = (c, id, name, flow) => {
  const k = c.tank ?? {}, open = ['B', 'Oxygen kit: tank'], next = !k.open ? ['Turn the key to open the valve', /^Turn the key: open/] : k.tube !== id ? [`Plug in the ${name}`, exact(name)] : k.flow !== flow ? [`Set ${flow} litres`, new RegExp(`^${flow}$`)] : id === 'nrb' && !((k.full ?? 0) > 0.85) ? ['Fill the bag first', /^Hold the valve inside/] : ['Put it on them', /^Put it on them/];
  return { how: c.panel === 'X' ? [['', next[0]]] : [open, ['', next[0]]], find: [next[1], /^Oxygen tank/, exact(KIT.oxygen)], at: 'bag' };
};
const oxygen = (c, what, flow, device) => (c.partnerBusy || c.tank?.open ? tank(c, 'nrb', 'Non-rebreather', flow) : { how: [['T', `Tell your partner: “Give oxygen…”, then ${what}, ${flow} litres`], ['B', 'Or set up the oxygen tank yourself']], find: [/^Tell your partner/, ...(c.panel === 'XP' ? [device, new RegExp(`^${flow}$`)] : []), /^Give oxygen/, exact(c.names.partner ?? 'Partner')], at: 'partner' });
const cut = (part) => [['7', `Cut the clothing off the ${part} first`, /^Cut the/]];

/** Press a nail until it's pale, let go, and watch the colour come back. r: a hand or foot. */
const refill = (c, r) => { const s = r.at(-1), foot = /^foot/.test(r); return { how: c.holding?.includes('cap') ? (c.capped ? [['Esc', 'Let go once the colour is back']] : [['Space', 'Hold to press the nail, let go to watch the colour come back']]) : c.pressing ? [['Esc', 'That wasn’t the nail. Let go and try again']] : foot && !c.bareFoot?.[s] ? [['6', 'Take off the shoe', /^Take off the shoe/]] : [['3', `Press on a ${foot ? 'toenail' : 'fingernail'}`, /^Press firmly/]], at: (foot ? 'mark:toe' : 'mark:nail') + s }; };
/** What to do for each kind of care, in the words of an instruction. Anything left out needs no action, only a caution. */
const TREAT = {
  restUp: () => ['Help them rest, half sitting', pose('Prop up, half sitting')], visor: () => ['Lift the visor', { how: [['L', 'On the face', /^Lift the visor/]], at: 'face' }], helmetOff: () => ['Ease the helmet off, while someone holds the head', { how: [['Y', 'On the face', /^Ease the helmet off/]], at: 'face' }], getOff: (c) => ['Get it off without squeezing it', !c.bareSite ? { how: [['6', 'Move the clothing off it first', /^(Roll up|Take off the shoe|Lift the shirt)/]], at: c.site } : { how: [['L', 'On it', /^Get it off/]], find: [/^(Scrape|Grip|Slide)/], at: c.site }], sip: (c) => ['Give them water to sip', { ...water(c, 'face', 'the face'), find: [/^Give them a drink/] }], keepStill: (c) => ['Splint the bitten limb', use(c, 'sam', c.site, 'the limb')], layFlat: () => ['Lay them flat', pose('Lay flat on their back')], timeFit: (c) => ['Find out how long it’s been going on', ask(c, 'Did you see what happened?', 'bystander')], sitUp: () => ['Let them sit up to breathe', pose('Prop up, half sitting')], restDown: () => ['Have them lie down', pose('Lay flat on their back')],
  calm: (c) => ['Reassure them', ask(c, 'Help is on the way.')], coach: (c) => ['Coach their breathing', ask(c, 'Take slow, deep breaths with me.')],
  aedNear: (c) => ['Have an AED brought here, just in case', ask(c, 'Find an AED and bring it back here.', 'bystander')],
  fast: (c) => ['Check face, arms and speech', ask(c, 'Smile for me.')], onset: (c) => ['Ask when it started', ask(c, 'When did this start?')],
  chestQ: (c) => ['Ask about chest pain and breathing', ask(c, 'Does your chest hurt?')], headQ: (c) => ['Ask about hitting the head or blacking out', ask(c, 'Did you fall or hit your head?')],
  askSugar: (c) => ['Ask about medications, conditions and the last meal', ask(c, 'Do you take any medications?')], whatPoison: (c) => ['Ask what they took, and when', ask(c, 'When did this start?')], others: (c) => ['Ask the people nearby what they’ve noticed', ask(c, 'Did you see what happened?', 'bystander')],
  advise: (c) => ['Advise them to see a doctor', ask(c, 'If this gets worse, see a doctor')],
  oxygenLow: (c) => ['Give oxygen', oxygen(c, 'the non-rebreather', 15, /non-rebreather/i)], oxygenHigh: (c) => ['Give high-flow oxygen', oxygen(c, 'the non-rebreather', 15, /non-rebreather/i)],
  recovery: () => ['Turn them into the recovery position', pose('Turn into the recovery position')], headCheck: () => ['Feel the head for an injury', { how: [['Click', 'Press on the top and back of the head']], at: 'head' }],
  cool: (c) => ['Cool them with water', water(c, 'neck', 'the neck')], warm: (c) => ['Keep them warm', use(c, 'blanket', 'chest', 'the chest')],
  sampleAll: () => null, breathCheck: () => ['Watch their breathing again', { how: [['Q', 'On the chest: watch it rise and fall', /^Watch the chest/]], at: 'chest', timer: ['watch', 10] }],
  splint: (c) => ['Splint the injury', c.splinted ? use(c, 'triangular', c.injury, 'the splint, twice', [['', 'Fold it broad and tie it around'], ['Space', 'Pull it snug']], [/^Fold into a broad/]) : use(c, 'sam', c.injury, 'the injury')],
  sling: (c) => ['Support the arm in a sling', use(c, 'triangular', c.injury ?? c.site, 'the arm', [['', 'Pick a sling']], [/^Arm sling/])],
  splintToe: (c) => ['Strap the toe to the one beside it', use(c, 'roller', c.injury, 'the toes', [['Space', 'Pull it snug']])],
  splintHand: (c) => ['Splint or strap the finger', use(c, 'triangular', c.injury ?? c.site, 'the hand', [], [/^Arm sling/])],
  csm: (c) => { // someone who can't answer still has circulation to check
    const foot = /thigh|knee|shin|foot|hip|pelvis/.test(c.injury ?? ''), s = /R$/.test(c.injury ?? '') ? 'R' : 'L', name = 'Check circulation, sensation and movement beyond the injury';
    if (/[AV]/.test(c.loc)) return [name, ask(c, foot ? 'Wiggle your toes.' : 'Wiggle your fingers.')];
    return [name, refill(c, (foot ? 'foot' : 'hand') + s)];
  },
  bellyFeel: () => ['Feel all four parts of the abdomen', { how: [['Click', 'Press on it, and watch their face']], at: 'abdomen' }], cleanDress: (c) => (c.did('clean', 'rinse') ? ['Cover the cut', use(c, c.mfr ? 'gauze4' : 'gauzeS', c.site, 'the cut')] : ['Clean the cut', c.bareSite ? (c.mfr ? water(c, c.site, 'the cut') : use(c, 'wipe', c.site, 'the cut')) : { how: cut('wound'), at: c.site }]),
  epi: (c) => ['Give their own epinephrine', theirs(c, 'epi', 'thighL', 'the outer thigh', [['Space', 'Push it in and hold for 3 seconds']])], inhaler: (c) => ['Help them use their own inhaler', theirs(c, 'inhaler', 'face', 'the mouth', [!c.puffer ? ['R', 'Shake it first'] : c.puffer.pressed ? ['Enter', '“Hold your breath”, for about 10 seconds'] : c.puffer.n ? ['Esc', 'Put it away'] : !c.puffer.steps.includes('shake') ? ['R', 'Shake it'] : !c.puffer.steps.includes('out') ? ['U', '“Breathe all the way out”'] : ['Space', 'Press it as they breathe in slowly']])],
  nitro: (c) => rule(c, ['sampleA', 'edQ', 'doseQ']) ?? (c.nitroWait > 0 ? ['Wait until it’s been 5 minutes since their last dose', { how: [['F', 'Hold to speed up time']] }] : c.standing ? ['Have them sit down first', pose('Prop up, half sitting')] : ['Help them take their own nitroglycerin', theirs(c, 'nitro', 'face', 'the mouth')]),
  sugar: (c) => ['Give them something sugary', theirs(c, 'juice', 'face', 'the mouth')],
  jewel: () => ['Take off rings and watch before it swells', { how: [['V', 'On the hand', /^Take off rings/]], at: 'hand' }],
  coolBurn: (c) => ['Cool the burn with water', c.bareSite ? { ...water(c, c.site, 'the burn'), find: [/^Pour it over/] } : { how: cut('burn'), at: c.site }], flush: (c) => ['Rinse the chemical off with plenty of water', c.bareSite ? water(c, c.site, 'the burn, more than once') : { how: cut('burn'), at: c.site }], undress: (c) => ['Get the contaminated clothing off', { how: cut('burn').map(([k, , r]) => [k, 'Cut it off', r]), at: c.site }],
  burnCover: (c) => ['Cover it with a loose, dry dressing', c.bareSite ? use(c, c.mfr ? 'gauze4' : 'gauzeL', c.site, 'the burn') : { how: cut('burn'), at: c.site }],
  around: (c) => ['Build up dressings around the object', use(c, c.mfr ? 'gauze4' : 'gauzeL', c.site, 'the wound', [['', 'Build it up around the sides']], [/^Build it up/])], eyeCover: (c) => ['Cover the eye without pressing on it', use(c, c.mfr ? 'eyepad' : 'gauzeS', 'face', 'the face', [['', 'Around the object, never on it']], [/^Build it up/, /^Cover both/])],
  moist: (c) => ['Cover it with a moist dressing', use(c, c.mfr ? 'abdominal' : 'dressing', 'abdomen', 'the wound', [['', 'Wet it first']], [/^Wet it/])], eyeLoose: (c) => ['Cover the eye without pressing on it', use(c, c.mfr ? 'eyepad' : 'gauzeS', 'face', 'the face', c.mfr ? [['', 'Cover both eyes, so they stay still']] : [], [/^Cover both/])], eyeMoist: (c) => ['Cover the eye with a moist dressing', use(c, c.mfr ? 'gauze4' : 'gauzeS', 'face', 'the face', [['', 'Wet it first']], [/^Wet it/])], eyeRinse: (c) => ['Rinse the eyes with plenty of water', { ...water(c, 'face', 'the eyes'), find: [/^Pour it over/] }],
  part: () => ['Look after the finger', { how: [['Click', 'Pick it up'], ['', 'Wrap it, bag it, keep it cool']], find: [/^Wrap it in damp gauze/], at: 'prop:part' }], saveTooth: () => ['Look after the tooth', { how: [['Click', 'Pick it up by the crown'], ['', 'Keep it moist']], find: [/^Hold it by the crown/], at: 'prop:part' }],
  pinchNose: () => ['Pinch the soft part of the nose', { how: [['V', 'On the face', /^Pinch the nose/]], at: 'face' }], biteGauze: (c) => ['Have them bite on gauze', use(c, c.mfr ? 'gauze4' : 'gauzeS', 'face', 'the mouth')],
  aspirin: (c) => rule(c, ['asaQ', 'bleedQ', 'injuryQ', 'doseQ']) ?? ['Give aspirin: 2 tablets, chewed', use(c, 'aspirin', 'face', 'the mouth', [['', read(c, 'aspirin') ? 'Pick 2 tablets, chewed' : 'Read the label, then 2 tablets, chewed']], [...(read(c, 'aspirin') ? [] : [/^Read the label/]), /^2 tablets, chewed/, /^Back/])],
  naloxone: (c) => ['Give naloxone', use(c, 'naloxone', 'face', 'the nose', [['', read(c, 'naloxone') ? 'One spray, one nostril' : 'Read the label, then one spray in one nostril']], [...(read(c, 'naloxone') ? [] : [/^Read the label/]), /^Spray one nostril/, /^Back/])],
  binder: (c) => ['Put the pelvic binder on', use(c, 'binder', 'pelvis', 'the hips', [['', 'Level with the hips'], ['Space', 'Pull it snug']], [/level with/i])],
  coldPack: (c) => ['Put a cold pack on the injury', use(c, 'cold', c.injury, 'the injury', [['', 'Squeeze it, then wrap it in a cloth']], [/^Squeeze and shake/, /^Wrap it/])], heatPack: (c) => ['Warm the chest with a heat pack', use(c, 'heat', 'chest', 'the chest', [['', 'Squeeze it, then wrap it in a cloth']], [/^Squeeze and shake/, /^Wrap it/])],
};
/** What not to do, shown while you treat them. */
const CAREFUL = { nilByMouth: 'Nothing to eat or drink.', gentle: 'Move them as little as you can, and gently.', dontMove: 'Leave the hip the way you found it.', leaveIn: 'Leave the object where it is.', chestOpen: 'Leave the chest wound open, or cover it loosely.', earLoose: 'Let the ear drain. Don’t press on it or block it.' };
const EARLY = ['getOff', 'eyeMoist', 'eyeLoose', 'eyeRinse', 'undress', 'flush', 'coolBurn', 'epi', 'pinchNose'], LIFE = ['cpr', 'aed', 'breaths', 'openAir', 'mouthLook', 'cspine', 'bleed', 'dressing', 'cough', 'thrusts', 'chokeCPR', 'clearAir', 'air'];
/** Done at the end of the primary survey: positions, warmth, and medicine that can't wait. */
const NOW = ['restDown', 'layFlat', 'timeFit', 'sitUp', 'restUp', 'recovery', 'aedNear', 'coach', 'calm', 'inhaler', 'askSugar', 'sugar', 'cool', 'warm', 'heatPack'];
const QUESTIONS = ['onset', 'chestQ', 'headQ', 'whatPoison', 'others', 'sampleAll'];
const RESPONDS = { A: /^Awake and alert/, V: /^Responds to voice/, P: /^Responds to pain/, U: /^Unresponsive/ };
/** What has to be asked or read before each of these. */
const ASKED = { aspirin: ['asaQ', 'sampleA', 'bleedQ', 'doseQ', 'injuryQ'], nitro: ['edQ', 'doseQ', 'medCheck'] };
const RULES = { asaQ: ['Ask about an aspirin or pain reliever allergy', 'Are you allergic to aspirin'], bleedQ: ['Ask about bleeding problems', 'Any bleeding problems'], injuryQ: ['Ask about a recent injury or surgery', 'Any injury or surgery'], doseQ: ['Ask if they’ve already taken any today', 'Have you already taken any'], edQ: ['Ask about erectile dysfunction and pulmonary hypertension drugs', 'Have you taken anything for erectile dysfunction'], sampleA: ['Ask about allergies', 'Do you have any allergies?'] };
const rule = (c, ids) => { const id = ids.find((k) => !c.did(k) && !(k === 'sampleA' && c.did('asaQ'))); return id && [RULES[id][0], { why: 'Some people can’t have this medicine. Always check first.', ...ask(c, RULES[id][1]) }]; };
const read = (c, med) => c.events.some((e) => e.id === 'medCheck' && e.med === med);
/** The head-to-toe in order: head, neck, trunk, each leg, then each arm. */
const TOE = [...HEAD_TO_TOE.filter((g) => !/^(upper|lower)(Arm|Leg)|^(hand|foot)/.test(g[0])), ...['Leg', 'Arm'].flatMap((l) => ['L', 'R'].flatMap((s) => [`upper${l}${s}`, `lower${l}${s}`, `${l === 'Leg' ? 'foot' : 'hand'}${s}`]).map((k) => [k]))];
const ORIENT = 'Do you know what day it is?';
const SAMPLE = [['S', 'What are you feeling right now?'], ['A', 'Do you have any allergies?'], ['M', 'Do you take any medications?'], ['P', 'Do you have any medical conditions?'], ['L', 'When did you last eat or drink'], ['E', 'What were you doing just before this?']];
const OPQRST = [['O', 'Did the pain come on suddenly?', 'painO'], ['P', 'Does anything make it better or worse?', 'painP'], ['Q', 'What does the pain feel like?', 'painQ'], ['R', 'Does it spread anywhere?', 'painR', 'pain'], ['S', 'How bad is it, from zero to ten?', 'painS'], ['T', 'How long has it hurt, and has it changed?', 'painT', 'when']];
const HAZARD = { traffic: 'Get the traffic stopped', sleds: 'Get the sleds stopped', gas: 'Let fresh air in', fire: 'Turn off the heat', electric: 'Turn off the power', machine: 'Stop the machine' };

/** Everything still to do, most important first. */
function* steps(c) {
  const live = c.m.items.filter((i) => i.state === 'missed' && !i.harm), missed = (re) => live.some((i) => re.test(i.label)), care = (k) => live.some((i) => i.key === k), did = (...ids) => c.events.some((e) => ids.includes(e.id));
  const last = (re, f = () => true) => c.events.findLast((e) => re.test(e.id) && f(e))?.t ?? -1, turn = (k) => c.turns.findLast((t) => t.kind === k)?.t ?? -1;
  const step = (id, phase, what, o = {}) => ({ id, phase, do: what, ...o }), treat = (k, phase) => { const [what, o] = TREAT[k]?.(c) ?? []; return what && step(k, phase, what, { why: c.m.items.find((i) => i.key === k)?.why, ...o }); };
  const watch = { how: [['Q', 'On the chest: watch it rise and fall', /^Watch the chest/]], at: 'chest' }, neck = { how: [['2', 'Rest your fingers on the neck', /^(Rest your fingers|Feel the neck pulse)/]], at: 'artery' };
  const call = () => step('911', 1, c.call?.live ? 'Tell 911 what you need' : 'Call 911', c.call?.live ? { why: 'Stay on the line until they’re done.', how: [['P', c.list ? 'An ambulance, where you are, who’s hurt' : 'Say “Ambulance, please”, then where you are']], find: [/^Ambulance, please/, /^We’re /, /^One adult/] } : { why: 'The sooner they’re moving, the better.', ...(c.mfr && !c.partnerBusy ? { how: [['T', 'Tell your partner: “Radio for an ambulance.”'], ['P', 'Or call 911 yourself']], find: [/^Radio for an ambulance/, exact(c.names.partner ?? 'Partner'), /Call$/] } : { how: [['P', 'Call on speaker'], ['T', 'Or ask a bystander to call']], find: [/^Call 911, then/, /Call$/] }) });
  const helped = c.call?.sent || c.calling, need = c.m.items.some((i) => i.label === 'Called 911');

  /* scene */
  if (c.duty && !c.left) yield step('kit', 0, 'Take your kits', { why: 'You won’t know what you need until you get there.', how: [['1–3', 'Pick up all three'], ['Enter', 'Set off']], find: [/^AED kit(?!.*Taking)/, /^Oxygen kit(?!.*Taking)/, /^First aid kit(?!.*Taking)/, /^Set off/] });
  if (missed(/^Looked around/)) yield step('scan', 0, 'Look around before you go in', { why: 'Look for danger, how many people are hurt, and who can help.', how: [['Mouse', 'Turn all the way around']] });
  { const moving = !c.hazards.some((h) => /traffic|sleds/.test(h.kind)) && !did('guard') && (missed(/^Had the traffic/) ? 'traffic' : missed(/^Had the sleds/) ? 'sleds' : null); if (moving) yield step('guard', 0, HAZARD[moving], { why: 'You can’t help if you get hurt too.', ...(c.mfr ? tell(c, 'Stop anyone or anything from coming through here.') : ask(c, 'Stop anyone or anything from coming through here.', 'bystander')) }); }
  for (const h of c.hazards) yield step('hazard-' + h.kind, 0, HAZARD[h.kind] ?? 'Make it safe', { why: 'You can’t help if you get hurt too.', ...(h.control ? { how: [['Click', `Go to the ${h.control.toLowerCase()} and use it`]], at: 'control:' + h.control } : c.mfr ? tell(c, 'Stop anyone or anything from coming through here.') : ask(c, 'Stop anyone or anything from coming through here.', 'bystander')) });
  if (c.mci) { yield* triage(c, { step, call, watch, helped }); return; }
  if (c.spine && !did('dontmove', 'voice', 'tap')) yield step('still', 0, 'Tell them not to move', { why: 'The way they were hurt could have injured the spine. Come from their feet, so they don’t turn to look.', ...ask(c, 'Don’t move!') });
  if (!c.walked) yield step('reach', 0, 'Go to the patient', { how: [['W A S D', 'Walk'], ['Click', 'Kneel beside them']], at: 'patient' });
  /* still in a car */
  const leave = function* (why) { // the belt first, then out with the neck in line
    if (c.car.belt) yield step('belt', 0, 'Free them from the seat belt', { why: c.car.stuck ? 'The buckle won’t let go, so cut the belt. The shears are in your pocket.' : why, how: [['Click', 'On the buckle, by the hip'], ...(c.panel === 'BELT' ? [['', c.car.stuck ? 'Cut the belt' : 'Press the button']] : [])], find: [c.car.stuck ? /^Cut the belt/ : /^Press the button/], at: 'prop:carbelt' });
    yield step('getOut', 0, 'Get them out of the car', { why: `${why} Keep the head and neck in line as you go.`, how: [['M', 'Get them out of the car']], find: [/^Get them out/], at: 'patient' });
  };
  if (c.car && c.walked) {
    if (!c.car.open) yield step('door', 0, c.car.pulled ? 'Pull the door again, harder' : 'Open the car door', { why: c.car.pulled ? 'The crash has bent the frame. It moved, so it will open.' : 'You can’t check them or turn the engine off through the glass.', how: [['Click', 'On the car door']], at: 'prop:cardoor' });
    if (c.car.key) yield step('key', 0, 'Turn the engine off', { why: 'A running engine can start a fire, or move the car while you’re leaning into it.', how: [['Click', 'On the ignition, beside the steering wheel']], at: 'prop:carkey' });
    if (c.blaze && !c.blaze.clear) yield* leave('The fire under the hood is spreading, and danger comes first.');
  }
  if (c.blaze && !c.blaze.clear) yield step('drag', 0, 'Get them away from the fire', { why: 'It’s spreading, and you can’t put it out. Danger comes before everything else.', ...(c.holding?.includes('drag') ? { how: [['S', 'Walk backwards until you’re well clear']] } : { how: [['M', 'Drag them clear, by the shoulders']], find: [/^Drag them clear/], at: 'patient' }) });
  if (c.holding?.includes('drag')) yield step('lower', 0, 'Lower them gently', { why: 'You’re far enough away now.', how: [['Esc', 'Let go']] });
  if (c.lash) yield step('room', 0, 'Give them room', { why: 'They’re confused and frightened. Holding on makes it worse, and it passes faster without hands on them.', ...(c.lash.hands ? { how: [['Esc', 'Take your hands off']] } : c.lash.calm ? { how: [['F', 'Hold to speed up time, until they settle']] } : { ...ask(c, 'Help is on the way. I’m staying with you.') }) });
  if (c.angry && !c.angry.hostile) yield step('upset', 0, 'Settle the upset bystander', { why: 'They’re scared. Calm words or a small job usually do it.', how: [['T', `${c.list ? 'Choose' : 'Say'} “I can see you’re upset”`]], find: [/^I can see you’re upset/, exact(c.angry.name)], at: 'who:' + c.angry.id });
  if (c.angry?.hostile) yield !c.angry.backed ? step('back', 0, 'Get away from the aggressive bystander', { why: 'You can’t help anyone if you’re hurt.', how: [['W A S D', 'Go at least three big steps away']] }) : !c.angry.police ? step('police', 0, c.call?.live ? 'Tell 911 someone is threatening you' : 'Call 911 and ask for the police', { why: 'They’re the right service for this.', how: [['P', 'Say someone is threatening you']], find: [/^Someone is threatening/, /Call$/, ...(c.call?.sent ? [] : [/^Ambulance, please/, /^We’re /])] }) : step('clearOff', 0, 'Keep your distance until they leave', { why: 'Go back to the patient once it’s safe.', how: [['F', 'Hold to speed up time']] });
  if (c.fit) yield step('fit', 1, 'Let the seizure run its course', { why: 'Don’t hold them down or put anything in the mouth. Note the time, and check their breathing as soon as it stops.', how: [['F', 'Hold to speed up time']] });
  if (missed(/^Put on gloves/)) yield step('gloves', 0, 'Put on gloves', { why: 'They protect both of you.', how: [['B', c.mfr ? 'First aid kit: gloves' : 'Take out the gloves']], find: [/^Gloves/, exact(KIT.bag)], at: 'bag' });
  if (missed(/^Said who you are/)) yield step('identify', 0, 'Say who you are', { why: 'People need to know who’s helping them.', ...ask(c, 'Hi, I’m a first aider with St. John Ambulance.') });
  if (!did('voice', 'answered', 'tap', 'consent')) yield step('voice', 0, 'Check if they respond', { why: 'Start with your voice.', ...ask(c, 'Can you hear me? Open your eyes.') });
  if (c.loc !== 'A' && !(c.block && c.loc === 'V') && !did('tap') && !did('compressions', 'cprStart', 'partnerCPR')) yield step('tap', 0, 'Tap their shoulder and call out', { why: 'If they don’t answer your voice, try touch.', how: [['Q', 'On the shoulder', /^Tap the shoulder/]], at: 'shoulder' });
  if (/[PU]/.test(c.loc) && !c.arrest && !did('pinch')) yield step('pinch', 0, 'Pinch the shoulder muscle', { why: 'Voice, then touch, then pain: that’s how you find their level of response.', how: [['E', 'On the shoulder', /^Pinch the shoulder/]], at: 'shoulder' });
  { const ok = c.oriented ?? [], q = [['person', 'What’s your name?'], ['place', 'Do you know where we are?'], ['time', ORIENT]].filter(([k]) => !ok.includes(k)); if (missed(/^Checked if they know/) && q.length && c.loc === 'A') yield step('orient3', 0, 'Check they know who and where they are, and the day', { why: 'Alert and oriented to person, place and time. Only then can they properly consent.', n: `${3 - q.length} of 3`, ...ask(c, q[0][1]) }); }
  if (missed(/^Asked for consent/)) yield step('consent', 0, 'Ask if you can help', { why: 'An alert adult decides for themselves.', ...ask(c, 'Can I help you?') });
  if (missed(/^Explained the risk/)) yield step('risks', 0, 'Explain the risk of refusing help', { why: 'They can say no, but they have to understand what could happen.', ...ask(c, 'Here’s what could happen if you refuse help.') });

  /* choking */
  if (c.block && /[AV]/.test(c.loc)) {
    if (c.block.mild) { if (care('cough')) yield treatCough(c, step); yield step('cough-on', 1, 'Let them cough, and watch closely', { why: 'If they can’t cough or speak any more, start back blows.', how: [['F', 'Hold to speed up time']], at: 'patient' }); } else {
      const kind = c.events.findLast((e) => e.id === 'blows')?.kind, h = c.blow, thrust = h ? h.how !== 'back' : kind === 'back';
      const full = h && h.n >= 5, next = full ? !thrust : thrust; yield step('blows', 1, next ? `Give 5 ${c.large ? 'chest' : 'abdominal'} thrusts` : 'Give 5 back blows', { why: 'Go back and forth, five of each, until it comes out or they stop responding.', n: h && !full ? `${h.n} of 5` : null, how: h && !full ? [['Space', 'One firm push each']] : next ? [['V', c.large ? 'On the chest' : 'On the abdomen', c.large ? /^Chest thrusts/ : /^Abdominal thrusts/], ['Space', 'One firm push each']] : [['V', 'On the back', /^Back blows/], ['Space', 'One firm blow each']], at: next ? (c.large ? 'chest' : 'abdomen') : 'back' }); }
  }

  /* an alert adult who says no: nothing here touches them */
  if (c.saidNo) {
    const since = (...ids) => c.events.some((e) => ids.includes(e.id) && e.t >= (c.refusedAt ?? 0)), no = 'An alert adult can say no. Don’t touch them unless they agree.';
    if (c.holding?.some((h) => !/^(watch|look)$/.test(h))) yield step('letGo', 0, 'Let go of them', { why: no, how: [['Esc', 'Let go']] });
    if (!since('risks')) yield step('risks', 0, 'Explain what could happen without help', { why: no, ...ask(c, 'Here’s what could happen if you refuse help') });
    if (!c.soft) {
      if (!since('repeatBack') && missed(/^Had them say the risk back/)) yield step('repeatBack', 0, 'Have them say the risk back', { why: 'It shows they understood what they’re turning down.', ...ask(c, 'Here’s what could happen if you refuse help') });
      if (!did('orient')) yield step('orient', 0, 'Check they’re thinking clearly', { why: 'Only someone who knows who and where they are, and what day it is, can refuse.', ...ask(c, ORIENT) });
      if (missed(/^Watched their breathing without/)) yield step('watchOnly', 1, 'Watch their breathing from where you are', { why: 'You can still see how they’re doing.', ...watch, timer: ['watch', 10] });
      if (need && !helped) yield call();
      if (!since('advise')) yield step('advise', 3, 'Tell them when to get help', { why: 'They may change their mind later.', ...ask(c, 'If this gets worse, see a doctor') });
      if (c.quit && !did('signed')) yield step('sign', 3, 'Have them sign a refusal', { why: 'Once care has begun, a refusal is put in writing.', ...ask(c, 'Please sign here to say you’re refusing care.') });
      if (c.quit && missed(/^Had two people witness/)) { const who = c.witness; if (who) yield step('witness', 3, 'Have two people witness it', { why: 'They confirm the patient understood and chose this.', how: [['T', 'Ask each one: “Please sign here as a witness.”']], find: [/^Please sign here as a witness/, exact(who.name)], at: 'who:' + who.id }); }
      if (missed(/^Found out what happened/) && c.names?.bystander) yield step('moi', 1, 'Ask someone else what happened', { why: 'The patient can turn you down, but others may have seen it.', ...ask(c, 'Did you see what happened?', 'bystander') });
      if (missed(/^Explained what you were doing/) && !did('reassure', 'calm')) yield step('calm', 3, 'Reassure them', { why: 'They may trust you more, and change their mind.', ...ask(c, 'Help is on the way.') });
      if (missed(/^Wrote timed notes/)) yield step('notes', 3, 'Write down what happened, with the times', { why: 'A refusal needs a clear record. Two notes or more.', n: `${Math.min(2, c.notes.filter((n) => /\d/.test(n.time)).length)} of 2`, how: [['N', 'The time, then what was said or seen']] });
      yield step('stay', 3, 'Stay, and keep watching them', { why: 'If they stop being alert, you’re allowed to help.', ...watch, timer: ['watch', 10] });
    }
    return;
  }

  /* cardiac arrest, or choking until they collapse. Only once the player has checked. */
  if (c.arrest || (c.block && /[PU]/.test(c.loc))) {
    const since = c.arrestAt ?? turn('worse'), known = last(/^(breathing|pulse|partnerReport)$/, (e) => (e.secs ?? 9) >= 4) >= since || last(/^(compressions|cprStart|partnerCPR)$/) >= since;
    if (!known) yield step('check', 1, 'Check if they’re breathing', { why: 'No more than 10 seconds. Something may have changed.', ...watch, timer: ['watch', 6] });
    if (!helped) yield call(); if (!c.mfr && !c.aed && !did('aedSent')) yield step('aedNear', 1, 'Send someone for an AED', { why: 'An early shock is the best chance of restarting the heart.', ...ask(c, 'Find an AED and bring it back here.', 'bystander') });
    if (c.car) yield* leave('CPR only works on a flat, firm surface.');
    if (!c.flat) yield step('flat', 1, 'Lay them flat on their back', { why: 'Compressions only work on a flat, firm surface.', ...pose('Lay flat on their back') });
    const pushing = c.cpr || c.partner === 'cpr', a = c.aed, busy = a && /analysing|armed/.test(a.state);
    const set = c.events.findLast((e) => e.id === 'compressions'), blew = set ? c.events.filter((e) => e.id === 'breath' && e.t >= set.t).length : 0, fresh = c.events.filter((e) => e.id === 'breath' && e.t > c.t - 12).length, due = !c.mfr && !c.maskOn && set?.count >= 30 && set.t > last(/^(shock|aedAnalyse)$/) && blew < 2 && c.t - set.t < 45; // alone, 30 compressions are always followed by 2 breaths
    if (!pushing && !busy && !c.mask && !due && !(a && !did('aedAnalyse') && did('compressions', 'partnerCPR') && !(c.mfr && !c.partnerBusy))) yield step('cpr', 1, did('compressions', 'partnerCPR') ? 'Get back on the chest' : 'Start compressions', { why: 'Hard and fast, in the middle of the chest. Every pause lets blood flow drop.', ...(c.mfr && !c.partnerBusy ? { how: [['T', 'Tell your partner: “Start compressions.”'], ...(a ? [] : [['E', 'Or do them yourself, on the chest', /^Start compressions/]])], find: [/^Start compressions/, exact(c.names.partner ?? 'Partner')], at: 'chest' } : { how: [['E', 'On the chest', /^Start compressions/]], at: 'chest' }) });
    const early = c.cpr && c.cpr.n < 30 && a?.on && a.pads < 2; const relief = c.mfr && c.cpr && a && !a.on; // someone else has to push before an MFR leaves the chest for the AED
    if (c.cpr && (a?.on || (relief && !c.partnerBusy)) && a.pads < 2 && !early && !did('aedAnalyse')) yield c.mfr && !c.partnerBusy ? step('swap', 1, 'Have your partner take over compressions', { why: 'You need your hands for the AED, and the pushing shouldn’t stop.', how: [['T', 'Tell your partner: “Start compressions.”']], find: [/^Start compressions/, exact(c.names.partner ?? 'Partner')], at: 'partner' }) : step('swap', 1, 'Stop just long enough to put the pads on', { why: 'You need both hands. Be quick, then get back on the chest.', how: [['Esc', 'Let go of the chest']] });
    const spot = a?.plan?.[0] ?? 'Upper right chest', prep = a?.on && a.pads < 2 && c.bareChest && !c.cpr && a.prep?.[0]; if (prep && !busy) yield step('prep-' + prep, 1, { dry: 'Dry the chest', shave: 'Shave the chest', peel: 'Take the patch off' }[prep], { why: { dry: 'Pads won’t stick to wet skin.', shave: 'Pads have to lie flat on the skin. The razor is in the AED case.', peel: 'It’s where a pad has to go. Keep your gloves on, and wipe the skin.' }[prep], how: [['R', 'On the chest', /^Get the skin ready/]], find: [{ dry: /^Dry/, shave: /^Shave/, peel: /^Peel/ }[prep]], at: 'chest' });
    if (a && !early && !relief && (busy || !did('aedAnalyse') && (did('compressions', 'partnerCPR') || pushing) || (did('aedAnalyse') && c.t - last(/^aedAnalyse$/) > 125))) yield step('aed', 1, a.state === 'analysing' ? 'Stand clear' : a.state === 'armed' ? 'Clear everyone, then shock' : did('aedAnalyse') ? 'Let the AED check the heart again' : 'Use the AED', { why: a.state === 'analysing' ? 'Nobody touches them while it reads the heart.' : a.on && a.pads < 2 && spot !== 'Upper right chest' ? 'There’s a device under the skin on the upper right. Keep the pad about 2.5 cm away from it.' : 'It tells you what to do. Follow it.', at: a.pads < 2 && c.item === 'pads' ? 'chest' : 'prop:aed',
      ...(a.state === 'analysing' ? { how: c.holding?.length ? [['Esc', 'Let go of them']] : [['F', 'Hold to speed up time until it’s finished']] } : a.state === 'armed' ? { how: [['Click', 'Open the AED'], ['', 'Call “Everyone clear!”, then press Shock']], find: c.t - last(/^clear$/) < 12 ? [/^Shock/] : [/Everyone clear/] } : !a.on ? { how: [['Click', 'Open the AED and turn it on']], find: [/^On/] } : a.pads < 2 ? (c.bareChest ? { how: c.item === 'pads' ? [['5', a.pads ? 'Now the lower left side' : `${spot} first`, /^Use the/]] : [['Click', 'Open the AED and take out the pads']], find: [a.pads ? /^Lower left/ : exact(spot), /^Take out the pads/] } : { how: cut('chest'), at: 'chest' }) : { how: [['Click', 'Open the AED and press Analyse']], find: [/^Analyse/] }) });
    if (missed(/^Found out what happened/) && helped && !busy && (c.mfr || did('breath')) && (c.partner === 'cpr' || c.cpr?.n >= 30)) yield step('moi', 1, 'Ask what happened while CPR keeps going', { why: 'Someone may have seen it. Don’t stop pushing to ask.', ...ask(c, 'Did you see what happened?', 'bystander') });
    const intoMouth = c.cpr || c.holding?.some((h) => /^(airway|mask|bvm)$/.test(h)) ? [['1', c.cpr ? 'From where you are' : 'While you hold the airway open', /^Look in the mouth/]] : [c.spine ? ['R', 'Open the airway: jaw thrust', /^Jaw thrust/] : ['E', 'Open the airway: tilt the head', /^Tilt the head/], ['1', 'Then look in the mouth']]; // the mouth can only be seen with the airway open
    if (c.block?.loose) yield step('sweep', 1, 'Sweep it out', { why: 'You can see it, so you can take it out.', how: c.mouthView ? [['V', 'While you look in the mouth', /^Sweep out/]] : intoMouth, at: 'face' });
    if (c.block && (c.partner === 'cpr' || c.cpr?.n >= 30 || (!c.cpr && did('compressions'))) && last(/^(mouth|sweep)$/) < c.t - 25) yield step('mouth', 1, 'Look in the mouth before the breaths', { why: 'Compressions can push the object up. Take out only what you can see.', how: intoMouth, at: 'face' });
    if (c.cpr && (c.cpr.n % 30 || !c.cpr.n || c.mfr || fresh >= 2) && !(c.mfr && c.partner !== 'cpr' && c.cpr.n >= 30 && !relief)) yield step('push', 1, c.mfr ? 'Keep the compressions going' : '30 compressions', { why: 'Two a second, 5 cm deep, and let the chest come all the way back up.', n: c.mfr ? null : `${c.cpr.n % 30} of 30`, how: [['Space', 'Push, 100 to 120 a minute']], at: null });
    if (c.mfr && care('breaths')) yield step('breaths', 1, 'Give 2 breaths with the bag', { why: 'After every 30 compressions.', ...use(c, 'bvm', 'face', 'the face', [['Space', 'Squeeze until the chest rises']]) });
    if (c.mfr && missed(/^Gave high-flow oxygen/)) yield step('o2', 1, 'Connect oxygen to the bag', { why: '15 litres a minute.', ...(c.tank?.open && c.tank.tube === 'bvm' && c.tank.flow === 15 ? use(c, 'bvm', 'face', 'the face', [['Space', 'Squeeze until the chest rises']]) : tank(c, 'bvm', 'Bag-valve-mask', 15)) });
    if (!c.mfr) yield step('breaths', 1, 'Give 2 breaths, then 30 more compressions', { why: 'Keep going until the AED needs you to stop, they start to breathe, or paramedics take over.', ...(c.mask ? { n: `${Math.min(2, blew)} of 2`, how: blew >= 2 ? [['Esc', 'Back to compressions']] : [['Space', 'One breath, watch the chest rise']] } : c.maskOn ? (c.cpr ? { n: `${fresh} of 2`, how: [['R', 'One breath, without leaving the chest']], at: null } : { how: [['E', 'On the chest', /^Start compressions/]], at: 'chest' }) : use(c, 'mask', 'face', 'the face', [['Space', 'Give a breath']])) });
    if (c.partner === 'cpr' && missed(/^Wrote timed notes/)) yield step('notes', 1, 'Write down the times', { why: 'When CPR started, and each shock. Two notes or more.', n: `${Math.min(2, c.notes.filter((n) => /\d/.test(n.time)).length)} of 2`, how: [['N', 'The time, then what was done']] });
    yield step('keep', 1, 'Keep going', { why: 'Until they start to breathe, or paramedics take over. Swap who’s compressing every 2 minutes.', ...(c.cpr ? { how: [['Space', 'Keep the rhythm']] } : { how: c.bagging ? [['Space', 'Two breaths after every 30 compressions']] : [['8', 'Back to the bag', /^Squeeze the bag/], ['Space', 'Two breaths after every 30 compressions']], at: 'face' }) }); return;
  }

  /* something changed: start the primary survey again */
  { const w = Math.max(turn('worse'), turn('fitEnd'), turn('back')); if (w > 0 && w > last(/^(breathing|partnerReport)$/)) yield step('again', 1, 'Something has changed. Check their breathing again', { why: 'When a patient changes, go back to the primary survey.', ...watch, timer: ['watch', 10] }); }
  if (c.fluid > 0.2 && c.loc !== 'A' && (did('mouth', 'airway') || turn('vomit') > 0)) yield step('clear', 1, 'Clear their airway', { why: 'Anything in the mouth can be breathed into the lungs.', ...(c.mfr ? use(c, 'suction', 'face', 'the mouth', [['Space', 'Squeeze the handle']]) : pose('Roll onto their side')) });
  if (missed(/after the seizure/) || (turn('fitEnd') > 0 && !c.events.some((e) => e.id === 'move' && e.t > turn('fitEnd') && /side|recovery/.test(e.text)) && c.loc !== 'A')) yield step('recovery', 1, 'Turn them onto their side', { why: 'It keeps the airway clear while they come round.', ...pose('Turn into the recovery position') });

  /* what can't wait: life threats are treated as they're found */
  const w = c.wound, severe = w && !w.object && w.rate >= 100;
  if (care('bleed') && severe) yield step('bleed', 1, 'Press on the bleeding', { why: 'A life threat is treated as soon as you see it. Direct pressure comes first.', how: [['3', 'On the wound', /^Press firmly/]], at: w.region });
  if (c.tying) yield step('snug', 1, 'Pull it snug, not tight', { why: 'Blood still has to reach what’s below it.', how: [['Space', 'Hold to tighten, let go to tie']] });
  if (c.coming && (c.pressing || c.head)) yield step('coming', 1, 'Keep holding until they take over', { why: 'If you let go early, nobody is holding.', how: [['F', 'Hold to speed up time']] });
  if (c.pressing && c.helper && care('cspine')) yield step('overPress', 1, 'Hand the pressure over to someone', { why: 'The head needs holding, and you only have two hands.', how: [['3', 'Show them where', /^Ask someone to take over/]] });
  if (care('cspine') && !c.pressing) yield step('cspine', 0, 'Have the head held still', { why: `Until you know the spine isn’t injured.${c.mfr ? ' A collar is added if they have to be moved.' : ''}`, ...(c.mfr && !c.partnerBusy ? tell(c, 'Hold their head still.') : { how: [['Q', 'On the head', /^Hold the head still/]], at: 'head' }) });
  if (c.head && c.helper) yield step('over', 0, 'Hand the head over to someone', { why: 'You need your hands free for the rest.', how: [['7', 'Show them how', /^Ask someone to take over/]], find: [] });
  if (missed(/^Found out what happened/)) yield step('moi', 0, 'Find out what happened', { why: 'It tells you what injuries or illness to expect.', ...(c.loc === 'A' && !(c.block && !c.block.mild) ? ask(c, 'What happened?') : ask(c, 'Did you see what happened?', 'bystander')) });
  if (need && !helped && (c.loc !== 'A' || c.spine || severe || !c.trauma)) yield { ...call(), phase: 0 };

  /* primary: airway */
  if (care('visor')) yield treat('visor', 1); if (care('helmetOff') && !care('cspine')) yield treat('helmetOff', 1);
  if (missed(/^Opened or checked the airway/)) yield step('airway', 1, 'Open the airway', { why: 'The tongue can block it without a sound. Someone who’s talking has a clear airway.', how: [c.spine ? ['R', 'Jaw thrust, on the head: it keeps the neck still', /^Jaw thrust/] : ['E', 'Tilt the head, lift the chin', /^Tilt the head/]], at: 'face' });
  if (c.lay && !did('mouth', 'sweep', 'suction')) yield step('mouth', 1, 'Look in the mouth', { why: `Take out only what you can see.${c.mfr ? ' Suction clears fluid.' : ''}`, how: c.holding?.includes('airway') || !c.holding ? [['1', 'While you hold the airway open', /^Look in the mouth/]] : [c.spine ? ['R', 'Open the airway: jaw thrust', /^Jaw thrust/] : ['E', 'Open the airway: tilt the head', /^Tilt the head/], ['1', 'Then look in the mouth']], at: 'face' });
  if (missed(/^Kept the airway open/)) yield step('opa', 1, 'Put in an OPA', { why: 'They’re unresponsive, so they can’t hold their own airway open. If they gag, take it out.', ...use(c, 'opa', 'face', 'the mouth', [['', 'Measure it, then turn it past the roof of the mouth']], [...(c.sized ? [/roof/i] : []), /^Measure/, /roof/i]) });
  /* breathing */
  const pulseHere = /[AV]/.test(c.loc) ? { how: [['2', 'Rest your fingers on the wrist, below the thumb', /^Rest your fingers/]], at: 'mark:radial' + (c.wrist ?? 'L') } : neck;
  const pulse = step('pulse', 1, 'Check their pulse for 10 seconds', { why: `Times 6 for beats a minute. Feel the rate, the rhythm and the strength. ${/[AV]/.test(c.loc) ? 'They’re responsive, so use the wrist. If there’s nothing there, try the neck.' : 'They’re unresponsive, so use the neck.'}`, ...pulseHere, timer: ['pulse', 10] });
  if (missed(/^Checked breathing for/)) yield step('breathing', 1, 'Check their breathing for 10 seconds', { why: 'Times 6 for breaths a minute. Look at the rate, the rhythm and the depth. A gasp now and then isn’t breathing.', ...watch, timer: ['watch', 10] });
  if (c.rr < 8 && c.rr > 0) { // what bad breathing needs depends on the pulse
    if (c.car && !missed(/^Checked the pulse for/)) yield* leave('They can’t be given good breaths sitting up.');
    if (missed(/^Checked the pulse for/) && !c.bagging) yield { ...pulse, why: `A pulse means they need breaths. No pulse means CPR. ${pulse.why}` };
    if (care('breaths') || !c.mfr || c.partner !== 'bvm') yield step('breaths', 1, c.bagging ? 'Keep giving a breath every 5 seconds' : 'Breathe for them', { why: 'They have a pulse, but they aren’t breathing enough to stay alive.', ...(c.bagging ? { how: [['Space', 'One breath, watch the chest rise'], ['F', 'Hold to speed up time']] } : !c.flat ? pose('Lay flat on their back') : c.mfr && !c.partnerBusy ? tell(c, 'Breathe for them with the bag-valve-mask.') : use(c, c.mfr ? 'bvm' : 'mask', 'face', 'the face', [['Space', 'A breath every 5 seconds']])) });
  }
  for (const k of EARLY) if (care(k)) yield treat(k, 1);
  if (care('naloxone')) yield treat('naloxone', 1);
  if (missed(/^Used the oximeter/) && c.partnerJob !== 'spo2') yield step('spo2', 1, 'Put the oximeter on', { why: 'It’s part of checking breathing. The target is 92 to 96%.', ...(c.partnerBusy ? use(c, 'oximeter', 'hand' + (c.wrist ?? 'L'), 'a finger') : tell(c, 'Put the oximeter on.')) });
  for (const k of ['oxygenHigh', 'oxygenLow']) if (care(k) && c.partnerJob !== 'oxygen') yield treat(k, 1);
  /* circulation */
  if (missed(/^Checked the pulse for/)) yield pulse;
  if (!c.events.some((e) => e.id === 'skin' && e.region === 'head')) yield step('skin', 1, 'Feel their forehead', { why: 'Colour, temperature and condition. Normal is warm and dry. Pale, cool and damp is a sign of shock.', ...(c.feeling >= 3 ? { how: [['Esc', 'Let go once you’ve judged it']] } : { how: [['Z', 'On the head', /^Feel the forehead/]] }), at: 'head' });
  if (care('bleed') && !severe && (w?.found || !rapidLeft(c.events, ['feel', 'look']).length)) yield step('bleed', 1, 'Press on the bleeding', { why: 'Direct pressure comes first.', how: [['3', 'On the wound', /^Press firmly/]], at: w?.region });
  if (w && !w.object && w.at !== 'ear' && w.rate > 20 && did('pressure') && w.region && (LIMB.test(w.region) || w.region === 'head')) {
    if (!w.pad) yield step('pad', 1, 'Put a dressing on the wound', { why: 'Keep the pressure on while you do.', ...use(c, c.mfr ? 'gauze4' : 'gauzeL', w.region, 'the wound') }); else if (!w.wrap) yield step('wrap', 1, 'Bandage over the dressing', { why: 'It holds the pressure once you let go. Snug, not tight.', ...use(c, 'roller', w.region, 'the dressing', [['Space', 'Pull it snug']]) });
  }
  if (w?.wrap && !c.tying && missed(/^Rechecked circulation below/)) yield step('below', 1, 'Check circulation, sensation and movement below the bandage', { why: 'A bandage can be too tight. If the hand or foot is cold, numb or pale, loosen it.', ...TREAT.csm({ ...c, injury: w.region })[1] });
  const over = !rapidLeft(c.events, ['feel', 'look']).length, others = (c.also ?? []).filter((x) => x.found || over), dress = (x, p) => (!x.pad ? step('pad-' + x.region, p, 'Put a dressing on the other wound', { why: 'The first injury you see isn’t always the only one.', ...use(c, c.mfr ? 'gauze4' : 'gauzeL', x.region, 'the wound') }) : !x.wrap ? step('wrap-' + x.region, p, 'Bandage over that dressing', { why: 'Snug, not tight.', ...use(c, 'roller', x.region, 'the dressing', [['Space', 'Pull it snug']]) }) : null);
  for (const x of others) if (x.wound?.rate >= 60) { if (!x.pressed && !x.pad) yield step('press-' + x.region, 1, 'Press on the other bleeding wound', { why: 'It’s bleeding enough to matter.', how: [['3', 'On the wound', /^Press firmly/]], at: x.region }); const s = dress(x, 1); if (s) yield s; }
  { const left = rapidLeft(c.events, ['feel', 'look']); if (left.length && missed(/^Rapid body survey/)) yield step('rapid', 1, 'Rapid body survey', { why: `${c.trauma ? 'They’ve been hurt' : 'They aren’t fully alert'}, so check everywhere. A quick pass for life threats: bleeding, deformities, and a medical alert bracelet. Check your gloves for blood with G.`, n: `${RAPID.length - left.length} of ${RAPID.length}`, how: [...(c.touch === 'careful' ? [['Tab', 'Quick touch: a whole area with each click']] : []), ['Click', `Feel the ${lower(areaName(left[0]))}`]], at: 'area:' + left[0] }); }
  if (c.lungs && c.trauma && !did('listen')) yield step('listen', 1, 'Listen to the lungs in four places', { why: 'An extra, switched on in Settings. Compare left with right, top and bottom.', ...use(c, 'stethoscope', 'chest', 'the chest') });
  if (care('air')) yield step('air', 1, 'Let fresh air in', { how: [['Click', 'Open a window or door']] });
  if (care('binder')) yield treat('binder', 1);
  for (const k of NOW) if (care(k) && !(/^(sugar|inhaler|coach|askSugar)$/.test(k) && c.loc !== 'A')) { const s = treat(k, 1); if (s) yield { ...s, treat: true }; }
  if (need && !helped) yield call();

  /* secondary: history */
  const none = (what, name) => c.out?.[what] && !missed(new RegExp(`^Found out why ${name}`)) && did(...ASKED[what]) && !did(what) ? `${what === 'aspirin' ? 'Aspirin' : 'Nitroglycerin'} isn’t safe for them, so don’t give it.` : '';
  const careful = [...Object.keys(CAREFUL).filter((k) => c.care.includes(k)).map((k) => CAREFUL[k]), none('aspirin', 'aspirin'), none('nitro', 'their nitro')].filter(Boolean).join(' ') || undefined;
  if (c.cuff) yield step('cuffOn', 2, c.cuff.up < 160 ? 'Pump up the cuff' : c.cuff.mm > 45 ? 'Watch the needle as it falls' : 'Take the cuff off', { why: 'The first beat is the top number. If you’re listening, the last beat is the bottom one.', n: c.cuff.up < 160 ? 'to about 180' : null, how: c.cuff.up < 160 ? [['Space', 'Squeeze the bulb, again and again']] : c.cuff.mm > 45 ? [['R', 'Let the air out faster, once you have your numbers']] : [['Esc', 'Take it off']] });
  if (care('fast')) yield treat('fast', 2);
  const got = (x) => did('sample' + x, ...(x === 'E' ? ['moi'] : x === 'A' ? ['asaQ'] : [])), left = SAMPLE.filter(([x]) => !got(x)); if (missed(/^SAMPLE history/) && left.length && c.loc === 'A') yield step('sample', 2, 'Ask the SAMPLE questions', { why: 'Symptoms, Allergies, Medications, Past history, Last meal, Events before. Skip the last one if you already know.', careful, n: `${6 - left.length} of 6`, ...ask(c, left[0][1]) });
  { const left = OPQRST.filter(([, , ...ids]) => !did(...ids)); if (left.length && missed(/^OPQRST/) && c.loc === 'A') yield step('pain', 2, 'Ask about the pain: OPQRST', { why: 'Onset, Provocation, Quality, Region and radiation, Severity, Time. Only worth the time when the pain itself is the clue.', careful, n: `${6 - left.length} of 6`, ...ask(c, left[0][1]) }); }
  for (const k of QUESTIONS) if (care(k)) { const s = treat(k, 2); if (s) yield { ...s, careful }; }

  /* secondary: vitals, in order */
  const partner = (words, own) => (c.mfr && !c.partnerBusy ? { ...tell(c, words), how: [...tell(c, words).how, ...own.how.map(([k, t, r], i) => [k, i ? t : `Or: ${t[0].toLowerCase()}${t.slice(1)}`, r])] } : own);
  const said = last(/^(voice|tap|pinch|orient|answered)$/), first10 = c.events.find((e) => e.id === 'breathing' && e.secs >= 8)?.t ?? -1, at30 = (id) => c.events.findLast((e) => (e.id === id && e.secs >= 25) || (e.id === 'partnerReport' && e.task === id))?.t ?? -1;
  if (missed(/^Counted breathing for 30/) && c.loc !== 'A' && said < first10) yield step('again-loc', 2, 'Check how they respond now', { why: `The first vital sign.${c.mfr ? ' Eyes, voice and movement add up to the GCS.' : ' Alert, voice, pain or unresponsive.'}`, careful, ...ask(c, 'Can you hear me? Open your eyes.') });
  if (missed(/^Counted breathing for 30/) && c.partnerJob !== 'breathing') yield step('breathing30', 2, 'Count their breathing for 30 seconds', { why: 'Double it for breaths a minute. Rate, rhythm and depth.', careful, ...partner('Count their breathing.', watch), timer: ['watch', 30] });
  if (c.mfr && did('spo2', 'partnerReport') && at30('breathing') > 0 && missed(/^(Counted the pulse for 30|Took a blood pressure|Checked the pupils)/) && c.partnerJob !== 'spo2' && !c.partnerBusy && Math.max(last(/^spo2$/), last(/^partnerReport$/, (e) => e.task === 'spo2')) < at30('breathing') - 45) yield step('spo2-again', 2, 'Read the oximeter again', { why: 'Compare it with the first reading.', careful, ...tell(c, 'Put the oximeter on.') });
  if (missed(/^Counted the pulse for 30/) && c.partnerJob !== 'pulse') yield step('pulse30', 2, 'Count their pulse for 30 seconds', { why: `Double it for beats a minute. Rate, rhythm and strength. Use your watch. ${/[AV]/.test(c.loc) ? 'At the wrist, because they’re responsive.' : 'At the neck, because they’re unresponsive.'}`, careful, ...partner('Check their pulse and count it.', pulseHere), timer: ['pulse', 30] });
  if (missed(/^Took a blood pressure/) && c.partnerJob !== 'bp') yield step('bp', 2, 'Take a blood pressure', { why: 'Listen at the elbow for both numbers, or feel the wrist for the top one.', careful, ...(c.partnerBusy ? use(c, 'cuff', 'upperArm' + (c.wrist ?? 'L'), 'the upper arm', [['', 'Listen at the elbow']], [/^Listen at the elbow/]) : tell(c, 'Take a blood pressure.')) });
  if (at30('pulse') > 0 && missed(/^Checked the pupils/) && last(/^skin$/) < at30('pulse') - 60) yield step('skin-again', 2, 'Check the skin again', { why: 'Colour, temperature and condition. Compare it with before.', careful, ...(c.feeling >= 3 ? { how: [['Esc', 'Let go once you’ve judged it']] } : { how: [['Z', 'On the head', /^Feel the forehead/]] }), at: 'head' });
  if (missed(/^Checked the pupils/) && c.partnerJob !== 'pupils') yield step('pupils', 2, 'Check their pupils', { why: c.mfr ? 'PEARL: pupils equal and reactive to light. Note the size in millimetres.' : 'Are they equal, and what size?', careful, ...(c.mfr ? (c.partnerBusy ? use(c, 'penlight', 'face', 'the eyes', [['Space', 'Hold to shine it']]) : tell(c, 'Check their pupils with the penlight.')) : { how: c.looking ? [['V', 'Check the pupils', /^Check the pupils/]] : [['1', 'Look closely at the face', /^Look closely/], ['V', 'Then check the pupils']], at: 'eyes' }) });
  if (missed(/^Wrote timed notes/)) yield step('notes', 2, 'Write down what you found', { why: 'Two notes or more, each with the time from your watch.', careful, n: `${Math.min(2, c.notes.filter((n) => /\d/.test(n.time)).length)} of 2`, how: [['N', 'The time, then their vitals']] });

  /* secondary: head to toe, or just the part that hurts */
  { const felt = (k) => c.events.some((e) => e.id === 'feel' && e.spots?.includes(k)), left = TOE.filter((g) => !g.every(felt)), toe = missed(/^Head-to-toe/), limbs = missed(/^Checked circulation, sensation and movement in both/), bare = ['footL', 'footR', 'handL', 'handR'].filter((r) => r !== c.gone && !c.events.some((e) => e.id === 'csm' && e.region === r));
    const csm = (part) => { const r = bare.find((x) => x.startsWith(part)); return limbs && r && step('csm-' + part, 2, `Check circulation, sensation and movement in both ${part === 'foot' ? 'feet' : 'hands'}`, { why: 'Warmth and colour, feeling, and strength. Compare one side with the other.', careful, ...(/[AV]/.test(c.loc) ? ask(c, part === 'foot' ? 'Wiggle your toes.' : 'Wiggle your fingers.') : refill(c, r)) }); };
    if (left.length && toe && c.onSide) yield step('flatToe', 2, 'Lay them flat for the head-to-toe exam', { why: 'You can’t reach the side they’re lying on. Keep the head in line as they turn.', ...pose('Lay flat on their back') });
    const next = toe && left[0], arms = !next || c.skipped?.has('toe') || /Arm|hand/.test(next[0]); if (arms) { const s = csm('foot'); if (s) yield s; }
    if (next) { const g = next.filter((k) => !felt(k))[0], m = SPOT.exec(g); yield step('toe', 2, 'Head-to-toe exam', { why: 'Head, neck, chest, abdomen, pelvis, each leg, each arm. Look and feel for anything that isn’t right (DCAP-BTLS).', careful, n: `${TOE.length - left.length} of ${TOE.length}`, how: [...(c.touch === 'quick' ? [['Tab', 'Careful touch: one small part with each click']] : []), ['Click', `Feel the ${lower(spotName(m[1], m[2]))}${next.length > 1 ? ', both sides' : ''}`]], at: 'spot:' + g, spot: g }); }
    { const s = csm('hand'); if (s) yield s; }
    if (missed(/^Examined the part/) && c.look) yield step('local', 2, 'Examine the part that’s bothering them', { why: 'They’re alert and haven’t been injured all over, so a close look at one part is enough.', careful, how: [['1', `Look closely at the ${lower(c.nameOf(c.look))}`, /^Look closely/], ['Click', 'Then press gently']], at: c.look }); }

  /* secondary: treatment */
  if (care('aspirin') || missed(/^Found out why aspirin/)) yield { ...treat('aspirin', 2), careful };
  if (care('nitro') || missed(/^Found out why their nitro/)) yield { ...treat('nitro', 2), careful };
  if (care('csm')) yield { ...treat('csm', 2), careful };
  for (const i of live) if (i.key && ![...LIFE, ...EARLY, ...NOW, ...QUESTIONS, 'aspirin', 'nitro', 'csm', 'fast', 'advise'].includes(i.key) && !/^oxygen/.test(i.key)) { const s = treat(i.key, 2); if (s) yield { ...s, careful, treat: true }; }
  for (const x of others) if (x.wound) { const s = dress(x, 2); if (s) yield s; } else if (!x.held && !/chest|pelvis|abdomen/.test(x.region) && x.kind !== 'bruise') yield step('hold-' + x.region, 2, 'Support the other injury', { why: 'Moving it causes pain and more damage.', careful, ...(/shoulder|upperArm|forearm|hand/.test(x.region) ? use(c, 'triangular', x.region, 'the arm', [['', 'Pick a sling']], [/^Arm sling/]) : c.bag.sam > 0 ? use(c, 'sam', x.region, 'the injury') : c.item === 'jacket' ? { how: [['5', 'Use it beside the injury', /^Use the/]], at: x.region } : { how: [['Click', 'Pick up the jacket'], ['5', 'Use it beside the injury']], at: 'prop:jacket' }) });
  if (c.splint && c.splint.ties < 2) yield step('ties', 2, 'Tie the splint on, above and below', { why: 'A splint only works if it can’t slip.', n: `${c.splint.ties} of 2`, ...use(c, c.bag.triangular > 0 ? 'triangular' : 'roller', c.splint.region, 'the splint', [['', 'Fold it broad and tie it around'], ['Space', 'Pull it snug']], [/^Fold into a broad/]) });
  if (missed(/^Rechecked circulation below/)) yield step('below', 2, 'Check circulation, sensation and movement again', { why: 'Before and after: a bandage or splint can be too tight, and swelling makes it tighter.', ...TREAT.csm(c)[1] });
  if (missed(/^Six rights.*documentation/)) yield step('medNote', 2, 'Write down the medicine', { why: 'The sixth right is documentation: what you gave, how much, and when.', careful, how: [['N', 'The time, the medicine and the amount']] });
  { const w = Math.max(turn('worse'), turn('vomit'), turn('fitEnd')), sent = c.call?.sent || Infinity; if (w > sent && last(/^report$/) < w) yield step('update', 2, c.call?.live ? 'Tell 911 what’s changed' : 'Call 911 back with an update', { why: 'Paramedics plan around what you tell them.', how: [['P', 'How they’re responding now, and what you found']], find: [RESPONDS[c.loc], /Call/] }); }

  /* ongoing */
  if (missed(/^Explained what you were doing/)) yield step('calm', 3, 'Reassure them', { why: 'It keeps people calm and still.', ...ask(c, 'Help is on the way.') });
  if (care('advise')) yield treat('advise', 3);
  { const v = c.events.filter((e) => (/^(pulse|breathing)$/.test(e.id) && e.secs >= 8) || (e.id === 'partnerReport' && /pulse|breathing/.test(e.task))), at = v.at(-1)?.t, gap = (c.unstable ? 5 : 15) * 60; if (at !== undefined && c.t - at > gap - 30) yield step('repeat', 3, 'Take their vitals again', { why: c.unstable ? 'Every 5 minutes, because they’re unstable.' : 'Every 15 minutes, because they’re stable.', ...partner('Count their breathing.', watch), timer: ['watch', 10] }); }
  if (/^(breathing|pulse|bp|pupils|spo2)$/.test(c.partnerJob ?? '')) yield step('partnerWait', 3, `Let ${c.names?.partner ?? 'your partner'} finish`, { why: 'They’ll tell you what they find.', careful, how: [['F', 'Hold to speed up time']] });
  if (helped) yield step('wait', 3, 'Stay with them until the paramedics arrive', { why: 'Keep watching for changes. Get your handover ready: ' + (c.mfr ? 'ATMIST, plus allergies, medications and history. Age, Time, Mechanism, Injuries, Signs, Treatment.' : 'age, time, what happened, injuries, signs and treatment.'), careful, how: [['F', 'Hold to speed up time']] });
  yield step('done', 3, 'You’ve done the full sequence', { why: 'Not every call needs an ambulance. If you aren’t sure, call 911 (P).', careful, how: [['Esc', 'Menu: end the call here']], find: [/^End the call here/] });
}
const lower = (t) => t.replace(/^[A-Z](?!-)/, (c) => c.toLowerCase());
const SPOT = /^(.*?)([LR])?$/;
const treatCough = (c, step) => step('cough', 1, 'Tell them to keep coughing', { why: 'While they can still cough, coughing works best.', ...ask(c, 'Cough as hard as you can.') });

/** Many casualties: START first, for everyone, before anyone gets full care. c.mci: { at, since, right, list: [{ tag, gathered, d }] } */
function* triage(c, { step, call, watch, helped }) {
  const M = c.mci, n = M.list.length, tagged = M.list.filter((x) => x.tag).length, me = M.list[M.at], count = `${tagged} of ${n}`, since = (re, f = () => true) => c.events.findLast((e) => e.t >= M.since && re.test(e.id) && f(e))?.t ?? -1, all = (re) => c.events.some((e) => re.test(e.id));
  if (!c.walked) yield step('reach', 0, 'Go to the nearest person', { how: [['W A S D', 'Walk'], ['Click', 'Kneel beside them']], at: 'patient' });
  if (!all(/^gloves$/)) yield step('gloves', 0, 'Put on gloves', { why: 'You’ll be touching several people. Change them between patients when you can.', how: [['B', c.mfr ? 'First aid kit: gloves' : 'Take out the gloves']], find: [/^Gloves/, exact(KIT.bag)], at: 'bag' });
  if (!helped) yield { ...call(), phase: 0 };
  if (!all(/^walkers$/)) yield step('walkers', 0, 'Call for anyone who can walk', { why: 'It sorts out the minor injuries in one go. Whoever is left needs you first.', how: [['T', 'Talk to everyone: “If you can walk…”']], find: [/^If you can walk/, /^Everyone$/] });
  const next = me && !me.tag && !me.gathered ? M.at : M.list.map((x, i) => ({ ...x, i })).filter((x) => !x.tag).sort((a, b) => !!a.gathered - !!b.gathered || a.d - b.d)[0]?.i;
  if (next !== undefined && next !== M.at) yield step('go-' + next, 1, 'Go to the next person', { why: M.list[next].gathered ? 'Everyone needs a tag, even the people who walked to you.' : 'Less than a minute each. Don’t stop to treat anything except a blocked airway or heavy bleeding.', n: count, how: [['Click', 'Go to them']], at: 'cas:' + next });
  if (next !== undefined) {
    const id = (x) => `${x}-${next}`, tag = (why) => step(id('tag'), 1, 'Tie on a tag', { why, n: count, how: [['0', 'Triage tag', /^Triage tag/]], find: [exact(TAG[M.right][1])], at: 'chest' });
    if (me.gathered) yield tag('They walked to you, so they’re minor: green.');
    const w = c.wound, seen = since(/^breathing$/, (e) => e.secs >= 4), opened = since(/^airway$/);
    if (w && !w.object && w.rate >= 100 && since(/^(pressure|partnerDid|handPress)$/) < 0 && !c.pressing) yield step(id('bleed'), 1, 'Press on the heavy bleeding', { why: 'One of the two things you stop for.', n: count, how: [['3', 'On the wound', /^Press firmly/]], at: w.region });
    if (c.pressing && c.helper) yield step(id('over'), 1, 'Hand the pressure over to someone', { why: 'You have others to check. Someone who isn’t badly hurt can press.', n: count, how: [['3', 'Show them where', /^Ask someone to take over/]] });
    if (c.coming) yield step(id('coming'), 1, 'Keep pressing until they take over', { n: count, how: [['F', 'Hold to speed up time']] });
    if (seen < 0) yield step(id('breath'), 1, 'Are they breathing?', { why: 'If they are, is it more than 30 a minute? Ten seconds is enough: more than 5 breaths is too fast.', n: count, ...watch, timer: ['watch', 6] });
    if (c.rr < 1 && opened < 0) yield step(id('open'), 1, 'Open the airway', { why: 'A tongue that has fallen back can be all that’s stopping them. Try once, before you give up on anyone.', n: count, how: [['R', 'Jaw thrust, on the face', /^Jaw thrust/]], at: 'face' });
    if (opened > 0 && seen < opened) yield step(id('again'), 1, 'Are they breathing now?', { why: (me.bolt ? 'After lightning, someone who still isn’t breathing gets CPR first.' : 'If they aren’t, their tag is black. If they are, it’s red.'), n: count, ...watch, timer: ['watch', 6] });
    if (me.bolt && c.arrest) { if (!all(/^(partnerCPR|compressions|cprStart)$/)) yield step(id('push'), 1, 'Have your partner start compressions', { why: 'After lightning the order turns around: whoever isn’t breathing goes first, because their heart often starts again. The others are likely to live.', n: count, ...tell(c, 'Start compressions.') }); yield tag('Struck by lightning and not breathing: red, and first.'); }
    if (opened > 0 && M.right === 'red' && c.flat) yield step(id('side'), 1, 'Turn them onto their side', { why: 'Their airway has to stay open after you’ve moved on.', n: count, ...pose('Turn into the recovery position') });
    if (M.right === 'black') yield tag('Not breathing, even with the airway open: black. It’s hard, but others can still be saved.');
    if (opened > 0) yield tag('Breathing only once you opened the airway: red.');
    if (c.rr > 30) yield tag('More than 30 breaths a minute: red.');
    if (since(/^(pulse|csm)$/) < 0 && c.events.filter((e) => e.t >= M.since && e.id === 'touch' && /^hand/.test(e.region)).length < 2) yield step(id('pulse'), 1, 'Is there a pulse at the wrist?', { why: 'No pulse there means the blood isn’t reaching their hands. You can press on a fingernail instead: more than 2 seconds to turn pink is too slow.', n: count, how: [['2', 'Rest your fingers on the wrist, below the thumb', /^Rest your fingers/]], at: 'mark:radial' + (c.wrist ?? 'L'), timer: ['pulse', 5] });
    if (since(/^(voice|answered)$/) < 0) yield step(id('follow'), 1, 'Can they follow a simple instruction?', { why: 'If they can’t, their tag is red.', n: count, ...ask(c, 'Can you hear me? Open your eyes.') });
    yield tag('Red: over 30 breaths, no pulse at the wrist, over 2 seconds for the nail to turn pink, or can’t follow an instruction. Yellow: none of those, but they can’t walk.');
  }
  if (!all(/^numbers$/)) yield step('numbers', 2, c.call?.live ? 'Tell 911 the numbers' : 'Call 911 back with the numbers', { why: 'How many people, and how many of each colour. It decides how many ambulances come.', how: [['P', 'The numbers from your tags']], find: [/^The numbers from your tags/, /Call$/] });
  yield step('wait', 3, 'Look after the red tags first', { why: 'Then yellow. Check everyone again as you go, because a tag can change. When the ambulances arrive, send red first.', how: [['F', 'Hold to speed up time']] });
}

/** The step to show now. c.skipped: the ids of steps the player chose to skip. */
export function nextStep(c) { for (const s of steps(c)) if (s && !c.skipped?.has(s.id) && !(c.car && s.id !== 'getOut' && s.how?.[0]?.[0] === 'M')) { // nobody can be turned or laid down in a car seat
  const h = handsFirst(c, s); return h === s ? away(c, s) : h; } return null; }
/** While you're looking closely at one part, the keys belong to it. Say so before a step somewhere else. */
const SAME = (r) => (/^(head|face|eyes)$/.test(r) ? 'face' : r);
function away(c, s) {
  const [w, id] = (s.at ?? '').split(':'), r = w === 'artery' ? 'neck' : w === 'mark' ? (/^toe/.test(id) ? 'foot' : 'hand') + id.at(-1) : id ? null : w;
  if (!c.lookingAt || !r || s.how[0]?.[0] === 'Esc' || !s.how.some(([, , re]) => re) || SAME(c.lookingAt).startsWith(SAME(r))) return s;
  return /^(partner|bystander|patient|bag)$/.test(r) ? s : { ...s, how: [['Esc', `Look away from the ${lower(c.nameOf(c.lookingAt))} first`], ...s.how] };
}
/** If their hands are still busy with something the next step can't share, letting go comes first. */
const BOTH = /^(roller|triangular|pressure|blanket|sam|tourniquet|binder|collar|nrb|cannula|bvm|mask|cuff)$/;
function handsFirst(c, s) {
  const has = (id) => c.holding?.includes(id), needs = (c.item && BOTH.test(c.item) && s.how.some(([k]) => k === '5')) || s.how.some(([, , re]) => re?.source.startsWith('^Cut')), go = (t) => ({ ...s, how: [['Esc', t], ...s.how], find: undefined });
  if (has('light') && !/^(pupils|toe-eyes)$/.test(s.id) && s.how.some(([k, , re]) => k === 'Click' || re)) return go('Put the penlight away first');
  if (c.capped && /^(below|csm)$/.test(s.id)) return { ...s, how: [['Esc', 'Once the colour is back, let go']] };
  if (c.holding?.filter((id) => id === 'pressure').length > 1 && s.how.some(([, , re]) => re)) return go('Let go with one hand');
  if (c.mfr && s.id === 'aed' && has('cpr') && s.how[0][0] === 'Click') return go('Stop compressions, and be quick');
  if (needs && has('cpr')) return go('Stop compressions, and be quick'); if (needs && has('pressure')) return go('Let go of the wound, and carry straight on'); return s;
}
/** Every kind of care the tutorial can explain, or warn about. For the tests. */
export const COVERED = [...Object.keys(TREAT), ...Object.keys(CAREFUL), ...LIFE];
