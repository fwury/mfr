// The Beaches in July: Queen Street East beside Kew Gardens, with its bandstand and oaks, and the boardwalk and the lake at the bottom of the park.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'The Beaches', lanes: { hazard: 'traffic', spots: ['street'] }, event: ['the Beaches International Jazz Festival'], daily: ['an ordinary day in the Beaches', 'a summer evening by the lake'], where: 'in the Beaches, on Queen Street East at Kew Gardens', aed: 'there is one on the wall of the ice cream shop, across from the park', aedSay: 'The ice cream shop has one. I’ll run.',
  times: ['evening', 'night', 'day'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['traffic', 'water'], spots: {
    street: s('lying or sitting on Queen Street beside the streetcar tracks', 'road crowd', 'I was crossing Queen Street.'),
    sidewalk: s('on the sidewalk in front of the shops', 'walk crowd heat fall dog food', 'I was looking in the shop windows.'),
    lawn: s('in a lawn chair in front of the bandstand', 'quiet food heat crowd sting', 'I was sitting back and enjoying the evening.', 'chair'),
    stand: s('at the foot of the bandstand steps', 'stairs fall crowd', 'I was coming down the bandstand steps.'),
    oak: s('on the grass at the foot of an old oak', 'height nature sting', 'I was up in the tree to get a better view.'),
    boardwalk: s('on the boardwalk by the lake', 'walk sport heat fall dog', 'I was out for a run on the boardwalk.'),
    shore: s('on wet sand at the edge of the lake, pulled out by others', 'drown water cold dive', 'I was in the lake.'),
  } };
