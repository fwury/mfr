// Sankofa Square, formerly Yonge-Dundas Square: raised granite, ground fountains and a stage canopy among the big screens. The screens show made-up art and adverts.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Sankofa Square', event: ['a free summer concert in Sankofa Square', 'an outdoor film night in Sankofa Square'], daily: ['an ordinary day in Sankofa Square'], where: 'in Sankofa Square, at Yonge and Dundas, by the ground fountains', aed: 'there is one at the information booth, under the long metal canopy', aedSay: 'The information booth has one. I’ll run.',
  times: ['day', 'evening', 'night', 'morning'], weathers: ['clear', 'cloudy', 'rain'], hazards: ['electric'], spots: {
    fountains: s('on wet granite beside the ground fountains', 'water walk fall heat', 'I was walking through the fountains.'),
    crossing: s('on the big diagonal crosswalk at Yonge and Dundas', 'walk fall crowd dog', 'I was crossing the street.'),
    steps: s('at the foot of the granite steps, on the Yonge Street side', 'stairs fall walk', 'I was coming down the steps.'),
    subway: s('on the sidewalk beside the subway entrance', 'walk quiet drugs alley', 'I’d just come up from the subway.'),
    stage: s('on the ground at the side of the stage, near a power box and its cables', 'electric height crowd food', 'I was working on the stage.'),
    table: s('at a small metal table in the square', 'food quiet heat', 'I was having lunch.', 'chair'),
  } };
