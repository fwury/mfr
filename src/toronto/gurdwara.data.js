// The community side of a gurdwara: the hall where anyone at all can have a free meal, its kitchen, and the front lobby. The prayer hall is seen through glass doors, and nothing happens in there. No real congregation's name.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Gurdwara community hall', event: ['an open house at a gurdwara’s community hall', 'a health fair in a gurdwara’s community hall'], daily: ['a free community lunch at a gurdwara', 'a volunteer morning in a gurdwara’s kitchen'], where: 'in the community meal hall of the gurdwara, on the ground floor', aed: 'there is one on the wall of the front lobby', aedSay: 'There’s one in the lobby, by the front doors. I’ll run.',
  times: ['morning', 'day', 'evening'], weathers: ['indoor'], hazards: ['stove'], spots: {
    mats: s('on one of the long floor mats in the meal hall', 'food quiet crowd', 'I was having lunch with everyone.'),
    table: s('at a table at the side of the meal hall', 'food quiet', 'I was eating at the table.', 'chair'),
    kitchen: s('on the kitchen floor, near the big pots', 'kitchen food fire fall', 'I was stirring one of the pots.'),
    sacks: s('on the kitchen floor beside a pile of flour sacks', 'crush fall walk', 'I was moving the sacks of flour.'),
    lobby: s('on the floor of the front lobby, by the shoe racks', 'walk quiet fall', 'I was taking off my shoes.'),
    steps: s('at the foot of the few steps down to the lobby', 'stairs fall crowd', 'I was coming down the steps.'),
  } };
