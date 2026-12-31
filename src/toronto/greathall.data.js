// The great hall of a big railway station, after Union Station's. Its proportions are the real ones; the shops, signs and trains are made up.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Great Hall, railway station', event: ['a holiday market in the station', 'a marathon expo in the station'], daily: ['a travel day at the station', 'a long weekend, with every train full'], where: 'in the Great Hall of the railway station, near the big clock', aed: 'there is one on the wall by the archway to the trains', aedSay: 'There’s one by the archway to the trains. I’ll run.', times: ['morning', 'day', 'evening', 'night'], weathers: ['indoor'], hazards: ['electric'], spots: {
    clock: s('on the marble floor by the information desk and the big clock', 'walk crowd quiet fall', 'I was looking at the departures board.'),
    stairs: s('at the foot of the marble stairs down from the Great Hall', 'stairs fall crowd', 'I was hurrying down for my train.'),
    bench: s('on one of the long wooden benches', 'quiet walk food', 'I was waiting for my train.', 'bench'),
    cafe: s('at a café table by the coffee stand', 'food quiet crowd', 'I was having something to eat.', 'chair'),
    luggage: s('on the floor beside a loaded baggage cart', 'crush fall walk', 'I was moving the baggage cart.'),
    ladder: s('at the foot of a tall ladder, where decorations were being put up', 'height electric', 'I was up the ladder with the lights.') },
};
