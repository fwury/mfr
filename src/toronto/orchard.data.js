// A pick-your-own apple orchard and farm in September, west of the city.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Apple orchard', event: ['a harvest festival', 'a charity apple-picking day'], daily: ['a day of apple picking', 'a stop at the farm shop on the way home'], where: 'at the apple orchard, between the farm shop and the first row of trees', aed: 'there is one on the porch of the farm shop', aedSay: 'The farm shop has one on the porch. I’ll run.',
  times: ['morning', 'day', 'evening'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['machine'], spots: {
    ladder: s('on the grass at the foot of a picking ladder', 'height nature sting', 'I was up the ladder, reaching for the top apples.'),
    row: s('in the long grass between two rows of apple trees', 'walk sport heat nature sting fall', 'I was picking apples.'),
    wagon: s('on the ground behind the running tractor', 'machine crush farm', 'I was hitching up the wagon.'),
    pumpkins: s('among the pumpkins beside the yard', 'walk fall crowd heat', 'I was lifting a big pumpkin.'),
    crates: s('on the gravel beside the stacked apple bins', 'farm walk dog glass', 'I was sorting the bins.'),
    porch: s('on the bench on the porch of the farm shop', 'quiet food crowd', 'I was eating a cider doughnut.', 'bench'),
    table: s('at a picnic table under the maple', 'food quiet heat sting', 'We were having a picnic.', 'bench'),
  } };
