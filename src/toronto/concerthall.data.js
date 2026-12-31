// A round concert hall from the 1980s, with seats on every side of the stage and a curved glass lobby. The shape is inspired by the real one on Simcoe Street; the name, programmes and posters are made up.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Round concert hall', event: ['an orchestra concert, at intermission', 'a community choir festival, between performances'], daily: ['a guided tour of the concert hall', 'a day of setting up the stage at the concert hall'], where: 'inside the concert hall, on the ground floor', aed: 'there is one in the lobby, beside the coat check', aedSay: 'There’s one out in the lobby, by the coat check. I’ll run.',
  times: ['day', 'evening', 'night'], weathers: ['indoor'], hazards: [], spots: {
    seat: s('in a seat in the front row', 'quiet crowd', 'I was sitting in my seat.', 'chair'),
    aisle: s('at the bottom of the carpeted steps of the aisle', 'stairs fall crowd', 'I was coming down the aisle to my seat.'),
    edge: s('on the floor below the edge of the stage', 'height fall', 'I was up on the stage, near the edge.'),
    stage: s('on the wooden stage, among the chairs and music stands', 'quiet walk fall', 'I was on the stage.'),
    lobby: s('on the lobby floor, near the refreshment bar', 'food crowd walk quiet', 'I was in line for a drink.'),
    window: s('on a long bench in the lobby, by the curved windows', 'quiet walk food', 'I was sitting looking out at the city.', 'bench'),
  } };
