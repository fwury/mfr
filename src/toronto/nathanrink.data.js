// Nathan Phillips Square in winter: the pool is a skating rink under the lit arches.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'City Hall skating rink', cold: true, event: ['a winter skating party', 'a holiday tree lighting'], daily: ['a public skate'], where: 'at the skating rink in Nathan Phillips Square, by the big TORONTO letters', aed: 'there is one on the wall of the skate rental, west of the rink', aedSay: 'The skate rental has one. I’ll go.',
  times: ['day', 'evening', 'night'], weathers: ['clear', 'cloudy', 'snow'], hazards: ['electric'], spots: {
    rink: s('on the ice, out in the middle of the rink', 'ice skate sport fall cold', 'I was skating.'),
    bench: s('on a bench beside the rink', 'quiet cold sport snow food', 'I was taking my skates off.', 'bench'),
    stairs: s('at the foot of the icy stairs to the raised walkway', 'stairs fall cold snow', 'I was coming down the stairs.'),
    trucks: s('on the sidewalk by the food trucks, under the raised walkway', 'food cold snow walk', 'I was in line for hot chocolate.'),
    tree: s('on the ground beside the big lit tree', 'electric crowd walk cold snow', 'I was looking at the lights.'),
  } };
