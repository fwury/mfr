// A departures hall and one gate of a big airport terminal, with a jet parked outside the window. The airlines, flights and shops are made up.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Airport departures', event: ['the holiday travel rush at the airport', 'a send-off for a team of athletes at the airport'], daily: ['an ordinary travel day at the airport', 'a day of delayed flights at the airport'], where: 'at the airport, on the departures level', aed: 'there is one on the wall beside security', aedSay: 'I saw one on the wall by security. I’ll run.',
  times: ['morning', 'day', 'evening', 'night'], weathers: ['indoor'], hazards: [], spots: {
    checkin: s('on the floor in front of the check-in desks, beside a heavy suitcase', 'crush crowd walk', 'I was lifting my suitcase onto the scale.'),
    security: s('on the floor just past the security lanes', 'quiet crowd walk', 'I was putting my shoes back on after security.'),
    gate: s('in a row of seats at the gate', 'quiet food crowd', 'I was waiting to board.', 'chair'),
    window: s('on the carpet by the big windows, looking out at the plane', 'walk quiet fall food', 'I was watching the planes.'),
    walkway: s('on the floor at the end of a moving walkway that is closed for repairs', 'fall walk', 'I was hurrying to my gate.'),
    cafe: s('at a small table by the coffee bar', 'food quiet', 'I was having something to eat.', 'chair'),
  } };
