// The old downtown railway station: a tiled, vaulted waiting hall and the ramp down to the trains. Smaller and older than the Great Hall, and not any one real station. The railway, its trains and its notices are made up.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Old railway station', event: ['a railway heritage day at the old station', 'a send-off for the first train of the summer'], daily: ['a weekday morning at the old station', 'the start of a long weekend at the old station'], where: 'in the vaulted waiting hall of the old railway station', aed: 'there is one on the wall beside the street doors', aedSay: 'There’s one by the street doors. I’ll run.',
  times: ['morning', 'day', 'evening', 'night'], weathers: ['indoor'], hazards: [], spots: {
    clock: s('on the tiled floor in the middle of the waiting hall', 'walk crowd quiet fall food', 'I was looking up at the clock.'),
    bench: s('on one of the long wooden waiting benches', 'quiet walk food', 'I was waiting for my train.', 'bench'),
    tickets: s('on the floor in front of the ticket counters', 'walk crowd quiet', 'I was in line for a ticket.'),
    cafe: s('at a small table by the station café', 'food quiet', 'I was having a sandwich.', 'chair'),
    ramp: s('at the bottom of the long ramp down to the platform', 'fall walk crowd', 'I was hurrying down the ramp for my train.'),
    platform: s('on the platform, beside a train standing with its doors open', 'walk fall cold crowd', 'I was getting off the train.'),
  } };
