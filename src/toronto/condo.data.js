// A condo on the 23rd floor downtown: one bedroom, a wall of glass, and the hallway with the elevators.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Downtown condo', helpers: 1, event: null, daily: ['a visit to a friend’s condo', 'an evening in at a condo downtown'], where: 'at a condo tower on Bremner Boulevard, unit 2304, twenty-third floor', aed: 'there is one at the concierge desk in the lobby', aedSay: 'The concierge has one. I’ll take the elevator.',
  times: ['morning', 'day', 'evening', 'night'], weathers: ['indoor'], hazards: ['stove', 'fumes'], spots: {
    living: s('on the living room floor, in front of the big windows', 'home quiet fall drugs fumes', 'I was watching TV.'),
    sofa: s('on the sofa', 'home quiet drugs fumes food', 'I was sitting on the sofa.', 'sofa'),
    kitchen: s('on the kitchen floor, beside the island', 'kitchen home food glass fire', 'I was cooking.'),
    bedroom: s('on the floor beside the bed', 'home quiet drugs fall', 'I was getting out of bed.'),
    bathroom: s('on the bathroom floor beside the tub', 'drown home quiet fall', 'I was having a bath.'),
    hallway: s('on the carpet in the hallway, by the elevators', 'walk quiet fall', 'I was waiting for the elevator.'),
  } };
