// A park under an expressway: skate ramps, a basketball half court and painted pillars.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Skate park under the bridge', event: ['a skateboard contest and street art day'], daily: ['an afternoon at the skate park', 'an evening under the bridge'], where: 'at the skate park under the expressway, by the bowl', aed: 'there is one on the wall of the park washroom', aedSay: 'The washroom building has one. I’ll run.', times: ['day', 'evening', 'night', 'morning'], weathers: ['clear', 'cloudy', 'rain'], hazards: [], spots: {
    ramp: s('at the bottom of the quarter pipe, beside a skateboard', 'skate sport fall height', 'I was dropping in on the ramp.'),
    rail: s('on the concrete by the handrail and steps', 'skate sport fall stairs', 'I was grinding the rail.'),
    bowl: s('on the flat floor of the shallow bowl', 'skate sport fall crowd', 'I was riding the bowl.'),
    court: s('on the painted basketball court', 'sport fall heat', 'I was playing three on three.'),
    bench: s('on the long bench by the murals', 'quiet drugs food heat', 'I was watching the skaters.', 'bench'),
    pillar: s('on the ground behind a painted pillar', 'alley drugs quiet glass', 'I was taking a break.'),
  } };
