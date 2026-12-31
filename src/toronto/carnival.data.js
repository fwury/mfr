// The Caribbean carnival parade on the wide road beside the lake, at the height of summer. The bands and stalls are made up.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Carnival by the lake', event: ['the Caribbean carnival parade'], daily: null, where: 'on Lake Shore Boulevard, on the parade route, across from the bleachers', aed: 'there is one in the first aid tent at the west end', aedSay: 'The first aid tent has one. I’ll run.',
  times: ['day', 'morning', 'evening'], weathers: ['clear', 'cloudy'], hazards: ['electric'], spots: {
    route: s('on the road in the middle of the parade route, between two huge costumes on wheels', 'heat sport crowd walk fall', 'I was dancing with my band.'),
    truck: s('on the road beside a stopped sound truck and its generator', 'electric height crowd', 'I was working on the sound truck.'),
    stands: s('on the grass at the foot of the bleachers', 'stairs fall height crowd', 'I was climbing down from my seat.'),
    food: s('at a picnic table by the food stalls', 'food quiet heat sting', 'I was having some lunch.', 'bench'),
    shade: s('on the grass in the shade of a tree, near the water station', 'heat quiet drugs walk', 'I’d gone to get out of the sun.'),
    path: s('on the path along the lake, by the big stones at the edge of the water', 'water walk sport dog heat', 'I was walking by the water.'),
  } };
