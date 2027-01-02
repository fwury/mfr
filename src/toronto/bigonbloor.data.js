// BIG on Bloor: a west-end arts festival, with the street closed to cars, painted from curb to curb and hung with umbrellas. The shops: see stores.js. The art is made up.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Bloor Street West', season: 'summer', lanes: { hazard: 'traffic', spots: ['mural'] }, event: ['the BIG on Bloor festival'], daily: ['an ordinary day on Bloor Street West'], where: 'on Bloor Street West near Dufferin, by the big mural of the heron', aed: 'there is one in the community space beside the mural', aedSay: 'The community space has one. I’ll run.',
  times: ['day', 'evening', 'morning'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['traffic'], spots: {
    mural: s('on the road, in the middle of the street', 'road crowd heat walk sport', 'I was crossing the street.'),
    ladder: s('at the foot of a ladder, below the mural of the heron', 'height fall', 'I was up the ladder, painting.'),
    bikes: s('on the sidewalk beside the bike racks', 'fall sport walk heat food', 'My wheel slipped and I came off my bike.'),
    cafe: s('at a small table outside a café', 'food quiet heat sting', 'I was having a coffee.', 'chair'),
    bench: s('on a bench outside the community space', 'quiet walk heat dog', 'I had sat down for a rest.', 'bench'),
    truck: s('on the curb lane beside a delivery truck', 'crush walk quiet', 'I was unloading the truck.'),
  } };
