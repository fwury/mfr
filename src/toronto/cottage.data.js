// A cottage on a lake north of the city in early fall: granite, white pines, a dock and a canoe. Help is a long way off.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Lake cottage', event: ['a lake association regatta'], daily: ['a long weekend at the cottage', 'closing up the cottage for the season'], where: 'at the cottage on Loon Lake, two hours north of the city, at the end of Pine Point Road', aed: 'there is one in the boathouse, kept there for the whole lake', aedSay: 'There’s one in the boathouse, for the whole lake. I’ll run.', far: true,
  times: ['morning', 'day', 'evening', 'night'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['water', 'fire'], spots: {
    dock: s('on the end of the dock, pulled out of the lake by others', 'drown dive water cold', 'I dived off the dock.'),
    canoe: s('on the smooth rock at the edge of the lake, beside a canoe', 'fall water nature sport', 'I was pulling up the canoe.'),
    firepit: s('on a bench beside the campfire', 'fire quiet food drugs', 'I was sitting by the fire.', 'bench'),
    deck: s('on the cottage deck beside the barbecue', 'fire food heat quiet', 'I was cooking on the barbecue.'),
    steps: s('at the foot of the deck steps', 'stairs fall', 'I was carrying a tray down the steps.'),
    ladder: s('on the ground at the foot of a ladder leaning on the cottage roof', 'height', 'I was cleaning out the eavestrough.'),
    pines: s('on the pine needles beside the path to the woodpile', 'nature sting walk quiet', 'I was going for firewood.'),
  } };
