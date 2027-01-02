// Greektown on the Danforth: a wide avenue of tavernas and bakeries, with a small park round a fountain and a domed church up a side street. The shops: see stores.js; the festival is real.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Greektown on the Danforth', season: 'summer', lanes: { hazard: 'traffic', spots: ['road'] }, event: ['Taste of the Danforth'], daily: ['an ordinary day on the Danforth'], where: 'on Danforth Avenue in Greektown, by the little park with the fountain', aed: 'there is one in the pharmacy, beside the little park', aedSay: 'The pharmacy has one. I’ll run.',
  times: ['day', 'evening', 'night'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['traffic'], spots: {
    road: s('on the road by the curb, across from the little park', 'road crowd heat', 'I was crossing the avenue.'),
    bakery: s('on the sidewalk outside a bakery', 'walk food fall dog', 'I was going to the bakery.'),
    patio: s('at a table on the patio of a taverna', 'food quiet heat sting', 'I was having lunch.', 'chair'),
    park: s('on a bench beside the fountain in the little park', 'quiet heat walk', 'I was sitting by the fountain.', 'bench'),
    steps: s('at the foot of the church steps, up a side street', 'stairs fall', 'I was coming down the steps.'),
    lane: s('in the side street, beside a charcoal grill and a kitchen door', 'food heat kitchen glass', 'I was helping at the grill.'),
  } };
