// Batch 1: injuries.
const LR = (...k) => k.flatMap((x) => [x + 'L', x + 'R']);
/** What a hand finds over a break, a joint out of place, a sprain and a strain. */
const BROKEN = { sore: 1, swell: 0.7, step: 0.55, rough: 0.5 }, SMALL = { sore: 1, swell: 0.75 }, OUT = { sore: 1, swell: 0.55, step: 1 }, SPRAIN = { sore: 1, swell: 0.6 }, STRAIN = { sore: 1 };
const side = (v) => (v < 0 ? 'R' : 'L');
export const TRAUMA = {
  /* the chest */
  flail: {
    c: ['Flail chest', 'machine crush height road sled', [[3, 'A', 'floorHold floorSit'], [1, 'V', 'curled supine']], { w: 3, hr: [108, 128], rr: [28, 36], o2: [86, 91], look: { pale: 0.4, cyan: 0.15 }, injury: [['chest'], 'fracture'], site: 'ribs', signs: { sore: 1, swell: 0.4, rough: 0.8 }, squeeze: 'flail', symptom: 'Can’t get… a breath in.', pain: 'My ribs… all down this side.', score: 'Nine.', story: 'It slammed into me… right in the chest.', chest: 'Yes… really bad.', breath: 'Yes… it won’t… work.', saw: 'They took a huge hit to the chest.' }],
    d: ['Several ribs broken in two places, so a section of the chest wall moved the wrong way with each breath. The lung under it was bruised.', 'machine', true, 'sitUp breathCheck oxygenLow'], serious: true,
    plan: (r, h) => [h.drift('o2', -h.between(r, 1, 2.4), 70, 'upright', 40), h.drift('hr', 4, 146), h.ev('say', h.between(r, 80, 170), { say: ['I’m getting… so tired.'] }), ...h.maybe(r, 0.35, h.ev('worse', h.between(r, 260, 460)))],
    pain: ['Yes… when I got hit.', 'Breathing in… is the worst.', 'Like knives.', 'Around my side.', 'Since it happened. It’s getting harder.'],
  },
  pneumo: {
    c: ['Collapsed lung', 'sport quiet walk boards height', [[1, 'A', 'floorHold sit floorSit']], { w: 3, age: [18, 58], hr: [96, 116], rr: [22, 28], o2: [90, 94], injury: [['chest'], 'bruise'], site: 'ribs', signs: { sore: 1 }, squeeze: 'air', symptom: 'I’m short of breath. It came on all at once.', pain: 'My chest, just on this side.', score: 'Six.', story: { sport: 'I got an elbow in the ribs, and now I can’t catch my breath.', boards: 'I got hit into the boards.', height: 'I landed on my side.', '': 'I coughed, felt a sort of pop, and then it hurt to breathe.' }, chest: 'Yes. One side.', breath: 'Yes. More than it should be.', saw: 'They grabbed their side and couldn’t catch their breath.' }],
    d: ['A collapsed lung: air had leaked into the chest, so one side was quiet. It wasn’t under pressure yet, but it can become so.', 'sport', true, 'sitUp breathCheck oxygenLow'], serious: true,
    plan: (r, h) => [h.drift('o2', -h.between(r, 0.4, 1.4), 78, 'oxygen', 60), h.drift('rr', 0.6, 34), ...h.maybe(r, 0.4, h.ev('say', h.between(r, 120, 260), { say: ['It’s harder to breathe than before.'] }))],
    see: (v, h) => { v.still = side(h.injury.pt.rest[0]); },
    pain: ['Yes, all of a sudden.', 'It’s worse when I breathe in.', 'Sharp.', 'A bit, up to my shoulder.', 'Since it started. It’s a little worse.'],
  },
  hemo: {
    c: ['Bleeding into the chest', 'machine crush height road', [[3, 'A', 'floorHold floorSit'], [1, 'V', 'curled supine']], { w: 2, hr: [112, 130], rr: [24, 32], o2: [89, 93], volume: [3800, 4200], look: { pale: 0.6, wet: 0.4 }, internal: 70, injury: [['chest'], 'fracture'], site: 'ribs', signs: { sore: 1, swell: 0.5, step: 0.5, rough: 0.6 }, squeeze: 'quiet', symptom: 'I feel faint, and I can’t get my breath.', pain: 'My ribs, and it’s deep.', score: 'Eight.', story: 'It hit me in the side. Hard.', chest: 'Yes.', breath: 'Yes.', saw: 'They took it in the side, and they’ve gone really pale.' }],
    d: ['Bleeding inside the chest from broken ribs. It takes up the room the lung needs, so there were signs of both shock and trouble breathing.', 'machine', true, 'sitUp breathCheck oxygenLow warm'], serious: true,
    plan: (r, h) => [h.drift('o2', -h.between(r, 0.6, 1.6), 76), h.ev('say', h.between(r, 90, 200), { say: ['I’m so cold.'] }), ...h.maybe(r, 0.4, h.ev('worse', h.between(r, 240, 420)))],
    see: (v, h) => { v.still = side(h.injury.pt.rest[0]); },
  },
  sternum: {
    c: ['Broken breastbone', 'machine crush road boards', [[1, 'A', 'floorHold floorSit']], { w: 1, hr: [92, 110], rr: [20, 26], injury: [['chest'], 'fracture'], site: 'sternum', signs: BROKEN, symptom: 'It hurts right in the middle of my chest.', pain: 'Right here, on the bone.', score: 'Seven.', story: 'I got slammed right in the middle of the chest.', chest: 'Yes, right on the bone.', breath: 'It hurts if I breathe deep.', saw: 'They took it straight in the chest.' }],
    d: ['A broken breastbone. A blow that hard can bruise the heart as well.', 'machine', true, 'sitUp breathCheck chestQ'],
    plan: (r, h) => h.maybe(r, 0.08, h.ev('arrest', h.between(r, 200, 480), { shockable: true })),
  },
  scapula: {
    c: ['Broken shoulder blade', 'height sled road boards', [[1, 'A', 'floorHold floorSit']], { w: 1, hr: [90, 108], injury: [LR('shoulder'), 'fracture'], site: 'scapula', signs: BROKEN, symptom: 'My back, up by the shoulder. I can’t lift my arm.', pain: 'Behind my shoulder.', score: 'Seven.', story: 'I landed flat on my back.', hit: 'No, my back took it.', saw: 'They landed hard on their back.' }],
    d: ['A broken shoulder blade. It takes a lot of force, so the ribs, lungs and spine have to be thought of too.', 'height', true, 'cspine sling csm', { spine: true }],
  },
  blast: {
    c: ['Blast injury', 'fire kitchen electric', [[3, 'A', 'floorSit floorHold supine'], [2, 'V', 'supine curled']], { w: 2, age: [18, 70], hr: [104, 126], rr: [24, 32], o2: [89, 94], look: { pale: 0.3 }, wound: [LR('forearm', 'upperArm'), 60, 130], symptom: 'What? I can’t hear you! My ears are ringing!', pain: 'My chest, and my arm.', score: 'Seven.', story: 'What? It blew up! It just blew up!', chest: 'What? Yes. It’s tight.', breath: 'It’s hard to breathe.', hit: 'I got thrown back. I don’t know.', saw: { fire: 'Somebody threw a spray can on the fire, and it blew up.', kitchen: 'The gas went off with a bang and threw them back.', electric: 'The box exploded right beside them.' } }],
    d: ['A blast. The flying pieces are easy to see, but the pressure wave also injures ears and lungs, and that can show up later.', 'blast', true, 'bleed dressing sitUp breathCheck oxygenLow'], serious: true,
    plan: (r, h) => [h.drift('o2', -h.between(r, 0.5, 1.8), 78, 'oxygen', 60), ...h.maybe(r, 0.35, h.ev('worse', h.between(r, 220, 440)))],
    see: (v, h) => { v.marks.push(h.mark('puncture', 'cheek', h.L, 0.009), h.mark('puncture', 'arm', h.L, 0.01), h.mark('blast', 'upperChest', h.L, 0.06), h.mark('blast', 'forearm', h.other(h.L), 0.05), h.mark('soot', 'forehead', h.L, 0.03, 0.5), h.mark('blood', 'ear', h.L, 0.007)); },
  },
  /* cuts, scrapes and bruises */
  gash: {
    c: ['Deep cut', 'glass machine kitchen skate nature', [[1, 'A', 'floorHold sit floorSit']], { w: 2, hr: [84, 102], wound: [LR('forearm', 'shin', 'hand'), 45, 85], symptom: 'It’s deep. I can see right into it.', pain: '$part.', score: 'Five.', story: { glass: 'The glass broke in my hand.', machine: 'A sharp edge caught me.', kitchen: 'The lid of the can got me.', skate: 'I fell on a blade.', nature: 'I slipped on a sharp rock.' }, saw: 'It’s a pretty deep cut. It won’t stop bleeding.' }],
    d: ['A deep cut that needs stitches. It bled steadily, not fast enough to be dangerous if it’s pressed.', 'cut', 'maybe', 'bleed dressing csm'],
    see: (v, h) => v.marks.unshift({ kind: 'laceration', at: h.wound.pt.rest, r: 0.026, k: 1 }),
  },
  scrape: {
    c: ['Scrapes', 'walk sport fall road nature', [[1, 'A', 'floorSit sit stand']], { w: 1, wound: [LR('knee', 'forearm', 'hand'), 8, 16], symptom: 'It stings. I think it’s only a scrape.', pain: '$part.', score: 'Three.', story: 'I tripped and skidded along the ground.', saw: 'They tripped and slid. They got right back up.' }],
    d: ['Scrapes from a skid along the ground. They bleed little, but dirt gets ground in.', 'fall', false, 'cleanDress', { local: true }], minor: true,
    see: (v, h) => v.marks.unshift({ kind: 'graze', at: h.wound.pt.rest, r: 0.04, k: 1 }, h.mark('graze', 'hand', h.other(h.L), 0.024, 0.8)),
  },
  nailFoot: {
    c: ['Stepped on a nail', 'machine nature farm crush', [[1, 'A', 'floorHold floorSit sit']], { w: 2, wound: [LR('foot'), 8, 16], symptom: 'It went right through my shoe.', pain: '$part.', score: 'Five.', story: 'I stepped on a nail. It came out when I pulled my foot up.', hx: 'I can’t remember my last tetanus shot.', saw: 'They stepped on a board with a nail in it.' }],
    d: ['A puncture from a nail. The hole is tiny but deep, so the worry is infection and tetanus, not blood.', 'cut', 'maybe', 'cleanDress advise', { local: true }], minor: true,
    see: (v, h) => v.marks.unshift({ kind: 'puncture', at: h.wound.pt.rest, r: 0.01, k: 1 }),
  },
  bruising: {
    c: ['Deep bruise', 'sport boards sled sleds machine', [[1, 'A', 'floorHold floorSit sit']], { w: 1, injury: [LR('thigh', 'upperArm'), 'bruise'], signs: { sore: 1, swell: 0.8, firm: 0.6 }, symptom: 'It’s gone hard and tight.', pain: '$part.', score: 'Five.', story: 'I took a knee right in the muscle.', saw: 'They got kneed. They tried to walk it off.' }],
    d: ['Deep bruising in a muscle, with swelling and a dark mark but no sign of a break.', 'sport', false, 'coldPack csm', { local: true }], minor: true,
    see: (v, h) => v.marks.unshift({ kind: 'deep', at: h.injury.pt.rest, r: 0.055, k: 1 }),
  },
  /* pinned, and out of a crash */
  pinLeg: {
    c: ['Leg trapped under a beam', 'machine crush', [[4, 'A', 'supine'], [1, 'V', 'supine']], { w: 3, age: [18, 70], hr: [104, 124], rr: [20, 26], look: { pale: 0.4 }, load: true, injury: [LR('shin'), 'fracture'], symptom: 'Get it off me. Please, just get it off!', pain: '$Part. It’s crushing it.', score: 'Nine.', story: 'It came down and caught my leg.', hit: 'No. Only my leg.', saw: 'It came down right on their leg. We didn’t know if we should lift it.' }],
    d: ['A leg trapped under a heavy beam. On a limb the weight stays where it is until paramedics come, because letting go suddenly can start bleeding and send poisons from the crushed muscle to the heart.', 'machine', true, 'leaveLoad warm calm csm', { avoid: ['moved'], painful: true }], serious: true,
  },
  pinChest: {
    c: ['Chest trapped under a beam', 'machine crush', [[2, 'A', 'supine'], [3, 'V', 'supine']], { w: 3, age: [18, 70], hr: [118, 136], rr: [30, 38], o2: [84, 89], look: { pale: 0.5, cyan: 0.3 }, load: true, injury: [['chest'], 'fracture'], symptom: 'Can’t… breathe…', pain: 'My… chest.', score: 'Ten.', story: 'It fell… on me.', breath: 'Can’t…', chest: 'Yes.', saw: 'It came down right across their chest. It’s too heavy for one person.' }],
    d: ['A heavy beam across the chest, stopping them from breathing in. On the head, neck, chest or belly, a weight has to come off as soon as it’s safe.', 'machine', true, 'liftLoad breathCheck oxygenHigh', {}], serious: true,
    plan: (r, h) => [h.drift('o2', -4, 60, 'lifted'), h.ev('worse', h.between(r, 110, 180), { unless: 'lifted' }), h.ev('worse', h.between(r, 220, 280), { unless: 'lifted' }), h.ev('arrest', h.between(r, 330, 420), { unless: 'lifted' })],
  },
  walkedAway: {
    c: ['Walking around after a crash', 'road', [[1, 'A', 'stand']], { w: 3, age: [19, 75], hr: [92, 112], rr: [18, 22], symptom: 'I’m a bit shaky. My neck’s stiff.', pain: 'The back of my neck.', score: 'Four.', story: 'We got hit from behind. I climbed out by myself.', hit: 'The back of my head, on the headrest.', out: 'No. I remember all of it.', saw: 'They got out of the car on their own. They’ve been walking around since.' }],
    d: ['Out of the car and walking after a crash, with a sore neck. Someone already on their feet can stay on them: the head is held still where they are, and nobody lays them down.', 'vehicle', true, 'cspine onFeet calm', { spine: true, look: 'neck' }],
    plan: (r, h) => h.maybe(r, 0.4, h.ev('say', h.between(r, 90, 220), { say: ['My fingers feel a bit tingly. Is that bad?'] })),
  },
  /* the head and face */
  jaw: {
    c: ['Broken jaw', 'alley sport boards ice', [[1, 'A', 'floorHold sit floorSit']], { w: 1, age: [18, 60], hr: [90, 110], injury: [['face'], 'fracture'], site: 'jaw', signs: BROKEN, symptom: 'My teesh don’t… fit right.', pain: 'My jaw.', score: 'Eight.', story: { alley: 'Some guy hit me. My jaw.', '': 'I got hit right in the jaw.' }, hit: 'Just my jaw. My neck’s okay.', saw: 'They got hit in the face. They can’t close their mouth properly.' }],
    d: ['A broken jaw. Blood, teeth and a loose tongue can block the airway, so they lean forward.', 'violence', true, 'headQ sitUp mouthLook coldPack'],
    see: (v, h) => { v.mouth = { ...v.mouth, broken: 1 }; v.marks.push({ kind: 'fresh', at: h.injury.pt.rest, r: 0.03, k: 0.8 }); },
  },
  cheek: {
    c: ['Broken cheekbone', 'sport alley boards ice', [[1, 'A', 'floorHold sit floorSit']], { w: 1, age: [18, 60], hr: [84, 102], injury: [['face'], 'fracture'], site: 'cheekbone', signs: BROKEN, symptom: 'My cheek’s numb, and I’m seeing double.', pain: 'My cheek, under the eye.', score: 'Six.', story: { alley: 'Somebody punched me.', '': 'I caught an elbow in the face.' }, hit: 'Just my face, I think.', saw: 'They got hit right under the eye.' }],
    d: ['A broken cheekbone: a flat, numb cheek and double vision.', 'sport', true, 'headQ coldPack'],
    see: (v, h) => v.marks.push(h.mark('fresh', 'eye', side(h.injury.pt.rest[0]), 0.026, 0.8)),
  },
  noseBreak: {
    c: ['Broken nose', 'sport alley boards ice', [[1, 'A', 'floorHold sit floorSit']], { w: 1, age: [18, 60], wound: [['face'], 14, 26], woundAt: 'nose', injury: [['face'], 'fracture'], together: true, site: 'nose', signs: { sore: 1, swell: 0.7, step: 0.8, rough: 0.7 }, symptom: 'By dose. I think it’s brokud.', pain: 'My nose.', score: 'Six.', story: { alley: 'He punched me in the nose.', '': 'The ball hit me right in the nose.' }, hit: 'No, only my nose.', saw: 'They got hit square in the nose. There’s blood everywhere.' }],
    d: ['A broken nose, with a nosebleed.', 'sport', 'maybe', 'headQ pinchNose coldPack', { avoid: ['flat'], local: true }],
    see: (v, h) => v.marks.push(h.mark('fresh', 'eye', 'L', 0.022, 0.5), h.mark('fresh', 'eye', 'R', 0.022, 0.5)),
  },
  icp: {
    c: ['Pressure building inside the skull', 'height stairs boards road alley', [[3, 'A', 'sit floorSit supine'], [2, 'V', 'supine curled']], { w: 3, hr: [66, 78], rr: [12, 16], bp: [146, 164], wound: [['head'], 12, 26], symptom: 'My head’s killing me. I just want to sleep.', pain: 'My head, all over.', score: 'Eight.', story: 'I hit my head earlier. I thought I was okay.', hit: 'Yes. Hard.', out: 'For a bit, I think. Then I was fine.', meds: 'A blood thinner.', saw: 'They hit their head a while ago and seemed fine. Now they’re acting strange.' }],
    d: ['Bleeding inside the skull. They seemed well at first, then became slowly drowsier as the pressure rose, with a slow pulse, high blood pressure and one large pupil.', 'fall', true, 'cspine breathCheck headQ', { spine: true }], serious: true,
    plan: (r, h) => [h.drift('bp', 4, 206), h.drift('hr', -2.6, 44), h.ev('say', h.between(r, 40, 90), { say: ['I’m so… tired. Let me sleep.', 'Everything’s going blurry.'] }), h.ev('worse', h.between(r, 110, 210)), h.ev('sign', h.between(r, 170, 250), { seen: { eyes: { [r() < 0.5 ? 'L' : 'R']: 1.15 } } }), h.ev('vomit', h.between(r, 180, 330)), h.ev('worse', h.between(r, 300, 420)), h.drift('rr', -0.9, 6, null, 260), ...h.maybe(r, 0.35, h.ev('seize', h.between(r, 380, 520)))],
    pain: ['No, it built up after I hit it.', 'Lying flat makes it worse.', 'Pounding.', 'All over my head.', 'An hour or two. It’s much worse now.'],
  },
  /* the spine and pelvis */
  cordNeck: {
    c: ['Spinal cord injury in the neck', 'dive boards height sled', [[1, 'A', 'supine']], { w: 2, age: [18, 60], hr: [48, 60], rr: [18, 26], bp: [80, 92], o2: [90, 94], look: { flush: 0.35 }, injury: [['neck'], 'fracture'], signs: { sore: 1, swell: 0.5, step: 0.5 }, symptom: 'I can’t move. I can’t feel anything below my chest.', pain: 'My neck.', score: 'Seven.', story: 'I went in head first. Then nothing worked.', hit: 'Yes, right on the top.', breath: 'It’s hard to take a deep breath.', saw: 'They landed on their head. They haven’t moved since.' }],
    d: ['An injury to the spinal cord in the neck: no feeling or movement below it, and a slow pulse with low blood pressure and warm skin, because the vessels had lost their signals.', 'sport', true, 'cspine csm breathCheck warm oxygenLow', { spine: true }], serious: true,
    plan: (r, h) => [h.drift('rr', -0.5, 8, null, 90), h.drift('o2', -h.between(r, 0.4, 1.2), 78, 'oxygen', 90), ...h.maybe(r, 0.4, h.ev('say', h.between(r, 80, 200), { say: ['I can’t… get enough air.'] }))],
    see: (v) => { v.limbs = Object.fromEntries(['handL', 'handR', 'footL', 'footR'].map((k) => [k, { weak: /hand/.test(k) ? 0.9 : 1, numb: 1 }])); },
    pain: ['Yes, when I landed.', 'I can’t move it to find out.', 'Sharp.', 'It stops. Below that I feel nothing.', 'Since I landed.'],
  },
  cordBack: {
    c: ['Spinal cord injury in the back', 'height sled road', [[1, 'A', 'supine crumpled']], { w: 2, age: [18, 70], hr: [70, 88], bp: [92, 108], injury: [['back'], 'fracture'], site: 'lowBack', signs: { sore: 1, swell: 0.6, step: 0.6 }, symptom: 'My legs. I can’t feel my legs!', pain: 'My back.', score: 'Eight.', story: 'I landed right on my back, and my legs went dead.', hit: 'No. It was my back.', saw: 'They came down on their back. They keep saying they can’t feel their legs.' }],
    d: ['An injury to the spinal cord in the back: no feeling or movement in the legs, while the arms work.', 'height', true, 'cspine csm warm', { spine: true }], serious: true,
    see: (v) => { v.limbs = { footL: { weak: 1, numb: 1 }, footR: { weak: 1, numb: 1 } }; },
    pain: ['Yes, when I landed.', 'I’m scared to move.', 'Sharp, and it burns.', 'It stops at my hips. I can’t feel past there.', 'Since I landed.'],
  },
  pelvis: {
    c: ['Broken pelvis', 'road height machine crush', [[3, 'A', 'supine crumpled'], [2, 'V', 'supine']], { w: 3, age: [18, 78], hr: [112, 130], rr: [22, 28], volume: [3800, 4300], look: { pale: 0.6, wet: 0.4 }, internal: 85, injury: [['pelvis'], 'fracture'], symptom: 'I can’t move my legs. It’s my hips.', pain: 'My hips, right through.', score: 'Ten.', story: { road: 'The car pinned me.', machine: 'It rolled over my hips.', height: 'I came down on my hip.', crush: 'It landed across my hips.' }, hit: 'I don’t think so.', saw: 'It got them across the hips. They can’t get up.' }],
    d: ['A broken pelvis. It can bleed two litres or more inside with nothing to see.', 'vehicle', true, 'cspine warm', { spine: true }], serious: true,
    plan: (r, h) => [h.ev('say', h.between(r, 70, 160), { say: ['I feel sick. I’m going to pass out.'] }), h.ev('worse', h.between(r, 240, 380)), ...h.maybe(r, 0.5, h.ev('worse', h.between(r, 440, 600)))],
  },
  backStrain: {
    c: ['Strained back', 'home quiet sport machine farm', [[1, 'A', 'floorHold sit supine']], { w: 1, age: [24, 70], injury: [['back'], 'strain'], site: 'lowBack', signs: STRAIN, symptom: 'My back’s seized up. I can’t straighten.', pain: 'My lower back.', score: 'Six.', story: 'I bent down to lift a box, and it just went.', hit: 'No, nothing hit me.', saw: 'They bent over to pick something up and got stuck.' }],
    d: ['A strained back muscle from lifting: no fall or blow, and normal feeling and movement in the legs.', 'sport', false, 'csm coldPack', { local: true }], minor: true,
    pain: ['Yes, when I lifted.', 'Moving is worse. Lying with my knees bent helps.', 'It grabs, like a cramp.', 'No. It stays in my back.', 'Since I lifted that box. About the same.'],
  },
  /* broken bones */
  openBreak: {
    c: ['Open fracture', 'height road machine sport sled', [[4, 'A', 'supine floorHold crumpled'], [1, 'V', 'supine']], { w: 4, hr: [98, 118], rr: [18, 24], look: { pale: 0.4, wet: 0.2 }, injury: [LR('shin', 'forearm', 'thigh'), 'fracture'], signs: { sore: 1, swell: 0.8, step: 1, rough: 1, loose: 0.6 }, together: true, bone: true, wound: [LR('shin', 'forearm', 'thigh'), 50, 95], symptom: 'Is that my bone? Oh God, is that bone?', pain: '$part.', score: 'Nine.', story: { road: 'The bumper got me.', height: 'I landed on it, and it snapped.', machine: 'It got caught and twisted.', '': 'I felt it snap.' }, saw: 'I can see the bone. I can’t look.' }],
    d: ['An open fracture: the bone had come through the skin. It’s dressed around the bone end, never pushed back in.', 'height', true, 'dressing splint csm warm'], serious: true,
    plan: (r, h) => h.maybe(r, 0.3, h.ev('say', h.between(r, 80, 200), { say: ['I think I’m going to faint.'] })),
  },
  elbow: {
    c: ['Broken elbow', 'fall ice sport boards', [[1, 'A', 'floorHold sit']], { w: 1, hr: [86, 104], injury: [LR('forearm'), 'fracture'], site: 'elbow', signs: BROKEN, symptom: 'My elbow. I can’t bend it or straighten it.', pain: 'My elbow.', score: 'Eight.', story: 'I landed on the point of my elbow.', saw: 'They landed right on their elbow.' }],
    d: ['A broken elbow. The artery and nerves to the hand run right beside it, so it’s splinted as found.', 'fall', 'maybe', 'splint csm coldPack'],
  },
  colles: {
    c: ['Broken wrist', 'fall ice skate walk', [[1, 'A', 'floorHold sit']], { w: 2, hr: [84, 102], injury: [LR('forearm'), 'fracture'], site: 'wrist', signs: { sore: 1, swell: 0.7, step: 0.9 }, symptom: 'My wrist looks wrong. Look at the shape of it.', pain: 'My wrist.', score: 'Seven.', story: 'I fell and put my hand out.', saw: 'They slipped and came down on one hand.' }],
    d: ['A broken wrist, from landing on an outstretched hand.', 'fall', 'maybe', 'jewel splint sling csm coldPack'],
  },
  handBreak: {
    c: ['Broken hand', 'sport alley machine boards', [[1, 'A', 'sit floorSit stand']], { w: 1, age: [18, 66], injury: [LR('hand'), 'fracture'], site: 'knuckles', signs: BROKEN, symptom: 'My hand’s swelling up. I can’t make a fist.', pain: 'My hand, by the knuckles.', score: 'Six.', story: { alley: 'I punched a wall. Stupid.', machine: 'It got caught in the door.', '': 'It got stepped on.' }, saw: 'They’ve been holding that hand since it happened.' }],
    d: ['A broken bone in the hand.', 'sport', 'maybe', 'jewel splintHand csm coldPack', { local: true }], minor: true,
  },
  footBreak: {
    c: ['Broken foot', 'machine crush sport walk', [[1, 'A', 'floorHold sit floorSit']], { w: 1, hr: [82, 100], injury: [LR('foot'), 'fracture'], site: 'midfoot', signs: { sore: 1, swell: 0.8, step: 0.4 }, symptom: 'My foot. I can’t put any weight on it.', pain: 'The top of my foot.', score: 'Seven.', story: { machine: 'It dropped on my foot.', crush: 'It dropped on my foot.', '': 'I came down on it sideways.' }, saw: 'It landed right on their foot.' }],
    d: ['A broken foot, from a crush or an awkward landing. The swelling can squeeze off the blood supply to the toes.', 'sport', 'maybe', 'splint csm coldPack'],
  },
  toe: {
    c: ['Broken toe', 'home walk kitchen', [[1, 'A', 'sit floorSit']], { w: 1, injury: [LR('foot'), 'fracture'], site: 'toes', signs: SMALL, symptom: 'I think I broke my toe.', pain: 'My toe.', score: 'Five.', story: 'I kicked the door frame. Barefoot.', saw: 'They stubbed it hard. You could hear it.' }],
    d: ['A broken toe. It’s padded and strapped to the one beside it.', 'fall', false, 'splintToe coldPack csm', { local: true }], minor: true,
  },
  kneecap: {
    c: ['Broken kneecap', 'fall ice stairs skate', [[1, 'A', 'floorHold floorSit supine']], { w: 1, hr: [86, 104], injury: [LR('knee'), 'fracture'], site: 'kneecap', signs: { sore: 1, swell: 0.8, step: 0.8 }, symptom: 'My kneecap. I can’t straighten my leg.', pain: 'My kneecap.', score: 'Eight.', story: 'I came down right on my knee.', saw: 'They landed on one knee, on the hard ground.' }],
    d: ['A broken kneecap, splinted in the position it was found in.', 'fall', 'maybe', 'splint csm coldPack'],
  },
  /* joints out of place, sprains */
  dislocShoulder: {
    c: ['Dislocated shoulder', 'sport boards ice skate nature', [[1, 'A', 'floorHold sit']], { w: 2, age: [18, 50], hr: [92, 110], injury: [LR('shoulder'), 'dislocation'], signs: OUT, symptom: 'It’s out. My shoulder’s out!', pain: 'My shoulder.', score: 'Nine.', story: 'My arm got yanked back, and it popped out.', hx: 'It’s happened once before.', saw: 'Their arm got pulled back. The shoulder looks square.' }],
    d: ['A dislocated shoulder. It’s supported as found, never put back in by a first aider.', 'sport', 'maybe', 'sling csm coldPack'],
    see: (v, h) => { v.joints = ['shoulder' + side(h.injury.pt.rest[0])]; },
  },
  dislocElbow: {
    c: ['Dislocated elbow', 'sport fall skate ice', [[1, 'A', 'floorHold sit']], { w: 1, age: [18, 60], hr: [94, 112], injury: [LR('forearm'), 'dislocation'], site: 'elbow', signs: OUT, symptom: 'My elbow’s bent wrong. My fingers are tingling.', pain: 'My elbow.', score: 'Nine.', story: 'I fell back onto my hand, and it bent the wrong way.', saw: 'Their elbow went the wrong way.' }],
    d: ['A dislocated elbow, pressing on the nerves to the hand.', 'sport', true, 'splint csm coldPack'],
    see: (v, h) => { v.joints = ['elbow' + side(h.injury.pt.rest[0])]; v.limbs = { ...v.limbs, ['hand' + side(h.injury.pt.rest[0])]: { weak: 0.3, numb: 0.6 } }; },
  },
  dislocFinger: {
    c: ['Dislocated finger', 'sport boards', [[1, 'A', 'sit floorSit stand']], { w: 1, age: [18, 60], injury: [LR('hand'), 'dislocation'], site: 'fingertip', signs: OUT, symptom: 'My finger’s pointing the wrong way.', pain: 'My finger.', score: 'Six.', story: 'The ball hit the end of it.', saw: 'Their finger’s sticking out sideways.' }],
    d: ['A dislocated finger. Pulling it straight can trap a nerve or chip the bone.', 'sport', 'maybe', 'jewel splintHand csm', { local: true }], minor: true,
    see: (v, h) => { v.joints = ['finger' + side(h.injury.pt.rest[0])]; },
  },
  dislocKneecap: {
    c: ['Dislocated kneecap', 'sport skate crowd', [[1, 'A', 'floorHold floorSit']], { w: 1, age: [18, 40], hr: [92, 110], injury: [LR('knee'), 'dislocation'], site: 'kneecap', signs: OUT, symptom: 'My kneecap’s on the side of my leg!', pain: 'My knee.', score: 'Nine.', story: 'I twisted, and it slid right off to the side.', saw: 'They were turning, and their kneecap went sideways.' }],
    d: ['A dislocated kneecap, splinted bent, as it was found.', 'sport', 'maybe', 'splint csm coldPack'],
    see: (v, h) => { v.joints = ['kneecap' + side(h.injury.pt.rest[0])]; },
  },
  sprain: {
    c: ['Sprained wrist or knee', 'sport walk fall ice', [[1, 'A', 'floorSit sit floorHold']], { w: 2, age: [18, 66], injury: [LR('knee', 'hand'), 'sprain'], signs: SPRAIN, symptom: 'I think I’ve sprained it.', pain: '$part.', score: 'Four.', story: 'I twisted it. I didn’t really fall.', hit: 'No.', saw: 'They twisted it, but they didn’t go down hard.' }],
    d: ['A sprain. Without an X-ray it can’t be told from a small break, so it’s treated as one.', 'sport', false, 'coldPack splint csm', { local: true }], minor: true,
  },
  /* parts torn or cut off */
  limbLost: {
    c: ['Hand or lower leg cut off', 'machine road crush', [[3, 'A', 'supine floorHold'], [2, 'V', 'supine']], { w: 2, age: [18, 68], hr: [116, 134], rr: [22, 30], volume: [4000, 4500], look: { pale: 0.6, wet: 0.5 }, wound: [LR('forearm', 'shin'), 260, 340], woundSite: { forearm: 'wrist', shin: 'aboveAnkle' }, part: 'limb', symptom: 'It’s gone. It’s gone!', pain: '$part.', score: 'Ten.', story: { machine: 'It pulled me in. I couldn’t stop it.', road: 'I was under the wheel.', crush: 'It came down on me.' }, saw: 'It took it clean off. I wrapped it in that towel. I didn’t know what else to do.' }],
    d: ['A hand or foot cut off. The artery can empty someone in minutes, so stopping the blood comes before the missing part.', 'machine', true, 'bleed dressing warm part nilByMouth', { avoid: ['drink'] }], serious: true,
    plan: (r, h) => [h.ev('say', h.between(r, 40, 90), { say: ['I’m so cold. Am I going to die?'] }), ...h.maybe(r, 0.5, h.ev('worse', h.between(r, 240, 400)))],
    see: (v, h) => { const s = side(h.wound.pt.rest[0]); v.lost = [(h.wound.pt.rest[1] > 0.8 ? 'hand' : 'foot') + s]; },
  },
  limbPartly: {
    c: ['Partly severed hand or foot', 'machine crush', [[1, 'A', 'supine floorHold']], { w: 1, age: [18, 68], hr: [110, 128], rr: [20, 28], look: { pale: 0.5, wet: 0.4 }, wound: [LR('forearm', 'shin'), 190, 270], woundSite: { forearm: 'wrist', shin: 'aboveAnkle' }, symptom: 'It’s hanging off. I can’t feel it.', pain: '$part.', score: 'Ten.', story: 'It got caught, and it nearly came right off.', saw: 'It’s only just hanging on.' }],
    d: ['A hand or foot almost cut off. It stays attached: even a strip of skin can carry blood.', 'machine', true, 'bleed dressing warm nilByMouth', { avoid: ['drink'] }], serious: true,
    see: (v, h) => { const s = side(h.wound.pt.rest[0]), k = (h.wound.pt.rest[1] > 0.8 ? 'hand' : 'foot') + s; v.partly = [k]; v.limbs = { ...v.limbs, [k]: { weak: 1, numb: 0.9 } }; },
  },
  scalp: {
    c: ['Scalp torn loose', 'machine alley fall road boards', [[3, 'A', 'floorHold sit floorSit'], [1, 'V', 'curled supine']], { w: 2, hr: [94, 112], wound: [['head'], 105, 165], symptom: 'There’s blood in my eyes. I can’t see.', pain: 'The top of my head.', score: 'Seven.', story: { machine: 'My hair got caught in it.', '': 'My head scraped right along the edge.' }, hit: 'Yes. It caught my head.', saw: 'Their scalp’s hanging loose. There’s so much blood.' }],
    d: ['A flap of scalp torn loose. Scalps bleed a lot. A thick dressing is bandaged firmly over it, with no pushing or probing in case the skull is broken.', 'machine', true, 'cspine bleed dressing', { spine: true }],
    see: (v, h) => v.marks.unshift({ kind: 'flap', at: h.wound.pt.rest, r: h.size('flap'), k: 1 }),
  },
  skinFlap: {
    c: ['Skin torn back', 'machine home nature walk', [[1, 'A', 'sit floorSit floorHold']], { w: 1, age: [58, 88], hr: [78, 96], wound: [LR('forearm', 'shin'), 35, 65], symptom: 'My skin’s just… peeled back.', pain: '$part.', score: 'Five.', story: 'I only bumped it. My skin’s like paper these days.', meds: 'A blood thinner.', hx: 'An irregular heartbeat.', saw: 'They bumped it, and the skin folded right back.' }],
    d: ['A flap of skin torn back. It’s rinsed, laid back in place and covered. Older skin tears easily, and a blood thinner keeps it bleeding.', 'cut', 'maybe', 'bleed dressing csm', { local: true }],
    see: (v, h) => v.marks.unshift({ kind: 'flap', at: h.wound.pt.rest, r: h.size('flap'), k: 1 }),
  },
  splinter: {
    c: ['Splinter', 'nature boards home machine farm', [[1, 'A', 'sit floorSit stand']], { w: 1, skin: [LR('hand'), 'splinter'], symptom: 'There’s a sliver in my hand.', pain: 'My hand, right here.', score: 'Two.', story: 'I ran my hand along some rough wood.', saw: 'They got a sliver off that board.' }],
    d: ['A splinter. It’s cleaned and covered, and taken out only if it’s small, near the surface and easy to grip.', 'cut', false, 'cleanDress', { local: true }], minor: true,
  },
  fishHook: {
    c: ['Fish hook in the hand', 'water nature', [[1, 'A', 'sit floorSit stand']], { w: 2, wound: [['handL'], 4, 8], object: { '': 'hook' }, symptom: 'It’s in past the barb. Can you just pull it out?', pain: 'My left hand.', score: 'Four.', story: 'I was casting, and the line whipped back.', saw: 'They hooked themselves. They wanted to yank it out.' }],
    d: ['A fish hook in past the barb. Pulling it back tears the flesh, so it’s padded and left for a doctor.', 'cut', 'maybe', 'leaveIn around advise', { avoid: ['pulled'], local: true }], minor: true,
    see: (v, h) => { v.stuck = [{ kind: 'hook', at: h.wound.pt.rest }]; },
  },
  nailPinch: {
    c: ['Pinched fingernail', 'home kitchen machine', [[1, 'A', 'sit floorSit stand']], { w: 1, injury: [LR('hand'), 'bruise'], site: 'nail', signs: SMALL, symptom: 'It’s throbbing like mad. The nail’s gone black.', pain: 'The end of my finger.', score: 'Six.', story: 'I shut it in the door.', saw: 'The door closed on their finger.' }],
    d: ['A crushed fingertip with blood trapped under the nail.', 'machine', false, 'jewel coldPack splintHand', { local: true }], minor: true,
    see: (v, h) => v.marks.unshift({ kind: 'nail', at: h.injury.pt.rest, r: h.size('nail'), k: 1 }),
  },
  /* helmets */
  helmetCrack: {
    c: ['Head injury with a cracked helmet', 'ice boards skate road sport', [[3, 'A', 'supine floorSit'], [2, 'V', 'supine curled']], { w: 4, age: [18, 64], hr: [72, 94], helmet: { road: 'fullFaceCracked', ice: 'hockeyCracked', boards: 'hockeyCracked', skate: 'hockeyCracked', '': 'bikeCracked' }, injury: [['neck'], 'bruise'], signs: { sore: 1, swell: 0.3 }, symptom: 'My head’s ringing, and my neck’s sore.', pain: 'My neck, and my head.', score: 'Five.', story: { road: 'I came off my motorcycle.', ice: 'I went head first into the boards.', boards: 'I went head first into the boards.', '': 'I flipped over and landed on my head.' }, hit: 'Yes. Right on the helmet.', out: 'I’m not sure.', saw: 'They landed on their head. You could hear the helmet crack.' }],
    d: ['A blow hard enough to crack the helmet, so the head and neck are treated as injured. They could breathe, so the helmet stayed on.', 'sport', true, 'cspine visor headQ csm', { spine: true, avoid: ['helmetGone'] }], serious: true,
    plan: (r, h) => h.headInjury(r, 0.8),
  },
  helmetAirway: {
    c: ['Motorcycle crash with a blocked airway', 'road', [[1, 'P', 'supine'], [1, 'U', 'supine']], { w: 6, mfr: true, age: [19, 62], hr: [104, 124], rr: [9, 12], o2: [78, 86], look: { pale: 0.3, cyan: 0.4 }, helmet: { '': 'fullFace' }, injury: [['neck'], 'bruise'], signs: { sore: 1 }, saw: 'They came off the motorcycle. They’re making an awful snoring noise in there.' }],
    d: ['A blocked airway inside a full-face helmet. The chin bar kept everything out, so this was the one time to take a helmet off, with someone else holding the head.', 'vehicle', true, 'cspine visor helmetOff openAir', { spine: true }], serious: true,
    plan: (r, h) => [h.drift('o2', -h.between(r, 1.5, 3), 55, 'airway', 20), h.drift('rr', -0.6, 5, 'airway', 60)],
  },
};
