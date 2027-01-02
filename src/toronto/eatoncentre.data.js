// The Eaton Centre: a street of shops under a long arched glass roof, with galleries up both sides, a fountain, and a flock of geese hanging in the air. The shops are real names in plain lettering, without logos, and the geese are our own design.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Eaton Centre', event: ['the holiday season at the Eaton Centre', 'Boxing Day at the Eaton Centre'], daily: ['a day of shopping at the Eaton Centre', 'a rainy Saturday at the Eaton Centre'], where: 'at the Eaton Centre, on the ground level of the galleria', aed: 'there is one on the wall by the street doors', aedSay: 'There’s one by the street doors. I’ll run.',
  times: ['morning', 'day', 'evening', 'night'], weathers: ['indoor'], hazards: [], spots: {
    fountain: s('on the bench round the fountain', 'quiet food crowd', 'I was having a rest from shopping.', 'bench'),
    escalator: s('at the foot of the escalator', 'stairs fall crowd', 'I was coming down the escalator.'),
    geese: s('on the floor in the middle of the galleria, under the hanging geese', 'walk crowd quiet fall food', 'I was looking up at the geese.'),
    shop: s('on the floor outside a clothes shop, among dropped shopping bags', 'walk crowd fall', 'I was coming out of the shop.'),
    cafe: s('at a small table by the coffee kiosk', 'food quiet', 'I was having a coffee and a muffin.', 'chair'),
    elevator: s('on the floor in front of the glass elevator', 'quiet walk fall', 'I was waiting for the elevator.'),
  } };
