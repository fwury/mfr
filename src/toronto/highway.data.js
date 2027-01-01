// The shoulder of a big highway across the city in winter, just after a van and a car have collided.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Highway shoulder, winter', cold: true, lanes: { hazard: 'traffic', spots: ['lane'] }, event: null, daily: ['the drive home from a hockey tournament', 'an early start for the ski hill'], where: 'on the shoulder of the highway, eastbound, just past the overhead sign', aed: 'there is one in the highway patrol truck', aedSay: 'The patrol truck has one. I’ll get it.',
  times: ['evening', 'morning', 'day', 'night'], weathers: ['snow', 'cloudy', 'clear'], hazards: ['traffic'], spots: {
    lane: s('on the road in the closed lane, beside the van', 'road glass cold', 'I was driving the van.'),
    shoulder: s('on the shoulder, beside the car with the crushed front', 'glass cold walk', 'I was driving the car. I got myself out.'),
    bank: s('in the snowbank beside the shoulder', 'cold snow fall', 'I got out, and I slipped down here.'),
    rail: s('sitting on the guardrail, behind the patrol truck', 'cold quiet walk', 'I was in the back seat. I thought I was fine.', 'bench'),
    truck: s('at the foot of the steps of a transport truck’s cab', 'height fall cold', 'I was climbing down from my truck.'),
  } };
