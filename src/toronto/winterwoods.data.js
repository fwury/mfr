// A ski trail through snowy firs at the edge of the city, with a frozen pond and a log warming cabin.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Winter woods, ski trail', cold: true, event: ['a cross-country ski loppet', 'a family snowshoe day'], daily: ['a morning ski in the woods', 'a winter walk to the warming cabin'], where: 'on the ski trail by the frozen pond, near the log warming cabin', aed: 'there is one inside the door of the warming cabin', aedSay: 'The cabin has one. I’ll be as quick as I can in this snow.', far: true,
  times: ['morning', 'day', 'evening'], weathers: ['clear', 'cloudy', 'snow'], hazards: ['fire'], spots: {
    trail: s('on the groomed ski trail, beside a pair of skis', 'sport fall cold snow nature', 'I was skiing.'),
    ice: s('on the frozen pond, on the part cleared for skating', 'ice skate sport fall cold', 'I was skating on the pond.'),
    bridge: s('on the icy footbridge over the creek', 'walk fall cold snow', 'I was crossing the bridge.'),
    porch: s('on the bench on the porch of the warming cabin', 'quiet cold food snow', 'I had stopped to warm up.', 'bench'),
    firepit: s('on a log bench beside the fire', 'fire quiet cold food', 'I was warming my hands.', 'bench'),
    woodpile: s('in the snow by the woodpile and chopping block', 'nature cold walk', 'I was splitting wood for the stove.'),
    drift: s('in deep snow at the bottom of a slope beside the trail', 'snow cold nature fall height', 'I went off the trail at the top of the hill.'),
  } };
