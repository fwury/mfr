// A concession road north of the city, just after two cars have collided at a farm lane.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Country road, collision', lanes: { hazard: 'traffic', spots: ['road', 'car', 'wheel'] }, event: ['a charity bike tour through farm country'], daily: ['the drive home from a fall fair', 'the drive up to a friend’s cottage'], where: 'on Concession Road 7 north of the city, at the farm lane with the red barn', aed: 'there is one in the milk house at the farm, up the lane', aedSay: 'The farm has one in the milk house. It’ll take me a few minutes.', far: true,
  times: ['morning', 'day', 'evening', 'night'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['traffic'], spots: {
    road: s('lying or sitting on the road between the two crashed cars', 'road glass', 'I was driving home.'),
    car: s('on the edge of the road beside a crumpled car with its door open', 'road glass', 'I was driving. I got myself out.'),
    wheel: s('at the wheel of a crumpled car', 'wheel', 'I was driving home.', 'driver’s seat'),
    ditch: s('in the grassy ditch, behind the car that went off the road', 'road nature fall', 'I was in the back seat.'),
    shoulder: s('on the gravel shoulder', 'walk heat quiet sport', 'I stopped to help, and then I felt awful.'),
    gate: s('on the gravel by the farm gate, beside a crop sprayer', 'farm dog sting fall', 'I was opening the gate for the sprayer.'),
    stand: s('on the bench at the roadside farm stand', 'quiet food sting heat', 'I was buying corn.', 'bench'),
  } };
