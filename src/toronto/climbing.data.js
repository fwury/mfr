// A climbing gym in an old brick warehouse in the Junction.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Climbing gym', event: ['a bouldering competition'], daily: ['an evening at the climbing gym', 'a beginners’ climbing class'], where: 'at the climbing gym in the Junction, on the mats by the tall wall', aed: 'there is one on the brick post by the front counter', aedSay: 'There’s one by the counter. I’ll grab it.', times: ['indoor'], weathers: ['indoor'], hazards: [], spots: {
    mat: s('on the thick mats under the bouldering wall', 'height sport fall', 'I was near the top of the boulder.'),
    rope: s('on the floor at the foot of the tall rope wall', 'height sport crush fall', 'I was belaying a friend.'),
    cave: s('on the mats under the overhanging cave', 'height sport fall crowd', 'I was climbing in the cave.'),
    bench: s('on the bench where people put on their shoes', 'quiet sport heat food', 'I was taking off my shoes.', 'bench'),
    hangboard: s('on the floor of the training corner, under the hang boards', 'sport heat fall', 'I was doing pull-ups.'),
    counter: s('on the floor by the front counter', 'walk quiet food fall', 'I was handing back my harness.'),
  } };
