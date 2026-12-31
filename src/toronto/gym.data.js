// The gymnasium of a neighbourhood community centre in Scarborough, with its lobby and weight room.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Community centre gym', event: ['a basketball tournament', 'a seniors’ pickleball day', 'a blood donor clinic in the gym'], daily: ['drop-in basketball night', 'an evening at the community centre'], where: 'in the gymnasium of the community centre, by the bleachers', aed: 'there is one on the wall by the front desk', aedSay: 'There’s one at the front desk. I’ll get it.', times: ['indoor'], weathers: ['indoor'], hazards: ['electric'], spots: {
    court: s('on the basketball court, under the hoop', 'sport fall heat crowd', 'I was going up for a rebound.'),
    sideline: s('on the floor at the side of the court', 'sport fall crowd quiet', 'I had just come off the court.'),
    bleachers: s('at the foot of the bleachers', 'stairs fall crowd height', 'I was climbing down from my seat.'),
    bench: s('on the team bench', 'sport quiet heat', 'I was sitting out for a minute.', 'bench'),
    weights: s('on the rubber floor of the weight room, beside a bench press', 'sport crush machine fall', 'I was lifting weights.'),
    desk: s('on the lobby floor by the front desk', 'walk quiet food fall', 'I was signing in.'),
    ladder: s('at the foot of a ladder under the scoreboard', 'height electric', 'I was fixing the scoreboard.'),
  } };
