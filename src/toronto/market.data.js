// An old brick market hall on a Saturday morning, with stalls for cheese, fish, bread and fruit under a steel roof.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Old market hall', event: ['a chowder festival at the market', 'the holiday market weekend'], daily: ['a busy Saturday at the market', 'a quiet weekday at the market'], where: 'inside the old market hall, in the middle aisle', aed: 'there is one on the wall by the front doors', aedSay: 'There’s one by the front doors. I’ll run.',
  times: ['morning', 'day', 'evening'], weathers: ['indoor'], hazards: [], spots: {
    aisle: s('on the floor of the middle aisle, between the stalls', 'walk crowd fall heat food', 'I was shopping.'),
    fish: s('on the wet floor in front of the fish counter', 'walk fall food crowd', 'I was buying fish, and the floor was wet.'),
    tables: s('at a small table by the big arched window', 'food quiet crowd', 'I was eating a sandwich.', 'chair'),
    butcher: s('behind the butcher’s stall, by the cutting block', 'machine kitchen glass quiet', 'I was working behind the counter.'),
    stairs: s('at the foot of the stairs from the upper level', 'stairs fall height crowd', 'I was coming down the stairs.'),
    delivery: s('by the delivery door, beside a cart of boxes', 'crush walk quiet cold', 'I was unloading the boxes.'),
  } };
