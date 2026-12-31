// Batch 4: heat, cold, lightning, bites and stings.
const LR = (...k) => k.flatMap((x) => [x + 'L', x + 'R']), flip = (p, s) => (s === 'R' ? [-p[0], p[1], p[2]] : p), sideOf = (h) => (h.skin.rest[0] < 0 ? 'R' : 'L');
export const OUTDOORS = {
  cramps: {
    c: ['Heat cramps', 'heat sport', [[1, 'A', 'floorHold floorSit sit']], { w: 2, age: [18, 66], temp: [37.0, 37.8], hr: [92, 112], look: { flush: 0.4, wet: 0.8 }, symptom: 'My calves have locked up. Ow, ow!', pain: 'My calves.', score: 'Seven.', story: 'I’ve been going hard in this heat, and my legs just seized.', hit: 'No, I only sat down.', meal: 'A coffee. I ran out of water ages ago.', saw: 'They grabbed their legs and sat down.' }],
    d: ['Heat cramps, from sweating out water and salt. They rest somewhere cool, sip water, and stretch the muscle gently.', 'heat', false, 'sip', { local: true, look: 'shinL' }], minor: true,
    tissue: { lowerLegL: { firm: 1, sore: 1 }, lowerLegR: { firm: 1, sore: 1 } },
    plan: (r, h) => h.maybe(r, 0.25, h.ev('say', h.between(r, 120, 260), { say: ['I’m starting to feel dizzy, too.'] })),
    pain: ['Yes, all of a sudden.', 'Stretching helps a bit.', 'It grabs, like a knot.', 'No, just my calves.', 'Ten minutes. It comes and goes.'],
  },
  coldMild: {
    c: ['Mild hypothermia', 'cold', [[1, 'A', 'sit floorHold floorSit']], { w: 2, temp: [34.2, 35.1], hr: [88, 106], rr: [18, 24], look: { pale: 0.5, cool: true }, symptom: 'C-c-can’t st-stop sh-shivering.', pain: 'My f-fingers.', score: 'Three.', story: 'I g-got wet, and the w-wind picked up.', saw: 'They’re soaked, and they’re shaking like a leaf.' }],
    d: ['Mild hypothermia. They were still shivering, which is the body making its own heat.', 'cold', 'maybe', 'warm sip'],
    plan: (r, h) => [h.drift('temp', -0.05, 32, 'warm'), ...h.maybe(r, 0.35, h.ev('say', h.between(r, 170, 300), { say: ['I’m not even cold any more. I’m so tired.'], unless: 'warm' }))],
  },
  coldSevere: {
    c: ['Severe hypothermia', 'cold', [[2, 'U', 'supine curled'], [1, 'P', 'curled supine']], { w: 3, temp: [30.0, 30.8], hr: [32, 44], rr: [5, 7], bp: [80, 92], o2: [82, 90], look: { pale: 1, cool: true, cyan: 0.3 }, saw: 'I thought they were dead. They’re stiff, and they’re not shivering at all.' }],
    d: ['Severe hypothermia. They had stopped shivering, and the pulse and breathing were so slow that they were easy to miss. A cold heart can stop if they’re handled roughly.', 'cold', true, 'openAir breaths warm gentle heatPack'], serious: true,
    plan: (r, h) => [h.drift('temp', -0.03, 28, 'warm'), ...h.maybe(r, 0.3, h.ev('arrest', h.between(r, 260, 480), { shockable: true }))],
  },
  frozen: {
    c: ['Found frozen solid', 'snow', [[1, 'U', 'supine curled', { arrest: true }]], { w: 1, age: [25, 80], temp: [2, 6], solid: true, look: { pale: 1, cool: true, cyan: 0.25 }, saw: 'I only just found them. I don’t think anyone’s seen them since last night.' }],
    d: ['Someone who had frozen solid. The chest was too stiff for compressions, which is one of the few times CPR isn’t started. They’re left as they were found, and only a doctor or the coroner can say they have died.', 'cold', true, 'solidFelt solidLeave solidBack'], serious: true,
    see: (v, h) => { for (const p of ['cheek', 'hand', 'arm']) v.marks.push({ kind: 'frostbite', at: h.AT[p], r: 0.05, k: 0.9 }); },
  },
  frostnip: {
    c: ['Frostnip', 'snow', [[1, 'A', 'sit floorSit stand']], { w: 2, temp: [35.8, 36.6], look: { cool: true }, skin: [LR('hand'), 'frostnip'], symptom: 'My fingers have gone white and numb.', pain: 'My fingers. They’re prickling.', score: 'Two.', story: 'I took my gloves off to use my phone.', saw: 'Their fingers have gone a funny colour.' }],
    d: ['Frostnip: only the surface had chilled, and the skin was still soft. Warm hands are enough, with no rubbing.', 'cold', false, 'warm jewel', { avoid: ['pressMark'], local: true }], minor: true,
    see: (v, h) => v.marks.push({ kind: 'frostnip', at: h.AT.cheek, r: 0.03, k: 0.8 }),
    pain: ['No, slowly.', 'Warming them up stings.', 'Pins and needles.', 'No, just my fingers.', 'Half an hour or so.'],
  },
  deepFrost: {
    c: ['Deep frostbite', 'snow', [[1, 'A', 'sit floorSit floorHold']], { w: 2, temp: [34.8, 35.8], hr: [80, 98], look: { cool: true, pale: 0.4 }, skin: [LR('foot', 'hand'), 'frostbite'], symptom: 'It’s like wood. I can’t feel a thing.', pain: 'It stopped hurting hours ago.', score: 'Zero.', story: 'I got lost, and my boots were wet through.', saw: 'They were out all night. Their skin’s gone hard and waxy.' }],
    d: ['Deep frostbite: hard, waxy skin with no feeling. It isn’t rubbed, and isn’t thawed if it could freeze again.', 'cold', true, 'warm jewel burnCover', { avoid: ['pressMark'] }], serious: true,
  },
  trenchFoot: {
    c: ['Trench foot', 'cold nature', [[1, 'A', 'sit floorSit']], { w: 1, skin: [LR('foot'), 'trench'], symptom: 'My feet are numb and swollen. They stink.', pain: 'My feet. They burn when I warm them.', score: 'Five.', story: 'I’ve been in the same wet boots for three days.', saw: 'They can hardly walk. Their boots are soaked.' }],
    d: ['Trench foot, from days in cold, wet boots. The feet are cleaned, dried, warmed slowly and kept uncovered or loosely wrapped.', 'cold', 'maybe', 'burnCover warm advise', { avoid: ['pressMark'], local: true }], minor: true,
    see: (v, h) => v.marks.push({ kind: 'trench', at: flip(h.skin.rest, 'R'), r: h.size('trench'), k: 1 }),
    pain: ['No, over the last few days.', 'Warming them hurts.', 'It burns, and it’s numb in between.', 'No, just my feet.', 'Three days.'],
  },
  lightning: {
    c: ['Struck by lightning, heart stopped', 'nature sport water', [[1, 'U', 'supine prone', { arrest: true }]], { warm: true, w: 3, weather: 'rain', age: [18, 66], look: { pale: 0.6 }, saw: 'There was a flash and a huge bang, and they just dropped.' }],
    d: ['Cardiac arrest from lightning. Nobody stays charged after a strike, so it’s safe to touch them, and they have a better chance than most.', 'electric', true, 'cpr aed breaths'], serious: true,
    see: (v, h) => v.marks.unshift({ kind: 'fern', at: h.AT.upperChest, r: h.size('fern'), k: 1 }),
  },
  lightningHurt: {
    c: ['Hurt by lightning', 'nature sport water', [[2, 'V', 'supine curled'], [2, 'A', 'supine floorSit']], { warm: true, w: 2, weather: 'rain', age: [18, 66], hr: [98, 120], rr: [18, 26], look: { pale: 0.3 }, skin: [LR('forearm'), 'fern'], symptom: 'My ears are ringing. I can’t feel my legs.', pain: 'All over. My arm’s tingling.', score: 'Six.', story: 'What? There was a flash. I don’t remember.', hit: 'I don’t know. I was on the ground.', out: 'I think so.', chest: 'It feels like it’s skipping.', saw: 'The lightning hit right by them and threw them down.' }],
    d: ['Hurt by lightning. The fern-shaped marks fade within hours. The heart can still go wrong, and being thrown can injure the spine.', 'electric', true, 'cspine aedNear breathCheck chestQ', { spine: true }], serious: true,
    plan: (r, h) => h.maybe(r, 0.25, h.ev('arrest', h.between(r, 130, 420), { shockable: true })),
    see: (v) => { v.limbs = { footL: { weak: 0.7, numb: 0.7 }, footR: { weak: 0.7, numb: 0.7 } }; },
  },
  beeSting: {
    c: ['Bee sting', 'sting', [[1, 'A', 'sit floorSit stand']], { warm: true, w: 2, skin: [LR('forearm', 'hand'), 'stinger'], symptom: 'Ow, it stings! Is it still in there?', pain: '$part.', score: 'Four.', story: 'A bee got me.', allergy: 'Not that I know of. I’ve been stung before.', saw: 'They swatted at something and yelled.' }],
    d: ['A bee sting with the stinger still in. It keeps pumping venom, so it’s scraped off quickly, never squeezed.', 'bite', false, 'getOff breathCheck coldPack', { local: true }], minor: true,
    pain: ['Yes, right away.', 'Cold helps.', 'Sharp and hot.', 'No, just around it.', 'A few minutes.'],
  },
  wasps: {
    c: ['Stung many times by wasps', 'sting', [[1, 'A', 'floorHold floorSit']], { warm: true, w: 1, hr: [100, 120], rr: [18, 24], look: { flush: 0.3 }, skin: [LR('forearm'), 'sting'], symptom: 'They got me everywhere. I feel sick.', pain: 'My arms, my neck, all over.', score: 'Seven.', story: 'I stepped on a nest.', allergy: 'I’ve never been stung before.', saw: 'There was a cloud of them. We had to run.' }],
    d: ['Many wasp stings. Even without an allergy, that much venom can make someone ill, and a reaction can start late.', 'bite', true, 'breathCheck calm coldPack'],
    plan: (r, h) => [...h.maybe(r, 0.35, h.ev('vomit', h.between(r, 90, 260))), ...h.maybe(r, 0.3, h.ev('say', h.between(r, 100, 240), { say: ['I’m itchy all over now.'] }))],
    see: (v, h) => { for (const p of ['neck', 'cheek', 'arm', 'hand']) v.marks.push({ kind: 'sting', at: h.AT[p], r: 0.02, k: 1 }); v.marks.push({ kind: 'sting', at: flip(h.AT.forearm, h.other(sideOf(h))), r: 0.02, k: 1 }); },
    pain: ['Yes, right away.', 'Cold helps a little.', 'Hot, and it throbs.', 'They’re all over me.', 'Five minutes. It’s swelling.'],
  },
  tick: {
    c: ['Tick', 'nature dog', [[1, 'A', 'sit floorSit stand']], { warm: true, w: 1, skin: [LR('shin', 'forearm'), 'tick'], symptom: 'There’s a tick on me. Get it off!', pain: 'It doesn’t hurt.', score: 'Zero.', story: 'We were in the long grass. I only just saw it.', saw: 'They found a tick on themselves.' }],
    d: ['A tick, attached and feeding. It’s gripped close to the skin and pulled straight out. In much of Ontario ticks can carry Lyme disease.', 'bite', false, 'getOff cleanDress advise', { local: true }], minor: true,
  },
  leech: {
    c: ['Leech', 'water nature', [[1, 'A', 'sit floorSit stand']], { warm: true, w: 1, skin: [LR('shin', 'foot'), 'leech'], symptom: 'Oh, that’s disgusting. Get it off me!', pain: 'It doesn’t hurt.', score: 'Zero.', story: 'I was wading, and it was just there when I got out.', saw: 'They came out of the water screaming.' }],
    d: ['A leech. Sliding a fingernail under each end breaks its grip without making it empty itself into the bite.', 'bite', false, 'getOff cleanDress', { local: true }], minor: true,
  },
  snake: {
    c: ['Rattlesnake bite', 'nature', [[1, 'A', 'floorHold floorSit sit']], { warm: true, w: 2, hr: [100, 122], rr: [18, 24], look: { pale: 0.3, wet: 0.3 }, skin: [LR('shin', 'hand'), 'snakebite'], symptom: 'It’s swelling. It’s really burning.', pain: '$part.', score: 'Seven.', story: 'I heard a buzz, and then it bit me.', saw: 'It was a short, thick snake with a rattle. It went under that rock.' }],
    d: ['A bite from a massasauga, Ontario’s only venomous snake. The limb is kept still and no higher than the heart. No cutting, sucking, ice or tourniquet.', 'bite', true, 'calm jewel keepStill advise', { avoid: ['iced', 'laced'] }], serious: true,
    plan: (r, h) => [...h.maybe(r, 0.4, h.ev('vomit', h.between(r, 100, 300))), h.ev('say', h.between(r, 90, 200), { say: ['The swelling’s going up. Look at it.'] }), ...h.maybe(r, 0.25, h.ev('worse', h.between(r, 340, 520)))],
    pain: ['Yes, as soon as it bit me.', 'Moving makes it worse.', 'It burns.', 'It’s creeping up from the bite.', 'Ten minutes. The swelling’s spreading.'],
  },
  humanBite: {
    c: ['Human bite', 'alley sport drugs crowd', [[1, 'A', 'sit floorSit stand']], { w: 1, wound: [LR('forearm', 'hand'), 10, 22], symptom: 'They bit me. They actually bit me.', pain: '$part.', score: 'Four.', story: { sport: 'It got rough out there, and somebody bit me.', '': 'I tried to break up a fight.' }, saw: 'Somebody bit them and took off.' }],
    d: ['A human bite. Mouths carry many germs, so it’s washed well, covered, and always seen by a doctor.', 'bite', 'maybe', 'cleanDress advise', { local: true }], minor: true,
    see: (v, h) => v.marks.unshift({ kind: 'bite', at: h.wound.pt.rest, r: h.size('bite'), k: 1 }),
  },
};
