// DRAFT, never built or looked at: not registered in ../data.js, so the game does not use it.
// A block of Queen Street West: streetcar tracks, brick storefronts, and the painted lane behind them. The shops are made up.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Queen Street West', lanes: { hazard: 'traffic', spots: ['road'] }, event: ['a street festival with the road closed'], daily: ['an ordinary day on Queen West'], where: 'on Queen Street West, outside Magpie Books, by the streetcar stop', aed: 'there is one in the pharmacy, just past the shelter', aedSay: 'The pharmacy has one. I’ll run.',
  times: ['morning', 'day', 'evening', 'night'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['traffic'], spots: {
    road: s('lying or sitting on the road beside the streetcar tracks, in front of a stopped streetcar', 'road', 'I was crossing to the streetcar.'),
    sidewalk: s('on the sidewalk outside the bookshop', 'walk fall heat dog', 'I was looking in the shop windows.'),
    shelter: s('on the bench in the streetcar shelter', 'quiet walk drugs', 'I was waiting for the streetcar.', 'bench'),
    patio: s('at a table on the café patio', 'food quiet heat sting', 'I was having lunch.', 'chair'),
    alley: s('in the graffiti lane behind the shops, beside the bins', 'alley glass drugs', 'I was taking pictures of the murals.'),
    escape: s('on the ground at the foot of a fire escape in the lane', 'height', 'I was climbing down the fire escape.'),
  } };
