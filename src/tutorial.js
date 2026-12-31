// The tutorial: what to do next in emergency scene management, and the keys for it. No graphics, so it can be tested on its own.
// It reads the marking sheet as it stands, so it can never ask for something that isn't marked, or miss something that is.
// It names steps, never findings. A step that depends on a finding only appears once the player has made that check.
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
const theirs = (c, id, at, place, then = []) => (then.length && c.holding?.includes(TOOL[id]) ? { how: then, at } : c.item === id ? { how: [['5', `Use it on ${place}`, /^Use the/], ...then], at } : { how: [['Click', 'Open their own bag'], ['', `Take out the ${ITEM_NAME[id].toLowerCase()}`]], find: [exact(ITEM_NAME[id])], at: 'prop:theirs' });
/** Setting the tank up by hand, one part at a time. */
const tank = (c, id, name, flow) => {
  const k = c.tank ?? {}, open = ['B', 'Oxygen kit: tank'], next = !k.open ? ['Turn the key to open the valve', /^Turn the key: open/] : k.tube !== id ? [`Plug in the ${name}`, exact(name)] : k.flow !== flow ? [`Set ${flow} litres`, new RegExp(`^${flow}$`)] : id === 'nrb' && !((k.full ?? 0) > 0.85) ? ['Fill the bag first', /^Hold the valve inside/] : ['Put it on them', /^Put it on them/];
  return { how: c.panel === 'X' ? [['', next[0]]] : [open, ['', next[0]]], find: [next[1], /^Oxygen tank/, exact(KIT.oxygen)], at: 'bag' };
};
const oxygen = (c, what, flow, device) => (c.partnerBusy ? tank(c, 'nrb', 'Non-rebreather', flow) : { how: [['T', `Tell your partner: “Give oxygen…”, then ${what}, ${flow} litres`], ['B', 'Or set up the oxygen tank yourself']], find: [/^Tell your partner/, ...(c.panel === 'XP' ? [device, new RegExp(`^${flow}$`)] : []), /^Give oxygen/, exact(c.names.partner ?? 'Partner')], at: 'partner' });
const cut = (part) => [['7', `Cut the clothing off the ${part} first`, /^Cut the/]];

/** What to do for each kind of care, in the words of an instruction. Anything left out needs no action, only a caution. */
const TREAT = {
  restUp: () => ['Help them rest, half sitting', pose('Prop up, half sitting')], sitUp: () => ['Let them sit up to breathe', pose('Prop up, half sitting')], restDown: () => ['Have them lie down', pose('Lay flat on their back')],
  calm: (c) => ['Reassure them', ask(c, 'Help is on the way.')], coach: (c) => ['Coach their breathing', ask(c, 'Take slow, deep breaths with me.')],
  aedNear: (c) => ['Have an AED brought here, just in case', ask(c, 'Find an AED and bring it back here.', 'bystander')],
  fast: (c) => ['Check face, arms and speech', ask(c, 'Smile for me.')], onset: (c) => ['Ask when it started', ask(c, 'When did this start?')],
  chestQ: (c) => ['Ask about chest pain and breathing', ask(c, 'Does your chest hurt?')], headQ: (c) => ['Ask about hitting the head or blacking out', ask(c, 'Did you fall or hit your head?')],
  askSugar: (c) => ['Ask about medications, conditions and the last meal', ask(c, 'Do you take any medications?')], whatPoison: (c) => ['Ask what they took, and when', ask(c, 'When did this start?')], others: (c) => ['Ask the people nearby what they’ve noticed', ask(c, 'Did you see what happened?', 'bystander')],
  advise: (c) => ['Advise them to see a doctor', ask(c, 'If this gets worse, see a doctor')],
  oxygenLow: (c) => ['Give oxygen', oxygen(c, 'the non-rebreather', 15, /non-rebreather/i)], oxygenHigh: (c) => ['Give high-flow oxygen', oxygen(c, 'the non-rebreather', 15, /non-rebreather/i)],
  recovery: () => ['Turn them into the recovery position', pose('Turn into the recovery position')], headCheck: () => ['Feel the head for an injury', { how: [['Click', 'Press on the top and back of the head']], at: 'head' }],
  cool: (c) => ['Cool them with water', water(c, 'chest', 'the chest, neck and arms')], warm: (c) => ['Keep them warm', use(c, 'blanket', 'chest', 'the chest')],
  sampleAll: () => null, breathCheck: () => ['Watch their breathing again', { how: [['Q', 'On the chest: watch it rise and fall', /^Watch the chest/]], at: 'chest', timer: ['watch', 10] }],
  splint: (c) => ['Splint the injury', c.splinted ? use(c, 'triangular', c.injury, 'the splint, twice', [['', 'Fold it broad and tie it around'], ['Space', 'Pull it snug']], [/^Fold into a broad/]) : use(c, 'sam', c.injury, 'the injury')],
  sling: (c) => ['Support the arm in a sling', use(c, 'triangular', c.injury ?? c.site, 'the arm', [['', 'Pick a sling']], [/^Arm sling/])],
  splintHand: (c) => ['Splint or strap the finger', use(c, 'triangular', c.injury ?? c.site, 'the hand', [], [/^Arm sling/])],
  csm: (c) => { // someone who can't answer still has circulation to check
    const foot = /thigh|knee|shin|foot|hip|pelvis/.test(c.injury ?? ''), s = /R$/.test(c.injury ?? '') ? 'R' : 'L', name = 'Check circulation, sensation and movement beyond the injury';
    if (c.loc === 'A') return [name, ask(c, foot ? 'Wiggle your toes.' : 'Wiggle your fingers.')];
    if (!foot) return [name, { how: [['2', 'Feel for a pulse at the wrist', /^Rest your fingers/]], at: 'mark:radial' + s, timer: ['pulse', 5] }];
    return [name, { how: c.holding?.includes('cap') ? [['Space', 'Hold to press the toenail, let go to watch the colour come back']] : c.bareFoot?.[s] ? [['3', 'Press on a toenail', /^Press firmly/]] : [['6', 'Take off the shoe', /^Take off the shoe/]], at: 'mark:toe' + s }];
  },
  bellyFeel: () => ['Feel all four parts of the abdomen', { how: [['Click', 'Press on it, and watch their face']], at: 'abdomen' }], cleanDress: (c) => (c.did('clean', 'rinse') ? ['Cover the cut', use(c, c.mfr ? 'gauze4' : 'gauzeS', c.site, 'the cut')] : ['Clean the cut', c.bareSite ? (c.mfr ? water(c, c.site, 'the cut') : use(c, 'wipe', c.site, 'the cut')) : { how: cut('wound'), at: c.site }]),
  epi: (c) => ['Give their own epinephrine', theirs(c, 'epi', 'thighL', 'the outer thigh', [['Space', 'Push it in and hold for 3 seconds']])], inhaler: (c) => ['Help them use their own inhaler', theirs(c, 'inhaler', 'face', 'the mouth', [['R', 'Shake it, then U, Space and Enter with their breath']])],
  nitro: (c) => (c.did('edQ') ? ['Help them take their own nitroglycerin', theirs(c, 'nitro', 'face', 'the mouth')] : ['Ask about erectile dysfunction drugs before nitroglycerin', ask(c, 'Have you taken anything for erectile dysfunction')]),
  sugar: (c) => ['Give them something sugary', theirs(c, 'juice', 'face', 'the mouth')],
  jewel: () => ['Take off rings and watch before it swells', { how: [['V', 'On the hand', /^Take off rings/]], at: 'hand' }],
  coolBurn: (c) => ['Cool the burn with water', c.bareSite ? water(c, c.site, 'the burn') : { how: cut('burn'), at: c.site }], flush: (c) => ['Rinse the chemical off with plenty of water', c.bareSite ? water(c, c.site, 'the burn, more than once') : { how: cut('burn'), at: c.site }], undress: (c) => ['Get the contaminated clothing off', { how: cut('burn').map(([k, , r]) => [k, 'Cut it off', r]), at: c.site }],
  burnCover: (c) => ['Cover it with a loose, dry dressing', c.bareSite ? use(c, c.mfr ? 'gauze4' : 'gauzeL', c.site, 'the burn') : { how: cut('burn'), at: c.site }],
  around: (c) => ['Build up dressings around the object', use(c, c.mfr ? 'gauze4' : 'gauzeL', c.site, 'the wound', [['', 'Build it up around the sides']], [/^Build it up/])], eyeCover: (c) => ['Cover the eye without pressing on it', use(c, c.mfr ? 'eyepad' : 'gauzeS', 'face', 'the face', [['', 'Around the object, never on it']], [/^Build it up/, /^Cover both/])],
  moist: (c) => ['Cover it with a moist dressing', use(c, c.mfr ? 'abdominal' : 'dressing', 'abdomen', 'the wound', [['', 'Wet it first']], [/^Wet it/])], eyeRinse: (c) => ['Rinse the eyes with plenty of water', { ...water(c, 'face', 'the eyes'), find: [/^Pour it over/] }],
  part: () => ['Look after the finger', { how: [['Click', 'Pick it up'], ['', 'Wrap it, bag it, keep it cool']], find: [/^Wrap it in damp gauze/], at: 'prop:part' }], saveTooth: () => ['Look after the tooth', { how: [['Click', 'Pick it up by the crown'], ['', 'Keep it moist']], find: [/^Hold it by the crown/], at: 'prop:part' }],
  pinchNose: () => ['Pinch the soft part of the nose', { how: [['V', 'On the face', /^Pinch the nose/]], at: 'face' }], biteGauze: (c) => ['Have them bite on gauze', use(c, c.mfr ? 'gauze4' : 'gauzeS', 'face', 'the mouth')],
  aspirin: (c) => ['Give aspirin: 2 tablets, chewed', use(c, 'aspirin', 'face', 'the mouth', [['', 'Pick 2 tablets, chewed']], [/^2 tablets, chewed/])], naloxone: (c) => ['Give naloxone', use(c, 'naloxone', 'face', 'the nose', [['', 'One spray, one nostril']], [/^Spray one nostril/])],
  binder: (c) => ['Put the pelvic binder on', use(c, 'binder', 'pelvis', 'the hips', [['', 'Level with the hips'], ['Space', 'Pull it snug']], [/level with/i])],
  coldPack: (c) => ['Put a cold pack on the injury', use(c, 'cold', c.injury, 'the injury', [['', 'Squeeze it, then wrap it in a cloth']], [/^Squeeze and shake/, /^Wrap it/])], heatPack: (c) => ['Warm the chest with a heat pack', use(c, 'heat', 'chest', 'the chest', [['', 'Squeeze it, then wrap it in a cloth']], [/^Squeeze and shake/, /^Wrap it/])],
};
/** What not to do, shown while you treat them. */
const CAREFUL = { nilByMouth: 'Nothing to eat or drink.', gentle: 'Move them as little as you can, and gently.', dontMove: 'Leave the hip the way you found it.', leaveIn: 'Leave the object where it is.', chestOpen: 'Leave the chest wound open, or cover it loosely.', earLoose: 'Let the ear drain. Don’t press on it or block it.' };
const EARLY = ['eyeRinse', 'undress', 'flush', 'coolBurn', 'epi', 'pinchNose'], LIFE = ['cpr', 'aed', 'breaths', 'openAir', 'mouthLook', 'cspine', 'bleed', 'dressing', 'cough', 'thrusts', 'chokeCPR', 'clearAir', 'air'];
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
  for (const h of c.hazards) yield step('hazard-' + h.kind, 0, HAZARD[h.kind] ?? 'Make it safe', { why: 'You can’t help if you get hurt too.', ...(h.control ? { how: [['Click', `Go to the ${h.control.toLowerCase()} and use it`]], at: 'control:' + h.control } : c.mfr ? tell(c, 'Stop anyone or anything from coming through here.') : ask(c, 'Stop anyone or anything from coming through here.', 'bystander')) });
  if (c.spine && !did('dontmove', 'voice', 'tap')) yield step('still', 0, 'Tell them not to move', { why: 'The way they were hurt could have injured the spine. Come from their feet, so they don’t turn to look.', ...ask(c, 'Don’t move!') });
  if (!c.walked) yield step('reach', 0, 'Go to the patient', { how: [['W A S D', 'Walk'], ['Click', 'Kneel beside them']], at: 'patient' });
  if (c.blaze && !c.blaze.clear) yield step('drag', 0, 'Get them away from the fire', { why: 'It’s spreading, and you can’t put it out. Danger comes before everything else.', ...(c.holding?.includes('drag') ? { how: [['S', 'Walk backwards until you’re well clear']] } : { how: [['M', 'Drag them clear, by the shoulders']], find: [/^Drag them clear/], at: 'patient' }) });
  if (c.holding?.includes('drag')) yield step('lower', 0, 'Lower them gently', { why: 'You’re far enough away now.', how: [['Esc', 'Let go']] });
  if (c.lash) yield step('room', 0, 'Give them room', { why: 'They’re confused and frightened. Holding on makes it worse, and it passes faster without hands on them.', ...(c.lash.hands ? { how: [['Esc', 'Take your hands off']] } : c.lash.calm ? { how: [['F', 'Hold to speed up time, until they settle']] } : { ...ask(c, 'Help is on the way. I’m staying with you.') }) });
  if (c.angry && !c.angry.hostile) yield step('upset', 0, 'Settle the upset bystander', { why: 'They’re scared. Calm words or a small job usually do it.', how: [['T', `${c.list ? 'Choose' : 'Say'} “I can see you’re upset”`]], find: [/^I can see you’re upset/, exact(c.angry.name)], at: 'who:' + c.angry.id });
  if (c.angry?.hostile) yield !c.angry.backed ? step('back', 0, 'Get away from the aggressive bystander', { why: 'You can’t help anyone if you’re hurt.', how: [['W A S D', 'Go at least three big steps away']] }) : !c.angry.police ? step('police', 0, c.call?.live ? 'Tell 911 someone is threatening you' : 'Call 911 and ask for the police', { why: 'They’re the right service for this.', how: [['P', 'Say someone is threatening you']], find: [/^Someone is threatening/, /Call$/, ...(c.call?.sent ? [] : [/^Ambulance, please/, /^We’re /])] }) : step('clearOff', 0, 'Keep your distance until they leave', { why: 'Go back to the patient once it’s safe.', how: [['F', 'Hold to speed up time']] });
  if (c.fit) yield step('fit', 1, 'Let the seizure run its course', { why: 'Don’t hold them down or put anything in the mouth. Note the time, and check their breathing as soon as it stops.', how: [['F', 'Hold to speed up time']] });
  if (missed(/^Put on gloves/)) yield step('gloves', 0, 'Put on gloves', { why: 'They protect both of you.', how: [['B', c.mfr ? 'First aid kit: gloves' : 'Take out the gloves']], find: [/^Gloves/, exact(KIT.bag)], at: 'bag' });
  if (missed(/^Said who you are/)) yield step('identify', 0, 'Say who you are', { why: 'People need to know who’s helping them.', ...ask(c, 'Hi, I’m a first aider with St. John Ambulance.') });
  if (!did('voice', 'answered', 'tap', 'consent')) yield step('voice', 0, 'Check if they respond', { why: 'Start with your voice.', ...ask(c, 'Can you hear me? Open your eyes.') });
  if (c.loc !== 'A' && !did('tap') && !did('compressions', 'cprStart', 'partnerCPR')) yield step('tap', 0, 'Tap their shoulder and call out', { why: 'If they don’t answer your voice, try touch.', how: [['Q', 'On the shoulder', /^Tap the shoulder/]], at: 'shoulder' });
  if (/[PU]/.test(c.loc) && !c.arrest && !did('pinch')) yield step('pinch', 0, 'Pinch the shoulder muscle', { why: 'Voice, then touch, then pain: that’s how you find their level of response.', how: [['E', 'On the shoulder', /^Pinch the shoulder/]], at: 'shoulder' });
  if (missed(/^Asked for consent/)) yield step('consent', 0, 'Ask if you can help', { why: 'An alert adult decides for themselves.', ...ask(c, 'Can I help you?') });
  if (missed(/^Explained the risk/)) yield step('risks', 0, 'Explain the risk of refusing help', { why: 'They can say no, but they have to understand what could happen.', ...ask(c, 'Here’s what could happen if you refuse help.') });

  /* choking */
  if (c.block && c.loc === 'A') {
    if (c.block.mild) { if (care('cough')) yield treatCough(c, step); yield step('cough-on', 1, 'Let them cough, and watch closely', { why: 'If they can’t cough or speak any more, start back blows.', how: [['F', 'Hold to speed up time']], at: 'patient' }); } else {
      const kind = c.events.findLast((e) => e.id === 'blows')?.kind, h = c.blow, thrust = h ? h.how !== 'back' : kind === 'back';
      const full = h && h.n >= 5, next = full ? !thrust : thrust; yield step('blows', 1, next ? `Give 5 ${c.large ? 'chest' : 'abdominal'} thrusts` : 'Give 5 back blows', { why: 'Go back and forth, five of each, until it comes out or they stop responding.', n: h && !full ? `${h.n} of 5` : null, how: h && !full ? [['Space', 'One firm push each']] : next ? [['V', c.large ? 'On the chest' : 'On the abdomen', c.large ? /^Chest thrusts/ : /^Abdominal thrusts/], ['Space', 'One firm push each']] : [['V', 'On the back', /^Back blows/], ['Space', 'One firm blow each']], at: next ? (c.large ? 'chest' : 'abdomen') : 'back' }); }
  }

  /* an alert adult who says no: nothing here touches them */
  if (c.saidNo) {
    const since = (...ids) => c.events.some((e) => ids.includes(e.id) && e.t >= (c.refusedAt ?? 0)), no = 'An alert adult can say no. Don’t touch them unless they agree.';
    if (c.holding?.length) yield step('letGo', 0, 'Let go of them', { why: no, how: [['Esc', 'Let go']] });
    if (!since('risks')) yield step('risks', 0, 'Explain what could happen without help', { why: no, ...ask(c, 'Here’s what could happen if you refuse help') });
    if (!c.soft) {
      if (!since('repeatBack') && missed(/^Had them say the risk back/)) yield step('repeatBack', 0, 'Have them say the risk back', { why: 'It shows they understood what they’re turning down.', ...ask(c, 'Here’s what could happen if you refuse help') });
      if (!did('orient')) yield step('orient', 0, 'Check they’re thinking clearly', { why: 'Only someone who knows who and where they are, and what day it is, can refuse.', ...ask(c, ORIENT) });
      if (missed(/^Watched their breathing without/)) yield step('watchOnly', 1, 'Watch their breathing from where you are', { why: 'You can still see how they’re doing.', ...watch, timer: ['watch', 10] });
      if (need && !helped) yield call();
      if (!since('advise')) yield step('advise', 3, 'Tell them when to get help', { why: 'They may change their mind later.', ...ask(c, 'If this gets worse, see a doctor') });
      if (c.quit && !did('signed')) yield step('sign', 3, 'Have them sign a refusal', { why: 'Once care has begun, a refusal is put in writing.', ...ask(c, 'Please sign here to say you’re refusing care.') });
      if (c.quit && missed(/^Had two people witness/)) { const who = c.witness; if (who) yield step('witness', 3, 'Have two people witness it', { why: 'They confirm the patient understood and chose this.', how: [['T', 'Ask each one: “Please sign here as a witness.”']], find: [/^Please sign here as a witness/, exact(who.name)], at: 'who:' + who.id }); }
      yield step('stay', 3, 'Stay, and keep watching them', { why: 'If they stop being alert, you’re allowed to help.', ...watch, timer: ['watch', 10] });
    }
    return;
  }

  /* cardiac arrest, or choking until they collapse. Only once the player has checked. */
  if (c.arrest || (c.block && /[PU]/.test(c.loc))) {
    const since = c.arrestAt ?? turn('worse'), known = last(/^(breathing|pulse|partnerReport)$/, (e) => (e.secs ?? 9) >= 4) >= since || last(/^(compressions|cprStart|partnerCPR)$/) >= since;
    if (!known) yield step('check', 1, 'Check if they’re breathing', { why: 'No more than 10 seconds. Something may have changed.', ...watch, timer: ['watch', 6] });
    if (!helped) yield call(); if (!c.mfr && !c.aed && !did('aedSent')) yield step('aedNear', 1, 'Send someone for an AED', { why: 'An early shock is the best chance of restarting the heart.', ...ask(c, 'Find an AED and bring it back here.', 'bystander') });
    if (!c.flat) yield step('flat', 1, 'Lay them flat on their back', { why: 'Compressions only work on a flat, firm surface.', ...pose('Lay flat on their back') });
    const pushing = c.cpr || c.partner === 'cpr', a = c.aed, busy = a && /analysing|armed/.test(a.state);
    if (!pushing && !busy && !c.mask && !(a && !did('aedAnalyse') && did('compressions', 'partnerCPR'))) yield step('cpr', 1, did('compressions', 'partnerCPR') ? 'Get back on the chest' : 'Start compressions', { why: 'Hard and fast, in the middle of the chest. Every pause lets blood flow drop.', ...(c.mfr && !c.partnerBusy ? { how: [['T', 'Tell your partner: “Start compressions.”'], ['E', 'Or do them yourself, on the chest', /^Start compressions/]], find: [/^Start compressions/, exact(c.names.partner ?? 'Partner')], at: 'chest' } : { how: [['E', 'On the chest', /^Start compressions/]], at: 'chest' }) });
    if (a && (busy || !did('aedAnalyse') && (did('compressions', 'partnerCPR') || pushing) || (did('aedAnalyse') && c.t - last(/^aedAnalyse$/) > 125))) yield step('aed', 1, a.state === 'analysing' ? 'Stand clear' : a.state === 'armed' ? 'Clear everyone, then shock' : did('aedAnalyse') ? 'Let the AED check the heart again' : 'Use the AED', { why: a.state === 'analysing' ? 'Nobody touches them while it reads the heart.' : 'It tells you what to do. Follow it.', at: a.pads < 2 && c.item === 'pads' ? 'chest' : 'prop:aed',
      ...(a.state === 'analysing' ? { how: c.holding?.length ? [['Esc', 'Let go of them']] : [['F', 'Hold to speed up time']] } : a.state === 'armed' ? { how: [['Click', 'Open the AED'], ['', 'Call “Everyone clear!”, then press Shock']], find: c.t - last(/^clear$/) < 12 ? [/^Shock/] : [/Everyone clear/] } : !a.on ? { how: [['Click', 'Open the AED and turn it on']], find: [/^On/] } : a.pads < 2 ? (c.bareChest ? { how: c.item === 'pads' ? [['5', a.pads ? 'Now the lower left side' : 'Upper right chest first', /^Use the/]] : [['Click', 'Open the AED and take out the pads']], find: [a.pads ? /^Lower left/ : /^Upper right/, /^Take out the pads/] } : { how: cut('chest'), at: 'chest' }) : { how: [['Click', 'Open the AED and press Analyse']], find: [/^Analyse/] }) });
    if (c.block && !did('mouth')) yield step('mouth', 1, 'Look in the mouth before each breath', { why: 'Take out only what you can see.', how: [['1', 'During compressions', /^Look in the mouth/], ['V', 'Sweep it out', /^Sweep out/]], at: 'face' });
    if (c.cpr && (c.cpr.n % 30 || !c.cpr.n || c.mfr) && !(c.mfr && c.partner !== 'cpr' && c.cpr.n >= 30)) yield step('push', 1, c.mfr ? 'Keep the compressions going' : '30 compressions', { why: 'Two a second, 5 cm deep, and let the chest come all the way back up.', n: c.mfr ? null : `${c.cpr.n % 30} of 30`, how: [['Space', 'Push, 100 to 120 a minute']], at: null });
    if (c.mfr && care('breaths')) yield step('breaths', 1, 'Give 2 breaths with the bag', { why: 'After every 30 compressions.', ...use(c, 'bvm', 'face', 'the face', [['Space', 'Squeeze until the chest rises']]) });
    if (c.mfr && missed(/^Gave high-flow oxygen/)) yield step('o2', 1, 'Connect oxygen to the bag', { why: '15 litres a minute.', ...tank(c, 'bvm', 'Bag-valve-mask', 15) });
    if (!c.mfr) yield step('breaths', 1, 'Give 2 breaths, then 30 more compressions', { why: 'Keep going until the AED needs you to stop, they start to breathe, or paramedics take over.', ...(c.mask ? { how: [['Space', 'One breath, watch the chest rise'], ['Esc', 'Then back to compressions']] } : c.maskOn ? { how: [['E', 'On the chest', /^Start compressions/]], at: 'chest' } : use(c, 'mask', 'face', 'the face', [['Space', 'Give a breath']])) });
    yield step('keep', 1, 'Keep going', { why: 'Until they start to breathe, or paramedics take over. Swap who’s compressing every 2 minutes.', how: c.cpr || c.bagging || c.mask ? [['Space', 'Keep the rhythm']] : [['F', 'Hold to speed up time']] }); return;
  }

  /* something changed: start the primary survey again */
  { const w = Math.max(turn('worse'), turn('fitEnd'), turn('back')); if (w > 0 && w > last(/^(breathing|partnerReport)$/)) yield step('again', 1, 'Something has changed. Check their breathing again', { why: 'When a patient changes, go back to the primary survey.', ...watch, timer: ['watch', 10] }); }
  if (c.fluid > 0.2 && c.loc !== 'A' && (did('mouth', 'airway') || turn('vomit') > 0)) yield step('clear', 1, 'Clear their airway', { why: 'Anything in the mouth can be breathed into the lungs.', ...(c.mfr ? use(c, 'suction', 'face', 'the mouth', [['Space', 'Squeeze the handle']]) : pose('Roll onto their side')) });
  if (missed(/after the seizure/) || (turn('fitEnd') > 0 && !c.events.some((e) => e.id === 'move' && e.t > turn('fitEnd') && /side|recovery/.test(e.text)) && c.loc !== 'A')) yield step('recovery', 1, 'Turn them onto their side', { why: 'It keeps the airway clear while they come round.', ...pose('Turn into the recovery position') });

  /* what can't wait */
  const w = c.wound, severe = w && !w.object && w.rate >= 100;
  if (care('bleed') && severe) yield step('bleed', 1, 'Press on the bleeding', { why: 'Direct pressure comes first.', how: [['3', 'On the wound', /^Press firmly/]], at: w.region });
  if (c.tying) yield step('snug', 1, 'Pull it snug, not tight', { why: 'Blood still has to reach what’s below it.', how: [['Space', 'Hold to tighten, let go to tie']] });
  if (c.coming && (c.pressing || c.head)) yield step('coming', 1, 'Keep holding until they take over', { why: 'If you let go early, nobody is holding.', how: [['F', 'Hold to speed up time']] });
  if (c.pressing && c.helper && care('cspine')) yield step('overPress', 1, 'Hand the pressure over to someone', { why: 'The head needs holding, and you only have two hands.', how: [['3', 'Show them where', /^Ask someone to take over/]] });
  if (care('cspine') && !c.pressing) yield step('cspine', 1, 'Have the head held still', { why: 'Until you know the spine isn’t injured.', ...(c.mfr && !c.partnerBusy ? tell(c, 'Hold their head still.') : { how: [['Q', 'On the head', /^Hold the head still/]], at: 'head' }) });
  if (c.head && c.helper) yield step('over', 1, 'Hand the head over to someone', { why: 'You need your hands free for the rest.', how: [['7', 'Show them how', /^Ask someone to take over/]], find: [] });
  if (missed(/^Found out what happened/)) yield step('moi', 0, 'Find out what happened', { why: 'It tells you what injuries to expect.', ...(c.loc === 'A' && !(c.block && !c.block.mild) ? ask(c, 'What happened?') : ask(c, 'Did you see what happened?', 'bystander')) });
  if (need && !helped && (c.loc !== 'A' || c.spine || severe)) yield call();

  /* primary */
  if (missed(/^Opened or checked the airway/)) yield step('airway', 1, 'Open the airway', { why: 'The tongue can block it without a sound.', how: [c.spine ? ['R', 'Jaw thrust, on the head: it keeps the neck still', /^Jaw thrust/] : ['E', 'Tilt the head, lift the chin', /^Tilt the head/]], at: 'face' });
  if (c.lay && !did('mouth', 'sweep', 'suction')) yield step('mouth', 1, 'Look in the mouth', { why: 'Take out only what you can see.', how: [['1', 'While you hold the airway open', /^Look in the mouth/]], at: 'face' });
  if (missed(/^Checked breathing for/)) yield step('breathing', 1, 'Check their breathing for 10 seconds', { why: 'Look at the rate, the rhythm and the depth.', ...watch, timer: ['watch', 10] });
  if (c.rr < 8 && c.rr > 0 && (care('breaths') || !c.mfr || c.partner !== 'bvm')) yield step('breaths', 1, c.bagging ? 'Keep giving a breath every 5 seconds' : 'Breathe for them', { why: 'They aren’t breathing enough to stay alive.', ...(c.bagging ? { how: [['Space', 'One breath, watch the chest rise'], ['F', 'Hold to speed up time']] } : !c.flat ? pose('Lay flat on their back') : c.mfr && !c.partnerBusy ? tell(c, 'Breathe for them with the bag-valve-mask.') : use(c, c.mfr ? 'bvm' : 'mask', 'face', 'the face', [['Space', 'A breath every 5 seconds']])) });
  for (const k of EARLY) if (care(k)) yield treat(k, 1);
  if (care('naloxone')) yield treat('naloxone', 1);
  if (missed(/^Used the oximeter/) && c.partnerJob !== 'spo2') yield step('spo2', 1, 'Put the oximeter on', { why: 'It’s part of checking breathing. The target is 92 to 96%.', ...(c.partnerBusy ? use(c, 'oximeter', 'handL', 'a finger') : tell(c, 'Put the oximeter on.')) });
  for (const k of ['oxygenHigh', 'oxygenLow']) if (care(k)) yield treat(k, 1);
  if (missed(/^Checked the pulse for/)) yield step('pulse', 1, 'Check their pulse for 10 seconds', { why: 'Feel for the rate, the rhythm and the strength.', ...neck, timer: ['pulse', 10] });
  if (missed(/^Checked the skin/)) yield step('skin', 1, 'Feel their forehead', { why: 'Look at the colour, and feel how warm and how damp it is. It shows how well the blood is flowing.', ...(c.feeling >= 3 ? { how: [['Esc', 'Let go once you’ve judged it']] } : { how: [['Z', 'On the head', /^Feel the forehead/]] }), at: 'head' });
  if (care('bleed') && !severe && (w?.found || !rapidLeft(c.events, ['feel', 'look']).length)) yield step('bleed', 1, 'Press on the bleeding', { why: 'Direct pressure comes first.', how: [['3', 'On the wound', /^Press firmly/]], at: w?.region });
  if (w && !w.object && w.at !== 'ear' && w.rate > 20 && did('pressure') && w.region && (LIMB.test(w.region) || w.region === 'head')) {
    if (!w.pad) yield step('pad', 1, 'Put a dressing on the wound', { why: 'Keep the pressure on while you do.', ...use(c, c.mfr ? 'gauze4' : 'gauzeL', w.region, 'the wound') }); else if (!w.wrap) yield step('wrap', 1, 'Bandage over the dressing', { why: 'It holds the pressure once you let go. Snug, not tight.', ...use(c, 'roller', w.region, 'the dressing', [['Space', 'Pull it snug']]) });
  }
  { const left = rapidLeft(c.events, ['feel', 'look']); if (left.length && missed(/^Rapid body survey/)) yield step('rapid', 1, 'Rapid body survey', { why: 'A quick pass from head to shins for bleeding and injuries. Check your gloves for blood with G.', n: `${RAPID.length - left.length} of ${RAPID.length}`, how: [...(c.touch === 'careful' ? [['Tab', 'Quick touch: a whole area with each click']] : []), ['Click', `Feel the ${lower(areaName(left[0]))}`]], at: 'area:' + left[0] }); }
  if (care('air')) yield step('air', 1, 'Let fresh air in', { how: [['Click', 'Open a window or door']] });
  if (care('binder')) yield treat('binder', 1);
  if (need && !helped) yield call();

  /* secondary */
  const careful = Object.keys(CAREFUL).filter((k) => c.care.includes(k)).map((k) => CAREFUL[k]).join(' ') || undefined;
  if (c.cuff) yield step('cuffOn', 2, c.cuff.up < 160 ? 'Pump up the cuff' : c.cuff.mm > 45 ? 'Watch the needle as it falls' : 'Take the cuff off', { why: 'The first beat is the top number. If you’re listening, the last beat is the bottom one.', n: c.cuff.up < 160 ? 'to about 180' : null, how: c.cuff.up < 160 ? [['Space', 'Squeeze the bulb, again and again']] : c.cuff.mm > 45 ? [['R', 'Let the air out faster, once you have your numbers']] : [['Esc', 'Take it off']] });
  if (missed(/^Took a blood pressure/) && c.partnerJob !== 'bp') yield step('bp', 2, 'Take a blood pressure', { why: 'The first of the vitals, straight after the primary survey.', careful, ...(c.partnerBusy ? use(c, 'cuff', 'upperArmL', 'the upper arm', [['', 'Listen at the elbow']], [/^Listen at the elbow/]) : tell(c, 'Take a blood pressure.')) });
  const got = (x) => did('sample' + x), left = SAMPLE.filter(([x]) => !got(x)); if (missed(/^SAMPLE history/) && left.length && c.loc === 'A') yield step('sample', 2, 'Ask the SAMPLE questions', { why: 'Symptoms, Allergies, Medications, Past history, Last meal, Events before.', careful, n: `${6 - left.length} of 6`, ...ask(c, left[0][1]) });
  { const left = OPQRST.filter(([, , ...ids]) => !did(...ids)); if (left.length && missed(/^OPQRST/) && c.loc === 'A') yield step('pain', 2, 'Ask about the pain: OPQRST', { why: 'Onset, Provocation, Quality, Region and radiation, Severity, Time.', careful, n: `${6 - left.length} of 6`, ...ask(c, left[0][1]) }); }
  for (const i of live) if (i.key && !LIFE.includes(i.key) && !EARLY.includes(i.key) && !(i.key === 'csm' && live.some((x) => /^(splint|sling)$/.test(x.key))) && !/^oxygen/.test(i.key) && !(i.key === 'sugar' && c.loc !== 'A')) { const s = treat(i.key, 2); if (s) yield { ...s, careful, treat: true }; }
  if (c.splint && c.splint.ties < 2) yield step('ties', 2, 'Tie the splint on, above and below', { why: 'A splint only works if it can’t slip.', n: `${c.splint.ties} of 2`, ...use(c, c.bag.triangular > 0 ? 'triangular' : 'roller', c.splint.region, 'the splint', [['', 'Fold it broad and tie it around'], ['Space', 'Pull it snug']], [/^Fold into a broad/]) });
  const partner = (words, own) => (c.mfr && !c.partnerBusy ? { ...tell(c, words), how: [...tell(c, words).how, ...own.how.map(([k, t, r], i) => [k, i ? t : `Or: ${t[0].toLowerCase()}${t.slice(1)}`, r])] } : own);
  if (missed(/^Counted breathing for 30/) && c.partnerJob !== 'breathing') yield step('breathing30', 2, 'Count their breathing for 30 seconds', { why: 'Double it for breaths a minute.', careful, ...partner('Count their breathing.', watch), timer: ['watch', 30] });
  if (missed(/^Counted the pulse for 30/) && c.partnerJob !== 'pulse') yield step('pulse30', 2, 'Count their pulse for 30 seconds', { why: 'Double it for beats a minute. Use your watch.', careful, ...partner('Check their pulse and count it.', neck), timer: ['pulse', 30] });
  if (missed(/^Checked the pupils/) && c.partnerJob !== 'pupils') yield step('pupils', 2, 'Check their pupils', { why: 'Are they equal, and what size?', careful, ...(c.mfr ? (c.partnerBusy ? use(c, 'penlight', 'face', 'the eyes', [['Space', 'Hold to shine it']]) : tell(c, 'Check their pupils with the penlight.')) : { how: c.looking ? [['V', 'Check the pupils', /^Check the pupils/]] : [['1', 'Look closely at the face', /^Look closely/], ['V', 'Then check the pupils']], at: 'eyes' }) });
  if (missed(/^Wrote timed notes/)) yield step('notes', 2, 'Write down what you found', { why: 'Two notes or more, each with the time from your watch.', careful, n: `${Math.min(2, c.notes.filter((n) => /\d/.test(n.time)).length)} of 2`, how: [['N', 'The time, then their vitals']] });
  { const left = HEAD_TO_TOE.filter((g) => !g.every((k) => c.events.some((e) => e.id === 'feel' && e.spots?.includes(k)))); if (left.length && missed(/^Head-to-toe/)) { if (c.onSide) yield step('flatToe', 2, 'Lay them flat for the head-to-toe exam', { why: 'You can’t reach the side they’re lying on. Keep the head in line as they turn.', ...pose('Lay flat on their back') }); const g = left[0].filter((k) => !c.events.some((e) => e.id === 'feel' && e.spots?.includes(k)))[0], m = SPOT.exec(g); yield step('toe', 2, 'Head-to-toe exam', { why: 'A slower pass, one region at a time. Look and feel for anything that isn’t right.', careful, n: `${HEAD_TO_TOE.length - left.length} of ${HEAD_TO_TOE.length}`, how: [...(c.touch === 'quick' ? [['Tab', 'Careful touch: one small part with each click']] : []), ['Click', `Feel the ${lower(spotName(m[1], m[2]))}${left[0].length > 1 ? ', both sides' : ''}`]], at: 'spot:' + g, spot: g }); } }

  /* ongoing */
  if (missed(/^Rechecked circulation below/)) yield step('below', 3, 'Recheck circulation below the bandage', { why: 'Swelling can make it too tight.', ...TREAT.csm(c)[1] });
  if (missed(/^Explained what you were doing/)) yield step('calm', 3, 'Reassure them', { why: 'It keeps people calm and still.', ...ask(c, 'Help is on the way.') });
  if (care('advise')) yield treat('advise', 3);
  { const v = c.events.filter((e) => (/^(pulse|breathing)$/.test(e.id) && e.secs >= 8) || (e.id === 'partnerReport' && /pulse|breathing/.test(e.task))), at = v.at(-1)?.t, gap = (c.unstable ? 5 : 15) * 60; if (at !== undefined && c.t - at > gap - 30) yield step('repeat', 3, 'Take their vitals again', { why: c.unstable ? 'Every 5 minutes, because they’re unstable.' : 'Every 15 minutes, because they’re stable.', ...partner('Count their breathing.', watch), timer: ['watch', 10] }); }
  if (helped) yield step('wait', 3, 'Stay with them until the paramedics arrive', { why: 'Keep watching for changes. Get your handover ready: age, time, what happened, injuries, signs and treatment.', careful, how: [['F', 'Hold to speed up time']] });
  yield step('done', 3, 'You’ve done the full sequence', { why: 'Not every call needs an ambulance. If you aren’t sure, call 911 (P).', careful, how: [['Esc', 'Menu: end the call here']], find: [/^End the call here/] });
}
const lower = (t) => t.replace(/^[A-Z](?!-)/, (c) => c.toLowerCase());
const SPOT = /^(.*?)([LR])?$/;
const treatCough = (c, step) => step('cough', 1, 'Tell them to keep coughing', { why: 'While they can still cough, coughing works best.', ...ask(c, 'Cough as hard as you can.') });

/** The step to show now. c.skipped: the ids of steps the player chose to skip. */
export function nextStep(c) { for (const s of steps(c)) if (s && !c.skipped?.has(s.id)) return handsFirst(c, s); return null; }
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
