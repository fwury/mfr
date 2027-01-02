// Chinatown: a wide avenue with streetcar tracks down the middle, and a side street behind a painted gate where the night market is held. The shops: see stores.js.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Chinatown', event: ['a summer night market', 'a lantern festival'], daily: ['an ordinary evening in Chinatown'], where: 'in Chinatown, on Spadina Avenue, by the big painted gate', aed: 'there is one in the pharmacy, two doors from the gate', aedSay: 'The pharmacy has one. I’ll run.',
  times: ['night', 'evening', 'day'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['electric'], spots: {
    gate: s('on the paving under the tall painted gate', 'walk fall crowd heat dog', 'I was looking up at the gate.'),
    market: s('on the pavement of the side street behind the gate, near a power box and its cables', 'crowd walk heat electric drugs', 'I was looking around the stalls.'),
    fruit: s('on the sidewalk in front of a fruit stand', 'walk food fall sting', 'I was buying fruit.'),
    noodles: s('at a small table outside a noodle shop', 'food quiet heat', 'I was having my dinner.', 'chair'),
    stop: s('on the bench in the streetcar shelter in the middle of the avenue', 'quiet walk drugs', 'I was waiting for the streetcar.', 'bench'),
    alley: s('in the alley behind the restaurants, by the kitchen doors', 'alley glass kitchen drugs', 'I was taking out the garbage.'),
  } };
