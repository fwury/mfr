// Do West Fest on Dundas Street West, in Little Portugal: streetcar tracks, blue and white tile, patios out on the street. The shops: see stores.js.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Dundas West, Little Portugal', season: 'summer', lanes: { hazard: 'traffic', spots: ['tracks'] }, event: ['Do West Fest'], daily: ['an ordinary evening on Dundas West'], where: 'on Dundas Street West in Little Portugal, by the wall of blue tiles', aed: 'there is one in the social club beside the tiled wall', aedSay: 'The social club has one. I’ll run.',
  times: ['evening', 'night', 'day'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['traffic', 'electric'], spots: {
    tracks: s('on the road, beside the streetcar tracks', 'road fall walk sport', 'My foot caught in the track.'),
    patio: s('at a table on a patio by the curb', 'food quiet heat crowd', 'I was having dinner.', 'chair'),
    tiles: s('on the tiled bench below the wall of blue tiles', 'quiet walk heat', 'I was waiting for my family.', 'bench'),
    grill: s('on the sidewalk beside the chicken grill', 'food heat walk crowd', 'I was in line for chicken.'),
    lane: s('in the laneway beside the social club', 'alley glass drugs quiet', 'I was taking a shortcut.'),
    power: s('behind the stage steps, beside the power box and its cables', 'electric stairs fall drugs', 'I was working on the cables.'),
  } };
