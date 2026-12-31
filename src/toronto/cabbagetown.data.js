// Cabbagetown in September: Victorian bay-and-gable row houses on a street of old maples, where it meets the shops on Parliament Street.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Cabbagetown', event: ['the Cabbagetown Festival', 'the Cabbagetown Festival parade'], daily: ['an ordinary day in Cabbagetown', 'a Saturday of yard sales in Cabbagetown'], where: 'in Cabbagetown, on Carlton Street, a few doors from Parliament Street', aed: 'there is one inside the door of the corner café on Parliament', aedSay: 'The corner café has one. I’ll run.',
  times: ['morning', 'day', 'evening'], weathers: ['clear', 'cloudy', 'rain'], hazards: [], spots: {
    sidewalk: s('on the sidewalk under an old maple tree', 'walk fall heat dog food', 'I was out for a walk, looking at the houses.'),
    sale: s('on a front lawn beside a yard sale table', 'crowd heat glass fall', 'I was looking through the yard sale.'),
    steps: s('at the foot of the front steps of a brick house', 'stairs fall', 'I was coming down the front steps.'),
    porch: s('on the bench on a front porch', 'quiet food heat sting', 'I was sitting out on my porch.', 'bench'),
    ladder: s('in a front garden at the foot of a ladder', 'height sting', 'I was painting the trim up there.'),
    street: s('on the pavement in the middle of Carlton Street', 'walk crowd sport heat fall', 'I was crossing over to the other side.'),
    cafe: s('at a table outside the corner café', 'food quiet sting', 'I was having a coffee.', 'chair'),
  } };
