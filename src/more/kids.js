// Batch 7: illness that mostly happens to children. Everyone here is under 18, so src/kids.js turns the numbers below into their age's.
export const KIDS = {
  doubtful: { // what's out of place is in src/worry.js. Rare on purpose
    c: ['Broken forearm, and a story that keeps changing', 'quiet home', [[1, 'A', 'floorHold floorSit']], { w: 1.6, worry: true, age: [4, 8], hr: [92, 106], rr: [18, 23], injury: [['forearmL', 'forearmR'], 'fracture'], symptom: 'My arm hurts.', pain: '$Part.', score: 'I don’t know.', story: 'I fell.', out: 'No.', hx: 'I broke my other arm.', meds: 'I don’t know.', saw: 'They fell off the couch at home.' }],
    d: ['A broken forearm, and a story that kept changing. You don’t have to be sure that someone hurt them, and it isn’t yours to work out. You treat the injury, make no accusations, and pass on what you saw and heard.', 'fall', true, 'splint sling csm coldPack calm', {}],
    plan: () => [],
  },
  febrile: {
    c: ['Seizure with a fever', 'quiet home crowd food walk', [[4, 'V', 'supine curled'], [2, 'P', 'supine']], { w: 6, age: [1, 5], hr: [100, 116], rr: [16, 22], temp: [39.4, 40.6], look: { flush: 0.8, wet: 0.2 }, mute: true, hx: 'No.', meds: 'Children’s Tylenol, this morning.', saw: 'They’ve had a fever all day. They went stiff and shook all over, for a minute or two.' }],
    d: ['A seizure brought on by a high fever. It’s common under the age of 6 and usually stops by itself. They’re kept safe, never held down, and seen by a doctor.', 'illness', true, 'recovery nilByMouth calm', { avoid: ['drink'] }],
    plan: (r, h) => [...h.maybe(r, 0.45, h.ev('seize', h.between(r, 40, 170))), h.ev('better', h.between(r, 260, 420))],
  },
  croup: {
    c: ['Croup', 'quiet home crowd cold', [[1, 'A', 'sit floorSit']], { w: 4, age: [1, 5], hr: [92, 110], rr: [22, 28], o2: [90, 94], temp: [37.8, 38.6], look: { pale: 0.2, flush: 0.2 }, mute: true, hx: 'No. Just a cold for a couple of days.', meds: 'Nothing.', saw: 'They’ve had a cold, and tonight they started barking like a seal. They can’t get a good breath.' }],
    d: ['Croup: a virus had swollen the windpipe, so each breath in was noisy. Crying makes it worse, so they’re kept calm and upright.', 'illness', true, 'sitUp calm oxygenLow', { avoid: ['laidFlat'], look: 'chest' }],
    plan: (r, h) => [h.drift('o2', -h.between(r, 0.3, 0.9), 84, 'oxygen', 60)],
    see: (v) => { v.noise = 'stridor'; }, lungs: { kind: 'stridor' },
  },
  kidFever: {
    c: ['Fever in a child', 'quiet home crowd', [[1, 'A', 'sit floorSit curled']], { w: 3, age: [4, 9], hr: [96, 110], rr: [18, 23], temp: [38.8, 39.7], look: { flush: 0.7 }, symptom: 'I’m hot. I don’t feel good.', pain: 'My head hurts.', score: 'I don’t know.', story: 'I just feel yucky.', hx: 'No.', meds: 'Nothing yet today.', saw: 'They were fine at breakfast. Now they’re burning up, and they just want to lie down.' }],
    d: ['A fever. On its own it isn’t an emergency in a child this age. Light clothing, sips of water and rest help, and a doctor should see them if it lasts or they get drowsy.', 'illness', 'maybe', 'calm'], minor: true,
    plan: () => [],
  },
  absence: {
    c: ['Staring spell', 'quiet crowd food', [[1, 'V', 'sit floorSit']], { w: 3, age: [5, 13], hr: [78, 92], rr: [14, 18], auto: true, symptom: 'I’m okay. Why is everyone looking at me?', pain: 'Nothing hurts.', score: 'Zero.', story: 'Nothing happened. I was just sitting here.', hx: 'Sometimes I zone out.', meds: 'No.', out: 'No. I don’t think so.', saw: 'They stopped in the middle of a word and just stared, blinking. It’s happened a few times today.' }],
    d: ['An absence seizure: a short spell of staring and blinking, with no shaking. It’s easily mistaken for daydreaming. They need a doctor, but not an ambulance if they recover fully.', 'illness', 'maybe', 'timeFit calm'], minor: true,
    plan: (r, h) => [h.ev('better', h.between(r, 22, 50))],
  },
  infantArrest: {
    c: ['Cardiac arrest in an infant', 'quiet home', [[1, 'U', 'supine', { arrest: true }]], { w: 4, infant: true, age: [3, 11], look: { pale: 0.5, cyan: 0.5 }, mute: true, hx: 'No. They were born healthy.', meds: 'No.', saw: 'I went to pick them up from their nap, and they wouldn’t wake up.' }],
    d: ['An infant in cardiac arrest. Their hearts usually stop because of a lack of oxygen, so breaths matter as much as compressions.', 'illness', true, 'cpr aed', {}], serious: true,
  },
  infantChoke: {
    c: ['Choking infant', 'home food quiet', [[1, 'A', 'supine']], { w: 5, infant: true, age: [5, 11], hr: [100, 116], rr: [18, 24], o2: [84, 91], look: { cyan: 0.4 }, mute: true, blocked: true, hx: 'No.', meds: 'No.', saw: 'They grabbed something off the floor and put it in their mouth. Now they can’t cry!' }],
    d: ['A choking infant, who couldn’t cry, cough or breathe. An infant gets 5 back blows, face down along your arm, then 5 chest thrusts. Never abdominal thrusts.', 'choking', true, 'thrusts chokeCPR mouthLook', {}], serious: true,
  },
  infantFever: {
    c: ['Fever in an infant', 'quiet home', [[1, 'A', 'supine']], { w: 3, infant: true, age: [3, 11], hr: [96, 108], rr: [17, 21], temp: [38.4, 39.6], look: { flush: 0.7 }, mute: true, hx: 'No.', meds: 'Nothing yet.', saw: 'They’ve been hot and fussy since last night, and they don’t want their bottle.' }],
    d: ['A fever in an infant. It matters from 38 degrees. One who’s content is watched; one who’s miserable, very sleepy, not drinking or under 3 months needs medical care.', 'illness', 'maybe', 'calmParent coolLight', {}], minor: true,
    plan: () => [], see: (v) => { v.noise = 'wail'; },
  },
  childPills: {
    c: ['Swallowed someone’s medicine', 'quiet home', [[3, 'A', 'floorSit sit'], [2, 'V', 'slump curled']], { w: 4, age: [2, 4], hr: [58, 70], rr: [11, 15], bp: [84, 94], look: { pale: 0.35 }, symptom: 'I’m sleepy.', pain: 'My tummy.', score: 'I don’t know.', story: 'I ate the candies.', hx: 'No.', meds: 'No, but Grandpa’s blood pressure pills were in that bag.', saw: 'I found the pill bottle open beside them. It was nearly full this morning. Maybe half an hour ago.' }],
    d: ['They had swallowed someone else’s medicine. One or two adult pills can be dangerous for a small child, even if they look well at first. The bottle goes with them to the hospital.', 'poison', true, 'whatPoison nilByMouth breathCheck calm', { avoid: ['drink'] }], serious: true,
    plan: (r, h) => [h.drift('hr', -1.5, 40), h.ev('worse', h.between(r, 140, 300)), ...h.maybe(r, 0.4, h.ev('vomit', h.between(r, 90, 240)))],
  },
  battery: {
    c: ['Swallowed a button battery', 'quiet home', [[1, 'A', 'floorSit sit']], { w: 4, age: [3, 6], hr: [88, 104], rr: [16, 21], look: { pale: 0.15 }, symptom: 'It’s stuck. It hurts to swallow.', pain: 'Here, in my throat.', score: 'I don’t know.', story: 'I ate the shiny thing.', hx: 'No.', meds: 'No.', saw: 'They had the TV remote open, and the little round battery’s gone. They’re drooling.' }],
    d: ['They had swallowed a button battery. It can burn through the food pipe within about 2 hours, even when a child looks well, so it’s always an emergency.', 'poison', true, 'whatPoison nilByMouth calm', { avoid: ['drink'], look: 'neck' }], serious: true,
    plan: (r, h) => [h.ev('say', h.between(r, 60, 140), { say: ['It hurts more.'] }), ...h.maybe(r, 0.5, h.ev('vomit', h.between(r, 120, 300)))],
  },
};
