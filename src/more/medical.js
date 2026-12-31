// Batch 3: illness.
export const MEDICAL = {
  quietMi: {
    c: ['Heart attack without chest pain', 'quiet walk food home stairs crowd', [[4, 'A', 'sitLean floorSit slump'], [1, 'V', 'slump supine']], { w: 4, age: [55, 88], hr: [94, 116], rr: [22, 28], o2: [91, 95], bp: [98, 138], look: { pale: 0.7, wet: 0.7 }, symptom: 'I’m worn out, and I feel sick. My jaw aches.', pain: 'My jaw, and between my shoulders.', score: 'Four.', story: 'I came over all weak, for no reason.', chest: 'No, not really. It’s more my jaw.', breath: 'A bit, yes.', meds: 'Insulin, and something for blood pressure.', hx: 'Diabetes, and high blood pressure.', saw: 'They went grey and sweaty, and they keep rubbing their jaw.' }],
    d: ['A heart attack without the usual chest pain. That’s common in older people, women and people with diabetes. The clues were sudden weakness, an aching jaw, nausea and pale damp skin.', 'illness', true, 'restUp calm aedNear chestQ', { painful: true, look: 'chest', heart: true }], serious: true,
    plan: (r, h) => [...h.maybe(r, 0.4, h.ev('vomit', h.between(r, 80, 220))), ...h.maybe(r, 0.3, h.ev('arrest', h.between(r, 150, 460), { shockable: true }))],
    pain: ['It came on out of nowhere.', 'Nothing changes it.', 'A deep ache.', 'From my jaw into my back.', 'Half an hour. It isn’t going away.'],
  },
  heartFailure: {
    c: ['Heart failure', 'quiet home walk stairs', [[3, 'A', 'tripod floorSit'], [1, 'V', 'slump']], { w: 4, age: [62, 90], hr: [104, 126], rr: [28, 36], o2: [83, 89], bp: [148, 186], look: { pale: 0.5, wet: 0.6, cyan: 0.3 }, symptom: 'Can’t… breathe. It’s like… drowning.', pain: 'It doesn’t hurt.', score: 'Zero.', story: 'I woke up… and couldn’t get air. I’ve been sleeping… in a chair all week.', breath: 'Yes… it’s awful lying down.', chest: 'No… just heavy.', meds: 'Water pills… and heart pills.', hx: 'Heart failure. My ankles are always swollen.', saw: 'They can’t catch their breath, and it sounds wet.' }],
    d: ['Heart failure: the heart couldn’t keep up, so fluid backed up into the lungs and ankles. Lying flat makes it much worse.', 'illness', true, 'sitUp calm breathCheck oxygenLow', { avoid: ['laidFlat'], look: 'chest' }], serious: true,
    plan: (r, h) => [h.drift('o2', -h.between(r, 0.8, 2), 66, 'oxygen', 40), h.ev('say', h.between(r, 60, 150), { say: ['Don’t… lay me down.'] }), ...h.maybe(r, 0.35, h.ev('worse', h.between(r, 260, 440), { unless: 'oxygen' }))],
    see: (v) => { v.jvd = 0.95; v.ankles = 0.9; v.noise = 'gurgle'; }, lungs: { kind: 'crackles', low: true },
  },
  shockHeart: {
    c: ['Shock from a failing heart', 'quiet home food', [[2, 'A', 'slump sitLean floorSit'], [2, 'V', 'slump supine']], { w: 2, age: [54, 86], hr: [112, 132], rr: [24, 32], o2: [87, 92], bp: [80, 90], look: { pale: 0.9, wet: 0.9, cyan: 0.2 }, symptom: 'So weak. I can’t… keep my eyes open.', pain: 'My chest… it aches.', score: 'Five.', story: 'My chest’s been bad since this morning. Now I can’t stand up.', chest: 'Since this morning.', breath: 'Yes.', meds: 'Heart pills.', hx: 'Two heart attacks.', saw: 'They’ve been unwell all day. Now they’re cold and clammy.' }],
    d: ['Shock because the heart was too weak to pump. The skin was cold, damp and pale, the pulse fast and weak, and nothing was bleeding.', 'illness', true, 'restUp calm aedNear oxygenLow warm nilByMouth', { avoid: ['drink'], look: 'chest', heart: true }], serious: true,
    plan: (r, h) => [h.drift('bp', -h.between(r, 1.5, 4), 58), h.ev('worse', h.between(r, 180, 320)), ...h.maybe(r, 0.4, h.ev('arrest', h.between(r, 300, 520), { shockable: true }))],
    see: (v) => { v.jvd = 0.9; },
  },
  shockInfection: {
    c: ['Shock from an infection', 'home quiet', [[2, 'A', 'supine floorHold sit'], [3, 'V', 'curled slump supine']], { w: 3, age: [40, 90], hr: [118, 138], rr: [26, 34], o2: [90, 94], bp: [82, 92], temp: [39.0, 40.0], look: { flush: 0.7, wet: 0.2 }, symptom: 'I’m freezing, but I’m burning up.', pain: 'My side aches, and everything’s sore.', score: 'Five.', story: 'I’ve had a bladder infection since Monday. Today I can’t get up.', meds: 'Antibiotics. I only started them yesterday.', hx: 'A bladder infection.', meal: 'I couldn’t keep anything down.', saw: 'They’ve been sick for days. Today they’re not making sense.' }],
    d: ['Shock from an infection that had spread through the blood. The skin starts out hot and flushed, not pale, while the pulse races and the blood pressure falls.', 'illness', true, 'restDown oxygenLow nilByMouth breathCheck', { avoid: ['drink'] }], serious: true,
    plan: (r, h) => [h.drift('bp', -h.between(r, 1.5, 3.5), 60), h.ev('worse', h.between(r, 170, 340)), ...h.maybe(r, 0.3, h.ev('vomit', h.between(r, 60, 260)))],
  },
  giBleed: {
    c: ['Bleeding in the stomach', 'home quiet food', [[3, 'A', 'floorHold floorSit curled'], [2, 'V', 'curled slump']], { w: 3, age: [38, 86], hr: [112, 132], rr: [20, 28], volume: [3500, 4000], look: { pale: 0.8, wet: 0.5 }, internal: 45, symptom: 'I feel faint. I’ve been throwing up.', pain: 'My stomach, right up here.', score: 'Four.', story: 'I threw up, and it looked like coffee grounds. Then it was red.', meds: 'Ibuprofen, every day, for my knees.', hx: 'An ulcer, years ago.', meal: 'Nothing’s stayed down since last night.', saw: 'They threw up, and there was blood in it.' }],
    d: ['Bleeding from the stomach. It looked like coffee grounds or fresh blood, and the stools had turned black. Aspirin would have made it worse.', 'illness', true, 'warm bellyFeel nilByMouth', { avoid: ['drink'], look: 'abdomen', painful: true, unsafe: 'gi' }], serious: true,
    plan: (r, h) => [h.ev('vomit', h.between(r, 40, 130), { blood: true }), h.ev('say', h.between(r, 140, 220), { say: ['Everything’s going grey.'] }), ...h.maybe(r, 0.6, h.ev('worse', h.between(r, 230, 400)))],
    pain: ['No, it’s come on over a few days.', 'Nothing helps.', 'It gnaws, and it burns.', 'Through to my back.', 'Since the weekend. It’s much worse today.'],
  },
  focalSeizure: {
    c: ['Seizure without shaking', 'quiet crowd food walk home', [[1, 'V', 'sit floorSit stand']], { w: 3, age: [18, 70], hr: [86, 104], story: 'What? I was just… where am I?', hx: 'Epilepsy.', meds: 'Something for seizures.', symptom: 'Foggy. What happened?', auto: true, saw: 'They were talking, and then they just stared and started smacking their lips. They don’t answer.' }],
    d: ['A seizure affecting part of the brain. They stared, smacked their lips and fumbled, and couldn’t answer. They’re kept safe and never held down.', 'illness', 'maybe', 'timeFit calm breathCheck'],
    plan: (r, h) => [h.ev('better', h.between(r, 110, 190)), ...h.maybe(r, 0.25, h.ev('seize', h.between(r, 60, 100)))],
  },
  longSeizure: {
    c: ['Seizure that won’t stop', 'quiet crowd home drugs', [[1, 'U', 'supine']], { w: 3, age: [18, 65], hr: [112, 132], o2: [84, 90], look: { cyan: 0.35, wet: 0.4 }, hx: 'Epilepsy.', meds: 'Something for seizures.', saw: 'They’ve been shaking for over five minutes! It won’t stop!' }],
    d: ['A seizure lasting more than five minutes. The brain and body run short of oxygen, and it may need drugs only paramedics carry.', 'illness', true, 'timeFit recovery oxygenHigh breathCheck'], serious: true,
    plan: (r, h) => [h.ev('seize', 1, { long: h.between(r, 170, 300) }), ...h.maybe(r, 0.4, h.ev('vomit', h.between(r, 330, 420)))],
  },
  highPressure: {
    c: ['Dangerously high blood pressure', 'quiet home food walk', [[1, 'A', 'sit floorSit sitLean']], { w: 2, age: [44, 86], hr: [84, 104], rr: [17, 22], bp: [194, 210], look: { flush: 0.4 }, symptom: 'My head’s splitting, and I’m seeing spots.', pain: 'My head, at the back.', score: 'Eight.', story: 'It started this morning. I ran out of my blood pressure pills last week.', meds: 'Blood pressure pills. I’ve run out.', hx: 'High blood pressure.', fast: ['Like this?', 'Okay.', 'The sky is blue in Ottawa.'], saw: 'They’ve been holding their head and squinting.' }],
    d: ['Dangerously high blood pressure, after running out of pills. It can bring on a stroke, so face, arms and speech are checked more than once.', 'illness', true, 'restUp calm fast', { painful: true, look: 'head' }], serious: true,
    plan: (r, h) => [...h.maybe(r, 0.4, h.ev('vomit', h.between(r, 90, 260))), ...h.maybe(r, 0.15, h.ev('seize', h.between(r, 240, 420)))],
    pain: ['It built up since this morning.', 'Light makes it worse.', 'Pounding.', 'Down into my neck.', 'Since breakfast. It’s worse now.'],
  },
  bellyPain: {
    c: ['Severe abdominal pain', 'quiet home food crowd', [[1, 'A', 'curled floorHold sitLean']], { w: 3, age: [18, 64], hr: [92, 112], rr: [18, 24], temp: [37.8, 38.8], look: { pale: 0.3, wet: 0.3 }, symptom: 'My stomach. It’s agony. I feel sick.', pain: 'Down here, on the right.', score: 'Eight.', story: 'It started around my belly button last night, and now it’s down here.', hit: 'No, nothing hit me.', meal: 'I couldn’t face breakfast.', saw: 'They’re doubled over. They won’t let anyone touch their stomach.' }],
    d: ['Severe pain low on the right side of the belly, with guarding and a fever. It fits appendicitis, and the cause doesn’t have to be named to know it needs a hospital.', 'illness', true, 'bellyFeel nilByMouth calm', { avoid: ['drink'], look: 'abdomen', painful: true }],
    plan: (r, h) => h.maybe(r, 0.5, h.ev('vomit', h.between(r, 80, 300))), tissue: { rlq: { guard: 1, sore: 1 } },
    pain: ['It came on slowly, last night.', 'Moving or coughing makes it worse.', 'Sharp.', 'It started in the middle and moved down here.', 'Since last night. It’s much worse.'],
  },
  hyper: {
    c: ['Hyperventilation', 'crowd sport quiet height', [[1, 'A', 'floorHold sit floorSit']], { w: 2, age: [18, 45], hr: [104, 124], rr: [32, 42], look: { pale: 0.2 }, symptom: 'My hands have… locked up. I can’t open them!', pain: 'My chest’s tight.', score: 'Four.', story: 'I got really worked up… and I couldn’t slow my breathing.', chest: 'Tight, all over.', breath: 'I can’t get… enough.', saw: 'They were crying and breathing really fast, and now their hands have gone all stiff.' }],
    d: ['Breathing too fast for too long. It washes out carbon dioxide, so fingers and lips tingle and the hands cramp. Never a paper bag: slow breathing fixes it.', 'illness', 'maybe', 'coach calm chestQ'], minor: true,
    see: (v) => { v.cramp = 1; v.limbs = { handL: { weak: 0.4, numb: 0.4 }, handR: { weak: 0.4, numb: 0.4 } }; },
  },
  bends: {
    c: ['Diving sickness', 'dive', [[3, 'A', 'floorHold floorSit supine'], [1, 'V', 'supine']], { w: 4, age: [20, 60], hr: [92, 112], rr: [20, 26], look: { soaked: true, pale: 0.2 }, symptom: 'My shoulders and knees ache, and my legs are tingling.', pain: 'Deep in my joints.', score: 'Seven.', story: 'I was scuba diving, and I came up too fast.', hit: 'No, I didn’t hit anything.', breath: 'A bit.', saw: 'They came up from a deep dive in a hurry. They were fine for ten minutes.' }],
    d: ['Diving sickness: gas dissolved in the blood under pressure had bubbled out on the way up. They lie flat, breathe high-flow oxygen, and need a pressure chamber.', 'water', true, 'layFlat oxygenHigh warm calm', { avoid: ['drink'] }], serious: true,
    plan: (r, h) => [h.ev('say', h.between(r, 70, 170), { say: ['I can’t feel my feet now.'] }), ...h.maybe(r, 0.35, h.ev('worse', h.between(r, 240, 420), { unless: 'oxygen' }))],
    see: (v) => { v.limbs = { footL: { weak: 0.4, numb: 0.7 }, footR: { weak: 0.4, numb: 0.7 } }; },
    pain: ['It came on after I got out.', 'Rubbing doesn’t help. Nothing does.', 'Deep, like a toothache.', 'It moves from joint to joint.', 'Twenty minutes. It’s spreading.'],
  },
};
