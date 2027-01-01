// The island ferry, tied up at the island dock on a summer day, with the city across the harbour.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Island ferry dock', event: ['an island music picnic', 'a charity walk around the island'], daily: ['a day trip to the island', 'the last days of summer on the island'], where: 'at the island ferry dock, by the boat that’s boarding', aed: 'there is one on the wall of the ticket office on the dock', aedSay: 'The ticket office has one. I’ll run.',
  times: ['morning', 'day', 'evening', 'night'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['water'], spots: {
    deck: s('on the open deck at the front of the ferry', 'walk crowd heat fall', 'I was looking at the skyline.'),
    bench: s('on a bench on the ferry, along the side', 'quiet food crowd walk', 'I was waiting for the ferry to leave.', 'bench'),
    stairs: s('on the ferry, at the foot of the stairs from the upper deck', 'stairs fall crowd', 'I was coming down from the upper deck.'),
    ramp: s('on the dock at the end of the ferry ramp', 'walk fall crowd heat food', 'I was getting off the ferry.'),
    edge: s('on the edge of the dock, pulled out of the harbour by others', 'drown dive water cold', 'I was in the water.'),
    boardwalk: s('on the boardwalk beside a fallen bicycle', 'sport fall heat walk', 'I was cycling around the island.'),
    table: s('at a picnic table under the willow', 'food quiet heat sting', 'I was having a picnic.', 'bench'),
  } };
