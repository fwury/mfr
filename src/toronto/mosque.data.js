// A mosque in the city: a carpeted prayer hall under a dome, the washing room beside it and the entrance with its shoe shelves. No real mosque, and no writing from scripture: the bands are patterns.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Mosque', event: ['a community meal at sunset', 'an open house at the mosque'], daily: ['an ordinary afternoon at the mosque', 'a busy Friday at the mosque'], where: 'in the prayer hall of the mosque, under the dome', aed: 'there is one in the entrance, above the shoe shelves', aedSay: 'There’s one in the entrance, by the shoes. I’ll run.',
  times: ['day', 'evening', 'morning', 'night'], weathers: ['indoor'], hazards: [], spots: {
    hall: s('on the carpet of the prayer hall', 'quiet walk crowd heat', 'I had just stood up after praying.'),
    chair: s('on one of the chairs along the back of the prayer hall', 'quiet walk', 'I was sitting down for the prayer.', 'chair'),
    washing: s('on the wet tiles of the washing room', 'fall walk quiet', 'I was washing before the prayer.'),
    shoes: s('in the entrance, by the shoe shelves', 'walk fall crowd', 'I was putting my shoes on.'),
    stairs: s('at the foot of the stairs from the gallery', 'stairs fall crowd', 'I was coming down from the gallery.'),
    meal: s('beside the long cloth laid out for the meal', 'food crowd quiet', 'I was sitting on the floor, eating.'),
  } };
