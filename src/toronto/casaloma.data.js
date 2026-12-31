// Casa Loma, the castle on the hill above Davenport: its great hall, its conservatory under a glass dome, and the terrace with the fountain. Drawn from its general shape; the plan is simplified so that the three can be walked between.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Casa Loma', event: ['a wedding at Casa Loma', 'the winter lights at Casa Loma'], daily: ['a day of tours at Casa Loma', 'a holiday Monday at Casa Loma'], where: 'at Casa Loma, on the main floor', aed: 'there is one in the great hall, beside the front door', aedSay: 'There’s one in the great hall, by the front door. I’ll run.',
  times: ['morning', 'day', 'evening', 'night'], weathers: ['indoor'], hazards: [], spots: {
    hall: s('on the wooden floor in the middle of the great hall', 'walk crowd quiet fall', 'I was looking up at the ceiling.'),
    stairs: s('at the foot of the oak staircase in the great hall', 'stairs fall crowd', 'I was coming down the stairs.'),
    conservatory: s('on the marble floor of the conservatory, under the glass dome', 'walk quiet fall heat', 'I was looking at the plants.'),
    bench: s('on a bench in the conservatory, among the palms', 'quiet food', 'I was having a rest.', 'bench'),
    steps: s('at the foot of the stone steps down to the terrace', 'stairs fall crowd', 'I was going out to see the garden.'),
    fountain: s('on the stone terrace beside the fountain', 'walk crowd fall sting', 'I was taking a picture of the fountain.'),
  } };
