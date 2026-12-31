// The late-summer exhibition grounds: the big entrance gate, the midway, the food building. Rides, booths and names are made up; the gate follows the real one's shape.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Exhibition grounds', event: ['the late-summer exhibition', 'closing weekend at the exhibition'], daily: ['the day before the exhibition opens'], where: 'at the exhibition grounds, by the fountain inside the big entrance gate', aed: 'there is one beside the main doors of the food building', aedSay: 'The food building has one. I’ll run.',
  times: ['night', 'day', 'evening', 'morning'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['electric'], spots: {
    gate: s('on the paving under the big entrance gate', 'walk fall heat crowd', 'I was coming in through the gate.'),
    fountain: s('on the paving beside the fountain', 'water walk heat fall', 'I was walking past the fountain.'),
    midway: s('on the ground in front of the game booths on the midway', 'crowd walk heat sting drugs food', 'I was playing one of the games.'),
    swings: s('at the foot of the metal steps of the swing ride', 'stairs height fall crowd', 'I was coming off the ride.'),
    tables: s('at a picnic table outside the food building', 'food quiet heat sting', 'I was eating.', 'bench'),
    generator: s('behind the booths beside a generator and its cables', 'electric quiet drugs', 'I was working on the power.'),
  } };
