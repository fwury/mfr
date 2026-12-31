// A domed baseball park downtown. The roof is open under a clear sky and closed when it's cloudy. Teams and sponsors are made up.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Domed ballpark', event: ['a big league baseball game', 'a charity softball night'], daily: ['a public tour of the ballpark'], where: 'at the domed ballpark, on the third base side, section 115', aed: 'there is one on the wall of the main concourse, beside the food counters', aedSay: 'There’s one up on the concourse. I’ll run.',
  times: ['day', 'night', 'evening'], weathers: ['clear', 'cloudy'], hazards: [], spots: {
    base: s('on the field, on the turf beside third base', 'sport heat fall', 'I was sliding into third.'),
    track: s('on the warning track, at the foot of the padded wall', 'sport fall height', 'I was running back for the ball.'),
    dugout: s('on the bench in the dugout, a few steps below the field', 'quiet sport heat', 'I’d just come off the field.', 'bench'),
    concourse: s('on the floor of the main concourse, near the food counters', 'food crowd walk drugs', 'I was in line for a hot dog.'),
    table: s('at a table on the concourse, looking out over the field', 'food quiet heat', 'I was eating and watching the game.', 'bench'),
    upper: s('on the walkway of the upper deck, at the foot of the steps between the seats', 'stairs fall height crowd', 'I was coming down from my seat.'),
  } };
