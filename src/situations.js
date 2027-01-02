// Situations: what is wrong, where it happens, and how the patient is found. No graphics, so it can be tested on its own.
// Claude can write one (askPrompt/readAnswer); roll() makes one without Claude. Both choose from the same lists, and the clinical limits always come from here.

/* ---------- places ----------
   spot: d = how Claude sees it, tags = what can happen there, seat = something to sit on, do = what a person was doing there. */
import { pickKind } from './birth.js';
import { calmPlace, mindSays } from './mind.js';
import { safety, aspirinOut } from './rights.js';
import { painStory } from './pain.js';
import { plan } from './course.js';
import { refusal } from './refuse.js';
import { trapFor, carFor } from './extricate.js';
import { leakFor } from './heavy.js';
import { evacFor } from './evac.js';
import { MORE, pointAt } from './more/index.js';
import { plan as trouble } from './trouble.js';
import { chestFor } from './chest.js';
import { KID, suits, asChild } from './kids.js';
import * as SKILLS from './skills.js';
import { moreInjuries, pace, weightAt, levelOf } from './hard.js';
import { belongings } from './treat.js';
import { TORONTO } from './toronto/data.js';
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const PLACES = {
  // cold: people dress for winter. helpers: how many bystanders there's room for. lanes: which danger moves there, and at which spots.
  street: { name: 'East end main street', lanes: { hazard: 'traffic', spots: ['road'] }, event: ['a charity road race'], daily: ['an ordinary day in the east end'], where: 'on the main street in the east end, outside the bakery', aed: 'there is one in the pharmacy across the street', aedSay: 'The pharmacy has one. I’ll run.', times: ['morning', 'day', 'evening'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['traffic'], spots: {
    road: s('lying or sitting on the road in the near lane, behind a stopped car', 'road', 'I was crossing the street.'),
    sidewalk: s('on the sidewalk by the shops', 'walk fall food dog', 'I was walking past the shops.'),
    shelter: s('on the bench in the bus shelter', 'quiet walk', 'I was waiting for the bus.', 'bench'),
    alley: s('in an alley beside bins and broken glass', 'alley glass', 'I was cutting through the alley.'),
    ladder: s('on the sidewalk at the foot of a ladder leaning on a shop sign', 'height', 'I was up the ladder fixing the sign.'),
    curb: s('sitting on the curb', 'walk sport heat fall', 'I was heading home.') } },
  waterfront: { name: 'East end beach', event: ['a dragon boat festival', 'a fishing derby'], daily: ['a public beach'], where: 'at the beach in the east end, near the dock', aed: 'there is one at the canteen', aedSay: 'The canteen has one. Back in a minute.', times: ['morning', 'day', 'evening'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['water'], spots: {
    sand: s('on the sand', 'water heat sting sport', 'I was swimming.'),
    edge: s('on wet sand at the edge of the water, pulled out by others', 'drown dive water cold', 'I was in the water.'),
    dock: s('on the wooden dock', 'drown dive water fall sport', 'I was getting out of a boat.'),
    canteen: s('at a picnic table by the canteen', 'food quiet heat sting', 'I was having lunch.', 'bench'),
    grass: s('on the grass behind the beach', 'heat sting sport walk dog', 'I was watching the boats.') } },
  fair: { name: 'Fall fair, north of the city', event: ['a fall fair', 'a tractor pull', 'a car show'], daily: null, where: 'at the fairgrounds, by the main barn', aed: 'there is one in the fair office', aedSay: 'The fair office has one. I’ll get it.', times: ['morning', 'day', 'evening'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['machine', 'electric'], spots: {
    midway: s('on the gravel between the stalls', 'walk crowd heat fall sting', 'I was looking around the stalls.'),
    food: s('at a picnic table by the food trucks', 'food quiet heat sting', 'I was eating.', 'bench'),
    tractor: s('on the ground beside a running tractor', 'machine crush glass farm', 'I was hooking up the machine.'),
    generator: s('beside a generator and its cables', 'electric', 'I was plugging in a cable.'),
    stands: s('on the ground at the foot of the grandstand', 'height fall crowd', 'I was up in the stands.'),
    cars: s('on the ground beside a display car with its hood up', 'machine glass walk fumes', 'I was working on the car.') } },
  concert: { name: 'Island park concert', event: ['a night concert on the island'], daily: null, where: 'at the concert field on the island, left of the stage', aed: 'there is one in the first aid tent', aedSay: 'The first aid tent has one. I’ll go.', times: ['night', 'evening'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['electric'], spots: {
    barrier: s('on the grass just behind the front barrier, in the crowd', 'crowd heat drugs crush sport', 'I was up near the front.'),
    field: s('on the grass at the back of the crowd', 'drugs heat walk crowd fall', 'I was dancing.'),
    toilets: s('beside the portable toilets', 'drugs alley quiet glass', 'I was in line for the toilet.'),
    stage: s('on the ground below the side of the stage', 'height electric', 'I was working up on the stage.'),
    bench: s('at a picnic table near the food stalls', 'food quiet drugs heat', 'I was taking a break.', 'bench') } },
  arena: { name: 'Neighbourhood arena', event: ['a hockey tournament', 'a figure skating competition'], daily: ['a public skate'], where: 'at the neighbourhood arena, by the players’ benches', aed: 'there is one on the wall in the lobby', aedSay: 'There’s one in the lobby. I’ll grab it.', times: ['indoor'], weathers: ['indoor'], hazards: ['fumes'], spots: {
    ice: s('on the ice, near the blue line', 'ice sport fall skate', 'I was skating.'),
    boards: s('on the ice against the boards', 'ice sport skate boards', 'I was going for the puck.'),
    bench: s('on the players’ bench', 'quiet sport skate fumes', 'I’d just come off the ice.', 'bench'),
    stairs: s('at the foot of the stairs of the stands', 'stairs fall crowd height', 'I was coming down the stairs.'),
    lobby: s('on the lobby floor by the snack counter', 'food walk fumes', 'I was getting a coffee.') } },
  winter: { name: 'Toboggan hill', cold: true, lanes: { hazard: 'sleds', spots: ['hill'] }, event: ['a winter festival'], daily: ['a snowy day at the toboggan hill'], where: 'at the toboggan hill in the park', aed: 'there is one in the warming tent', aedSay: 'The warming tent has one. I’ll go.', times: ['morning', 'day', 'evening'], weathers: ['cloudy', 'snow', 'clear'], hazards: ['sleds', 'fire'], spots: {
    hill: s('in the snow at the bottom of the toboggan hill, beside a sled', 'sled fall cold sport snow', 'I was going down the hill.'),
    rink: s('on the outdoor rink', 'ice skate fall cold snow', 'I was skating.'),
    firepit: s('on a bench by the fire pit', 'fire quiet cold food snow', 'I was warming up.', 'bench'),
    path: s('on the icy path', 'fall walk cold snow', 'I was walking to the car.'),
    stalls: s('in the snow by the hot chocolate stall', 'food crowd cold snow', 'I was in line for a hot chocolate.') } },
  park: { name: 'Park', event: ['a Canada Day festival', 'a charity walk'], daily: ['a quiet afternoon in the park'], where: 'in the park, by the community hall', aed: 'there is one on the wall of the community hall', aedSay: 'There’s one at the hall. I’ll run.', times: ['day'], weathers: ['clear'], hazards: [], spots: {
    plaza: s('on the paving in the middle of the plaza', 'walk crowd heat fall', 'I was walking through the park.'),
    bench: s('on a park bench', 'quiet heat food sting', 'I was resting on the bench.', 'bench'),
    path: s('on the path to the community hall', 'walk heat sport fall dog', 'I was out for a walk.'),
    grass: s('on the grass under a tree', 'heat sting quiet height dog', 'I was sitting in the shade.') } },
  hall: { name: 'Community centre hall', event: ['a wedding reception', 'a cultural festival dinner', 'a bingo night'], daily: ['a family party'], where: 'in the main room of the community centre', aed: 'there is one in the entrance', aedSay: 'I saw one by the entrance. I’ll get it.', times: ['indoor'], weathers: ['indoor'], hazards: ['stove'], spots: {
    table: s('at a dinner table', 'food quiet', 'I was eating dinner.', 'chair'),
    dance: s('on the dance floor', 'crowd sport heat fall', 'I was dancing.'),
    stairs: s('at the foot of the stage steps', 'stairs fall', 'I was coming down the steps.'),
    kitchen: s('on the kitchen floor', 'kitchen glass fire fall', 'I was helping in the kitchen.') } },
  pool: { name: 'Community centre pool', event: ['a swim meet'], daily: ['a public swim'], where: 'at the community pool, on the deck', aed: 'there is one on the wall by the lifeguard office', aedSay: 'The guards have one. I’ll get it.', times: ['indoor'], weathers: ['indoor'], hazards: ['chlorine', 'water'], spots: {
    deck: s('on the wet deck beside the pool, lifted out by the lifeguards', 'drown dive water fall', 'I was swimming lengths.'),
    board: s('on the deck by the starting blocks', 'dive sport drown fall', 'I was warming up for my race.'),
    bench: s('on a bench at the side', 'quiet heat crowd water', 'I was watching the swimmers.', 'bench'),
    pump: s('on the floor outside the pump room', 'chemical walk', 'I was moving some pool chemicals.') } },
  home: { name: 'Apartment, high-rise', helpers: 1, event: null, daily: ['a visit to a neighbour’s apartment'], where: 'at 40 King Street, apartment 302, third floor', aed: 'there is one in the building lobby', aedSay: 'There’s one down in the lobby. I’ll be quick.', times: ['indoor'], weathers: ['indoor'], hazards: ['stove', 'fumes'], spots: {
    living: s('on the living room floor', 'home quiet fall drugs fumes', 'I was watching TV.'),
    sofa: s('on the sofa', 'home quiet drugs fumes', 'I was watching TV.', 'sofa'),
    kitchen: s('on the kitchen floor', 'kitchen home food glass fire', 'I was making something to eat.'),
    bathroom: s('on the bathroom floor beside a full bathtub', 'drown home quiet fall', 'I was having a bath.'),
    stairs: s('at the foot of the stairwell outside the apartment', 'stairs fall', 'I was coming down the stairs.') } },
  trail: { name: 'Don Valley ravine', event: ['a charity trail run'], daily: ['a weekend hike'], where: 'on the ravine trail in the Don Valley, by marker 7', aed: 'there is one at the trailhead kiosk, about ten minutes away', aedSay: 'There’s one back at the trailhead. It’ll take me a while.', far: true, times: ['morning', 'day', 'evening'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['slope'], spots: {
    cliff: s('at the bottom of a steep rocky drop', 'height nature', 'I was near the edge at the top.'),
    path: s('on the trail', 'nature walk sport fall sting heat dog', 'I was hiking.'),
    creek: s('on stones beside the creek', 'nature water fall cold', 'I was crossing the creek.'),
    log: s('on a log bench beside the trail', 'nature quiet sport sting', 'I’d stopped for a rest.', 'bench') } },
  ...Object.fromEntries(Object.entries(TORONTO).map(([id, p]) => [id, { ...p, group: 'Toronto' }])),
};

/* ---------- how a patient can be found ---------- */
export const POSE = {
  supine: 'on their back', prone: 'face down', curled: 'on their side', crumpled: 'on their back with a leg folded under, as they landed',
  sit: 'sitting upright on the seat', sitLean: 'sitting, leaning forward with a fist to the chest', tripod: 'sitting forward with hands on the knees, working to breathe', slump: 'slumped on the seat with the head hanging',
  floorSit: 'sitting on the ground, propped on their hands', floorHold: 'sitting on the ground, hunched over and holding the injured part', stand: 'standing', choke: 'standing with both hands at the throat',
};
export const SEATED = ['sit', 'sitLean', 'tripod', 'slump'], UP = ['stand', 'choke'], LYING = ['supine', 'prone', 'curled', 'crumpled'];
const FLOOR = { sit: 'floorSit', sitLean: 'floorHold', tripod: 'floorSit', slump: 'curled' }, RAISE = { floorSit: 'sit', floorHold: 'sit' };

/* ---------- conditions ----------
   at: spot tags where it makes sense. st: states as [weight, response, poses, changes]. Ranges are [low, high]. */
const LEGS = ['thigh', 'shin'], both = (k) => [k + 'L', k + 'R'];
const C = (name, at, st, o = {}) => ({ name, at: at.split(' '), st, w: 3, age: [18, 84], hr: [76, 98], rr: [14, 19], bp: [112, 138], temp: [36.4, 37.2], ...o });
export const CONDITIONS = {
  mi: C('Heart attack', 'quiet walk food crowd cold stairs home', [[8, 'A', 'sitLean floorHold'], [2, 'V', 'slump supine']], { bp: [104, 156], w: 5, age: [45, 84], hr: [92, 118], rr: [20, 26], o2: [93, 96], look: { pale: 0.7, wet: 0.8 }, symptom: 'There’s a heavy weight on my chest. I feel sick.', pain: 'The middle of my chest, and down my left arm.', score: 'Eight.', story: 'It just came on. This awful pressure.', chest: 'Yes, like something’s squeezing it.', breath: 'A little, yes.', meds: 'A blood pressure pill, and a cholesterol one.', hx: 'High blood pressure.', saw: 'They went grey, grabbed their chest and sat down.' }),
  angina: C('Angina', 'quiet walk cold sport stairs', [[1, 'A', 'sitLean floorSit']], { age: [50, 84], hr: [84, 104], rr: [16, 22], look: { pale: 0.3, wet: 0.2 }, symptom: 'My chest feels tight. I get this sometimes.', pain: 'Across my chest.', score: 'Five.', story: 'I was hurrying, and my chest went tight.', chest: 'Yes, tight.', breath: 'A bit.', meds: 'Nitroglycerin spray. It’s in my bag.', hx: 'Angina, for about four years.', saw: 'They slowed down and said their chest hurt.' }),
  arrest: C('Cardiac arrest', 'crowd sport walk food home electric quiet ice', [[1, 'U', 'supine prone slump curled', { arrest: true }]], { w: 4, age: [35, 84], look: { pale: 0.6 }, saw: 'They just dropped. No warning at all.' }),
  electric: C('Electrical injury with cardiac arrest', 'electric', [[1, 'U', 'supine prone', { arrest: true }]], { w: 5, age: [20, 65], saw: 'There was a bang by the cables and they went down.' }),
  stroke: C('Stroke', 'quiet food walk home crowd', [[5, 'A', 'sit floorSit slump'], [3, 'V', 'slump curled']], { bp: [166, 204], w: 4, age: [55, 88], hr: [78, 100], symptom: 'My arm feels… wrong. Heavy.', pain: 'It doesn’t hurt.', score: 'Zero.', story: 'I couldn’t… hold my cup.', meds: 'Something for my… heart.', hx: 'An irregular heartbeat.', fast: ['Like… this?', 'This one… won’t stay up.', 'The shky ish… blue in Ottawa.'], saw: 'They dropped what they were holding and started slurring their words.' }),
  asthma: C('Asthma attack', 'sport cold crowd nature water fumes fire', [[7, 'A', 'tripod floorSit'], [2, 'V', 'slump floorSit', { rr: [30, 36], o2: [84, 88] }]], { w: 4, age: [18, 60], hr: [104, 128], rr: [26, 34], o2: [88, 92], look: { wet: 0.3 }, symptom: 'Can’t… catch… my breath.', pain: 'Just… tight.', score: 'Four.', story: 'Started… wheezing.', chest: 'It’s… tight.', breath: 'Yes… really hard.', meds: 'A blue puffer… in my bag.', hx: 'Asthma.', saw: 'They were coughing, then they couldn’t catch their breath.' }),
  copd: C('Flare-up of lung disease', 'quiet walk home stairs', [[1, 'A', 'tripod']], { bp: [128, 156], age: [60, 88], hr: [92, 112], rr: [24, 30], o2: [84, 88], look: { cyan: 0.2 }, symptom: 'I’m so short of breath.', pain: 'Nothing hurts.', score: 'Zero.', story: 'I walked too far, and now I can’t get my breath back.', breath: 'Yes. Worse than usual.', meds: 'Two puffers, and oxygen at home.', hx: 'COPD.', saw: 'They were breathing hard and had to stop.' }),
  anaphylaxis: C('Anaphylaxis', 'food sting', [[7, 'A', 'tripod floorSit sit'], [2, 'V', 'curled slump']], { bp: [82, 98], w: 6, age: [18, 70], hr: [112, 136], rr: [24, 32], o2: [89, 93], look: { flush: 0.7, wet: 0.4 }, symptom: 'My throat’s closing up. I’m itchy everywhere.', pain: 'My stomach’s cramping.', score: 'Four.', story: { food: 'I took a few bites and my mouth started tingling.', sting: 'Something stung me, and then my throat went tight.' }, breath: 'Yes, it’s getting harder.', allergy: { food: 'Peanuts. It must have been in the food.', sting: 'Wasps.' }, meds: 'An EpiPen. It’s in my bag.', hx: 'Just the allergy.', saw: 'Their face went red and blotchy, and they started scratching.' }),
  allergy: C('Mild allergic reaction', 'food sting', [[1, 'A', 'sit floorSit stand']], { w: 2, look: { flush: 0.4 }, symptom: 'My arms are really itchy.', pain: 'It just stings a bit.', score: 'Two.', story: { food: 'I ate something and came out in a rash.', sting: 'I got stung on the arm.' }, allergy: 'I’m not sure. Maybe this.', saw: 'They were scratching their arms.' }),
  sugar: C('Low blood sugar', 'walk sport quiet food home crowd nature', [[4, 'A', 'sit floorSit stand'], [4, 'V', 'slump curled floorSit']], { bp: [116, 142], w: 4, age: [18, 80], hr: [98, 118], look: { pale: 0.5, wet: 0.8 }, symptom: 'Shaky. I can’t think straight.', pain: 'My head, a bit.', score: 'Two.', story: 'I don’t know. I feel all wobbly.', meds: 'Insulin.', hx: 'Diabetes.', meal: 'I skipped lunch. I took my insulin, though.', saw: 'They were acting oddly, almost like they were drunk.' }),
  seizure: C('After a seizure', 'crowd drugs quiet walk water home sport', [[5, 'V', 'curled supine'], [3, 'P', 'supine curled']], { w: 4, age: [18, 65], hr: [96, 118], rr: [16, 24], look: { wet: 0.3 }, story: 'What happened?', hx: 'Epilepsy.', saw: 'They went stiff, fell and shook all over for about two minutes.' }),
  opioid: C('Opioid emergency', 'drugs alley', [[4, 'P', 'slump curled supine', { bp: [92, 108], rr: [6, 8] }], [5, 'U', 'supine curled slump', { rr: [3, 6] }]], { w: 6, age: [18, 60], hr: [52, 68], rr: [4, 7], o2: [74, 84], look: { cyan: 0.5, pale: 0.4 }, pin: true, saw: 'I thought they were asleep. I can’t wake them up.' }),
  drunk: C('Intoxication', 'drugs crowd alley', [[3, 'V', 'curled slump floorSit'], [2, 'A', 'floorSit sit']], { w: 2, age: [19, 60], hr: [88, 106], look: { flush: 0.3 }, symptom: 'I’m fine. The ground’s moving.', pain: 'Nowhere.', score: 'Zero.', story: 'Had a few drinks, that’s all.', meal: 'Beer. A few of them.', saw: 'They’ve been drinking all evening.' }),
  exhaustion: C('Heat exhaustion', 'heat', [[1, 'A', 'floorSit sit supine']], { bp: [98, 112], temp: [37.6, 38.6], w: 5, hr: [104, 124], rr: [20, 26], look: { pale: 0.4, wet: 1 }, symptom: 'Dizzy, and I feel sick.', pain: 'My head, and my legs are cramping.', score: 'Four.', story: 'I’ve been out here for hours and came over all weak.', meal: 'A coffee this morning. Not much water.', saw: 'They were sweating a lot, then went wobbly.' }),
  heatstroke: C('Heat stroke', 'heat', [[5, 'V', 'supine curled'], [2, 'U', 'supine curled']], { bp: [90, 106], temp: [40.6, 41.6], w: 4, hr: [128, 150], rr: [26, 34], look: { flush: 1, hot: true }, saw: 'They were talking nonsense, then they collapsed.' }),
  hypothermia: C('Hypothermia', 'cold', [[4, 'V', 'curled supine'], [3, 'A', 'floorHold sit']], { bp: [94, 108], temp: [31.5, 34.2], w: 5, hr: [54, 70], rr: [9, 13], look: { pale: 0.8, cool: true, cyan: 0.15 }, symptom: 'So c-cold. Can’t feel my hands.', pain: 'My hands.', score: 'Three.', story: 'I got soaked, and I couldn’t warm up.', saw: 'They were shivering hard, and now they’ve stopped.' }),
  faint: C('Fainting', 'heat crowd quiet food walk home', [[1, 'A', 'supine floorSit slump']], { bp: [92, 106], w: 3, hr: [58, 76], look: { pale: 0.5, wet: 0.4 }, symptom: 'A bit light-headed, but better already.', pain: 'Nowhere, really.', score: 'One.', story: 'Everything went dark, and then I was down here.', out: 'I think so, for a few seconds.', meal: 'I haven’t eaten today.', saw: 'They went pale and folded up. They came round pretty fast.' }),
  panic: C('Panic attack', 'crowd walk quiet home sport', [[1, 'A', 'floorHold sit stand']], { bp: [136, 156], w: 3, age: [18, 60], hr: [106, 128], rr: [28, 38], look: { wet: 0.3 }, symptom: 'I can’t breathe. My fingers are tingling. I think I’m dying.', pain: 'My chest feels tight.', score: 'Five.', story: 'It got loud, and I just… I had to get out.', chest: 'It’s tight, yes.', breath: 'I can’t get enough air.', hx: 'Anxiety.', saw: 'They started breathing really fast and crying.' }),
  choking: C('Choking', 'food', [[3, 'A', 'choke', { mute: true, mild: true, rr: [18, 24], o2: [93, 96], look: { flush: 0.5 } }], [4, 'A', 'choke', { mute: true, rr: [4, 8], o2: [84, 90] }], [3, 'U', 'supine curled', { rr: [0, 0], o2: [68, 76] }]], { w: 5, blocked: true, hr: [112, 130], look: { cyan: 0.4 }, saw: 'They were eating, and then they couldn’t talk.', story: 'It went down the wrong way.', symptom: 'My throat’s sore. I’m okay, I think.', pain: 'My throat.', score: 'Two.' }),
  drowning: C('Drowning', 'drown', [[5, 'U', 'supine', { bp: [92, 112], temp: [33.8, 35.4], rr: [0, 0], o2: [58, 68] }], [4, 'U', 'supine', { arrest: true }], [3, 'V', 'curled', { rr: [24, 32], o2: [84, 90] }]], { w: 12, hr: [58, 80], look: { cyan: 0.6, pale: 0.5, cool: true, soaked: true }, saw: 'They were under the water. We pulled them out just now.' }),
  dive: C('Diving injury', 'dive', [[5, 'A', 'supine'], [2, 'V', 'supine']], { bp: [88, 104], temp: [35.2, 36.2], w: 6, age: [18, 45], hr: [58, 72], look: { soaked: true }, injury: ['neck', 'bruise'], symptom: 'My neck. And my legs feel numb.', pain: 'The back of my neck.', score: 'Seven.', story: 'I dove in and hit the bottom.', hit: 'Yes. The top of my head.', saw: 'They dove in where it’s shallow. We floated them out.' }),
  height: C('Fall from a height', 'height', [[4, 'U', 'supine crumpled prone', { rr: [9, 13] }], [3, 'V', 'crumpled curled prone'], [3, 'A', 'supine crumpled']], { w: 9, hr: [98, 124], rr: [18, 26], look: { pale: 0.3 }, wound: [['head'], 60, 130], injury: [['thighL', 'thighR', 'shinL', 'shinR', 'pelvis', 'chest'], 'fracture'], symptom: 'Everything hurts. I can’t move my leg.', pain: '$part, and my head.', score: 'Nine.', story: 'I lost my footing and fell. All the way down.', hit: 'I think so, yes.', out: 'I don’t know.', saw: 'They fell from up there. I heard them land.' }),
  stairs: C('Fall down stairs', 'stairs', [[5, 'A', 'crumpled floorHold curled'], [2, 'V', 'curled crumpled']], { w: 7, hr: [88, 108], injury: [['forearmL', 'forearmR', 'shinL', 'shinR', 'upperArmL', 'upperArmR', 'pelvis'], 'fracture'], symptom: '$Part really hurts.', pain: '$part.', score: 'Seven.', story: 'I missed a step and went down.', hit: 'I might have. I’m not sure.', saw: 'They tumbled down the last few steps.' }),
  struck: C('Struck by a vehicle', 'road', [[4, 'A', 'crumpled supine'], [3, 'V', 'curled crumpled'], [2, 'U', 'prone supine']], { w: 14, hr: [102, 126], rr: [20, 28], look: { pale: 0.4 }, wound: [['head', 'thighL', 'thighR', 'forearmL', 'forearmR'], 90, 210], injury: [['thighL', 'thighR', 'shinL', 'shinR', 'pelvis', 'chest'], 'fracture'], symptom: 'My leg. I can’t feel… it hurts so much.', pain: '$part.', score: 'Nine.', story: 'The car came out of nowhere.', hit: 'I don’t know. I think I hit the hood.', saw: 'The car hit them and they went over the hood.' }),
  crash: C('Car crash, still in the car', 'wheel', [[5, 'A', 'sit'], [3, 'V', 'slump'], [2, 'U', 'slump', { arrest: true }]], { w: 9, age: [19, 80], hr: [96, 122], rr: [18, 26], look: { pale: 0.3 }, wound: [['head', 'forearmL'], 30, 80], injury: [['chest', 'shoulderL', 'forearmR', 'forearmL'], 'fracture'], symptom: 'My neck hurts, and my chest, where the belt was.', pain: '$part, and my neck.', score: 'Seven.', story: 'I didn’t see the other car until it was too late.', hit: 'I don’t think so. It all happened so fast.', out: 'No. I remember all of it.', saw: 'It hit the other car head on. Nobody’s got out of this one.' }),
  sled: C('Sledding crash', 'sled', [[5, 'A', 'crumpled floorHold supine'], [3, 'V', 'curled']], { w: 9, age: [18, 60], hr: [92, 114], injury: [['shinL', 'shinR', 'thighL', 'thighR', 'chest', 'abdomen', 'forearmL', 'forearmR'], 'fracture'], symptom: '$Part. I heard it crack.', pain: '$part.', score: 'Eight.', story: 'The sled hit a post and I flew off.', hit: 'I don’t think so.', saw: 'They hit the post at full speed.' }),
  wrist: C('Broken forearm', 'fall ice sport', [[1, 'A', 'floorHold']], { w: 4, injury: [['forearmL', 'forearmR'], 'fracture'], symptom: 'My arm. I think it’s broken.', pain: '$part.', score: 'Seven, if I move it.', story: 'I slipped and put my hand out.', saw: 'They slipped and landed on their arm.' }),
  ankle: C('Ankle injury', 'walk sport fall nature', [[1, 'A', 'floorHold floorSit']], { w: 4, injury: [['footL', 'footR'], 'bruise'], symptom: 'My ankle’s throbbing.', pain: '$part.', score: 'Six.', story: 'I rolled it. I heard a pop.', saw: 'They stepped badly and went down.' }),
  leg: C('Broken lower leg', 'sport nature ice machine fall', [[1, 'A', 'floorHold supine crumpled']], { w: 3, hr: [88, 108], injury: [['shinL', 'shinR'], 'fracture'], symptom: 'My leg’s broken. I know it is.', pain: '$part.', score: 'Nine.', story: 'My foot got caught and the rest of me kept going.', saw: 'Their leg bent the wrong way.' }),
  shoulder: C('Shoulder or collarbone injury', 'sport ice fall boards', [[1, 'A', 'floorHold sit']], { w: 3, age: [18, 65], injury: [['shoulderL', 'shoulderR'], 'fracture'], symptom: 'My shoulder. I can’t lift my arm.', pain: '$part.', score: 'Seven.', story: 'I landed right on my shoulder.', saw: 'They went down hard on one side.' }),
  hip: C('Broken hip', 'fall home stairs', [[1, 'A', 'supine']], { w: 2, age: [68, 88], hr: [84, 104], injury: [['pelvis'], 'fracture'], symptom: 'My hip. I can’t get up.', pain: 'My hip, right here.', score: 'Eight.', story: 'My foot caught and down I went.', meds: 'A blood thinner, and something for my bones.', hx: 'Osteoporosis.', saw: 'They just toppled over sideways.' }),
  concussion: C('Head injury', 'fall sport ice boards alley kitchen', [[5, 'A', 'floorSit sit supine'], [4, 'V', 'curled supine']], { bp: [122, 150], w: 5, hr: [68, 88], wound: [['head'], 30, 80], symptom: 'My head’s pounding. The light hurts.', pain: 'My head.', score: 'Six.', story: 'I hit my head. I think.', hit: 'Yes, on the way down.', out: 'Maybe. I don’t remember falling.', saw: 'Their head hit the ground. They were out for a few seconds.' }),
  spine: C('Possible spine injury', 'boards height sled dive', [[1, 'A', 'supine prone']], { bp: [96, 118], w: 3, hr: [66, 88], injury: [['neck', 'back'], 'bruise'], symptom: 'My neck hurts, and my hands are tingling.', pain: 'My neck.', score: 'Six.', story: 'I went in head first.', hit: 'Yes, pretty hard.', saw: 'They went head first and didn’t get up.' }),
  bleed: C('Severe bleeding', 'glass machine skate kitchen road nature', [[7, 'A', 'floorHold supine sit'], [2, 'V', 'supine curled', { volume: [3700, 4100] }]], { w: 7, hr: [90, 110], wound: [['forearmL', 'forearmR', 'thighL', 'thighR', 'shinL', 'shinR'], 170, 290], symptom: 'There’s so much blood. I feel dizzy.', pain: '$part.', score: 'Six.', story: { skate: 'Someone’s skate caught me.', machine: 'It caught me before I could pull away.', kitchen: 'The knife slipped.', '': 'I fell on broken glass.' }, saw: 'There was blood everywhere, all of a sudden.' }),
  cut: C('Minor cut', 'glass kitchen skate nature machine', [[1, 'A', 'sit floorSit stand']], { w: 2, wound: [['handL', 'handR', 'forearmL', 'shinR'], 12, 30], symptom: 'It’s just a cut. Stings, though.', pain: '$part.', score: 'Two.', story: 'I caught it on something sharp.', saw: 'They cut themselves. It didn’t look too bad.' }),
  assault: C('Assault', 'alley drugs', [[4, 'A', 'floorHold floorSit'], [3, 'V', 'curled']], { w: 3, age: [18, 50], hr: [96, 116], wound: [['head'], 40, 100], injury: [['chest', 'abdomen'], 'bruise'], symptom: 'My head, and it hurts to breathe in.', pain: 'My ribs and my head.', score: 'Seven.', story: 'Some guy jumped me. He ran off.', hit: 'He hit me in the head.', breath: 'It hurts when I breathe in.', saw: 'There was a fight. The other one ran off that way.' }),
  crush: C('Crush injury', 'machine crush', [[4, 'A', 'supine crumpled'], [1, 'V', 'supine']], { w: 6, age: [18, 70], hr: [100, 122], rr: [20, 26], look: { pale: 0.4 }, injury: [['shinL', 'shinR', 'thighL', 'thighR', 'forearmL', 'forearmR'], 'fracture'], symptom: 'It’s crushed. I can’t feel it properly.', pain: '$part.', score: 'Nine.', story: 'It rolled onto me before anyone could stop it.', saw: 'It rolled right onto them. We got it off.' }),
  ribs: C('Broken ribs', 'machine crush ice height boards', [[1, 'A', 'floorHold floorSit']], { w: 3, hr: [94, 112], rr: [24, 30], o2: [92, 95], injury: [['chest'], 'fracture'], symptom: 'It’s like a knife when I breathe.', pain: 'My ribs, on this side.', score: 'Eight.', story: 'I got slammed into it, right in the ribs.', chest: 'My ribs do, yes.', breath: 'It hurts too much to breathe in.', saw: 'They took it right in the chest.' }),
  belly: C('Abdominal pain with internal bleeding', 'sled machine quiet home', [[4, 'A', 'curled floorHold sitLean'], [2, 'V', 'curled slump']], { w: 3, hr: [104, 124], rr: [20, 26], volume: [3700, 4200], look: { pale: 0.5 }, injury: [['abdomen'], 'bruise'], symptom: 'My stomach. I feel faint.', pain: 'My belly, on the left.', score: 'Seven.', story: 'I took a knock there earlier. It’s been getting worse.', saw: 'They’ve been holding their stomach and getting paler.' }),
  fumes: C('Carbon monoxide', 'fumes', [[4, 'A', 'sit floorSit slump'], [4, 'V', 'slump curled']], { w: 8, hr: [98, 118], rr: [18, 24], look: { flush: 0.2 }, others: true, symptom: 'A splitting headache, and I feel sick.', pain: 'My whole head.', score: 'Six.', story: 'I just got a headache and felt weak.', saw: 'I’ve got a headache too, now that you ask.' }),
  chlorine: C('Breathed in chlorine gas', 'chemical', [[5, 'A', 'tripod floorSit'], [2, 'V', 'curled']], { w: 14, hr: [104, 122], rr: [26, 34], o2: [87, 92], symptom: 'My eyes… and my throat… burning.', pain: 'My throat and chest.', score: 'Six.', story: 'Two of the chemicals mixed, and there was this cloud.', breath: 'Yes… it burns.', saw: 'They came out coughing. It stinks of bleach in there.' }),
  overdoseHome: C('Swallowed poison', 'home', [[3, 'V', 'curled slump'], [3, 'A', 'floorSit sit']], { w: 3, hr: [100, 120], look: { wet: 0.4, pale: 0.3 }, symptom: 'Sick. Really sick.', pain: 'My stomach.', score: 'Five.', story: 'I drank from the wrong bottle. It wasn’t juice.', saw: 'There’s an open bottle of cleaner on the counter.' }),
  tia: C('Mini-stroke (TIA)', 'quiet food walk home crowd', [[1, 'A', 'sit floorSit']], { bp: [150, 184], w: 2, age: [52, 86], hr: [74, 94], symptom: 'My hand’s gone clumsy. My face feels odd.', pain: 'It doesn’t hurt.', score: 'Zero.', story: 'I dropped my cup, and I couldn’t get my words out.', meds: 'A blood pressure pill.', hx: 'High blood pressure.', fast: ['Is… that okay?', 'This one’s heavy.', 'The sky ish blue… in Ottawa.'], saw: 'They dropped their cup and their words came out funny.' }),
  highSugar: C('High blood sugar', 'home quiet food walk', [[4, 'A', 'sit floorSit'], [2, 'V', 'slump curled']], { bp: [102, 120], w: 1, age: [20, 78], hr: [100, 120], rr: [24, 30], look: { flush: 0.4 }, symptom: 'So thirsty. And tired, and sick to my stomach.', pain: 'My stomach, a bit.', score: 'Three.', story: 'I’ve felt worse and worse since yesterday.', meds: 'Insulin. I ran out two days ago.', hx: 'Diabetes.', meal: 'Water. Lots of water. I’m not hungry.', saw: 'They’ve been drinking water all day and looking worse and worse.' }),
  aura: C('Epilepsy, with a seizure coming on', 'crowd quiet walk home sport food', [[1, 'A', 'sit floorSit stand']], { w: 3, age: [18, 60], hr: [84, 100], symptom: 'I feel strange. There’s a smell, like burnt rubber.', pain: 'Nowhere.', score: 'Zero.', story: 'It just came over me. I had to stop.', meds: 'Something for seizures. I missed a couple.', hx: 'Epilepsy.', saw: 'They stopped talking and went a bit blank.' }),
  knee: C('Knee injury', 'sport ice skate boards', [[1, 'A', 'floorHold floorSit']], { w: 2, age: [18, 60], injury: [['kneeL', 'kneeR'], 'bruise'], symptom: 'My knee. It twisted, and it won’t straighten.', pain: '$part.', score: 'Seven.', story: 'I turned, and my foot stayed where it was.', saw: 'They turned sharply and their knee just gave out.' }),
  femur: C('Broken thigh bone', 'sport sled height road machine', [[4, 'A', 'supine crumpled'], [1, 'V', 'supine']], { w: 4, hr: [102, 122], rr: [20, 26], look: { pale: 0.4, wet: 0.3 }, injury: [['thighL', 'thighR'], 'fracture'], symptom: 'My leg. It’s the worst pain I’ve ever had.', pain: '$part.', score: 'Ten.', story: 'I hit it at full speed, right on the thigh.', saw: 'They hit it hard and screamed. Their leg looks wrong.' }),
  humerus: C('Broken upper arm', 'fall sport stairs ice', [[1, 'A', 'floorHold sit']], { w: 2, injury: [['upperArmL', 'upperArmR'], 'fracture'], symptom: 'My arm. I can’t move it at all.', pain: '$part.', score: 'Eight.', story: 'I came down on my side with my arm under me.', saw: 'They landed right on their arm.' }),
  finger: C('Hand or finger injury', 'sport boards skate kitchen', [[1, 'A', 'floorSit sit stand']], { w: 2, injury: [['handL', 'handR'], 'bruise'], symptom: 'My finger’s all swollen. I can’t bend it.', pain: '$part.', score: 'Five.', story: 'It got jammed really hard.', saw: 'They grabbed their hand and yelled.' }),
  skull: C('Head injury with a possible skull fracture', 'height stairs boards road alley', [[2, 'A', 'supine curled'], [4, 'V', 'supine curled'], [2, 'P', 'supine curled']], { bp: [134, 164], w: 3, hr: [60, 80], rr: [12, 18], wound: [['head'], 14, 26], woundAt: 'ear', symptom: 'My head. And I can’t hear right.', pain: 'My head, all over.', score: 'Eight.', story: 'I don’t know. I hit my head.', hit: 'Yes. Really hard.', out: 'I think so.', saw: 'Their head hit really hard. There’s something coming out of their ear.' }),
  openChest: C('Open chest wound', 'machine alley', [[3, 'A', 'floorHold floorSit'], [1, 'V', 'curled']], { w: 3, age: [18, 65], hr: [106, 126], rr: [26, 34], o2: [88, 92], look: { pale: 0.4 }, wound: [['chest'], 40, 80], open: true, symptom: 'Can’t… breathe right.', pain: 'My chest, right here.', score: 'Eight.', story: { machine: 'Something flew off it… and hit me.', alley: 'I fell on a… metal spike.' }, chest: 'Yes.', breath: 'Yes… it hurts.', saw: 'Something went into their chest and came out again.' }),
  smoke: C('Smoke inhalation', 'fire kitchen', [[3, 'A', 'tripod floorSit'], [2, 'V', 'curled slump']], { w: 4, hr: [104, 124], rr: [26, 34], o2: [88, 93], mark: ['face', 'soot'], symptom: 'My throat’s raw. Can’t stop coughing.', pain: 'My throat and chest.', score: 'Five.', story: 'There was a fire. I breathed in a lot of smoke.', breath: 'Yes… it burns.', saw: 'There was smoke everywhere. They were in it for a few minutes.' }),
  pesticide: C('Poison absorbed through the skin', 'farm chemical', [[3, 'A', 'floorSit sit'], [2, 'V', 'curled']], { w: 5, hr: [58, 74], rr: [22, 28], look: { wet: 1, pale: 0.3 }, mark: [['forearmL', 'forearmR'], 'chemical'], symptom: 'Sick. My eyes won’t stop watering, and I’m drooling.', pain: 'My stomach’s cramping.', score: 'Five.', story: 'The sprayer leaked all down my arm.', saw: 'They spilled that spray on themselves about half an hour ago.' }),
  burn: C('Burn', 'fire kitchen', [[1, 'A', 'floorHold sit floorSit']], { w: 6, hr: [92, 112], mark: [['forearmL', 'forearmR', 'handL', 'handR', 'shinL', 'shinR'], 'burn'], symptom: 'It burns. It really burns.', pain: '$part.', score: 'Eight.', story: { fire: 'I tripped and put it right in the fire.', kitchen: 'The pot tipped, and the hot oil went on me.' }, saw: 'They got burned. I saw them jump back.' }),
  chemBurn: C('Chemical burn', 'chemical', [[1, 'A', 'floorHold floorSit']], { w: 6, age: [18, 68], hr: [94, 112], mark: [['forearmL', 'forearmR', 'handL', 'handR'], 'chemical'], symptom: 'It’s stinging, and it’s getting worse.', pain: '$part.', score: 'Seven.', story: 'The bottle splashed all over me.', saw: 'They spilled some of that pool stuff on themselves.' }),
  electricBurn: C('Electrical burn', 'electric', [[4, 'A', 'floorSit sit'], [1, 'V', 'supine']], { w: 6, age: [20, 65], hr: [96, 118], mark: [['handL', 'handR'], 'electric'], symptom: 'My hand’s numb, and my heart’s going funny.', pain: '$part.', score: 'Six.', story: 'I grabbed the plug and couldn’t let go.', chest: 'It feels fluttery.', saw: 'They got a shock. It threw them back.' }),
  frostbite: C('Frostbite', 'snow', [[1, 'A', 'sit floorSit']], { w: 6, temp: [35.2, 36.2], hr: [78, 96], look: { cool: true, pale: 0.3 }, mark: [['handL', 'handR', 'footL', 'footR'], 'frost'], symptom: 'I can’t feel it any more. It’s gone hard.', pain: 'It hurt before. Now it’s just numb.', score: 'Two.', story: 'I’ve been outside for hours and got wet.', saw: 'They were out here ages. Their skin’s gone white.' }),
  embedded: C('Object stuck in a wound', 'glass machine nature', [[1, 'A', 'floorHold floorSit supine']], { w: 4, hr: [92, 112], wound: [['forearmL', 'forearmR', 'thighL', 'thighR', 'shinL', 'shinR'], 30, 70], object: { glass: 'glass', machine: 'metal', nature: 'stick' }, symptom: 'It’s stuck in me. Should I pull it out?', pain: '$part.', score: 'Seven.', story: { glass: 'I fell, and the glass went right in.', machine: 'A piece snapped off and went into me.', nature: 'I fell onto a branch.' }, saw: 'They fell, and now that thing’s sticking out of them.' }),
  eyeObject: C('Something stuck in the eye', 'machine nature', [[1, 'A', 'floorSit sit floorHold']], { w: 2, wound: [['face'], 6, 10], woundAt: 'eye', object: { machine: 'metal', nature: 'stick' }, symptom: 'My eye! There’s something in it.', pain: 'My eye.', score: 'Eight.', story: { machine: 'A bit of metal flew up.', nature: 'A twig got me right in the eye.' }, saw: 'They yelled and grabbed their face.' }),
  eyeSplash: C('Chemical in the eyes', 'chemical kitchen', [[1, 'A', 'floorSit sit floorHold']], { w: 3, hr: [92, 110], mark: ['face', 'splash'], symptom: 'My eyes! They’re burning, I can’t open them!', pain: 'Both my eyes.', score: 'Eight.', story: { chemical: 'It splashed up into my face.', kitchen: 'The cleaner sprayed back at me.' }, saw: 'Something splashed in their face.' }),
  evisceration: C('Open belly wound', 'machine', [[3, 'A', 'supine floorHold'], [1, 'V', 'supine']], { w: 1, age: [20, 65], hr: [108, 128], rr: [22, 28], look: { pale: 0.6, wet: 0.5 }, wound: [['abdomen'], 40, 80], object: { machine: 'bowel' }, symptom: 'My belly. I’m scared to look.', pain: 'My stomach.', score: 'Seven.', story: 'It caught my shirt and cut right across me.', saw: 'It cut them right across the belly.' }),
  gunshot: C('Gunshot wound', 'alley crowd', [[3, 'A', 'floorHold supine'], [3, 'V', 'supine curled'], [1, 'P', 'supine']], { w: 2, age: [18, 50], hr: [108, 132], rr: [22, 30], look: { pale: 0.5, wet: 0.4 }, wound: [['thighL', 'thighR', 'upperArmL', 'upperArmR', 'abdomen'], 130, 260], through: true, symptom: 'I’ve been shot. It’s burning. I’m so cold.', pain: '$part.', score: 'Nine.', story: 'I heard bangs, and then I was on the ground.', saw: 'There were three or four bangs and everybody ran. They drove off. It’s been quiet since.' }),
  stab: C('Stab wound', 'alley crowd drugs', [[4, 'A', 'floorHold supine'], [3, 'V', 'supine curled']], { w: 3, age: [18, 50], hr: [106, 130], rr: [22, 28], look: { pale: 0.5, wet: 0.4 }, wound: [['abdomen', 'thighL', 'thighR', 'upperArmL', 'upperArmR'], 110, 230], through: true, symptom: 'He stabbed me. I feel faint.', pain: '$part.', score: 'Eight.', story: 'Some guy came at me. I thought he’d punched me.', saw: 'They were arguing, then the other one ran off that way. Someone’s stopped people following him.' }),
  tension: C('Collapsed lung under pressure', 'machine crush boards height alley', [[3, 'A', 'floorSit floorHold'], [3, 'V', 'curled supine']], { w: 2, age: [18, 60], hr: [120, 142], rr: [30, 38], o2: [82, 88], bp: [84, 98], look: { pale: 0.4, wet: 0.4, cyan: 0.2 }, injury: [['chest'], 'fracture'], squash: true, symptom: 'Can’t… breathe. Getting… worse.', pain: 'My chest… this side.', score: 'Eight.', story: 'Got hit… in the ribs.', chest: 'Yes… this side.', breath: 'Yes… can’t get… any air.', saw: 'They took a big hit to the chest. They were talking fine at first.' }),
  amputation: C('Finger cut off', 'machine kitchen', [[1, 'A', 'floorHold floorSit']], { w: 3, age: [18, 68], hr: [98, 118], look: { pale: 0.4 }, wound: [['handL', 'handR'], 80, 130], part: 'finger', symptom: 'My finger. Oh God, my finger’s gone.', pain: '$part.', score: 'Eight.', story: { machine: 'My glove got caught.', kitchen: 'The slicer got me.' }, saw: 'It took their finger right off.' }),
  nose: C('Nosebleed', 'sport ice quiet crowd food', [[1, 'A', 'sit floorSit stand']], { w: 2, wound: [['face'], 16, 26], woundAt: 'nose', symptom: 'It won’t stop dripping.', pain: 'It’s a bit sore.', score: 'Two.', story: 'It just started, out of nowhere.', saw: 'Their nose started bleeding all over the place.' }),
  tooth: C('Knocked-out tooth', 'sport ice skate boards', [[1, 'A', 'floorSit sit']], { w: 3, age: [18, 55], wound: [['face'], 12, 22], woundAt: 'mouth', part: 'tooth', symptom: 'My tooth. It’th gone.', pain: 'My mouth.', score: 'Five.', story: 'I took one right in the mouth.', hit: 'Just my mouth.', saw: 'They got hit in the mouth. Something flew out.' }),
  bite: C('Animal bite', 'dog', [[1, 'A', 'floorHold floorSit sit stand']], { w: 4, hr: [88, 108], wound: [['handL', 'handR', 'forearmL', 'forearmR', 'shinL', 'shinR'], 22, 50], symptom: 'It’s sore, and it’s still bleeding a bit.', pain: '$part.', score: 'Four.', story: 'A dog came at me and bit me. It ran off.', saw: 'A brown dog bit them and ran away. There was no owner.' }),
};
/** In scope but left out on purpose, with the reason. See docs/environments.md. */
export const LEFT_OUT = { 'Children and infants': 'adults only, by your ruling', 'Childbirth and miscarriage': 'off by default in the scope', 'Several casualties at once': 'one patient per call so far', 'Extruded eyeball': 'too gory for this game', 'Choking alone': 'the player has no body to act on' };

/* ---------- random helpers ---------- */
export function maker(seed) { let a = seed >>> 0; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return r; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const weigh = (r, list, w) => { let n = r() * list.reduce((t, x) => t + w(x), 0); return list.find((x) => (n -= w(x)) <= 0) ?? list.at(-1); };
const span = (r, [a, b]) => a + r() * (b - a);
const PART = { thigh: 'upper leg', shin: 'lower leg', forearm: 'arm', upperArm: 'upper arm', hand: 'hand', foot: 'ankle', shoulder: 'shoulder', knee: 'knee', pelvis: 'hip', chest: 'ribs', abdomen: 'belly', head: 'head', neck: 'neck', back: 'back' };
const partOf = (g) => { const k = g.replace(/[LR]$/, ''), side = k === g ? '' : g.endsWith('L') ? 'left ' : 'right '; return `my ${side}${PART[k] ?? 'side'}`; };
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const CASED = { anaphylaxis: 'epi', asthma: 'inhaler', copd: 'inhaler', angina: 'nitro' };
for (const [id, x] of Object.entries(MORE)) CONDITIONS[id] = C(...x.c);
const fits = (c, sp) => c.at.some((t) => sp.tags.includes(t));
/** Every spot where a condition could happen. */
const KIDS_ONLY = new Set(Object.keys(CONDITIONS).filter((c) => CONDITIONS[c].age?.[1] < 18 || CONDITIONS[c].infant));
const HOMES = new Map(); // worked out once: neither the places nor the conditions change while playing
export function homes(id, { event } = {}) {
  const key = `${id} ${event}`; if (HOMES.has(key)) return HOMES.get(key); const c = CONDITIONS[id], out = [];
  for (const [p, P] of Object.entries(PLACES)) if (event === undefined || (event ? P.event : P.daily)) for (const [k, sp] of Object.entries(P.spots)) if (fits(c, sp) && !(c.age?.[1] < 18 && !suits(p, sp)) && !(c.infant && (sp.seat || P.cold || /bathroom|kitchen/.test(k))) && !(c.calm && !calmPlace(p, k)) && !(P.far && id === 'arrest') && !(c.weather && !P.weathers.includes(c.weather)) && !(c.warm && P.cold)) out.push({ place: p, spot: k, n: c.at.filter((t) => sp.tags.includes(t)).length });
  HOMES.set(key, out); return out;
}
/** A pose that suits both the state and the spot: seats need something to sit on, and nobody unresponsive is upright. */
export function fitPose(pose, spot, loc) {
  let p = POSE[pose] ? pose : loc === 'A' ? 'floorSit' : 'supine';
  if (loc === 'P' || loc === 'U') { if (UP.includes(p) || p.startsWith('floor')) p = 'curled'; else if (SEATED.includes(p)) p = 'slump'; }
  if (loc === 'V' && UP.includes(p)) p = 'floorSit';
  if (SEATED.includes(p) && !spot.seat) p = FLOOR[p]; if (spot.seat && RAISE[p]) p = RAISE[p];
  return (loc === 'P' || loc === 'U') && p === 'floorSit' ? 'curled' : p;
}

/**
 * A complete situation. Anything in `want` (condition, place, spot, pose, response, age, sex, time, weather, words…) is used when it makes sense and quietly replaced when it doesn't.
 * recent: situations played lately, so the next one is different. only: the conditions that may come up. without: parts of a call to leave out (kids, trap, evac). Neither changes a condition asked for by name.
 * skills: the people skills that may come up, as { id: true } (see skills.js). want.skill asks for one by name.
 */
export function roll({ seed = Math.floor(Math.random() * 2 ** 31), level = 'sfa', want = {}, recent = [], difficulty = 'standard', packs = [], only, without = [], skills } = {}) {
  const skill = want.skill !== undefined ? want.skill : skills ? SKILLS.choose(seed, skills) : null; if (skill) { const x = withSkill(skill, { seed, level, want, recent, difficulty, packs, only, without }); if (x || want.skill) return x ?? roll({ seed, level, want: { ...want, skill: null }, recent, difficulty, packs, only, without }); }
  if (without.length) want = { ...(without.includes('kids') && !KIDS_ONLY.has(want.condition) && { adult: true }), ...(without.includes('trap') && want.condition !== 'crash' && { trap: null, leak: null }), ...(without.includes('evac') && { evac: null }), ...want };
  const r = maker(seed), old = (k) => recent.slice(-4).map((x) => x[k]);
  let event = level === 'mfr' ? r() < 0.93 : r() < 0.5;
  if (PLACES[want.place]) { const P = PLACES[want.place]; if (typeof want.event === 'boolean') event = want.event; if (event && !P.event) event = false; if (!event && !P.daily) event = true; }
  // What happened
  let id = CONDITIONS[want.condition] ? want.condition : null; const inPlace = (c) => { const l = homes(c, { event }); return PLACES[want.place] ? l.filter((h) => h.place === want.place) : l; };
  if (id && !inPlace(id).length && PLACES[want.place] && !want.fixed) want = { ...want, place: null };
  const may = (c) => (only ? only.includes(c) : true) && (!CONDITIONS[c].worry || only?.length === 1), rests = (l) => { const x = l.filter((c) => !old('condition').includes(c)); return x.length ? x : l; }, open = () => Object.keys(CONDITIONS).filter((c) => may(c) && inPlace(c).length && !(level === 'sfa' && CONDITIONS[c].mfr) && (!CONDITIONS[c].pack || packs.includes(CONDITIONS[c].pack)));
  let can = id ? [] : open(); const again = () => { can = open(); return can.length; };
  if (!id && only) { // chosen kinds of call: if none of them can happen here, or at this sort of time, look further
    if (!can.length && !(PLACES[want.place] && !(PLACES[want.place].event && PLACES[want.place].daily))) { event = !event; again(); }
    if (!can.length && PLACES[want.place]) { want = { ...want, place: null, fixed: false }; if (!again()) { event = !event; again(); } }
  }
  const plain = can.some((c) => !CONDITIONS[c].pack), extra = !id && packs.length && can.some((c) => CONDITIONS[c].pack) && (!plain || maker(seed ^ 0x2f61)() < 0.12 + 0.12 * packs.length); // calls from the optional packs only come up when they're on
  if (!id) id = weigh(r, rests(can.filter((c) => !!CONDITIONS[c].pack === !!extra)), (c) => weightAt(c, CONDITIONS[c].w, difficulty));
  const c = CONDITIONS[id]; if (!inPlace(id).length) event = !event;
  // The place that suits it best: a close match, somewhere not seen lately
  const spots = inPlace(id), named = spots.find((h) => h.place === want.place && h.spot === want.spot);
  const at = named ?? (() => { const by = [...new Set(spots.map((h) => h.place))], place = weigh(r, by, (p) => (old('place').includes(p) ? 0.08 : 1) * Math.max(...spots.filter((h) => h.place === p).map((h) => h.n))); return weigh(r, spots.filter((h) => h.place === place), (h) => h.n * (recent.some((x) => x.place === place && x.spot === h.spot) ? 0.2 : 1)); })();
  const P = PLACES[at.place], sp = P.spots[at.spot], tag = c.at.find((t) => sp.tags.includes(t));
  // How they are
  const same = c.st.filter((x) => x[1] === want.response), st = weigh(r, same.length ? same : c.st, (x) => x[0]), [, loc, poses, ch = {}] = st, k = { ...c, ...ch }, options = poses.split(' ').map((p) => fitPose(p, sp, loc));
  const pose = options.includes(want.pose) ? want.pose : POSE[want.pose] && fitPose(want.pose, sp, loc) === want.pose && !UP.includes(want.pose) ? want.pose : pick(r, options);
  const num = (x, w) => { const v = span(r, x); return Number.isFinite(w) && w >= x[0] && w <= x[1] ? w : Math.round(v); };
  const region = (a, w) => { const l = [a].flat(); return l.includes(w) ? w : pick(r, l); };
  const wound = k.wound && { region: region(k.wound[0], want.wound), rate: num(k.wound.slice(1)) }, injury = k.injury && { region: region(k.injury[0], want.injury), kind: k.injury[1] };
  if (wound && k.woundAt) wound.at = k.woundAt; if (wound && k.woundSite) wound.spot = pointAt(k.woundSite[wound.region.replace(/[LR]$/, '')], wound.region); if (wound && k.object) wound.object = k.object[tag] ?? Object.values(k.object)[0]; if (wound && k.open) wound.open = true;
  if (injury && (k.site || k.signs)) { const s = /[LR]$/.test(injury.region) ? injury.region : maker(seed ^ 0x99)() < 0.5 ? 'L' : 'R'; Object.assign(injury, k.site && { at: pointAt(k.site, s) }, k.signs && { signs: k.signs }, k.bone && { bone: true }); }
  if (wound && injury && k.together) wound.region = injury.region; else if (wound && injury && wound.region === injury.region) injury.region = [k.injury[0]].flat().find((x) => x !== wound.region) ?? injury.region;
  const byTag = (o) => o && (typeof o === 'object' && !Array.isArray(o) ? o[tag] ?? Object.values(o)[0] : o), burnt = k.mark ? { region: region(k.mark[0], want.injury), kind: k.mark[1] } : k.skin ? { region: region(k.skin[0], want.injury), kind: k.skin[1], skin: true } : null; if (burnt?.skin && k.skinSite) burnt.at = pointAt(k.skinSite, burnt.region);
  const part = partOf((injury ?? wound ?? burnt)?.region ?? 'head'), word = (t) => t && (typeof t === 'object' ? t[tag] ?? t[''] ?? Object.values(t)[0] : t).replaceAll('$part', part).replaceAll('$Part', cap(part)).replace(/^my /, 'My ');
  const said = (key, base) => (typeof want[key] === 'string' && want[key].trim() ? whole(want[key]) : word(base));
  const version = event ? P.event : P.daily, title = version.find((v) => v === want.occasion) ?? pick(r, version), sex = c.sex ? c.sex : /^(female|male)$/.test(want.sex) ? want.sex : r() < 0.5 ? 'female' : 'male', young = KID[id] && (want.kid || suits(at.place, sp)) && !want.adult && (want.age < 18 || (want.kid ?? maker(seed ^ 0x6d2b)() < KID[id].p)), age = c.infant ? num(c.age, want.age < 1 ? Math.round(want.age * 12) : NaN) / 12 : num(young ? KID[id].age : c.age, want.age), kid = age < 18;
  const time = P.times.includes(want.time) ? want.time : pick(r, P.times); let weather = P.weathers.includes(want.weather) ? want.weather : pick(r, P.weathers); if (c.weather) weather = c.weather; if (c.at.includes('heat') && tag === 'heat' && weather !== 'indoor' && P.weathers.includes('clear') && time !== 'night') weather = 'clear';
  const hazards = P.hazards.filter((h) => (h === 'traffic' ? !event : h === 'fumes' ? id === 'fumes' : h === 'chlorine' ? id === 'chlorine' : h === 'electric' ? sp.tags.includes('electric') : h === 'machine' ? sp.tags.includes('machine') && id !== 'fumes' : h === 'stove' ? at.spot === 'kitchen' && (r() < 0.6 || /^(burn|smoke)$/.test(id)) : h === 'sleds' ? at.spot === 'hill' : h === 'fire' ? at.spot === 'firepit' : true));
  const them = sex === 'female' ? 'woman' : 'man', here = near(sp.d), calls = level === 'mfr' ? [`Someone’s down ${here}. No other details.`, `Person unwell, ${here}. Can you take a look?`, `We’ve got a ${them} ${here}. The caller sounded worried.`] : [`Help! There’s someone ${here}!`, `Is anybody here a first aider? There’s a ${them} ${here}.`, `Excuse me, can you help? There’s someone ${here}, and they don’t look right.`];
  // Details added later have their own random numbers, so older seeds still give the same call.
  const also = refusing => (refusing ? [] : moreInjuries(id, kid ? 'easy' : difficulty, maker(seed ^ 0x1e35a7), { used: [wound?.region, injury?.region, burnt?.region].filter(Boolean), ground: !SEATED.includes(pose) && !UP.includes(pose) }));
  const caved = k.squeeze && { ['ribs' + (injury.at[0] < 0 ? 'R' : 'L')]: { ...k.signs, [k.squeeze]: k.squeeze === 'air' ? 0.7 : 1 } };
  const squash = caved || MORE[id]?.tissue || k.squash && ((s) => ({ trachea: { dev: s === 'L' ? -1 : 1 }, ['ribs' + s]: { air: 0.7, sore: 1, swell: 0.4 }, ['collarbones' + s]: { air: 0.4 } }))(maker(seed ^ 0x99)() < 0.5 ? 'L' : 'R');
  const q = maker(seed ^ 0x5bd1e995), low = pose === 'supine' && (/[PU]/.test(loc) || k.arrest), fluid = low && q() < ({ opioid: 0.5, seizure: 0.5, arrest: 0.2, height: 0.4, struck: 0.4 }[id] ?? 0) ? (/height|struck/.test(id) ? 'blood' : 'vomit') : null;
  const noAspirin = id === 'mi' && q() < 0.2, internal = /height|struck/.test(id) && injury?.region === 'pelvis' ? 45 : k.internal ?? 0, opioid = id === 'opioid' ? (q() < 0.35 ? 2 : 1) : 0;
  const own = ['epi', 'inhaler', 'nitro'].some((m) => CASED[id] === m), meds = belongings(id, maker(seed ^ 0x51ab)), edDrug = sex === 'male' && age > 30 && r() < (/^(mi|angina)$/.test(id) ? 0.14 : 0.04), course = pace(plan(id, maker(seed ^ 0x2c9f)), difficulty, maker(seed ^ 0x7e1d));
  const no = maker(seed ^ 0x3d1f7), refuses = (soft) => (want.refuses !== undefined ? want.refuses : loc === 'A' && !k.mute ? refusal(id, soft, no, at.place !== 'home') : null), quits = 40 + maker(seed ^ 0x77ab1)() * 170;
  const won = c.pack === 'birth' && want.refuses === undefined ? (r(), null) : refuses(loc === 'A' && !k.mute && r() < 0.05), rest = want.also ?? also(c.pack || /firm|later/.test(won)), vague = maker(seed ^ 0x6b3)() < levelOf(difficulty).vague, limbs = rest.map((x) => partOf((x.wound ?? x.injury).region)), told = rest.length && difficulty !== 'hard' && loc === 'A' ? ` And ${limbs.join(', and ')}.` : '', fell = rest.length && !k.injury && !k.wound;
  const out = {
    seed, level, difficulty, also: rest, ...(squash && { tissue: squash }), condition: id, place: at.place, spot: at.spot, event, occasion: title, time, weather, crowd: event ? 0.45 + r() * 0.55 : r() * 0.4, hazards, others: !!c.others,
    pose, sex, age, base: { loc, hr: num(k.hr, want.pulse), rr: num(k.rr, want.breathing), ...(k.o2 && { o2: Math.round(span(r, k.o2)) }), bp: Math.round(span(r, k.bp)), temp: Math.round(span(r, k.temp) * 10) / 10 }, arrest: !!k.arrest, volume: k.volume ? num(k.volume) : 5000, look: k.look ?? {}, mute: !!k.mute, ...(k.auto && { auto: true }), ...(k.helmet && { helmet: byTag(k.helmet) }), ...(k.solid && { solid: true }), ...(k.worry && { worry: true }), ...(k.load && { load: injury.region }), pin: !!k.pin, fluid, internal, opioid,
    wound: wound || null, injury: injury || null, mark: burnt || null, part: k.part ?? null, quits, refuses: won, meds, edDrug, course, block: c.blocked || (k.arrest && r() < (tag === 'food' ? 0.5 : 0.1) && !k.solid) ? { need: 8 + Math.floor(r() * 18), mild: !!k.mild } : null, dispatch: said('dispatch', pick(r, calls)),
    facts: { ...painStory(id, burnt && /burn|scald|chem/i.test(burnt.kind) || /urn/.test(id) ? 'burn' : injury?.kind ?? (wound ? 'cut' : 'other'), c.score), place: `${cap(title)}. We’re ${P.where}.`, story: said('story', c.story ?? 'I don’t really know.'), symptom: said('symptom', c.symptom ?? 'Not great.'), pain: said('pain', c.pain ?? 'Nowhere, really.') + told, score: said('score', c.score ?? 'Three.'), when: said('when', pick(r, ['About five minutes ago.', 'Ten minutes, maybe.', 'Just now.'])), allergies: said('allergies', noAspirin ? 'Aspirin. My face swells up.' : c.allergy ?? pick(r, ['Penicillin. It gives me a rash.', 'None that I know of.', 'None.'])), medications: (own ? (_, b) => word(b) : said)('medications', c.meds ?? pick(r, ['Nothing.', 'Just vitamin D.', 'The odd Advil.'])), history: said('history', c.hx ?? pick(r, ['No. I’m usually healthy.', 'Nothing much.'])), lastMeal: said('lastMeal', c.meal ?? pick(r, ['A sandwich, about two hours ago.', 'Breakfast, around eight.', 'Some water just now, and toast this morning.'])), doing: said('doing', sp.act), hit: fell ? 'Yes. I hit the ground pretty hard when I went down.' : word(c.hit) ?? 'No.', out: word(c.out) ?? 'No, I don’t think so.', breath: word(c.breath) ?? 'No, my breathing’s fine.', chest: word(c.chest) ?? 'No.', fast: c.fast ?? null, ed: edDrug ? 'Uh… yes. Last night.' : sex === 'male' ? 'No.' : 'No, nothing like that.' },
    saw: vague ? 'I didn’t see it. They were already like this.' : said('saw', c.saw ?? 'I didn’t see it. They were like this when I got here.'), name: P.name, where: P.where, aed: P.aed, aedSay: P.aedSay, far: !!P.far,
  };
  Object.assign(out, safety(id, meds, maker(seed ^ 0x5a1f3), MORE[id]?.d.at(-1)?.unsafe), want.safety); if (k.arrest && !k.solid) { const g = maker(seed ^ 0x90a7)(); out.gasps = want.gasps ?? (g < 0.4 ? 60 + Math.round(g * 200) : 0); }
  if (c.weeks) { const g = maker(seed ^ 0x6e21); out.weeks = Math.round(span(g, c.weeks)); out.first = g() < 0.4; if (c.deliver) out.birth = { kind: want.birth ?? pickKind(g), at: 0.05 }; }
  if (kid) asChild(Object.assign(out, { tag, near: here }), { story: want.story, saw: vague ? out.saw : want.saw, r: maker(seed ^ 0x35f1) });
  if (id === 'choking' && !kid) { // some need a different approach: chest thrusts for a large person, and from behind the chair for someone in a wheelchair
    const g = maker(seed ^ 0x19c7); if (want.large ?? g() < 0.22) out.large = true;
    const soon = out.sex === 'female' && out.age < 42; if (want.weeks ? soon : soon && packs?.includes('birth') && maker(seed ^ 0x5b13)() < 0.3) { out.weeks = want.weeks ?? 28 + (seed % 12); out.first = seed % 5 < 2; out.large = false; } // only with that pack on
    if (pose === 'choke' && !P.spots[at.spot].seat && (want.chair ?? g() < 0.25)) { out.chair = true; out.pose = 'sit'; }
  }
  out.chest = want.chest ?? chestFor(out, maker(seed ^ 0x2b7e1));
  out.trap = want.trap !== undefined ? want.trap : c.pack ? null : (id === 'crash' ? carFor : trapFor)({ ...out, loc }, maker(seed ^ 0x77e13));
  { const leak = want.leak !== undefined ? want.leak : leakFor(out, maker(seed ^ 0x3ac5)); if (leak) out.leak = leak; }
  { const evac = evacFor(out, maker(seed ^ 0x2be11), want.evac); if (evac) out.evac = evac; }
  out.trouble = trouble(out, maker(seed ^ 0x4c1d), { ...(/firm|later/.test(won) && { lash: false }), ...((out.trap || out.leak || out.load || out.solid) && { angry: false, late: false }), ...((kid || c.pack === 'mind') && { angry: false, lash: false }), ...want.trouble }); return out;
}
/** The same call with a people skill in it. If this one doesn't suit it, others are tried. Null if none of them do. */
function withSkill(id, o) {
  const r = maker(o.seed ^ 0x1d3b7), { skill, skills, ...want } = o.want;
  for (let i = 0; i < 90; i++) { const x = roll({ ...o, seed: i ? Math.floor(r() * 2 ** 31) : o.seed, want: { ...(id === 'abuse' && want.condition ? { refuses: null, also: [], ...want } : SKILLS.wants(id, want, r)), skill: null } }); if (SKILLS.suits(id, x) && (!o.without.includes('kids') || !x.kid) && (!o.only || o.only.includes(x.condition) || id === 'abuse')) return SKILLS.add(x, id, { skills }); }
  return null;
}
const near = (d) => d.replace(/^lying or sitting /, '').split(',')[0];

/* ---------- asking Claude ---------- */
/** Claude writes the situation. A short random list of conditions keeps it from always choosing the same few. */
export function askPrompt({ level = 'sfa', recent = [], seed = 1, place, difficulty, only } = {}) {
  const r = maker(seed), event = level === 'mfr' ? true : r() < 0.5, seen = recent.slice(-6);
  const able = Object.keys(CONDITIONS).filter((c) => !CONDITIONS[c].pack && !(CONDITIONS[c].age?.[1] < 18) && !(level === 'sfa' && CONDITIONS[c].mfr) && homes(c, { event }).some((h) => !place || h.place === place) && !seen.slice(-4).some((x) => x.condition === c) && (!only || only.includes(c))), short = []; if (!able.length) return null; while (short.length < Math.min(7, able.length)) { const c = weigh(r, able.filter((x) => !short.includes(x)), (x) => weightAt(x, CONDITIONS[x].w, difficulty)); short.push(c); }
  const could = Object.entries(PLACES).filter(([p, P]) => (event ? P.event : P.daily) && (!place || p === place)), some = new Set(); // about ten places, with somewhere for every condition on the list
  for (const c of short) { const h = homes(c, { event }).filter((x) => (!place || x.place === place)); if (h.length && !h.some((x) => some.has(x.place))) some.add(pick(r, h).place); }
  while (some.size < Math.min(10, could.length)) some.add(pick(r, could)[0]); const maps = could.filter(([p]) => some.has(p));
  return `Write one realistic call for a first aid training simulator, for a St. John Ambulance volunteer in Ontario, Canada. First decide what happened to whom. Then choose the map and spot where that would most naturally happen, and the position the patient would really be found in.

The setting is ${event ? 'an event with first aid cover' : 'everyday life, not an event'}. Patients are adults. Nothing gory, sexual or self-inflicted.

CONDITIONS (choose one id):
${short.map((c) => { const x = CONDITIONS[c]; return `${c}: ${x.name}. Age ${x.age.join('-')}. Response and position: ${x.st.map((q) => `${q[1]} (${q[2].split(' ').join(', ')})`).join('; ')}. Spots tagged: ${x.at.join(', ')}`; }).join('\n')}

MAPS AND SPOTS (place/spot: where the patient is [tags]):
${maps.map(([p, P]) => `${p} = ${P.name}. Occasion: ${(event ? P.event : P.daily).join(' or ')}. Times: ${P.times.join(', ')}. Weather: ${P.weathers.join(', ')}.\n${Object.entries(P.spots).filter(([, x]) => short.some((c) => fits(CONDITIONS[c], x))).map(([k, x]) => `  ${p}/${k}: ${x.d} [${x.tags.join(' ')}]${x.seat ? ' has a seat' : ''}`).join('\n')}`).join('\n')}

POSITIONS:
${Object.entries(POSE).map(([k, v]) => `${k}: ${v}`).join('\n')}
Seat positions (${SEATED.join(', ')}) need a spot with a seat. Examples of the thinking: a heart attack on a bench is sitLean; a fall from a ladder found unresponsive is supine or crumpled at its foot; breathing trouble is tripod.

RESPONSE: A alert, V responds to voice, P responds to pain, U unresponsive.
${seen.length ? `\nALREADY PLAYED, so make this one clearly different: ${seen.map((x) => `${x.condition} at ${x.place}/${x.spot}`).join('; ')}\n` : ''}
"dispatch" here is ${level === 'mfr' ? 'a radio call to the first aid post' : 'a bystander calling out for help'}.
Words must sound like ordinary people, one or two short sentences each, and must describe what they feel or saw, never naming the condition. "dispatch" is what the radio or caller says: at most 25 words, vague, sometimes a little wrong, never a diagnosis. Keep every fact consistent with the condition, the place and each other.

Reply with only this JSON:
{"condition":"","place":"","spot":"","occasion":"","pose":"","response":"","sex":"female or male","age":0,"time":"","weather":"","dispatch":"","story":"","symptom":"","pain":"","score":"","when":"","allergies":"","medications":"","history":"","lastMeal":"","doing":"","saw":"what a bystander saw"}`;
}
/** Claude's answer as a checked situation, or null if it can't be read. */
/** What Claude wrote, never stopped in the middle of a sentence. */
export function whole(t, most = 320) { t = t.trim().replace(/\s+/g, ' '); if (t.length <= most) return t; const cut = t.slice(0, most), end = Math.max(...['.', '!', '?', '…'].map((c) => cut.lastIndexOf(c))); return end > 40 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`; }
export function readAnswer(text, o = {}) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}'); if (a < 0 || b < a) return null;
  let w; try { w = JSON.parse(text.slice(a, b + 1)); } catch { return null; }
  if (!CONDITIONS[w.condition] || (o.only && !o.only.includes(w.condition)) || CONDITIONS[w.condition].pack || CONDITIONS[w.condition].age?.[1] < 18) return null; // children's calls are never written by Claude
  const [p, q] = `${w.spot ?? ''}`.includes('/') ? w.spot.split('/') : [w.place, w.spot], P = PLACES[p];
  const naming = new RegExp(CONDITIONS[w.condition].name.split(' ').slice(-2).join(' '), 'i');
  for (const k of ['dispatch', 'saw', 'story', 'symptom']) if (naming.test(w[k] ?? '')) delete w[k];
  return { ...roll({ ...o, want: { ...w, adult: true, place: p, spot: q, age: +w.age < 18 ? undefined : +w.age, event: P?.event?.includes(w.occasion) ? true : P?.daily?.includes(w.occasion) ? false : undefined } }), by: 'claude' };
}

/** What the patient says to a line from the talk list, or undefined to use the usual reply. */
export function answer(sit, line) {
  const f = sit?.facts; if (!f) return undefined;
  const MAP = { 'Do you know where we are?': f.place, 'What happened?': f.story, 'Did you fall or hit your head?': f.hit, 'Did you black out at any point?': f.out, 'When did this start?': f.when, 'What are you feeling right now?': f.symptom, 'Do you have any allergies?': f.allergies, 'Do you take any medications?': f.medications, 'Do you have any medical conditions?': f.history, 'When did you last eat or drink, and what was it?': f.lastMeal, 'What were you doing just before this?': f.doing, 'Where does it hurt?': f.pain, 'Does it hurt when I press here?': f.pain, 'How bad is it, from zero to ten?': f.score, 'Did the pain come on suddenly?': f.onset, 'Does anything make it better or worse?': f.worse, 'What does the pain feel like?': f.quality, 'Does it spread anywhere?': f.spread, 'How long has it hurt, and has it changed?': f.lasted, 'Is it hard to breathe?': f.breath, 'Does your chest hurt?': f.chest, 'Have you taken anything for erectile dysfunction or pulmonary hypertension in the last two days?': f.ed, 'Are you allergic to aspirin, or to pain relievers like ibuprofen?': aspirinOut({ ...sit, noAsa: null, age: 18 }) ? f.allergies : undefined, 'Any bleeding problems, black stools, or vomiting blood?': sit.say?.bleed, 'Any injury or surgery in the last few weeks?': sit.say?.injury, 'Have you already taken any of this medicine today? How much, and when?': sit.say?.taken };
  if (f.fast) Object.assign(MAP, { 'Smile for me.': f.fast[0], 'Hold both arms up and close your eyes.': f.fast[1], 'Repeat after me: “The sky is blue in Ottawa.”': f.fast[2] });
  return MAP[line.t];
}
