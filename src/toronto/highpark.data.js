// High Park at the end of April: cherry trees in bloom along the path down to the pond.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'High Park, cherry blossoms', event: ['the cherry blossom weekend', 'a spring charity walk'], daily: ['a walk under the cherry trees', 'an early morning in the park'], where: 'in High Park, on the cherry blossom path above the pond', aed: 'there is one on the wall of the park café, at the top of the stone steps', aedSay: 'The café up the steps has one. I’ll run.',
  times: ['morning', 'day', 'evening'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['water'], spots: {
    path: s('on the path under the cherry trees', 'walk crowd sport dog fall', 'I was out for a walk to see the blossoms.'),
    pond: s('on the grass at the edge of the pond, pulled out by others', 'drown water cold nature', 'I was reaching out for a photo and went in.'),
    bridge: s('on the wooden footbridge over the creek', 'walk fall quiet sport', 'I was crossing the bridge.'),
    lawn: s('on a picnic blanket on the lawn', 'food sting heat quiet', 'I was having a picnic.'),
    bench: s('on a bench facing the pond', 'quiet food walk sting', 'I was resting my legs.', 'bench'),
    steps: s('at the foot of the stone steps', 'stairs fall', 'I was coming down the steps.'),
    tree: s('on the grass under a cherry tree', 'height nature fall', 'I was up in the tree, taking a picture.'),
    cart: s('beside the lemonade cart at the top of the hill', 'food crowd heat walk', 'I was in line for a lemonade.'),
  } };
