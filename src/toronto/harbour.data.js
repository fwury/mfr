// Toronto's central waterfront, after Harbourfront: a boardwalk, a wave-shaped timber deck, an urban beach and a tall ship at the dock wall.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Harbourfront', event: ['a summer waterfront festival', 'a charity run along the lake'], daily: ['a day on the waterfront'], where: 'on the boardwalk by the tall ship, just south of the CN Tower', aed: 'there is one by the doors of the glass café', aedSay: 'The café has one by the door. I’ll run.',
  times: ['morning', 'day', 'evening', 'night'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['water'], spots: {
    boardwalk: s('on the wooden boardwalk by the lake', 'walk sport heat fall dog crowd food', 'I was out for a walk by the lake.'),
    beach: s('on the sand by the yellow umbrellas', 'heat sting sport', 'I was lying in the sun.'),
    edge: s('on the edge of the dock, pulled out of the lake by others', 'drown dive water cold', 'I was in the lake.'),
    ship: s('on the dock beside the tall ship’s gangway', 'height', 'I was up the mast, tying down a sail.'),
    wavedeck: s('at the foot of the wave-shaped steps', 'stairs fall sport', 'I was running down the big wooden steps.'),
    patio: s('at a table on the café patio', 'food quiet heat sting', 'I was having lunch.', 'chair') } };
