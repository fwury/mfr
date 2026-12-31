// A big city zoo in summer: giraffes across a dry moat, polar bears behind glass, a snack hut and a climbing play area.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'City zoo', event: ['a charity run through the zoo', 'the zoo’s birthday weekend'], daily: ['a day at the zoo', 'a family outing to the zoo'], where: 'at the zoo, on the main path between the giraffes and the polar bears', aed: 'there is one on the wall of the snack hut', aedSay: 'The snack hut has one. I’ll run.',
  times: ['morning', 'day', 'evening'], weathers: ['clear', 'cloudy', 'rain'], hazards: [], spots: {
    path: s('on the path beside the giraffes', 'walk crowd heat fall sport food', 'I was watching the giraffes.'),
    glass: s('on the ground in front of the polar bear window', 'crowd heat walk quiet', 'I was watching the bears.'),
    net: s('on the wood chips under the climbing net', 'height sport fall', 'I was climbing on the net with the kids.'),
    steps: s('at the foot of the steps from the giraffe lookout', 'stairs fall crowd', 'I was coming down from the lookout.'),
    table: s('at a picnic table by the snack hut', 'food quiet heat sting', 'I was having lunch.', 'bench'),
    bench: s('on a bench by the flamingo pond', 'quiet heat walk sting food', 'I was having a rest from all the walking.', 'bench'),
  } };
