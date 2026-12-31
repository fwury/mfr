// A big downtown aquarium: a glass tunnel under a shark tank, a tall tank with a viewing floor, jellyfish, and a touch pool.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Aquarium', event: ['a Friday night concert at the aquarium', 'a school sleepover at the aquarium'], daily: ['a rainy Saturday at the aquarium', 'a school trip to the aquarium'], where: 'at the aquarium by the tower, in front of the big reef tank', aed: 'there is one by the way out, beside the touch pool', aedSay: 'There’s one by the way out, near the touch pool. I’ll run.',
  times: ['indoor'], weathers: ['indoor'], hazards: [], spots: {
    reef: s('on the carpet in front of the big reef tank', 'crowd quiet walk heat', 'I was watching the fish.'),
    tunnel: s('in the glass tunnel under the sharks', 'walk crowd fall quiet', 'I was looking up at the sharks.'),
    bench: s('on the long bench facing the reef tank', 'quiet food walk', 'I was sitting watching the fish.', 'bench'),
    touch: s('on the wet floor beside the touch pool', 'water fall sting crowd', 'I had my hand in the water, touching the rays.'),
    jelly: s('on the floor by the jellyfish columns', 'walk quiet fall', 'I was taking a picture of the jellyfish.'),
    steps: s('at the foot of the wide steps beside the reef tank', 'stairs fall crowd', 'I was coming down the steps.'),
  } };
