// The Distillery District in December: brick lanes between Victorian warehouses, strung with lights, with a winter market.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Distillery District, winter', cold: true, event: ['the Christmas market in the Distillery District'], daily: ['a snowy evening in the old distillery lanes'], where: 'in the Distillery District, by the big lit tree', aed: 'there is one inside the door of the old stone mill', aedSay: 'The mill building has one. I’ll run.', times: ['evening', 'night', 'day'], weathers: ['clear', 'snow', 'cloudy'], hazards: ['fire', 'electric'], spots: {
    lane: s('on the icy bricks of the lane', 'fall walk cold snow crowd', 'I was walking down the lane.'),
    tree: s('at the foot of the big lit tree', 'crowd walk cold snow height electric', 'I was taking a picture of the tree.'),
    stalls: s('in the snow in front of a market hut', 'food crowd cold snow', 'I was in line for hot cider.'),
    firepit: s('on a bench by the fire pit', 'fire quiet cold food snow', 'I was warming up.', 'bench'),
    steps: s('at the foot of the stone steps of the old mill', 'stairs fall cold snow', 'I was coming down the steps.'),
    truck: s('beside the old red truck under the lights', 'crush fall cold snow walk', 'I was climbing onto the truck for a photo.'),
  } };
