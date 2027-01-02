// The Gerrard India Bazaar: a narrow street with streetcar tracks, sari shops, jewellers and sweet shops, and a painted side lot. The shops: see stores.js; the bazaar and its festival are real.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'the Gerrard India Bazaar', season: 'summer', lanes: { hazard: 'traffic', spots: ['tracks'] }, event: ['the Festival of South Asia'], daily: ['an ordinary day at the bazaar'], where: 'on Gerrard Street East in the India Bazaar, by the side lot with the peacock wall', aed: 'there is one in the dental office, across from the side lot', aedSay: 'The dental office has one. I’ll run.',
  times: ['day', 'evening', 'night'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['traffic', 'electric'], spots: {
    tracks: s('on the road beside the streetcar tracks', 'road crowd heat fall', 'I was crossing the street.'),
    saris: s('on the sidewalk outside a sari shop', 'walk fall quiet', 'I was looking at the saris in the window.'),
    sweets: s('on a chair outside a sweet shop', 'food quiet sting heat', 'I was having tea and sweets.', 'chair'),
    griddle: s('on the sidewalk beside the hot griddle at the window of a dosa kitchen', 'food heat kitchen walk', 'I was waiting for my lunch.'),
    stairs: s('at the foot of an outside staircase, in a lane between two shops', 'stairs fall alley drugs', 'I was coming down the stairs.'),
    power: s('in the side lot with the peacock wall, beside the power box', 'electric quiet heat', 'I was plugging something in.'),
  } };
