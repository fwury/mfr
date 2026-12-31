// The dinosaur hall of a big museum, in a modern wing of slanting white walls and sharp windows built against the old brick building. Inspired by the real one on Bloor Street; the labels and events are made up.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Museum dinosaur hall', event: ['a late-night opening at the museum', 'a fossil weekend at the museum'], daily: ['a Saturday at the museum', 'a quiet weekday at the museum'], where: 'at the museum, in the dinosaur hall', aed: 'there is one on the old brick wall, by the information desk', aedSay: 'There’s one by the information desk. I’ll get it.',
  times: ['morning', 'day', 'evening', 'night'], weathers: ['indoor'], hazards: [], spots: {
    rex: s('on the floor in front of the big meat-eater’s skeleton', 'walk crowd quiet fall', 'I was looking up at the skeleton.'),
    bench: s('on a bench facing the long-necked skeleton', 'quiet walk crowd', 'I was sitting looking at the skeleton.', 'bench'),
    steps: s('at the foot of the steps down from the fossil cases', 'stairs fall crowd', 'I was coming down the steps.'),
    glass: s('on the floor beside a display case with a broken pane', 'glass walk fall', 'I bumped into the glass case.'),
    ladder: s('at the foot of a tall ladder, where a skeleton was being dusted', 'height fall', 'I was up the ladder, dusting the bones.'),
    desk: s('on the floor by the information desk', 'walk quiet crowd food', 'I was getting a map.'),
  } };
