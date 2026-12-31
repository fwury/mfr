// The Rouge valley in October: a marsh boardwalk, a river, a campsite and a wooded trail at the edge of the city.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Rouge valley, autumn', season: 'autumn', event: ['a guided fall colours hike', 'a charity trail run'], daily: ['a day hike in October', 'a weekend of camping'], where: 'on the Rouge valley trail, by the marsh boardwalk', aed: 'there is one at the campground office, up the hill', aedSay: 'The campground office has one. It’ll take me a while.', far: true,
  times: ['morning', 'day', 'evening'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['water', 'fire'], spots: {
    boardwalk: s('on the boardwalk over the marsh', 'walk fall nature quiet water', 'I was looking at the birds.'),
    river: s('on the stones at the edge of the river', 'water fall nature cold drown', 'I was crossing on the stones.'),
    trail: s('on the trail, on a carpet of leaves', 'walk nature sting heat sport dog', 'I was hiking.'),
    camp: s('on the ground between the tent and the campfire', 'fire nature food quiet fumes', 'I was making dinner on the fire.'),
    log: s('on a log beside the trail', 'nature quiet sport sting', 'I had stopped for a rest.', 'bench'),
    tree: s('at the foot of a big tree', 'height nature fall', 'I was up in the tree.'),
  } };
