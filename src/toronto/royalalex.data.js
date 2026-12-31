// The Royal Alexandra Theatre on King Street: a small, gilded theatre of 1907 with two horseshoe balconies held up without pillars, boxes, a painted ceiling and a marble lobby. Drawn from its general look; the show, its set, the posters and the paintings are made up.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Royal Alexandra Theatre', event: ['a musical at the Royal Alexandra Theatre, at intermission', 'an opening night at the Royal Alexandra Theatre, before the curtain'], daily: ['a rehearsal at the Royal Alexandra Theatre', 'a backstage tour of the Royal Alexandra Theatre'], where: 'at the Royal Alexandra Theatre, on the orchestra level', aed: 'there is one in the lobby, beside the box office', aedSay: 'There’s one in the lobby, by the box office. I’ll run.',
  times: ['day', 'evening', 'night'], weathers: ['indoor'], hazards: [], spots: {
    seat: s('in a red seat in the front row', 'quiet crowd', 'I was sitting in my seat.', 'chair'),
    aisle: s('on the carpet at the front of the aisle, below the stage', 'walk crowd fall', 'I was going back to my seat.'),
    stage: s('on the stage, in the middle of the set', 'quiet walk fall', 'I was up on the stage.'),
    stairs: s('at the foot of the marble stairs in the lobby', 'stairs fall crowd', 'I was coming down from the balcony.'),
    lobby: s('on the marble floor of the lobby, under the chandelier', 'walk crowd quiet fall', 'I was waiting for my friend.'),
    bar: s('on the lobby floor in front of the bar', 'food crowd quiet', 'I was in line for a drink.'),
  } };
