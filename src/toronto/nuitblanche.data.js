// A downtown square between office towers: on ordinary evenings, and on the one night a year when it fills with giant works of light until sunrise.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Downtown square at night', event: ['an all-night outdoor art festival'], daily: ['an ordinary evening after work', 'a quiet night downtown'], where: 'in the square across from the old bank, downtown', aed: 'there is one in the lobby of the black tower, by the doors at the top of the steps', aedSay: 'The tower lobby has one, just inside. I’ll run.',
  times: ['night', 'evening'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['electric'], spots: {
    square: s('on the paving in the middle of the square', 'crowd walk fall drugs sport', 'I was looking up and walking backwards.'),
    crossing: s('on the crosswalk between the square and the old bank', 'walk fall drugs dog', 'I was crossing over to the bank.'),
    steps: s('at the foot of the stone steps of an office tower', 'stairs fall', 'I was coming down the steps.'),
    ring: s('on a long round bench in the square', 'quiet food drugs', 'I was having a rest.', 'bench'),
    scaffold: s('beside a scaffold tower, near a power box and its cables', 'height electric', 'I was up on the scaffold fixing a light.'),
    cafe: s('at a small table outside a café', 'food quiet heat', 'I was having a coffee.', 'chair'),
  } };
