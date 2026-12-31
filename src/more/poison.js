// Batch 5: poisoning. Always by accident: nobody here means to hurt themselves.
const LR = (...k) => k.flatMap((x) => [x + 'L', x + 'R']);
export const POISON = {
  corrosive: {
    c: ['Swallowed a corrosive', 'kitchen home farm', [[3, 'A', 'floorHold sit floorSit'], [1, 'V', 'curled']], { w: 3, hr: [104, 124], rr: [20, 28], look: { pale: 0.3, wet: 0.4 }, symptom: 'It burns… all the way down.', pain: 'My mouth, my throat, my chest.', score: 'Nine.', story: { farm: 'I thought it was my water bottle. Someone had put cleaner in it.', '': 'I took a swig from the wrong bottle. It was drain cleaner.' }, breath: 'It’s a bit tight.', saw: 'There’s drain cleaner in that bottle. They drank some!' }],
    d: ['They had swallowed something corrosive. It burned on the way down and would burn again on the way up, so they’re never made to vomit.', 'poison', true, 'whatPoison nilByMouth breathCheck sitUp', { avoid: ['drink'], look: 'face' }], serious: true,
    plan: (r, h) => [h.drift('o2', -h.between(r, 0.3, 1.2), 80, 'oxygen', 90), ...h.maybe(r, 0.5, h.ev('vomit', h.between(r, 80, 260), { blood: true })), ...h.maybe(r, 0.3, h.ev('worse', h.between(r, 260, 440)))],
    see: (v) => v.marks.unshift({ kind: 'corrosive', at: [0, 1.478, 0.156], r: 0.03, k: 1 }),
    pain: ['Yes, right away.', 'Swallowing makes it worse.', 'It burns.', 'Down into my chest.', 'A few minutes. It’s getting worse.'],
  },
  wrongPills: {
    c: ['Took the wrong medicine', 'home food quiet', [[2, 'A', 'sit floorSit'], [2, 'V', 'slump curled']], { w: 2, age: [58, 90], hr: [44, 56], bp: [82, 94], look: { pale: 0.5, wet: 0.2 }, symptom: 'I’m so dizzy. Everything’s far away.', pain: 'Nowhere.', score: 'Zero.', story: 'I took my pills. I think I took my brother’s heart pills as well, by mistake.', meds: 'I’ve got them mixed up. They were in the same drawer.', hx: 'My memory’s not what it was.', saw: 'They mixed up the pill boxes this morning, and now they can hardly sit up.' }],
    d: ['They had taken someone else’s medicine by mistake. The containers tell the hospital what it was, and how much.', 'poison', true, 'whatPoison restDown breathCheck nilByMouth', { avoid: ['drink'] }], serious: true,
    plan: (r, h) => [h.drift('hr', -1.5, 34), h.drift('bp', -1.5, 66), ...h.maybe(r, 0.5, h.ev('worse', h.between(r, 200, 400)))],
  },
  berries: {
    c: ['Ate a poisonous plant', 'nature', [[3, 'A', 'floorHold floorSit'], [1, 'V', 'curled']], { warm: true, w: 2, age: [18, 60], hr: [112, 134], look: { flush: 0.5 }, symptom: 'My mouth’s so dry. Everything’s blurry.', pain: 'My stomach’s cramping.', score: 'Six.', story: 'I ate some berries off a bush. I thought they were blueberries.', meal: 'Just those berries, about an hour ago.', saw: 'They were eating berries off that bush. I’ve still got some of them.' }],
    d: ['They had eaten poisonous berries. A piece of the plant goes to the hospital with them.', 'poison', true, 'whatPoison nilByMouth calm', { avoid: ['drink'], painful: true, look: 'abdomen' }],
    plan: (r, h) => [h.ev('vomit', h.between(r, 60, 180)), ...h.maybe(r, 0.4, h.ev('worse', h.between(r, 240, 420)))],
    pain: ['It came on slowly.', 'Nothing helps.', 'Cramps, in waves.', 'All over my belly.', 'Half an hour. It’s getting worse.'],
  },
  detergent: {
    c: ['Bit into a detergent pod', 'home kitchen', [[2, 'A', 'sit floorSit'], [1, 'V', 'slump curled']], { w: 1, age: [74, 92], hr: [92, 110], rr: [22, 28], o2: [90, 94], look: { pale: 0.2 }, symptom: 'It tastes terrible. My throat’s all foamy.', pain: 'My throat.', score: 'Four.', story: 'I thought it was a candy.', hx: 'They tell me I’ve got dementia.', saw: 'They put a laundry pod in their mouth. They’ve got dementia, and it looked like a candy.' }],
    d: ['They had bitten into a laundry pod, mistaking it for candy. The concentrated soap foams, burns and can get into the lungs.', 'poison', true, 'whatPoison nilByMouth breathCheck sitUp', { avoid: ['drink'], look: 'face' }],
    plan: (r, h) => [...h.maybe(r, 0.7, h.ev('vomit', h.between(r, 50, 200))), h.drift('o2', -h.between(r, 0.3, 1.2), 80, 'oxygen', 60)],
  },
  injected: {
    c: ['Injected with animal medicine by accident', 'farm', [[1, 'A', 'floorSit sit floorHold']], { w: 4, age: [19, 66], hr: [54, 66], rr: [10, 14], look: { pale: 0.4 }, skin: [LR('hand'), 'needle'], symptom: 'I feel really woozy.', pain: 'My hand, where it went in.', score: 'Two.', story: 'The calf kicked, and I stuck myself with the sedative.', saw: 'They were giving the calf a needle and jabbed their own hand.' }],
    d: ['A veterinary sedative injected by accident. It can slow breathing within minutes, and the bottle says what it is.', 'poison', true, 'whatPoison breathCheck restDown'], serious: true,
    plan: (r, h) => [h.drift('rr', -0.7, 5), h.ev('worse', h.between(r, 120, 260)), ...h.maybe(r, 0.5, h.ev('worse', h.between(r, 300, 460)))],
  },
  alcohol: {
    c: ['Alcohol poisoning', 'drugs crowd alley home', [[2, 'P', 'supine curled slump'], [2, 'U', 'supine curled']], { w: 4, age: [19, 40], hr: [100, 118], rr: [6, 9], o2: [84, 90], bp: [90, 102], temp: [35.0, 35.8], look: { pale: 0.5, cool: true, wet: 0.3 }, saw: 'They drank most of a bottle on a dare. Now I can’t wake them up.' }],
    d: ['Alcohol poisoning: slow breathing, cold skin and no way to wake them. They could choke on vomit, or stop breathing. It isn’t something to sleep off.', 'poison', true, 'openAir breaths recovery warm nilByMouth', { avoid: ['drink'] }], serious: true,
    plan: (r, h) => [h.drift('rr', -0.4, 4), h.ev('vomit', h.between(r, 50, 220)), ...h.maybe(r, 0.4, h.ev('worse', h.between(r, 200, 380)))],
    see: (v, h) => { if (h.yes(0.4)) v.wet = 1; },
  },
  stimulants: {
    c: ['Stimulant drugs', 'drugs crowd', [[3, 'A', 'stand floorSit'], [2, 'V', 'floorSit']], { w: 3, age: [19, 50], hr: [138, 158], rr: [24, 32], bp: [162, 192], temp: [38.6, 39.8], look: { flush: 0.7, wet: 0.9 }, symptom: 'My heart’s going to explode. Is someone behind me?', pain: 'My chest’s pounding.', score: 'Five.', story: 'I took something. I don’t know what was in it.', chest: 'It’s pounding.', saw: 'They took a pill an hour ago. They can’t sit still, and they’re burning up.' }],
    d: ['A stimulant drug: racing heart, high temperature, huge pupils and fear. It can bring on a heart attack, a seizure or heat stroke.', 'poison', true, 'whatPoison calm cool chestQ aedNear', { heart: true }], serious: true, confused: true,
    plan: (r, h) => [h.drift('temp', 0.1, 41, 'cool'), ...h.maybe(r, 0.3, h.ev('seize', h.between(r, 150, 420), { unless: 'cool' })), ...h.maybe(r, 0.1, h.ev('arrest', h.between(r, 300, 520), { shockable: true }))],
    see: (v) => { v.eyes = { L: 1, R: 1 }; },
  },
  edible: {
    c: ['Too much cannabis', 'crowd food home drugs', [[4, 'A', 'sit floorSit floorHold'], [1, 'V', 'slump']], { w: 2, age: [19, 76], hr: [108, 128], look: { pale: 0.3, wet: 0.2 }, symptom: 'I think I’m dying. Everything’s so slow.', pain: 'Nowhere.', score: 'Zero.', story: 'I had a brownie. Nothing happened, so I had two more.', chest: 'It’s racing.', meal: 'Three brownies, a couple of hours ago.', saw: 'They ate a few of those brownies. The special kind.' }],
    d: ['Too much cannabis, eaten. It takes an hour or two to hit, and then feels frightening. Calm, watching and time are what help.', 'poison', 'maybe', 'whatPoison calm breathCheck'], minor: true,
    plan: (r, h) => [...h.maybe(r, 0.4, h.ev('vomit', h.between(r, 80, 300))), ...h.maybe(r, 0.2, h.ev('worse', h.between(r, 200, 420)))],
    see: (v) => { v.eyeMarks = { L: { red: 0.7 }, R: { red: 0.7 } }; },
  },
  ivy: {
    c: ['Poison ivy', 'nature', [[1, 'A', 'sit floorSit stand']], { warm: true, w: 1, skin: [LR('forearm', 'shin'), null], symptom: 'It’s so itchy. It’s driving me mad.', pain: 'It’s more itchy than sore.', score: 'Two.', story: 'I pulled some weeds the other day. This came up last night.', saw: 'They’ve been scratching like crazy.' }],
    d: ['A poison ivy rash, in a streak where the plant brushed past. Washing gets the oil off skin and clothes before it spreads.', 'poison', false, 'flush advise', { local: true }], minor: true,
    see: (v, h) => { const p = h.skin.rest, leg = p[1] < 0.6; v.marks.unshift({ kind: 'ivy', at: p, to: leg ? [p[0], p[1] - 0.09, p[2] + 0.004] : [p[0] + Math.sign(p[0]) * 0.035, p[1] - 0.045, p[2] + 0.045], r: h.size('ivy'), k: 1 }); },
    pain: ['No, it came up overnight.', 'Scratching makes it worse. Cold helps.', 'It itches like mad.', 'It’s spreading in a line.', 'Since last night.'],
  },
};
