// The Village: a main street of bars, cafés and small shops with rainbow crosswalks, on parade day and on ordinary evenings. The shops: see stores.js.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'The Village', event: ['the Pride parade', 'a Pride weekend street fair'], daily: ['an ordinary evening in the Village', 'a quiet weekend in the Village'], where: 'in the Village, on Church Street, by the rainbow crosswalks', aed: 'there is one beside the door of the community centre, across the little park', aedSay: 'The community centre has one. I’ll run.',
  times: ['evening', 'day', 'night', 'morning'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['electric'], spots: {
    crosswalk: s('on a rainbow crosswalk at the corner', 'walk fall heat crowd sport', 'I was crossing the street.'),
    flatbed: s('on the road beside a parked flatbed trailer with a generator', 'height electric crowd', 'I was setting up on the trailer.'),
    patio: s('at a table on the patio of a bar', 'food quiet heat sting drugs', 'I was having a drink with friends.', 'chair'),
    steps: s('at the foot of the stone steps of the community centre', 'stairs fall', 'I was coming down the steps.'),
    lane: s('in the narrow lane beside a bar, near the bins', 'alley glass drugs', 'I went round the side for some air.'),
    bench: s('on a bench in the little park in front of the community centre', 'quiet heat walk dog', 'I was resting in the shade.', 'bench'),
  } };
