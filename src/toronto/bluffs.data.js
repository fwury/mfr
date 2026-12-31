// The Scarborough Bluffs: a sandy park on Lake Ontario under pale clay cliffs.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Scarborough Bluffs', event: ['a beach volleyball tournament', 'a shoreline cleanup day'], daily: ['a sunny weekend at the beach', 'a quiet morning by the lake'], where: 'on the beach at the Scarborough Bluffs, by the lifeguard chair', aed: 'there is one on the wall of the beach washrooms', aedSay: 'There’s one at the washrooms. I’ll run.',
  times: ['morning', 'day', 'evening'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['water', 'slope'], spots: {
    sand: s('on the sand', 'water heat sting sport', 'I was lying in the sun.'),
    edge: s('on wet sand at the edge of the lake, pulled out by others', 'drown dive water cold', 'I was in the water.'),
    cliff: s('at the foot of the cliff, among fallen clay', 'height nature fall', 'I was up on the slope taking a picture.'),
    rocks: s('beside the big stones of the breakwater', 'fall water nature sport', 'I was climbing along the rocks.'),
    path: s('on the path behind the beach', 'walk sport heat dog fall', 'I was out for a run.'),
    table: s('at a picnic table on the grass', 'food quiet heat sting', 'I was having a picnic.', 'bench'),
  } };
