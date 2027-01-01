// An open-air soccer stadium near the lake: the side of the pitch, the stand above it and the concourse underneath. Teams and sponsors are made up.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Lakeside stadium', event: ['an international soccer match', 'a summer soccer tournament'], daily: ['a public training session'], where: 'at the lakeside stadium, on the main stand side, by the players’ tunnel', aed: 'there is one on the concourse wall, just inside the tunnel', aedSay: 'There’s one on the concourse. I’ll run.',
  times: ['day', 'night', 'evening'], weathers: ['clear', 'cloudy', 'rain'], hazards: [], spots: {
    touchline: s('on the grass just inside the touchline, in front of the team benches', 'sport heat fall', 'I was running for the ball.'),
    goal: s('on the grass beside a goalpost', 'sport fall heat', 'I went up for a header.'),
    dugout: s('on the bench in a team dugout', 'quiet sport heat', 'I’d just been taken off.', 'bench'),
    stairs: s('at the foot of the stairs up into the stand', 'stairs fall height', 'I was coming down to the front.'),
    platform: s('on the walkway halfway up the stand, behind the rows of seats', 'crowd heat quiet drugs food', 'I was watching the match.'),
    concourse: s('on the concourse floor, by the snack counter', 'food crowd walk drugs', 'I was getting something to eat.'),
  } };
