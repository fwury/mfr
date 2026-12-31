// A family backyard in the east end on a summer weekend: a deck with a barbecue, a pool, a vegetable patch and the neighbours over the fence.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Backyard barbecue', season: 'summer', event: ['a birthday barbecue', 'a street party, spilling into the backyards'], daily: ['a Sunday afternoon at home', 'a weekend of yard work'], where: 'in the backyard of a house, through the side gate', aed: 'there is one at the arena down the street', aedSay: 'The arena down the street has one. I’ll run.',
  times: ['day', 'evening', 'morning'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['water'], spots: {
    grill: s('on the deck, beside the barbecue', 'fire food heat home', 'I was cooking.'),
    chair: s('in a lawn chair under the umbrella', 'food quiet heat sting home', 'I was having a burger.', 'chair'),
    poolside: s('on the paving beside the pool, pulled out by the family', 'drown dive water', 'I was in the pool.'),
    ladder: s('at the foot of a ladder against the house', 'height fall', 'I was up the ladder, cleaning the gutters.'),
    garden: s('beside the vegetable patch', 'sting nature heat quiet', 'I was weeding the tomatoes.'),
    lawn: s('on the lawn, beside a soccer net', 'sport fall heat dog', 'I was playing with the kids.'),
    steps: s('at the foot of the deck steps', 'stairs fall glass home', 'I was carrying a tray of glasses down the steps.'),
  } };
