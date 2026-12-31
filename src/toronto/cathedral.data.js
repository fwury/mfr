// A Gothic church of the 1850s in buff brick and stone, of the kind that stands all over old Toronto. It isn't any one of them, and has no real congregation's name.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Old stone church', event: ['a choir concert in an old church', 'a wedding in an old church'], daily: ['a visit to an old church, open to everyone', 'a community soup lunch in an old church'], where: 'inside the old brick church, in the nave', aed: 'there is one on the wall just inside the front doors', aedSay: 'I saw one just inside the front doors. I’ll run.',
  times: ['morning', 'day', 'evening', 'night'], weathers: ['indoor'], hazards: [], spots: {
    pew: s('in the front pew', 'quiet crowd', 'I was sitting in the pew.', 'bench'),
    aisle: s('on the tiled floor in the centre aisle, between the pews', 'walk crowd fall quiet', 'I was walking up the aisle.'),
    steps: s('at the foot of the stone steps up to the choir', 'stairs fall crowd', 'I was coming down the steps.'),
    candles: s('on the stone floor of the side aisle, by the candles', 'quiet walk', 'I was lighting a candle.'),
    loft: s('at the foot of the wooden stairs from the organ loft', 'stairs fall height', 'I was coming down from the organ loft.'),
    tea: s('at a small table at the back of the church, by the tea urn', 'food quiet', 'I was having soup and a sandwich.', 'chair'),
  } };
