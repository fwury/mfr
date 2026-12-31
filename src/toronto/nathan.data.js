// Nathan Phillips Square: the plaza in front of City Hall. In summer the pool is water; the same place in winter is nathanrink.data.js.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Nathan Phillips Square', event: ['a street food festival', 'a summer concert in the square'], daily: ['an ordinary day downtown'], where: 'at Nathan Phillips Square, by the big TORONTO letters', aed: 'there is one on the wall of the snack bar, west of the pool', aedSay: 'The snack bar has one. I’ll run.',
  times: ['morning', 'day', 'evening', 'night'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['water', 'electric'], spots: {
    pool: s('on the paving at the edge of the reflecting pool', 'water walk heat fall sport', 'I was walking along the edge of the pool.'),
    letters: s('on the ground beside the big TORONTO letters', 'height walk crowd heat', 'I was climbing on the letters for a photo.'),
    stairs: s('at the foot of the concrete stairs to the raised walkway', 'stairs fall walk drugs', 'I was coming down the stairs.'),
    trucks: s('on the sidewalk by the food trucks, under the raised walkway', 'food heat walk dog', 'I was in line for food.'),
    stage: s('on the ground at the side of the stage', 'electric height crowd', 'I was working on the stage.'),
    bench: s('on a bench beside the pool', 'quiet heat food sting', 'I was sitting by the water.', 'bench'),
  } };
