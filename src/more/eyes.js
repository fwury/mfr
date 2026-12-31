// Batch 2: eyes, burns and small emergencies.
const LR = (...k) => k.flatMap((x) => [x + 'L', x + 'R']);
const flip = (p, s) => (s === 'R' ? [-p[0], p[1], p[2]] : p);
/** Tears running from an eye. */
const tears = (s) => ({ kind: 'clear', at: flip([0.036, 1.532, 0.137], s), to: flip([0.045, 1.49, 0.127], s), r: 0.004, k: 1 });
const lid = (s) => ({ kind: 'laceration', at: flip([0.034, 1.557, 0.139], s), r: 0.01, k: 1 });
export const EYES = {
  grit: {
    c: ['Grit in the eye', 'nature machine sport water walk', [[1, 'A', 'floorSit sit floorHold stand']], { w: 2, skin: [['face'], null], symptom: 'Something’s in my eye. It’s scratching.', pain: 'My eye.', score: 'Four.', story: { machine: 'Some dust blew into my face.', '': 'The wind blew something right into my eye.' }, saw: 'They keep rubbing their eye.' }],
    d: ['A speck of grit on the eye. Rinsing floats it off, and rubbing scratches.', 'cut', false, 'eyeRinse', { avoid: ['pressEye'], local: true, look: 'face' }], minor: true,
    see: (v, h) => { v.eyeMarks = { [h.L]: { red: 0.7, speck: 1 } }; v.marks.unshift(tears(h.L)); },
    pain: ['Yes, all of a sudden.', 'Blinking makes it worse.', 'Scratchy.', 'No, only my eye.', 'A few minutes. It won’t stop watering.'],
  },
  eyeCut: {
    c: ['Cut eye', 'glass machine nature sport', [[1, 'A', 'floorHold sit floorSit']], { w: 2, hr: [88, 108], wound: [['face'], 4, 9], woundAt: 'eye', symptom: 'I can’t see out of it. Everything’s blurry.', pain: 'My eye.', score: 'Seven.', story: { glass: 'The glass broke, and a piece hit my eye.', machine: 'Something flew up and cut it.', '': 'A branch whipped back into my face.' }, saw: 'Something hit them right in the eye.' }],
    d: ['A cut to the eyeball. Any pressure can push out what’s inside it, so it’s covered loosely, and never rinsed.', 'cut', true, 'eyeLoose advise', { avoid: ['pressEye', 'rinsedEye'], local: true }],
    see: (v, h) => { const s = h.wound.pt.rest[0] < 0 ? 'R' : 'L'; v.eyeMarks = { [s]: { red: 0.6, blood: 0.5, cut: 1 } }; v.marks.unshift(tears(s)); },
    pain: ['Yes, when it hit me.', 'Moving my eyes makes it worse. Both of them.', 'Sharp.', 'No.', 'Since it happened. My sight’s getting worse.'],
  },
  eyelid: {
    c: ['Cut eyelid', 'sport ice alley boards', [[1, 'A', 'floorHold sit floorSit']], { w: 1, wound: [['face'], 14, 28], woundAt: 'eye', symptom: 'My eyelid’s bleeding. I can still see.', pain: 'My eyelid.', score: 'Four.', story: { alley: 'Somebody hit me.', '': 'I got an elbow above the eye.' }, hit: 'Only by the eye.', saw: 'They took an elbow to the eye.' }],
    d: ['A cut eyelid. The eye under it may be hurt too, so it’s covered without pressing.', 'cut', 'maybe', 'eyeLoose advise', { avoid: ['pressEye'], local: true }], minor: true,
    see: (v, h) => v.marks.unshift(lid(h.wound.pt.rest[0] < 0 ? 'R' : 'L')),
  },
  eyeBlow: {
    c: ['Blow to the eye', 'sport alley boards ice', [[1, 'A', 'floorHold sit floorSit']], { w: 2, age: [18, 60], hr: [80, 100], injury: [['face'], 'bruise'], site: 'eye', signs: { sore: 1, swell: 0.7 }, symptom: 'It’s all red and blurry on that side.', pain: 'My eye, and around it.', score: 'Six.', story: { alley: 'He punched me in the eye.', '': 'The ball hit me right in the eye.' }, hit: 'Only my eye.', saw: 'They got hit square in the eye.' }],
    d: ['A hard blow to the eye, with blood pooling in the front of it. They rest sitting up, so the blood settles.', 'sport', true, 'sitUp eyeLoose', { avoid: ['pressEye'], local: true }],
    see: (v, h) => { const s = h.injury.pt.rest[0] < 0 ? 'R' : 'L'; v.eyeMarks = { [s]: { red: 0.6, blood: 0.8, pool: 0.8 } }; v.marks.unshift({ kind: 'fresh', at: flip([0.034, 1.535, 0.135], s), r: 0.028, k: 1 }); },
  },
  eyeOut: {
    c: ['Eye out of its socket', 'machine sport road', [[1, 'A', 'supine floorHold sit']], { w: 1, age: [18, 70], hr: [106, 126], rr: [20, 26], look: { pale: 0.5, wet: 0.3 }, wound: [['face'], 6, 12], woundAt: 'eye', object: { '': 'eyeball' }, symptom: 'I can’t see. What’s wrong with my eye?', pain: 'My eye.', score: 'Nine.', story: 'Something hit me in the face, really hard.', hit: 'Yes, right in the face.', saw: 'Don’t look. Their eye… just help them.' }],
    d: ['An eyeball pushed out of its socket. It’s kept moist and covered without pressing, and never pushed back in.', 'machine', true, 'cspine eyeMoist', { avoid: ['pressEye', 'pulled'], spine: true }], serious: true,
    see: (v, h) => { v.eyeOut = h.wound.pt.rest[0] < 0 ? 'R' : 'L'; },
  },
  flashEyes: {
    c: ['Burned eyes from bright light', 'machine snow', [[1, 'A', 'sit floorSit floorHold']], { w: 1, skin: [['face'], null], symptom: 'It’s like sand in both eyes. The light’s killing me.', pain: 'Both my eyes.', score: 'Seven.', story: { machine: 'I was welding this morning. My eyes only started hurting now.', snow: 'I was out on the snow all day without sunglasses.' }, saw: 'They’ve had their eyes shut for an hour. Nothing hit them.' }],
    d: ['Burned eyes, from a welding arc or sun on snow. It starts hours later. Darkness and cool, moist covers help.', 'burn', 'maybe', 'eyeLoose advise', { avoid: ['pressEye'], local: true, look: 'face' }], minor: true,
    see: (v) => { v.eyeMarks = { L: { red: 1 }, R: { red: 1 } }; v.marks.unshift(tears('L'), tears('R')); },
    pain: ['No, it came on hours later.', 'Light makes it worse. Closing them helps.', 'Gritty. It burns.', 'No, just my eyes.', 'An hour or two. It’s getting worse.'],
  },
  /* burns */
  sunburn: {
    c: ['Sunburn', 'heat', [[1, 'A', 'sit floorSit supine']], { w: 2, temp: [37.0, 37.8], hr: [82, 100], look: { flush: 0.3 }, skin: [LR('forearm', 'shin'), 'sunburn'], symptom: 'My skin’s on fire. Even my shirt hurts.', pain: 'Everywhere the sun got me.', score: 'Four.', story: 'I fell asleep in the sun.', saw: 'They’ve been lying there since this morning.' }],
    d: ['Sunburn. Shade, cool water and something to drink are what help.', 'burn', false, 'coolBurn', { local: true }], minor: true,
    see: (v, h) => v.marks.push({ kind: 'sunburn', at: h.AT.cheek, r: 0.09, k: 0.8 }, { kind: 'sunburn', at: h.AT.forearm, r: 0.14, k: 0.9 }, { kind: 'sunburn', at: flip(h.AT.forearm, 'R'), r: 0.14, k: 0.9 }),
    pain: ['No, it built up through the day.', 'Anything touching it. Cool water helps.', 'It burns.', 'No.', 'A few hours. It’s getting worse.'],
  },
  sunBlister: {
    c: ['Severe sunburn', 'heat', [[1, 'A', 'sit floorSit floorHold']], { w: 1, temp: [37.6, 38.6], hr: [96, 116], rr: [18, 24], look: { flush: 0.5 }, skin: [LR('forearm', 'shin'), 'blisters'], symptom: 'I’m shivering, but I’m burning up. I feel sick.', pain: 'My arms and my legs.', score: 'Seven.', story: 'I was out on the water all day. I didn’t notice.', saw: 'They’ve come out in blisters.' }],
    d: ['Severe sunburn, with blisters, chills and nausea. Over a large area it’s a real burn.', 'burn', 'maybe', 'coolBurn burnCover advise', { avoid: ['tightBurn'] }],
    plan: (r, h) => h.maybe(r, 0.4, h.ev('vomit', h.between(r, 90, 300))),
    see: (v, h) => v.marks.push({ kind: 'sunburn', at: h.AT.cheek, r: 0.09, k: 1 }, { kind: 'sunburn', at: h.AT.forearm, r: 0.14, k: 1 }, { kind: 'sunburn', at: flip(h.AT.forearm, 'R'), r: 0.14, k: 1 }, { kind: 'blisters', at: h.AT.arm, r: 0.05, k: 0.9 }),
    pain: ['No, it built up through the day.', 'Anything touching it. Cool water helps.', 'It burns.', 'All over my arms and legs.', 'Since this afternoon. It’s much worse now.'],
  },
  airwayBurn: {
    c: ['Burn to the face and airway', 'fire kitchen', [[3, 'A', 'tripod floorSit'], [1, 'V', 'curled']], { w: 4, hr: [112, 130], rr: [28, 36], o2: [87, 92], look: { flush: 0.3 }, skin: [['face'], 'blisters'], symptom: 'My throat… it’s closing.', pain: 'My face… and throat.', score: 'Eight.', story: { fire: 'I put gas on it… and it blew up in my face.', kitchen: 'I opened the oven… and it flashed.' }, breath: 'Yes… it’s getting tighter.', saw: 'There was a flash, right in their face. Their voice has gone all hoarse.' }],
    d: ['Burns to the face and airway. A hoarse voice, soot and singed skin mean the throat is swelling, and it can close within minutes.', 'burn', true, 'sitUp oxygenHigh breathCheck coolBurn'], serious: true,
    plan: (r, h) => [h.drift('o2', -h.between(r, 1.2, 2.6), 62, 'oxygen', 40), h.drift('rr', 1, 42), h.ev('say', h.between(r, 60, 130), { say: ['Can’t… swallow.'] }), h.ev('worse', h.between(r, 240, 420))],
    see: (v, h) => { v.mouth = { ...v.mouth, soot: 1 }; v.noise = 'stridor'; v.marks.push({ kind: 'sunburn', at: h.AT.forehead, r: 0.07, k: 1 }, { kind: 'soot', at: [0, 1.497, 0.155], r: 0.03, k: 1 }); },
  },
  ringBurn: {
    c: ['Burn all the way around an arm', 'fire kitchen', [[1, 'A', 'floorHold sit floorSit']], { w: 2, hr: [104, 122], rr: [20, 26], look: { pale: 0.3 }, skin: [LR('forearm'), 'blisters'], symptom: 'My fingers are going numb.', pain: '$part.', score: 'Nine.', story: { fire: 'My sleeve caught fire.', kitchen: 'My arm went into the fryer.' }, saw: 'Their whole arm was in it.' }],
    d: ['A burn right around the arm. As it swells it squeezes like a tourniquet, so the hand is checked again and again.', 'burn', true, 'coolBurn jewel burnCover csm', { avoid: ['tightBurn'] }], serious: true,
    see: (v, h) => { const s = h.skin.rest[0] < 0 ? 'R' : 'L'; v.marks.push({ kind: 'blisters', at: flip([0.345, 1.16, 0.06], s), r: 0.06, k: 1 }, { kind: 'blisters', at: flip([0.4, 1.09, 0.15], s), r: 0.06, k: 1 }); v.limbs = { ...v.limbs, ['hand' + s]: { weak: 0.3, numb: 0.7 } }; },
  },
  bigBurn: {
    c: ['Burns over a large area', 'fire kitchen electric', [[2, 'A', 'supine floorHold'], [1, 'V', 'supine']], { w: 3, hr: [118, 138], rr: [24, 32], bp: [94, 110], look: { pale: 0.5 }, skin: [LR('forearm'), 'blisters'], volume: [4100, 4500], symptom: 'I’m so cold. Why am I so cold?', pain: 'My arms, my chest… everything.', score: 'Ten.', story: { fire: 'My clothes caught fire.', kitchen: 'The whole pot of oil came down on me.', electric: 'There was a flash, and I was on fire.' }, saw: 'Their clothes were on fire. We rolled them on the ground.' }],
    d: ['Burns over a large part of the body. It’s cooled, but not for so long that they get cold, because burned skin can’t hold heat or fluid.', 'burn', true, 'coolBurn burnCover warm oxygenHigh', { avoid: ['tightBurn'] }], serious: true,
    plan: (r, h) => [h.drift('volume', -h.between(r, 60, 120), 2900), h.drift('temp', -0.06, 33, 'warm', 180), ...h.maybe(r, 0.4, h.ev('worse', h.between(r, 260, 440)))],
    see: (v, h) => v.marks.push({ kind: 'blisters', at: h.AT.upperChest, r: 0.08, k: 1 }, { kind: 'blisters', at: h.AT.belly, r: 0.08, k: 1 }, { kind: 'blisters', at: h.AT.arm, r: 0.06, k: 1 }, { kind: 'blisters', at: flip(h.AT.arm, 'R'), r: 0.06, k: 1 }, { kind: 'soot', at: h.AT.cheek, r: 0.03, k: 0.7 }),
  },
  /* ears and noses */
  earBleed: {
    c: ['Bleeding from the ear', 'home quiet water', [[1, 'A', 'sit floorSit']], { w: 1, wound: [['head'], 5, 10], woundAt: 'ear', symptom: 'I heard a pop, and now it’s bleeding. Everything’s muffled.', pain: 'Inside my ear.', score: 'Five.', story: { water: 'I dove down deep, and my ear popped.', '': 'I was cleaning my ear with a cotton swab, and I got bumped.' }, hit: 'No, I didn’t hit my head.', saw: 'They yelped and grabbed their ear.' }],
    d: ['A torn eardrum. It’s covered loosely and never plugged. They hadn’t hit their head, which is the first thing to ask.', 'cut', 'maybe', 'earLoose headQ advise', { local: true }], minor: true,
  },
  stuckIn: {
    c: ['Something stuck in the ear', 'home quiet nature', [[1, 'A', 'sit floorSit stand']], { w: 1, skin: [['head'], null], symptom: { nature: 'There’s a bug in my ear! I can feel it moving!', '': 'The end of an earbud’s stuck in my ear.' }, pain: 'My ear, a bit.', score: 'Three.', story: { nature: 'It flew right in.', '': 'The rubber tip came off when I pulled it out.' }, saw: 'They keep digging at their ear.' }],
    d: ['Something stuck in the ear. Digging pushes it deeper, so it’s left for a doctor.', 'illness', false, 'calm advise', { local: true, look: 'head' }], minor: true,
    pain: ['Yes, all at once.', 'Poking at it makes it worse.', 'It’s more annoying than sore.', 'No.', 'Ten minutes or so.'],
  },
};
