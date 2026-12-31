// A food court in the underground walkways downtown, at lunch hour.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Underground food court', event: ['a lunar new year performance in the food court'], daily: ['the lunch rush under the office towers', 'a rainy day in the underground walkways'], where: 'in the food court under the bank towers, near the escalators', aed: 'there is one on the pillar by the escalators', aedSay: 'There’s one by the escalators. I’ll run.', times: ['indoor'], weathers: ['indoor'], hazards: [], spots: {
    table: s('at a table in the middle of the food court', 'food quiet crowd', 'I was having lunch.', 'chair'),
    queue: s('on the floor in front of the noodle counter', 'food walk crowd heat fall', 'I was in line for lunch.'),
    escalator: s('at the foot of the escalators', 'stairs fall crowd walk', 'I was coming down the escalator.'),
    walkway: s('on the shiny floor of the walkway, by a wet floor sign', 'walk fall quiet', 'I was hurrying to a meeting.'),
    planter: s('on the bench around the big planter', 'quiet walk food', 'I was waiting for a friend.', 'bench'),
    trays: s('on the floor beside the tray and garbage station', 'fall food glass walk', 'I was putting my tray away.'),
  } };
