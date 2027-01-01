// On board a streetcar stopped at a raised platform in the middle of a busy avenue.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'On the streetcar', event: ['a packed ride to the ball game', 'crowds heading home from the street festival'], daily: ['the morning rush on the streetcar', 'a late ride home on the streetcar'], where: 'on a streetcar stopped at the platform, by the middle doors', aed: 'there is one in the library across from the stop', aedSay: 'The library across from the stop has one. I’ll run.',
  times: ['morning', 'day', 'evening', 'night'], weathers: ['clear', 'cloudy', 'rain', 'snow'], hazards: [], helpers: 1, spots: {
    doors: s('on the floor of the streetcar, by the middle doors', 'walk crowd fall heat', 'I was standing, and it braked hard.'),
    seat: s('on a side bench in the streetcar, near the back', 'quiet crowd walk', 'I was on my way to work.', 'bench'),
    front: s('on the streetcar floor near the front, by the fare machine', 'crowd crush quiet', 'I got squeezed when everyone moved to the door.'),
    pole: s('on the floor at the back of the streetcar, beside a spilled bag of groceries', 'food glass fall quiet', 'I was holding the pole with one hand.'),
    platform: s('on the platform beside the open doors', 'fall walk cold heat', 'I was stepping off the streetcar.'),
    shelter: s('on the bench in the platform shelter', 'quiet cold heat walk', 'I was waiting for the streetcar.', 'bench'),
  } };
