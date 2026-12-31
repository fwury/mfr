// A small curling club: four sheets of ice behind glass, and a warm lounge with a fireplace.
const s = (d, tags, act, seat) => ({ d, tags: tags.split(' '), act, seat });
export const place = {
  name: 'Curling club', event: ['a weekend curling bonspiel'], daily: ['league night at the curling club', 'a learn-to-curl evening'], where: 'at the curling club, on the ice at sheet two', aed: 'there is one in the lounge, beside the trophy case', aedSay: 'There’s one in the lounge. I’ll get it.', times: ['indoor'], weathers: ['indoor'], hazards: ['fumes'], spots: {
    ice: s('on the ice at sheet two, beside a curling stone', 'ice sport fall skate cold', 'I was sweeping.'),
    house: s('on the painted rings at the end of the ice', 'ice sport fall skate cold', 'I was calling the shot.'),
    walkway: s('on the carpeted walkway behind the sheets', 'fall sport quiet cold', 'I was stepping off the ice.'),
    bench: s('on the bench behind the sheets', 'quiet sport cold', 'I was changing my shoes.', 'bench'),
    lounge: s('on the floor of the lounge, by the fireplace', 'food quiet heat fall', 'I was having a drink after the game.'),
    table: s('at a table in the lounge, by the big window', 'food quiet', 'I was having supper after the game.', 'chair'),
  } };
