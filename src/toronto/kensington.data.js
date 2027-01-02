// Kensington Market: a narrow street of painted Victorian houses turned into shops, with fruit and old clothes out on the sidewalk. The shops: see stores.js.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Kensington Market', event: ['a car-free Sunday street party', 'a winter solstice parade'], daily: ['a busy Saturday in the market', 'an ordinary day in the market'], where: 'in Kensington Market, by the old car with a garden growing out of it', aed: 'there is one at the community centre, past the café', aedSay: 'The community centre has one. I’ll run.',
  times: ['morning', 'day', 'evening', 'night'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['electric'], spots: {
    produce: s('on the sidewalk in front of a fruit stand', 'walk food fall crowd heat', 'I was buying fruit.'),
    garden: s('on the ground beside an old car that has been turned into a flower garden', 'sting walk heat quiet', 'I was looking at the garden car.'),
    racks: s('on the sidewalk between racks of second-hand clothes', 'walk crowd fall drugs', 'I was going through the coats.'),
    steps: s('at the foot of the wooden steps of a second-hand shop', 'stairs fall dog', 'I was coming down the steps.'),
    bench: s('on a bench outside the café', 'food quiet heat', 'I was having a coffee.', 'bench'),
    ladder: s('at the foot of a ladder, under a shop sign being wired', 'height electric', 'I was up the ladder wiring the sign.'),
  } };
